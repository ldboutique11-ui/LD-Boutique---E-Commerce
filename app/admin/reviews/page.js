'use client';
import { useEffect, useMemo, useState } from 'react';
import { arpc } from '@/lib/admin';
import { fmtDate } from '@/lib/format';
import Stars from '@/components/Stars';
import PageHead, { Stat } from '@/components/admin/PageHead';
import ProductImage from '@/components/ProductImage';

export default function ReviewsAdmin() {
  const [reviews, setReviews] = useState(null);
  const [edit, setEdit] = useState(null);
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState('reviews');
  useEffect(() => { arpc('admin_list_reviews').then(setReviews); }, []);

  const byProduct = useMemo(() => {
    const m = {};
    (reviews || []).forEach((r) => {
      m[r.product_id] = m[r.product_id] || { name: r.product_name, image: r.product_image, sum: 0, count: 0, low: 0 };
      m[r.product_id].sum += r.rating; m[r.product_id].count += 1; if (r.rating <= 2) m[r.product_id].low += 1;
    });
    return Object.values(m).map((x) => ({ ...x, avg: x.sum / x.count })).sort((a, b) => b.avg - a.avg);
  }, [reviews]);

  if (!reviews) return <p className="text-muted">Loading…</p>;
  const list = reviews.filter((r) => (filter === 'low' ? r.rating <= 2 : filter === 'hidden' ? !r.is_visible : true));
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  const save = async () => {
    await arpc('admin_update_review', { p_id: edit.id, p: { customer_name: edit.customer_name, rating: Number(edit.rating), comment: edit.comment, is_visible: edit.is_visible } });
    setReviews(reviews.map((r) => (r.id === edit.id ? { ...r, ...edit, rating: Number(edit.rating) } : r))); setEdit(null);
  };
  const del = async (r) => {
    if (!confirm('Delete this review permanently?')) return;
    await arpc('admin_delete_review', { p_id: r.id }); setReviews(reviews.filter((x) => x.id !== r.id));
  };
  const toggle = async (r) => {
    await arpc('admin_update_review', { p_id: r.id, p: { is_visible: !r.is_visible } });
    setReviews(reviews.map((x) => (x.id === r.id ? { ...x, is_visible: !r.is_visible } : x)));
  };

  return (
    <div>
      <PageHead title="Ratings & Reviews" sub="See what customers say – edit, hide or delete reviews" />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total reviews" value={reviews.length} />
        <Stat label="Average rating" value={`${avg.toFixed(1)} ★`} accent />
        <Stat label="Low ratings (1–2★)" value={reviews.filter((r) => r.rating <= 2).length} />
        <Stat label="Hidden" value={reviews.filter((r) => !r.is_visible).length} />
      </div>
      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab('reviews')} className={tab === 'reviews' ? 'a-btn' : 'a-btn-ghost'}>All reviews</button>
        <button onClick={() => setTab('products')} className={tab === 'products' ? 'a-btn' : 'a-btn-ghost'}>Rating by product</button>
        {tab === 'reviews' && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input ml-auto w-auto py-2"><option value="">Show all</option><option value="low">Low ratings only</option><option value="hidden">Hidden only</option></select>
        )}
      </div>
      {tab === 'products' ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead><tr><th>Product</th><th>Average</th><th>Reviews</th><th>Low ratings</th></tr></thead>
            <tbody>{byProduct.map((p) => (
              <tr key={p.name}><td><div className="flex items-center gap-2"><div className="h-10 w-8 overflow-hidden rounded bg-cream"><ProductImage src={p.image} alt={p.name} /></div>{p.name}</div></td>
                <td><Stars value={p.avg} /> <span className="ml-1">{p.avg.toFixed(1)}</span></td><td>{p.count}</td><td className={p.low ? 'text-red-700' : ''}>{p.low}</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((r) => (
            <div key={r.id} className={`card flex gap-4 ${!r.is_visible ? 'opacity-60' : ''}`}>
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={r.product_image} alt="" /></div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2"><Stars value={r.rating} /><span className="font-medium">{r.customer_name}</span><span className="text-xs text-muted">{fmtDate(r.created_at)} · {r.product_name}</span>{!r.is_visible && <span className="pill bg-gray-100">Hidden</span>}</div>
                <p className="mt-1 text-sm">{r.comment}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button onClick={() => setEdit({ ...r })} className="a-btn-ghost py-1">Edit</button>
                <button onClick={() => toggle(r)} className="a-btn-ghost py-1">{r.is_visible ? 'Hide' : 'Show'}</button>
                <button onClick={() => del(r)} className="rounded-md px-2 py-1 text-sm text-red-700 hover:bg-red-50">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {edit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="card w-full max-w-md space-y-3">
            <p className="font-medium">Edit review</p>
            <div><label className="label">Name</label><input value={edit.customer_name} onChange={(e) => setEdit({ ...edit, customer_name: e.target.value })} className="input" /></div>
            <div><label className="label">Rating</label><select value={edit.rating} onChange={(e) => setEdit({ ...edit, rating: e.target.value })} className="input">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></div>
            <div><label className="label">Comment</label><textarea rows={4} value={edit.comment || ''} onChange={(e) => setEdit({ ...edit, comment: e.target.value })} className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.is_visible} onChange={() => setEdit({ ...edit, is_visible: !edit.is_visible })} /> Visible on website</label>
            <div className="flex justify-end gap-2"><button onClick={() => setEdit(null)} className="a-btn-ghost">Cancel</button><button onClick={save} className="a-btn">Save</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
