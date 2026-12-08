export const money = (value) => {
  const amount = Math.round(Number(value) || 0);
  return `Rs. ${amount.toLocaleString('en-US')}`;
};

export const count = (value) => new Intl.NumberFormat('en-US').format(Number(value) || 0);

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const stockState = (product) => {
  if (product.stock <= 0) return 'out';
  if (product.stock <= product.lowStockThreshold) return 'low';
  return 'in';
};
