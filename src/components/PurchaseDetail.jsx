import { useCallback, useEffect, useState } from 'react';
import { CreditCard, PackageCheck, RotateCcw } from 'lucide-react';
import Modal from './Modal.jsx';
import { apiFetch } from '../services/api.js';
import { formatDate, money } from '../utils/format.js';

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online Payment' },
  { value: 'mobile_wallet', label: 'Mobile Wallet' },
  { value: 'credit', label: 'Credit / Due' },
];

export default function PurchaseDetail({ purchaseId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [receiveQty, setReceiveQty] = useState({});
  const [returnQty, setReturnQty] = useState({});
  const [reason, setReason] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(`/purchases/${purchaseId}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [purchaseId]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    await load();
    onChanged?.();
  };

  const purchase = data?.purchase;
  const items = data?.items || [];
  const returns = data?.returns || [];

  const openReceive = () => {
    const map = {};
    for (const item of items) {
      if (item.remainingToReceive > 0) map[String(item.product)] = String(item.remainingToReceive);
    }
    setReceiveQty(map);
    setMode(mode === 'receive' ? null : 'receive');
    setError('');
    setNotice('');
  };

  const openReturn = () => {
    setReturnQty({});
    setReason('');
    setMode(mode === 'return' ? null : 'return');
    setError('');
    setNotice('');
  };

  const openPayment = () => {
    setPayAmount(String(purchase?.dueAmount || ''));
    setMode(mode === 'payment' ? null : 'payment');
    setError('');
    setNotice('');
  };

  const submitReceive = async (event) => {
    event.preventDefault();
    const payload = Object.entries(receiveQty)
      .map(([productId, quantity]) => ({ productId, quantity: Number(quantity) || 0 }))
      .filter((item) => item.quantity > 0);
    if (payload.length === 0) {
      setError('Enter at least one quantity to receive');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/purchases/${purchaseId}/receive`, {
        method: 'POST',
        body: JSON.stringify({ items: payload }),
      });
      setNotice('Goods received and stock updated');
      setMode(null);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/purchases/${purchaseId}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ amount: Number(payAmount) || 0, method: payMethod }),
      });
      setNotice('Supplier payment recorded');
      setMode(null);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitReturn = async (event) => {
    event.preventDefault();
    const payload = Object.entries(returnQty)
      .map(([productId, quantity]) => ({ productId, quantity: Number(quantity) || 0 }))
      .filter((item) => item.quantity > 0);
    if (payload.length === 0) {
      setError('Enter at least one return quantity');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/purchases/${purchaseId}/returns`, {
        method: 'POST',
        body: JSON.stringify({ items: payload, reason }),
      });
      setNotice('Purchase return recorded and stock reduced');
      setMode(null);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Purchase Details"
      subtitle={purchase ? `${purchase.invoiceNumber} • ${purchase.supplierName}` : 'Loading...'}
      onClose={onClose}
      wide
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-slate-400">Loading purchase...</p>
      ) : error && !purchase ? (
        <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
      ) : purchase ? (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-4">
            {[
              ['Total', money(purchase.total)],
              ['Paid', money(purchase.paidAmount)],
              ['Due', money(purchase.dueAmount)],
              ['Status', purchase.status],
            ].map(([label, value], index) => (
              <div key={label} className="rounded-lg bg-slate-800/50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    index === 2 && purchase.dueAmount > 0 ? 'text-amber-300' : ''
                  }`}
                >
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-2 rounded-lg bg-slate-800/30 px-3 py-2 text-xs text-slate-400 sm:grid-cols-3">
            <p>Supplier: {purchase.supplier?.name || purchase.supplierName}</p>
            <p>Date: {formatDate(purchase.purchasedAt)}</p>
            <p>Payment: {purchase.paymentStatus}</p>
          </div>

          {notice && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{notice}</p>
          )}
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2 text-right">Ordered</th>
                  <th className="px-3 py-2 text-right">Received</th>
                  <th className="px-3 py-2 text-right">Returnable</th>
                  <th className="px-3 py-2 text-right">Unit Cost</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {items.map((item) => (
                  <tr key={String(item.product)}>
                    <td className="px-3 py-2">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.sku || '-'}</p>
                    </td>
                    <td className="px-3 py-2 text-right text-slate-400">{item.quantity}</td>
                    <td className="px-3 py-2 text-right text-slate-400">{item.receivedQuantity}</td>
                    <td className="px-3 py-2 text-right text-slate-400">{item.returnable}</td>
                    <td className="px-3 py-2 text-right">{money(item.unitCost)}</td>
                    <td className="px-3 py-2 text-right font-semibold">{money(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
            {purchase.status !== 'received' && items.some((item) => item.remainingToReceive > 0) && (
              <button
                onClick={openReceive}
                className="flex items-center gap-2 rounded-lg border border-[#800020]/30 px-3 py-2 text-sm text-[#800020] hover:bg-[#800020]/5"
              >
                <PackageCheck size={15} /> Receive Stock
              </button>
            )}
            {purchase.dueAmount > 0 && (
              <button
                onClick={openPayment}
                className="flex items-center gap-2 rounded-lg border border-emerald-500/40 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-500/10"
              >
                <CreditCard size={15} /> Record Payment
              </button>
            )}
            {items.some((item) => item.returnable > 0) && (
              <button
                onClick={openReturn}
                className="flex items-center gap-2 rounded-lg border border-amber-500/40 px-3 py-2 text-sm text-amber-300 hover:bg-amber-500/10"
              >
                <RotateCcw size={15} /> Return Items
              </button>
            )}
          </div>

          {mode === 'receive' && (
            <form onSubmit={submitReceive} className="space-y-2 rounded-xl border border-slate-800 p-3">
              <p className="text-sm font-semibold">Receive goods</p>
              {items
                .filter((item) => item.remainingToReceive > 0)
                .map((item) => (
                  <div
                    key={String(item.product)}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-800/40 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-slate-500">Remaining {item.remainingToReceive}</p>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={item.remainingToReceive}
                      value={receiveQty[String(item.product)] ?? ''}
                      onChange={(event) =>
                        setReceiveQty((prev) => ({ ...prev, [String(item.product)]: event.target.value }))
                      }
                      className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-right text-sm"
                    />
                  </div>
                ))}
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#800020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6a001a] disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Confirm Receiving'}
              </button>
            </form>
          )}

          {mode === 'payment' && (
            <form onSubmit={submitPayment} className="space-y-2 rounded-xl border border-slate-800 p-3">
              <p className="text-sm font-semibold">
                Record payment <span className="text-slate-500">(Due {money(purchase.dueAmount)})</span>
              </p>
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={payAmount}
                  onChange={(event) => setPayAmount(event.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
                />
                <select
                  value={payMethod}
                  onChange={(event) => setPayMethod(event.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
                >
                  {PAYMENT_METHODS.filter((method) => method.value !== 'credit').map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          )}

          {mode === 'return' && (
            <form onSubmit={submitReturn} className="space-y-2 rounded-xl border border-slate-800 p-3">
              <p className="text-sm font-semibold">Return items to supplier</p>
              {items
                .filter((item) => item.returnable > 0)
                .map((item) => (
                  <div
                    key={String(item.product)}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-800/40 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-slate-500">Max {item.returnable}</p>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={item.returnable}
                      value={returnQty[String(item.product)] ?? ''}
                      onChange={(event) =>
                        setReturnQty((prev) => ({ ...prev, [String(item.product)]: event.target.value }))
                      }
                      className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-right text-sm"
                    />
                  </div>
                ))}
              <input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Reason (optional)"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Confirm Return'}
              </button>
            </form>
          )}

          {returns.length > 0 && (
            <div className="rounded-lg border border-slate-800">
              <p className="border-b border-slate-800 px-3 py-2 text-sm font-semibold">Returns</p>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Return #</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Refund</th>
                    <th className="px-3 py-2">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {returns.map((record) => (
                    <tr key={record._id}>
                      <td className="px-3 py-2 font-medium">{record.returnNumber}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{formatDate(record.returnedAt)}</td>
                      <td className="px-3 py-2 text-right text-slate-400">
                        {record.items.reduce((sum, item) => sum + item.quantity, 0)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-amber-300">
                        {money(record.refundAmount)}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">{record.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
