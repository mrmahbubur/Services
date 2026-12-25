export const GA_MEASUREMENT_ID = 'G-1JQB5TPQJD';
export const GTM_CONTAINER_ID = 'GTM-5QRH2ZQK';

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
  }
}

function dispatchGtag(...args: any[]) {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag(...args);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(args);
    }
  } catch {
    // Non-blocking telemetry
  }
}

export function trackPageView(pagePath: string, pageTitle?: string) {
  if (typeof window === 'undefined') return;
  dispatchGtag('event', 'page_view', {
    page_path: pagePath,
    page_location: window.location.href,
    page_title: pageTitle || document.title,
    send_to: GA_MEASUREMENT_ID,
  });
}

export function trackAdEvent(
  eventType: 'ad_impression' | 'ad_click',
  ad: { id: string; title: string; category?: string; placement?: string; url?: string }
) {
  dispatchGtag('event', eventType, {
    ad_id: ad.id,
    ad_title: ad.title,
    ad_category: ad.category || 'sponsored',
    ad_placement: ad.placement || 'all',
    link_url: ad.url,
    run_mode: 'live',
    send_to: GA_MEASUREMENT_ID,
  });
}

const BLOCKED_PII_KEYS = new Set([
  'name',
  'clientName',
  'email',
  'clientEmail',
  'phone',
  'whatsapp',
  'address',
  'pin',
  'password',
  'orderId',
  'order_id',
  'clientId',
  'client_id',
  'invoiceId',
  'invoice_id',
  'trxId',
  'trx_id',
  'description',
  'notes',
  'fileName',
]);

export function trackConversionEvent(
  eventName: 'generate_lead' | 'add_payment_info',
  params: Record<string, any>
) {
  const safeParams: Record<string, any> = {};
  for (const [k, v] of Object.entries(params || {})) {
    if (!BLOCKED_PII_KEYS.has(k)) {
      safeParams[k] = v;
    }
  }
  dispatchGtag('event', eventName, {
    ...safeParams,
    run_mode: 'live',
    send_to: GA_MEASUREMENT_ID,
  });
}

export function updateConsentState(consentType: 'all' | 'essential') {
  const granted = consentType === 'all' ? 'granted' : 'denied';
  dispatchGtag('consent', 'update', {
    analytics_storage: granted,
    ad_storage: granted,
    ad_user_data: granted,
    ad_personalization: granted,
  });
}
