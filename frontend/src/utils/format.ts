export const formatCurrency = (amount: number | undefined | null): string =>
  `₹${Number(amount ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatDate = (
  d: string | Date,
  month: 'short' | 'long' = 'short'
): string =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month,
    year: 'numeric',
  });
