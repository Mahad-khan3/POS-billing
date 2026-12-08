import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '../../services/api.js';
import { count, money } from '../../utils/format.js';

export default function StockValuation() {
  const [data, setData] = useState({ summary: null, items: [] });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);

    try {
      const response = await apiFetch(`/stock/valuation?${params.toString()}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const summary = data.summary || {
    products: 0,
    units: 0,
    costValue: 0,
    retailValue: 0,
    potentialProfit: 0,
  };

  const cards = [
    { label: 'Stocked Products', value: count(summary.products) },
    { label: 'Total Units', value: count(summary.units) },
    { label: 'Stock Cost Value', value: money(summary.costValue) },
    { label: 'Stock Retail Value', value: money(summary.retailValue) },
    { label: 'Potential Profit', value: money(summary.potentialProfit) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product or SKU"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className="mt-1.5 text-lg font-bold text-slate-100">{card.value}</p>
          </div>
        ))}
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Cost Price</th>
                <th className="px-4 py-3">Selling Price</th>
                <th className="px-4 py-3 text-right">Stock Cost Value</th>
                <th className="px-4 py-3 text-right">Stock Retail Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    <LoaderCircle size={18} className="mx-auto animate-spin" />
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No products to value
                  </td>
                </tr>
              ) : (
                data.items.map((item) => (
                  <tr key={item.id} className="text-slate-300">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-100">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.sku}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{item.category || '-'}</td>
                    <td className="px-4 py-3">
                      {item.stock} <span className="text-xs text-slate-500">{item.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{money(item.costPrice)}</td>
                    <td className="px-4 py-3 text-slate-400">{money(item.price)}</td>
                    <td className="px-4 py-3 text-right font-medium">{money(item.costValue)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-300">
                      {money(item.retailValue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
