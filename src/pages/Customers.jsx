import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  Pencil,
  Plus,
  Search,
  UserX,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import { apiFetch } from '../services/api.js';
import { formatDate, formatDateTime, money } from '../utils/format.js';

const emptyForm = {
  name: '',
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

const paymentTone = {
  paid: 'bg-emerald-500/10 text-emerald-300',
  partial: 'bg-amber-500/10 text-amber-300',
  unpaid: 'bg-rose-500/10 text-rose-300',
};

export default function Customers() {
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
      const response = await apiFetch(`/customers?${params.toString()}`);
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
      sales: rows.reduce((sum, row) => sum + (row.totalSales || 0), 0),
      outstanding: rows.reduce((sum, row) => sum + (row.outstanding || 0), 0),
    }),
    [rows]
  );

  const openNew = () => setForm({ ...emptyForm });
  const openEdit = (customer) =>
    setForm({
      _id: customer._id,
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      openingBalance: customer.openingBalance ? String(customer.openingBalance) : '',
      notes: customer.notes || '',
      isActive: customer.isActive !== false,
    });

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Customer name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: form.address,
        openingBalance: Number(form.openingBalance) || 0,
        notes: form.notes,
        isActive: form.isActive,
      };
      if (form._id) await apiFetch(`/customers/${form._id}`, { method: 'PATCH', body: JSON.stringify(body) });
      else await apiFetch('/customers', { method: 'POST', body: JSON.stringify(body) });
      setForm(null);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const archive = async (customer) => {
    if (!window.confirm(`Archive customer "${customer.name}"?`)) return;
    try {
      await apiFetch(`/customers/${customer._id}`, { method: 'DELETE' });
      refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="mt-1 text-sm text-slate-400">Customer profiles, ledgers and outstanding balance</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600"
        >
          <Plus size={16} /> Add Customer
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Customers</p>
          <p className="mt-1 text-xl font-bold">{pagination.total}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Sales (this page)</p>
          <p className="mt-1 text-xl font-bold">{money(totals.sales)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Outstanding (this page)</p>
          <p className={`mt-1 text-xl font-bold ${totals.outstanding > 0 ? 'text-rose-300' : ''}`}>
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
          <option value="all">All customers</option>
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
            placeholder="Name, phone or email..."
            className="rounded-lg border border-slate-700 bg-slate-800 py-2 pl-8 pr-3 text-sm"
          />
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No customers found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Contact</th>
                  <th className="px-3 py-2.5 text-right">Sales</th>
                  <th className="px-3 py-2.5 text-right">Paid</th>
                  <th className="px-3 py-2.5 text-right">Outstanding</th>
                  <th className="px-3 py-2.5">Last Sale</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((customer) => (
                  <tr key={customer._id} className={customer.isActive === false ? 'opacity-60' : ''}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-slate-100">{customer.name}</p>
                      <p className="text-xs text-slate-500">
                        {customer.isActive === false ? 'Archived' : `${customer.saleCount} invoices`}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-400">
                      <p>{customer.phone || '-'}</p>
                      <p>{customer.email || ''}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right">{money(customer.totalSales)}</td>
                    <td className="px-3 py-2.5 text-right text-slate-400">{money(customer.totalPaid)}</td>
                    <td
                      className={`px-3 py-2.5 text-right font-semibold ${
                        customer.outstanding > 0 ? 'text-rose-300' : 'text-slate-400'
                      }`}
                    >
                      {money(customer.outstanding)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {customer.lastSale ? formatDate(customer.lastSale) : '-'}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetailId(customer._id)}
                          title="View ledger"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => openEdit(customer)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Pencil size={15} />
                        </button>
                        {customer.isActive !== false && (
                          <button
                            onClick={() => archive(customer)}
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
          Page {pagination.page} of {pagination.pages} • {pagination.total} customers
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
          title={form._id ? 'Edit Customer' : 'Add Customer'}
          subtitle="Contact details and opening balance for ledger"
          onClose={() => setForm(null)}
        >
          <form onSubmit={save} className="space-y-3">
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Customer name *"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                placeholder="Phone"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                placeholder="Email"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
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
              placeholder="Opening balance (due)"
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
                Active customer
              </label>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Customer'}
            </button>
          </form>
        </Modal>
      )}

      {detailId && (
        <CustomerDetail
          customerId={detailId}
          onClose={() => setDetailId(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}

function CustomerDetail({ customerId, onClose, onChanged }) {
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
      const response = await apiFetch(`/customers/${customerId}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    load();
  }, [load]);

  const collect = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await apiFetch(`/customers/${customerId}/collect`, {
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

  const customer = data?.customer;
  const summary = data?.summary || {};
  const tabs = [
    { value: 'ledger', label: 'Ledger' },
    { value: 'sales', label: 'Sales' },
    { value: 'payments', label: 'Payments' },
  ];

  return (
    <Modal
      title={customer ? customer.name : 'Customer'}
      subtitle={customer ? customer.phone || customer.email || 'Customer statement' : 'Loading...'}
      onClose={onClose}
      wide
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-slate-400">Loading customer...</p>
      ) : error && !customer ? (
        <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
      ) : customer ? (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-4">
            {[
              ['Total Sales', money(summary.totalSales)],
              ['Total Paid', money(summary.totalPaid)],
              ['Credit Sales', money(summary.creditSales)],
              ['Outstanding', money(summary.outstanding)],
            ].map(([label, value], index) => (
              <div key={label} className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
                <p className={`mt-0.5 text-sm font-bold ${index === 3 && summary.outstanding > 0 ? 'text-rose-300' : ''}`}>
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-2 rounded-lg bg-slate-800/30 px-3 py-2 text-xs text-slate-400 sm:grid-cols-3">
            <p>Phone: {customer.phone || '-'}</p>
            <p>Email: {customer.email || '-'}</p>
            <p>Address: {customer.address || '-'}</p>
          </div>

          {notice && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{notice}</p>
          )}
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

          {summary.outstanding > 0 && (
            <form onSubmit={collect} className="space-y-2 rounded-xl border border-slate-800 p-3">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CreditCard size={15} className="text-emerald-400" /> Collect payment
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
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Collect'}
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
                      <td className="px-3 py-2 text-right text-slate-300">
                        {entry.debit ? money(entry.debit) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right text-emerald-300">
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

          {tab === 'sales' && (
            <div className="max-h-80 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Invoice</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Due</th>
                    <th className="px-3 py-2">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data.sales || []).map((sale) => (
                    <tr key={sale._id} className={sale.status === 'cancelled' ? 'opacity-60' : ''}>
                      <td className="px-3 py-2 font-medium">{sale.invoiceNumber}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{formatDate(sale.soldAt)}</td>
                      <td className="px-3 py-2 text-right">{money(sale.total)}</td>
                      <td className={`px-3 py-2 text-right ${sale.dueAmount > 0 ? 'text-rose-300' : 'text-slate-500'}`}>
                        {money(sale.dueAmount)}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${paymentTone[sale.paymentStatus] || ''}`}>
                          {sale.status === 'cancelled' ? 'Cancelled' : sale.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(data.sales || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-500">
                        No sales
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
