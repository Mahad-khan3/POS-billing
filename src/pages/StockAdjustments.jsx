import { useState } from 'react';
import { ArrowLeftRight, History } from 'lucide-react';
import StockMovement from '../components/stock/StockMovement.jsx';
import StockHistory from '../components/stock/StockHistory.jsx';

const tabs = [
  { id: 'movement', label: 'Record Movement', icon: ArrowLeftRight, Component: StockMovement },
  { id: 'history', label: 'History', icon: History, Component: StockHistory },
];

export default function StockAdjustments() {
  const [tab, setTab] = useState('movement');
  const active = tabs.find((item) => item.id === tab);
  const ActiveComponent = active.Component;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Adjustments</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manually add or remove stock and review the full movement history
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
