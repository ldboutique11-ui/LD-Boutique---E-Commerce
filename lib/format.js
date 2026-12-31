export const inr = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

export const totalStock = (sizes) => Object.values(sizes || {}).reduce((a, b) => a + (Number(b) || 0), 0);

export const discountPct = (price, mrp) => (mrp && Number(mrp) > Number(price) ? Math.round((1 - price / mrp) * 100) : 0);

export const avgRating = (reviews) =>
  reviews && reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
