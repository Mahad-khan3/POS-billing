import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowLeft,
  ArrowUpCircle,
  BarChart3,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  IndianRupee,
  LoaderCircle,
  Package,
  Pencil,
  RefreshCw,
  ShoppingCart,
  SlidersHorizontal,
  TrendingUp,
  Truck,
  Undo2,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import ProductForm from '../components/ProductForm.jsx';
import InvoiceModal from '../components/InvoiceModal.jsx';
import PurchaseDetail from '../components/PurchaseDetail.jsx';
import { apiFetch } from '../services/api.js';
import { count, formatDate, formatDateTime, money, stockState } from '../utils/format.js';
import { LEDGER_TYPES, typeLabel } from '../utils/stock.js';

const statusPill = {
  in: 'bg-[#E7F7EC] text-[#15803D]',
  low: 'bg-[#FEF3E0] text-[#B45309]',
  out: 'bg-[#FDE8E8] text-[#B91C1C]',
};
const statusDot = { in: 'bg-[#16A34A]', low: 'bg-[#F59E0B]', out: 'bg-[#DC2626]' };
const statusLabel = { in: 'In stock', low: 'Low stock', out: 'Out of stock' };

const statusTone = {
  completed: 'bg-[#E7F7EC] text-[#15803D]',
  cancelled: 'bg-[#FDE8E8] text-[#B91C1C]',
};
const paymentTone = {
  paid: 'bg-[#E7F7EC] text-[#15803D]',
  partial: 'bg-[#FEF3E0] text-[#B45309]',
  unpaid: 'bg-[#FDE8E8] text-[#B91C1C]',
};
const purchaseTone = {
  pending: 'bg-[#FEF3E0] text-[#B45309]',
  partial: 'bg-[#FEF3E0] text-[#B45309]',
  received: 'bg-[#E7F7EC] text-[#15803D]',
  cancelled: 'bg-[#FDE8E8] text-[#B91C1C]',
};

const ranges = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
  { value: 'custom', label: 'Custom' },
];

const tabs = [
  { id: 'statistics', label: 'Statistics' },
  { id: 'history', label: 'Stock History' },
  { id: 'sales', label: 'Sales' },
  { id: 'returns', label: 'Returns' },
  { id: 'purchases', label: 'Purchases' },
];

function movementTone(type) {
  const v = String(type || '').toLowerCase();
  if (v.includes('damage') || v.includes('lost')) return 'bg-[#FDE8E8] text-[#B91C1C]';
  if (v.includes('adjust') || v.includes('manual')) return 'bg-[#FEF3E0] text-[#B45309]';
  if (v.includes('sale') || v.includes('supplier_return') || v.includes('return_out')) return 'bg-[#FBE9ED] text-[#7F1230]';
  if (v.includes('purchase') || v.includes('received') || v.includes('customer_return') || v.includes('return_in') || v.includes('restock') || v.includes('opening')) return 'bg-[#E7F7EC] text-[#15803D]';
  return 'bg-[#F3F1F2] text-[#555555]';
}

function InfoCard({ label, value, hint, icon: Icon, valueClass = 'text-[#1A1A1A]', iconClass = 'text-[#7F1230]', highlight = false }) {
  return (
    <div
      className={`rounded-[14px] bg-white p-[16px_18px] transition-all duration-200 hover:-translate-y-0.5 ${
        highlight
          ? 'border-[1.5px] border-[#A31D3C] shadow-[0_6px_18px_rgba(94,11,31,0.14)]'
          : 'border border-[#F0E9EC] shadow-[0_4px_14px_rgba(94,11,31,0.06)]'
      }`}
      style={{ minHeight: 78 }}
    >
      <div className="flex items-start gap-3">
        {Icon ? <Icon size={28} className={`mt-0.5 shrink-0 ${iconClass}`} strokeWidth={2} /> : null}
        <div className="min-w-0">
          <p className={`text-[12px] uppercase tracking-[0.5px] ${highlight ? 'font-semibold' : 'font-medium'} text-[#4A4A4A]`}>{label}</p>
          <p className={`mt-1 text-[26px] leading-tight ${highlight ? 'font-extrabold' : 'font-bold'} ${valueClass}`}>{value}</p>
          {hint ? <p className="mt-1 text-[12px] text-[#6B6B6B]">{hint}</p> : null}
        </div>
      </div>
    </div>
  );
}

// keep SummaryCard name as alias for existing tab usages
function SummaryCard({ label, value, hint, tone = 'text-[#1A1A1A]', icon: Icon, highlight = false, iconClass = 'text-[#7F1230]' }) {
  return <InfoCard label={label} value={value} hint={hint} icon={Icon} valueClass={tone} highlight={highlight} iconClass={iconClass} />;
}

function Pagination({ pagination, page, setPage, unit = 'records' }) {
  const pages = Array.from({ length: Math.max(pagination.pages || 1, 1) }, (_, i) => i + 1);
  const limit = pagination.limit || 15;
  const from = pagination.total === 0 ? 0 : (pagination.page - 1) * limit + 1;
  const safeTo = pagination.count != null
    ? (pagination.total === 0 ? 0 : Math.min((pagination.page - 1) * limit + pagination.count, pagination.total))
    : (pagination.total === 0 ? 0 : Math.min(pagination.page * limit, pagination.total));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEE9EB] bg-white px-4 py-3 text-[14px] text-[#1A1A1A]">
      <span className="font-medium">Showing {from} to {safeTo} of {pagination.total} {unit}</span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setPage((value) => Math.max(1, value - 1))}
          disabled={pagination.page <= 1}
          className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#D8D2D5] bg-white px-3 font-medium text-[#1A1A1A] transition-colors duration-150 hover:bg-[#F8F6F7] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={15} /> Prev
        </button>
        {pages.map((n) => (
          <button
            key={n}
            onClick={() => setPage(n)}
            className={`flex h-9 min-w-9 items-center justify-center rounded-[8px] px-2 text-[14px] font-semibold transition-colors duration-150 ${
              n === pagination.page
                ? 'bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-white shadow-[0_4px_10px_rgba(94,11,31,0.25)]'
                : 'border border-[#D8D2D5] bg-white text-[#444] hover:bg-[#F8F6F7]'
            }`}
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => setPage((value) => Math.min(pagination.pages, value + 1))}
          disabled={pagination.page >= pagination.pages}
          className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#D8D2D5] bg-white px-3 font-medium text-[#1A1A1A] transition-colors duration-150 hover:bg-[#F8F6F7] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

function RangePicker({ range, setRange, from, setFrom, to, setTo }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-[12px] border border-[#E5E1E3] bg-white p-[3px] shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
        {ranges.map((option) => (
          <button
            key={option.value}
            onClick={() => setRange(option.value)}
            className={`rounded-[9px] px-[14px] py-[7px] text-[13px] font-medium transition-all duration-200 ${
              range === option.value
                ? 'bg-gradient-to-r from-[#7F1230] to-[#5E0B1F] font-semibold text-white shadow-[0_2px_8px_rgba(94,11,31,0.2)]'
                : 'text-[#333] hover:bg-[#FBE9ED] hover:text-[#7F1230]'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#E5E1E3] bg-white p-2 shadow-[0_4px_14px_rgba(0,0,0,0.06)]">
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className="h-[38px] rounded-[10px] border border-[#E5E1E3] bg-white px-3 text-[13px] text-[#1A1A1A] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          />
          <span className="text-[13px] text-[#6B6B6B]">to</span>
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className="h-[38px] rounded-[10px] border border-[#E5E1E3] bg-white px-3 text-[13px] text-[#1A1A1A] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          />
        </div>
      )}
    </div>
  );
}

function StatisticsTab({ stats, range, setRange, from, setFrom, to, setTo }) {
  const cards = [
    { label: 'Qty Purchased', value: count(stats.qtyPurchased), icon: ShoppingCart },
    { label: 'Qty Sold', value: count(stats.qtySold), icon: ShoppingCart },
    { label: 'Customer Returns', value: count(stats.customerReturns), icon: Undo2 },
    { label: 'Supplier Returns', value: count(stats.supplierReturns), icon: Truck },
    { label: 'Current Stock', value: count(stats.availableStock), icon: Box },
    { label: 'Sales Revenue', value: money(stats.salesRevenue), icon: IndianRupee },
    { label: 'Purchase Value', value: money(stats.purchaseValue), icon: IndianRupee },
    {
      label: 'Gross Profit (Est.)',
      value: money(stats.grossProfit),
      icon: TrendingUp,
      highlight: true,
      tone: stats.grossProfit < 0 ? 'text-[#B91C1C]' : stats.grossProfit > 0 ? 'text-[#15803D]' : 'text-[#1A1A1A]',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-semibold text-[#333333]">Performance for the selected period</p>
        <RangePicker range={range} setRange={setRange} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <SummaryCard key={card.label} label={card.label} value={card.value} icon={card.icon} highlight={card.highlight} tone={card.tone || 'text-[#1A1A1A]'} />
        ))}
      </div>
      <div className="flex items-start gap-2.5 rounded-[10px] border border-[#F0E9EC] bg-white px-[14px] py-[10px] text-[13px] text-[#555555]">
        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#7F1230]/40 text-[10px] font-bold text-[#7F1230]">i</span>
        <p>Gross profit is estimated from recorded selling prices, purchase costs and refunds.</p>
      </div>
    </div>
  );
}

function HistoryTab({ productId }) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 15, count: 0 });
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (type) params.set('type', type);
    try {
      const response = await apiFetch(`/stock/products/${productId}/history?${params.toString()}`);
      setRows(response.data || []);
      setPagination({ ...(response.pagination || { page: 1, pages: 1, total: 0 }), limit: 15, count: (response.data || []).length });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page, type]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={type}
          onChange={(event) => { setType(event.target.value); setPage(1); }}
          className="h-[42px] rounded-[10px] border border-[#E5E1E3] bg-white px-3 text-[14px] text-[#1A1A1A] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
        >
          <option value="">All movement types</option>
          {LEDGER_TYPES.map((value) => (
            <option key={value} value={value}>{typeLabel(value)}</option>
          ))}
        </select>
      </div>

      {error && <p className="rounded-[10px] bg-[#FDE8E8] px-4 py-2.5 text-sm text-[#B91C1C]">{error}</p>}

      <div className="overflow-hidden rounded-[16px] border border-[#F0E9EC] bg-white shadow-[0_6px_20px_rgba(94,11,31,0.10)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="h-12 bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-[13px] font-bold uppercase tracking-[0.04em] text-white">
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Before / After</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">By</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE9EB]">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-[#6B6B6B]"><LoaderCircle size={20} className="mx-auto animate-spin text-[#7F1230]" /></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-[#6B6B6B]">No stock movements yet</td></tr>
              ) : (
                rows.map((entry) => (
                  <tr key={entry._id} className="h-[60px] text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBF3F5]">
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${movementTone(entry.type)}`}>
                        {typeLabel(entry.type)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 font-bold ${entry.quantityChange >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                        {entry.quantityChange >= 0 ? <ArrowUpCircle size={15} /> : <ArrowDownCircle size={15} />}
                        {entry.quantityChange >= 0 ? '+' : ''}{entry.quantityChange}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{entry.quantityBefore} → {entry.quantityAfter}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{entry.reference || '-'}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-[13px] text-[#6B6B6B]">{entry.note || '-'}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{entry.performedBy?.name || 'System'}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{formatDateTime(entry.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} page={page} setPage={setPage} unit="movements" />
      </div>
    </div>
  );
}

function SalesTab({ productId, onOpenSale }) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(
        `/stock/products/${productId}/sales?page=${page}&limit=15`
      );
      setRows(response.data || []);
      setPagination({ ...(response.pagination || { page: 1, pages: 1, total: 0 }), limit: 15, count: (response.data || []).length });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      {error && <p className="rounded-[10px] bg-[#FDE8E8] px-4 py-2.5 text-sm text-[#B91C1C]">{error}</p>}
      <div className="overflow-hidden rounded-[16px] border border-[#F0E9EC] bg-white shadow-[0_6px_20px_rgba(94,11,31,0.10)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="h-12 bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-[13px] font-bold uppercase tracking-[0.04em] text-white">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Salesman</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Unit Price</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE9EB]">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-[#6B6B6B]">
                    <LoaderCircle size={18} className="mx-auto animate-spin text-[#7F1230]" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-[#6B6B6B]">
                    No sales recorded for this product
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.saleId} className="h-[60px] text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBF3F5]">
                    <td className="px-4 py-3 font-medium text-[#1A1A1A]">{row.invoiceNumber}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{formatDateTime(row.soldAt)}</td>
                    <td className="px-4 py-3">{row.customerName}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{row.workerName || '-'}</td>
                    <td className="px-4 py-3 text-right">{row.quantity}</td>
                    <td className="px-4 py-3 text-right text-[#6B6B6B]">{money(row.unitPrice)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1A1A1A]">{money(row.lineSubtotal)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${paymentTone[row.paymentStatus] || 'bg-[#F3F1F2] text-[#555]'}`}
                      >
                        {row.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${statusTone[row.status] || 'bg-[#F3F1F2] text-[#555]'}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onOpenSale(row.saleId)}
                        title="View invoice"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1A1A1A] transition-all duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} page={page} setPage={setPage} unit="sales" />
      </div>
    </div>
  );
}

function ReturnsTab({ productId }) {
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ quantity: 0, refund: 0 });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(
        `/stock/products/${productId}/returns?page=${page}&limit=15`
      );
      setRows(response.data || []);
      setTotals(response.totals || { quantity: 0, refund: 0 });
      setPagination({ ...(response.pagination || { page: 1, pages: 1, total: 0 }), limit: 15, count: (response.data || []).length });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:max-w-md">
        <SummaryCard label="Total Returned Units" value={count(totals.quantity)} icon={Undo2} tone="text-[#1A1A1A]" />
        <SummaryCard label="Total Refunded" value={money(totals.refund)} icon={IndianRupee} tone="text-[#1A1A1A]" />
      </div>

      {error && <p className="rounded-[10px] bg-[#FDE8E8] px-4 py-2.5 text-sm text-[#B91C1C]">{error}</p>}

      <div className="overflow-hidden rounded-[16px] border border-[#F0E9EC] bg-white shadow-[0_6px_20px_rgba(94,11,31,0.10)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="h-12 bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-[13px] font-bold uppercase tracking-[0.04em] text-white">
              <tr>
                <th className="px-4 py-3">Return #</th>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Refund</th>
                <th className="px-4 py-3">Restocked</th>
                <th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE9EB]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-[#6B6B6B]">
                    <LoaderCircle size={18} className="mx-auto animate-spin text-[#7F1230]" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-[#6B6B6B]">
                    No returns recorded for this product
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.returnId} className="h-[60px] text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBF3F5]">
                    <td className="px-4 py-3 font-medium text-[#1A1A1A]">{row.returnNumber}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{row.invoiceNumber}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{formatDate(row.returnedAt)}</td>
                    <td className="px-4 py-3">{row.customerName}</td>
                    <td className="px-4 py-3 text-right">{row.quantity}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#B45309]">
                      {money(row.refundAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${row.restock ? 'bg-[#E7F7EC] text-[#15803D]' : 'bg-[#F3F1F2] text-[#6B6B6B]'}`}
                      >
                        {row.restock ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-[13px] text-[#6B6B6B]">
                      {row.reason || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} page={page} setPage={setPage} unit="returns" />
      </div>
    </div>
  );
}

function PurchasesTab({ productId, onOpenPurchase }) {
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ ordered: 0, received: 0, value: 0 });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(
        `/stock/products/${productId}/purchases?page=${page}&limit=15`
      );
      setRows(response.data || []);
      setTotals(response.totals || { ordered: 0, received: 0, value: 0 });
      setPagination({ ...(response.pagination || { page: 1, pages: 1, total: 0 }), limit: 15, count: (response.data || []).length });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:max-w-2xl">
        <SummaryCard label="Ordered Units" value={count(totals.ordered)} icon={ShoppingCart} tone="text-[#1A1A1A]" />
        <SummaryCard label="Received Units" value={count(totals.received)} icon={ShoppingCart} tone="text-[#1A1A1A]" />
        <SummaryCard label="Purchase Value" value={money(totals.value)} icon={IndianRupee} tone="text-[#1A1A1A]" />
      </div>

      {error && <p className="rounded-[10px] bg-[#FDE8E8] px-4 py-2.5 text-sm text-[#B91C1C]">{error}</p>}

      <div className="overflow-hidden rounded-[16px] border border-[#F0E9EC] bg-white shadow-[0_6px_20px_rgba(94,11,31,0.10)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="h-12 bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-[13px] font-bold uppercase tracking-[0.04em] text-white">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Ordered</th>
                <th className="px-4 py-3 text-right">Received</th>
                <th className="px-4 py-3 text-right">Returned</th>
                <th className="px-4 py-3 text-right">Unit Cost</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE9EB]">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-[#6B6B6B]">
                    <LoaderCircle size={18} className="mx-auto animate-spin text-[#7F1230]" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-[#6B6B6B]">
                    No purchases recorded for this product
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.purchaseId} className="h-[60px] text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBF3F5]">
                    <td className="px-4 py-3 font-medium text-[#1A1A1A]">{row.invoiceNumber}</td>
                    <td className="px-4 py-3">{row.supplierName}</td>
                    <td className="px-4 py-3 text-[13px] text-[#6B6B6B]">{formatDate(row.purchasedAt)}</td>
                    <td className="px-4 py-3 text-right">{row.quantity}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#15803D]">{row.receivedQuantity}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#B45309]">{row.returnedQuantity}</td>
                    <td className="px-4 py-3 text-right text-[#6B6B6B]">{money(row.unitCost)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1A1A1A]">{money(row.lineSubtotal)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ${purchaseTone[row.status] || 'bg-[#F3F1F2] text-[#555]'}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onOpenPurchase(row.purchaseId)}
                        title="View purchase"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1A1A1A] transition-all duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} page={page} setPage={setPage} unit="purchases" />
      </div>
    </div>
  );
}

export default function StockProduct() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState('statistics');
  const [range, setRange] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [saleId, setSaleId] = useState('');
  const [purchaseId, setPurchaseId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ range });
    if (range === 'custom') {
      if (from) params.set('from', from);
      if (to) params.set('to', to);
    }
    try {
      const response = await apiFetch(`/stock/products/${id}/summary?${params.toString()}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id, range, from, to, reloadKey]);

  useEffect(() => { load(); }, [load]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-[#6B6B6B]">
        <LoaderCircle size={18} className="animate-spin text-[#7F1230]" /> Loading product stock profile...
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="space-y-4">
        <Link to="/stock" className="group inline-flex items-center gap-2 text-[16px] font-semibold text-[#1A1A1A] transition-colors duration-150 hover:text-[#A31D3C]">
          <ArrowLeft size={20} className="text-[#7F1230] transition-colors duration-150 group-hover:text-[#A31D3C]" strokeWidth={2.5} /> Back to Stock
        </Link>
        <p className="rounded-[10px] bg-[#FDE8E8] px-4 py-3 text-sm text-[#B91C1C]">{error || 'Product not found'}</p>
      </div>
    );
  }

  const { product, summary, stats, reconciliation } = data;
  const state = stockState(product);
  const unbalanced = Math.abs(Number(reconciliation?.difference) || 0) > 0.001;

  const summaryCards = [
    { label: 'Opening Stock', value: count(summary.opening), icon: Box },
    { label: 'Purchased / Received', value: count(summary.purchased), icon: ShoppingCart },
    { label: 'Sold', value: count(summary.sold), icon: BarChart3 },
    { label: 'Customer Returns', value: count(summary.customerReturns), icon: Undo2, hint: `${count(summary.restockableReturns)} restocked` },
    { label: 'Supplier Returns', value: count(summary.supplierReturns), icon: Truck },
    { label: 'Damaged / Lost', value: count(summary.damagedLost), icon: AlertTriangle, iconClass: 'text-[#B91C1C]', hint: `${count(summary.damaged)} damaged • ${count(summary.lost)} lost` },
    { label: 'Manual Adjustments', value: count(summary.manualAdjustments), icon: SlidersHorizontal },
    { label: 'Available Stock', value: `${count(summary.available)} ${product.unit || 'units'}`, icon: Box, valueClass: 'text-[#15803D]' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/stock" className="group inline-flex items-center gap-2 text-[16px] font-semibold text-[#1A1A1A] transition-colors duration-150 hover:text-[#A31D3C]">
          <ArrowLeft size={20} className="text-[#7F1230] transition-colors duration-150 group-hover:text-[#A31D3C]" strokeWidth={2.5} />
          Back to Stock
        </Link>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#E5E1E3] bg-white px-4 text-[15px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition-all duration-150 hover:border-[#A31D3C] disabled:opacity-50"
          >
            <RefreshCw size={18} className={`text-[#7F1230] ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setEditOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-[18px] text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(94,11,31,0.30)] transition-all duration-150 hover:-translate-y-px hover:shadow-[0_10px_22px_rgba(94,11,31,0.36)]"
          >
            <Pencil size={16} />
            Edit Product
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5 rounded-[16px] border border-[#F0E9EC] bg-white p-4 shadow-[0_6px_20px_rgba(94,11,31,0.08)] sm:p-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-[#E5E1E3] bg-[#F3F1F2]">
          {product.image ? (
            <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <Box size={30} className="text-[#7F1230]" strokeWidth={1.8} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] font-bold leading-tight tracking-tight text-[#1A1A1A]">{product.name}</h1>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-[3px] text-[12px] font-semibold ${statusPill[state]}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${statusDot[state]}`} />
              {statusLabel[state]}
            </span>
          </div>
          <p className="mt-1 text-[15px] text-[#6B6B6B]">{[product.category, product.brand].filter(Boolean).join(' • ') || 'Uncategorized'}</p>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            <span><span className="text-[#6B6B6B]">SKU:</span> <span className="font-medium text-[#1A1A1A]">{product.sku || '-'}</span></span>
            <span><span className="text-[#6B6B6B]">Barcode:</span> <span className="font-medium text-[#1A1A1A]">{product.barcode || '-'}</span></span>
            <span><span className="text-[#6B6B6B]">Selling:</span> <span className="font-medium text-[#1A1A1A]">{money(product.price)}</span></span>
            <span><span className="text-[#6B6B6B]">Cost:</span> <span className="font-medium text-[#1A1A1A]">{money(product.costPrice)}</span></span>
            <span><span className="text-[#6B6B6B]">Low stock at:</span> <span className="font-medium text-[#1A1A1A]">{product.lowStockThreshold ?? 0}</span></span>
          </div>
        </div>
        <div className="min-w-[140px] rounded-[14px] border border-[#CDE9D6] bg-[#EAF6EE] px-[18px] py-[10px] text-center">
          <p className="text-[12px] font-medium uppercase tracking-[0.5px] text-[#444444]">Available</p>
          <p className="mt-1 text-[34px] font-extrabold leading-none text-[#15803D]">{count(product.stock)}</p>
          <p className="mt-1 text-[14px] font-semibold text-[#15803D]">{product.unit || 'units'}</p>
        </div>
      </div>

      {unbalanced ? (
        <div className="flex items-start gap-3 rounded-[10px] border border-[#F6D9A8] bg-[#FEF3E0] px-4 py-[10px] text-[14px] text-[#B45309]">
          <span className="mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#F59E0B]">
            <AlertTriangle size={11} className="text-white" strokeWidth={2.5} />
          </span>
          <div>
            <p className="font-semibold">Stock reconciliation mismatch</p>
            <p className="mt-0.5 text-[13px] text-[#92400E]">Calculated {count(reconciliation.computed)} vs available {count(reconciliation.actual)} • difference {count(reconciliation.difference)}. Check returns and manual adjustments.</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-[10px] border border-[#CDE9D6] bg-[#E8F5EC] px-4 py-[10px] text-[14px] font-medium text-[#15803D]">
          <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#16A34A]">
            <CheckCircle2 size={12} className="text-white" strokeWidth={2.8} />
          </span>
          <p>Stock ledger is balanced with available stock.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <InfoCard key={card.label} label={card.label} value={card.value} hint={card.hint} icon={card.icon} iconClass={card.iconClass} valueClass={card.valueClass} />
        ))}
      </div>

      <div className="rounded-[14px] border border-[#F0E9EC] bg-white p-1 shadow-[0_2px_10px_rgba(94,11,31,0.05)]">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`min-w-max flex-1 rounded-[10px] px-4 py-[10px] text-[15px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(163,29,60,0.25)] ${
                tab === item.id
                  ? 'bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] font-semibold text-white shadow-[0_4px_12px_rgba(94,11,31,0.30)]'
                  : 'text-[#333333] hover:bg-[#FBF3F5] hover:text-[#7F1230]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'statistics' && (
        <StatisticsTab stats={stats} range={range} setRange={setRange} from={from} setFrom={setFrom} to={to} setTo={setTo} />
      )}
      {tab === 'history' && <HistoryTab productId={id} />}
      {tab === 'sales' && <SalesTab productId={id} onOpenSale={setSaleId} />}
      {tab === 'returns' && <ReturnsTab productId={id} />}
      {tab === 'purchases' && <PurchasesTab productId={id} onOpenPurchase={setPurchaseId} />}

      {editOpen && (
        <Modal title="Edit Product" subtitle={product.name} onClose={() => setEditOpen(false)} wide>
          <ProductForm
            product={product}
            onClose={() => setEditOpen(false)}
            onSaved={() => { setEditOpen(false); setReloadKey((key) => key + 1); }}
          />
        </Modal>
      )}

      {saleId && <InvoiceModal saleId={saleId} onClose={() => setSaleId('')} onChanged={() => setReloadKey((key) => key + 1)} />}
      {purchaseId && <PurchaseDetail purchaseId={purchaseId} onClose={() => setPurchaseId('')} onChanged={() => setReloadKey((key) => key + 1)} />}
    </div>
  );
}
