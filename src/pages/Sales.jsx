import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Plus,
} from 'lucide-react';
import InvoiceModal from '../components/InvoiceModal.jsx';
import { apiFetch } from '../services/api.js';
import { downloadInvoicePdf, printInvoice } from '../utils/invoice.js';
import { formatDateTime, money } from '../utils/format.js';

const paymentTone = {
  paid: 'bg-emerald-500/10 text-emerald-300',
  partial: 'bg-amber-500/10 text-amber-300',
  unpaid: 'bg-rose-500/10 text-rose-300',
};

const paymentText = { paid: 'Paid', partial: 'Partial', unpaid: 'Unpaid' };

const saleProfit = (sale) =>
  (Number(sale.total) || 0) -
  (sale.items || []).reduce(
    (sum, item) => sum + (Number(item.unitCost) || 0) * (Number(item.quantity) || 0),
    0
  );

const ranges = [
  { value: 'all', label: 'All Sales' },
  { value: 'today', label: "Today's Sales" },
  { value: 'month', label: 'Monthly Sales' },
];

export default function Sales() {
  const [view, setView] = useState('sales');
  const [range, setRange] = useState('all');
  const [status, setStatus] = useState('all');
  const [payment, setPayment] = useState('all');
  const [worker, setWorker] = useState('all');
  const [workers, setWorkers] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [invoiceId, setInvoiceId] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [view, range, status, payment, worker]);

  useEffect(() => {
    apiFetch('/workers?status=active&limit=100')
      .then((response) => setWorkers(response.data))
      .catch(() => setWorkers([]));
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const response = await apiFetch('/sales/summary');
      setSummary(response.data);
    } catch {
      setSummary(null);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, reloadKey]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());

      if (view === 'sales') {
        params.set('range', range);
        params.set('status', status);
        params.set('paymentStatus', payment);
        if (worker !== 'all') params.set('worker', worker);
      }

      const response = await apiFetch(
        view === 'sales' ? `/sales?${params.toString()}` : `/sales/returns?${params.toString()}`
      );
      setRows(response.data);
      setPagination(response.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [view, page, search, range, status, payment, worker]);

  useEffect(() => {
    if (view !== 'sales') return;
    const timer = setTimeout(loadRows, 250);
    return () => clearTimeout(timer);
  }, [loadRows, view]);

  useEffect(() => {
    if (view !== 'returns') return;
    const timer = setTimeout(loadRows, 250);
    return () => clearTimeout(timer);
  }, [loadRows, view]);

  const refresh = () => setReloadKey((key) => key + 1);

  const cards = [
    {
      label: "Today's Sales",
      value: money(summary?.today?.total || 0),
      sub: `${summary?.today?.count || 0} invoices`,
    },
    {
      label: 'Monthly Sales',
      value: money(summary?.month?.total || 0),
      sub: `${summary?.month?.count || 0} invoices`,
    },
    {
      label: 'All Sales',
      value: money(summary?.all?.total || 0),
      sub: `${summary?.all?.count || 0} invoices`,
    },
    {
      label: 'Outstanding Due',
      value: money(summary?.due?.amount || 0),
      sub: `${summary?.due?.count || 0} unpaid / partial`,
      danger: (summary?.due?.amount || 0) > 0,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sales Management</h1>
          <p className="mt-1 text-sm text-slate-400">Invoices, returns, refunds and outstanding dues</p>
        </div>
        <Link
          to="/pos"
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600"
        >
          <Plus size={16} /> New Sale
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className={`mt-1 text-xl font-bold ${card.danger ? 'text-rose-300' : ''}`}>{card.value}</p>
            <p className="text-xs text-slate-500">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-1">
          <button
            onClick={() => setView('sales')}
            className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
              view === 'sales' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Receipt size={15} /> Sales
          </button>
          <button
            onClick={() => setView('returns')}
            className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
              view === 'returns' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <RotateCcw size={15} /> Returns
          </button>
        </div>

        {view === 'sales' && (
          <div className="flex flex-wrap gap-1">
            {ranges.map((option) => (
              <button
                key={option.value}
                onClick={() => setRange(option.value)}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  range === option.value
                    ? 'bg-[#7A0A1E] text-white'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {view === 'sales' && (
            <>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
              >
                <option value="all">All status</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={payment}
                onChange={(event) => setPayment(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
              >
                <option value="all">All payments</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="unpaid">Unpaid</option>
              </select>
              <select
                value={worker}
                onChange={(event) => setWorker(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
              >
                <option value="all">All salesmen</option>
                {workers.map((option) => (
                  <option key={option._id} value={option._id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </>
          )}
          <div className="relative">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Invoice or customer..."
              className="rounded-lg border border-slate-700 bg-slate-800 py-1.5 pl-8 pr-3 text-sm"
            />
          </div>
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            {view === 'sales' ? 'No sales found' : 'No returns recorded'}
          </p>
        ) : view === 'sales' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Invoice</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Salesman</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                  <th className="px-3 py-2.5 text-right">Profit</th>
                  <th className="px-3 py-2.5 text-right">Due</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((sale) => (
                  <tr key={sale._id} className={sale.status === 'cancelled' ? 'opacity-60' : ''}>
                    <td className="px-3 py-2.5 font-medium text-slate-100">{sale.invoiceNumber}</td>
                    <td className="px-3 py-2.5 text-slate-300">{sale.customerName || 'Walk-in Customer'}</td>
                    <td className="px-3 py-2.5 text-slate-300">
                      {sale.worker?.name || sale.workerName || '-'}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {formatDateTime(sale.soldAt || sale.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-400">
                      {sale.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">{money(sale.total)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-300">
                      {money(saleProfit(sale))}
                    </td>
                    <td className={`px-3 py-2.5 text-right ${sale.dueAmount > 0 ? 'text-rose-300' : 'text-slate-500'}`}>
                      {money(sale.dueAmount)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          paymentTone[sale.paymentStatus] || 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {paymentText[sale.paymentStatus] || sale.paymentStatus}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`text-xs font-semibold ${
                          sale.status === 'cancelled' ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {sale.status === 'cancelled' ? 'Cancelled' : 'Completed'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setInvoiceId(sale._id)}
                          title="View invoice"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => printInvoice(sale, 'thermal80')}
                          title="Print 80mm"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Printer size={15} />
                        </button>
                        <button
                          onClick={() => downloadInvoicePdf(sale, 'a4')}
                          title="Download PDF"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Download size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Return #</th>
                  <th className="px-3 py-2.5">Invoice</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Refund</th>
                  <th className="px-3 py-2.5">Reason</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((record) => (
                  <tr key={record._id}>
                    <td className="px-3 py-2.5 font-medium text-slate-100">{record.returnNumber}</td>
                    <td className="px-3 py-2.5 text-slate-300">{record.invoiceNumber}</td>
                    <td className="px-3 py-2.5 text-slate-300">{record.customerName}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {formatDateTime(record.returnedAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-400">
                      {record.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-300">
                      {money(record.refundAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{record.reason || '-'}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        onClick={() => setInvoiceId(record.sale)}
                        className="text-xs font-semibold text-indigo-300 hover:underline"
                      >
                        View Sale
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>
          Page {pagination.page} of {pagination.pages} • {pagination.total} records
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={pagination.page <= 1}
            className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            <ChevronLeft size={15} /> Prev
          </button>
          <button
            onClick={() => setPage((value) => Math.min(pagination.pages, value + 1))}
            disabled={pagination.page >= pagination.pages}
            className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {invoiceId && (
        <InvoiceModal
          saleId={invoiceId}
          onClose={() => setInvoiceId(null)}
          onChanged={() => {
            refresh();
            loadSummary();
          }}
        />
      )}
    </div>
  );
}
