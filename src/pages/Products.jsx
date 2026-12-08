import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../services/api.js';
import Modal from '../components/Modal.jsx';
import ProductForm from '../components/ProductForm.jsx';
import ProductDetails from '../components/ProductDetails.jsx';
import ImportProducts from '../components/ImportProducts.jsx';
import { money, stockState } from '../utils/format.js';

const statusLabel = { in: 'In Stock', low: 'Low Stock', out: 'Out of Stock' };
const statusDot = { in: 'bg-[#16A34A]', low: 'bg-[#F59E0B]', out: 'bg-[#DC2626]' };
const statusText = { in: 'text-[#15803D]', low: 'text-[#B45309]', out: 'text-[#B91C1C]' };
const stockPill = {
  in: 'bg-[#E7F7EC] text-[#15803D]',
  low: 'bg-[#FEF3E0] text-[#B45309]',
  out: 'bg-[#FDE8E8] text-[#B91C1C]',
};

function ProductThumb({ product }) {
  const [broken, setBroken] = useState(false);
  const showImage = product.image && !broken;
  return (
    <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#E5E1E3] bg-[#F3F1F2]">
      {showImage ? (
        <img
          src={product.image}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <Box size={22} className="text-[#9A9497]" strokeWidth={2} />
      )}
    </div>
  );
}

function ActionsMenu({ product, disabled, onDuplicate, onArchive, onRestore }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        title="More actions"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230]"
      >
        <MoreVertical size={20} strokeWidth={2} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-[10px] border border-[#E5E1E3] bg-white py-1 shadow-[0_10px_24px_rgba(26,26,26,0.12)]">
          <button
            type="button"
            disabled={disabled}
            onClick={() => { setOpen(false); onDuplicate(product); }}
            className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[14px] text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230] disabled:opacity-40"
          >
            <Copy size={16} />
            Duplicate
          </button>
          {product.isActive ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => { setOpen(false); onArchive(product); }}
              className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[14px] text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230] disabled:opacity-40"
            >
              <Archive size={16} />
              Archive
            </button>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => { setOpen(false); onRestore(product); }}
              className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[14px] text-[#15803D] transition-colors duration-150 hover:bg-[#E7F7EC] disabled:opacity-40"
            >
              <ArchiveRestore size={16} />
              Restore
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [stock, setStock] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [actionId, setActionId] = useState('');
  const [formProduct, setFormProduct] = useState(undefined);
  const [detailsId, setDetailsId] = useState('');
  const [importOpen, setImportOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('isActive', showArchived ? 'false' : 'true');
    params.set('page', String(page));
    params.set('limit', '10');
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (stock) params.set('stock', stock);

    try {
      const response = await apiFetch(`/products?${params.toString()}`);
      setProducts(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, brand, stock, showArchived, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Promise.all([apiFetch('/categories'), apiFetch('/brands')])
      .then(([categoriesRes, brandsRes]) => {
        setCategories(categoriesRes.data);
        setBrands(brandsRes.data);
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
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const runAction = async (id, action, successMessage) => {
    setActionId(id);
    setError('');
    try {
      await action();
      setToast(successMessage);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId('');
    }
  };

  const handleDuplicate = (product) =>
    runAction(
      product._id,
      () => apiFetch(`/products/${product._id}/duplicate`, { method: 'POST' }),
      'Product duplicated'
    );

  const handleArchive = (product) =>
    runAction(
      product._id,
      () => apiFetch(`/products/${product._id}`, { method: 'DELETE' }),
      'Product archived'
    );

  const handleRestore = (product) =>
    runAction(
      product._id,
      () => apiFetch(`/products/${product._id}/restore`, { method: 'POST' }),
      'Product restored'
    );

  const handleDelete = (product) => {
    if (!window.confirm(`Permanently delete "${product.name}"? This cannot be undone.`)) return;
    runAction(
      product._id,
      () => apiFetch(`/products/${product._id}/permanent`, { method: 'DELETE' }),
      'Product deleted'
    );
  };

  const from = products.length === 0 ? 0 : (pagination.page - 1) * 10 + 1;
  const to = products.length === 0 ? 0 : from + products.length - 1;
  const pageNumbers = Array.from({ length: Math.max(pagination.pages || 1, 1) }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" className="mt-0.5 shrink-0" aria-hidden="true">
            <defs>
              <linearGradient id="prodCubeGrad" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
                <stop stopColor="#A31D3C" />
                <stop offset="1" stopColor="#5E0B1F" />
              </linearGradient>
              <linearGradient id="prodCubeGrad2" x1="2" y1="8" x2="14" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#8F1835" />
                <stop offset="1" stopColor="#4A0918" />
              </linearGradient>
            </defs>
            <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Z" fill="url(#prodCubeGrad)" />
            <path d="M12 11.5 20.5 7v10L12 21.5V11.5Z" fill="url(#prodCubeGrad2)" opacity="0.95" />
            <path d="M3.5 7 12 11.5v10L3.5 17V7Z" fill="#7F1230" opacity="0.55" />
            <path d="M12 2.5 20.5 7 12 11.5 3.5 7 12 2.5Z" fill="#C44563" opacity="0.55" />
            <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Z" stroke="#5E0B1F" strokeWidth="0.6" />
            <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" stroke="#FBE9ED" strokeWidth="0.7" strokeOpacity="0.55" />
          </svg>
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#1A1A1A]">Products</h1>
            <p className="mt-1.5 text-[15px] text-[#444444]">Manage inventory products and stock</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-[14px]">
          <button
            onClick={() => setImportOpen(true)}
            className="inline-flex h-[46px] items-center gap-2.5 rounded-[12px] border-[1.5px] border-[#A31D3C] bg-white px-5 text-[15px] font-semibold text-[#A31D3C] transition-colors duration-150 hover:bg-[#FBE9ED]"
          >
            <Upload size={18} strokeWidth={2.2} />
            Bulk Import
          </button>
          <button
            onClick={() => setFormProduct(null)}
            className="inline-flex h-[46px] items-center gap-2.5 rounded-[12px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-5 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(94,11,31,0.30)] transition-all duration-150 hover:-translate-y-px hover:shadow-[0_10px_22px_rgba(94,11,31,0.36)]"
          >
            <Plus size={18} strokeWidth={2.4} />
            Add Product
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-[14px]">
        <div className="relative min-w-[240px] flex-1" style={{ maxWidth: 420 }}>
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8A8487]" strokeWidth={2} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
            className="h-[46px] w-full rounded-[10px] border border-[#E5E1E3] bg-white py-2 pl-11 pr-4 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#8A8487] hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
          />
        </div>

        <div className="relative min-w-[170px]">
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="h-[46px] w-full appearance-none rounded-[10px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
          >
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option key={item._id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <div className="relative min-w-[160px]">
          <select
            value={brand}
            onChange={(event) => {
              setBrand(event.target.value);
              setPage(1);
            }}
            className="h-[46px] w-full appearance-none rounded-[10px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
          >
            <option value="">All Brands</option>
            {brands.map((item) => (
              <option key={item._id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <div className="relative min-w-[170px]">
          <select
            value={stock}
            onChange={(event) => {
              setStock(event.target.value);
              setPage(1);
            }}
            className="h-[46px] w-full appearance-none rounded-[10px] border border-[#E5E1E3] bg-white py-2 pl-4 pr-10 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
          >
            <option value="">All Stock Status</option>
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
        </div>

        <button
          type="button"
          onClick={() => {
            setShowArchived((prev) => !prev);
            setPage(1);
          }}
          className="inline-flex h-[46px] items-center gap-3 rounded-[12px] bg-gradient-to-r from-[#7F1230] to-[#5E0B1F] px-4 text-[15px] font-semibold text-white shadow-[0_4px_12px_rgba(94,11,31,0.18)] transition-all duration-150 hover:brightness-105"
        >
          <span>Show Archived</span>
          <span className={`toggle-track ${showArchived ? 'on !bg-[#d88a9a]' : 'off !bg-[#d7cfd2]'}`} aria-hidden="true">
            <span className="toggle-knob" />
          </span>
        </button>
      </div>

      {error && <p className="rounded-[10px] border border-[#F5CACA] bg-[#FDE8E8] px-4 py-3 text-sm text-[#B91C1C]">{error}</p>}
      {toast && <p className="rounded-[10px] border border-[#CBE8D4] bg-[#E7F7EC] px-4 py-3 text-sm text-[#15803D]">{toast}</p>}

      <div className="overflow-hidden rounded-[16px] bg-white shadow-[0_6px_20px_rgba(94,11,31,0.10)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="h-[50px]">
                <th className="px-5 py-3 text-[14px] font-bold uppercase tracking-[0.04em] text-white">Product</th>
                <th className="px-5 py-3 text-[14px] font-bold uppercase tracking-[0.04em] text-white">SKU</th>
                <th className="px-5 py-3 text-[14px] font-bold uppercase tracking-[0.04em] text-white">Category</th>
                <th className="px-5 py-3 text-[14px] font-bold uppercase tracking-[0.04em] text-white">Selling Price</th>
                <th className="px-5 py-3 text-[14px] font-bold uppercase tracking-[0.04em] text-white">Stock</th>
                <th className="px-5 py-3 text-[14px] font-bold uppercase tracking-[0.04em] text-white">Status</th>
                <th className="px-5 py-3 text-right text-[14px] font-bold uppercase tracking-[0.04em] text-white">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-[#6B6B6B]">
                    <div className="inline-flex items-center gap-3 text-[15px]">
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#E5E1E3] border-t-[#7F1230]" />
                      Loading products...
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <div className="mx-auto max-w-sm">
                      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F3F4] text-[#8A8487]">
                        <Package size={26} />
                      </div>
                      <p className="text-[16px] font-semibold text-[#1A1A1A]">No products found</p>
                      <p className="mt-1 text-[14px] text-[#6B6B6B]">Try adjusting filters or add a new product.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const state = stockState(product);
                  return (
                    <tr
                      key={product._id}
                      className="h-[70px] border-b border-[#EEE9EB] transition-colors duration-150 hover:bg-[#FBF3F5]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-[14px]">
                          <ProductThumb product={product} />
                          <div className="min-w-0">
                            <p className="truncate text-[16px] font-bold text-[#1A1A1A]">{product.name}</p>
                            <p className="mt-0.5 truncate text-[13px] text-[#6B6B6B]">
                              {product.description?.trim() ? product.description : 'No description'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[15px] text-[#444444]">{product.sku}</td>
                      <td className="px-5 py-3">
                        {product.category ? (
                          <span className="inline-flex rounded-full bg-[#FDE6CF] px-[14px] py-1 text-[14px] font-semibold text-[#7F1230]">
                            {product.category}
                          </span>
                        ) : (
                          <span className="text-[14px] text-[#8A8487]">-</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-[16px] font-bold text-[#1A1A1A]">{money(product.price)}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[14px] font-semibold ${stockPill[state]}`}>
                          <span className={`h-2 w-2 rounded-full ${statusDot[state]}`} />
                          {product.stock} Units
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-2 text-[15px] font-medium ${statusText[state]}`}>
                          <span className={`h-2 w-2 rounded-full ${statusDot[state]}`} />
                          {statusLabel[state]}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-[14px]">
                          <button
                            type="button"
                            title="View"
                            onClick={() => setDetailsId(product._id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                          >
                            <Eye size={20} strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => setFormProduct(product)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED] hover:text-[#7F1230]"
                          >
                            <Pencil size={20} strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            disabled={actionId === product._id}
                            onClick={() => (product.isActive ? handleArchive(product) : handleDelete(product))}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FDE8E8] hover:text-[#DC2626] disabled:opacity-40"
                          >
                            <Trash2 size={20} strokeWidth={2} />
                          </button>
                          <ActionsMenu
                            product={product}
                            disabled={actionId === product._id}
                            onDuplicate={handleDuplicate}
                            onArchive={handleArchive}
                            onRestore={handleRestore}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex h-[70px] flex-wrap items-center justify-between gap-3 border-t border-[#EEE9EB] bg-white px-5">
          <span className="text-[15px] text-[#4A4A4A]">
            Showing {from} to {to} of {pagination.total} products
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D8D2D5] bg-white text-[#4A4A4A] transition-colors duration-150 hover:bg-[#F5F3F4] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`inline-flex h-9 min-w-9 items-center justify-center rounded-[8px] px-2 text-[14px] font-semibold transition-all duration-150 ${
                  n === page
                    ? 'bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] text-white shadow-[0_4px_10px_rgba(94,11,31,0.25)]'
                    : 'border border-[#D8D2D5] bg-white text-[#4A4A4A] hover:bg-[#F5F3F4]'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label="Next page"
              disabled={page >= pagination.pages}
              onClick={() => setPage((prev) => prev + 1)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D8D2D5] bg-white text-[#4A4A4A] transition-colors duration-150 hover:bg-[#F5F3F4] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {formProduct !== undefined && (
        <Modal
          title={formProduct ? 'Edit Product' : 'Add New Product'}
          icon={Box}
          onClose={() => setFormProduct(undefined)}
          size="xl"
          hideSubtitle
          noPadding
        >
          <ProductForm
            product={formProduct}
            onClose={() => setFormProduct(undefined)}
            onSaved={() => {
              setFormProduct(undefined);
              setToast(formProduct ? 'Product updated' : 'Product created');
              load();
            }}
          />
        </Modal>
      )}

      {detailsId && <ProductDetails productId={detailsId} onClose={() => setDetailsId('')} />}

      {importOpen && (
        <Modal
          title="Bulk Import Products"
          subtitle="Upload products from an Excel file"
          onClose={() => setImportOpen(false)}
          wide
        >
          <ImportProducts onClose={() => setImportOpen(false)} onImported={load} />
        </Modal>
      )}
    </div>
  );
}
