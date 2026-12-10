import zlib from 'node:zlib';

export interface DeliverableRenderOptions {
  orderId: string;
  serviceName: string;
  clientName?: string;
  releasedAt?: string;
  isClientOwned: boolean;
  deliveryNote?: {
    whatWasDone?: string;
    howToUse?: string;
    whatsIncluded?: string;
    knownLimits?: string;
    nextSteps?: string;
  } | null;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Clean ASCII/WinAnsi text normalization for valid binary PDF Type1 strings
 */
function toPdfAscii(str: string): string {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u2713|\u2714/g, '[ok]')
    .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
    .replace(/\r\n/g, '\n');
}

function escapePdfString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function renderInlineMarkdownToHtml(text: string): string {
  let s = escapeHtml(text);
  // Inline code
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  // Safe http/https/mailto links only
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/gi, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return s;
}

/**
 * Converts structured Markdown into semantic HTML body elements
 */
export function renderMarkdownToHtmlBody(markdown: string): string {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let inTable = false;
  let tableHeaderDone = false;

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };
  const closeTable = () => {
    if (inTable) {
      out.push('</tbody></table>');
      inTable = false;
      tableHeaderDone = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      closeList();
      closeTable();
      if (!inCode) {
        inCode = true;
        codeLang = trimmed.slice(3).trim();
        codeLines = [];
      } else {
        out.push(
          `<pre><code${codeLang ? ` data-lang="${escapeHtml(codeLang)}"` : ''}>${escapeHtml(codeLines.join('\n'))}</code></pre>`
        );
        inCode = false;
        codeLang = '';
        codeLines = [];
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (!trimmed) {
      closeList();
      closeTable();
      continue;
    }

    if (/^---+$|^\*\*\*+$/.test(trimmed)) {
      closeList();
      closeTable();
      out.push('<hr />');
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2) {
      closeList();
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        tableHeaderDone = true;
        continue;
      }
      if (!inTable) {
        inTable = true;
        tableHeaderDone = false;
        out.push('<table><thead><tr>');
        for (const cell of cells) {
          out.push(`<th>${renderInlineMarkdownToHtml(cell)}</th>`);
        }
        out.push('</tr></thead><tbody>');
      } else {
        out.push('<tr>');
        for (const cell of cells) {
          out.push(`<td>${renderInlineMarkdownToHtml(cell)}</td>`);
        }
        out.push('</tr>');
      }
      continue;
    } else {
      closeTable();
    }

    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      closeList();
      const level = Math.min(4, hMatch[1].length);
      out.push(`<h${level}>${renderInlineMarkdownToHtml(hMatch[2])}</h${level}>`);
      continue;
    }

    if (trimmed.startsWith('> ')) {
      closeList();
      out.push(`<blockquote>${renderInlineMarkdownToHtml(trimmed.slice(2))}</blockquote>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        out.push('<ul>');
      }
      out.push(`<li>${renderInlineMarkdownToHtml(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        out.push('<ol>');
      }
      out.push(`<li>${renderInlineMarkdownToHtml(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${renderInlineMarkdownToHtml(trimmed)}</p>`);
  }

  if (inCode && codeLines.length > 0) {
    out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }
  closeList();
  closeTable();

  return out.join('\n');
}

/**
 * Generates publication-grade semantic HTML document with print stylesheet.
 * Strictly honors Section 11.3 Brand Neutrality inside client-owned assets.
 */
export function renderMarkdownToHtmlDocument(
  title: string,
  bodyMarkdown: string,
  opts: DeliverableRenderOptions
): string {
  const semanticBody = renderMarkdownToHtmlBody(bodyMarkdown);
  const cleanTitle = escapeHtml(title || opts.serviceName || 'Deliverable');
  const note = opts.deliveryNote;

  const agencyBanner = opts.isClientOwned
    ? ''
    : `<div class="agency-banner">
         <div>
           <div class="agency-name">M R S SERVICES</div>
           <div class="agency-tag">Professional Automation &amp; Digital Solutions · Automate. Deliver. Grow.</div>
         </div>
         <div class="agency-order">Order ${escapeHtml(opts.orderId)}</div>
       </div>`;

  const noteHtml =
    !opts.isClientOwned && note && (note.whatWasDone || note.howToUse || note.nextSteps)
      ? `<section class="delivery-note">
           <h3>Summary &amp; Next Steps</h3>
           ${note.whatWasDone ? `<p><strong>What Was Completed:</strong> ${escapeHtml(note.whatWasDone)}</p>` : ''}
           ${note.howToUse ? `<p><strong>How To Use:</strong> ${escapeHtml(note.howToUse)}</p>` : ''}
           ${note.nextSteps ? `<p><strong>Next Steps:</strong> ${escapeHtml(note.nextSteps)}</p>` : ''}
         </section>`
      : '';

  const footerHtml = opts.isClientOwned
    ? `<footer class="doc-footer">Prepared for ${escapeHtml(opts.clientName || 'Client')} · Reference ${escapeHtml(opts.orderId)}</footer>`
    : `<footer class="doc-footer">M R S Services · ${escapeHtml(opts.orderId)} · Released ${escapeHtml(opts.releasedAt || new Date().toISOString())}</footer>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${cleanTitle} — ${escapeHtml(opts.orderId)}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 32px 16px;
      line-height: 1.65;
      font-size: 14.5px;
    }
    .page {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 40px 44px;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
    }
    .agency-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 14px;
      margin-bottom: 24px;
    }
    .agency-name { font-weight: 800; font-size: 16px; letter-spacing: 0.04em; color: #0284c7; }
    .agency-tag { font-size: 12px; color: #475569; margin-top: 2px; }
    .agency-order { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 6px; font-weight: 700; }
    h1 { font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 10px 0; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
    h2 { font-size: 18px; font-weight: 700; color: #0f172a; margin: 24px 0 8px 0; }
    h3 { font-size: 15px; font-weight: 700; color: #1e293b; margin: 18px 0 6px 0; }
    h4 { font-size: 14px; font-weight: 700; color: #334155; margin: 14px 0 4px 0; }
    p { margin: 8px 0; }
    ul, ol { margin: 8px 0 12px 0; padding-left: 22px; }
    li { margin: 4px 0; }
    blockquote { margin: 14px 0; padding: 10px 16px; border-left: 3px solid #0284c7; background: #f1f5f9; color: #334155; border-radius: 0 6px 6px 0; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; background: #f1f5f9; padding: 1px 5px; border-radius: 4px; color: #0f172a; }
    pre { background: #0f172a; color: #e2e8f0; padding: 14px 16px; border-radius: 8px; overflow-x: auto; font-size: 12.5px; line-height: 1.5; margin: 12px 0; }
    pre code { background: transparent; color: inherit; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 20px 0; }
    .delivery-note { margin-top: 28px; padding: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
    .doc-footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: right; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .page { border: none; box-shadow: none; padding: 18px 24px; max-width: 100%; }
    }
  </style>
</head>
<body>
  <main class="page">
    ${agencyBanner}
    ${semanticBody}
    ${noteHtml}
    ${footerHtml}
  </main>
</body>
</html>`;
}

interface PdfLineSpec {
  text: string;
  font: 'F1' | 'F2' | 'F3';
  size: number;
  leading: number;
  indent: number;
  ruleBelow?: boolean;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function markdownToPdfLines(title: string, bodyMarkdown: string, opts: DeliverableRenderOptions): PdfLineSpec[] {
  const specs: PdfLineSpec[] = [];
  if (!opts.isClientOwned) {
    specs.push({
      text: `M R S SERVICES | ${toPdfAscii(opts.serviceName)} (${toPdfAscii(opts.orderId)})`,
      font: 'F2',
      size: 9,
      leading: 14,
      indent: 0,
      ruleBelow: true,
    });
  }

  const rawLines = toPdfAscii(bodyMarkdown).split('\n');
  let hasAnyH1 = false;
  for (const rl of rawLines) {
    if (/^#\s+/.test(rl.trim())) {
      hasAnyH1 = true;
      break;
    }
  }
  if (!hasAnyH1 && title) {
    specs.push({ text: toPdfAscii(title), font: 'F2', size: 16, leading: 22, indent: 0, ruleBelow: true });
    specs.push({ text: '', font: 'F1', size: 10, leading: 8, indent: 0 });
  }

  let inCode = false;
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      specs.push({ text: '', font: 'F3', size: 9, leading: 6, indent: 0 });
      continue;
    }
    if (inCode) {
      const codeChunks = rawLine.match(/.{1,82}/g) || [''];
      for (const c of codeChunks) {
        specs.push({ text: c, font: 'F3', size: 9, leading: 13, indent: 12 });
      }
      continue;
    }
    if (!trimmed) {
      specs.push({ text: '', font: 'F1', size: 10, leading: 8, indent: 0 });
      continue;
    }
    if (/^---+$/.test(trimmed)) {
      specs.push({ text: '________________________________________________________________________________', font: 'F1', size: 8, leading: 12, indent: 0 });
      continue;
    }

    const cleanInline = trimmed
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');

    const h1 = cleanInline.match(/^#\s+(.+)$/);
    if (h1) {
      for (const w of wrapText(h1[1], 62)) {
        specs.push({ text: w, font: 'F2', size: 15, leading: 20, indent: 0, ruleBelow: true });
      }
      specs.push({ text: '', font: 'F1', size: 10, leading: 4, indent: 0 });
      continue;
    }
    const h2 = cleanInline.match(/^##\s+(.+)$/);
    if (h2) {
      specs.push({ text: '', font: 'F1', size: 10, leading: 6, indent: 0 });
      for (const w of wrapText(h2[1], 70)) {
        specs.push({ text: w, font: 'F2', size: 12.5, leading: 17, indent: 0 });
      }
      continue;
    }
    const h3 = cleanInline.match(/^#{3,4}\s+(.+)$/);
    if (h3) {
      for (const w of wrapText(h3[1], 76)) {
        specs.push({ text: w, font: 'F2', size: 11, leading: 15, indent: 0 });
      }
      continue;
    }
    const bullet = cleanInline.match(/^[-*+]\s+(.+)$/);
    if (bullet) {
      const wrapped = wrapText(bullet[1], 80);
      wrapped.forEach((w, idx) => {
        specs.push({ text: `${idx === 0 ? '* ' : '  '}${w}`, font: 'F1', size: 10, leading: 14, indent: 12 });
      });
      continue;
    }
    const num = cleanInline.match(/^(\d+\.)\s+(.+)$/);
    if (num) {
      const wrapped = wrapText(num[2], 78);
      wrapped.forEach((w, idx) => {
        specs.push({ text: `${idx === 0 ? `${num[1]} ` : '   '}${w}`, font: 'F1', size: 10, leading: 14, indent: 12 });
      });
      continue;
    }

    for (const w of wrapText(cleanInline, 88)) {
      specs.push({ text: w, font: 'F1', size: 10, leading: 14, indent: 0 });
    }
  }

  return specs;
}

/**
 * Generates a genuine multi-page binary PDF 1.4 file with selectable Helvetica & Courier typography.
 */
export function generateCleanPdfBuffer(
  title: string,
  bodyMarkdown: string,
  opts: DeliverableRenderOptions
): Buffer {
  const lineSpecs = markdownToPdfLines(title, bodyMarkdown, opts);
  const pageWidth = 612; // US Letter 8.5x11
  const pageHeight = 792;
  const marginX = 52;
  const startY = 740;
  const minY = 54;

  // Paginate lines
  const pages: string[] = [];
  let cmds: string[] = [];
  let y = startY;

  const flushPage = (pageNum: number, totalPagesPlaceholder: string) => {
    // Footer page numbering
    cmds.push(
      `BT /F1 8 Tf 0.45 0.50 0.58 rg ${marginX} 30 Td (${escapePdfString(`Page ${pageNum} of ${totalPagesPlaceholder}`)}) Tj ET`
    );
    if (!opts.isClientOwned) {
      cmds.push(
        `BT /F1 8 Tf 0.45 0.50 0.58 rg 390 30 Td (${escapePdfString(`Order ${toPdfAscii(opts.orderId)}`)}) Tj ET`
      );
    }
    pages.push(cmds.join('\n'));
    cmds = [];
    y = startY;
  };

  for (const spec of lineSpecs) {
    if (y - spec.leading < minY) {
      flushPage(pages.length + 1, '__TOTAL_PAGES__');
    }
    y -= spec.leading;
    if (spec.text) {
      const textRgb = spec.font === 'F2' ? '0.06 0.09 0.16' : '0.12 0.16 0.23';
      cmds.push(
        `BT /${spec.font} ${spec.size} Tf ${textRgb} rg ${marginX + spec.indent} ${y} Td (${escapePdfString(spec.text)}) Tj ET`
      );
    }
    if (spec.ruleBelow) {
      cmds.push(`0.82 0.85 0.90 RG 0.7 w ${marginX} ${y - 4} m ${pageWidth - marginX} ${y - 4} l S`);
      y -= 4;
    }
  }
  if (cmds.length > 0 || pages.length === 0) {
    flushPage(pages.length + 1, '__TOTAL_PAGES__');
  }

  const totalPagesStr = String(pages.length);
  const finalizedStreams = pages.map((p) => p.replace(/__TOTAL_PAGES__/g, totalPagesStr));

  // Assemble PDF objects cleanly:
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, 5: F3 Courier
  // Page i -> Page obj = 6 + i*2, Content obj = 7 + i*2
  const objects: Array<{ id: number; body: string }> = [];
  const pageIds: number[] = [];
  for (let i = 0; i < finalizedStreams.length; i++) {
    const pageObjId = 6 + i * 2;
    const contentObjId = 7 + i * 2;
    pageIds.push(pageObjId);
    const stream = finalizedStreams[i];
    objects.push({
      id: pageObjId,
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentObjId} 0 R >>`,
    });
    objects.push({
      id: contentObjId,
      body: `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`,
    });
  }

  const allObjects: Array<{ id: number; body: string }> = [
    { id: 1, body: '<< /Type /Catalog /Pages 2 0 R >>' },
    { id: 2, body: `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>` },
    { id: 3, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>' },
    { id: 4, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>' },
    { id: 5, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>' },
    ...objects,
  ].sort((a, b) => a.id - b.id);

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of allObjects) {
    offsets[obj.id] = Buffer.byteLength(pdf, 'latin1');
    pdf += `${obj.id} 0 obj\n${obj.body}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${allObjects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let id = 1; id <= allObjects.length; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${allObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

// ============================================================================
// CRC32 + PURE NODE PKZIP ARCHIVE BUILDER (supports .zip and OpenXML .docx)
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBuffer(entries: Array<{ name: string; data: Buffer | string }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const fileNameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const rawBuf = typeof entry.data === 'string' ? Buffer.from(entry.data, 'utf8') : entry.data;
    const compressed = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    // Local file header (30 bytes + filename)
    const lfh = Buffer.alloc(30 + fileNameBuf.length);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4); // version needed
    lfh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    lfh.writeUInt16LE(8, 8); // method 8 = deflate
    lfh.writeUInt16LE(0, 10); // mod time
    lfh.writeUInt16LE(0x5421, 12); // mod date
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(compressed.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(fileNameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);
    fileNameBuf.copy(lfh, 30);

    // Central directory header (46 bytes + filename)
    const cdh = Buffer.alloc(46 + fileNameBuf.length);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0x0800, 8);
    cdh.writeUInt16LE(8, 10);
    cdh.writeUInt16LE(0, 12);
    cdh.writeUInt16LE(0x5421, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(compressed.length, 20);
    cdh.writeUInt32LE(rawBuf.length, 24);
    cdh.writeUInt16LE(fileNameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);
    fileNameBuf.copy(cdh, 46);

    localParts.push(lfh, compressed);
    centralParts.push(cdh);
    offset += lfh.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

/**
 * Generates an authentic Microsoft Word OpenXML (.docx) file from Markdown.
 */
export function generateCleanDocxBuffer(
  title: string,
  bodyMarkdown: string,
  opts: DeliverableRenderOptions
): Buffer {
  const lines = String(bodyMarkdown || '').replace(/\r\n/g, '\n').split('\n');
  const paragraphs: string[] = [];

  if (!opts.isClientOwned) {
    paragraphs.push(
      `<w:p><w:pPr><w:pStyle w:val="Subtitle"/></w:pPr><w:r><w:t>${escapeXml(`M R S Services | ${opts.serviceName} (${opts.orderId})`)}</w:t></w:r></w:p>`
    );
  }

  const hasH1 = lines.some((l) => /^#\s+/.test(l.trim()));
  if (!hasH1 && title) {
    paragraphs.push(
      `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>${escapeXml(title)}</w:t></w:r></w:p>`
    );
  }

  const makeRuns = (raw: string): string => {
    const segments = raw.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
    return segments
      .map((seg) => {
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return `<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${escapeXml(seg.slice(2, -2))}</w:t></w:r>`;
        }
        const cleaned = seg.replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');
        return `<w:r><w:t xml:space="preserve">${escapeXml(cleaned)}</w:t></w:r>`;
      })
      .join('');
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('```')) continue;

    const h1 = trimmed.match(/^#\s+(.+)$/);
    if (h1) {
      paragraphs.push(
        `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>${escapeXml(h1[1])}</w:t></w:r></w:p>`
      );
      continue;
    }
    const h2 = trimmed.match(/^##\s+(.+)$/);
    if (h2) {
      paragraphs.push(
        `<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>${escapeXml(h2[1])}</w:t></w:r></w:p>`
      );
      continue;
    }
    const h3 = trimmed.match(/^#{3,4}\s+(.+)$/);
    if (h3) {
      paragraphs.push(
        `<w:p><w:pPr><w:pStyle w:val="Heading3"/></w:pPr><w:r><w:t>${escapeXml(h3[1])}</w:t></w:r></w:p>`
      );
      continue;
    }
    const bullet = trimmed.match(/^[-*+]\s+(.+)$/);
    if (bullet) {
      paragraphs.push(
        `<w:p><w:pPr><w:ind w:left="360"/></w:pPr><w:r><w:t xml:space="preserve">• </w:t></w:r>${makeRuns(bullet[1])}</w:p>`
      );
      continue;
    }
    paragraphs.push(`<w:p>${makeRuns(trimmed)}</w:p>`);
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/><w:color w:val="0F172A"/></w:rPr>
    <w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="200" w:after="100"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="0F172A"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="180" w:after="80"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="0369A1"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="140" w:after="60"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="23"/><w:color w:val="1E293B"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle">
    <w:name w:val="Subtitle"/>
    <w:basedOn w:val="Normal"/>
    <w:rPr><w:i/><w:sz w:val="19"/><w:color w:val="475569"/></w:rPr>
  </w:style>
</w:styles>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: relsXml },
    { name: 'word/_rels/document.xml.rels', data: docRelsXml },
    { name: 'word/document.xml', data: documentXml },
    { name: 'word/styles.xml', data: stylesXml },
  ]);
}

/**
 * Generates clean CSV output from Markdown tables or bullet key/value rows when tabular export is requested.
 */
export function renderMarkdownToCsv(rawText: string): string {
  const trimmed = String(rawText || '').trim();
  // If already JSON array of objects, convert directly
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'object') {
        const keys = Array.from(new Set(arr.flatMap((row) => Object.keys(row || {}))));
        const escapeCell = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        return [keys.map(escapeCell).join(','), ...arr.map((row) => keys.map((k) => escapeCell(row?.[k])).join(','))].join('\n');
      }
    } catch {
      // Fallback to Markdown extraction
    }
  }

  const tableLines = trimmed
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|') && l.endsWith('|'));
  if (tableLines.length >= 2) {
    const dataRows = tableLines
      .map((l) =>
        l
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim())
      )
      .filter((cells) => !cells.every((c) => /^:?-{2,}:?$/.test(c)));
    if (dataRows.length > 0) {
      return dataRows.map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    }
  }

  // Fallback structured Section,Item CSV
  const rows: string[][] = [['Section', 'Content']];
  let currentSection = 'General';
  for (const line of trimmed.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    const h = t.match(/^#{1,4}\s+(.+)$/);
    if (h) {
      currentSection = h[1];
      continue;
    }
    const clean = t.replace(/^[-*+]\s+/, '').replace(/^\d+\.\s+/, '');
    rows.push([currentSection, clean]);
  }
  return rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
}

export function generateCompletionReportText(opts: DeliverableRenderOptions & { deliverableFiles: string[]; summary?: string }): string {
  const note = opts.deliveryNote;
  return [
    'M R S SERVICES — OFFICIAL WORK COMPLETION & DELIVERY REPORT',
    '===========================================================',
    `Order ID:      ${opts.orderId}`,
    `Service:       ${opts.serviceName}`,
    `Client:        ${opts.clientName || 'Valued Client'}`,
    `Released At:   ${opts.releasedAt || new Date().toISOString()}`,
    `Brand Policy:  ${opts.isClientOwned ? 'Client-Owned Asset (Section 11.3 Brand-Neutral Working Files)' : 'Official M R S Solution Package'}`,
    '',
    '1. DELIVERABLE BUNDLE INCLUDED:',
    ...opts.deliverableFiles.map((f) => `   - ${f}`),
    '',
    '2. WHAT WAS DONE:',
    `   ${note?.whatWasDone || opts.summary || 'Completed per verified Work Order specifications and quality checklist.'}`,
    '',
    '3. HOW TO USE & DEPLOY:',
    `   ${note?.howToUse || 'Download and inspect the primary deliverables. Let us know if any adjustments are needed.'}`,
    '',
    ...(note?.knownLimits
      ? ['4. KNOWN LIMITS / CLIENT NOTES:', `   ${note.knownLimits}`, '']
      : []),
    'REVISION POLICY:',
    `   ${note?.nextSteps || '2 free in-scope revision rounds within 7 days of delivery.'}`,
    '',
    'POST-DELIVERY SECURITY CHECK:',
    '   If temporary access credentials or preview tokens were shared for execution, please revoke/rotate them once confirmed.',
    '',
    'M R S Services | Automate. Deliver. Grow.',
  ].join('\n');
}
