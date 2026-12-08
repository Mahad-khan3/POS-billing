import { useCallback, useEffect, useState } from 'react';
import { Ban, CreditCard, Download, Printer, RotateCcw } from 'lucide-react';
import Modal from './Modal.jsx';
import InvoiceView from './InvoiceView.jsx';
import { apiFetch } from '../services/api.js';
import { INVOICE_SIZES, downloadInvoicePdf, printInvoice } from '../utils/invoice.js';
import { money } from '../utils/format.js';

export default function InvoiceModal({ saleId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [size, setSize] = useState('a4');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(null);
  const [returnQty, setReturnQty] = useState({});
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);
  const [payAmount, setPayAmount] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(`/sales/${saleId}`);
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [saleId]);

  useEffect(() => {
    load();
  }, [load]);

  const sale = data?.sale;
  const returns = data?.returns || [];
  const returnable = data?.returnable || [];

  const refresh = async () => {
    await load();
    onChanged?.();
  };

  const handleCancelSale = async () => {
    if (!window.confirm('Cancel this sale and restore the stock?')) return;
    setBusy(true);
    setNotice('');
    try {
      await apiFetch(`/sales/${saleId}/cancel`, { method: 'POST' });
      setNotice('Sale cancelled and stock restored');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitReturn = async (event) => {
    event.preventDefault();
    const items = Object.entries(returnQty)
      .map(([productId, quantity]) => ({ productId, quantity: Number(quantity) || 0 }))
      .filter((item) => item.quantity > 0);
    if (items.length === 0) {
      setError('Enter at least one return quantity');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/sales/${saleId}/returns`, {
        method: 'POST',
        body: JSON.stringify({ items, reason, restock }),
      });
      setNotice(
        restock
          ? 'Return recorded, refund calculated and stock restored'
          : 'Return recorded and refund calculated (stock not restored)'
      );
      setMode(null);
      setReturnQty({});
      setReason('');
      setRestock(true);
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
      await apiFetch(`/sales/${saleId}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ amount: Number(payAmount) || 0 }),
      });
      setNotice('Payment recorded');
      setMode(null);
      setPayAmount('');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Invoice Details"
      subtitle={sale ? `${sale.invoiceNumber} • ${sale.customerName}` : 'Loading...'}
      onClose={onClose}
      wide
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-slate-400">Loading invoice...</p>
      ) : error && !sale ? (
        <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
      ) : sale ? (
        <div className="space-y-4">
          <InvoiceView sale={sale} returns={returns} />

          {notice && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">{notice}</p>
          )}
          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
            <select
              value={size}
              onChange={(event) => setSize(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            >
              {INVOICE_SIZES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => printInvoice(sale, size)}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800"
            >
              <Printer size={16} /> Print
            </button>
            <button
              onClick={() => downloadInvoicePdf(sale, size)}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800"
            >
              <Download size={16} /> Download PDF
            </button>

            {sale.status === 'completed' && sale.dueAmount > 0 && (
              <button
                onClick={() => {
                  setMode(mode === 'payment' ? null : 'payment');
                  setPayAmount(String(sale.dueAmount));
                  setError('');
                  setNotice('');
                }}
                className="flex items-center gap-2 rounded-lg border border-emerald-500/40 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-500/10"
              >
                <CreditCard size={16} /> Record Payment
              </button>
            )}

            {sale.status === 'completed' && returnable.length > 0 && (
              <button
                onClick={() => {
                  setMode(mode === 'return' ? null : 'return');
                  setReturnQty({});
                  setReason('');
                  setRestock(true);
                  setError('');
                  setNotice('');
                }}
                className="flex items-center gap-2 rounded-lg border border-[#800020]/30 px-3 py-2 text-sm text-[#800020] hover:bg-[#800020]/5"
              >
                <RotateCcw size={16} /> Return Items
              </button>
            )}

            {sale.status === 'completed' && (
              <button
                onClick={handleCancelSale}
                disabled={busy}
                className="ml-auto flex items-center gap-2 rounded-lg border border-rose-500/40 px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
              >
                <Ban size={16} /> Cancel Sale
              </button>
            )}
          </div>

          {mode === 'payment' && (
            <form onSubmit={submitPayment} className="space-y-3 rounded-xl border border-slate-800 p-4">
              <p className="text-sm font-semibold">
                Record payment <span className="text-slate-500">(Due {money(sale.dueAmount)})</span>
              </p>
              <input
                type="number"
                min="0"
                step="0.01"
                value={payAmount}
                onChange={(event) => setPayAmount(event.target.value)}
                placeholder="Amount received"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save Payment'}
              </button>
            </form>
          )}

          {mode === 'return' && (
            <form onSubmit={submitReturn} className="space-y-3 rounded-xl border border-slate-800 p-4">
              <p className="text-sm font-semibold">Return items</p>
              <div className="space-y-2">
                {returnable.map((item) => (
                  <div
                    key={String(item.product)}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-800/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        Sold {item.quantity} • Returned {item.returned} • Max {item.remaining}
                      </p>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={item.remaining}
                      value={returnQty[String(item.product)] ?? ''}
                      onChange={(event) =>
                        setReturnQty((prev) => ({ ...prev, [String(item.product)]: event.target.value }))
                      }
                      placeholder="0"
                      className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-right text-sm"
                    />
                  </div>
                ))}
              </div>
              <input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Reason (optional)"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={restock}
                  onChange={(event) => setRestock(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-800"
                />
                Restore stock for returned items
              </label>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#800020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6a001a] disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Confirm Return'}
              </button>
            </form>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
