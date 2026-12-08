export const MOVEMENT_TYPES = [
  { value: 'in', label: 'Stock In' },
  { value: 'out', label: 'Stock Out' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'damaged', label: 'Damaged' },
  { value: 'lost', label: 'Lost' },
];

export const LEDGER_TYPES = [
  'opening',
  'purchase',
  'sale',
  'stock_in',
  'stock_out',
  'adjustment',
  'damaged',
  'lost',
  'return',
  'purchase_return',
];

const labels = {
  opening: 'Opening',
  purchase: 'Purchase',
  sale: 'Sale',
  stock_in: 'Stock In',
  stock_out: 'Stock Out',
  adjustment: 'Adjustment',
  damaged: 'Damaged',
  lost: 'Lost',
  return: 'Return',
  purchase_return: 'Purchase Return',
};

const styles = {
  opening: 'bg-sky-500/10 text-sky-300',
  purchase: 'bg-emerald-500/10 text-emerald-300',
  sale: 'bg-indigo-500/10 text-indigo-300',
  stock_in: 'bg-emerald-500/10 text-emerald-300',
  stock_out: 'bg-orange-500/10 text-orange-300',
  adjustment: 'bg-amber-500/10 text-amber-300',
  damaged: 'bg-rose-500/10 text-rose-300',
  lost: 'bg-rose-500/10 text-rose-300',
  return: 'bg-cyan-500/10 text-cyan-300',
  purchase_return: 'bg-fuchsia-500/10 text-fuchsia-300',
};

export const typeLabel = (type) => labels[type] || type;
export const typeStyle = (type) => styles[type] || 'bg-slate-800 text-slate-300';

export const movementSign = (movement, direction = 'increase') => {
  if (movement === 'in') return 1;
  if (movement === 'out' || movement === 'damaged' || movement === 'lost') return -1;
  return direction === 'decrease' ? -1 : 1;
};
