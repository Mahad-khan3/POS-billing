import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Search, Store, Users } from 'lucide-react';
import InvoiceModal from '../components/InvoiceModal.jsx';
import { apiFetch } from '../services/api.js';
import { formatDateTime, money } from '../utils/format.js';

export default function Returns() {
  const [view, setView] = useState('customer');
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [invoiceId, setInvoiceId] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [view]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      const endpoint = view === 'customer' ? '/sales/returns' : '/purchases/returns';
      const response = await apiFetch(`${endpoint}?${params.toString()}`);
      setRows(response.data);
      setPagination(response.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [view, page, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);

  const totals = useMemo(
    () => ({
      refunds: rows.reduce((sum, row) => sum + (row.refundAmount || 0), 0),
      quantity: rows.reduce(
        (sum, row) => sum + row.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0
      ),
    }),
    [rows]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Returns</h1>
          <p className="mt-1 text-sm text-slate-400">Customer sales returns and supplier purchase returns</p>
        </div>
        <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-1">
          <button
            onClick={() => setView('customer')}
            className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
              view === 'customer' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Users size={15} /> Customer Returns
          </button>
          <button
            onClick={() => setView('supplier')}
            className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
              view === 'supplier' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Store size={15} /> Supplier Returns
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Returns</p>
          <p className="mt-1 text-xl font-bold">{pagination.total}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Quantity (this page)</p>
          <p className="mt-1 text-xl font-bold">{totals.quantity}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Refunds (this page)</p>
          <p className="mt-1 text-xl font-bold text-amber-300">{money(totals.refunds)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative ml-auto">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Return #, invoice or party..."
            className="rounded-lg border border-slate-700 bg-slate-800 py-2 pl-8 pr-3 text-sm"
          />
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No returns recorded</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Return #</th>
                  <th className="px-3 py-2.5">Invoice</th>
                  <th className="px-3 py-2.5">{view === 'customer' ? 'Customer' : 'Supplier'}</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Refund</th>
                  {view === 'customer' && <th className="px-3 py-2.5">Stock</th>}
                  <th className="px-3 py-2.5">Reason</th>
                  {view === 'customer' && <th className="px-3 py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((record) => (
                  <tr key={record._id}>
                    <td className="px-3 py-2.5 font-medium text-slate-100">{record.returnNumber}</td>
                    <td className="px-3 py-2.5 text-slate-300">{record.invoiceNumber}</td>
                    <td className="px-3 py-2.5 text-slate-300">
                      {view === 'customer' ? record.customerName : record.supplierName}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {formatDateTime(record.returnedAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-400">
                      {record.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-amber-300">
                      {money(record.refundAmount)}
                    </td>
                    {view === 'customer' && (
                      <td className="px-3 py-2.5 text-xs text-slate-400">
                        {record.restock === false ? 'Not restored' : 'Restored'}
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-xs text-slate-500">{record.reason || '-'}</td>
                    {view === 'customer' && (
                      <td className="px-3 py-2.5 text-right">
                        {record.sale && (
                          <button
                            onClick={() => setInvoiceId(record.sale)}
                            title="View sale"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                          >
                            <Eye size={15} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>
          Page {pagination.page} of {pagination.pages} • {pagination.total} returns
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

      {invoiceId && (
        <InvoiceModal
          saleId={invoiceId}
          onClose={() => setInvoiceId(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}

