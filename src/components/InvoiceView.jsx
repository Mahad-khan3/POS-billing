import { paymentLabel } from '../utils/invoice.js';
import { formatDateTime, money } from '../utils/format.js';

const statusStyles = {
  paid: 'bg-emerald-500/15 text-emerald-300',
  partial: 'bg-amber-500/15 text-amber-300',
  unpaid: 'bg-rose-500/15 text-rose-300',
};

const statusLabels = { paid: 'Paid', partial: 'Partially Paid', unpaid: 'Unpaid' };

export default function InvoiceView({ sale, returns = [] }) {
  if (!sale) return null;

  const totalCost = (sale.items || []).reduce(
    (sum, item) => sum + (Number(item.unitCost) || 0) * (Number(item.quantity) || 0),
    0
  );
  const profit = (Number(sale.total) || 0) - totalCost;
  const salesmanName = sale.worker?.name || sale.workerName || '';

  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-500">Invoice</p>
          <p className="text-lg font-bold">{sale.invoiceNumber}</p>
          <p className="text-xs text-slate-500">{formatDateTime(sale.soldAt || sale.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              statusStyles[sale.paymentStatus] || 'bg-slate-700 text-slate-300'
            }`}
          >
            {statusLabels[sale.paymentStatus] || sale.paymentStatus}
          </span>
          {sale.status === 'cancelled' && (
            <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
              Cancelled
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-slate-500">Customer</p>
          <p className="font-medium">{sale.customerName || 'Walk-in Customer'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Cashier</p>
          <p className="font-medium">{sale.createdBy?.name || 'Admin'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Salesman</p>
          <p className="font-medium">{salesmanName || 'Not assigned'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Payment Method</p>
          <p className="font-medium">{paymentLabel(sale.paymentMethod)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Payment Status</p>
          <p className="font-medium">{statusLabels[sale.paymentStatus] || sale.paymentStatus}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-2">Item</th>
              <th className="px-4 py-2 text-right">Qty</th>
              <th className="px-4 py-2 text-right">Price</th>
              <th className="px-4 py-2 text-right">Cost</th>
              <th className="px-4 py-2 text-right">Subtotal</th>
              <th className="px-4 py-2 text-right">Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {sale.items.map((item) => (
              <tr key={`${item.product}-${item.name}`} className="text-slate-300">
                <td className="px-4 py-2.5">
                  <span className="font-medium text-slate-100">{item.name}</span>
                  {item.sku && <span className="ml-2 text-xs text-slate-500">{item.sku}</span>}
                </td>
                <td className="px-4 py-2.5 text-right">{item.quantity}</td>
                <td className="px-4 py-2.5 text-right">{money(item.unitPrice)}</td>
                <td className="px-4 py-2.5 text-right text-slate-400">{money(item.unitCost)}</td>
                <td className="px-4 py-2.5 text-right">{money(item.subtotal)}</td>
                <td className="px-4 py-2.5 text-right text-emerald-300">
                  {money((item.unitPrice - (item.unitCost || 0)) * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ml-auto max-w-xs space-y-1.5">
        <div className="flex justify-between text-slate-400">
          <span>Subtotal</span>
          <span>{money(sale.subtotal)}</span>
        </div>
        {sale.discount > 0 && (
          <div className="flex justify-between text-slate-400">
            <span>Discount</span>
            <span>- {money(sale.discount)}</span>
          </div>
        )}
        {sale.tax > 0 && (
          <div className="flex justify-between text-slate-400">
            <span>Tax{sale.taxRate ? ` (${sale.taxRate}%)` : ''}</span>
            <span>{money(sale.tax)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-800 pt-1.5 text-base font-bold">
          <span>Total</span>
          <span>{money(sale.total)}</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Paid</span>
          <span>{money(sale.paidAmount)}</span>
        </div>
        {sale.dueAmount > 0 && (
          <div className="flex justify-between font-semibold text-rose-300">
            <span>Due</span>
            <span>{money(sale.dueAmount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-800 pt-1.5 font-semibold text-emerald-300">
          <span>Profit {salesmanName ? `(${salesmanName})` : ''}</span>
          <span>{money(profit)}</span>
        </div>
      </div>

      {sale.note && (
        <p className="rounded-lg bg-slate-800/50 px-3 py-2 text-xs text-slate-400">Note: {sale.note}</p>
      )}

      {returns.length > 0 && (
        <div className="rounded-xl border border-slate-800">
          <p className="border-b border-slate-800 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Returns
          </p>
          <div className="divide-y divide-slate-800">
            {returns.map((record) => (
              <div key={record._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div>
                  <p className="text-sm font-medium">{record.returnNumber}</p>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(record.returnedAt)}
                    {record.reason ? ` • ${record.reason}` : ''}
                  </p>
                </div>
                <p className="text-sm font-semibold text-emerald-300">{money(record.refundAmount)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
