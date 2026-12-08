import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Barcode,
  Bell,
  Box,
  ChevronDown,
  CloudUpload,
  Coins,
  FileText,
  LayoutGrid,
  LoaderCircle,
  Save,
  Scale,
  Tag,
  X,
} from 'lucide-react';
import gsap from 'gsap';
import { apiFetch } from '../services/api.js';
import { useModalClose } from './Modal.jsx';

const emptyForm = {
  name: '',
  sku: '',
  category: '',
  brand: '',
  unit: 'Pieces',
  costPrice: '',
  price: '',
  stock: '',
  lowStockThreshold: '5',
  description: '',
};

const inputBase =
  'h-[44px] w-full rounded-[10px] border border-[#DDD6D9] bg-white text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#9A9497] hover:border-[#cfc6ca] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]';

function Field({ label, icon: Icon, required, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[14px] font-semibold text-[#1A1A1A]">
        {label}
        {required && <span className="ml-0.5 text-[#DC2626]">*</span>}
      </span>
      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            strokeWidth={2}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#1A1A1A]"
          />
        )}
        {children}
      </div>
      {error && <span className="mt-1 block text-[12px] text-[#DC2626]">{error}</span>}
    </label>
  );
}

function TextInput({ icon, className = '', ...props }) {
  return <input {...props} className={`${inputBase} ${icon ? 'pl-10 pr-3' : 'px-3'} ${className}`} />;
}

function SelectField({ options, placeholder, className = '', hasIcon = false, ...props }) {
  return (
    <div className="relative">
      <select className={`${inputBase} appearance-none ${hasIcon ? 'pl-10 pr-10' : 'px-3 pr-10'} ${className}`} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B6B]" />
    </div>
  );
}

export default function ProductForm({ product, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const fileInput = useRef(null);
  const objectUrlRef = useRef('');
  const formRef = useRef(null);
  const reduced = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const closeModal = useModalClose();

  const [form, setForm] = useState(() =>
    isEdit
      ? {
          name: product.name || '',
          sku: product.sku || '',
          category: product.category || '',
          brand: product.brand || '',
          unit: product.unit || 'Pieces',
          costPrice: product.costPrice ?? '',
          price: product.price ?? '',
          stock: product.stock ?? '',
          lowStockThreshold: product.lowStockThreshold ?? '5',
          description: product.description || '',
        }
      : emptyForm
  );
  const [isActive, setIsActive] = useState(isEdit ? product.isActive !== false : true);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(isEdit ? product.image || '' : '');
  const [removeImage, setRemoveImage] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [suggestions, setSuggestions] = useState({ categories: [], brands: [], units: [] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch('/categories?isActive=true'),
      apiFetch('/brands?isActive=true'),
      apiFetch('/units?isActive=true'),
    ])
      .then(([categories, brands, units]) =>
        setSuggestions({
          categories: categories.data,
          brands: brands.data,
          units: units.data,
        })
      )
      .catch(() => setSuggestions({ categories: [], brands: [], units: [] }));
  }, []);

  useEffect(() => {
    if (reduced.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-anim]',
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.28, stagger: 0.03, delay: 0.04, ease: 'power2.out' }
      );
    }, formRef);
    return () => ctx.revert();
  }, []);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    []
  );

  const categories = useMemo(() => {
    const names = suggestions.categories.map((item) => item.name);
    return form.category && !names.includes(form.category) ? [form.category, ...names] : names;
  }, [suggestions.categories, form.category]);

  const brands = useMemo(() => {
    const names = suggestions.brands.map((item) => item.name);
    return form.brand && !names.includes(form.brand) ? [form.brand, ...names] : names;
  }, [suggestions.brands, form.brand]);

  const units = useMemo(() => {
    const names = suggestions.units.map((item) => item.name);
    if (!names.includes('Pieces')) names.unshift('Pieces');
    return form.unit && !names.includes(form.unit) ? [form.unit, ...names] : names;
  }, [suggestions.units, form.unit]);

  const setField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const acceptFile = (selected) => {
    if (!selected) return;
    if (!selected.type.startsWith('image/')) {
      setError('Please choose a valid image file.');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError('Image must be 5MB or smaller.');
      return;
    }
    setError('');
    setFile(selected);
    setRemoveImage(false);
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(selected);
    objectUrlRef.current = url;
    setPreview(url);
  };

  const handleFile = (event) => acceptFile(event.target.files?.[0] || null);

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    acceptFile(event.dataTransfer.files?.[0] || null);
  };

  const clearImage = (e) => {
    if (e) e.stopPropagation();
    setFile(null);
    setPreview('');
    setRemoveImage(true);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = '';
    }
    if (fileInput.current) fileInput.current.value = '';
  };

  const handleCancel = () => (closeModal ? closeModal.requestClose() : onClose?.());

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);

    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    body.append('isActive', String(isActive));
    if (file) body.append('image', file);
    if (removeImage) body.append('removeImage', 'true');

    try {
      const data = await apiFetch(isEdit ? `/products/${product._id}` : '/products', {
        method: isEdit ? 'PATCH' : 'POST',
        body,
      });
      onSaved?.(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col">
      <div className="p-5">
        <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
          {/* Left column */}
          <div data-anim className="flex flex-col">
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload product image"
              onClick={() => fileInput.current?.click()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  fileInput.current?.click();
                }
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed px-5 py-6 text-center transition-colors duration-150 ${
                dragging
                  ? 'border-[#A31D3C] bg-[#FBE9ED]'
                  : 'border-[#D9A5B3] bg-[#FFF9FA] hover:bg-[#FBE9ED]'
              }`}
            >
              <CloudUpload size={44} strokeWidth={1.8} className="text-[#7F1230]" />
              <p className="mt-3 text-[16px] font-bold text-[#1A1A1A]">Click to upload image</p>
              <p className="mt-1 text-[12px] text-[#6B6B6B]">Supports: JPG, PNG, WEBP</p>
            </div>

            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />

            {preview && (
              <div className="relative mt-3">
                <img
                  src={preview}
                  alt="Product preview"
                  className="h-[120px] w-full rounded-[12px] border border-[#E5E1E3] object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={clearImage}
                  className="absolute -right-2 -top-2 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#DC2626] text-white shadow-md transition-transform duration-150 hover:scale-105"
                >
                  <X size={14} strokeWidth={2.4} />
                </button>
              </div>
            )}
          </div>

          {/* Right column */}
          <div className="grid grid-cols-1 gap-x-4 gap-y-[14px] sm:grid-cols-2">
            <Field data-anim label="Product Name" icon={Box} required>
              <TextInput
                icon
                required
                value={form.name}
                onChange={setField('name')}
                placeholder="Enter product name"
              />
            </Field>

            <Field data-anim label="SKU / Product Code" icon={Barcode} required>
              <TextInput
                icon
                required
                value={form.sku}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, sku: event.target.value.toUpperCase() }))
                }
                placeholder="Enter SKU"
              />
            </Field>

            <Field data-anim label="Category" icon={LayoutGrid}>
              <SelectField
                hasIcon
                value={form.category}
                onChange={setField('category')}
                options={categories}
                placeholder="Select category"
              />
            </Field>

            <Field data-anim label="Brand" icon={Tag}>
              <SelectField
                hasIcon
                value={form.brand}
                onChange={setField('brand')}
                options={brands}
                placeholder="Select brand"
              />
            </Field>

            <Field data-anim label="Purchase Price (Rs.)" icon={Coins} required>
              <TextInput
                icon
                type="number"
                min="0"
                step="0.01"
                required
                value={form.costPrice}
                onChange={setField('costPrice')}
                placeholder="0.00"
              />
            </Field>

            <Field data-anim label="Selling Price (Rs.)" icon={Tag} required>
              <TextInput
                icon
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={setField('price')}
                placeholder="0.00"
              />
            </Field>

            <Field data-anim label="Quantity" icon={Box} required>
              <TextInput
                icon
                type="number"
                min="0"
                step="1"
                required
                value={form.stock}
                onChange={setField('stock')}
                placeholder="0"
              />
            </Field>

            <Field data-anim label="Unit" icon={Scale}>
              <SelectField
                hasIcon
                value={form.unit}
                onChange={setField('unit')}
                options={units}
              />
            </Field>

            <Field data-anim label="Minimum Stock" icon={Bell}>
              <TextInput
                icon
                type="number"
                min="0"
                step="1"
                value={form.lowStockThreshold}
                onChange={setField('lowStockThreshold')}
                placeholder="5"
              />
            </Field>

            <Field data-anim label="Description">
              <FileText size={18} strokeWidth={2} className="pointer-events-none absolute left-3 top-3 text-[#1A1A1A]" />
              <textarea
                rows={3}
                value={form.description}
                onChange={setField('description')}
                placeholder="Enter product description..."
                className="min-h-[96px] w-full rounded-[10px] border border-[#DDD6D9] bg-white py-2.5 pl-10 pr-3 text-[15px] text-[#1A1A1A] outline-none transition-all duration-150 placeholder:text-[#9A9497] hover:border-[#cfc6ca] focus:border-[#A31D3C] focus:shadow-[0_0_0_3px_rgba(163,29,60,0.15)]"
              />
            </Field>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-[10px] border border-[#F5CACA] bg-[#FDE8E8] px-3 py-2.5 text-sm text-[#B91C1C]">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-4 border-t border-[#EAE6E7] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label="Active Product"
            onClick={() => setIsActive((value) => !value)}
            className={`toggle-track ${isActive ? 'on' : 'off'}`}
          >
            <span className="toggle-knob" />
          </button>
          <span className="text-[14px] font-medium text-[#1A1A1A]">Active Product</span>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex h-[44px] items-center justify-center rounded-[10px] border border-[#CFC8CB] bg-white px-6 text-[15px] font-medium text-[#1A1A1A] transition-colors duration-150 hover:bg-[#F7F5F6]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-[44px] items-center justify-center gap-2 rounded-[10px] bg-gradient-to-r from-[#5E0B1F] to-[#A31D3C] px-[22px] text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(94,11,31,0.26)] transition-all duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} strokeWidth={2.2} />}
            Save Product
          </button>
        </div>
      </div>
    </form>
  );
}