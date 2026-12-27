// exportUtils.js — Safe HTML-escaped PDF Print & CSV Download helpers

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadCsv(filename, headers, rows) {
  const csvContent = [
    headers.map(h => `"${String(h ?? '').replace(/"/g, '""')}"`).join(','),
    ...rows.map(row => row.map(cell => {
      let val = String(cell ?? '').replace(/"/g, '""');
      // Prevent CSV formula injection
      if (/^[=+\-@\t\r]/.test(val)) val = `'${val}`;
      if (/^\d{10}$/.test(val)) return `"'${val}"`;
      return `"${val}"`;
    }).join(','))
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${String(filename || 'report').replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printPdfReport(title, headers, rows) {
  const safeTitle = escapeHtml(title);
  const safeHeaders = headers.map(h => `<th>${escapeHtml(h)}</th>`).join('');
  const tableRows = rows.map(row => `
    <tr>${row.map(cell => `<td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">${escapeHtml(cell)}</td>`).join('')}</tr>
  `).join('');

  const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8"/>
      <title>${safeTitle}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #1a202c; }
        h1 { font-size: 20px; font-weight: 800; color: #1a202c; margin-bottom: 4px; }
        p.meta { font-size: 11px; color: #64748b; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        thead tr { background: #1e293b; color: white; }
        thead th { padding: 10px 12px; text-align: left; font-weight: 600; }
        tbody tr:nth-child(even) { background: #f8fafc; }
        @media print { body { padding: 0; } }
      </style>
    </head>
    <body>
      <h1>CarePulse OP — ${safeTitle}</h1>
      <p class="meta">Generated on: ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
      <table>
        <thead><tr>${safeHeaders}</tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </body>
    </html>`;

  const win = window.open('', '_blank', 'noopener,noreferrer');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 400);
}

export function printOpTicketReceipt(ticket) {
  const refNo = escapeHtml(ticket.referenceNumber || ticket.txnRefNumber || ticket.bookingId || 'N/A');
  const bookingId = escapeHtml(ticket.bookingId || 'N/A');
  const tokenNo = escapeHtml(ticket.tokenNumber || '—');
  const isPaidOnlineDemo = Boolean(ticket.paymentMethod && !/counter|cash/i.test(String(ticket.paymentMethod)));
  const paymentBadge = isPaidOnlineDemo ? 'Demo — Not Paid' : 'Pay at Hospital Counter';
  const feeNote = isPaidOnlineDemo ? 'Demo — Paid kaadu (No real payment collected)' : 'Pay at Counter';

  const html = `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8"/>
      <title>CarePulse OP Ticket — ${bookingId}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Segoe UI', Roboto, Arial, sans-serif; padding: 30px; color: #1e293b; background: #f8fafc; }
        .ticket-box { border: 2px solid #cbd5e1; border-radius: 20px; padding: 28px; max-width: 620px; margin: 0 auto; background: #ffffff; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 18px; margin-bottom: 20px; gap: 12px; }
        .brand { font-size: 22px; font-weight: 900; color: #0e7490; }
        .status-badge { background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 700; padding: 6px 12px; border-radius: 9999px; border: 1px solid #fcd34d; }
        .ref-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 18px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
        .label-sm { font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
        .code { font-family: 'Courier New', monospace; font-size: 16px; font-weight: 800; color: #0f172a; margin-top: 2px; }
        .details-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
        .details-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
        .details-table td.label { color: #64748b; font-weight: 600; width: 42%; }
        .details-table td.val { color: #0f172a; font-weight: 700; }
        .footer { text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; color: #64748b; line-height: 1.5; }
        @media print { body { padding: 0; background: #fff; } }
      </style>
    </head>
    <body>
      <div class="ticket-box">
        <div class="header">
          <div>
            <div class="brand">CarePulse OP Ticket</div>
            <div style="font-size: 11px; color: #64748b; margin-top: 3px;">Outpatient Appointment Booking Pass</div>
          </div>
          <div class="status-badge">${escapeHtml(paymentBadge)}</div>
        </div>
        <div class="ref-box">
          <div>
            <div class="label-sm">Reference Number</div>
            <div class="code">${refNo}</div>
          </div>
          <div style="text-align: right;">
            <div class="label-sm">Queue Token / Booking ID</div>
            <div class="code">${tokenNo} · #${bookingId}</div>
          </div>
        </div>
        <table class="details-table">
          <tr><td class="label">Consulting Doctor</td><td class="val">${escapeHtml(ticket.doctorName || '—')} (${escapeHtml(ticket.department || 'General')})</td></tr>
          <tr><td class="label">Hospital Name</td><td class="val">${escapeHtml(ticket.hospitalName || '—')}</td></tr>
          <tr><td class="label">Appointment Date</td><td class="val">${escapeHtml(ticket.date || '—')}</td></tr>
          <tr><td class="label">Appointment Time</td><td class="val">${escapeHtml(ticket.time || '—')}</td></tr>
          <tr><td class="label">User Full Name</td><td class="val">${escapeHtml(ticket.userName || '—')}</td></tr>
          <tr><td class="label">User Phone</td><td class="val">${escapeHtml(ticket.userPhone || '—')}</td></tr>
          <tr><td class="label">OP Consultation Fee</td><td class="val">₹${escapeHtml(ticket.opFee ?? 0)} (${escapeHtml(feeNote)})</td></tr>
          <tr><td class="label">Payment Method</td><td class="val">${escapeHtml(ticket.paymentMethod || 'Pay at Hospital Counter')}</td></tr>
        </table>
        <div class="footer">
          <strong>${escapeHtml(paymentBadge)}</strong><br/>
          Present this pass at the hospital reception desk. Generated on ${escapeHtml(new Date().toLocaleString('en-IN'))}
        </div>
      </div>
    </body>
    </html>`;

  const win = window.open('', '_blank', 'noopener,noreferrer');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 400);
}
