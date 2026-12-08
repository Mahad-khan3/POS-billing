import { useState } from 'react';
import { Award, Tags } from 'lucide-react';
import CatalogManager from './CatalogManager.jsx';

const tabs = [
  { value: 'categories', label: 'Categories', icon: Tags },
  { value: 'brands', label: 'Brands', icon: Award },
];

export default function Catalog() {
  const [tab, setTab] = useState('categories');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories &amp; Brands</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create and manage product categories and brands in one place
          </p>
        </div>
        <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-1">
          {tabs.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
                tab === value ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      <CatalogManager key={tab} type={tab} embedded />
    </div>
  );
}
