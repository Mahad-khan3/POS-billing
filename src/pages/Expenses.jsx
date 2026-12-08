import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import { apiFetch } from '../services/api.js';
import { formatDate, money } from '../utils/format.js';

const CATEGORY_LABELS = {
  rent: 'Rent',
  electricity: 'Electricity',
  internet: 'Internet',
  transportation: 'Transportation',
  salaries: 'Salaries',
  maintenance: 'Maintenance',
  packaging: 'Packaging',
  other: 'Other',
};

const categories = Object.keys(CATEGORY_LABELS);
const categoryLabel = (value) => CATEGORY_LABELS[value] || value || 'Other';

const methodOptions = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online Payment' },
  { value: 'mobile_wallet', label: 'Mobile Wallet' },
];

const todayInput = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
  title: '',
  category: 'other',
  amount: '',
  paymentMethod: 'cash',
  expenseDate: todayInput(),
  note: '',
};

const ranges = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
];

export default function Expenses() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [summary, setSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [range, setRange] = useState('all');
  const [category, setCategory] = useState('all');
  const [visibility, setVisibility] = useState('active');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reversal, setReversal] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, range, category, visibility]);

  const loadSummary = useCallback(async () => {
    try {
      const response = await apiFetch('/expenses/summary');
      setSummary(response.data);
    } catch {
      setSummary(null);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, reloadKey]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10', range, category });
      if (search.trim()) params.set('search', search.trim());
      if (visibility === 'all') params.set('includeDeleted', 'true');
      const response = await apiFetch(`/expenses?${params.toString()}`);
      setRows(response.data);
      setPagination(response.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, range, category, visibility]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);

  const openNew = () => setForm({ ...emptyForm });
  const openEdit = (expense) =>
    setForm({
      _id: expense._id,
      title: expense.title || '',
      category: expense.category || 'other',
      amount: String(expense.amount || ''),
      paymentMethod: expense.paymentMethod || 'cash',
      expenseDate: expense.expenseDate ? expense.expenseDate.slice(0, 10) : todayInput(),
      note: expense.note || '',
    });

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = {
        title: form.title,
        category: form.category,
        amount: Number(form.amount) || 0,
        paymentMethod: form.paymentMethod,
        expenseDate: form.expenseDate,
        note: form.note,
      };
      if (form._id) await apiFetch(`/expenses/${form._id}`, { method: 'PATCH', body: JSON.stringify(body) });
      else await apiFetch('/expenses', { method: 'POST', body: JSON.stringify(body) });
      setForm(null);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const reverse = async (event) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError('Reversal reason is required');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/expenses/${reversal._id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason }),
      });
      setReversal(null);
      setReason('');
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const restore = async (expense) => {
    if (!window.confirm(`Restore expense "${expense.title}"?`)) return;
    setError('');
    try {
      await apiFetch(`/expenses/${expense._id}/restore`, { method: 'PATCH', body: JSON.stringify({}) });
      refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const cards = [
    { label: 'Total Expenses', value: money(summary?.all?.total || 0), sub: `${summary?.all?.count || 0} entries` },
    { label: 'This Month', value: money(summary?.month?.total || 0), sub: `${summary?.month?.count || 0} entries` },
    { label: 'Today', value: money(summary?.today?.total || 0), sub: `${summary?.today?.count || 0} entries` },
    {
      label: 'Top Category',
      value: categoryLabel(summary?.byCategory?.[0]?._id),
      sub: money(summary?.byCategory?.[0]?.total || 0),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="mt-1 text-sm text-slate-400">Record shop expenses and reverse entries with a reason</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600"
        >
          <Plus size={16} /> Add Expense
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className="mt-1 text-xl font-bold">{card.value}</p>
            <p className="text-xs text-slate-500">{card.sub}</p>
          </div>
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

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="all">All categories</option>
            {categories.map((value) => (
              <option key={value} value={value}>
                {categoryLabel(value)}
              </option>
            ))}
          </select>
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm"
          >
            <option value="active">Active only</option>
            <option value="all">Include reversed</option>
          </select>
          <div className="relative">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Title or note..."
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
          <p className="py-12 text-center text-sm text-slate-500">No expenses found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Title</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((expense) => (
                  <tr key={expense._id} className={expense.isDeleted ? 'opacity-60' : ''}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-slate-100">{expense.title}</p>
                      {expense.note && <p className="text-xs text-slate-500">{expense.note}</p>}
                      {expense.isDeleted && expense.reversalReason && (
                        <p className="text-xs text-rose-300">Reversed: {expense.reversalReason}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">{categoryLabel(expense.category)}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{formatDate(expense.expenseDate)}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-400">{expense.paymentMethod}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">{money(expense.amount)}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          expense.isDeleted
                            ? 'bg-rose-500/10 text-rose-300'
                            : 'bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {expense.isDeleted ? 'Reversed' : 'Active'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {expense.isDeleted ? (
                          <button
                            onClick={() => restore(expense)}
                            title="Restore"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-300"
                          >
                            <RotateCcw size={15} />
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => openEdit(expense)}
                              title="Edit"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => {
                                setReversal(expense);
                                setReason('');
                                setError('');
                              }}
                              title="Reverse"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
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

      {form && (
        <Modal
          title={form._id ? 'Edit Expense' : 'Add Expense'}
          subtitle="Expense entries reduce net profit in reports"
          onClose={() => setForm(null)}
        >
          <form onSubmit={save} className="space-y-3">
            <input
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Title (e.g. Shop rent)"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              >
                {categories.map((value) => (
                  <option key={value} value={value}>
                    {categoryLabel(value)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
                placeholder="Amount *"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={form.paymentMethod}
                onChange={(event) => setForm((prev) => ({ ...prev, paymentMethod: event.target.value }))}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              >
                {methodOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={form.expenseDate}
                onChange={(event) => setForm((prev) => ({ ...prev, expenseDate: event.target.value }))}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              value={form.note}
              onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="Note"
              rows={2}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Expense'}
            </button>
          </form>
        </Modal>
      )}

      {reversal && (
        <Modal
          title="Reverse Expense"
          subtitle={`${reversal.title} • ${money(reversal.amount)}`}
          onClose={() => setReversal(null)}
        >
          <form onSubmit={reverse} className="space-y-3">
            <p className="text-sm text-slate-400">
              Reversed expenses are kept for audit history but excluded from totals and reports.
            </p>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Reason for reversal *"
              rows={3}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Confirm Reversal'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
