import { jsPDF } from 'jspdf';
import { apiFetch } from '../services/api.js';
import { formatDateTime, money } from './format.js';

const resolveSettings = async (provided) => {
  if (provided) return provided;
  try {
    const response = await apiFetch('/settings');
    return response.data;
  } catch {
    return null;
  }
};

export const INVOICE_SIZES = [
  { value: 'thermal58', label: 'Thermal 58mm' },
  { value: 'thermal80', label: 'Thermal 80mm' },
  { value: 'a4', label: 'A4 Invoice' },
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online Payment' },
  { value: 'mobile_wallet', label: 'Mobile Wallet' },
  { value: 'credit', label: 'Credit / Due' },
];

export const paymentLabel = (value) =>
  PAYMENT_METHODS.find((method) => method.value === value)?.label || value || 'Cash';

const paymentStatusLabel = (value) =>
  ({ paid: 'Paid', partial: 'Partially Paid', unpaid: 'Unpaid' }[value] || value || 'Unpaid');

const SIZE_META = {
  thermal58: { widthMm: 58, htmlWidth: '58mm', font: '10px', pad: '2mm', title: '13px', mono: true },
  thermal80: { widthMm: 80, htmlWidth: '80mm', font: '12px', pad: '3mm', title: '15px', mono: true },
  a4: { widthMm: 210, htmlWidth: '100%', font: '13px', pad: '12mm', title: '22px', mono: false },
};

const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])
  );

const pdfMoney = (value) =>
  `Rs ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;

const saleProfit = (sale) =>
  (Number(sale.total) || 0) -
  (sale.items || []).reduce(
    (sum, item) => sum + (Number(item.unitCost) || 0) * (Number(item.quantity) || 0),
    0
  );

const salesmanOf = (sale) => sale.worker?.name || sale.workerName || '';

function itemRowsHtml(sale) {
  return sale.items
    .map(
      (item) => `
        <div class="item">
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-line">
            <span>${item.quantity} x ${money(item.unitPrice)}</span>
            <span>${money(item.subtotal)}</span>
          </div>
        </div>`
    )
    .join('');
}

function totalsHtml(sale) {
  const rows = [
    ['Subtotal', money(sale.subtotal)],
    sale.discount > 0 ? ['Discount', `- ${money(sale.discount)}`] : '',
    sale.tax > 0 ? [`Tax${sale.taxRate ? ` (${sale.taxRate}%)` : ''}`, money(sale.tax)] : '',
  ].filter(Boolean);

  return `
    ${rows
      .map(([label, value]) => `<div class="row"><span>${label}</span><span>${value}</span></div>`)
      .join('')}
    <div class="row total"><span>Total</span><span>${money(sale.total)}</span></div>
    <div class="row"><span>Paid</span><span>${money(sale.paidAmount)}</span></div>
    ${sale.dueAmount > 0 ? `<div class="row due"><span>Due</span><span>${money(sale.dueAmount)}</span></div>` : ''}
    <div class="row"><span>Profit</span><span>${money(saleProfit(sale))}</span></div>
  `;
}

export function buildInvoiceHtml(sale, sizeKey = 'a4', settings = null) {
  const meta = SIZE_META[sizeKey] || SIZE_META.a4;
  const isA4 = sizeKey === 'a4';
  const businessName = settings?.businessName || 'POS System';
  const contact = [settings?.phone, settings?.email].filter(Boolean).join(' • ');
  const logoHtml = settings?.logo
    ? `<img src="${escapeHtml(settings.logo)}" alt="logo" style="max-height:52px;max-width:120px;object-fit:contain;margin-bottom:4px" />`
    : '';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(sale.invoiceNumber)}</title>
<style>
  @page { size: ${isA4 ? 'A4' : `${meta.widthMm}mm auto`}; margin: ${isA4 ? '12mm' : '3mm'}; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: ${isA4 ? 'auto' : meta.htmlWidth};
    font-family: ${isA4 ? "'Helvetica Neue', Arial, sans-serif" : "'Courier New', monospace"};
    font-size: ${meta.font};
    color: #111;
    line-height: 1.35;
  }
  .wrap { padding: ${isA4 ? '0' : '0'}; }
  .store { text-align: center; margin-bottom: 6px; }
  .store h1 { margin: 0; font-size: ${meta.title}; letter-spacing: 1px; }
  .store p { margin: 2px 0 0; font-size: 0.85em; color: #444; }
  .divider { border-top: 1px dashed #333; margin: 6px 0; }
  .meta { display: flex; flex-direction: column; gap: 2px; margin-bottom: 6px; }
  .meta-row { display: flex; justify-content: space-between; gap: 8px; }
  .meta-row span:last-child { font-weight: 700; text-align: right; }
  .item { margin-bottom: 5px; }
  .item-name { font-weight: 700; word-break: break-word; }
  .item-line { display: flex; justify-content: space-between; gap: 8px; }
  .row { display: flex; justify-content: space-between; gap: 8px; margin: 2px 0; }
  .row.total { font-weight: 700; font-size: 1.15em; border-top: 1px solid #333; padding-top: 4px; margin-top: 4px; }
  .row.due { font-weight: 700; }
  .footer { text-align: center; margin-top: 8px; font-size: 0.85em; }
  .note { margin-top: 6px; font-size: 0.85em; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="store">
      ${logoHtml}
      <h1>${escapeHtml(businessName)}</h1>
      <p>Sales Invoice</p>
      ${settings?.address ? `<p>${escapeHtml(settings.address)}</p>` : ''}
      ${contact ? `<p>${escapeHtml(contact)}</p>` : ''}
    </div>
    <div class="divider"></div>
    <div class="meta">
      <div class="meta-row"><span>Invoice</span><span>${escapeHtml(sale.invoiceNumber)}</span></div>
      <div class="meta-row"><span>Date</span><span>${formatDateTime(sale.soldAt || sale.createdAt)}</span></div>
      <div class="meta-row"><span>Customer</span><span>${escapeHtml(sale.customerName || 'Walk-in Customer')}</span></div>
      <div class="meta-row"><span>Cashier</span><span>${escapeHtml(sale.createdBy?.name || 'Admin')}</span></div>
      ${salesmanOf(sale) ? `<div class="meta-row"><span>Salesman</span><span>${escapeHtml(salesmanOf(sale))}</span></div>` : ''}
    </div>
    <div class="divider"></div>
    ${itemRowsHtml(sale)}
    <div class="divider"></div>
    ${totalsHtml(sale)}
    <div class="divider"></div>
    <div class="meta">
      <div class="meta-row"><span>Payment</span><span>${escapeHtml(paymentLabel(sale.paymentMethod))}</span></div>
      <div class="meta-row"><span>Status</span><span>${escapeHtml(paymentStatusLabel(sale.paymentStatus))}</span></div>
    </div>
    ${sale.note ? `<div class="note">Note: ${escapeHtml(sale.note)}</div>` : ''}
    <div class="footer">Thank you for your purchase!</div>
  </div>
</body>
</html>`;
}

export async function printInvoice(sale, sizeKey = 'a4', providedSettings = null) {
  const settings = await resolveSettings(providedSettings);
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);

  const doc = frame.contentWindow.document;
  doc.open();
  doc.write(buildInvoiceHtml(sale, sizeKey, settings));
  doc.close();

  const run = () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } finally {
      setTimeout(() => frame.remove(), 1500);
    }
  };

  if (doc.readyState === 'complete') setTimeout(run, 200);
  else frame.onload = () => setTimeout(run, 200);
}

export async function downloadInvoicePdf(sale, sizeKey = 'a4', providedSettings = null) {
  const settings = await resolveSettings(providedSettings);
  const businessName = settings?.businessName || 'POS System';
  const contact = [settings?.phone, settings?.email].filter(Boolean).join(' • ');
  const meta = SIZE_META[sizeKey] || SIZE_META.a4;
  const isA4 = sizeKey === 'a4';
  const doc = new jsPDF({ unit: 'mm', format: isA4 ? 'a4' : [meta.widthMm, 220] });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = isA4 ? 14 : 4;
  const contentWidth = pageWidth - margin * 2;
  const baseSize = isA4 ? 10 : sizeKey === 'thermal58' ? 7 : 8;
  let y = margin;

  const ensureSpace = (needed) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage(isA4 ? 'a4' : [meta.widthMm, 220]);
      y = margin;
    }
  };

  const write = (text, { size = baseSize, bold = false, align = 'left', gap = 1 } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(20, 20, 20);
    const lines = doc.splitTextToSize(String(text ?? ''), contentWidth);
    const lineHeight = size * 0.38 + 0.8;
    for (const lineText of lines) {
      ensureSpace(lineHeight);
      const x = align === 'center' ? pageWidth / 2 : align === 'right' ? pageWidth - margin : margin;
      doc.text(lineText, x, y, { align });
      y += lineHeight;
    }
    y += gap;
  };

  const pair = (label, value, { size = baseSize, bold = false, gap = 0.6 } = {}) => {
    ensureSpace(size * 0.4 + 1);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(20, 20, 20);
    doc.text(String(label ?? ''), margin, y);
    doc.text(String(value ?? ''), pageWidth - margin, y, { align: 'right' });
    y += size * 0.38 + gap;
  };

  const divider = () => {
    ensureSpace(3);
    doc.setDrawColor(90, 90, 90);
    doc.setLineDashPattern([0.6, 0.6], 0);
    doc.line(margin, y, pageWidth - margin, y);
    doc.setLineDashPattern([], 0);
    y += 2.5;
  };

  write(businessName, { size: baseSize + (isA4 ? 8 : 4), bold: true, align: 'center', gap: 0.5 });
  write('Sales Invoice', { size: baseSize + 1, align: 'center', gap: 0.5 });
  if (settings?.address) write(settings.address, { size: baseSize - 1, align: 'center', gap: 0.2 });
  if (contact) write(contact, { size: baseSize - 1, align: 'center', gap: 1.5 });
  divider();

  pair('Invoice', sale.invoiceNumber, { bold: true });
  pair('Date', formatDateTime(sale.soldAt || sale.createdAt));
  pair('Customer', sale.customerName || 'Walk-in Customer');
  pair('Cashier', sale.createdBy?.name || 'Admin');
  if (salesmanOf(sale)) pair('Salesman', salesmanOf(sale));
  divider();

  for (const item of sale.items) {
    write(item.name, { bold: true, gap: 0.2 });
    pair(`${item.quantity} x ${pdfMoney(item.unitPrice)}`, pdfMoney(item.subtotal), {
      size: baseSize - (isA4 ? 1 : 0.5),
      gap: 0.8,
    });
  }
  divider();

  pair('Subtotal', pdfMoney(sale.subtotal), { size: baseSize });
  if (sale.discount > 0) pair('Discount', `- ${pdfMoney(sale.discount)}`, { size: baseSize });
  if (sale.tax > 0) {
    pair(`Tax${sale.taxRate ? ` (${sale.taxRate}%)` : ''}`, pdfMoney(sale.tax), { size: baseSize });
  }
  y += 1;
  divider();
  pair('Total', pdfMoney(sale.total), { size: baseSize + 2, bold: true });
  pair('Paid', pdfMoney(sale.paidAmount), { size: baseSize });
  if (sale.dueAmount > 0) pair('Due', pdfMoney(sale.dueAmount), { size: baseSize, bold: true });
  pair('Profit', pdfMoney(saleProfit(sale)), { size: baseSize });
  divider();

  pair('Payment', paymentLabel(sale.paymentMethod), { size: baseSize });
  pair('Status', paymentStatusLabel(sale.paymentStatus), { size: baseSize });
  if (sale.note) {
    y += 1;
    write(`Note: ${sale.note}`, { size: baseSize - 1 });
  }

  y += 3;
  write('Thank you for your purchase!', { size: baseSize, align: 'center' });

  doc.save(`${sale.invoiceNumber}.pdf`);
}
