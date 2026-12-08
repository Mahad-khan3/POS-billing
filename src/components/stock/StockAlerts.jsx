import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { apiFetch } from '../../services/api.js';

function AlertTable({ items, tone, emptyText }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center text-sm text-slate-500">
        <CheckCircle2 size={22} className="text-emerald-400" />
        {emptyText}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr className="border-b border-slate-800">
            <th className="px-4 py-2">Product</th>
            <th className="px-4 py-2">SKU</th>
            <th className="px-4 py-2">Category</th>
            <th className="px-4 py-2 text-right">Stock</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {items.map((item) => (
            <tr key={item.id} className="text-slate-300">
              <td className="px-4 py-2.5 font-medium text-slate-100">{item.name}</td>
              <td className="px-4 py-2.5 text-xs text-slate-500">{item.sku}</td>
              <td className="px-4 py-2.5 text-slate-400">{item.category || '-'}</td>
              <td className="px-4 py-2.5 text-right">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
                  {item.stock} {item.unit}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function StockAlerts() {
  const [data, setData] = useState({ lowStock: [], outOfStock: [], counts: { low: 0, out: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch('/stock/alerts');
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-amber-300">Low Stock</p>
            <p className="mt-1 text-xl font-bold text-amber-200">{data.counts.low}</p>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-rose-300">Out of Stock</p>
            <p className="mt-1 text-xl font-bold text-rose-200">{data.counts.out}</p>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
            <AlertTriangle size={16} className="text-amber-400" />
            <h3 className="text-sm font-semibold">Low Stock Alerts</h3>
          </div>
          <AlertTable
            items={data.lowStock}
            tone="bg-amber-500/10 text-amber-300"
            emptyText="No products are low on stock"
          />
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
            <XCircle size={16} className="text-rose-400" />
            <h3 className="text-sm font-semibold">Out of Stock Alerts</h3>
          </div>
          <AlertTable
            items={data.outOfStock}
            tone="bg-rose-500/10 text-rose-300"
            emptyText="No products are out of stock"
          />
        </section>
      </div>
    </div>
  );
}
