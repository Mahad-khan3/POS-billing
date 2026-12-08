import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { apiFetch } from '../services/api.js';
import { formatDate, formatDateTime, money } from '../utils/format.js';

const REPORTS = [
  { value: 'summary', label: 'Summary' },
  { value: 'sales', label: 'Sales' },
  { value: 'purchases', label: 'Purchases' },
  { value: 'stock', label: 'Stock' },
  { value: 'low-stock', label: 'Low Stock' },
  { value: 'expenses', label: 'Expenses' },
  { value: 'customers', label: 'Customers' },
  { value: 'suppliers', label: 'Suppliers' },
  { value: 'payments', label: 'Payments' },
  { value: 'returns', label: 'Returns' },
];

const ranges = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
  { value: 'custom', label: 'Custom' },
];

const COLUMNS = {
  sales: [
    { label: 'Invoice', value: (row) => row.invoiceNumber },
    { label: 'Customer', value: (row) => row.customerName || 'Walk-in' },
    { label: 'Date', value: (row) => formatDate(row.soldAt) },
    { label: 'Total', value: (row) => money(row.total), align: 'right' },
    { label: 'Paid', value: (row) => money(row.paidAmount), align: 'right' },
    { label: 'Due', value: (row) => money(row.dueAmount), align: 'right' },
    { label: 'Payment', value: (row) => row.paymentStatus },
  ],
  purchases: [
    { label: 'Invoice', value: (row) => row.invoiceNumber },
    { label: 'Supplier', value: (row) => row.supplier?.name || row.supplierName },
    { label: 'Date', value: (row) => formatDate(row.purchasedAt) },
    { label: 'Total', value: (row) => money(row.total), align: 'right' },
    { label: 'Paid', value: (row) => money(row.paidAmount), align: 'right' },
    { label: 'Due', value: (row) => money(row.dueAmount), align: 'right' },
    { label: 'Status', value: (row) => row.status },
  ],
  stock: [
    { label: 'Product', value: (row) => row.name },
    { label: 'SKU', value: (row) => row.sku || '-' },
    { label: 'Category', value: (row) => row.category || '-' },
    { label: 'Stock', value: (row) => `${row.stock} ${row.unit || ''}` },
    { label: 'Cost Value', value: (row) => money(row.costValue), align: 'right' },
    { label: 'Retail Value', value: (row) => money(row.retailValue), align: 'right' },
  ],
  'low-stock': [
    { label: 'Product', value: (row) => row.name },
    { label: 'SKU', value: (row) => row.sku || '-' },
    { label: 'Stock', value: (row) => `${row.stock} ${row.unit || ''}` },
    { label: 'Threshold', value: (row) => row.lowStockThreshold },
    { label: 'Price', value: (row) => money(row.price), align: 'right' },
  ],
  expenses: [
    { label: 'Title', value: (row) => row.title },
    { label: 'Category', value: (row) => row.category },
    { label: 'Date', value: (row) => formatDate(row.expenseDate) },
    { label: 'Method', value: (row) => row.paymentMethod },
    { label: 'Amount', value: (row) => money(row.amount), align: 'right' },
  ],
  customers: [
    { label: 'Customer', value: (row) => row.name },
    { label: 'Phone', value: (row) => row.phone || '-' },
    { label: 'Sales', value: (row) => money(row.total), align: 'right' },
    { label: 'Paid', value: (row) => money(row.paid), align: 'right' },
    { label: 'Due', value: (row) => money(row.due), align: 'right' },
    { label: 'Refunds', value: (row) => money(row.refunds), align: 'right' },
    { label: 'Invoices', value: (row) => row.count },
  ],
  suppliers: [
    { label: 'Supplier', value: (row) => row.name },
    { label: 'Phone', value: (row) => row.phone || '-' },
    { label: 'Purchases', value: (row) => money(row.total), align: 'right' },
    { label: 'Paid', value: (row) => money(row.paid), align: 'right' },
    { label: 'Due', value: (row) => money(row.due), align: 'right' },
    { label: 'Refunds', value: (row) => money(row.refunds), align: 'right' },
    { label: 'Invoices', value: (row) => row.count },
  ],
  payments: [
    { label: 'Date', value: (row) => formatDate(row.paidAt) },
    { label: 'Party', value: (row) => row.partyName },
    { label: 'Type', value: (row) => row.partyType },
    { label: 'Method', value: (row) => row.method },
    { label: 'Amount', value: (row) => money(row.amount), align: 'right' },
    { label: 'Note', value: (row) => row.note || '-' },
  ],
  returns: [
    { label: 'Return #', value: (row) => row.returnNumber },
    { label: 'Type', value: (row) => row.type },
    { label: 'Invoice', value: (row) => row.invoiceNumber },
    { label: 'Party', value: (row) => row.partyName },
    { label: 'Date', value: (row) => formatDate(row.date) },
    { label: 'Qty', value: (row) => row.quantity, align: 'right' },
    { label: 'Amount', value: (row) => money(row.amount), align: 'right' },
  ],
};

const reportTitle = (type) => REPORTS.find((report) => report.value === type)?.label || 'Report';

const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])
  );

export default function Reports() {
  const [type, setType] = useState('summary');
  const [range, setRange] = useState('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (range !== 'all') params.set('range', range);
      if (range === 'custom') {
        if (from) params.set('from', from);
        if (to) params.set('to', to);
      }
      const query = params.toString();
      const response = await apiFetch(`/reports/${type}${query ? `?${query}` : ''}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [type, range, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = COLUMNS[type] || [];
  const rows = useMemo(() => (Array.isArray(data?.rows) ? data.rows : []), [data]);

  const tableHtml = () => {
    const head = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('');
    const body = rows
      .map(
        (row) =>
          `<tr>${columns
            .map((column) => `<td>${escapeHtml(column.value(row))}</td>`)
            .join('')}</tr>`
      )
      .join('');
    return `<h2>${escapeHtml(reportTitle(type))} Report</h2><p>${new Date().toLocaleString('en-GB')}</p><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  };

  const exportExcel = () => {
    const html = `<html><head><meta charset="utf-8"></head><body>${tableHtml()}</body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${type}-report.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(
      `<html><head><title>${escapeHtml(reportTitle(type))} Report</title><style>body{font-family:Arial,sans-serif;padding:16px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #999;padding:4px;text-align:left}th{background:#eee}h2{margin:0 0 4px}p{margin:0 0 12px;font-size:12px;color:#555}</style></head><body>${tableHtml()}</body></html>`
    );
    win.document.close();
    win.focus();
    win.print();
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    let y = margin;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(`${reportTitle(type)} Report`, margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(new Date().toLocaleString('en-GB'), margin, y);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.text(columns.map((column) => column.label).join('  |  '), margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');

    for (const row of rows) {
      const line = doc.splitTextToSize(
        columns.map((column) => column.value(row)).join('  |  '),
        pageWidth - margin * 2
      );
      if (y + line.length * 4 > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += line.length * 4;
    }

    if (rows.length === 0) doc.text('No records', margin, y);
    doc.save(`${type}-report.pdf`);
  };

  const summary = data;
  const summaryCards = summary
    ? [
        ['Sales', money(summary.sales?.total)],
        ['Cost of Goods', money(summary.sales?.cogs)],
        ['Gross Profit', money(summary.profit?.grossProfit)],
        ['Expenses', money(summary.expenses?.total)],
        ['Net Profit', money(summary.profit?.netProfit)],
        ['Purchases', money(summary.purchases?.total)],
        ['Sales Returns', money(summary.sales?.returns)],
        ['Stock Value (Cost)', money(summary.stock?.costValue)],
        ['Stock Units', summary.stock?.units ?? 0],
        ['Low Stock', summary.stock?.lowStock ?? 0],
        ['Out of Stock', summary.stock?.outOfStock ?? 0],
        ['Products', summary.stock?.products ?? 0],
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
          <p className="mt-1 text-sm text-slate-400">Business performance, stock and party reports</p>
        </div>
        {type !== 'summary' && (
          <div className="flex gap-2">
            <button
              onClick={printReport}
              disabled={rows.length === 0}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-40"
            >
              <Printer size={15} /> Print
            </button>
            <button
              onClick={exportExcel}
              disabled={rows.length === 0}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-40"
            >
              <FileSpreadsheet size={15} /> Excel
            </button>
            <button
              onClick={exportPdf}
              disabled={rows.length === 0}
              className="flex items-center gap-2 rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-40"
            >
              <Download size={15} /> PDF
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-1">
        {REPORTS.map((report) => (
          <button
            key={report.value}
            onClick={() => setType(report.value)}
            className={`shrink-0 rounded px-3 py-1.5 text-sm ${
              type === report.value ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            {report.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {ranges.map((option) => (
            <button
              key={option.value}
              onClick={() => setRange(option.value)}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                range === option.value ? 'bg-[#7A0A1E] text-white' : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        {range === 'custom' && (
          <div className="ml-auto flex items-center gap-2">
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
            />
          </div>
        )}
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      {loading ? (
        <p className="rounded-xl border border-slate-800 bg-slate-900 py-12 text-center text-sm text-slate-500">
          Loading report...
        </p>
      ) : type === 'summary' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-bold">{value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900">
            <p className="border-b border-slate-800 px-4 py-3 text-sm font-semibold">
              Last 14 days sales
            </p>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2 text-right">Invoices</th>
                  <th className="px-4 py-2 text-right">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {(summary?.daily || []).map((day) => (
                  <tr key={day.date}>
                    <td className="px-4 py-2 text-slate-300">{formatDate(day.date)}</td>
                    <td className="px-4 py-2 text-right text-slate-400">{day.count}</td>
                    <td className="px-4 py-2 text-right font-semibold">{money(day.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          {rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No records for this report</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.label}
                        className={`px-3 py-2.5 ${column.align === 'right' ? 'text-right' : ''}`}
                      >
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {rows.map((row, index) => (
                    <tr key={row._id || `${type}-${index}`}>
                      {columns.map((column) => (
                        <td
                          key={column.label}
                          className={`px-3 py-2.5 ${
                            column.align === 'right' ? 'text-right font-medium' : 'text-slate-300'
                          }`}
                        >
                          {column.value(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-800 px-3 py-2 text-xs text-slate-500">
            {rows.length} records • Generated {formatDateTime(new Date())}
          </p>
        </div>
      )}
    </div>
  );
}
