import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import PurchaseDetail, { PAYMENT_METHODS } from '../components/PurchaseDetail.jsx';
import { apiFetch } from '../services/api.js';
import { formatDateTime, money } from '../utils/format.js';

const statusTone = {
  pending: 'bg-[#FEF3E0] text-[#B45309]',
  partial: 'bg-[#FEF3E0] text-[#B45309]',
  received: 'bg-[#E7F7EC] text-[#15803D]',
  cancelled: 'bg-[#FDE8E8] text-[#B91C1C]',
};

const paymentTone = {
  paid: 'bg-[#E7F7EC] text-[#15803D]',
  partial: 'bg-[#FEF3E0] text-[#B45309]',
  unpaid: 'bg-[#FDE8E8] text-[#B91C1C]',
};

const fieldClass =
  'rounded-lg border border-[#E7DDE1] bg-white px-3 py-2 text-sm text-[#1F1F1F] outline-none transition placeholder:text-[#9A8A8F] focus:border-[#800F2F] focus:ring-2 focus:ring-[#800F2F]/10';

const ranges = [
  { value: 'all', label: 'All Purchases' },
  { value: 'today', label: "Today's Purchases" },
  { value: 'month', label: 'Monthly Purchases' },
];

const emptyForm = {
  supplierId: '',
  supplierName: '',
  items: [{ productId: '', quantity: '1', unitCost: '' }],
  discount: '',
  taxRate: '',
  additionalCharges: '',
  paidAmount: '',
  paymentMethod: 'cash',
  note: '',
};

export default function Purchases() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [summary, setSummary] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [range, setRange] = useState('all');
  const [status, setStatus] = useState('all');
  const [payment, setPayment] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const loadOptions = useCallback(async () => {
    try {
      const [supplierRes, productRes] = await Promise.all([
        apiFetch('/suppliers?limit=100&status=active'),
        apiFetch('/products?limit=100&isActive=true'),
      ]);
      setSuppliers(supplierRes.data);
      setProducts(productRes.data);
    } catch {
      setSuppliers([]);
      setProducts([]);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const loadSummary = useCallback(async () => {
    try {
      const response = await apiFetch('/purchases/summary');
      setSummary(response.data);
    } catch {
      setSummary(null);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, reloadKey]);

  useEffect(() => {
    setPage(1);
  }, [range, status, payment]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10', range, status, paymentStatus: payment });
      if (search.trim()) params.set('search', search.trim());
      const response = await apiFetch(`/purchases?${params.toString()}`);
      setRows(response.data);
      setPagination(response.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, range, status, payment]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);

  const openCreate = () => {
    setForm({ ...emptyForm, items: [{ productId: '', quantity: '1', unitCost: '' }] });
    setCreateOpen(true);
    loadOptions();
  };

  const updateItem = (index, field, value) => {
    setForm((prev) => {
      const items = prev.items.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        if (field === 'productId') {
          const product = products.find((entry) => entry._id === value);
          return {
            ...item,
            productId: value,
            unitCost:
              product && !item.unitCost ? String(product.costPrice ?? '') : item.unitCost,
          };
        }
        return { ...item, [field]: value };
      });
      return { ...prev, items };
    });
  };

  const addItem = () =>
    setForm((prev) => ({ ...prev, items: [...prev.items, { productId: '', quantity: '1', unitCost: '' }] }));

  const removeItem = (index) =>
    setForm((prev) => ({ ...prev, items: prev.items.filter((_, itemIndex) => itemIndex !== index) }));

  const totals = useMemo(() => {
    const subtotal = form.items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitCost) || 0),
      0
    );
    const discount = Math.min(Math.max(Number(form.discount) || 0, 0), subtotal);
    const tax = ((subtotal - discount) * (Number(form.taxRate) || 0)) / 100;
    const charges = Math.max(Number(form.additionalCharges) || 0, 0);
    const total = subtotal - discount + tax + charges;
    const paid = Math.min(Math.max(Number(form.paidAmount) || 0, 0), total);
    return { subtotal, discount, tax, charges, total, paid, due: Math.max(0, total - paid) };
  }, [form]);

  const save = async (event) => {
    event.preventDefault();
    const items = form.items
      .filter((item) => item.productId && Number(item.quantity) > 0)
      .map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity) || 0,
        unitCost: Number(item.unitCost) || 0,
      }));
    if (items.length === 0) {
      setError('Add at least one product with quantity and cost');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await apiFetch('/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplierId: form.supplierId || undefined,
          supplierName: form.supplierId ? undefined : form.supplierName,
          items,
          discount: Number(form.discount) || 0,
          taxRate: Number(form.taxRate) || 0,
          additionalCharges: Number(form.additionalCharges) || 0,
          paidAmount: Number(form.paidAmount) || 0,
          paymentMethod: form.paymentMethod,
          note: form.note,
        }),
      });
      setCreateOpen(false);
      refresh();
      setDetailId(response.data._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const cards = [
    {
      label: 'Total Purchases',
      value: money(summary?.all?.total || 0),
      sub: `${summary?.all?.count || 0} invoices`,
    },
    {
      label: 'This Month',
      value: money(summary?.month?.total || 0),
      sub: `${summary?.month?.count || 0} invoices`,
    },
    {
      label: 'Payable Due',
      value: money(summary?.due?.amount || 0),
      sub: `${summary?.due?.count || 0} unpaid / partial`,
      danger: (summary?.due?.amount || 0) > 0,
    },
    {
      label: 'Received / Pending',
      value: `${summary?.status?.received || 0} / ${summary?.status?.pending || 0}`,
      sub: `${summary?.status?.partial || 0} partial`,
    },
  ];

  return (
    <div className="relative space-y-4">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F1F1F]">Purchases</h1>
          <p className="mt-1 text-sm text-[#777777]">Supplier purchases, receiving, payments and returns</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#570019] to-[#A4133C] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(128,15,47,0.6)] transition hover:from-[#4a0015] hover:to-[#8f1033] hover:shadow-[0_10px_24px_-8px_rgba(128,15,47,0.7)]"
        >
          <Plus size={16} /> New Purchase
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#EFE6E9] bg-white px-4 py-4 shadow-[0_4px_16px_rgba(87,0,25,0.06)] transition-shadow hover:shadow-[0_8px_24px_rgba(87,0,25,0.10)]"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A8A8F]">{card.label}</p>
            <p className={`mt-1.5 text-xl font-bold tracking-tight ${card.danger ? 'text-[#A4133C]' : 'text-[#800F2F]'}`}>
              {card.value}
            </p>
            <p className="mt-0.5 text-xs text-[#777777]">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-[#EFE6E9] bg-white p-1 shadow-sm">
          {ranges.map((option) => (
            <button
              key={option.value}
              onClick={() => setRange(option.value)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                range === option.value
                  ? 'bg-gradient-to-r from-[#570019] to-[#A4133C] text-white shadow-[0_4px_12px_-4px_rgba(128,15,47,0.6)]'
                  : 'text-[#777777] hover:bg-[#F8EFF2] hover:text-[#800F2F]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={`${fieldClass} rounded-xl`}
          >
            <option value="all">All status</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
            className={`${fieldClass} rounded-xl`}
          >
            <option value="all">All payments</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A4133C]" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Invoice or supplier..."
              className={`${fieldClass} rounded-xl py-2 pl-9 pr-3`}
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-[#F6D5D5] bg-[#FDE8E8] px-3 py-2 text-sm text-[#B91C1C]">{error}</p>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#EFE6E9] bg-white shadow-[0_6px_24px_rgba(87,0,25,0.07)]">
        {loading ? (
          <p className="py-14 text-center text-sm text-[#9A8A8F]">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-14 text-center text-sm text-[#9A8A8F]">No purchases found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gradient-to-r from-[#570019] via-[#800F2F] to-[#A4133C] text-xs uppercase text-white">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EAED]">
                {rows.map((purchase) => (
                  <tr
                    key={purchase._id}
                    className={`transition-colors hover:bg-[#FBF6F8] ${purchase.status === 'cancelled' ? 'opacity-60' : ''}`}
                  >
                    <td className="px-4 py-3 font-semibold text-[#800F2F]">{purchase.invoiceNumber}</td>
                    <td className="px-4 py-3 text-[#1F1F1F]">
                      {purchase.supplier?.name || purchase.supplierName}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#777777]">
                      {formatDateTime(purchase.purchasedAt)}
                    </td>
                    <td className="px-4 py-3 text-right text-[#777777]">
                      {purchase.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1F1F1F]">{money(purchase.total)}</td>
                    <td className={`px-4 py-3 text-right font-medium ${purchase.dueAmount > 0 ? 'text-[#A4133C]' : 'text-[#9A8A8F]'}`}>
                      {money(purchase.dueAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${paymentTone[purchase.paymentStatus] || ''}`}>
                        {purchase.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusTone[purchase.status] || ''}`}>
                        {purchase.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setDetailId(purchase._id)}
                        title="View purchase"
                        className="rounded-lg p-1.5 text-[#A4133C] transition hover:bg-[#F8EFF2] hover:text-[#570019]"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-[#777777]">
        <span>
          Page {pagination.page} of {pagination.pages} <span className="text-[#C0B4B8]">•</span> {pagination.total} records
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={pagination.page <= 1}
            className="flex items-center gap-1 rounded-xl border border-[#E7DDE1] bg-white px-3 py-1.5 font-medium text-[#570019] transition hover:bg-[#F8EFF2] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={15} /> Prev
          </button>
          <button
            onClick={() => setPage((value) => Math.min(pagination.pages, value + 1))}
            disabled={pagination.page >= pagination.pages}
            className="flex items-center gap-1 rounded-xl border border-[#E7DDE1] bg-white px-3 py-1.5 font-medium text-[#570019] transition hover:bg-[#F8EFF2] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {createOpen && (
        <Modal title="New Purchase" subtitle="Stock is added when goods are received" onClose={() => setCreateOpen(false)} wide>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={form.supplierId}
                onChange={(event) => setForm((prev) => ({ ...prev, supplierId: event.target.value }))}
                className={fieldClass}
              >
                <option value="">Walk-in supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier._id} value={supplier._id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
              {!form.supplierId && (
                <input
                  value={form.supplierName}
                  onChange={(event) => setForm((prev) => ({ ...prev, supplierName: event.target.value }))}
                  placeholder="Supplier name"
                  className={fieldClass}
                />
              )}
            </div>

            <div className="space-y-2">
              {form.items.map((item, index) => (
                <div key={index} className="grid gap-2 rounded-lg bg-[#FBF6F8] p-2 sm:grid-cols-[1fr_80px_110px_auto]">
                  <select
                    value={item.productId}
                    onChange={(event) => updateItem(index, 'productId', event.target.value)}
                    className={`${fieldClass} py-1.5`}
                  >
                    <option value="">Select product</option>
                    {products.map((product) => (
                      <option key={product._id} value={product._id}>
                        {product.name} ({product.stock})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(event) => updateItem(index, 'quantity', event.target.value)}
                    placeholder="Qty"
                    className={`${fieldClass} py-1.5`}
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitCost}
                    onChange={(event) => updateItem(index, 'unitCost', event.target.value)}
                    placeholder="Unit cost"
                    className={`${fieldClass} py-1.5`}
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length === 1}
                    className="rounded-lg p-1.5 text-[#9A8A8F] transition hover:bg-[#FDE8E8] hover:text-[#B91C1C] disabled:opacity-30"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addItem}
                className="flex items-center gap-2 rounded-lg border border-[#E7DDE1] px-3 py-1.5 text-sm text-[#570019] transition hover:bg-[#F8EFF2]"
              >
                <Plus size={14} /> Add product
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="number"
                min="0"
                value={form.discount}
                onChange={(event) => setForm((prev) => ({ ...prev, discount: event.target.value }))}
                placeholder="Discount Rs"
                className={fieldClass}
              />
              <input
                type="number"
                min="0"
                max="100"
                value={form.taxRate}
                onChange={(event) => setForm((prev) => ({ ...prev, taxRate: event.target.value }))}
                placeholder="Tax %"
                className={fieldClass}
              />
              <input
                type="number"
                min="0"
                value={form.additionalCharges}
                onChange={(event) => setForm((prev) => ({ ...prev, additionalCharges: event.target.value }))}
                placeholder="Other charges"
                className={fieldClass}
              />
            </div>

            <div className="space-y-1 rounded-lg bg-[#F8EFF2] px-3 py-2 text-sm">
              <div className="flex justify-between text-[#777777]">
                <span>Subtotal</span>
                <span>{money(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#777777]">
                <span>Discount</span>
                <span>- {money(totals.discount)}</span>
              </div>
              <div className="flex justify-between text-[#777777]">
                <span>Tax</span>
                <span>{money(totals.tax)}</span>
              </div>
              <div className="flex justify-between text-[#777777]">
                <span>Other charges</span>
                <span>{money(totals.charges)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E7DDE1] pt-1 text-base font-bold text-[#800F2F]">
                <span>Total</span>
                <span>{money(totals.total)}</span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={form.paymentMethod}
                onChange={(event) => setForm((prev) => ({ ...prev, paymentMethod: event.target.value }))}
                className={fieldClass}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.paidAmount}
                onChange={(event) => setForm((prev) => ({ ...prev, paidAmount: event.target.value }))}
                placeholder="Paid now"
                className={fieldClass}
              />
            </div>

            <textarea
              value={form.note}
              onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="Note"
              rows={2}
              className={`w-full ${fieldClass}`}
            />

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-gradient-to-r from-[#570019] to-[#A4133C] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(128,15,47,0.6)] transition hover:from-[#4a0015] hover:to-[#8f1033] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Purchase'}
            </button>
          </form>
        </Modal>
      )}

      {detailId && (
        <PurchaseDetail purchaseId={detailId} onClose={() => setDetailId(null)} onChanged={refresh} />
      )}
    </div>
  );
}
