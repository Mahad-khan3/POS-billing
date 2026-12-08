import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  UserX,
  Wallet,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import { apiFetch } from '../services/api.js';
import { formatDate, formatDateTime, money } from '../utils/format.js';

const emptyForm = {
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  openingBalance: '',
  notes: '',
  isActive: true,
};

const methodOptions = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online Payment' },
  { value: 'mobile_wallet', label: 'Mobile Wallet' },
];

const statusTone = {
  pending: 'bg-amber-500/10 text-amber-300',
  partial: 'bg-amber-500/10 text-amber-700',
  received: 'bg-emerald-500/10 text-emerald-300',
  cancelled: 'bg-rose-500/10 text-rose-300',
};

export default function Suppliers() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15', status });
      if (search.trim()) params.set('search', search.trim());
      const response = await apiFetch(`/suppliers?${params.toString()}`);
      setRows(response.data);
      setPagination(response.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);

  const totals = useMemo(
    () => ({
      purchases: rows.reduce((sum, row) => sum + (row.totalPurchases || 0), 0),
      outstanding: rows.reduce((sum, row) => sum + (row.outstanding || 0), 0),
    }),
    [rows]
  );

  const openNew = () => setForm({ ...emptyForm });
  const openEdit = (supplier) =>
    setForm({
      _id: supplier._id,
      name: supplier.name || '',
      contactPerson: supplier.contactPerson || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
      openingBalance: supplier.openingBalance ? String(supplier.openingBalance) : '',
      notes: supplier.notes || '',
      isActive: supplier.isActive !== false,
    });

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Supplier name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        name: form.name,
        contactPerson: form.contactPerson,
        phone: form.phone,
        email: form.email,
        address: form.address,
        openingBalance: Number(form.openingBalance) || 0,
        notes: form.notes,
        isActive: form.isActive,
      };
      if (form._id) await apiFetch(`/suppliers/${form._id}`, { method: 'PATCH', body: JSON.stringify(body) });
      else await apiFetch('/suppliers', { method: 'POST', body: JSON.stringify(body) });
      setForm(null);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const archive = async (supplier) => {
    if (!window.confirm(`Archive supplier "${supplier.name}"?`)) return;
    try {
      await apiFetch(`/suppliers/${supplier._id}`, { method: 'DELETE' });
      refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Suppliers</h1>
          <p className="mt-1 text-sm text-slate-400">Supplier profiles, ledgers and payable balance</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600"
        >
          <Plus size={16} /> Add Supplier
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Suppliers</p>
          <p className="mt-1 text-xl font-bold">{pagination.total}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Purchases (this page)</p>
          <p className="mt-1 text-xl font-bold">{money(totals.purchases)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Payable (this page)</p>
          <p className={`mt-1 text-xl font-bold ${totals.outstanding > 0 ? 'text-amber-300' : ''}`}>
            {money(totals.outstanding)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        >
          <option value="all">All suppliers</option>
          <option value="active">Active</option>
          <option value="inactive">Archived</option>
        </select>
        <div className="relative ml-auto">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Name, contact, phone or email..."
            className="rounded-lg border border-slate-700 bg-slate-800 py-2 pl-8 pr-3 text-sm"
          />
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No suppliers found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Supplier</th>
                  <th className="px-3 py-2.5">Contact</th>
                  <th className="px-3 py-2.5 text-right">Purchases</th>
                  <th className="px-3 py-2.5 text-right">Paid</th>
                  <th className="px-3 py-2.5 text-right">Payable</th>
                  <th className="px-3 py-2.5">Last Purchase</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((supplier) => (
                  <tr key={supplier._id} className={supplier.isActive === false ? 'opacity-60' : ''}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-slate-100">{supplier.name}</p>
                      <p className="text-xs text-slate-500">
                        {supplier.isActive === false ? 'Archived' : `${supplier.purchaseCount} purchases`}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-400">
                      <p>{supplier.contactPerson || supplier.phone || '-'}</p>
                      <p>{supplier.phone && supplier.contactPerson ? supplier.phone : supplier.email || ''}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right">{money(supplier.totalPurchases)}</td>
                    <td className="px-3 py-2.5 text-right text-slate-400">{money(supplier.totalPaid)}</td>
                    <td
                      className={`px-3 py-2.5 text-right font-semibold ${
                        supplier.outstanding > 0 ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {money(supplier.outstanding)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {supplier.lastPurchase ? formatDate(supplier.lastPurchase) : '-'}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetailId(supplier._id)}
                          title="View ledger"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => openEdit(supplier)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Pencil size={15} />
                        </button>
                        {supplier.isActive !== false && (
                          <button
                            onClick={() => archive(supplier)}
                            title="Archive"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            <UserX size={15} />
                          </button>
                        )}
                      </div>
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
          Page {pagination.page} of {pagination.pages} • {pagination.total} suppliers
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

      {form && (
        <Modal
          title={form._id ? 'Edit Supplier' : 'Add Supplier'}
          subtitle="Contact details and opening payable for ledger"
          onClose={() => setForm(null)}
        >
          <form onSubmit={save} className="space-y-3">
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Supplier name *"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={form.contactPerson}
                onChange={(event) => setForm((prev) => ({ ...prev, contactPerson: event.target.value }))}
                placeholder="Contact person"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                placeholder="Phone"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <input
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              placeholder="Email"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <input
              value={form.address}
              onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
              placeholder="Address"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={form.openingBalance}
              onChange={(event) => setForm((prev) => ({ ...prev, openingBalance: event.target.value }))}
              placeholder="Opening balance (payable)"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <textarea
              value={form.notes}
              onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
              placeholder="Notes"
              rows={2}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            {form._id && (
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-800"
                />
                Active supplier
              </label>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Supplier'}
            </button>
          </form>
        </Modal>
      )}

      {detailId && (
        <SupplierDetail supplierId={detailId} onClose={() => setDetailId(null)} onChanged={refresh} />
      )}
    </div>
  );
}

function SupplierDetail({ supplierId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('ledger');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(`/suppliers/${supplierId}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    load();
  }, [load]);

  const pay = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await apiFetch(`/suppliers/${supplierId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(amount) || 0, method, note }),
      });
      setNotice(`Payment of ${money(response.data.amount)} recorded`);
      setAmount('');
      setNote('');
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const supplier = data?.supplier;
  const summary = data?.summary || {};
  const tabs = [
    { value: 'ledger', label: 'Ledger' },
    { value: 'purchases', label: 'Purchases' },
    { value: 'payments', label: 'Payments' },
  ];

  return (
    <Modal
      title={supplier ? supplier.name : 'Supplier'}
      subtitle={supplier ? supplier.contactPerson || supplier.phone || 'Supplier statement' : 'Loading...'}
      onClose={onClose}
      wide
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-slate-400">Loading supplier...</p>
      ) : error && !supplier ? (
        <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
      ) : supplier ? (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-4">
            {[
              ['Total Purchases', money(summary.totalPurchases)],
              ['Total Paid', money(summary.totalPaid)],
              ['Total Returns', money(summary.totalReturns)],
              ['Outstanding', money(summary.outstanding)],
            ].map(([label, value], index) => (
              <div key={label} className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
                <p className={`mt-0.5 text-sm font-bold ${index === 3 && summary.outstanding > 0 ? 'text-amber-300' : ''}`}>
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-2 rounded-lg bg-slate-800/30 px-3 py-2 text-xs text-slate-400 sm:grid-cols-3">
            <p>Contact: {supplier.contactPerson || '-'}</p>
            <p>Phone: {supplier.phone || '-'}</p>
            <p>Email: {supplier.email || '-'}</p>
          </div>

          {notice && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{notice}</p>
          )}
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

          {summary.outstanding > 0 && (
            <form onSubmit={pay} className="space-y-2 rounded-xl border border-slate-800 p-3">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Wallet size={15} className="text-amber-400" /> Pay supplier
              </p>
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder={`Max ${money(summary.outstanding)}`}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
                />
                <select
                  value={method}
                  onChange={(event) => setMethod(event.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
                >
                  {methodOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Pay'}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Note"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setAmount(String(summary.outstanding || ''))}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Full
                </button>
              </div>
            </form>
          )}

          <div className="flex gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
            {tabs.map((option) => (
              <button
                key={option.value}
                onClick={() => setTab(option.value)}
                className={`rounded px-3 py-1.5 text-sm ${
                  tab === option.value ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {tab === 'ledger' && (
            <div className="max-h-80 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Reference</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Debit</th>
                    <th className="px-3 py-2 text-right">Credit</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data.ledger || []).map((entry, index) => (
                    <tr key={`${entry.reference}-${index}`}>
                      <td className="px-3 py-2 text-xs text-slate-500">{formatDate(entry.date)}</td>
                      <td className="px-3 py-2 text-slate-300">{entry.reference}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{entry.description}</td>
                      <td className="px-3 py-2 text-right text-emerald-300">
                        {entry.debit ? money(entry.debit) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right text-amber-300">
                        {entry.credit ? money(entry.credit) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">{money(entry.balance)}</td>
                    </tr>
                  ))}
                  {(data.ledger || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-xs text-slate-500">
                        No ledger entries
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'purchases' && (
            <div className="max-h-80 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Invoice</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Due</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data.purchases || []).map((purchase) => (
                    <tr key={purchase._id} className={purchase.status === 'cancelled' ? 'opacity-60' : ''}>
                      <td className="px-3 py-2 font-medium">{purchase.invoiceNumber}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{formatDate(purchase.purchasedAt)}</td>
                      <td className="px-3 py-2 text-right">{money(purchase.total)}</td>
                      <td className={`px-3 py-2 text-right ${purchase.dueAmount > 0 ? 'text-amber-300' : 'text-slate-500'}`}>
                        {money(purchase.dueAmount)}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${statusTone[purchase.status] || ''}`}>
                          {purchase.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(data.purchases || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-500">
                        No purchases
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payments' && (
            <div className="max-h-80 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Method</th>
                    <th className="px-3 py-2">Note</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data.payments || []).map((payment) => (
                    <tr key={payment._id}>
                      <td className="px-3 py-2 text-xs text-slate-500">{formatDateTime(payment.paidAt)}</td>
                      <td className="px-3 py-2 text-slate-300">{payment.method}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{payment.note || '-'}</td>
                      <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                        {money(payment.amount)}
                      </td>
                    </tr>
                  ))}
                  {(data.payments || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-xs text-slate-500">
                        No payments
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

