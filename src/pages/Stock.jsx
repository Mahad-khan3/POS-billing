import { useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Calculator, History } from 'lucide-react';
import StockMovement from '../components/stock/StockMovement.jsx';
import StockHistory from '../components/stock/StockHistory.jsx';
import StockValuation from '../components/stock/StockValuation.jsx';
import StockAlerts from '../components/stock/StockAlerts.jsx';

const tabs = [
  { id: 'movement', label: 'Stock Movement', icon: ArrowLeftRight, Component: StockMovement },
  { id: 'history', label: 'History', icon: History, Component: StockHistory },
  { id: 'valuation', label: 'Valuation', icon: Calculator, Component: StockValuation },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, Component: StockAlerts },
];

export default function Stock() {
  const [tab, setTab] = useState('movement');
  const active = tabs.find((item) => item.id === tab);
  const ActiveComponent = active.Component;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Management</h1>
        <p className="mt-1 text-sm text-slate-400">
          Track stock in, stock out, adjustments, valuation and alerts
        </p>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === id ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      <ActiveComponent />
    </div>
  );
}
