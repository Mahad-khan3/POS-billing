import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Boxes,
  CalendarDays,
  Package,
  Receipt,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../services/api.js';
import StatCard from '../components/StatCard.jsx';
import PanelCard from '../components/PanelCard.jsx';

const moneyFormatter = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 0,
});

const money = (n) => moneyFormatter.format(Number(n) || 0);
const count = (n) => new Intl.NumberFormat('en-US').format(Number(n) || 0);
const shortDate = (d) =>
  new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
const fullDate = (d) =>
  new Date(d).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

const axisTick = (value) => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 1000) {
    const k = n / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(n);
};

const palette = {
  burgundyDark: '#5E0B1F',
  burgundy: '#7F1230',
  burgundyLight: '#A31D3C',
  green: '#16A34A',
  orange: '#F59E0B',
  red: '#DC2626',
};

const tooltipStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #E7B9C4',
  borderRadius: 10,
  color: '#1A1A1A',
  boxShadow: '0 8px 20px rgba(94,11,31,0.15)',
  padding: '8px 12px',
  fontSize: 12,
};
const tooltipLabel = { color: '#6B6B6B', fontSize: 12, marginBottom: 2 };
const tooltipItem = { color: palette.burgundy, fontWeight: 700, fontSize: 14 };

const statCards = [
  { key: 'totalSales', label: 'Total Sales', icon: ShoppingCart, format: money },
  { key: 'todaySales', label: "Today's Sales", icon: CalendarDays, format: money },
  { key: 'monthlySales', label: 'Monthly Sales', icon: TrendingUp, format: money },
  { key: 'totalProducts', label: 'Total Products', icon: Package, format: count },
  { key: 'availableStock', label: 'Available Stock', icon: Boxes, format: count },
  { key: 'lowStock', label: 'Low Stock', icon: AlertTriangle, variant: 'warning', format: count },
  { key: 'outOfStock', label: 'Out of Stock', icon: XCircle, variant: 'danger', format: count },
  { key: 'totalCustomers', label: 'Total Customers', icon: Users, format: count },
  { key: 'totalPurchases', label: 'Total Purchases', icon: ShoppingBag, format: money },
  { key: 'totalExpenses', label: 'Total Expenses', icon: Receipt, format: money },
  { key: 'grossProfit', label: 'Gross Profit', icon: BarChart3, format: money },
  { key: 'netProfit', label: 'Net Profit', icon: Wallet, format: money },
];

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
      <BarChart3 size={32} strokeWidth={1.5} className="text-burgundy/40" />
      <p className="text-sm text-[#777777]">No records yet</p>
    </div>
  );
}

function ChartEmpty() {
  return (
    <div className="flex h-[220px] flex-col items-center justify-center gap-3 sm:h-[280px]">
      <BarChart3 size={48} strokeWidth={1.5} className="text-burgundy/50" />
      <p className="text-sm text-[#777777]">No data for this period</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="dash-skeleton h-14 w-14 rounded-2xl" />
          <div className="space-y-2">
            <div className="dash-skeleton h-6 w-40" />
            <div className="dash-skeleton h-3.5 w-56" />
          </div>
        </div>
        <div className="dash-skeleton h-[42px] w-28 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 12 }).map((_, index) => (
          <div key={index} className="dash-card flex min-h-[84px] items-center gap-3.5 px-[18px] py-3.5">
            <div className="dash-skeleton h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="dash-skeleton h-3 w-2/3" />
              <div className="dash-skeleton h-5 w-1/2" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="dash-panel">
            <div className="dash-panel-header flex items-center gap-2.5 px-5 py-4">
              <div className="dash-skeleton h-8 w-8 rounded-[10px]" />
              <div className="space-y-1.5">
                <div className="dash-skeleton h-4 w-32" />
                <div className="dash-skeleton h-3 w-20" />
              </div>
            </div>
            <div className="p-5">
              <div className="dash-skeleton h-[220px] w-full rounded-xl sm:h-[280px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    apiFetch('/dashboard')
      .then((response) => active && setData(response.data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <div className="dash-card mx-auto max-w-md p-6 text-center">
        <p className="text-sm text-[#B91C1C]">{error}</p>
        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="mt-3 rounded-xl bg-gradient-to-r from-burgundy-dark to-burgundy-light px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(94,11,31,0.6)] transition hover:brightness-110"
        >
          Retry
        </button>
      </div>
    );
  }

  const {
    stats,
    charts,
    recentSales,
    recentPurchases,
    topProducts,
    lowStockProducts,
    recentActivities,
    salesmen = [],
  } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-burgundy to-burgundy-light text-white shadow-[0_6px_14px_rgba(94,11,31,0.30)]">
            <BarChart3 size={28} strokeWidth={2.2} />
          </span>
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#1A1A1A]">Dashboard</h1>
            <p className="mt-0.5 text-sm text-[#555]">Live business overview from your database</p>
          </div>
        </div>
        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={loading}
          className="flex h-[42px] items-center gap-2 rounded-xl border border-[#E5E1E3] bg-white px-[18px] text-[15px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition-colors duration-150 hover:border-burgundy-light hover:bg-[#FBF3F5] disabled:opacity-60"
        >
          <RefreshCw size={18} className={`text-burgundy ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <StatCard
            key={card.key}
            label={card.label}
            value={card.format(stats[card.key])}
            icon={card.icon}
            variant={card.variant}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="Daily Sales" subtitle="Last 14 days" icon={BarChart3}>
          <div className="px-5 pb-5 pt-3">
            {charts.dailySales.length === 0 ? (
              <ChartEmpty />
            ) : (
              <div className="h-[220px] w-full sm:h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.dailySales} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashBarGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={palette.burgundyLight} />
                        <stop offset="100%" stopColor={palette.burgundyDark} />
                      </linearGradient>
                      <linearGradient id="dashBarGradientHover" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C23A5E" />
                        <stop offset="100%" stopColor={palette.burgundy} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#EEE9EB" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value) => value.slice(5)}
                      tick={{ fill: '#6B6B6B', fontSize: 12 }}
                      tickMargin={8}
                      minTickGap={12}
                      interval="preserveStartEnd"
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={axisTick}
                      tick={{ fill: '#6B6B6B', fontSize: 12 }}
                      width={44}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(163,29,60,0.08)' }}
                      contentStyle={tooltipStyle}
                      labelStyle={tooltipLabel}
                      itemStyle={tooltipItem}
                      formatter={(value) => [money(value), 'Sales']}
                    />
                    <Bar
                      dataKey="sales"
                      fill="url(#dashBarGradient)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                      activeBar={{ fill: 'url(#dashBarGradientHover)' }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </PanelCard>

        <PanelCard title="Monthly Revenue" subtitle="Last 6 months" icon={TrendingUp}>
          <div className="px-5 pb-5 pt-3">
            {charts.monthlyRevenue.length === 0 ? (
              <ChartEmpty />
            ) : (
              <div className="h-[220px] w-full sm:h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlyRevenue} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashRevenueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={palette.burgundyLight} stopOpacity={0.30} />
                        <stop offset="100%" stopColor={palette.burgundyLight} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#EEE9EB" />
                    <XAxis
                      dataKey="month"
                      tickFormatter={(value) => value.slice(2)}
                      tick={{ fill: '#6B6B6B', fontSize: 12 }}
                      tickMargin={8}
                      minTickGap={12}
                      interval="preserveStartEnd"
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={axisTick}
                      tick={{ fill: '#6B6B6B', fontSize: 12 }}
                      width={44}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ stroke: 'rgba(163,29,60,0.25)', strokeWidth: 1 }}
                      contentStyle={tooltipStyle}
                      labelStyle={tooltipLabel}
                      itemStyle={tooltipItem}
                      formatter={(value) => [money(value), 'Revenue']}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke={palette.burgundy}
                      strokeWidth={2.5}
                      fill="url(#dashRevenueFill)"
                      dot={{ r: 4, fill: '#ffffff', stroke: palette.burgundy, strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: '#ffffff', stroke: palette.burgundy, strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </PanelCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="Recent Sales" subtitle="Latest 5 transactions" icon={Receipt}>
          {recentSales.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="px-5 py-3">Invoice</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDEF]">
                  {recentSales.map((sale) => (
                    <tr key={sale.id} className="dash-row-hover">
                      <td className="px-5 py-4 font-medium text-[#1A1A1A]">{sale.invoiceNumber}</td>
                      <td className="px-5 py-4 text-[#555]">{sale.customerName}</td>
                      <td className="px-5 py-4 text-xs text-[#777777]">{shortDate(sale.soldAt)}</td>
                      <td className="px-5 py-4 text-right font-semibold text-emerald-600">
                        {money(sale.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelCard>

        <PanelCard title="Recent Purchases" subtitle="Latest 5 purchases" icon={ShoppingBag}>
          {recentPurchases.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Supplier</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDEF]">
                  {recentPurchases.map((purchase) => (
                    <tr key={purchase.id} className="dash-row-hover">
                      <td className="px-5 py-4 font-medium text-[#1A1A1A]">{purchase.referenceNumber}</td>
                      <td className="px-5 py-4 text-[#555]">{purchase.supplier || '-'}</td>
                      <td className="px-5 py-4 text-xs text-[#777777]">{shortDate(purchase.purchasedAt)}</td>
                      <td className="px-5 py-4 text-right font-semibold text-burgundy">
                        {money(purchase.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <PanelCard title="Top Selling Products" subtitle="By quantity sold" icon={Package}>
          {topProducts.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="divide-y divide-[#F3EDEF]">
              {topProducts.map((product, index) => (
                <li key={product.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-burgundy-soft text-xs font-bold text-burgundy">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1A1A1A]">{product.name}</p>
                    <p className="text-xs text-[#777777]">{count(product.quantity)} sold</p>
                  </div>
                  <span className="text-sm font-semibold text-burgundy">{money(product.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>

        <PanelCard title="Low Stock Alerts" subtitle="Needs restocking" icon={AlertTriangle}>
          {lowStockProducts.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="divide-y divide-[#F3EDEF]">
              {lowStockProducts.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#1A1A1A]">{product.name}</p>
                    <p className="text-xs text-[#777777]">{product.sku}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">
                    {product.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>

        <PanelCard title="Inventory Activity" subtitle="Latest stock movements" icon={Activity}>
          {recentActivities.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="divide-y divide-[#F3EDEF]">
              {recentActivities.map((activity) => (
                <li key={activity.id} className="flex items-start gap-3 px-5 py-3.5">
                  <div className="mt-0.5 rounded-lg bg-burgundy-soft p-1.5 text-burgundy">
                    <Activity size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1A1A1A]">{activity.productName}</p>
                    <p className="text-xs capitalize text-[#777777]">
                      {String(activity.type).replace('_', ' ')} &middot; {fullDate(activity.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      activity.quantityChange >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {activity.quantityChange >= 0 ? '+' : ''}
                    {activity.quantityChange}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PanelCard>
      </div>

      <PanelCard title="Salesmen Performance" subtitle="Sales and profit (margin) by staff" icon={Users}>
        {salesmen.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-5 py-3">Salesman</th>
                  <th className="px-5 py-3 text-right">Invoices</th>
                  <th className="px-5 py-3 text-right">Sales</th>
                  <th className="px-5 py-3 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EDEF]">
                {salesmen.map((salesman) => (
                  <tr key={salesman.id} className="dash-row-hover">
                    <td className="px-5 py-4 font-medium text-[#1A1A1A]">{salesman.name}</td>
                    <td className="px-5 py-4 text-right text-[#777777]">{count(salesman.count)}</td>
                    <td className="px-5 py-4 text-right font-semibold text-[#1A1A1A]">{money(salesman.sales)}</td>
                    <td className="px-5 py-4 text-right font-semibold text-emerald-600">
                      {money(salesman.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelCard>

      {error && <p className="text-center text-xs text-[#B45309]">Could not refresh: {error}</p>}
    </div>
  );
}
