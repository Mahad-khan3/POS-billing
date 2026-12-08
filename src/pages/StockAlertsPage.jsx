import StockAlerts from '../components/stock/StockAlerts.jsx';

export default function StockAlertsPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Alerts</h1>
        <p className="mt-1 text-sm text-slate-400">
          Products that are low on stock or completely out of stock
        </p>
      </div>
      <StockAlerts />
    </div>
  );
}
