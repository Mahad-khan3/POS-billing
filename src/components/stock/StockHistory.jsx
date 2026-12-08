import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { apiFetch } from '../../services/api.js';
import { formatDateTime } from '../../utils/format.js';
import { LEDGER_TYPES, typeLabel, typeStyle } from '../../utils/stock.js';

export default function StockHistory() {
  const [history, setHistory] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [type, setType] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '15');
    if (type) params.set('type', type);
    if (productFilter) params.set('product', productFilter);
    if (debouncedSearch) params.set('search', debouncedSearch);

    try {
      const response = await apiFetch(`/stock/history?${params.toString()}`);
      setHistory(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, productFilter, debouncedSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    apiFetch('/products?isActive=true&limit=100')
      .then((response) => setProducts(response.data))
      .catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product name"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={productFilter}
          onChange={(event) => {
            setProductFilter(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">All products</option>
          {products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">All movements</option>
          {LEDGER_TYPES.map((value) => (
            <option key={value} value={value}>
              {typeLabel(value)}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Before / After</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No stock movements yet
                  </td>
                </tr>
              ) : (
                history.map((entry) => (
                  <tr key={entry._id} className="text-slate-300">
                    <td className="px-4 py-3 font-medium text-slate-100">{entry.productName}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${typeStyle(entry.type)}`}>
                        {typeLabel(entry.type)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          entry.quantityChange >= 0 ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {entry.quantityChange >= 0 ? (
                          <ArrowUpCircle size={14} />
                        ) : (
                          <ArrowDownCircle size={14} />
                        )}
                        {entry.quantityChange >= 0 ? '+' : ''}
                        {entry.quantityChange}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {entry.quantityBefore} → {entry.quantityAfter}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{entry.reference || '-'}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-xs text-slate-500">
                      {entry.note || '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(entry.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-sm text-slate-400">
          <span>
            Page {pagination.page} of {pagination.pages} &middot; {pagination.total} movements
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
            >
              <ChevronLeft size={15} /> Prev
            </button>
            <button
              disabled={page >= pagination.pages}
              onClick={() => setPage((prev) => prev + 1)}
              className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
