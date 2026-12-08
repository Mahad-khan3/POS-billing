import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Funnel,
  MoreVertical,
  Package,
  Pencil,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../services/api.js';
import { money, stockState } from '../utils/format.js';

const statusLabel = { in: 'In Stock', low: 'Low Stock', out: 'Out of Stock' };

const statusFilters = [
  { value: '', label: 'All Stock Status' },
  { value: 'in', label: 'In Stock' },
  { value: 'low', label: 'Low Stock' },
  { value: 'out', label: 'Out of Stock' },
];

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name (A-Z)' },
  { value: 'stock-high', label: 'Stock (high to low)' },
  { value: 'stock-low', label: 'Stock (low to high)' },
];

function CardWave({ color }) {
  return (
    <svg
      className="pointer-events-none absolute bottom-0 right-0 h-[72px] w-[140px]"
      viewBox="0 0 140 72"
      fill="none"
      aria-hidden="true"
    >
      <path d="M20 72C30 54 48 56 64 44C82 30 86 10 120 8C130 7 138 10 140 12V72H20Z" fill={color} fillOpacity="0.22" />
      <path d="M55 72C62 60 76 58 90 48C106 36 112 24 140 24V72H55Z" fill={color} fillOpacity="0.16" />
    </svg>
  );
}

function SummaryCard({ label, count, icon, active, onClick, waveColor, iconWrapClass, arrowClass }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex min-h-[90px] items-center gap-4 overflow-hidden rounded-[16px] border bg-white px-5 py-4 text-left shadow-[0_6px_20px_rgba(94,11,31,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(94,11,31,0.12)] ${
        active ? 'border-[1.5px] border-[#7F1230] bg-[#FBF3F5]' : 'border-white/80'
      }`}
    >
      <div className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center ${iconWrapClass}`}>
        {icon}
      </div>
      <div className="relative z-10 min-w-0">
        <p className="text-[16px] font-semibold leading-tight text-[#1A1A1A]">{label}</p>
        <p className="mt-1 text-[32px] font-bold leading-none text-[#1A1A1A]">{count}</p>
      </div>
      <CardWave color={waveColor} />
      <span
        className={`absolute bottom-3 right-3 z-10 flex h-[26px] w-[26px] items-center justify-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5 ${arrowClass}`}
      >
        <ArrowRight size={14} className="text-white" strokeWidth={2.4} />
      </span>
    </button>
  );
}

function StockThumb({ product }) {
  const [broken, setBroken] = useState(false);
  const showImage = product.image && !broken;
  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#E5E1E3] bg-[#F3F1F2] sm:h-[72px] sm:w-[72px]">
      {showImage ? (
        <img src={product.image} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <Box size={24} className="text-[#9A9497]" strokeWidth={1.8} />
      )}
    </div>
  );
}

function StatusBadge({ state }) {
  const styles = {
    in: 'bg-[#DCFCE7] text-[#15803D]',
    low: 'bg-[#FEF3E0] text-[#B45309]',
    out: 'bg-[#FDE8E8] text-[#B91C1C]',
  };
  const dot = { in: 'bg-[#16A34A]', low: 'bg-[#F59E0B]', out: 'bg-[#DC2626]' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[12px] font-semibold ${styles[state]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot[state]}`} />
      {statusLabel[state]}
    </span>
  );
}

export default function StockOverview() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [counts, setCounts] = useState({ total: 0, in: 0, low: 0, out: 0 });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '12');
    params.set('sort', sort);
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (status) params.set('status', status);

    try {
      const response = await apiFetch(`/stock/products?${params.toString()}`);
      setProducts(response.data || []);
      setPagination(response.pagination || { page: 1, pages: 1, total: 0 });
      setCounts(response.counts || { total: 0, in: 0, low: 0, out: 0 });
    } catch (err) {
      setError(err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, brand, status, sort, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Promise.all([apiFetch('/categories?isActive=true'), apiFetch('/brands?isActive=true')])
      .then(([categoryRes, brandRes]) => {
        setCategories(categoryRes.data || []);
        setBrands(brandRes.data || []);
      })
      .catch(() => {
        setCategories([]);
        setBrands([]);
      });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [category, brand, status, sort]);

  useEffect(() => {
    if (!openMenuId) return undefined;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenuId(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenuId]);

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('');
    setBrand('');
    setStatus('');
    setSort('newest');
    setPage(1);
  };

  const from = products.length === 0 ? 0 : (pagination.page - 1) * 12 + 1;
  const to = products.length === 0 ? 0 : from + products.length - 1;
  const pageNumbers = Array.from({ length: Math.max(pagination.pages || 1, 1) }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="mt-0.5 shrink-0" style={{ filter: 'drop-shadow(0 6px 12px rgba(94,11,31,0.35))' }} aria-hidden="true">
            <defs>
              <linearGradient id="stockCubeTop" x1="3.5" y1="7" x2="20.5" y2="11.5" gradientUnits="userSpaceOnUse">
                <stop stopColor="#C2274A" />
                <stop offset="1" stopColor="#E0516F" />
              </linearGradient>
              <linearGradient id="stockCubeLeft" x1="3.5" y1="7" x2="12" y2="21.5" gradientUnits="userSpaceOnUse">
                <stop stopColor="#7F1230" />
                <stop offset="1" stopColor="#A31D3C" />
              </linearGradient>
              <linearGradient id="stockCubeRight" x1="12" y1="11.5" x2="20.5" y2="21.5" gradientUnits="userSpaceOnUse">
                <stop stopColor="#4A0816" />
                <stop offset="1" stopColor="#6E0E27" />
              </linearGradient>
              <linearGradient id="stockCubeShine" x1="7" y1="4" x2="14" y2="10" gradientUnits="userSpaceOnUse">
                <stop stopColor="white" stopOpacity="0.28" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M12 2.5 20.5 7 12 11.5 3.5 7 12 2.5Z" fill="url(#stockCubeTop)" />
            <path d="M3.5 7 12 11.5v10L3.5 17V7Z" fill="url(#stockCubeLeft)" />
            <path d="M12 11.5 20.5 7v10L12 21.5V11.5Z" fill="url(#stockCubeRight)" />
            <path d="M12 2.5 20.5 7 12 11.5 3.5 7 12 2.5Z" fill="url(#stockCubeShine)" />
            <path d="M6.2 8.4 12 5.2 16.2 7.4 12 9.7Z" fill="white" fillOpacity="0.2" />
            <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Z" stroke="white" strokeOpacity="0.35" strokeWidth="0.5" />
            <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" stroke="white" strokeOpacity="0.45" strokeWidth="0.7" />
            <path d="M4.2 7.5 12 3.5 19.8 7.5" stroke="white" strokeOpacity="0.35" strokeWidth="0.8" strokeLinecap="round" />
          </svg>
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#1A1A1A]">Stock</h1>
            <p className="mt-1.5 text-[15px] text-[#444444]">Product-wise stock overview, movements and performance</p>
          </div>
        </div>
        <Link
          to="/stock/movements"
          className="inline-flex h-[46px] items-center gap-2.5 rounded-[12px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-5 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(94,11,31,0.30)] transition-all duration-150 hover:-translate-y-px hover:shadow-[0_10px_22px_rgba(94,11,31,0.36)]"
        >
          <ArrowLeftRight size={18} strokeWidth={2.2} />
          Stock Adjustments
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Products"
          count={counts.total}
          active={status === ''}
          onClick={() => setStatus('')}
          waveColor="#A31D3C"
          arrowClass="bg-[#C98A98]"
          iconWrapClass="rounded-full bg-gradient-to-br from-[#7F1230] to-[#5E0B1F] shadow-[0_8px_16px_rgba(94,11,31,0.25)]"
          icon={<Box size={26} className="text-white" strokeWidth={2} />}
        />
        <SummaryCard
          label="In Stock"
          count={counts.in}
          active={status === 'in'}
          onClick={() => setStatus('in')}
          waveColor="#16A34A"
          arrowClass="bg-[#86D9A3]"
          iconWrapClass="rounded-[16px] bg-[#E7F7EC]"
          icon={<Package size={28} className="text-[#16A34A]" strokeWidth={2.1} />}
        />
        <SummaryCard
          label="Low Stock"
          count={counts.low}
          active={status === 'low'}
          onClick={() => setStatus('low')}
          waveColor="#F59E0B"
          arrowClass="bg-[#F2C97A]"
          iconWrapClass="rounded-[16px] bg-[#FEF3E0]"
          icon={<AlertTriangle size={28} className="text-[#F59E0B]" strokeWidth={2.1} />}
        />
        <SummaryCard
          label="Out of Stock"
          count={counts.out}
          active={status === 'out'}
          onClick={() => setStatus('out')}
          waveColor="#DC2626"
          arrowClass="bg-[#F0A3A3]"
          iconWrapClass="rounded-[16px] bg-[#FDE8E8]"
          icon={<XCircle size={28} className="text-[#DC2626]" strokeWidth={2.1} />}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#7A7A7A]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, SKU or barcode..."
            className="h-[46px] w-full rounded-[12px] border border-[#E5E1E3] bg-white py-2 pl-11 pr-4 text-[15px] text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none transition-all duration-150 placeholder:text-[#8A8A8A] focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          />
        </div>

        <div className="relative">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-[46px] min-w-[170px] appearance-none rounded-[12px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          >
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option key={item._id} value={item.name}>{item.name}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <div className="relative">
          <select
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            className="h-[46px] min-w-[150px] appearance-none rounded-[12px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          >
            <option value="">All Brands</option>
            {brands.map((item) => (
              <option key={item._id} value={item.name}>{item.name}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <div className="relative">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-[46px] min-w-[170px] appearance-none rounded-[12px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          >
            {statusFilters.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <div className="relative">
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="h-[46px] min-w-[170px] appearance-none rounded-[12px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:ring-[3px] focus:ring-[rgba(163,29,60,0.15)]"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <button
          type="button"
          onClick={() => load()}
          className="inline-flex h-[46px] items-center gap-2 rounded-[12px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-[22px] text-[15px] font-semibold text-white shadow-[0_4px_14px_rgba(94,11,31,0.25)] transition-all duration-150 hover:-translate-y-px hover:shadow-[0_8px_20px_rgba(94,11,31,0.30)]"
        >
          <Funnel size={16} strokeWidth={2.2} />
          Filter
        </button>

        <button
          type="button"
          onClick={resetFilters}
          aria-label="Reset filters"
          title="Reset filters"
          className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-[12px] border border-[#E5E1E3] bg-white text-[#7F1230] shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-150 hover:bg-[#FBE9ED]"
        >
          <RotateCcw size={18} />
        </button>
      </div>

      {error && <p className="rounded-[10px] bg-[#FDE8E8] px-4 py-2.5 text-sm text-[#B91C1C]">{error}</p>}

      {loading ? (
        <div className="rounded-[16px] border border-[#E5E1E3] bg-white py-16 text-center text-sm text-[#6B6B6B] shadow-[0_6px_20px_rgba(94,11,31,0.08)]">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[16px] border border-[#E5E1E3] bg-white py-16 text-center text-sm text-[#6B6B6B] shadow-[0_6px_20px_rgba(94,11,31,0.08)]">
          <Package size={30} className="text-[#A8A2A5]" />
          No products match the selected filters
        </div>
      ) : (
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
          {products.map((product) => {
            const state = stockState(product);
            return (
              <div
                key={product._id}
                className="group relative flex overflow-hidden rounded-[14px] border-[1.5px] border-[#E7B9C4] bg-white p-3 shadow-[0_6px_20px_rgba(94,11,31,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A31D3C] hover:shadow-[0_12px_28px_rgba(94,11,31,0.14)]"
              >
                <span className="absolute inset-y-0 left-0 w-[5px] rounded-l-[14px] bg-gradient-to-b from-[#5E0B1F] to-[#A31D3C]" aria-hidden="true" />
                <div className="ml-1.5 flex min-w-0 flex-1 gap-3">
                  <div className="relative shrink-0">
                    <StockThumb product={product} />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="truncate text-[20px] font-bold leading-tight text-[#1A1A1A]" title={product.name}>
                      {product.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-[14px] text-[#6B6B6B]">
                        {product.sku || '-'} � {product.category || 'Uncategorized'}
                      </p>
                      <span className="shrink-0">
                        <StatusBadge state={state} />
                      </span>
                    </div>
                    <p className="mt-1.5 text-[22px] font-bold leading-none text-[#7F1230]">{money(product.price)}</p>

                    <div className="my-2 h-px bg-[#EEE9EB]" />

                    <div className="flex items-start gap-2" title={`Low stock alert at ${product.lowStockThreshold ?? 0}`}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="mt-0.5 shrink-0" aria-hidden="true">
                        <path d="M12 2.5 20.5 7 12 11.5 3.5 7 12 2.5Z" fill="#C2274A" />
                        <path d="M3.5 7 12 11.5v10L3.5 17V7Z" fill="#A31D3C" />
                        <path d="M12 11.5 20.5 7v10L12 21.5V11.5Z" fill="#6E0E27" />
                        <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" stroke="white" strokeOpacity="0.45" strokeWidth="0.7" />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-[17px] font-bold leading-tight text-[#1A1A1A]">
                          {product.stock} {product.unit || 'Units'}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#6B6B6B]">Available Stock</p>
                      </div>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                      <Link
                        to={`/stock/product/${product._id}`}
                        className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-[22px] text-[14px] font-semibold text-white shadow-[0_4px_12px_rgba(94,11,31,0.24)] transition-all duration-150 hover:-translate-y-px hover:shadow-[0_8px_18px_rgba(94,11,31,0.30)]"
                      >
                        <Eye size={16} />
                        View Details
                      </Link>

                      <Link
                        to={`/stock/product/${product._id}`}
                        aria-label="Edit product"
                        title="Edit"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E5E1E3] bg-white text-[#1A1A1A] transition-all duration-150 hover:border-[#E7B9C4] hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                      >
                        <Pencil size={17} />
                      </Link>

                      <div className="relative" ref={openMenuId === product._id ? menuRef : null}>
                        <button
                          type="button"
                          aria-label="More actions"
                          title="More actions"
                          onClick={() => setOpenMenuId((id) => (id === product._id ? null : product._id))}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#E5E1E3] bg-white text-[#1A1A1A] transition-all duration-150 hover:border-[#E7B9C4] hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                        >
                          <MoreVertical size={17} />
                        </button>
                        {openMenuId === product._id && (
                          <div className="absolute right-0 top-full z-20 mt-1.5 min-w-[170px] overflow-hidden rounded-[10px] border border-[#E5E1E3] bg-white py-1 shadow-[0_10px_24px_rgba(0,0,0,0.10)]">
                            <Link
                              to="/stock/movements"
                              onClick={() => setOpenMenuId(null)}
                              className="block px-3.5 py-2.5 text-[14px] text-[#1A1A1A] hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                            >
                              Adjust Stock
                            </Link>
                            <Link
                              to={`/stock/product/${product._id}`}
                              onClick={() => setOpenMenuId(null)}
                              className="block px-3.5 py-2.5 text-[14px] text-[#1A1A1A] hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                            >
                              View History
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-[15px] text-[#1A1A1A]">
        <p className="font-medium">Showing {from} to {to} of {pagination.total} products</p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={pagination.page <= 1}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#D8D2D5] bg-white px-4 font-medium text-[#1A1A1A] shadow-[0_2px_6px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:bg-[#F8F6F7] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft size={16} /> Previous
          </button>
          {pageNumbers.map((n) => (
            <button
              key={n}
              onClick={() => setPage(n)}
              className={`flex h-9 min-w-9 items-center justify-center rounded-[8px] px-2 text-[15px] font-semibold transition-colors duration-150 ${
                n === pagination.page
                  ? 'bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-white shadow-[0_4px_10px_rgba(94,11,31,0.25)]'
                  : 'border border-[#D8D2D5] bg-white text-[#444] hover:bg-[#F8F6F7]'
              }`}
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => setPage((value) => Math.min(pagination.pages, value + 1))}
            disabled={pagination.page >= pagination.pages}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#D8D2D5] bg-white px-4 font-medium text-[#1A1A1A] shadow-[0_2px_6px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:bg-[#F8F6F7] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
