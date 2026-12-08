import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  UserX,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import { apiFetch } from '../services/api.js';
import { formatDate, money } from '../utils/format.js';

const ROLES = [
  { value: 'salesman', label: 'Salesman' },
  { value: 'worker', label: 'Worker' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'manager', label: 'Manager' },
  { value: 'other', label: 'Other' },
];

const roleLabel = (value) => ROLES.find((role) => role.value === value)?.label || value || '-';

const todayInput = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
  name: '',
  designation: 'salesman',
  phone: '',
  email: '',
  address: '',
  salary: '',
  joinDate: todayInput(),
  notes: '',
  isActive: true,
};

export default function Workers() {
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

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15', status });
      if (search.trim()) params.set('search', search.trim());
      const response = await apiFetch(`/workers?${params.toString()}`);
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

  const totals = useMemo(() => {
    const active = rows.filter((row) => row.isActive !== false);
    return {
      active: active.length,
      salary: active.reduce((sum, row) => sum + (Number(row.salary) || 0), 0),
    };
  }, [rows]);

  const openNew = () => setForm({ ...emptyForm });
  const openEdit = (worker) =>
    setForm({
      _id: worker._id,
      name: worker.name || '',
      designation: worker.designation || 'salesman',
      phone: worker.phone || '',
      email: worker.email || '',
      address: worker.address || '',
      salary: worker.salary ? String(worker.salary) : '',
      joinDate: worker.joinDate ? String(worker.joinDate).slice(0, 10) : todayInput(),
      notes: worker.notes || '',
      isActive: worker.isActive !== false,
    });

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Worker name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        name: form.name,
        designation: form.designation,
        phone: form.phone,
        email: form.email,
        address: form.address,
        salary: Number(form.salary) || 0,
        joinDate: form.joinDate,
        notes: form.notes,
        isActive: form.isActive,
      };
      if (form._id) {
        await apiFetch(`/workers/${form._id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/workers', { method: 'POST', body: JSON.stringify(body) });
      }
      setForm(null);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const archive = async (worker) => {
    if (!window.confirm(`Archive worker "${worker.name}"?`)) return;
    try {
      await apiFetch(`/workers/${worker._id}`, { method: 'DELETE' });
      refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const restore = async (worker) => {
    try {
      await apiFetch(`/workers/${worker._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: true }),
      });
      refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-indigo-500';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workers / Salesmen</h1>
          <p className="mt-1 text-sm text-slate-400">Add and manage your shop staff</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600"
        >
          <Plus size={16} /> Add Worker
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Total Workers</p>
          <p className="mt-1 text-xl font-bold">{pagination.total}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Active (this page)</p>
          <p className="mt-1 text-xl font-bold text-emerald-300">{totals.active}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Monthly Salary (this page)</p>
          <p className="mt-1 text-xl font-bold">{money(totals.salary)}</p>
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
          <option value="all">All workers</option>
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
            placeholder="Name, role, phone or email..."
            className="rounded-lg border border-slate-700 bg-slate-800 py-2 pl-8 pr-3 text-sm"
          />
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No workers found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Worker</th>
                  <th className="px-3 py-2.5">Contact</th>
                  <th className="px-3 py-2.5 text-right">Salary</th>
                  <th className="px-3 py-2.5 text-right">Sales</th>
                  <th className="px-3 py-2.5 text-right">Profit</th>
                  <th className="px-3 py-2.5">Join Date</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((worker) => (
                  <tr key={worker._id} className={worker.isActive === false ? 'opacity-60' : ''}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-slate-100">{worker.name}</p>
                      <p className="text-xs text-slate-500">{roleLabel(worker.designation)}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-400">
                      <p>{worker.phone || '-'}</p>
                      <p>{worker.email || ''}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right">{money(worker.salary || 0)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <p className="font-semibold">{money(worker.salesTotal || 0)}</p>
                      <p className="text-xs text-slate-500">{worker.salesCount || 0} invoices</p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-300">
                      {money(worker.profit || 0)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {worker.joinDate ? formatDate(worker.joinDate) : '-'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          worker.isActive === false
                            ? 'bg-slate-800 text-slate-500'
                            : 'bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {worker.isActive === false ? 'Archived' : 'Active'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(worker)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Pencil size={15} />
                        </button>
                        {worker.isActive === false ? (
                          <button
                            onClick={() => restore(worker)}
                            title="Restore"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-300"
                          >
                            <RotateCcw size={15} />
                          </button>
                        ) : (
                          <button
                            onClick={() => archive(worker)}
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
          Page {pagination.page} of {pagination.pages} • {pagination.total} workers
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
          title={form._id ? 'Edit Worker' : 'Add Worker'}
          subtitle="Worker / salesman details"
          onClose={() => setForm(null)}
        >
          <form onSubmit={save} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                <span className="text-slate-400">Name *</span>
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-400">Role</span>
                <select
                  value={form.designation}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, designation: event.target.value }))
                  }
                  className={`mt-1 ${inputClass}`}
                >
                  {ROLES.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-slate-400">Salary</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.salary}
                  onChange={(event) => setForm((prev) => ({ ...prev, salary: event.target.value }))}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-400">Phone</span>
                <input
                  value={form.phone}
                  onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-400">Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="block text-sm">
                <span className="text-slate-400">Join date</span>
                <input
                  type="date"
                  value={form.joinDate}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, joinDate: event.target.value }))
                  }
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="flex items-center gap-2 self-end text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, isActive: event.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-800"
                />
                Active
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="text-slate-400">Address</span>
                <input
                  value={form.address}
                  onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="text-slate-400">Notes</span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {saving ? 'Saving...' : form._id ? 'Save changes' : 'Create worker'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
