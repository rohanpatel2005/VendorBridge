/**
 * pdfUtils.js — Shared PDF & Print utilities for VendorBridge ERP
 * Uses jsPDF for vector-quality PDF generation (no screenshots, crisp text)
 */
import { jsPDF } from 'jspdf';

// ─── Helpers ────────────────────────────────────────────────────────────────

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(v);

/** Draw the VendorBridge branded header on a jsPDF doc */
function drawHeader(doc, title, refNumber) {
  const W = doc.internal.pageSize.getWidth();

  // Top gradient bar (simulated with rectangle)
  doc.setFillColor(99, 102, 241); // indigo-500
  doc.rect(0, 0, W, 18, 'F');

  // Company name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('VendorBridge', 14, 12);

  // Tagline
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Procurement & Vendor Management ERP', 14, 16.5);

  // Document title — right aligned
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(title, W - 14, 10, { align: 'right' });
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(refNumber, W - 14, 15, { align: 'right' });

  // Reset text color
  doc.setTextColor(30, 30, 30);

  return 26; // y cursor after header
}

/** Draw a section label */
function sectionLabel(doc, label, y) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(107, 114, 128);
  doc.text(label.toUpperCase(), 14, y);
  doc.setTextColor(30, 30, 30);
  return y + 4;
}

/** Draw a key-value pair on one row */
function kv(doc, label, value, x, y) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(label + ':', x, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text(String(value), x + 30, y);
}

/** Draw a thin horizontal rule */
function hr(doc, y, color = [229, 231, 235]) {
  doc.setDrawColor(...color);
  doc.setLineWidth(0.3);
  const W = doc.internal.pageSize.getWidth();
  doc.line(14, y, W - 14, y);
  return y + 4;
}

/** Draw a filled status badge */
function badge(doc, label, x, y, bgColor, textColor = [255, 255, 255]) {
  const pad = 3;
  doc.setFontSize(7.5);
  const w = doc.getTextWidth(label) + pad * 2;
  doc.setFillColor(...bgColor);
  doc.roundedRect(x, y - 4, w, 6, 1.5, 1.5, 'F');
  doc.setTextColor(...textColor);
  doc.setFont('helvetica', 'bold');
  doc.text(label, x + pad, y);
  doc.setTextColor(30, 30, 30);
  return x + w + 3;
}

function statusBgColor(status) {
  const map = {
    Paid: [16, 185, 129],
    Unpaid: [245, 158, 11],
    Overdue: [244, 63, 94],
    Cancelled: [107, 114, 128],
    Sent: [6, 182, 212],
    Acknowledged: [245, 158, 11],
    Completed: [16, 185, 129],
    Draft: [107, 114, 128],
    Open: [16, 185, 129],
    Closed: [244, 63, 94],
  };
  return map[status] || [99, 102, 241];
}

// ─── Invoice PDF ─────────────────────────────────────────────────────────────

/**
 * Generate and download a Tax Invoice PDF
 * @param {object} invoice
 */
export function downloadInvoicePDF(invoice) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y = drawHeader(doc, 'TAX INVOICE', invoice.invoiceNumber);

  y += 6;

  // Status badge
  badge(doc, invoice.status, 14, y, statusBgColor(invoice.status));
  y += 8;

  // ── Parties ────────────────────────────────────────────────────────────────
  y = sectionLabel(doc, 'Invoice Details', y);

  // Left column
  kv(doc, 'Invoice No', invoice.invoiceNumber, 14, y);
  kv(doc, 'Date', invoice.date, 14, y + 6);
  kv(doc, 'PO Reference', invoice.poRef, 14, y + 12);

  // Right column
  kv(doc, 'Vendor', invoice.vendor, W / 2 + 4, y);
  kv(doc, 'Email Sent', invoice.emailSent ? 'Yes' : 'No', W / 2 + 4, y + 6);

  y += 20;
  y = hr(doc, y);

  // ── Line Items table ───────────────────────────────────────────────────────
  y = sectionLabel(doc, 'Products / Services', y);

  // Table header
  doc.setFillColor(243, 244, 246);
  doc.rect(14, y, W - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(55, 65, 81);
  doc.text('Item Description', 17, y + 4.8);
  doc.text('Qty', W - 90, y + 4.8, { align: 'right' });
  doc.text('Unit Price', W - 55, y + 4.8, { align: 'right' });
  doc.text('Amount', W - 15, y + 4.8, { align: 'right' });
  y += 9;

  // Rows
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);
  invoice.products.forEach((p, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(249, 250, 251);
      doc.rect(14, y - 3.5, W - 28, 7, 'F');
    }
    doc.setFontSize(8.5);
    doc.text(p.name, 17, y + 1.5);
    doc.text(String(p.quantity), W - 90, y + 1.5, { align: 'right' });
    doc.text(fmt(p.price), W - 55, y + 1.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(fmt(p.quantity * p.price), W - 15, y + 1.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 8;
  });

  y += 2;
  y = hr(doc, y, [209, 213, 219]);

  // ── Totals ─────────────────────────────────────────────────────────────────
  const subtotal = invoice.grandTotal - invoice.tax;
  const totals = [
    { label: 'Subtotal', value: fmt(subtotal), bold: false },
    { label: 'GST (18%)', value: fmt(invoice.tax), bold: false },
  ];

  totals.forEach(({ label, value, bold }) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(107, 114, 128);
    doc.text(label, W - 70, y);
    doc.setTextColor(30, 30, 30);
    doc.text(value, W - 15, y, { align: 'right' });
    y += 6;
  });

  // Grand total row — highlighted
  doc.setFillColor(99, 102, 241);
  doc.rect(14, y - 4, W - 28, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('GRAND TOTAL', 17, y + 1.5);
  doc.text(fmt(invoice.grandTotal), W - 15, y + 1.5, { align: 'right' });
  y += 14;

  // ── Footer ─────────────────────────────────────────────────────────────────
  doc.setTextColor(107, 114, 128);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'italic');
  doc.text('This is a computer-generated document. No signature required.', 14, y);
  doc.text(`Generated on ${new Date().toLocaleDateString('en-IN')} by VendorBridge ERP`, W - 14, y, { align: 'right' });

  // Page border
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.rect(5, 5, W - 10, doc.internal.pageSize.getHeight() - 10);

  doc.save(`${invoice.invoiceNumber}.pdf`);
}

// ─── Purchase Order PDF ───────────────────────────────────────────────────────

/**
 * Generate and download a Purchase Order PDF
 * @param {object} po
 */
export function downloadPOPDF(po) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y = drawHeader(doc, 'PURCHASE ORDER', po.poNumber);

  y += 6;

  // Status badge
  badge(doc, po.status, 14, y, statusBgColor(po.status));
  y += 8;

  // ── PO Details ─────────────────────────────────────────────────────────────
  y = sectionLabel(doc, 'Order Details', y);
  kv(doc, 'PO Number', po.poNumber, 14, y);
  kv(doc, 'Issue Date', po.date, 14, y + 6);
  kv(doc, 'Vendor', po.vendor, W / 2 + 4, y);
  kv(doc, 'RFQ Reference', po.rfqTitle, W / 2 + 4, y + 6);
  y += 16;
  y = hr(doc, y);

  // ── Line Items ─────────────────────────────────────────────────────────────
  y = sectionLabel(doc, 'Line Items', y);

  // Table header
  doc.setFillColor(243, 244, 246);
  doc.rect(14, y, W - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(55, 65, 81);
  doc.text('Item Description', 17, y + 4.8);
  doc.text('Qty', W - 90, y + 4.8, { align: 'right' });
  doc.text('Unit Price', W - 55, y + 4.8, { align: 'right' });
  doc.text('Total', W - 15, y + 4.8, { align: 'right' });
  y += 9;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);
  po.items.forEach((item, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(249, 250, 251);
      doc.rect(14, y - 3.5, W - 28, 7, 'F');
    }
    doc.setFontSize(8.5);
    doc.text(item.name, 17, y + 1.5);
    doc.text(String(item.qty), W - 90, y + 1.5, { align: 'right' });
    doc.text(fmt(item.price), W - 55, y + 1.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(fmt(item.qty * item.price), W - 15, y + 1.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 8;
  });

  y += 2;
  y = hr(doc, y, [209, 213, 219]);

  // Grand total
  doc.setFillColor(99, 102, 241);
  doc.rect(14, y - 4, W - 28, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('GRAND TOTAL', 17, y + 1.5);
  doc.text(fmt(po.grandTotal), W - 15, y + 1.5, { align: 'right' });
  y += 14;

  // Terms
  y = sectionLabel(doc, 'Terms & Conditions', y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  const terms = [
    '1. Payment must be made within 30 days of invoice receipt.',
    '2. Goods must be delivered to the specified warehouse address.',
    '3. Any discrepancy must be reported within 7 days of delivery.',
    '4. This PO is legally binding upon acceptance.',
  ];
  terms.forEach((t) => {
    doc.text(t, 14, y);
    y += 5;
  });

  // Footer
  y += 4;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'italic');
  doc.text('Authorized by VendorBridge Procurement System', 14, y);
  doc.text(`Generated on ${new Date().toLocaleDateString('en-IN')}`, W - 14, y, { align: 'right' });

  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.rect(5, 5, W - 10, doc.internal.pageSize.getHeight() - 10);

  doc.save(`${po.poNumber}.pdf`);
}

// ─── Print ────────────────────────────────────────────────────────────────────

/**
 * Print an invoice using browser print with a clean white paper layout.
 * Injects a temporary styled div and triggers window.print().
 */
export function printInvoice(invoice) {
  const subtotal = invoice.grandTotal - invoice.tax;
  const rows = invoice.products.map(
    (p) => `
    <tr>
      <td>${p.name}</td>
      <td style="text-align:center">${p.quantity}</td>
      <td style="text-align:right">${fmt(p.price)}</td>
      <td style="text-align:right; font-weight:700">${fmt(p.quantity * p.price)}</td>
    </tr>`
  ).join('');

  const html = `
    <html><head><title>${invoice.invoiceNumber}</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 13px; color: #1e1e2e; padding: 32px; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
      .brand { font-size: 22px; font-weight: 800; color: #6366f1; }
      .brand small { display: block; font-size: 10px; font-weight: 400; color: #6b7280; margin-top: 2px; }
      .title { text-align: right; }
      .title h2 { font-size: 18px; color: #1e1e2e; }
      .title span { font-size: 11px; color: #6b7280; font-family: monospace; }
      .badge { display: inline-block; padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700;
               background: #d1fae5; color: #065f46; margin-bottom: 20px; }
      .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
      .info-item label { display: block; font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 3px; }
      .info-item span { font-weight: 600; font-size: 13px; }
      hr { border: none; border-top: 1px solid #e5e7eb; margin: 20px 0; }
      table { width: 100%; border-collapse: collapse; }
      thead tr { background: #f3f4f6; }
      thead th { padding: 8px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #374151; }
      thead th:last-child, thead th:nth-child(3), thead th:nth-child(2) { text-align: right; }
      tbody td { padding: 9px 12px; border-bottom: 1px solid #f3f4f6; font-size: 13px; }
      tbody tr:nth-child(even) { background: #f9fafb; }
      .totals { margin-top: 16px; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
      .totals .row { display: flex; gap: 48px; font-size: 13px; }
      .totals .row span:first-child { color: #6b7280; }
      .totals .grand { display: flex; gap: 48px; font-size: 16px; font-weight: 800;
                       background: #6366f1; color: #fff; padding: 8px 16px; border-radius: 8px; margin-top: 8px; }
      .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb;
                font-size: 10px; color: #9ca3af; display: flex; justify-content: space-between; }
      @media print { body { padding: 20px; } }
    </style></head>
    <body>
      <div class="header">
        <div>
          <div class="brand">VendorBridge <small>Procurement & Vendor Management ERP</small></div>
        </div>
        <div class="title">
          <h2>TAX INVOICE</h2>
          <span>${invoice.invoiceNumber}</span>
        </div>
      </div>
      <span class="badge">${invoice.status}</span>
      <div class="info-grid">
        <div class="info-item"><label>Invoice Number</label><span>${invoice.invoiceNumber}</span></div>
        <div class="info-item"><label>Date</label><span>${invoice.date}</span></div>
        <div class="info-item"><label>Vendor</label><span>${invoice.vendor}</span></div>
        <div class="info-item"><label>PO Reference</label><span>${invoice.poRef}</span></div>
      </div>
      <hr/>
      <table>
        <thead><tr>
          <th>Description</th><th style="text-align:center">Qty</th>
          <th style="text-align:right">Unit Price</th><th style="text-align:right">Amount</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="totals">
        <div class="row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
        <div class="row"><span>GST (18%)</span><span>${fmt(invoice.tax)}</span></div>
        <div class="grand"><span>GRAND TOTAL</span><span>${fmt(invoice.grandTotal)}</span></div>
      </div>
      <div class="footer">
        <span>This is a computer-generated document. No signature required.</span>
        <span>Generated on ${new Date().toLocaleDateString('en-IN')} · VendorBridge ERP</span>
      </div>
    </body></html>`;

  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) {
    throw new Error('Popup blocked');
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 500);
}

/**
 * Print a Purchase Order using browser print
 */
export function printPO(po) {
  const rows = po.items.map(
    (item) => `
    <tr>
      <td>${item.name}</td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:right">${fmt(item.price)}</td>
      <td style="text-align:right; font-weight:700">${fmt(item.qty * item.price)}</td>
    </tr>`
  ).join('');

  const html = `
    <html><head><title>${po.poNumber}</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 13px; color: #1e1e2e; padding: 32px; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
      .brand { font-size: 22px; font-weight: 800; color: #6366f1; }
      .brand small { display: block; font-size: 10px; font-weight: 400; color: #6b7280; margin-top: 2px; }
      .title { text-align: right; }
      .title h2 { font-size: 18px; color: #1e1e2e; }
      .title span { font-size: 11px; color: #6b7280; font-family: monospace; }
      .badge { display: inline-block; padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700;
               background: #e0e7ff; color: #3730a3; margin-bottom: 20px; }
      .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
      .info-item label { display: block; font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 3px; }
      .info-item span { font-weight: 600; font-size: 13px; }
      hr { border: none; border-top: 1px solid #e5e7eb; margin: 20px 0; }
      table { width: 100%; border-collapse: collapse; }
      thead tr { background: #f3f4f6; }
      thead th { padding: 8px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #374151; }
      thead th:last-child, thead th:nth-child(3), thead th:nth-child(2) { text-align: right; }
      tbody td { padding: 9px 12px; border-bottom: 1px solid #f3f4f6; font-size: 13px; }
      tbody tr:nth-child(even) { background: #f9fafb; }
      .grand-row { display: flex; justify-content: flex-end; margin-top: 16px; }
      .grand { display: flex; gap: 48px; font-size: 16px; font-weight: 800;
               background: #6366f1; color: #fff; padding: 8px 16px; border-radius: 8px; }
      .terms { margin-top: 32px; }
      .terms h4 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin-bottom: 10px; }
      .terms ol { padding-left: 18px; }
      .terms li { font-size: 12px; color: #6b7280; margin-bottom: 4px; }
      .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb;
                font-size: 10px; color: #9ca3af; display: flex; justify-content: space-between; }
      @media print { body { padding: 20px; } }
    </style></head>
    <body>
      <div class="header">
        <div>
          <div class="brand">VendorBridge <small>Procurement & Vendor Management ERP</small></div>
        </div>
        <div class="title">
          <h2>PURCHASE ORDER</h2>
          <span>${po.poNumber}</span>
        </div>
      </div>
      <span class="badge">${po.status}</span>
      <div class="info-grid">
        <div class="info-item"><label>PO Number</label><span>${po.poNumber}</span></div>
        <div class="info-item"><label>Issue Date</label><span>${po.date}</span></div>
        <div class="info-item"><label>Vendor</label><span>${po.vendor}</span></div>
        <div class="info-item"><label>RFQ Reference</label><span>${po.rfqTitle}</span></div>
      </div>
      <hr/>
      <table>
        <thead><tr>
          <th>Description</th><th style="text-align:center">Qty</th>
          <th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="grand-row">
        <div class="grand"><span>GRAND TOTAL</span><span>${fmt(po.grandTotal)}</span></div>
      </div>
      <div class="terms">
        <h4>Terms & Conditions</h4>
        <ol>
          <li>Payment must be made within 30 days of invoice receipt.</li>
          <li>Goods must be delivered to the specified warehouse address.</li>
          <li>Any discrepancy must be reported within 7 days of delivery.</li>
          <li>This PO is legally binding upon acceptance by the vendor.</li>
        </ol>
      </div>
      <div class="footer">
        <span>Authorized by VendorBridge Procurement System</span>
        <span>Generated on ${new Date().toLocaleDateString('en-IN')}</span>
      </div>
    </body></html>`;

  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) {
    throw new Error('Popup blocked');
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 500);
}
