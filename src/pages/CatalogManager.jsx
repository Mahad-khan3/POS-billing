import { useCallback, useEffect, useState } from 'react';
import { ArchiveRestore, Check, Pencil, Plus, X } from 'lucide-react';
import { apiFetch } from '../services/api.js';

const singular = { categories: 'Category', brands: 'Brand', units: 'Unit' };

export default function CatalogManager({ type, title, subtitle, embedded = false }) {
  const isUnits = type === 'units';
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState({ name: '', description: '', shortName: '' });
  const [editingId, setEditingId] = useState('');
  const [editDraft, setEditDraft] = useState({ name: '', description: '', shortName: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch(`/${type}`);
      setItems(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!draft.name.trim()) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/${type}`, {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      setDraft({ name: '', description: '', shortName: '' });
      setToast(`${singular[type]} added`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setEditDraft({
      name: item.name || '',
      description: item.description || '',
      shortName: item.shortName || '',
    });
  };

  const saveEdit = async (id) => {
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/${type}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(editDraft),
      });
      setEditingId('');
      setToast(`${singular[type]} updated`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (item) => {
    setError('');
    try {
      if (item.isActive) {
        await apiFetch(`/${type}/${item._id}`, { method: 'DELETE' });
        setToast(`${singular[type]} archived`);
      } else {
        await apiFetch(`/${type}/${item._id}`, {
          method: 'PATCH',
          body: JSON.stringify({ isActive: true }),
        });
        setToast(`${singular[type]} restored`);
      }
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-indigo-500';

  return (
    <div className="space-y-5">
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
      )}

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
      {toast && <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{toast}</p>}

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-[1.5fr_1.5fr_auto]"
      >
        <input
          required
          placeholder={`${singular[type]} name`}
          value={draft.name}
          onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
          className={inputClass}
        />
        {isUnits ? (
          <input
            placeholder="Short name (e.g. pcs)"
            value={draft.shortName}
            onChange={(event) => setDraft((prev) => ({ ...prev, shortName: event.target.value }))}
            className={inputClass}
          />
        ) : (
          <input
            placeholder="Description (optional)"
            value={draft.description}
            onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
            className={inputClass}
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
        >
          <Plus size={16} />
          Add
        </button>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              {isUnits ? (
                <th className="px-4 py-3">Short name</th>
              ) : (
                <th className="px-4 py-3">Description</th>
              )}
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  No records yet
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const editing = editingId === item._id;
                return (
                  <tr key={item._id} className="text-slate-300">
                    <td className="px-4 py-3">
                      {editing ? (
                        <input
                          value={editDraft.name}
                          onChange={(event) =>
                            setEditDraft((prev) => ({ ...prev, name: event.target.value }))
                          }
                          className={inputClass}
                        />
                      ) : (
                        <span className="font-medium text-slate-100">{item.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {editing ? (
                        isUnits ? (
                          <input
                            value={editDraft.shortName}
                            onChange={(event) =>
                              setEditDraft((prev) => ({ ...prev, shortName: event.target.value }))
                            }
                            className={inputClass}
                          />
                        ) : (
                          <input
                            value={editDraft.description}
                            onChange={(event) =>
                              setEditDraft((prev) => ({ ...prev, description: event.target.value }))
                            }
                            className={inputClass}
                          />
                        )
                      ) : (
                        (isUnits ? item.shortName : item.description) || '-'
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400">{item.productCount ?? 0}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          item.isActive
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {editing ? (
                          <>
                            <button
                              title="Save"
                              onClick={() => saveEdit(item._id)}
                              className="rounded p-1.5 text-emerald-400 hover:bg-emerald-500/10"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              title="Cancel"
                              onClick={() => setEditingId('')}
                              className="rounded p-1.5 text-slate-400 hover:bg-slate-800"
                            >
                              <X size={16} />
                            </button>
                          </>
                        ) : (
                          <button
                            title="Edit"
                            onClick={() => startEdit(item)}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        <button
                          title={item.isActive ? 'Archive' : 'Restore'}
                          onClick={() => toggleActive(item)}
                          className={`rounded p-1.5 ${
                            item.isActive
                              ? 'text-amber-400 hover:bg-amber-500/10'
                              : 'text-emerald-400 hover:bg-emerald-500/10'
                          }`}
                        >
                          <ArchiveRestore size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
