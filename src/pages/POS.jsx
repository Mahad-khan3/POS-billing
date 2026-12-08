import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Download,
  FileText,
  LayoutGrid,
  Minus,
  Plus,
  Printer,
  Save,
  Search,
  ShoppingCart,
  Tag,
  Trash2,
  User,
  UserPlus,
  Wallet,
} from 'lucide-react';
import Modal from '../components/Modal.jsx';
import {
  PosHintBar,
  PosProductCard,
  PosRegisterIcon,
  PosSelect,
} from '../components/pos/PosUI.jsx';
import { apiFetch } from '../services/api.js';
import { INVOICE_SIZES, PAYMENT_METHODS, downloadInvoicePdf, printInvoice } from '../utils/invoice.js';
import { money, stockState } from '../utils/format.js';

const fieldClass =
  'h-[38px] w-full rounded-[10px] border border-[#E5E1E3] bg-white px-2.5 text-[13px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#8A8487] hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]';

export default function POS() {
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [settings, setSettings] = useState(null);

  const [cart, setCart] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [workers, setWorkers] = useState([]);
  const [workerId, setWorkerId] = useState('');
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', email: '' });
  const [customerSaving, setCustomerSaving] = useState(false);

  const [discountType, setDiscountType] = useState('fixed');
  const [discountValue, setDiscountValue] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [invoiceSize, setInvoiceSize] = useState('a4');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const loadCustomers = useCallback(async () => {
    try {
      const response = await apiFetch('/customers?limit=50');
      setCustomers(response.data);
    } catch {
      setCustomers([]);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const loadWorkers = useCallback(async () => {
    try {
      const response = await apiFetch('/workers?status=active&limit=100');
      setWorkers(response.data);
    } catch {
      setWorkers([]);
    }
  }, []);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  useEffect(() => {
    Promise.all([apiFetch('/categories?isActive=true'), apiFetch('/brands?isActive=true')])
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
    apiFetch('/settings')
      .then((response) => {
        const data = response.data;
        setSettings(data);
        if (data.taxEnabled && Number(data.taxRate) > 0) setTaxRate(String(data.taxRate));
        if (Array.isArray(data.paymentMethods) && data.paymentMethods.length > 0) {
          setPaymentMethod((current) =>
            data.paymentMethods.includes(current) ? current : data.paymentMethods[0]
          );
        }
      })
      .catch(() => {});
  }, []);

  const defaultTax = settings?.taxEnabled ? String(settings.taxRate ?? '') : '';
  const paymentOptions = PAYMENT_METHODS.filter(
    (method) => !settings?.paymentMethods?.length || settings.paymentMethods.includes(method.value)
  );

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoadingProducts(true);
      try {
        const params = new URLSearchParams({ isActive: 'true', limit: '60' });
        if (productSearch) params.set('search', productSearch);
        if (category) params.set('category', category);
        if (brand) params.set('brand', brand);
        const response = await apiFetch(`/products?${params.toString()}`);
        setProducts(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingProducts(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [productSearch, category, brand, reloadKey]);

  const addToCart = (product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.productId === product._id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          sku: product.sku,
          unitPrice: product.price,
          unitCost: product.costPrice,
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
  };

  const changeQuantity = (productId, value) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const quantity = Math.max(1, Math.min(item.stock, Math.floor(Number(value) || 1)));
        return { ...item, quantity };
      })
    );
  };

  const removeItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const rawDiscount =
      discountType === 'percent'
        ? (subtotal * (Number(discountValue) || 0)) / 100
        : Number(discountValue) || 0;
    const discount = Math.min(Math.max(rawDiscount, 0), subtotal);
    const tax = ((subtotal - discount) * (Number(taxRate) || 0)) / 100;
    const total = subtotal - discount + tax;
    const paid = Math.min(Math.max(Number(paidAmount) || 0, 0), total);
    const due = Math.max(0, total - paid);
    return { subtotal, discount, tax, total, paid, due };
  }, [cart, discountType, discountValue, taxRate, paidAmount]);

  const resetSale = () => {
    setCart([]);
    setDiscountType('fixed');
    setDiscountValue('');
    setTaxRate(defaultTax);
    setPaymentMethod((current) =>
      paymentOptions.some((method) => method.value === current) ? current : 'cash'
    );
    setPaidAmount('');
    setCustomerId('');
    setWorkerId('');
  };

  const saveSale = async (mode) => {
    if (cart.length === 0) {
      setError('Cart is empty. Add a product first.');
      return;
    }
    setBusy(true);
    setError('');
    setSuccess(null);
    try {
      const response = await apiFetch('/sales', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          customerId: customerId || undefined,
          workerId: workerId || undefined,
          discountType,
          discountValue: Number(discountValue) || 0,
          taxRate: Number(taxRate) || 0,
          paymentMethod,
          paidAmount: Number(paidAmount) || 0,
        }),
      });
      const sale = response.data;
      if (mode === 'print') printInvoice(sale, invoiceSize, settings);
      if (mode === 'pdf') downloadInvoicePdf(sale, invoiceSize, settings);
      setSuccess(sale);
      resetSale();
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const createCustomer = async (event) => {
    event.preventDefault();
    if (!customerForm.name.trim()) return;
    setCustomerSaving(true);
    try {
      const response = await apiFetch('/customers', {
        method: 'POST',
        body: JSON.stringify(customerForm),
      });
      setCustomers((prev) => [response.data, ...prev]);
      setCustomerId(response.data._id);
      setCustomerForm({ name: '', phone: '', email: '' });
      setCustomerOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setCustomerSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <PosRegisterIcon />
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#1A1A1A]">
            POS Billing
          </h1>
          <p className="mt-1 text-[15px] text-[#444444]">
            Create a sale, receive payment and generate invoice
          </p>
        </div>
      </div>

      {success && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBE8D4] bg-[#E7F7EC] px-4 py-3 text-sm text-[#15803D]">
          <span>
            Invoice <strong>{success.invoiceNumber}</strong> saved — {money(success.total)} (
            {success.paymentStatus})
          </span>
          <Link to="/sales" className="font-semibold underline">
            View all sales
          </Link>
        </div>
      )}
      {error && (
        <p className="rounded-[10px] border border-[#F5CACA] bg-[#FDE8E8] px-3 py-2 text-sm text-[#B91C1C]">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-6 min-[1100px]:flex-row">
        <section className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-[14px]">
            <div className="relative min-w-[240px] flex-1">
              <Search
                size={20}
                strokeWidth={2}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#1A1A1A]"
              />
              <input
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Search by name, SKU, category or brand..."
                className="h-12 w-full rounded-[12px] border border-[#E5E1E3] bg-white pl-12 pr-4 text-[15px] text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] outline-none transition-all duration-150 placeholder:text-[#8A8487] hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
              />
            </div>

            <PosSelect
              icon={LayoutGrid}
              tall
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="min-w-[170px]"
            >
              <option value="">All Categories</option>
              {categories.map((item) => (
                <option key={item._id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </PosSelect>

            <PosSelect
              icon={Tag}
              tall
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className="min-w-[160px]"
            >
              <option value="">All Brands</option>
              {brands.map((item) => (
                <option key={item._id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </PosSelect>
          </div>

          {loadingProducts ? (
            <p className="py-12 text-center text-[14px] text-[#6B6B6B]">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="py-12 text-center text-[14px] text-[#6B6B6B]">No products found</p>
          ) : (
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))' }}
            >
              {products.map((product) => {
                const state = stockState(product);
                return (
                  <PosProductCard
                    key={product._id}
                    product={product}
                    state={state}
                    inCart={cart.some((item) => item.productId === product._id)}
                    onAdd={addToCart}
                  />
                );
              })}
            </div>
          )}

          <PosHintBar />
        </section>

        <aside className="w-full min-[1100px]:w-[340px] min-[1100px]:shrink-0">
          <div className="pos-cart flex flex-col min-[1100px]:sticky min-[1100px]:top-[88px] min-[1100px]:max-h-[calc(100vh-104px)]">
            <div className="flex h-[54px] shrink-0 items-center justify-between bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-4">
              <div className="flex items-center gap-2">
                <ShoppingCart size={20} strokeWidth={2.2} className="text-white" />
                <span className="text-[18px] font-bold text-white">Cart</span>
              </div>
              <span className="rounded-full bg-white/[0.18] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {cart.reduce((sum, item) => sum + item.quantity, 0)} items
              </span>
            </div>

            <div className="pos-cart-scroll space-y-2.5 p-3 min-[1100px]:min-h-0 min-[1100px]:flex-1 min-[1100px]:overflow-y-auto">
              <div className="flex gap-2">
                <PosSelect
                  icon={User}
                  compact
                  value={customerId}
                  onChange={(event) => setCustomerId(event.target.value)}
                  className="min-w-0 flex-1"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.name}
                    </option>
                  ))}
                </PosSelect>
                <button
                  onClick={() => setCustomerOpen(true)}
                  title="Add customer"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E1E3] bg-white text-[#7F1230] transition-all duration-150 hover:border-[#A31D3C] hover:bg-[#FBE9ED]"
                >
                  <UserPlus size={17} strokeWidth={2} />
                </button>
              </div>

              <PosSelect
                icon={BadgeCheck}
                compact
                value={workerId}
                onChange={(event) => setWorkerId(event.target.value)}
              >
                <option value="">Salesman (optional)</option>
                {workers.map((worker) => (
                  <option key={worker._id} value={worker._id}>
                    {worker.name}
                  </option>
                ))}
              </PosSelect>

              <div className="space-y-2">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center">
                    <ShoppingCart size={46} strokeWidth={1.5} className="text-[#A31D3C]" />
                    <p className="text-[15px] font-bold text-[#1A1A1A]">Your cart is empty</p>
                    <p className="max-w-[230px] text-[13px] text-[#6B6B6B]">
                      Select products to add in cart or scan barcode to quick add
                    </p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.productId} className="pos-cart-item">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-bold text-[#1A1A1A]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#6B6B6B]">
                            {money(item.unitPrice)} each
                          </p>
                        </div>
                        <button
                          onClick={() => removeItem(item.productId)}
                          title="Remove"
                          className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#A31D3C] transition-colors duration-150 hover:bg-[#FDE8E8] hover:text-[#DC2626]"
                        >
                          <Trash2 size={18} strokeWidth={2} />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => changeQuantity(item.productId, item.quantity - 1)}
                            className="pos-stepper-btn"
                          >
                            <Minus size={13} strokeWidth={2.4} />
                          </button>
                          <input
                            type="number"
                            min="1"
                            max={item.stock}
                            value={item.quantity}
                            onChange={(event) =>
                              changeQuantity(item.productId, event.target.value)
                            }
                            className="pos-stepper-input"
                          />
                          <button
                            onClick={() => changeQuantity(item.productId, item.quantity + 1)}
                            className="pos-stepper-btn"
                          >
                            <Plus size={13} strokeWidth={2.4} />
                          </button>
                        </div>
                        <span className="text-[15px] font-bold text-[#7F1230]">
                          {money(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-[#444444]">
                    Discount
                  </span>
                  <div className="flex gap-1.5">
                    <select
                      value={discountType}
                      onChange={(event) => setDiscountType(event.target.value)}
                      className="h-[38px] rounded-[10px] border border-[#E5E1E3] bg-white px-1.5 text-[12px] font-semibold text-[#1A1A1A] outline-none transition-all duration-150 focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
                    >
                      <option value="fixed">Rs</option>
                      <option value="percent">%</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      value={discountValue}
                      onChange={(event) => setDiscountValue(event.target.value)}
                      placeholder="0"
                      className="h-[38px] min-w-0 flex-1 rounded-[10px] border border-[#E5E1E3] bg-white px-2 text-[13px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#8A8487] hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
                    />
                  </div>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-[#444444]">Tax %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(event) => setTaxRate(event.target.value)}
                    placeholder="0"
                    className={fieldClass}
                  />
                </label>
              </div>

              <div className="h-px bg-[#EEE9EB]" />

              <div className="space-y-1.5">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#555555]">Subtotal</span>
                  <span className="font-medium text-[#1A1A1A]">{money(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#555555]">Discount</span>
                  <span className="font-medium text-[#1A1A1A]">- {money(totals.discount)}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#555555]">Tax</span>
                  <span className="font-medium text-[#1A1A1A]">{money(totals.tax)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-dashed border-[#D9C3CA] pt-2">
                  <span className="text-[18px] font-bold text-[#1A1A1A]">Total</span>
                  <span className="text-[20px] font-bold text-[#7F1230]">{money(totals.total)}</span>
                </div>
              </div>

              <PosSelect
                icon={Wallet}
                compact
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
              >
                {paymentOptions.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </PosSelect>

              <div className="flex gap-1.5">
                <input
                  type="number"
                  min="0"
                  value={paidAmount}
                  onChange={(event) => setPaidAmount(event.target.value)}
                  placeholder="Amount received"
                  className="h-10 min-w-0 flex-1 rounded-[10px] border border-[#E5E1E3] bg-white px-2.5 text-[13px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#8A8487] hover:border-[#d5ced1] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
                />
                <button
                  onClick={() => setPaidAmount(String(totals.total))}
                  className="pos-btn-ghost"
                >
                  Full
                </button>
                <button onClick={() => setPaidAmount('')} className="pos-btn-ghost">
                  Clear
                </button>
              </div>

              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#6B6B6B]">Due</span>
                <span
                  className={
                    totals.due > 0
                      ? 'font-bold text-[#DC2626]'
                      : 'font-bold text-[#15803D]'
                  }
                >
                  {money(totals.due)}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                  Invoice format
                </label>
                <PosSelect
                  icon={FileText}
                  compact
                  value={invoiceSize}
                  onChange={(event) => setInvoiceSize(event.target.value)}
                >
                  {INVOICE_SIZES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </PosSelect>
              </div>
            </div>

            <div className="shrink-0 space-y-1.5 border-t border-[#EEE9EB] bg-white p-3">
              <button
                onClick={() => saveSale('save')}
                disabled={busy || cart.length === 0}
                className="pos-btn-primary"
              >
                <Save size={18} strokeWidth={2.2} /> {busy ? 'Saving...' : 'Save Invoice'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => saveSale('print')}
                  disabled={busy || cart.length === 0}
                  className="pos-btn-ghost disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Printer size={14} /> Save &amp; Print
                </button>
                <button
                  onClick={() => saveSale('pdf')}
                  disabled={busy || cart.length === 0}
                  className="pos-btn-ghost disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download size={14} /> Save &amp; PDF
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {customerOpen && (
        <Modal
          title="Add Customer"
          subtitle="Quickly create a customer for this sale"
          onClose={() => setCustomerOpen(false)}
        >
          <form onSubmit={createCustomer} className="space-y-3">
            <input
              value={customerForm.name}
              onChange={(event) => setCustomerForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Customer name *"
              className="w-full rounded-[10px] border border-[#E5E1E3] bg-white px-3 py-2.5 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#9A9497] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
            />
            <input
              value={customerForm.phone}
              onChange={(event) => setCustomerForm((prev) => ({ ...prev, phone: event.target.value }))}
              placeholder="Phone"
              className="w-full rounded-[10px] border border-[#E5E1E3] bg-white px-3 py-2.5 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#9A9497] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
            />
            <input
              value={customerForm.email}
              onChange={(event) => setCustomerForm((prev) => ({ ...prev, email: event.target.value }))}
              placeholder="Email"
              className="w-full rounded-[10px] border border-[#E5E1E3] bg-white px-3 py-2.5 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#9A9497] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
            />
            <button
              type="submit"
              disabled={customerSaving}
              className="w-full rounded-[10px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-4 py-2.5 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(94,11,31,0.26)] transition-all duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {customerSaving ? 'Saving...' : 'Save Customer'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
