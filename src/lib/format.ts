const egp = new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
export const formatPrice = (n: number): string => egp.format(n);
