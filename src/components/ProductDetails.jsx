import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { apiFetch } from '../services/api.js';
import Modal from './Modal.jsx';
import { formatDateTime, money, stockState } from '../utils/format.js';

const stockBadge = {
  in: 'bg-[#E7F7EC] text-[#15803D]',
  low: 'bg-[#FEF3E0] text-[#B45309]',
  out: 'bg-[#FDE8E8] text-[#B91C1C]',
};

const typeLabel = {
  opening: 'Opening',
  purchase: 'Purchase',
  sale: 'Sale',
  adjustment: 'Adjustment',
  return: 'Return',
};

export default function ProductDetails({ productId, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch(`/products/${productId}`)
      .then((response) => active && setData(response.data))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [productId]);

  return (
    <Modal title="Product Details" onClose={onClose} wide>
      {error && <p className="text-sm text-rose-300">{error}</p>}
      {!data && !error && (
        <div className="flex items-center justify-center gap-2 py-10 text-slate-400">
          <LoaderCircle size={18} className="animate-spin" />
          Loading...
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
              {data.product.image ? (
                <img src={data.product.image} alt={data.product.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-3xl font-bold text-slate-500">
                  {data.product.name.slice(0, 1)}
                </span>
              )}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold">{data.product.name}</h3>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stockBadge[stockState(data.product)]}`}>
                  {data.product.stock} in stock
                </span>
                {!data.product.isActive && (
                  <span className="rounded-full bg-slate-700 px-2.5 py-0.5 text-xs">Archived</span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500">SKU: {data.product.sku}</p>
              {data.product.description && (
                <p className="mt-2 text-sm text-slate-400">{data.product.description}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ['Category', data.product.category || '-'],
              ['Brand', data.product.brand || '-'],
              ['Unit', data.product.unit || '-'],
              ['Barcode', data.product.barcode || '-'],
              ['Purchase price', money(data.product.costPrice)],
              ['Selling price', money(data.product.price)],
              ['Current stock', data.product.stock],
              ['Minimum stock', data.product.lowStockThreshold],
              ['Status', data.product.isActive ? 'Active' : 'Archived'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-1 text-sm font-medium text-slate-200">{value}</p>
              </div>
            ))}
          </div>

          <div>
            <h4 className="mb-2 text-sm font-semibold">Stock history</h4>
            {data.history.length === 0 ? (
              <p className="rounded-lg border border-slate-800 py-6 text-center text-sm text-slate-500">
                No stock history yet
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Change</th>
                      <th className="px-3 py-2">Before / After</th>
                      <th className="px-3 py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {data.history.map((entry) => (
                      <tr key={entry._id} className="text-slate-300">
                        <td className="px-3 py-2">{typeLabel[entry.type] || entry.type}</td>
                        <td className={`px-3 py-2 font-semibold ${entry.quantityChange >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {entry.quantityChange >= 0 ? '+' : ''}
                          {entry.quantityChange}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-500">
                          {entry.quantityBefore} → {entry.quantityAfter}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-500">
                          {formatDateTime(entry.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
