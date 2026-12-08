import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, LoaderCircle } from 'lucide-react';
import { apiFetch } from '../../services/api.js';
import { MOVEMENT_TYPES, movementSign } from '../../utils/stock.js';

const emptyForm = {
  productId: '',
  movement: 'in',
  direction: 'increase',
  quantity: '',
  reason: '',
  reference: '',
};

export default function StockMovement() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ kind: '', text: '' });

  const loadProducts = useCallback(async () => {
    try {
      const response = await apiFetch('/products?isActive=true&limit=100');
      setProducts(response.data);
    } catch {
      setProducts([]);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const selectedProduct = products.find((item) => item._id === form.productId);
  const sign = movementSign(form.movement, form.direction);
  const quantity = Number(form.quantity) || 0;
  const projected = selectedProduct ? selectedProduct.stock + sign * quantity : null;

  const setField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage({ kind: '', text: '' });

    try {
      await apiFetch('/stock/adjust', {
        method: 'POST',
        body: JSON.stringify({
          productId: form.productId,
          type: form.movement,
          direction: form.direction,
          quantity,
          reason: form.reason,
          reference: form.reference,
        }),
      });
      setMessage({ kind: 'success', text: 'Stock movement recorded successfully' });
      setForm((prev) => ({ ...prev, quantity: '', reason: '', reference: '' }));
      await loadProducts();
    } catch (err) {
      setMessage({ kind: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-indigo-500';

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <label className="block text-sm">
          <span className="text-slate-400">Product *</span>
          <select required value={form.productId} onChange={setField('productId')} className={inputClass}>
            <option value="">Select a product</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name} ({product.sku}) - {product.stock} in stock
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-slate-400">Movement type</span>
            <select value={form.movement} onChange={setField('movement')} className={inputClass}>
              {MOVEMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          {form.movement === 'adjustment' ? (
            <label className="block text-sm">
              <span className="text-slate-400">Direction</span>
              <select value={form.direction} onChange={setField('direction')} className={inputClass}>
                <option value="increase">Increase</option>
                <option value="decrease">Decrease</option>
              </select>
            </label>
          ) : (
            <label className="block text-sm">
              <span className="text-slate-400">Quantity *</span>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={form.quantity}
                onChange={setField('quantity')}
                className={inputClass}
              />
            </label>
          )}
        </div>

        {form.movement === 'adjustment' && (
          <label className="block text-sm">
            <span className="text-slate-400">Quantity *</span>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={form.quantity}
              onChange={setField('quantity')}
              className={inputClass}
            />
          </label>
        )}

        <label className="block text-sm">
          <span className="text-slate-400">Reason / note</span>
          <input
            value={form.reason}
            onChange={setField('reason')}
            placeholder="e.g. new purchase, damaged in transit, stock count correction"
            className={inputClass}
          />
        </label>

        <label className="block text-sm">
          <span className="text-slate-400">Transaction reference (optional)</span>
          <input
            value={form.reference}
            onChange={setField('reference')}
            placeholder="e.g. PO-1024, INV-55 (auto-generated if empty)"
            className={inputClass}
          />
        </label>

        {message.text && (
          <p
            className={`rounded-lg px-3 py-2 text-sm ${
              message.kind === 'success'
                ? 'bg-emerald-500/10 text-emerald-300'
                : 'bg-rose-500/10 text-rose-300'
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !form.productId}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
        >
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowLeftRight size={16} />}
          Record movement
        </button>
      </form>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <p className="text-xs uppercase tracking-wide text-slate-500">Movement preview</p>
        {selectedProduct ? (
          <div className="mt-3 space-y-2 text-sm">
            <p className="text-base font-semibold text-slate-100">{selectedProduct.name}</p>
            <p className="text-slate-400">SKU: {selectedProduct.sku}</p>
            <p className="text-slate-400">Unit: {selectedProduct.unit || 'Pieces'}</p>
            <p className="text-slate-400">Current stock: {selectedProduct.stock}</p>
            {quantity > 0 && (
              <div className="mt-3 rounded-lg bg-slate-950 p-3">
                <p className="text-slate-400">
                  New stock:{' '}
                  <span
                    className={`font-bold ${projected < 0 ? 'text-rose-300' : 'text-indigo-300'}`}
                  >
                    {projected}
                  </span>
                </p>
                <p className={`mt-1 text-xs ${sign >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {sign >= 0 ? '+' : '-'}
                  {quantity} {selectedProduct.unit || 'units'}
                </p>
                {projected < 0 && (
                  <p className="mt-1 text-xs text-rose-300">Not enough stock for this movement.</p>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">Select a product to preview the new stock.</p>
        )}
      </div>
    </div>
  );
}
