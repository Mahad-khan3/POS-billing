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
  Info,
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
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#D8D2D5] bg-white text-[#1A1A1A] transition-colors duration-150 hover:bg-[#F8F6F7] disabled:cursor-not-allowed disabled:opacity-45"
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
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
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#D8D2D5] bg-white text-[#1A1A1A] transition-colors duration-150 hover:bg-[#F8F6F7] disabled:cursor-not-allowed disabled:opacity-45"
          aria-label="Next page"
        >
          <ChevronRight size={16} />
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