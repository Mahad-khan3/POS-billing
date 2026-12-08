import StockValuation from '../components/stock/StockValuation.jsx';

export default function StockValuationPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Valuation</h1>
        <p className="mt-1 text-sm text-slate-400">
          Current stock cost, retail value and potential profit
        </p>
      </div>
      <StockValuation />
    </div>
  );
}
