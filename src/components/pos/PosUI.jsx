import { useState } from 'react';
import { Box, ChevronDown, Info, Plus, Receipt } from 'lucide-react';
import { money } from '../../utils/format.js';

const statusTone = {
  in: 'bg-[#DCFCE7] text-[#15803D]',
  low: 'bg-[#FEF3E0] text-[#B45309]',
  out: 'bg-[#FDE8E8] text-[#B91C1C]',
};

const statusDot = {
  in: 'bg-[#16A34A]',
  low: 'bg-[#F59E0B]',
  out: 'bg-[#DC2626]',
};

const statusLabel = {
  in: 'In Stock',
  low: 'Low Stock',
  out: 'Out of Stock',
};

const quantityTone = {
  in: 'bg-[#E7F7EC] text-[#15803D]',
  low: 'bg-[#FEF3E0] text-[#B45309]',
  out: 'bg-[#FDE8E8] text-[#B91C1C]',
};

export function PosSelect({ icon: Icon, plain = false, tall = false, compact = false, className = '', children, ...props }) {
  return (
    <div className={`relative ${className}`}>
      {Icon && (
        <Icon
          size={18}
          strokeWidth={2}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F1230]"
        />
      )}
      <select className={`pos-select ${plain ? 'is-plain' : ''} ${tall ? 'is-tall' : ''} ${compact ? 'is-compact' : ''}`} {...props}>
        {children}
      </select>
      <ChevronDown
        size={18}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B6B]"
      />
    </div>
  );
}

export function StockStatusPill({ state }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-semibold ${statusTone[state]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${statusDot[state]}`} />
      {statusLabel[state]}
    </span>
  );
}

export function StockQuantityPill({ state, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${quantityTone[state]}`}
    >
      {children}
    </span>
  );
}

export function PosProductCard({ product, state, inCart, onAdd }) {
  const [broken, setBroken] = useState(false);
  const out = state === 'out';
  const showImage = Boolean(product.image) && !broken;

  const metaParts = [product.category, product.brand].filter(Boolean);
  const meta = metaParts.length
    ? `${metaParts.join(' • ')}${product.sku ? ` • ${product.sku}` : ''}`
    : product.sku || '-';

  return (
    <div
      role="button"
      tabIndex={out ? -1 : 0}
      aria-disabled={out}
      aria-label={`Add ${product.name} to cart`}
      onClick={() => {
        if (!out) onAdd(product);
      }}
      onKeyDown={(event) => {
        if (!out && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onAdd(product);
        }
      }}
      className={`pos-product-card ${inCart && !out ? 'is-selected' : ''} ${out ? 'is-out' : ''}`}
    >
      <div className="pos-product-image">
        {showImage ? (
          <img src={product.image} alt={product.name} onError={() => setBroken(true)} />
        ) : (
          <Box size={40} strokeWidth={1.6} className="text-[#A31D3C]/70" />
        )}
        <span className="absolute right-2 top-2">
          <StockStatusPill state={state} />
        </span>
      </div>

      <p title={product.name} className="mt-3 truncate text-[16px] font-bold text-[#1A1A1A]">
        {product.name}
      </p>
      <p className="mt-0.5 truncate text-[13px] text-[#6B6B6B]">{meta}</p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="text-[17px] font-bold text-[#7F1230]">{money(product.price)}</span>
        <div className="flex items-center gap-2">
          <StockQuantityPill state={state}>
            {product.stock} {product.unit || 'Pieces'}
          </StockQuantityPill>
          <button
            type="button"
            disabled={out}
            aria-label={`Add ${product.name} to cart`}
            onClick={(event) => {
              event.stopPropagation();
              if (!out) onAdd(product);
            }}
            className="pos-add-btn"
          >
            <Plus size={18} strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function PosHintBar() {
  return (
    <div className="pos-hint">
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#7F1230] text-white">
        <Info size={12} strokeWidth={2.6} />
      </span>
      <span>Select products to add in cart or scan barcode to quick add</span>
    </div>
  );
}

export function PosRegisterIcon() {
  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#A31D3C] via-[#7F1230] to-[#5E0B1F] text-white shadow-[0_8px_18px_rgba(94,11,31,0.30)]">
      <span aria-hidden="true" className="absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/20" />
      <Receipt size={24} strokeWidth={2.1} />
    </div>
  );
}
