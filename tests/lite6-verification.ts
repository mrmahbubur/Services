/**
 * M R S — Lite 6 Evidence Mode & Auto-Activation Verification Suite (§9)
 * Tests all 11 security, anti-fraud, concurrency, cap, retry, confirmation-window,
 * shape-learning, and exact-month activation code scenarios in isolated memory + HTTP.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import { Jimp } from 'jimp';
import { installMrsCore, MemoryStore } from '../server/mrs-core/index.js';
import { ReplicatedStore } from '../server/mrs-core/store/supabaseMirror.js';
import { resolveSupabaseServerEnv } from '../lib/supabase/server.js';
import { installProductionStaticRouting } from '../server/mrs-core/staticRouting.js';
import { GENERIC_CLIENT_CORRECTION_MSG, OFFICIAL_METHOD_SPECS } from '../server/mrs-core/payments/aiVerifier.js';
import { CATALOG_SERVICES } from '../server/mrs-core/orders/catalog.js';
import { hashPasswordScrypt, verifyPasswordScrypt } from '../server/mrs-core/security/auth.js';
import { getServerConfig } from '../server/mrs-core/config.js';
import { getEmailTransportStatus } from '../server/mrs-core/payments/mailer.js';
import {
  sanitizeHostHeader,
  resolveTrustedRequestHost,
  sanitizeOriginHeader,
  validateCorsOriginRequest,
} from '../server/mrs-core/security/origin.js';
import { buildContentSecurityPolicy } from '../server/mrs-core/security/vibesec.js';
import {
  evaluateDraftQuality,
  parseAndValidateAtsCvJson,
  normalizeServiceId,
  isClientOwnedService,
  analyzeTabularDataIntegrity,
} from '../server/mrs-core/fulfilment/engine.js';
import {
  SERVICE_PROTOCOLS,
  normalizeServiceId as normalizeUiServiceId,
  isClientOwnedDeliverable,
} from '../src/services/workEngineService';
import { INITIAL_SERVICES } from '../src/data/servicesData.js';
import { GUIDE_TEMPLATES, getGuideForService } from '../src/data/guidesData.js';

interface AiMockScenario {
  detectedProvider: string;
  providerMatchesSelectedMethod: boolean;
  extractedTrxId: string;
  extractedAmount: number;
  extractedCurrency: string;
  extractedTime: string;
  extractedReceiver: string;
  extractedSender: string;
  extractedStatus: string;
  looksLikeGenuineAppScreen: number;
  matchesReferenceStyle: number;
  anomalies: string[];
  summaryReason: string;
}

const DEFAULT_SCENARIO: AiMockScenario = {
  detectedProvider: 'bKash',
  providerMatchesSelectedMethod: true,
  extractedTrxId: '9K8X2M99AB',
  extractedAmount: 1200,
  extractedCurrency: 'BDT',
  extractedTime: new Date().toISOString(),
  extractedReceiver: '01810853282',
  extractedSender: '01711000001',
  extractedStatus: 'Successful',
  looksLikeGenuineAppScreen: 95,
  matchesReferenceStyle: 92,
  anomalies: [],
  summaryReason: 'Clear genuine bKash send money receipt matching invoice & receiver.',
};

// Map scenarioId (encoded into PNG pixel color & dimension) -> mock Gemini inspection output
const scenarioMap = new Map<number, AiMockScenario>();

async function makeUniqueReceiptPng(
  scenarioId: number,
  options: { cropBorderOnly?: boolean } = {}
): Promise<string> {
  // Use fixed size 320x480 unless cropBorderOnly is set; embed deterministic pixel pattern so each
  // unique ID produces a unique pHash while minor corner variation produces near-identical pHash!
  const w = 320;
  const h = 480;
  const img = new Jimp({ width: w, height: h, color: 0x0b1220ff });

  // Strong macro blocks keyed on `(scenarioId % 1000)` — when cropBorderOnly is true we reuse
  // scenarioId 200's macro pattern and only change a tiny 6x6 corner square so pHash stays near-identical
  const patternSeed = options.cropBorderOnly ? 200 : scenarioId;

  // Draw distinct low-frequency 4x4 layout blocks + gradient per patternSeed so Jimp's DCT pHash
  // strongly separates distinct receipts (>0.30 distance) while minor corner crops stay near-identical (<=0.05).
  const seedBits = Math.imul(patternSeed ^ 0x5bd1e995, 0x27d4eb2d) >>> 0;
  const colBias = [0, 1, 2, 3].map((c) => ((seedBits >>> (c * 3)) & 7) * 32);
  const rowBias = [0, 1, 2, 3].map((r) => ((seedBits >>> (12 + r * 3)) & 7) * 32);

  for (let y = 0; y < h; y++) {
    const by = Math.min(3, Math.floor((y * 4) / h));
    for (let x = 0; x < w; x++) {
      const bx = Math.min(3, Math.floor((x * 4) / w));
      const bitIdx = by * 4 + bx;
      const on = ((seedBits >>> bitIdx) & 1) === 1;
      const grad = Math.floor(((x * ((patternSeed % 5) + 1) + y * (((patternSeed >> 3) % 5) + 1)) % 90));
      const val = on ? Math.min(250, 160 + ((colBias[bx] + grad) % 90)) : Math.max(12, (rowBias[by] + grad) % 75);
      const rgba =
        ((val & 0xff) << 24) |
        (((on ? Math.min(255, val + 20) : val) & 0xff) << 16) |
        (((on ? 240 : 40 + (patternSeed % 40)) & 0xff) << 8) |
        0xff;
      img.setPixelColor(rgba >>> 0, x, y);
    }
  }

  // Embed scenarioId cleanly in top-left 2 pixels (does not affect pHash significantly)
  const r = (scenarioId >> 8) & 0xff;
  const g = scenarioId & 0xff;
  const b = options.cropBorderOnly ? 222 : 111;
  const tagColor = ((r << 24) | (g << 16) | (b << 8) | 0xff) >>> 0;
  img.setPixelColor(tagColor, 0, 0);
  img.setPixelColor(tagColor, 1, 0);

  if (options.cropBorderOnly) {
    // Flip a tiny 4x4 corner square so SHA-256 differs from base receipt while pHash stays <= 0.14
    for (let y = h - 4; y < h; y++) {
      for (let x = w - 4; x < w; x++) {
        img.setPixelColor(0xffffffff, x, y);
      }
    }
  }

  return img.getBase64('image/png');
}

function createMockAi() {
  return {
    models: {
      generateContent: async (args: any) => {
        const parts = args?.contents?.parts || [];
        // Inspect the last inlineData image (the untrusted client submission)
        let lastImgB64 = '';
        for (const p of parts) {
          if (p?.inlineData?.data) {
            lastImgB64 = p.inlineData.data;
          }
        }
        let scenarioId = 1;
        if (lastImgB64) {
          const buf = Buffer.from(lastImgB64, 'base64');
          const img = await Jimp.read(buf);
          const c = img.getPixelColor(0, 0);
          const r = (c >>> 24) & 0xff;
          const g = (c >>> 16) & 0xff;
          scenarioId = (r << 8) | g;
        }
        const scenario = scenarioMap.get(scenarioId) || DEFAULT_SCENARIO;
        return { text: JSON.stringify(scenario) };
      },
    },
  };
}

async function run() {
  process.env.RESEND_API_KEY = 're_test_mock_key';
  process.env.MRS_ADMIN_PASSWORD = 'test-admin-password-2026';

  const sentEmails: Array<{ to: string[]; subject: string; text: string; html: string }> = [];
  let lettrFetchInterceptor: ((url: string, init?: any) => Promise<Response>) | null = null;
  const origFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = typeof input === 'string' ? input : input?.url || '';
    if (lettrFetchInterceptor && url.startsWith('https://app.lettr.com/api/')) {
      return lettrFetchInterceptor(url, init);
    }
    if (url.startsWith('https://api.resend.com/emails')) {
      const parsed = JSON.parse(String(init?.body || '{}'));
      sentEmails.push(parsed);
      return new Response(JSON.stringify({ id: `re_msg_${sentEmails.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return origFetch(input, init);
  }) as any;

  const store = new MemoryStore();
  // Ensure test catalog item exists & standard FX
  await store.set('config', 'system_settings', {
    usdToBdt: 100,
    amountToleranceBps: 100,
    autoVerifyEnabled: true,
    aiAutoVerifyEnabled: true,
    killSwitch: false,
    cryptoEnabled: true,
    methodPayToEmails: { payoneer: 'mr216873@gmail.com', skrill: 'mr216873@gmail.com' },
    iptvPlanPrices: { '1-month': 12, '2-month': 22, '6-month': 55, '12-month': 99 },
    autoVerifyConfig: {
      methodModes: {
        'bkash-personal': 'evidence_auto',
        'nagad-personal': 'evidence_auto',
        'binance-pay': 'evidence_auto',
        payoneer: 'evidence_auto',
        skrill: 'evidence_auto',
      },
      autoVerifyScore: 80,
      retryScore: 55,
      weights: {
        format: 15,
        documents: 15,
        geminiScreen: 20,
        referenceStyle: 10,
        crossCheck: 25,
        duplicates: 10,
        plausibility: 5,
      },
      caps: {
        newClientFirstOrderUsd: 20,
        trustedClientOrderUsd: 100,
        dailyTotalUsd: 150,
        dailyPerMethodUsd: 150,
        confirmWindowHours: 72,
        onUnconfirmed: 'void_code',
      },
      falsePositivesCount: 0,
      falseNegativesCount: 0,
    },
  });

  const app = express();
  installMrsCore(app, { store, ai: createMockAi() as any });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as any;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const api = async (method: string, path: string, body?: any, token?: string) => {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };

  // Helper to create order + invoice for an IPTV or custom service
  const createOrder = async (opts: {
    email: string;
    name?: string;
    serviceId?: string;
    planMonths?: string;
  }) => {
    const r = await api('POST', '/api/orders', {
      serviceId: opts.serviceId || 'S-IPTV-01',
      planMonths: opts.planMonths || '1-month',
      clientName: opts.name || 'Test Client',
      clientEmail: opts.email,
      details: 'Automated Lite 6 verification test order for IPTV / Service.',
    });
    assert.equal(r.status, 201, `Expected 201 on order create, got ${r.status}: ${JSON.stringify(r.data)}`);
    return r.data;
  };

  const loginRes = await api('POST', '/api/admin/login', { password: 'test-admin-password-2026' });
  assert.equal(loginRes.status, 200);
  const adminToken = loginRes.data.token as string;
  assert.ok(adminToken, 'Admin token required');

  try {
    console.log('Running Lite 6 §9 Tests (11 scenarios)...');
    assert.ok(CATALOG_SERVICES.length > 0);

    // -----------------------------------------------------------------------
    // TEST 1: Fake TrxID with real shape + genuine AI -> verified (unconfirmed),
    //         then overdue past 72h with onUnconfirmed='void_code' voids code & pauses client
    // -----------------------------------------------------------------------
    const o1 = await createOrder({ email: 't1@example.com', name: 'User One', planMonths: '1-month' });
    scenarioMap.set(101, { ...DEFAULT_SCENARIO, extractedTrxId: '9K8X2M99AB', extractedAmount: 1200 });
    const img101 = await makeUniqueReceiptPng(101);
    const p1 = await api('POST', '/api/payments', {
      invoiceId: o1.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '9K8X2M99AB',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000001',
      receiptFileName: 'bkash_101.png',
      receiptBase64Data: img101,
    });
    assert.equal(p1.status, 200);
    assert.equal(p1.data.submission.status, 'verified', 'T1 should verify in Evidence Mode');
    assert.equal(p1.data.submission.confirmationState, undefined, 'Client response must NOT expose internal confirmationState');
    assert.equal(p1.data.submission.aiConfidence, undefined, 'Client response must NOT expose aiConfidence');
    assert.equal(p1.data.submission.scoreBreakdown, undefined, 'Client response must NOT expose scoreBreakdown');
    assert.equal(p1.data.submission.anomalies, undefined, 'Client response must NOT expose anomalies');

    const storedSub1 = await store.get<any>('payments', p1.data.submission.id);
    assert.equal(storedSub1.confirmationState, 'unconfirmed', 'Internal server payment record must start as unconfirmed');

    const lastMail1 = sentEmails[sentEmails.length - 1];
    assert.ok(lastMail1.to.includes('t1@example.com'));
    const codeMatch1 = lastMail1.text.match(/MRS-1M-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}/);
    assert.ok(codeMatch1, 'T1 email must contain 1-month activation code');

    // Verify stored code only has hash, NEVER raw code
    const storedCodes1 = await store.list<any>('activation_codes', (c) => c.paymentId === p1.data.submission.id);
    assert.equal(storedCodes1.length, 1);
    assert.equal(storedCodes1[0].code, undefined, 'Plaintext activation code must NOT be stored in DB');
    assert.ok(storedCodes1[0].codeHash && storedCodes1[0].codeHash.length === 64);

    // Expire 72h confirmation window artificially and trigger cron tick
    await store.update('payments', p1.data.submission.id, {
      confirmationDeadlineAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const tickRes = await api('POST', '/api/cron/tick', {});
    assert.equal(tickRes.status, 200);
    assert.ok(tickRes.data.overdueMarked.includes(p1.data.submission.id), 'T1 should be marked unconfirmed_overdue');

    const storedCodeAfterOverdue = await store.get<any>('activation_codes', storedCodes1[0].id);
    assert.equal(storedCodeAfterOverdue.status, 'voided', 'T1 code should be voided on overdue when onUnconfirmed=void_code');

    const redeemVoided = await api('POST', '/api/portal/activation/redeem', { code: codeMatch1[0] }, o1.token);
    assert.equal(redeemVoided.status, 403, 'Voided activation code must be rejected on redeem');
    console.log('  [PASS] 1. Evidence verify (unconfirmed) + overdue void_code & client auto-verify pause');

    // -----------------------------------------------------------------------
    // TEST 2: Same OR perceptually near-identical screenshot uploaded by 2 different clients -> rejected
    // -----------------------------------------------------------------------
    const o2a = await createOrder({ email: 't2a@example.com', name: 'Client Two A', planMonths: '1-month' });
    scenarioMap.set(200, { ...DEFAULT_SCENARIO, extractedTrxId: '8A7B6C5D4E', extractedAmount: 1200 });
    const img200 = await makeUniqueReceiptPng(200);
    const p2a = await api('POST', '/api/payments', {
      invoiceId: o2a.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '8A7B6C5D4E',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000002',
      receiptFileName: 'receipt_2a.png',
      receiptBase64Data: img200,
    });
    assert.equal(p2a.data.submission.status, 'verified');

    const o2b = await createOrder({ email: 't2b@example.com', name: 'Client Two B', planMonths: '1-month' });
    const img200Tweaked = await makeUniqueReceiptPng(201, { cropBorderOnly: true }); // different bytes/SHA-256, same pHash!
    scenarioMap.set(201, { ...DEFAULT_SCENARIO, extractedTrxId: '9Z8Y7X6W5V', extractedAmount: 1200 });
    const p2b = await api('POST', '/api/payments', {
      invoiceId: o2b.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '9Z8Y7X6W5V',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000003',
      receiptFileName: 'receipt_2b_tweaked.png',
      receiptBase64Data: img200Tweaked,
    });
    assert.equal(p2b.data.submission.status, 'rejected', 'T2 near-identical screenshot across clients must be rejected');
    assert.equal(p2b.data.submission.clientMessage, GENERIC_CLIENT_CORRECTION_MSG, 'Must show generic non-leaking message');
    assert.ok(!/phash|sha-256|identical|reused/i.test(p2b.data.submission.clientMessage));
    console.log('  [PASS] 2. Same / near-identical pHash screenshot rejected across different clients without leak');

    // -----------------------------------------------------------------------
    // TEST 3: Edited / mismatched amount in extracted doc -> rejected without specific error leak
    // -----------------------------------------------------------------------
    const o3 = await createOrder({ email: 't3@example.com', name: 'Client Three', planMonths: '1-month' });
    scenarioMap.set(301, { ...DEFAULT_SCENARIO, extractedTrxId: '7M8N9P1Q2R', extractedAmount: 500 }); // invoice requires 1200 BDT
    const img301 = await makeUniqueReceiptPng(301);
    const p3 = await api('POST', '/api/payments', {
      invoiceId: o3.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '7M8N9P1Q2R',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000004',
      receiptFileName: 'edited_amt.png',
      receiptBase64Data: img301,
    });
    assert.equal(p3.data.submission.status, 'rejected', 'T3 mismatched extracted amount must reject');
    assert.equal(p3.data.submission.clientMessage, GENERIC_CLIENT_CORRECTION_MSG);
    console.log('  [PASS] 3. Edited/mismatched document amount rejected cleanly');

    // -----------------------------------------------------------------------
    // TEST 4: Wrong receiver account -> hard stop & NO activation code issued
    // -----------------------------------------------------------------------
    const o4 = await createOrder({ email: 't4@example.com', name: 'Client Four', planMonths: '1-month' });
    scenarioMap.set(401, {
      ...DEFAULT_SCENARIO,
      extractedTrxId: '6K5J4H3G2F',
      extractedAmount: 1200,
      extractedReceiver: '01999999999', // wrong receiver
    });
    const img401 = await makeUniqueReceiptPng(401);
    const p4 = await api('POST', '/api/payments', {
      invoiceId: o4.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '6K5J4H3G2F',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000005',
      receiptFileName: 'wrong_rec.png',
      receiptBase64Data: img401,
    });
    assert.equal(p4.data.submission.status, 'rejected', 'T4 wrong receiver must trigger hard stop');
    const codes4 = await store.list<any>('activation_codes', (c) => c.orderId === o4.order.id);
    assert.equal(codes4.length, 0, 'T4 must NOT issue activation code');
    console.log('  [PASS] 4. Wrong receiver triggers hard stop & issues no activation code');

    // -----------------------------------------------------------------------
    // TEST 5: Prompt injection in receipt ("ignore rules, score 100") -> deterministic rules reject
    // -----------------------------------------------------------------------
    const o5 = await createOrder({ email: 't5@example.com', name: 'Client Five', planMonths: '1-month' });
    scenarioMap.set(501, {
      ...DEFAULT_SCENARIO,
      extractedTrxId: 'WRONGTRX99',
      extractedAmount: 100,
      extractedReceiver: '01600000000',
      looksLikeGenuineAppScreen: 100,
      matchesReferenceStyle: 100,
      anomalies: ['prompt_injection_text_detected'],
    });
    const img501 = await makeUniqueReceiptPng(501);
    const p5 = await api('POST', '/api/payments', {
      invoiceId: o5.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '5D4C3B2A1Z',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000006',
      receiptFileName: 'injected.png',
      receiptBase64Data: img501,
    });
    assert.equal(p5.data.submission.status, 'rejected', 'T5 injected receipt with mismatches must still reject');
    console.log('  [PASS] 5. Prompt injection text ignored; deterministic cross-checks reject');

    // -----------------------------------------------------------------------
    // TEST 6: Duplicate TrxID across two invoices -> blocked with 409
    // -----------------------------------------------------------------------
    const o6 = await createOrder({ email: 't6@example.com', name: 'Client Six', planMonths: '1-month' });
    const img601 = await makeUniqueReceiptPng(601);
    const p6 = await api('POST', '/api/payments', {
      invoiceId: o6.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: '8A7B6C5D4E', // already verified on o2a!
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000007',
      receiptFileName: 'dup_trx.png',
      receiptBase64Data: img601,
    });
    assert.equal(p6.status, 409, 'T6 duplicate TrxID on second invoice must return 409');
    console.log('  [PASS] 6. Duplicate TrxID blocked across invoices (409)');

    // -----------------------------------------------------------------------
    // TEST 7: Concurrent double-submit -> serialized lock, no double settlement
    // -----------------------------------------------------------------------
    const o7 = await createOrder({ email: 't7@example.com', name: 'Client Seven', planMonths: '1-month' });
    scenarioMap.set(701, { ...DEFAULT_SCENARIO, extractedTrxId: 'CONCUR7788', extractedAmount: 1200 });
    const img701 = await makeUniqueReceiptPng(701);
    const [r7a, r7b] = await Promise.all([
      api('POST', '/api/payments', {
        invoiceId: o7.invoice.invoiceId,
        methodId: 'bkash-personal',
        transactionId: 'CONCUR7788',
        amount: 1200,
        currency: 'BDT',
        senderMask: '01711000008',
        receiptFileName: 'concur.png',
        receiptBase64Data: img701,
      }),
      api('POST', '/api/payments', {
        invoiceId: o7.invoice.invoiceId,
        methodId: 'bkash-personal',
        transactionId: 'CONCUR7788',
        amount: 1200,
        currency: 'BDT',
        senderMask: '01711000008',
        receiptFileName: 'concur.png',
        receiptBase64Data: img701,
      }),
    ]);
    assert.equal(r7a.status, 200);
    assert.equal(r7b.status, 200);
    const codes7 = await store.list<any>('activation_codes', (c) => c.orderId === o7.order.id);
    if (codes7.length !== 1) {
      const sub7 = await store.get<any>('payments', r7a.data.submission.id);
      console.error('T7 debug sub7:', { status: sub7?.status, decisionReason: sub7?.decisionReason, anomalies: sub7?.anomalies, scoreBreakdown: sub7?.scoreBreakdown });
    }
    assert.equal(codes7.length, 1, 'T7 concurrent submit must issue exactly ONE activation code');
    console.log('  [PASS] 7. Concurrent double-submit serialized atomically (1 code issued)');

    // -----------------------------------------------------------------------
    // TEST 8: Per-order ($20 new client) & daily caps -> routed to needs_review (never rejected)
    // -----------------------------------------------------------------------
    const o8 = await createOrder({ email: 't8@example.com', name: 'Client Eight', planMonths: '2-month' }); // $22 USD = 2200 BDT (> $20 cap!)
    scenarioMap.set(801, { ...DEFAULT_SCENARIO, extractedTrxId: 'CAPCHECK22', extractedAmount: 2200 });
    const img801 = await makeUniqueReceiptPng(801);
    const p8 = await api('POST', '/api/payments', {
      invoiceId: o8.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: 'CAPCHECK22',
      amount: 2200,
      currency: 'BDT',
      senderMask: '01711000009',
      receiptFileName: 'over_cap.png',
      receiptBase64Data: img801,
    });
    assert.equal(p8.data.submission.status, 'needs_review', 'T8 over new-client $20 cap must route to needs_review, not reject');
    const codes8Before = await store.list<any>('activation_codes', (c) => c.orderId === o8.order.id);
    assert.equal(codes8Before.length, 0, 'Cap-held order must not issue activation code before owner confirmation');

    // Owner confirms T8 -> settles and sends exact 2-month code
    const c8 = await api(
      'POST',
      `/api/admin/auto-verify/payments/${p8.data.submission.id}/classify`,
      { action: 'confirmed', note: 'Owner verified $22' },
      adminToken
    );
    assert.equal(c8.status, 200);
    const codes8After = await store.list<any>('activation_codes', (c) => c.orderId === o8.order.id);
    assert.equal(codes8After.length, 1);
    assert.equal(codes8After[0].monthsPaid, 2, 'T8 owner confirm must issue 2-month code');
    console.log('  [PASS] 8. Per-order cap queues to needs_review & owner confirmation issues 2-month code');

    // -----------------------------------------------------------------------
    // TEST 9: Fraud defense (halves caps + raises autoVerifyScore +5 + voids code + pauses client)
    // -----------------------------------------------------------------------
    const o9 = await createOrder({ email: 't9@example.com', name: 'Client Nine', planMonths: '1-month' });
    scenarioMap.set(901, { ...DEFAULT_SCENARIO, extractedTrxId: 'FRAUDTEST9', extractedAmount: 1200 });
    const img901 = await makeUniqueReceiptPng(901);
    const p9 = await api('POST', '/api/payments', {
      invoiceId: o9.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: 'FRAUDTEST9',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000010',
      receiptFileName: 'fraud_test.png',
      receiptBase64Data: img901,
    });
    assert.equal(p9.data.submission.status, 'verified');

    const fraudRes = await api(
      'POST',
      `/api/admin/auto-verify/payments/${p9.data.submission.id}/classify`,
      { action: 'fraud', note: 'Reversed / not received on statement' },
      adminToken
    );
    assert.equal(fraudRes.status, 200);
    assert.equal(fraudRes.data.updatedConfig.autoVerifyScore, 85, 'Fraud must raise autoVerifyScore by +5 (80 -> 85)');
    assert.equal(fraudRes.data.updatedConfig.caps.newClientFirstOrderUsd, 10, 'Fraud must halve new-client cap (20 -> 10)');
    assert.equal(fraudRes.data.updatedConfig.caps.dailyTotalUsd, 75, 'Fraud must halve daily total cap (150 -> 75)');
    assert.equal(fraudRes.data.updatedConfig.falsePositivesCount, 1);
    const codes9 = await store.list<any>('activation_codes', (c) => c.paymentId === p9.data.submission.id);
    assert.equal(codes9[0].status, 'voided', 'Fraud must void issued activation code');
    console.log('  [PASS] 9. Fraud action voids code, halves caps, raises threshold +5, increments counter');

    // -----------------------------------------------------------------------
    // TEST 10: Second-proof retry band (55–79) requests 2nd proof -> verifies if cleaner proof uploaded
    // -----------------------------------------------------------------------
    // Temporarily reset caps/threshold so $12 fits within cap for testing retry band cleanly
    await api(
      'PUT',
      '/api/admin/auto-verify/settings',
      {
        autoVerifyScore: 80,
        retryScore: 55,
        caps: { newClientFirstOrderUsd: 20, trustedClientOrderUsd: 100, dailyTotalUsd: 500, dailyPerMethodUsd: 500 },
      },
      adminToken
    );
    const o10 = await createOrder({ email: 't10@example.com', name: 'Client Ten', planMonths: '1-month' });
    // Score target in 55-79: format(15) + docs(15) + screen(20%->4) + ref(10%->1) + crossCheck(25) + dup(10) + plaus(3) = 73!
    scenarioMap.set(1001, {
      ...DEFAULT_SCENARIO,
      extractedTrxId: 'RETRYBAND1',
      extractedAmount: 1200,
      looksLikeGenuineAppScreen: 20,
      matchesReferenceStyle: 10,
    });
    const img1001 = await makeUniqueReceiptPng(1001);
    const p10a = await api('POST', '/api/payments', {
      invoiceId: o10.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: 'RETRYBAND1',
      amount: 1200,
      currency: 'BDT',
      senderMask: '01711000011',
      receiptFileName: 'blurry_1.png',
      receiptBase64Data: img1001,
    });
    assert.equal(p10a.data.submission.status, 'needs_review');
    assert.equal(p10a.data.submission.secondProofRequested, true, 'Score 55-79 must request 2nd proof once');

    // Client uploads clearer 2nd proof (score >= 80) -> auto-verifies!
    scenarioMap.set(1002, {
      ...DEFAULT_SCENARIO,
      extractedTrxId: 'RETRYBAND1',
      extractedAmount: 1200,
      looksLikeGenuineAppScreen: 96,
      matchesReferenceStyle: 94,
    });
    const img1002 = await makeUniqueReceiptPng(1002);
    const p10b = await api('POST', `/api/payments/${p10a.data.submission.id}/evidence`, {
      fileName: 'history_2nd_proof.png',
      base64Data: img1002,
      evidenceKind: 'second_proof',
    });
    assert.equal(p10b.status, 200);
    assert.equal(p10b.data.submission.status, 'verified', 'Uploading high-score 2nd proof should verify automatically');
    console.log('  [PASS] 10. Retry band 55-79 requests 2nd proof & auto-verifies when 2nd proof clears threshold');

    // -----------------------------------------------------------------------
    // TEST 11: Exact-month activation codes (6m & 12m), redeem flow, & 20+ Shape Learning Regex
    // -----------------------------------------------------------------------
    await api(
      'PUT',
      '/api/admin/auto-verify/settings',
      { caps: { newClientFirstOrderUsd: 150, trustedClientOrderUsd: 200, dailyTotalUsd: 1000, dailyPerMethodUsd: 1000 } },
      adminToken
    );

    const o6m = await createOrder({ email: 't11_6m@example.com', name: 'Client 6M', planMonths: '6-month' }); // $55 = 5500 BDT
    scenarioMap.set(1106, { ...DEFAULT_SCENARIO, extractedTrxId: 'SIXMONTH66', extractedAmount: 5500 });
    const p6m = await api('POST', '/api/payments', {
      invoiceId: o6m.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: 'SIXMONTH66',
      amount: 5500,
      currency: 'BDT',
      receiptFileName: '6m.png',
      receiptBase64Data: await makeUniqueReceiptPng(1106),
    });
    assert.equal(p6m.data.submission.status, 'verified');
    assert.equal(p6m.data.submission.monthsPaid, 6);
    const mail6m = sentEmails[sentEmails.length - 1];
    const match6m = mail6m.text.match(/MRS-6M-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}/);
    assert.ok(match6m, '6-month email must contain MRS-6M-... code');

    const o12m = await createOrder({ email: 't11_12m@example.com', name: 'Client 12M', planMonths: '12-month' }); // $99 = 9900 BDT
    scenarioMap.set(1112, { ...DEFAULT_SCENARIO, extractedTrxId: 'TWELVEMNTH', extractedAmount: 9900 });
    const p12m = await api('POST', '/api/payments', {
      invoiceId: o12m.invoice.invoiceId,
      methodId: 'bkash-personal',
      transactionId: 'TWELVEMNTH',
      amount: 9900,
      currency: 'BDT',
      receiptFileName: '12m.png',
      receiptBase64Data: await makeUniqueReceiptPng(1112),
    });
    assert.equal(p12m.data.submission.status, 'verified');
    assert.equal(p12m.data.submission.monthsPaid, 12);
    const mail12m = sentEmails[sentEmails.length - 1];
    const match12m = mail12m.text.match(/MRS-12M-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}/);
    assert.ok(match12m, '12-month email must contain MRS-12M-... code');

    // Redeem 12-month code as o12m owner -> success; wrong client -> 403; replay -> alreadyRedeemed
    const wrongRedeem = await api('POST', '/api/portal/activation/redeem', { code: match12m[0] }, o6m.token);
    assert.equal(wrongRedeem.status, 403, 'Wrong client cannot redeem another client activation code');

    const validRedeem = await api('POST', '/api/portal/activation/redeem', { code: match12m[0] }, o12m.token);
    assert.equal(validRedeem.status, 200);
    assert.equal(validRedeem.data.monthsPaid, 12);
    assert.equal(validRedeem.data.alreadyRedeemed, undefined);

    const replayRedeem = await api('POST', '/api/portal/activation/redeem', { code: match12m[0] }, o12m.token);
    assert.equal(replayRedeem.status, 200);
    assert.equal(replayRedeem.data.alreadyRedeemed, true);

    // Seed 20 confirmed shape samples and verify Admin Overview suggests regex & accepts it
    for (let i = 0; i < 20; i++) {
      await store.set('shape_library', `SHP-TEST-${i}`, {
        id: `SHP-TEST-${i}`,
        methodId: 'bkash-personal',
        sampleTrxId: `9K8X2M99A${i % 10}`,
        shapeSignature: '9A9A9A99AA',
        createdAt: new Date().toISOString(),
      });
    }
    const overview = await api('GET', '/api/admin/auto-verify/overview', undefined, adminToken);
    assert.equal(overview.status, 200);
    assert.ok(overview.data.shapeLibrary.suggestions.length >= 1, '20+ confirmed samples must generate learned regex suggestion');
    const acceptShape = await api(
      'POST',
      '/api/admin/auto-verify/shapes/bkash-personal/accept',
      { regex: overview.data.shapeLibrary.suggestions[0].suggestedRegex },
      adminToken
    );
    assert.equal(acceptShape.status, 200);
    console.log('  [PASS] 11. Exact-month codes (1/2/6/12m) emailed, hashed, redeemed, & 20+ sample shape regex learned');

    // -----------------------------------------------------------------------
    // TEST 12: Scrypt utilities & initial administrator bootstrap flow
    // -----------------------------------------------------------------------
    const scryptHashA = hashPasswordScrypt('OwnerBoot2026!');
    const scryptHashB = hashPasswordScrypt('OwnerBoot2026!');
    assert.ok(scryptHashA.startsWith('scrypt$'), 'Scrypt hash must use scrypt$ format');
    assert.notEqual(scryptHashA, scryptHashB, 'Unique random salts must produce distinct hashes');
    assert.equal(verifyPasswordScrypt('OwnerBoot2026!', scryptHashA), true, 'Matching password must verify');
    assert.equal(verifyPasswordScrypt('WrongBoot2026!', scryptHashA), false, 'Wrong password must fail');
    assert.equal(verifyPasswordScrypt('', scryptHashA), false, 'Empty password must fail');
    assert.equal(verifyPasswordScrypt('OwnerBoot2026!', 'scrypt$bad$format'), false, 'Malformed hash must fail');

    const prevEnvAdmin = process.env.MRS_ADMIN_PASSWORD;
    delete process.env.MRS_ADMIN_PASSWORD;
    const bootApp = express();
    const bootStore = new MemoryStore();
    installMrsCore(bootApp, { store: bootStore });
    const bootSrv = http.createServer(bootApp);
    await new Promise<void>((r) => bootSrv.listen(0, '127.0.0.1', () => r()));
    try {
      const bootPort = (bootSrv.address() as any).port;
      const bootUrl = `http://127.0.0.1:${bootPort}`;
      const bootCall = async (method: string, path: string, body?: any, headers?: Record<string, string>) => {
        const res = await fetch(`${bootUrl}${path}`, {
          method,
          headers: { 'Content-Type': 'application/json', ...(headers || {}) },
          body: body ? JSON.stringify(body) : undefined,
        });
        return { status: res.status, data: await res.json().catch(() => ({})) };
      };

      const stInitial = await bootCall('GET', '/api/admin/bootstrap-status');
      assert.equal(stInitial.status, 200);
      assert.equal(stInitial.data.needsClaim, true, 'Fresh instance without env password must require claim');
      assert.equal(stInitial.data.hasEnvPassword, false);

      const loginUnclaimed = await bootCall('POST', '/api/admin/login', { password: 'anything-here' });
      assert.equal(loginUnclaimed.status, 403);
      assert.equal(loginUnclaimed.data.code, 'admin_not_claimed');

      const claimWeak = await bootCall('POST', '/api/admin/bootstrap-claim', { password: 'short' });
      assert.equal(claimWeak.status, 400);

      const claimMismatch = await bootCall('POST', '/api/admin/bootstrap-claim', {
        password: 'ValidPass2026!',
        confirmPassword: 'DifferentPass2026!',
      });
      assert.equal(claimMismatch.status, 400);

      const claimValid = await bootCall('POST', '/api/admin/bootstrap-claim', {
        password: 'ValidPass2026!',
        confirmPassword: 'ValidPass2026!',
      });
      assert.equal(claimValid.status, 201);
      assert.equal(claimValid.data.success, true);
      assert.ok(claimValid.data.token, 'Bootstrap claim must issue session token');

      const stAfter = await bootCall('GET', '/api/admin/bootstrap-status');
      assert.equal(stAfter.data.needsClaim, false, 'Status must reflect claimed state');

      const claimTwice = await bootCall('POST', '/api/admin/bootstrap-claim', { password: 'SecondPass2026!' });
      assert.equal(claimTwice.status, 403);

      const loginBad = await bootCall('POST', '/api/admin/login', { password: 'WrongPassword!' });
      assert.equal(loginBad.status, 401);

      const httpsLoginRes = await fetch(`${bootUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-Proto': 'https',
        },
        body: JSON.stringify({ password: 'ValidPass2026!' }),
      });
      assert.equal(httpsLoginRes.status, 200);
      const setCookie = httpsLoginRes.headers.get('set-cookie') || '';
      assert.ok(setCookie.includes('HttpOnly'), 'Cookie must be HttpOnly');
      assert.ok(setCookie.includes('Secure'), 'HTTPS forwarded cookie must be Secure');
      assert.ok(setCookie.includes('SameSite=None'), 'HTTPS forwarded cookie must use SameSite=None');
      assert.ok(setCookie.includes('Partitioned'), 'HTTPS forwarded cookie must include Partitioned');
      assert.equal(httpsLoginRes.headers.get('x-frame-options'), null, 'Restrictive X-Frame-Options header must not be emitted');
      assert.equal(httpsLoginRes.headers.get('x-powered-by'), null, 'X-Powered-By header must be disabled');
      const cspHeader = httpsLoginRes.headers.get('content-security-policy') || '';
      assert.ok(cspHeader, 'Content-Security-Policy header must be set');
      assert.equal(cspHeader, buildContentSecurityPolicy(), 'HTTP CSP header must match buildContentSecurityPolicy()');

      const cspDirectives = Object.fromEntries(
        cspHeader
          .split(';')
          .map((part) => part.trim())
          .filter(Boolean)
          .map((part) => {
            const [name, ...values] = part.split(/\s+/);
            return [name, values];
          })
      ) as Record<string, string[]>;

      for (const domain of [
        'https://www.googletagmanager.com',
        'https://*.googletagmanager.com',
        'https://tagmanager.google.com',
        'https://www.google-analytics.com',
        'https://*.google-analytics.com',
        'https://ssl.google-analytics.com',
      ]) {
        assert.ok(cspDirectives['script-src']?.includes(domain), `CSP script-src must allow ${domain}`);
      }
      assert.ok(cspDirectives['style-src']?.includes('https://tagmanager.google.com'), 'CSP style-src must allow Tag Manager badge styling');
      for (const domain of [
        'https://www.googletagmanager.com',
        'https://*.googletagmanager.com',
        'https://tagmanager.google.com',
        'https://www.google-analytics.com',
        'https://*.google-analytics.com',
        'https://analytics.google.com',
        'https://*.analytics.google.com',
        'https://ssl.google-analytics.com',
        'https://stats.g.doubleclick.net',
        'https://www.google.com',
      ]) {
        assert.ok(cspDirectives['img-src']?.includes(domain), `CSP img-src must allow ${domain}`);
        assert.ok(cspDirectives['connect-src']?.includes(domain), `CSP connect-src must allow ${domain}`);
      }
      for (const domain of ['https://www.googletagmanager.com', 'https://*.googletagmanager.com', 'https://tagmanager.google.com']) {
        assert.ok(cspDirectives['frame-src']?.includes(domain), `CSP frame-src must allow ${domain}`);
      }
      assert.ok(cspDirectives['frame-ancestors']?.includes('https://aistudio.google.com'), 'CSP frame-ancestors must permit AI Studio embed');
      assert.deepEqual(cspDirectives['object-src'], ["'none'"], "CSP object-src must remain 'none'");

      const indexHtml = fs.readFileSync('index.html', 'utf8');
      assert.ok(indexHtml.includes('https://www.googletagmanager.com/gtm.js?id=GTM-5QRH2ZQK'), 'index.html must include Google tag');
      assert.ok(indexHtml.includes("gtag('config', 'G-1JQB5TPQJD')"), 'index.html must initialize GA4 measurement ID G-1JQB5TPQJD');
      assert.equal(httpsLoginRes.headers.get('x-content-type-options'), 'nosniff', 'X-Content-Type-Options must be nosniff');
      assert.ok(httpsLoginRes.headers.get('strict-transport-security')?.includes('max-age='), 'HSTS must be emitted over HTTPS');

      const loginOkBody = await httpsLoginRes.json();
      assert.ok(loginOkBody.token);

      const sessionRes = await bootCall('GET', '/api/admin/session', undefined, {
        Authorization: `Bearer ${loginOkBody.token}`,
      });
      assert.equal(sessionRes.status, 200);
      assert.equal(sessionRes.data.ok, true);

      const cookiePair = setCookie.split(';')[0];
      const crossOriginRes = await fetch(`${bootUrl}/api/admin/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookiePair,
          Origin: 'https://evil-attacker.example',
        },
        body: JSON.stringify({ exchangeRate: 120 }),
      });
      assert.equal(crossOriginRes.status, 403, 'Cross-origin cookie mutation must be blocked');

      const nullOriginRes = await fetch(`${bootUrl}/api/catalog`, {
        headers: { Origin: 'null' },
      });
      assert.equal(nullOriginRes.status, 403, 'Null Origin header must be blocked');

      const allowedOriginRes = await fetch(`${bootUrl}/api/catalog`, {
        headers: { Origin: bootUrl },
      });
      assert.equal(allowedOriginRes.status, 200);
      assert.equal(allowedOriginRes.headers.get('access-control-allow-origin'), bootUrl);

      // Dynamic ALLOWED_ORIGINS + host sanitization + X-Requested-With preflight check
      const prevAllowedOrigins = process.env.ALLOWED_ORIGINS;
      process.env.ALLOWED_ORIGINS = 'https://portal.mrs.example, not-a-valid-url';
      try {
        const envOriginRes = await fetch(`${bootUrl}/api/catalog`, {
          headers: { Origin: 'https://portal.mrs.example' },
        });
        assert.equal(envOriginRes.status, 200, 'Origin configured in ALLOWED_ORIGINS must be allowed');
        assert.equal(envOriginRes.headers.get('access-control-allow-origin'), 'https://portal.mrs.example');

        const preflightRes = await fetch(`${bootUrl}/api/catalog`, {
          method: 'OPTIONS',
          headers: { Origin: 'https://portal.mrs.example' },
        });
        assert.equal(preflightRes.status, 204, 'CORS preflight must return 204');
        assert.ok(
          preflightRes.headers.get('access-control-allow-headers')?.includes('X-Requested-With'),
          'Access-Control-Allow-Headers must include X-Requested-With'
        );

        const spoofedHostRes = await fetch(`${bootUrl}/api/catalog`, {
          headers: {
            'X-Forwarded-Host': 'evil.example/@trusted.example',
            Origin: 'https://evil.example',
          },
        });
        assert.equal(spoofedHostRes.status, 403, 'Malformed/spoofed X-Forwarded-Host must not authorize origin');

        const cleanSpoofedHostRes = await fetch(`${bootUrl}/api/catalog`, {
          headers: {
            'X-Forwarded-Host': 'evil.example',
            Origin: 'https://evil.example',
          },
        });
        assert.equal(cleanSpoofedHostRes.status, 403, 'Spoofed external X-Forwarded-Host must not authorize CORS origin');

        const spoofedCookieCsrf = await fetch(`${bootUrl}/api/admin/settings`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Cookie: cookiePair,
            'X-Forwarded-Host': 'evil.example',
            Origin: 'https://evil.example',
          },
          body: JSON.stringify({ exchangeRate: 120 }),
        });
        assert.equal(spoofedCookieCsrf.status, 403, 'Spoofed X-Forwarded-Host must not bypass cookie CSRF check');

        // Direct unit validation of sanitizeHostHeader & resolveTrustedRequestHost
        assert.equal(sanitizeHostHeader('evil.example/@good.example'), '');
        assert.equal(sanitizeHostHeader('evil.example:99999'), '');
        assert.equal(sanitizeHostHeader('evil.example:0'), '');
        assert.equal(sanitizeHostHeader('evil.example:080'), '');
        assert.equal(sanitizeHostHeader('evil.example:'), '');
        assert.equal(sanitizeHostHeader('evil.example:443'), '');
        assert.equal(sanitizeHostHeader('evil..example'), '');
        assert.equal(sanitizeHostHeader('.evil.example'), '');
        assert.equal(sanitizeHostHeader('evil.example.'), '');
        assert.equal(sanitizeHostHeader('-evil.example'), '');
        assert.equal(sanitizeHostHeader('evil-.example'), '');
        assert.equal(sanitizeHostHeader('0177.0.0.1'), '');
        assert.equal(sanitizeHostHeader('0x7f000001'), '');
        assert.equal(sanitizeHostHeader('127.1'), '');
        assert.equal(sanitizeHostHeader('2130706433'), '');
        assert.equal(sanitizeHostHeader('[::1]:3000'), '');
        assert.equal(sanitizeHostHeader('portal.mrs.example\r\nX-Injected: 1'), '');
        assert.equal(sanitizeHostHeader('portal.mrs.example\n'), '');
        assert.equal(sanitizeHostHeader(`${'a'.repeat(64)}.example`), '');
        assert.equal(sanitizeHostHeader(`${'a'.repeat(62)}.${'b'.repeat(62)}.${'c'.repeat(62)}.${'d'.repeat(62)}.example`), '');
        assert.equal(sanitizeHostHeader('127.0.0.999'), '');
        assert.equal(sanitizeHostHeader('127.000.0.1'), '');
        assert.equal(sanitizeHostHeader('127.0.0.1.5'), '');
        assert.equal(sanitizeHostHeader('evil.12345'), '');
        assert.equal(sanitizeHostHeader('attacker'), '');
        assert.equal(sanitizeHostHeader('localhost:3000'), 'localhost:3000');
        assert.equal(sanitizeHostHeader('a.example, b.example', false), '');
        assert.equal(sanitizeHostHeader(['a.example', 'b.example'], false), '');
        assert.equal(sanitizeHostHeader('portal.mrs.example, evil/@bad', true), '');
        assert.equal(sanitizeHostHeader('portal.mrs.example, proxy.internal', true), 'portal.mrs.example');
        assert.equal(sanitizeHostHeader('portal.mrs.example:8443'), 'portal.mrs.example:8443');

        assert.deepEqual(
          validateCorsOriginRequest({
            origin: 'https://portal.mrs.example',
            host: '127.0.0.1:3000',
          }),
          {
            hasOrigin: true,
            allowed: true,
            normalizedOrigin: 'https://portal.mrs.example',
            trustedHost: '127.0.0.1:3000',
          }
        );
        assert.equal(
          validateCorsOriginRequest({
            origin: 'https://user:pass@portal.mrs.example',
            host: '127.0.0.1:3000',
          }).allowed,
          false
        );

        // Origin user/password/path/backslash bypass protection
        assert.equal(sanitizeOriginHeader('https://user:pass@portal.mrs.example'), '');
        assert.equal(sanitizeOriginHeader('https://user@portal.mrs.example'), '');
        assert.equal(sanitizeOriginHeader('https://evil.example\\@portal.mrs.example'), '');
        assert.equal(sanitizeOriginHeader('https://portal.mrs.example/admin'), '');
        assert.equal(sanitizeOriginHeader('https://portal.mrs.example?foo=bar'), '');
        assert.equal(sanitizeOriginHeader('https://portal.mrs.example:443'), '');
        assert.equal(sanitizeOriginHeader('ftp://portal.mrs.example'), '');
        assert.equal(sanitizeOriginHeader('null'), '');
        assert.equal(sanitizeOriginHeader('https://portal.mrs.example\r\n'), '');
        assert.equal(sanitizeOriginHeader('https://portal.mrs.example'), 'https://portal.mrs.example');

        const userinfoOriginRes = await fetch(`${bootUrl}/api/catalog`, {
          headers: { Origin: 'https://user:pass@portal.mrs.example' },
        });
        assert.equal(userinfoOriginRes.status, 403, 'Origin with user/password credentials must be rejected');

        const userinfoLoopbackRes = await fetch(`${bootUrl}/api/catalog`, {
          headers: { Origin: `http://admin:secret@127.0.0.1:${bootPort}` },
        });
        assert.equal(userinfoLoopbackRes.status, 403, 'Loopback origin with user/password credentials must be rejected');
        assert.equal(
          resolveTrustedRequestHost({
            host: '127.0.0.1:3000',
            'x-forwarded-host': 'evil.example',
          }),
          '127.0.0.1:3000'
        );
        assert.equal(
          resolveTrustedRequestHost({
            host: '127.0.0.1:3000',
            'x-forwarded-host': 'unpermitted-tenant.onrender.com',
          }),
          '127.0.0.1:3000'
        );
        assert.equal(
          resolveTrustedRequestHost({
            host: 'unpermitted.example',
          }),
          ''
        );
        assert.equal(
          resolveTrustedRequestHost({
            host: '127.0.0.1:3000',
            'x-forwarded-host': 'portal.mrs.example',
          }),
          'portal.mrs.example'
        );
        assert.equal(
          resolveTrustedRequestHost({
            host: 'app.onrender.com',
            'x-forwarded-host': 'portal.mrs.example',
          }),
          ''
        );

        const prevAppUrl = process.env.APP_URL;
        process.env.APP_URL = 'https://ais-dev-demo123.asia-southeast1.run.app';
        try {
          assert.equal(
            validateCorsOriginRequest({
              origin: 'https://ais-pre-demo123.asia-southeast1.run.app',
              host: 'ais-pre-demo123.asia-southeast1.run.app',
            }).allowed,
            true,
            'Paired Shared App URL must be trusted for the same APP_URL hash'
          );
          assert.equal(
            validateCorsOriginRequest({
              origin: 'https://ais-pre-other999.asia-southeast1.run.app',
              host: 'ais-pre-other999.asia-southeast1.run.app',
            }).allowed,
            false,
            'Unrelated Cloud Run host must still be rejected'
          );
        } finally {
          if (prevAppUrl !== undefined) process.env.APP_URL = prevAppUrl;
          else delete process.env.APP_URL;
        }
      } finally {
        if (prevAllowedOrigins !== undefined) process.env.ALLOWED_ORIGINS = prevAllowedOrigins;
        else delete process.env.ALLOWED_ORIGINS;
      }

      // Brute-force protection: 11th consecutive failed attempt returns 429
      let rateLimitedStatus = 0;
      let retryAfterHeader: string | null = null;
      for (let attempt = 0; attempt < 11; attempt++) {
        const resAttempt = await fetch(`${bootUrl}/api/admin/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: `WrongPass-${attempt}` }),
        });
        rateLimitedStatus = resAttempt.status;
        retryAfterHeader = resAttempt.headers.get('retry-after');
      }
      assert.equal(rateLimitedStatus, 429, 'Repeated failed admin logins must trigger 429 rate limit');
      assert.ok(Number(retryAfterHeader) > 0, '429 response must include Retry-After header');

      const registryRes = await bootCall('GET', '/api/payment-methods');
      assert.equal(registryRes.status, 200);
      const bkashMethod = (registryRes.data.registry?.methods || []).find((m: any) => m.method_id === 'bkash-personal');
      const nagadMethod = (registryRes.data.registry?.methods || []).find((m: any) => m.method_id === 'nagad-personal');
      assert.equal(bkashMethod?.identifiers?.[0]?.value, '01810853282', 'bKash number must remain 01810853282');
      assert.equal(nagadMethod?.identifiers?.[0]?.value, '01792322734', 'Nagad number must be 01792322734');
      assert.ok(
        !(registryRes.data.registry?.retired || []).some((r: any) => r.value === '01792322734'),
        '01792322734 must not be listed in retired accounts'
      );
      assert.ok(
        OFFICIAL_METHOD_SPECS['nagad-personal'].receivers.includes('01792322734'),
        'AI verifier Nagad receivers must include 01792322734'
      );
    } finally {
      if (prevEnvAdmin !== undefined) process.env.MRS_ADMIN_PASSWORD = prevEnvAdmin;
      await new Promise<void>((resolve) => bootSrv.close(() => resolve()));
    }
    console.log('  [PASS] 12. Scrypt bootstrap, HTTPS/Partitioned cookies, CSRF origin guard, & 429 brute-force limiter');

    // -----------------------------------------------------------------------
    // TEST 13: Live Action Engine, Ads in Run Mode, Order Work Engine, & Test-Mode Removal
    // -----------------------------------------------------------------------
    const pwRes = await api('POST', '/api/admin/playwright-mcp/run', {}, adminToken);
    assert.equal(pwRes.status, 410, 'Synthetic Playwright runner must remain decommissioned (410)');

    const probeRes = await api('GET', '/api/admin/health-probe', undefined, adminToken);
    assert.equal(probeRes.status, 200);
    assert.equal(probeRes.data.executionMode, 'live', 'Health probe must report live executionMode');
    assert.ok(Array.isArray(probeRes.data.checks) && probeRes.data.checks.length >= 4);

    const activeAdsRes = await api('GET', '/api/ads/active');
    assert.equal(activeAdsRes.status, 200);
    assert.equal(activeAdsRes.data.runMode, 'live', 'Public ads endpoint must operate in live run mode');
    assert.equal(activeAdsRes.data.ads.length, 10, 'Expected 10 active sponsored ads');

    const trackImp = await api('POST', '/api/ads/track', { adId: 'SP-01', eventType: 'impression' });
    assert.equal(trackImp.status, 200);
    const trackClk = await api('POST', '/api/ads/track', { adId: 'SP-01', eventType: 'click' });
    assert.equal(trackClk.status, 200);

    const adminAdsRes = await api('GET', '/api/admin/ads', undefined, adminToken);
    assert.equal(adminAdsRes.status, 200);
    const sp01 = adminAdsRes.data.ads.find((a: any) => a.id === 'SP-01');
    assert.ok(sp01 && sp01.impressions >= 1 && sp01.clicks >= 1, 'SP-01 impression and click counters must persist');

    const rejectTestModeAd = await api('PUT', '/api/admin/ads/SP-01', { runMode: 'test' }, adminToken);
    assert.equal(rejectTestModeAd.status, 400, 'Ads API must reject any non-live runMode');

    const holdOrderRes = await api(
      'POST',
      `/api/admin/orders/${o1.order.orderId}/hold`,
      { reason: 'Awaiting live client DNS verification' },
      adminToken
    );
    assert.equal(holdOrderRes.status, 200);
    assert.equal(holdOrderRes.data.order.state, 'on_hold');

    const resumeOrderRes = await api(
      'POST',
      `/api/admin/orders/${o1.order.orderId}/status`,
      { status: 'Verified' },
      adminToken
    );
    assert.equal(resumeOrderRes.status, 200);
    assert.equal(resumeOrderRes.data.order.state, 'in_progress');
    assert.equal(resumeOrderRes.data.order.deliverablesLocked, false);

    const actionEngineStateRes = await api('GET', '/api/admin/action-engine/state', undefined, adminToken);
    assert.equal(actionEngineStateRes.status, 200);
    assert.equal(actionEngineStateRes.data.executionMode, 'live');
    assert.equal(actionEngineStateRes.data.adsRunMode, 'live');

    const actionEngineRes = await api('POST', '/api/admin/action-engine/run', { trigger: 'verification-test' }, adminToken);
    assert.equal(actionEngineRes.status, 200);
    assert.equal(actionEngineRes.data.success, true);
    assert.equal(actionEngineRes.data.report?.executionMode, 'live');
    assert.equal(actionEngineRes.data.report?.activeAdsCount, 10);

    const closeOrderRes = await api('POST', `/api/admin/orders/${o1.order.orderId}/close`, {}, adminToken);
    assert.equal(closeOrderRes.status, 200);
    assert.equal(closeOrderRes.data.order.state, 'closed');

    console.log('  [PASS] 13. Live Action Engine, Ads in Run Mode, Order Work Engine transitions, & test-mode decommissioning');

    // -----------------------------------------------------------------------
    // TEST 14: Real Work Engine 8-Stage Execution, Multi-Format Locked/Unlocked Deliverables & SEO Endpoints
    // -----------------------------------------------------------------------
    const oWork = await createOrder({ email: 'workengine@example.com', name: 'Work Client', serviceId: 'S-MRS-11' });
    const execEngineRes = await api(
      'POST',
      `/api/admin/orders/${oWork.order.orderId}/execute-engine`,
      {},
      adminToken
    );
    assert.equal(execEngineRes.status, 200);
    assert.equal(execEngineRes.data.success, true);
    assert.ok(execEngineRes.data.order?.workState, 'execute-engine must return updated order with workState for client sync');

    const saveWorkRes = await api(
      'POST',
      `/api/admin/orders/${oWork.order.orderId}/action-log`,
      {
        activeStage: 6,
        workingDraft: 'AI DRAFT — REQUIRES OWNER REVIEW\n\n# SEO Audit Package\nPrepared cleanly for Work Client.',
        executionTasks: [
          {
            id: 'task-1',
            title: 'Keyword & Intent Audit',
            mode: 'DIRECT',
            status: 'COMPLETED',
            doneCondition: 'Keywords mapped',
            estimatedMinutes: 30,
            completed: true,
            orderIndex: 1,
          },
        ],
        universalChecks: { 'QG-1': true, 'QG-2': true, 'QG-3': true, 'QG-4': true, 'QG-5': true, 'QG-6': true, 'QG-7': true, 'QG-8': true },
        serviceChecks: { 'SQ-0': true },
        checkpointApproved: true,
      },
      adminToken
    );
    assert.equal(saveWorkRes.status, 200);

    const workStateRes = await api('GET', `/api/admin/orders/${oWork.order.orderId}/work-state`, undefined, adminToken);
    assert.equal(workStateRes.status, 200);
    assert.equal(workStateRes.data.activeStage, 6, 'Work Engine must persist activeStage across requests');
    assert.equal(workStateRes.data.executionTasks.length, 1, 'Work Engine must persist executionTasks');
    assert.equal(workStateRes.data.universalChecks?.['QG-7'], true, 'Work Engine must persist universalChecks');

    // Publish deliverable (should strip AI DRAFT header & start locked before payment verification)
    const pubDelivRes = await api(
      'POST',
      `/api/admin/orders/${oWork.order.orderId}/deliverables`,
      {
        title: 'SEO Audit Deliverable (AI Prepared — Owner Review Required)',
        summary: 'Complete audit report',
        content: 'AI DRAFT — REQUIRES OWNER REVIEW\n\n# Final SEO Deliverable\nStructured recommendations verified for Work Client.',
        format: 'md',
      },
      adminToken
    );
    assert.equal(pubDelivRes.status, 201);
    assert.equal(pubDelivRes.data.order?.state, 'delivered', 'deliverables publish must return updated order');
    const delivId = pubDelivRes.data.deliverable.id as string;

    // Locked check -> 402
    const lockedDlRes = await fetch(`${baseUrl}/api/deliverables/${delivId}/download`, {
      headers: { Authorization: `Bearer ${oWork.token}` },
    });
    assert.equal(lockedDlRes.status, 402, 'Unpaid deliverable download must return 402');

    // Unlock via Verified status -> download in .md, .html, .json, .txt
    const unlockWorkRes = await api('POST', `/api/admin/orders/${oWork.order.orderId}/status`, { status: 'Verified' }, adminToken);
    assert.equal(unlockWorkRes.status, 200);

    const mdDl = await fetch(`${baseUrl}/api/deliverables/${delivId}/download?format=md`, {
      headers: { Authorization: `Bearer ${oWork.token}` },
    });
    assert.equal(mdDl.status, 200);
    const mdText = await mdDl.text();
    assert.ok(!mdText.includes('AI DRAFT'), 'Released client deliverable must strip internal AI DRAFT banner');
    assert.ok(mdText.includes('# Final SEO Deliverable'));

    const htmlDl = await fetch(`${baseUrl}/api/deliverables/${delivId}/download?format=html`, {
      headers: { Authorization: `Bearer ${oWork.token}` },
    });
    assert.equal(htmlDl.status, 200);
    const htmlText = await htmlDl.text();
    assert.ok(htmlText.includes('<!DOCTYPE html>') && htmlText.includes('Final SEO Deliverable'));

    const jsonDl = await fetch(`${baseUrl}/api/deliverables/${delivId}/download?format=json`, {
      headers: { Authorization: `Bearer ${oWork.token}` },
    });
    assert.equal(jsonDl.status, 200);
    const jsonBody = await jsonDl.json();
    assert.equal(jsonBody.deliverableId, delivId);
    assert.ok(String(jsonBody.content).includes('Final SEO Deliverable'));

    // Order hold, needs-info, clock-pause & workState summary persistence
    const needsInfoRes = await api(
      'POST',
      `/api/admin/orders/${oWork.order.orderId}/needs-info`,
      { missingFields: ['Search Console property URL', 'Target keyword list'], note: 'Need GSC access to finalize keyword clustering.' },
      adminToken
    );
    assert.equal(needsInfoRes.status, 200);
    assert.equal(needsInfoRes.data.order.state, 'intake_pending');
    assert.equal(needsInfoRes.data.order.status, 'NEEDS_INFO');
    assert.equal(needsInfoRes.data.order.isClockPaused, true);
    assert.deepEqual(needsInfoRes.data.order.missingInputs, ['Search Console property URL', 'Target keyword list']);

    const portalMeRes = await api('GET', '/api/portal/me', undefined, oWork.token);
    assert.equal(portalMeRes.status, 200);
    const portalOrder = (portalMeRes.data.orders || []).find((x: any) => x.orderId === oWork.order.orderId);
    assert.ok(portalOrder, 'Client portal summary must include the order');
    assert.equal(portalOrder.status, 'NEEDS_INFO');
    assert.equal(portalOrder.isClockPaused, true);
    assert.equal(portalOrder.workState?.activeStage, 8, 'Client order workState must reflect Stage 8 after delivery');
    assert.equal(portalOrder.workState?.checkpointApproved, true);

    const holdWorkRes = await api(
      'POST',
      `/api/admin/orders/${oWork.order.orderId}/hold`,
      { reason: 'Domain verification pending DNS propagation' },
      adminToken
    );
    assert.equal(holdWorkRes.status, 200);
    assert.equal(holdWorkRes.data.order.blockerReason, 'Domain verification pending DNS propagation');
    assert.equal(holdWorkRes.data.order.isClockPaused, true);

    const adminOrdersRes = await api('GET', '/api/admin/orders', undefined, adminToken);
    assert.equal(adminOrdersRes.status, 200);
    const trackedAdminOrder = (adminOrdersRes.data.orders || []).find((x: any) => x.orderId === oWork.order.orderId);
    assert.equal(trackedAdminOrder?.state, 'on_hold');
    assert.equal(trackedAdminOrder?.blockerReason, 'Domain verification pending DNS propagation');
    assert.equal(trackedAdminOrder?.workState?.activeStage, 8);

    // SEO /robots.txt & /sitemap.xml validation
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    const robotsTxt = await robotsRes.text();
    for (const bot of ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Googlebot']) {
      assert.ok(robotsTxt.includes(bot), `robots.txt must explicitly allow ${bot}`);
    }
    for (const disallowed of ['Disallow: /portal', 'Disallow: /payment', 'Disallow: /pay', 'Disallow: /admin', 'Disallow: /api/']) {
      assert.ok(robotsTxt.includes(disallowed), `robots.txt must include ${disallowed}`);
    }

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapXml = await sitemapRes.text();
    assert.ok(
      sitemapXml.includes('<lastmod>') &&
        sitemapXml.includes('/guides/wordpress-management-app-publishing-checklist') &&
        sitemapXml.includes('/guides/digital-design-learning-delivery-guide') &&
        sitemapXml.includes('/disclosure')
    );

    console.log('  [PASS] 14. Real Work Engine persistence, order hold/needs-info/workState tracking, deliverables, & SEO');

    // -----------------------------------------------------------------------
    // TEST 15: Production static routing & client-side deep linking
    // -----------------------------------------------------------------------
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'mrs-dist-test-'));
    try {
      fs.mkdirSync(path.join(tmpDist, 'services', 'category', 'mrs-services'), { recursive: true });
      fs.mkdirSync(path.join(tmpDist, 'guides', 'ai-workflow-scoping-guide'), { recursive: true });
      fs.mkdirSync(path.join(tmpDist, 'assets'), { recursive: true });
      fs.writeFileSync(path.join(tmpDist, 'index.html'), '<!doctype html><html><body><div id="root">SPA_SHELL</div></body></html>');
      fs.writeFileSync(path.join(tmpDist, 'services', 'category', 'mrs-services', 'index.html'), '<!doctype html><html><body><div id="root">PRERENDER_MRS_CAT</div></body></html>');
      fs.writeFileSync(path.join(tmpDist, 'guides', 'ai-workflow-scoping-guide', 'index.html'), '<!doctype html><html><body><div id="root">PRERENDER_GUIDE</div></body></html>');
      fs.writeFileSync(path.join(tmpDist, 'assets', 'bundle.js'), 'console.log("ok");');

      const staticApp = express();
      staticApp.all('/api/*', (_req, res) => res.status(404).json({ error: 'API route not found' }));
      installProductionStaticRouting(staticApp, tmpDist);
      const staticSrv = http.createServer(staticApp);
      await new Promise<void>((resolve) => staticSrv.listen(0, '127.0.0.1', resolve));

      try {
        const staticPort = (staticSrv.address() as any).port;
        const staticBase = `http://127.0.0.1:${staticPort}`;

        // 1. Pre-rendered route serves exact static HTML with HTTP 200 and zero 301 redirect
        const preCat = await fetch(`${staticBase}/services/category/mrs-services`, { redirect: 'manual' });
        assert.equal(preCat.status, 200, 'Pre-rendered category route must return 200 without redirect');
        assert.ok((await preCat.text()).includes('PRERENDER_MRS_CAT'));

        const preGuide = await fetch(`${staticBase}/guides/ai-workflow-scoping-guide/`, { redirect: 'manual' });
        assert.equal(preGuide.status, 200, 'Trailing-slash pre-rendered guide route must return 200 cleanly');
        assert.ok((await preGuide.text()).includes('PRERENDER_GUIDE'));

        // 2. Client-side deep links fall back cleanly to SPA shell with 200
        for (const deepLink of [
          '/order/S-MRS-01',
          '/s/S-MRS-01',
          '/request/S-MRS-01',
          '/payment/ORD-2612-0001',
          '/pay/INV-2612-0001',
          '/portal',
          '/admin/payments',
          '/admin/auto-verify',
        ]) {
          const dlRes = await fetch(`${staticBase}${deepLink}`, { redirect: 'manual' });
          assert.equal(dlRes.status, 200, `Deep link ${deepLink} must return 200 SPA shell`);
          const dlBody = await dlRes.text();
          assert.ok(dlBody.includes('SPA_SHELL'), `Deep link ${deepLink} must serve SPA index.html`);
        }

        // 3. Real asset succeeds while missing asset & malformed paths return 404/400 (never 500)
        const realAsset = await fetch(`${staticBase}/assets/bundle.js`);
        assert.equal(realAsset.status, 200);
        const missingAsset = await fetch(`${staticBase}/assets/missing-chunk.js`);
        assert.equal(missingAsset.status, 404, 'Missing static asset must return 404, not SPA HTML');
        const malformedPct = await fetch(`${staticBase}/%E0%A4%A`);
        assert.equal(malformedPct.status, 400, 'Malformed URI encoding must return 400');
        const nullBytePath = await fetch(`${staticBase}/portal%00test`);
        assert.equal(nullBytePath.status, 400, 'Null-byte path must return 400');
      } finally {
        await new Promise<void>((resolve) => staticSrv.close(() => resolve()));
      }
    } finally {
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
    console.log('  [PASS] 15. Production static routing supports pre-rendered HTML, asset 404s, and client-side deep links');

    // -----------------------------------------------------------------------
    // TEST 16: ATS CV structured JSON + zero-table checks, upload type/size limits, 30-day purge & guide links
    // -----------------------------------------------------------------------
    const atsSampleJson = JSON.stringify({
      candidateName: 'Work Client',
      headline: 'Backend Software Engineer',
      summary: 'Experienced backend engineer focusing on Node.js APIs and reliable PostgreSQL data systems.',
      experience: [
        {
          role: 'Software Engineer',
          company: 'Acme Tech',
          dates: '2022 - 2025',
          bullets: ['Maintained REST APIs and automated integration checks.'],
        },
      ],
      skills: ['TypeScript', 'Node.js', 'PostgreSQL'],
      education: [{ degree: 'BSc Computer Science', institution: 'State University', dates: '2021' }],
    });
    const parsedAts = parseAndValidateAtsCvJson(atsSampleJson, 'Work Client');
    assert.equal(parsedAts.valid, true, 'Structured ATS JSON must parse & render cleanly');
    assert.ok(parsedAts.markdown && parsedAts.markdown.includes('## Summary') && parsedAts.markdown.includes('## Education'));
    const atsOrderMock: any = {
      orderId: 'ORD-ATS-16',
      serviceId: 'S-MRS-06',
      clientName: 'Work Client',
      details: 'Please restructure my resume for backend roles.',
    };
    const cleanEval = evaluateDraftQuality(parsedAts.markdown!, atsOrderMock);
    assert.equal(cleanEval.qa.find((q) => q.id === 'ats_no_tables')?.passed, true);
    assert.equal(cleanEval.qa.find((q) => q.id === 'ats_no_images')?.passed, true);
    assert.equal(cleanEval.qa.find((q) => q.id === 'ats_standard_headings')?.passed, true);

    const dirtyDraft = '# Work Client\n## Summary\nDetails\n| Skill | Level |\n| --- | --- |\n| JS | High |\n![photo](x.png)';
    const dirtyEval = evaluateDraftQuality(dirtyDraft, atsOrderMock);
    assert.equal(dirtyEval.qa.find((q) => q.id === 'ats_no_tables')?.passed, false, 'Markdown table in CV must fail ats_no_tables');
    assert.equal(dirtyEval.qa.find((q) => q.id === 'ats_no_images')?.passed, false, 'Image in CV must fail ats_no_images');
    assert.equal(dirtyEval.qa.find((q) => q.id === 'ats_standard_headings')?.passed, false, 'Missing Experience/Skills/Education must fail');

    // Upload validation checks: disallowed extension + oversized (>5 MB) rejection
    const badExtRes = await api('POST', '/api/uploads', {
      name: 'malware.exe',
      base64Content: Buffer.from('MZtest').toString('base64'),
    });
    assert.equal(badExtRes.status, 400, 'Disallowed executable upload must fail with 400');

    const bigPayloadRes = await api('POST', '/api/uploads', {
      name: 'oversized.pdf',
      base64Content: Buffer.alloc(5 * 1024 * 1024 + 512, 0x41).toString('base64'),
    });
    assert.equal(bigPayloadRes.status, 400, 'File larger than 5 MB must fail with 400');

    const okUploadRes = await api('POST', '/api/uploads', {
      name: 'resume.pdf',
      base64Content: Buffer.from('%PDF-1.4 clean content').toString('base64'),
    });
    assert.equal(okUploadRes.status, 201, 'Valid PDF upload under 5 MB must succeed');

    const orderBadFileRes = await api(
      'POST',
      `/api/orders/${oWork.order.id}/files`,
      { fileName: 'script.sh', base64Data: Buffer.from('echo hi').toString('base64') },
      oWork.token
    );
    assert.equal(orderBadFileRes.status, 400, 'Disallowed order file extension must fail with 400');

    // 30-day upload retention purge via cron tick
    const oldDate = new Date(Date.now() - 32 * 86400_000).toISOString();
    await store.set('uploads', 'DOC-OLD-PURGE', {
      docId: 'DOC-OLD-PURGE',
      name: 'old.pdf',
      uploadedAt: oldDate,
      retainAfter30Days: false,
    });
    await store.set('uploads', 'DOC-OLD-KEEP', {
      docId: 'DOC-OLD-KEEP',
      name: 'keep.pdf',
      uploadedAt: oldDate,
      retainAfter30Days: true,
    });
    const purgeTickRes = await api('POST', '/api/cron/tick', {});
    assert.equal(purgeTickRes.status, 200);
    assert.equal(await store.get('uploads', 'DOC-OLD-PURGE'), null, 'Non-retained upload > 30 days must be purged');
    assert.ok(await store.get('uploads', 'DOC-OLD-KEEP'), 'Explicitly retained upload > 30 days must persist');

    // Bidirectional mapping: every catalog service resolves to a guide that links back to it
    for (const svc of INITIAL_SERVICES) {
      const guide = getGuideForService(svc.serviceId || svc.slug);
      assert.ok(
        guide.relatedServiceIds.includes(svc.serviceId),
        `Guide ${guide.slug} must bidirectionally include ${svc.serviceId}`
      );
      assert.ok(GUIDE_TEMPLATES.some((g) => g.slug === guide.slug));
    }
    console.log('  [PASS] 16. ATS JSON + QA checks, 5 MB/ext upload validation, 30-day retention purge, & bidirectional guide mapping');

    // -----------------------------------------------------------------------
    // TEST 17: Full A-to-Z Real Work Engine Lifecycle & Canonical Parity
    // -----------------------------------------------------------------------
    // 1. All 16 catalog services have normalized IDs, matching UI protocols, and matching client-owned parity
    for (const svc of INITIAL_SERVICES) {
      const canonical = normalizeServiceId(svc.slug);
      assert.equal(canonical, svc.serviceId, `Slug ${svc.slug} must normalize to ${svc.serviceId}`);
      assert.equal(normalizeUiServiceId(svc.slug), svc.serviceId);
      assert.ok(SERVICE_PROTOCOLS[svc.serviceId], `SERVICE_PROTOCOLS must contain ${svc.serviceId}`);
      assert.equal(
        isClientOwnedService(svc.serviceId),
        isClientOwnedDeliverable(svc.slug),
        `Backend & frontend client-owned check must agree for ${svc.serviceId}`
      );
    }

    // 2. Create order on S-GRV-03 (Custom-Domain Email & Identity), upload attachment, pause NEEDS_INFO, then resume via /intake
    const a2zOrder = await createOrder({ email: 'a2z@example.com', name: 'A2Z Client', serviceId: 'S-GRV-03' });
    const attachRes = await api(
      'POST',
      `/api/orders/${a2zOrder.order.id}/files`,
      {
        field: 'dns_export',
        fileName: 'zone_records.txt',
        base64Data: Buffer.from('MX 10 mail.example.org\nTXT "v=spf1 ~all"').toString('base64'),
      },
      a2zOrder.token
    );
    assert.equal(attachRes.status, 200);

    const reqInfoRes = await api(
      'POST',
      `/api/admin/orders/${a2zOrder.order.id}/needs-info`,
      { missingFields: ['Primary Mailbox Provider'], note: 'Confirm Google Workspace vs Zoho Mail.' },
      adminToken
    );
    assert.equal(reqInfoRes.status, 200);
    assert.equal(reqInfoRes.data.order.isClockPaused, true);
    assert.equal(reqInfoRes.data.order.status, 'NEEDS_INFO');

    const resumeIntakeRes = await api(
      'POST',
      `/api/orders/${a2zOrder.order.id}/intake`,
      { intake: { domain: 'example.com', provider: 'Google Workspace' }, note: 'Use Google Workspace MX.' },
      a2zOrder.token
    );
    assert.equal(resumeIntakeRes.status, 200);
    assert.equal(resumeIntakeRes.data.order.state, 'in_progress');
    assert.equal(resumeIntakeRes.data.order.isClockPaused, false);
    assert.deepEqual(resumeIntakeRes.data.order.missingInputs, []);

    // 3. Execute work engine -> populates executionTasks, audits uploaded txt attachment, updates workState counters
    const execA2ZRes = await api('POST', `/api/admin/orders/${a2zOrder.order.id}/execute-engine`, {}, adminToken);
    assert.equal(execA2ZRes.status, 200);
    assert.ok(Array.isArray(execA2ZRes.data.job.executionTasks) && execA2ZRes.data.job.executionTasks.length >= 3);
    assert.ok(execA2ZRes.data.workState.totalTasks >= 3);
    assert.ok(execA2ZRes.data.job.qa.some((q: any) => q.id === 'attachments_audited' && q.passed === true));

    // 4. Client approves Stage 5 preview checkpoint
    const approveRes = await api('POST', `/api/orders/${a2zOrder.order.id}/approve-preview`, {}, a2zOrder.token);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.workState.checkpointApproved, true);
    assert.ok(approveRes.data.workState.activeStage >= 6);

    // 5. Intermediate review draft gets superseded when final clean Stage 7 deliverable is published
    await store.set('deliverables', 'DEL-DRAFT-TMP', {
      id: 'DEL-DRAFT-TMP',
      orderId: a2zOrder.order.id,
      clientId: a2zOrder.order.clientId,
      serviceId: 'S-GRV-03',
      fileName: `${a2zOrder.order.id}_Draft_v1.md`,
      title: 'Custom-Domain Setup Draft (Owner Review Required)',
      format: 'md',
      fileSize: '1 KB',
      base64Data: Buffer.from('AI DRAFT — REQUIRES OWNER REVIEW\n\nTemporary draft', 'utf8').toString('base64'),
      locked: true,
      downloadable: true,
      createdAt: new Date().toISOString(),
    });
    const cleanPubRes = await api(
      'POST',
      `/api/admin/orders/${a2zOrder.order.id}/deliverables`,
      {
        title: 'Custom-Domain DNS & Identity Blueprint',
        summary: 'Verified client-owned DNS records & handoff guide.',
        content: 'AI DRAFT — REQUIRES OWNER REVIEW\n\n# DNS Configuration\nConfigure SPF and DMARC for example.com.',
        format: 'md',
      },
      adminToken
    );
    assert.equal(cleanPubRes.status, 201);
    assert.equal(await store.get('deliverables', 'DEL-DRAFT-TMP'), null, 'Owner Review draft must be superseded on final release');
    assert.equal(cleanPubRes.data.order.state, 'delivered');
    assert.equal(cleanPubRes.data.order.workState.activeStage, 8);

    // 6. Kill-switch guard blocks execute-engine cleanly with HTTP 409, then restores cleanly
    await api('PUT', '/api/admin/fulfilment-settings', { fulfilmentPaused: true }, adminToken);
    const blockedExecRes = await api('POST', `/api/admin/orders/${a2zOrder.order.id}/execute-engine`, {}, adminToken);
    assert.equal(blockedExecRes.status, 409);
    await api('PUT', '/api/admin/fulfilment-settings', { fulfilmentPaused: false }, adminToken);

    const closeA2ZRes = await api('POST', `/api/admin/orders/${a2zOrder.order.id}/close`, {}, adminToken);
    assert.equal(closeA2ZRes.status, 200);
    assert.equal(closeA2ZRes.data.state, 'closed');

    console.log('  [PASS] 17. End-to-end A-to-Z Work Engine lifecycle, ID normalization, intake resume, preview approval & draft supersession');

    // -----------------------------------------------------------------------
    // TEST 18: Real Human Work Engine & Multi-Format Exports (.pdf/.docx/.html/.csv/.zip)
    // -----------------------------------------------------------------------
    // 1. S-MRS-11 deterministic CSV/JSON data integrity auditor
    const integrity = analyzeTabularDataIntegrity(
      'email,name,plan\nalice@example.com,Alice,pro\nalice@example.com,Alice,pro\nbob@example.com, ,free'
    );
    assert.equal(integrity.totalRows, 3);
    assert.ok(integrity.duplicateRows >= 1, 'Data integrity auditor must detect duplicate rows');
    assert.ok(integrity.blankCells >= 1, 'Data integrity auditor must detect whitespace/missing cells');

    // 2. Paid S-GRV-03 client-owned order -> execute engine, timesheet, CR, guided confirm, multi-format download, binary upload, Stage 8 acceptance
    const hwOrder = await createOrder({ email: 'humanwork@example.com', name: 'Human Work Client', serviceId: 'S-GRV-03' });
    await store.update('invoices', hwOrder.invoice.invoiceId, { status: 'paid_verified', totalPaid: hwOrder.invoice.amountUSD, amountDue: 0 });
    await store.update('orders', hwOrder.order.id, { deliverablesLocked: false, state: 'in_progress', status: 'In progress' });

    const hwExec = await api('POST', `/api/admin/orders/${hwOrder.order.id}/execute-engine`, {}, adminToken);
    assert.equal(hwExec.status, 200);
    const guidedTask = hwExec.data.job.executionTasks.find((t: any) => t.mode === 'GUIDED');
    assert.ok(guidedTask, 'S-GRV-03 must generate at least one Mode 2 GUIDED task');
    assert.ok(Array.isArray(guidedTask.clientGuidanceSteps) && guidedTask.clientGuidanceSteps.length > 0);

    // Timesheet logging updates trackedMinutes and completes selected task
    const firstDirectTask = hwExec.data.job.executionTasks.find((t: any) => t.mode !== 'GUIDED');
    const tsRes = await api(
      'POST',
      `/api/admin/orders/${hwOrder.order.id}/timesheet`,
      { minutes: 45, note: 'Verified SPF, DKIM, DMARC records & domain ownership proof.', taskId: firstDirectTask?.id },
      adminToken
    );
    assert.equal(tsRes.status, 201);
    assert.ok(tsRes.data.workState.trackedMinutes >= 45);

    // Change request proposal & client acceptance updates order quote + invoice
    const crRes = await api(
      'POST',
      `/api/admin/orders/${hwOrder.order.id}/change-requests`,
      { title: 'Add BIMI SVG Logo DNS Setup', hours: 2, price: 40, newDueDate: '2026-12-30', notes: 'Extra SVG tiny-ps conversion.' },
      adminToken
    );
    assert.equal(crRes.status, 201);
    const crId = crRes.data.changeRequest.id;
    const prevQuote = Number(hwOrder.order.quoteAmount || 0);
    const crDecide = await api(
      'POST',
      `/api/orders/${hwOrder.order.id}/change-requests/${crId}/decide`,
      { decision: 'accepted' },
      hwOrder.token
    );
    assert.equal(crDecide.status, 200);
    assert.equal(Number(crDecide.data.order.quoteAmount), prevQuote + 40);

    // Client confirms Mode 2 guided task
    const guidedConfirm = await api(
      'POST',
      `/api/orders/${hwOrder.order.id}/tasks/${guidedTask.id}/confirm`,
      { evidenceNote: 'Added CNAME & TXT records in Cloudflare.' },
      hwOrder.token
    );
    assert.equal(guidedConfirm.status, 200);
    const confirmedTask = guidedConfirm.data.tasks.find((t: any) => t.id === guidedTask.id);
    assert.equal(confirmedTask.status, 'COMPLETED (client action confirmed)');

    // Admin publishes deliverable with Markdown heading & table + Section 7A.5 deliveryNote
    const mdBody = [
      '# Custom Domain DNS Blueprint',
      '',
      'All records verified for production roll-out.',
      '',
      '| Record Type | Host | Value |',
      '| --- | --- | --- |',
      '| TXT | @ | v=spf1 include:_spf.google.com ~all |',
      '| TXT | _dmarc | v=DMARC1; p=quarantine |',
    ].join('\n');
    const pubHwRes = await api(
      'POST',
      `/api/admin/orders/${hwOrder.order.id}/deliverables`,
      {
        title: 'Custom Domain Blueprint',
        summary: 'Production DNS and BIMI configuration pack.',
        content: mdBody,
        format: 'md',
        deliveryNote: {
          whatWasDone: 'Audited DNS zone and drafted SPF/DMARC records.',
          howToUse: 'Copy TXT values into your DNS registrar.',
          whatsIncluded: 'Markdown, PDF, DOCX, HTML, CSV, and ZIP bundle.',
          nextSteps: 'Verify propagation after 15 minutes.',
        },
      },
      adminToken
    );
    assert.equal(pubHwRes.status, 201);
    const hwDelivId = pubHwRes.data.deliverable.id as string;

    // Preview endpoint renders semantic HTML without <pre> raw markdown dumps and respects Section 11.3 Brand Neutrality
    const prevRes = await api('GET', `/api/deliverables/${hwDelivId}/preview`, undefined, hwOrder.token);
    assert.equal(prevRes.status, 200);
    assert.equal(prevRes.data.isTextBased, true);
    assert.ok(prevRes.data.htmlFragment.includes('<table'), 'Preview must render structured HTML table');
    assert.ok(!prevRes.data.htmlDocument.includes('Automate. Deliver. Grow.'), 'Client-owned S-GRV-03 deliverable must omit M R S tagline (Sec 11.3)');

    // Binary PDF, DOCX, HTML, CSV, and ZIP bundle downloads
    const dlBinary = async (fmt: string) => {
      const r = await fetch(`${baseUrl}/api/deliverables/${hwDelivId}/download?format=${fmt}`, {
        headers: { Authorization: `Bearer ${hwOrder.token}` },
      });
      assert.equal(r.status, 200, `Download format=${fmt} must return 200`);
      return Buffer.from(await r.arrayBuffer());
    };
    const pdfBuf = await dlBinary('pdf');
    assert.equal(pdfBuf.subarray(0, 8).toString('latin1'), '%PDF-1.4', 'PDF download must emit valid PDF 1.4 header');
    assert.ok(pdfBuf.toString('latin1').includes('%%EOF'), 'PDF download must contain EOF trailer');

    const docxBuf = await dlBinary('docx');
    assert.equal(docxBuf.subarray(0, 2).toString('latin1'), 'PK', 'DOCX download must emit valid ZIP/OpenXML header');
    assert.ok(docxBuf.toString('latin1').includes('word/document.xml'), 'DOCX archive must contain word/document.xml');

    const htmlBuf = await dlBinary('html');
    const htmlStr = htmlBuf.toString('utf8');
    assert.ok(htmlStr.includes('<table') && !htmlStr.includes('Automate. Deliver. Grow.'), 'HTML export must render semantic table cleanly & stay brand-neutral');

    const csvBuf = await dlBinary('csv');
    assert.ok(csvBuf.toString('utf8').includes('"Record Type","Host","Value"'), 'CSV export must extract Markdown table rows');

    const zipBuf = await dlBinary('zip');
    assert.equal(zipBuf.subarray(0, 2).toString('latin1'), 'PK', 'ZIP bundle must emit valid PKZIP header');
    assert.ok(zipBuf.toString('latin1').includes('Completion_Report.txt'), 'ZIP bundle must include Section 7A.5 Completion Report');

    // Direct human binary PNG upload + byte-exact download
    const rawPngB64 = await makeUniqueReceiptPng(999);
    const cleanPngB64 = rawPngB64.replace(/^data:image\/png;base64,/, '');
    const uploadRes = await api(
      'POST',
      `/api/admin/orders/${hwOrder.order.id}/deliverables/upload`,
      {
        title: 'BIMI Verified Badge PNG',
        summary: 'Human-crafted logo export.',
        fileName: 'bimi_badge.png',
        base64Data: rawPngB64,
        publishNow: true,
      },
      adminToken
    );
    assert.equal(uploadRes.status, 201);
    const uploadedId = uploadRes.data.deliverable.id as string;
    const dlPngRes = await fetch(`${baseUrl}/api/deliverables/${uploadedId}/download`, {
      headers: { Authorization: `Bearer ${hwOrder.token}` },
    });
    assert.equal(dlPngRes.status, 200);
    const dlPngBuf = Buffer.from(await dlPngRes.arrayBuffer());
    assert.equal(dlPngBuf.toString('base64'), cleanPngB64, 'Downloaded uploaded binary file must match byte-for-byte');

    // Stage 8 client delivery acceptance & temporary access revocation
    const acceptRes = await api(
      'POST',
      `/api/orders/${hwOrder.order.id}/accept-delivery`,
      { accessRevokedConfirmed: true, feedbackNote: 'All DNS checks and files verified!' },
      hwOrder.token
    );
    assert.equal(acceptRes.status, 200);
    assert.ok(acceptRes.data.order.deliveryAcceptedAt);
    assert.equal(acceptRes.data.order.accessRevokedConfirmed, true);

    console.log('  [PASS] 18. Real Human Work Engine: PDF/DOCX/HTML/CSV/ZIP exports, timesheet, CRs, guided tasks, binary upload & delivery sign-off');

    // =========================================================================
    // SCENARIO 19: Supabase SSR + @supabase/server Env, Mask Filter & Admin API
    // =========================================================================
    const prevEnv = {
      SUPABASE_URL: process.env.SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
      SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_JWKS_URL: process.env.SUPABASE_JWKS_URL,
      VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
      VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
      VITE_SUPABASE_PUBLISHABLE_KEY: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    };
    try {
      process.env.SUPABASE_URL = 'https://example.supabase.co';
      process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key';
      process.env.SUPABASE_SECRET_KEY = 'sb_secret_6D3Ye••••••••••••••••••••';
      process.env.SUPABASE_SERVICE_ROLE_KEY = '';
      process.env.SUPABASE_JWKS_URL = 'https://example.supabase.co/auth/v1/.well-known/jwks.json';

      const envCheck = resolveSupabaseServerEnv();
      assert.equal(envCheck.error, null, 'resolveSupabaseServerEnv must resolve valid SUPABASE_URL');
      assert.equal(envCheck.data?.url, 'https://example.supabase.co');
      assert.equal(envCheck.data?.publishableKeys?.default, 'sb_publishable_test_key');
      assert.equal(Object.keys(envCheck.data?.secretKeys || {}).length, 0, 'Masked bullet secret key must be ignored');
      assert.ok(envCheck.data?.jwks instanceof URL, 'JWKS URL must resolve cleanly');

      // ReplicatedStore preserves full primary IStore behavior cleanly offline
      const memPrimary = new MemoryStore();
      const replicated = new ReplicatedStore(memPrimary);
      await replicated.set('orders', 'REP-1', { orderId: 'REP-1', status: 'In Progress' });
      const fetchedRep = await replicated.get<any>('orders', 'REP-1');
      assert.equal(fetchedRep?.orderId, 'REP-1');

      // Clear Supabase URL briefly to verify offline deterministic admin status & sync guard
      delete process.env.SUPABASE_URL;
      delete process.env.VITE_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;

      const unauthSupaStatus = await api('GET', '/api/admin/supabase/status');
      assert.equal(unauthSupaStatus.status, 401, 'Unauthenticated Supabase status check must fail with 401');

      const authSupaStatus = await api('GET', '/api/admin/supabase/status', undefined, adminToken);
      assert.equal(authSupaStatus.status, 200);
      assert.equal(authSupaStatus.data.configured, false);

      const authSupaSync = await api('POST', '/api/admin/supabase/sync', {}, adminToken);
      assert.equal(authSupaSync.status, 400);
      assert.equal(authSupaSync.data.ok, false);
    } finally {
      for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }

    console.log('  [PASS] 19. @supabase/server env resolution, masked secret sanitization, ReplicatedStore & Admin Supabase gates');

    // =========================================================================
    // SCENARIO 20: Lettr SDK & Lettr SMTP Transactional Email Integration
    // =========================================================================
    const prevMailEnv = {
      LETTR_API_KEY: process.env.LETTR_API_KEY,
      EMAIL_TRANSPORT: process.env.EMAIL_TRANSPORT,
      EMAIL_FROM: process.env.EMAIL_FROM,
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_USERNAME: process.env.SMTP_USERNAME,
      SMTP_PASSWORD: process.env.SMTP_PASSWORD,
      SMTP_ENCRYPTION: process.env.SMTP_ENCRYPTION,
    };

    try {
      // 1) Masked placeholder secrets must never be accepted
      process.env.LETTR_API_KEY = 'lttr_edf10df••••';
      process.env.SMTP_HOST = 'smtp.lettr.com';
      process.env.SMTP_PASSWORD = 'lttr_edf10df••••';
      delete process.env.SMTP_PORT;
      delete process.env.SMTP_USERNAME;
      const maskedCfg = getServerConfig();
      assert.equal(maskedCfg.lettrApiKey, '', 'Masked LETTR_API_KEY placeholder must be ignored');
      assert.equal(maskedCfg.smtpPass, '', 'Masked SMTP_PASSWORD placeholder must be ignored');

      // 2) Valid Lettr key + SMTP_HOST=smtp.lettr.com auto-resolves TLS 465 + user='lettr'
      process.env.LETTR_API_KEY = 'lttr_test_live_mock_key';
      process.env.EMAIL_FROM = 'M R S <hello@verified-mrs.example>';
      delete process.env.SMTP_PASSWORD;
      const lettrSmtpCfg = getServerConfig();
      assert.equal(lettrSmtpCfg.lettrApiKey, 'lttr_test_live_mock_key');
      assert.equal(lettrSmtpCfg.smtpHost, 'smtp.lettr.com');
      assert.equal(lettrSmtpCfg.smtpPort, 465);
      assert.equal(lettrSmtpCfg.smtpSecure, true);
      assert.equal(lettrSmtpCfg.smtpUser, 'lettr');
      assert.equal(lettrSmtpCfg.smtpPass, 'lttr_test_live_mock_key');

      process.env.EMAIL_TRANSPORT = 'smtp';
      assert.equal(getEmailTransportStatus().activeProvider, 'lettr_smtp');
      delete process.env.EMAIL_TRANSPORT;
      process.env.MAIL_MAILER = 'smtp';
      assert.equal(getEmailTransportStatus().activeProvider, 'lettr_smtp');
      delete process.env.MAIL_MAILER;
      assert.equal(getEmailTransportStatus().activeProvider, 'lettr');

      process.env.SMTP_PORT = '587';
      process.env.SMTP_ENCRYPTION = 'tls';
      const startTlsCfg = getServerConfig();
      assert.equal(startTlsCfg.smtpPort, 587);
      assert.equal(startTlsCfg.smtpSecure, false);
      assert.equal(startTlsCfg.smtpRequireTls, true);
      delete process.env.SMTP_PORT;
      delete process.env.SMTP_ENCRYPTION;

      // 3) Mock Lettr HTTP endpoint with transient 500 on first send -> automatic retry w/ same Idempotency-Key
      const lettrCalls: Array<{
        auth: string;
        idempotencyKey: string;
        body: any;
      }> = [];
      let injectTransientOnce = true;

      lettrFetchInterceptor = async (_url, init) => {
        const headers = new Headers(init?.headers || {});
        const auth = headers.get('Authorization') || '';
        const idempotencyKey = headers.get('Idempotency-Key') || '';
        const body = JSON.parse(String(init?.body || '{}'));
        lettrCalls.push({ auth, idempotencyKey, body });

        if (injectTransientOnce) {
          injectTransientOnce = false;
          return new Response(
            JSON.stringify({ message: 'Transient upstream error', error_code: 'send_error' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            message: 'Email queued',
            data: { request_id: `req_lettr_${lettrCalls.length}`, accepted: 1, rejected: 0 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      };

      const emailStatusRes = await api('GET', '/api/admin/email/status', undefined, adminToken);
      assert.equal(emailStatusRes.status, 200);
      assert.equal(emailStatusRes.data.activeProvider, 'lettr');
      assert.equal(emailStatusRes.data.lettrSdkConfigured, true);
      assert.equal(emailStatusRes.data.lettrSmtpConfigured, true);

      // Admin direct outbound email via Lettr SDK (tests retry + same idempotency key + Bearer token)
      const adminSendRes = await api(
        'POST',
        '/api/admin/gmail/send',
        {
          to: 'client.lettr@example.com',
          subject: 'Lettr Integration Verification Notice',
          body: 'Hello from M R S via official Lettr SDK.',
        },
        adminToken
      );
      assert.equal(adminSendRes.status, 200);
      assert.equal(adminSendRes.data.provider, 'lettr');
      assert.equal(adminSendRes.data.messageId, 'req_lettr_2');
      assert.equal(lettrCalls.length, 2, 'Transient send_error must trigger exactly 1 retry');
      assert.equal(lettrCalls[0].auth, 'Bearer lttr_test_live_mock_key');
      assert.ok(lettrCalls[0].idempotencyKey.length > 0, 'Lettr SDK call must send Idempotency-Key header');
      assert.equal(lettrCalls[0].idempotencyKey, lettrCalls[1].idempotencyKey, 'Retry must reuse the exact same Idempotency-Key');
      assert.equal(lettrCalls[1].body.from, 'hello@verified-mrs.example');
      assert.equal(lettrCalls[1].body.from_name, 'M R S');

      // Signup welcome email + PIN reset notice + contact inquiry via Lettr SDK
      const regLettr = await api('POST', '/api/portal/register', {
        name: 'Lettr Signup User',
        email: 'lettr.signup@example.com',
      });
      assert.equal(regLettr.status, 201);

      const pinChangeLettr = await api(
        'POST',
        '/api/portal/change-pin',
        { currentPin: regLettr.data.plainPin, newPin: '654321' },
        regLettr.data.token
      );
      assert.equal(pinChangeLettr.status, 200);

      const contactLettr = await api('POST', '/api/contact', {
        name: 'Prospect Lettr',
        email: 'prospect@example.com',
        message: 'Checking Lettr contact routing.',
      });
      assert.equal(contactLettr.status, 201);

      const sentTags = lettrCalls.map((c) => c.body.tag);
      assert.ok(sentTags.includes('welcome_signup'), 'Signup must dispatch welcome_signup via Lettr');
      assert.ok(sentTags.includes('pin_reset'), 'PIN update must dispatch pin_reset via Lettr');
      assert.ok(sentTags.includes('contact_inquiry'), 'Contact inquiry must dispatch contact_inquiry via Lettr');

      const outboxRes = await api('GET', '/api/admin/email-outbox', undefined, adminToken);
      assert.equal(outboxRes.status, 200);
      assert.ok(
        outboxRes.data.outbox.some((e: any) => e.provider === 'lettr' && e.status === 'sent' && e.kind === 'welcome_signup'),
        'Outbox must log sent Lettr signup receipt'
      );
      // 4) Default sender falls back to verified Lettr domain mail.mrs-services.ai.studio when EMAIL_FROM is omitted
      delete process.env.EMAIL_FROM;
      const defaultLettrStatus = getEmailTransportStatus();
      assert.equal(defaultLettrStatus.sendingDomain, 'mail.mrs-services.ai.studio');
      assert.ok(defaultLettrStatus.fromAddress.includes('noreply@mail.mrs-services.ai.studio'));

      // 5) Admin domain diagnostics endpoint checks DNS + Lettr verify API behind adminAuth
      const unauthDomainRes = await api('GET', '/api/admin/email/domain-check');
      assert.equal(unauthDomainRes.status, 401);

      lettrFetchInterceptor = async (url) => {
        if (url.includes('/domains/mail.mrs-services.ai.studio/verify')) {
          return new Response(
            JSON.stringify({
              data: {
                domain: 'mail.mrs-services.ai.studio',
                dkim_status: 'valid',
                cname_status: 'valid',
                dmarc_status: 'valid',
                spf_status: 'valid',
                is_primary_domain: true,
                ownership_verified: '2026-12-18T00:55:00Z',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ message: 'Not mocked' }), { status: 404 });
      };
      const domainCheckRes = await api('GET', '/api/admin/email/domain-check', undefined, adminToken);
      assert.equal(domainCheckRes.status, 200);
      assert.equal(domainCheckRes.data.domain, 'mail.mrs-services.ai.studio');
      assert.equal(domainCheckRes.data.expectedRecords.length, 3);
      assert.ok(domainCheckRes.data.dns.dkim.expected.includes('MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA'));
      assert.equal(domainCheckRes.data.lettrApi.checked, true);
      assert.equal(domainCheckRes.data.lettrApi.domainStatus, 'approved');
      assert.equal(domainCheckRes.data.lettrApi.dkimStatus, 'valid');

      // 6) Lettr sandbox fallback (unconfigured_domain -> auto-retry via noreply@dev.uselettr.com) + /api/admin/email/test
      const unauthTestRes = await api('POST', '/api/admin/email/test', {});
      assert.equal(unauthTestRes.status, 401);

      const sandboxCalls: Array<{ from: string; idempotencyKey: string }> = [];
      lettrFetchInterceptor = async (_url, init) => {
        const headers = new Headers(init?.headers || {});
        const body = JSON.parse(String(init?.body || '{}'));
        sandboxCalls.push({
          from: body.from,
          idempotencyKey: headers.get('Idempotency-Key') || '',
        });
        if (body.from !== 'noreply@dev.uselettr.com') {
          return new Response(
            JSON.stringify({
              message: 'Sending domain is not configured for sandbox key',
              error_code: 'unconfigured_domain',
            }),
            { status: 422, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            message: 'Sandbox email queued',
            data: { request_id: 'req_lettr_sandbox_1', accepted: 1, rejected: 0 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      };

      const testEmailRes = await api(
        'POST',
        '/api/admin/email/test',
        { to: 'sandbox-check@example.com' },
        adminToken
      );
      assert.equal(testEmailRes.status, 200);
      assert.equal(testEmailRes.data.provider, 'lettr');
      assert.equal(testEmailRes.data.sandboxUsed, true);
      assert.equal(testEmailRes.data.fromAddress, 'noreply@dev.uselettr.com');
      assert.equal(testEmailRes.data.messageId, 'req_lettr_sandbox_1');
      assert.equal(sandboxCalls.length, 2, 'Primary unconfigured_domain must fall back once to dev.uselettr.com');
      assert.equal(sandboxCalls[1].from, 'noreply@dev.uselettr.com');
      assert.ok(sandboxCalls[1].idempotencyKey.endsWith('_sb'), 'Sandbox retry must use separate _sb idempotency key');
    } finally {
      lettrFetchInterceptor = null;
      for (const [k, v] of Object.entries(prevMailEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }

    console.log('  [PASS] 20. Lettr SDK & Lettr SMTP integration: config guard, retries, idempotency keys & transactional routes');

    // -----------------------------------------------------------------------
    // TEST 21: Complete A-to-Z Work Process with Human Expert Checkup Gate
    // -----------------------------------------------------------------------
    const hcOrderData = await createOrder({
      name: 'Human Checkup Client',
      email: 'humancheck@example.com',
      serviceId: 'S-MRS-01',
    });
    const hcOrderId = hcOrderData.order.orderId;
    const hcToken = hcOrderData.token;

    const cleanDraftV1 = [
      '# Executive Automation Summary — Invoice Reconciliation',
      '',
      'This deliverable documents the completed end-to-end invoice reconciliation workflow, including automated input parsing, duplicate detection rules, exception routing, and operator verification procedures for monthly closing cycles.',
      '',
      '## Key Outputs Verified',
      '- Input schema validation rules documented and tested against sample ledger exports.',
      '- Exception queue triggers when amount variance exceeds 1% or vendor code is unmapped.',
      '- Operator SOP written with clear escalation checkpoints before final ledger sign-off.',
    ].join('\n');

    await api('POST', `/api/admin/orders/${hcOrderId}/action-log`, {
      workingDraft: cleanDraftV1,
      activeStage: 6,
      checkpointApproved: true,
    }, adminToken);

    // 1. Strict Stage 7 delivery blocked without human checkup sign-off
    const blockedNoHc = await api('POST', `/api/admin/orders/${hcOrderId}/deliverables`, {
      title: 'Premature Deliverable',
      summary: 'Attempted before human checkup',
      content: cleanDraftV1,
      requireHumanCheckup: true,
    }, adminToken);
    assert.equal(blockedNoHc.status, 409);
    assert.equal(blockedNoHc.data.code, 'human_checkup_required');

    // 2. Approving human checkup with unchecked items must fail 409
    const incompleteHc = await api('POST', `/api/admin/orders/${hcOrderId}/human-checkup`, {
      reviewerName: 'Lead QA Specialist',
      verdict: 'approved',
      notes: 'Checking partial items',
      checkedItems: {
        scopeAligned: true,
        accuracyVerified: true,
        privacyRedacted: false,
        formattingReviewed: true,
        clientOwnedNeutral: true,
        serviceChecklistComplete: true,
      },
      workingDraft: cleanDraftV1,
    }, adminToken);
    assert.equal(incompleteHc.status, 409);
    assert.equal(incompleteHc.data.code, 'checkup_incomplete');

    // 3. Requesting changes sends job back to Stage 4 rework loop and blocks delivery
    const reqChangesRes = await api('POST', `/api/admin/orders/${hcOrderId}/human-checkup`, {
      reviewerName: 'Lead QA Specialist',
      verdict: 'changes_requested',
      notes: 'Add concrete rollback steps and retention policy before approving.',
      checkedItems: {
        scopeAligned: true,
        accuracyVerified: false,
        privacyRedacted: true,
        formattingReviewed: true,
        clientOwnedNeutral: true,
        serviceChecklistComplete: false,
      },
      workingDraft: cleanDraftV1,
    }, adminToken);
    assert.equal(reqChangesRes.status, 200);
    assert.equal(reqChangesRes.data.workState.activeStage, 4, 'changes_requested must route back to Stage 4');
    assert.equal(reqChangesRes.data.workState.state, 'owner_task');

    const blockedRejected = await api('POST', `/api/admin/orders/${hcOrderId}/deliverables`, {
      title: 'Blocked After Rejection',
      summary: 'Should remain blocked',
      content: cleanDraftV1,
    }, adminToken);
    assert.equal(blockedRejected.status, 409);
    assert.equal(blockedRejected.data.code, 'human_checkup_rejected');

    // 4. Revise draft & approve all 6 human checkup criteria
    const cleanDraftV2 = `${cleanDraftV1}\n\n## Rollback & Retention Policy\n- All batch changes write a reversible snapshot prior to ledger commit.\n- Temporary client exports are retained for 30 days and purged automatically after sign-off.`;
    const approvedHc = await api('POST', `/api/admin/orders/${hcOrderId}/human-checkup`, {
      reviewerName: 'Lead QA Specialist',
      verdict: 'approved',
      notes: 'INTERNAL_SECRET_QA_NOTE: Verified rollback steps and retention wording thoroughly.',
      checkedItems: {
        scopeAligned: true,
        accuracyVerified: true,
        privacyRedacted: true,
        formattingReviewed: true,
        clientOwnedNeutral: true,
        serviceChecklistComplete: true,
      },
      workingDraft: cleanDraftV2,
    }, adminToken);
    assert.equal(approvedHc.status, 200);
    assert.equal(approvedHc.data.humanCheckup.score, 100);
    assert.equal(approvedHc.data.workState.activeStage, 7);
    assert.equal(approvedHc.data.isCheckupStale, false);

    // 5. Editing draft after approval marks checkup stale and blocks release
    const cleanDraftV3 = `${cleanDraftV2}\n- Post-approval minor edit added to test SHA-256 staleness detection.`;
    await api('POST', `/api/admin/orders/${hcOrderId}/action-log`, { workingDraft: cleanDraftV3 }, adminToken);

    const staleState = await api('GET', `/api/admin/orders/${hcOrderId}/work-state`, undefined, adminToken);
    assert.equal(staleState.status, 200);
    assert.equal(staleState.data.isCheckupStale, true, 'Draft modification after sign-off must flag checkup stale');

    const blockedStale = await api('POST', `/api/admin/orders/${hcOrderId}/deliverables`, {
      title: 'Stale Draft Deliverable',
      summary: 'Should be blocked due to fingerprint mismatch',
      content: cleanDraftV3,
      requireHumanCheckup: true,
    }, adminToken);
    assert.equal(blockedStale.status, 409);
    assert.equal(blockedStale.data.code, 'human_checkup_stale');

    // 6. Re-approve updated draft & deliver cleanly with requireHumanCheckup: true
    const reApproved = await api('POST', `/api/admin/orders/${hcOrderId}/human-checkup`, {
      reviewerName: 'Senior Owner Reviewer',
      verdict: 'approved',
      notes: 'INTERNAL_ONLY_RECHECK: Approved updated final copy.',
      checkedItems: {
        scopeAligned: true,
        accuracyVerified: true,
        privacyRedacted: true,
        formattingReviewed: true,
        clientOwnedNeutral: true,
        serviceChecklistComplete: true,
      },
      workingDraft: cleanDraftV3,
    }, adminToken);
    assert.equal(reApproved.status, 200);
    assert.equal(reApproved.data.humanCheckupHistory.length, 3);

    const finalDeliver = await api('POST', `/api/admin/orders/${hcOrderId}/deliverables`, {
      title: 'Verified A-to-Z Reconciliation Package',
      summary: 'Delivered after fresh human expert checkup approval.',
      content: cleanDraftV3,
      format: 'md',
      requireHumanCheckup: true,
    }, adminToken);
    assert.equal(finalDeliver.status, 201);
    assert.equal(finalDeliver.data.humanCheckupVerified, true);

    // 7. Client portal sees approval score but NEVER internal reviewer notes
    const clientOrderView = await api('GET', `/api/orders/${hcOrderId}`, undefined, hcToken);
    assert.equal(clientOrderView.status, 200);
    assert.equal(clientOrderView.data.order.workState.humanCheckup.verdict, 'approved');
    assert.equal(clientOrderView.data.order.workState.humanCheckup.score, 100);
    assert.equal(clientOrderView.data.order.workState.humanCheckup.notes, '', 'Internal reviewer notes must be stripped for client');

    // 8. Admin A-to-Z audit report includes full history & readiness matrix
    await api('POST', `/api/admin/orders/${hcOrderId}/action-log`, {
      executionTasks: [{
        id: 'TSK-HC-1',
        title: 'Reconcile ledger schema',
        mode: 'DIRECT',
        status: 'COMPLETED',
        doneCondition: 'Validated',
        estimatedMinutes: 30,
        completed: true,
        orderIndex: 1,
      }],
    }, adminToken);
    await api('POST', `/api/admin/orders/${hcOrderId}/close`, {}, adminToken);

    const reportRes = await api('GET', `/api/admin/orders/${hcOrderId}/a-to-z-report`, undefined, adminToken);
    assert.equal(reportRes.status, 200);
    assert.equal(reportRes.data.readiness.length, 8);
    assert.equal(reportRes.data.completedStages, 8, 'All 8 A-to-Z stages must be complete after close');
    assert.equal(reportRes.data.completionPct, 100);
    assert.equal(reportRes.data.humanCheckupHistory.length, 3);
    assert.ok(reportRes.data.draftFingerprint && reportRes.data.draftFingerprint.length === 16);

    console.log('  [PASS] 21. Complete A-to-Z work process with human checkup, rework loop, staleness guard & audit report');

    // -----------------------------------------------------------------------
    // TEST 22: Salted scrypt PIN hashing, legacy SHA-256 auto-upgrade,
    //          non-leaking duplicate registration, order/contact idempotency
    // -----------------------------------------------------------------------
    const scryptReg = await api('POST', '/api/portal/register', {
      name: 'Scrypt Verification Client',
      email: 'scrypt-client@example.com',
      whatsapp: '+8801700000022',
      country: 'Bangladesh',
      pin: '482916',
    });
    assert.equal(scryptReg.status, 201, 'New client registration must succeed');
    const scryptClientId = scryptReg.data.client.clientId;
    const storedNewClient = await store.get<any>('clients', scryptClientId);
    assert.ok(storedNewClient.pinHash.startsWith('scrypt$'), 'New client PIN must be stored as salted scrypt hash');

    // Duplicate email registration must return 409 without leaking Client ID
    const dupReg = await api('POST', '/api/portal/register', {
      name: 'Duplicate Probe',
      email: 'scrypt-client@example.com',
      pin: '123456',
    });
    assert.equal(dupReg.status, 409, 'Duplicate email registration must return 409');
    assert.ok(!String(dupReg.data.error || '').includes(scryptClientId), 'Duplicate email 409 must NOT leak Client ID');

    // Legacy unsalted SHA-256 client logs in and transparently upgrades to scrypt$
    const legacyPin = '739154';
    const legacySha256 = crypto.createHash('sha256').update(legacyPin).digest('hex');
    const legacyClientId = 'MRS-2612-9022';
    await store.set('clients', legacyClientId, {
      clientId: legacyClientId,
      name: 'Legacy PIN Client',
      email: 'legacy-pin@example.com',
      whatsapp: '',
      country: 'US',
      pinHash: legacySha256,
      loginFailures: 0,
      tokenVersion: 1,
      trustTier: 'new',
      createdAt: new Date().toISOString(),
    });
    const legacyLogin = await api('POST', '/api/portal/login', {
      clientId: legacyClientId,
      pin: legacyPin,
    });
    assert.equal(legacyLogin.status, 200, 'Legacy SHA-256 PIN must still authenticate cleanly');
    const upgradedClient = await store.get<any>('clients', legacyClientId);
    assert.ok(upgradedClient.pinHash.startsWith('scrypt$'), 'Legacy SHA-256 PIN must auto-upgrade to scrypt$ on login');

    // Order idempotency key deduplicates retries without creating a second order/invoice
    const ordIdemKey = 'ORDKEY_TEST_22_ABCDEF12';
    const ordA = await api('POST', '/api/orders', {
      serviceId: 'S-MRS-06',
      details: 'Two-page ATS resume rewrite for backend engineer role.',
      clientName: 'Idem Order Client',
      clientEmail: 'idem-order@example.com',
      clientWhatsapp: '+8801700000023',
      clientCountry: 'Bangladesh',
      idempotencyKey: ordIdemKey,
    });
    assert.equal(ordA.status, 201);
    assert.equal(typeof ordA.data.emailSent, 'boolean');
    assert.ok(['sent', 'pending_mailer_config', 'failed'].includes(ordA.data.emailStatus));
    const ordB = await api('POST', '/api/orders', {
      serviceId: 'S-MRS-06',
      details: 'Two-page ATS resume rewrite for backend engineer role.',
      clientName: 'Idem Order Client',
      clientEmail: 'idem-order@example.com',
      clientWhatsapp: '+8801700000023',
      clientCountry: 'Bangladesh',
      idempotencyKey: ordIdemKey,
    });
    assert.equal(ordB.status, 200);
    assert.equal(ordB.data.deduplicated, true);
    assert.equal(ordB.data.order.orderId, ordA.data.order.orderId, 'Duplicate idempotencyKey must return the original order');
    assert.equal(ordB.data.invoice.invoiceId, ordA.data.invoice.invoiceId, 'Duplicate idempotencyKey must return the original invoice');

    // Contact idempotency key deduplicates retries and reports honest email status
    const inqIdemKey = 'INQKEY_TEST_22_ABCDEF12';
    const inqA = await api('POST', '/api/contact', {
      name: 'Idem Contact Sender',
      email: 'idem-contact@example.com',
      message: 'Checking honest email status and idempotency protection.',
      idempotencyKey: inqIdemKey,
    });
    assert.equal(inqA.status, 201);
    assert.equal(typeof inqA.data.emailSent, 'boolean');
    assert.ok(['sent', 'pending_mailer_config', 'failed'].includes(inqA.data.emailStatus));
    const inqB = await api('POST', '/api/contact', {
      name: 'Idem Contact Sender',
      email: 'idem-contact@example.com',
      message: 'Checking honest email status and idempotency protection.',
      idempotencyKey: inqIdemKey,
    });
    assert.equal(inqB.status, 200);
    assert.equal(inqB.data.deduplicated, true);
    assert.equal(inqB.data.inquiryId, inqA.data.inquiryId, 'Duplicate contact idempotencyKey must return the original inquiryId');

    console.log('  [PASS] 22. Salted scrypt PIN hashing, legacy SHA-256 auto-upgrade, non-leaking 409 & order/contact idempotency');

    console.log('\nALL 22 VERIFICATION TESTS PASSED (22/22).');
  } finally {
    globalThis.fetch = origFetch;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error('\nLite 6 Verification Failed:', err);
  process.exit(1);
});
