import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  ImageUp,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '../services/api.js';
import { PAYMENT_METHODS } from '../utils/invoice.js';
import { formatDateTime } from '../utils/format.js';

const tabs = [
  { value: 'business', label: 'Business', icon: Building2 },
  { value: 'billing', label: 'Billing & Tax', icon: Settings2 },
  { value: 'payments', label: 'Payment Methods', icon: Wallet },
  { value: 'backup', label: 'Backup & Restore', icon: DatabaseBackup },
  { value: 'activity', label: 'Activity Log', icon: ShieldCheck },
];

const emptyForm = {
  businessName: '',
  phone: '',
  email: '',
  address: '',
  currency: 'PKR',
  taxEnabled: false,
  taxRate: '',
  invoicePrefix: 'INV',
  invoiceNextNumber: '1',
  purchasePrefix: 'PUR',
  purchaseNextNumber: '1',
  paymentMethods: [],
};

export default function Settings() {
  const [tab, setTab] = useState('business');
  const [form, setForm] = useState(emptyForm);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);

  const [backupBusy, setBackupBusy] = useState(false);
  const [restoreFile, setRestoreFile] = useState(null);
  const [confirmText, setConfirmText] = useState('');
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreResult, setRestoreResult] = useState(null);

  const [activity, setActivity] = useState([]);
  const [activityPagination, setActivityPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [activitySearch, setActivitySearch] = useState('');
  const [activityPage, setActivityPage] = useState(1);
  const [activityLoading, setActivityLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch('/settings');
      const data = response.data;
      setSettings(data);
      setForm({
        businessName: data.businessName || '',
        phone: data.phone || '',
        email: data.email || '',
        address: data.address || '',
        currency: data.currency || 'PKR',
        taxEnabled: data.taxEnabled === true,
        taxRate: String(data.taxRate ?? ''),
        invoicePrefix: data.invoicePrefix || 'INV',
        invoiceNextNumber: String(data.invoiceNextNumber ?? 1),
        purchasePrefix: data.purchasePrefix || 'PUR',
        purchaseNextNumber: String(data.purchaseNextNumber ?? 1),
        paymentMethods: Array.isArray(data.paymentMethods) ? data.paymentMethods : [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    try {
      const params = new URLSearchParams({ page: String(activityPage), limit: '15' });
      if (activitySearch.trim()) params.set('search', activitySearch.trim());
      const response = await apiFetch(`/settings/activity?${params.toString()}`);
      setActivity(response.data);
      setActivityPagination(response.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
      setActivity([]);
    } finally {
      setActivityLoading(false);
    }
  }, [activityPage, activitySearch]);

  useEffect(() => {
    if (tab !== 'activity') return;
    const timer = setTimeout(loadActivity, 250);
    return () => clearTimeout(timer);
  }, [tab, loadActivity]);

  const save = async (event) => {
    event.preventDefault();
    if (tab === 'payments' && form.paymentMethods.length === 0) {
      setError('Select at least one payment method');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const body = {
        businessName: form.businessName,
        phone: form.phone,
        email: form.email,
        address: form.address,
        currency: form.currency,
        taxEnabled: form.taxEnabled,
        taxRate: Number(form.taxRate) || 0,
        invoicePrefix: form.invoicePrefix,
        invoiceNextNumber: Number(form.invoiceNextNumber) || 1,
        purchasePrefix: form.purchasePrefix,
        purchaseNextNumber: Number(form.purchaseNextNumber) || 1,
        paymentMethods: form.paymentMethods,
      };
      const response = await apiFetch('/settings', { method: 'PUT', body: JSON.stringify(body) });
      setSettings(response.data);
      setNotice('Settings saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoBusy(true);
    setError('');
    setNotice('');
    try {
      const body = new FormData();
      body.append('logo', file);
      const response = await apiFetch('/settings/logo', { method: 'PUT', body });
      setSettings(response.data);
      setNotice('Logo updated');
    } catch (err) {
      setError(err.message);
    } finally {
      setLogoBusy(false);
      event.target.value = '';
    }
  };

  const downloadBackup = async () => {
    setBackupBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await apiFetch('/settings/backup');
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pos-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setNotice('Backup file downloaded');
    } catch (err) {
      setError(err.message);
    } finally {
      setBackupBusy(false);
    }
  };

  const restore = async (event) => {
    event.preventDefault();
    if (!restoreFile) {
      setError('Select a backup JSON file');
      return;
    }
    if (confirmText !== 'RESTORE') {
      setError('Type RESTORE to confirm');
      return;
    }
    setRestoreBusy(true);
    setError('');
    setNotice('');
    setRestoreResult(null);
    try {
      const text = await restoreFile.text();
      const parsed = JSON.parse(text);
      const response = await apiFetch('/settings/restore', {
        method: 'POST',
        body: JSON.stringify({ confirm: 'RESTORE', data: parsed }),
      });
      setRestoreResult(response.data);
      setNotice('Backup restored successfully');
      setRestoreFile(null);
      setConfirmText('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setRestoreBusy(false);
    }
  };

  const toggleMethod = (value) =>
    setForm((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.includes(value)
        ? prev.paymentMethods.filter((method) => method !== value)
        : [...prev.paymentMethods, value],
    }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Business profile, invoice numbering, payment methods, backup and activity log
        </p>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-1">
        {tabs.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => {
              setTab(value);
              setError('');
              setNotice('');
            }}
            className={`flex shrink-0 items-center gap-2 rounded px-3 py-1.5 text-sm ${
              tab === value ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
      {notice && <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{notice}</p>}

      {loading ? (
        <p className="rounded-xl border border-slate-800 bg-slate-900 py-12 text-center text-sm text-slate-500">
          Loading settings...
        </p>
      ) : (
        <>
          {tab === 'business' && (
            <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
                  {settings?.logo ? (
                    <img src={settings.logo} alt="Business logo" className="h-full w-full object-cover" />
                  ) : (
                    <Building2 size={28} className="text-slate-500" />
                  )}
                </div>
                <div>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
                    <ImageUp size={15} /> {logoBusy ? 'Uploading...' : 'Upload Logo'}
                    <input type="file" accept="image/*" onChange={uploadLogo} disabled={logoBusy} className="hidden" />
                  </label>
                  <p className="mt-1 text-xs text-slate-500">PNG or JPG, square image recommended</p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-slate-500">
                  Business name
                  <input
                    value={form.businessName}
                    onChange={(event) => setForm((prev) => ({ ...prev, businessName: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  Currency
                  <input
                    value={form.currency}
                    onChange={(event) => setForm((prev) => ({ ...prev, currency: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  Phone
                  <input
                    value={form.phone}
                    onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  Email
                  <input
                    value={form.email}
                    onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                  />
                </label>
              </div>
              <label className="block text-xs text-slate-500">
                Address
                <textarea
                  value={form.address}
                  onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Business Info'}
              </button>
            </form>
          )}

          {tab === 'billing' && (
            <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.taxEnabled}
                    onChange={(event) => setForm((prev) => ({ ...prev, taxEnabled: event.target.checked }))}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-800"
                  />
                  Enable tax by default on sales
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-500">
                  Default tax rate %
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.taxRate}
                    onChange={(event) => setForm((prev) => ({ ...prev, taxRate: event.target.value }))}
                    className="w-24 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-100"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-slate-500">
                  Sales invoice prefix
                  <input
                    value={form.invoicePrefix}
                    onChange={(event) => setForm((prev) => ({ ...prev, invoicePrefix: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm uppercase text-slate-100"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  Next sales invoice number
                  <input
                    type="number"
                    min="1"
                    value={form.invoiceNextNumber}
                    onChange={(event) => setForm((prev) => ({ ...prev, invoiceNextNumber: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  Purchase prefix
                  <input
                    value={form.purchasePrefix}
                    onChange={(event) => setForm((prev) => ({ ...prev, purchasePrefix: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm uppercase text-slate-100"
                  />
                </label>
                <label className="text-xs text-slate-500">
                  Next purchase number
                  <input
                    type="number"
                    min="1"
                    value={form.purchaseNextNumber}
                    onChange={(event) => setForm((prev) => ({ ...prev, purchaseNextNumber: event.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
                  />
                </label>
              </div>
              <p className="text-xs text-slate-500">
                Next numbers are used for future invoices only. Existing documents are unchanged.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Billing Settings'}
              </button>
            </form>
          )}

          {tab === 'payments' && (
            <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-sm text-slate-400">Enabled methods appear in POS billing.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.value}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-800/40 px-3 py-2 text-sm text-slate-300"
                  >
                    <input
                      type="checkbox"
                      checked={form.paymentMethods.includes(method.value)}
                      onChange={() => toggleMethod(method.value)}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-900"
                    />
                    {method.label}
                  </label>
                ))}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Payment Methods'}
              </button>
            </form>
          )}

          {tab === 'backup' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="flex items-center gap-2 font-semibold">
                  <DatabaseBackup size={17} className="text-indigo-400" /> Download Backup
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Includes products, customers, suppliers, sales, purchases, payments, expenses and settings.
                </p>
                <button
                  onClick={downloadBackup}
                  disabled={backupBusy}
                  className="mt-3 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                >
                  {backupBusy ? 'Preparing...' : 'Download JSON Backup'}
                </button>
              </div>

              <form onSubmit={restore} className="space-y-3 rounded-xl border border-rose-500/30 bg-slate-900 p-4">
                <h2 className="flex items-center gap-2 font-semibold text-rose-300">
                  <Upload size={17} /> Restore from Backup
                </h2>
                <p className="text-sm text-slate-400">
                  Warning: restoring replaces all current data with the backup contents. Export a fresh backup first.
                </p>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(event) => setRestoreFile(event.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-sm file:text-slate-200"
                />
                <input
                  value={confirmText}
                  onChange={(event) => setConfirmText(event.target.value)}
                  placeholder="Type RESTORE to confirm"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={restoreBusy}
                  className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
                >
                  {restoreBusy ? 'Restoring...' : 'Restore Data'}
                </button>
                {restoreResult && (
                  <div className="rounded-lg bg-slate-800/50 px-3 py-2 text-xs text-slate-400">
                    {Object.entries(restoreResult).map(([key, value]) => (
                      <span key={key} className="mr-3 inline-block">
                        {key}: {value}
                      </span>
                    ))}
                  </div>
                )}
              </form>
            </div>
          )}

          {tab === 'activity' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative ml-auto">
                  <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    value={activitySearch}
                    onChange={(event) => {
                      setActivitySearch(event.target.value);
                      setActivityPage(1);
                    }}
                    placeholder="Action, entity or description..."
                    className="rounded-lg border border-slate-700 bg-slate-800 py-2 pl-8 pr-3 text-sm"
                  />
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                {activityLoading ? (
                  <p className="py-12 text-center text-sm text-slate-500">Loading activity...</p>
                ) : activity.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">No activity recorded</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Action</th>
                          <th className="px-3 py-2.5">Description</th>
                          <th className="px-3 py-2.5">User</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {activity.map((entry) => (
                          <tr key={entry._id}>
                            <td className="px-3 py-2.5 text-xs text-slate-500">
                              {formatDateTime(entry.createdAt)}
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-300">
                                {entry.action}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-slate-300">{entry.description}</td>
                            <td className="px-3 py-2.5 text-xs text-slate-400">
                              {entry.user?.name || 'System'}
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
                  Page {activityPagination.page} of {activityPagination.pages} •{' '}
                  {activityPagination.total} entries
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActivityPage((value) => Math.max(1, value - 1))}
                    disabled={activityPagination.page <= 1}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
                  >
                    <ChevronLeft size={15} /> Prev
                  </button>
                  <button
                    onClick={() =>
                      setActivityPage((value) => Math.min(activityPagination.pages, value + 1))
                    }
                    disabled={activityPagination.page >= activityPagination.pages}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
