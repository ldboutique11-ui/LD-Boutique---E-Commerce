'use client';
import { useState } from 'react';
import Stars from '@/components/Stars';
import { rpc } from '@/lib/supabase';
import { fmtDate } from '@/lib/format';

export default function Reviews({ productId, initial, images, name }) {
  const [reviews, setReviews] = useState(initial);
  const [form, setForm] = useState({ name: '', rating: 5, comment: '' });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [view, setView] = useState(null);
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const dist = [5, 4, 3, 2, 1].map((s) => [s, reviews.filter((r) => r.rating === s).length]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      await rpc('add_review', { p_product_id: productId, p_name: form.name, p_rating: Number(form.rating), p_comment: form.comment });
      setReviews([{ id: Math.random(), customer_name: form.name, rating: Number(form.rating), comment: form.comment, created_at: new Date().toISOString() }, ...reviews]);
      setForm({ name: '', rating: 5, comment: '' }); setOpen(false); setMsg('Thank you for your review!');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  return (
    <section id="reviews" className="mt-20 grid gap-10 border-t border-line pt-12 lg:grid-cols-[320px_1fr]">
      <div>
        <h2 className="section-title">Ratings & Reviews</h2>
        <div className="mt-5 flex items-center gap-4">
          <p className="font-serif text-6xl">{avg ? avg.toFixed(1) : '–'}</p>
          <div><Stars value={avg} size={18} /><p className="mt-1 text-sm text-muted">{reviews.length} reviews</p></div>
        </div>
        <div className="mt-5 space-y-1.5">
          {dist.map(([s, n]) => (
            <div key={s} className="flex items-center gap-2 text-xs">
              <span className="w-6">{s}★</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream"><div className="h-full bg-gold" style={{ width: reviews.length ? `${(n / reviews.length) * 100}%` : 0 }} /></div>
              <span className="w-5 text-right text-muted">{n}</span>
            </div>
          ))}
        </div>
        <button onClick={() => setOpen(!open)} className="btn-outline mt-6 w-full">Write a review</button>
        {msg && <p className="mt-3 text-sm text-brand">{msg}</p>}
        {open && (
          <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-line bg-white p-4">
            <div><label className="label">Your rating</label>
              <div className="flex gap-1">{[1, 2, 3, 4, 5].map((s) => (
                <button type="button" key={s} onClick={() => setForm({ ...form, rating: s })} className={`text-2xl ${s <= form.rating ? 'text-gold' : 'text-line'}`}>★</button>
              ))}</div>
            </div>
            <div><label className="label">Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
            <div><label className="label">Review</label><textarea required rows={3} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} className="input" /></div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Posting…' : 'Post review'}</button>
          </form>
        )}
      </div>
      <div>
        {images.length > 0 && (
          <div className="mb-8">
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em]">Product images</p>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {images.map((src) => (
                <button key={src} onClick={() => setView(src)} className="h-28 w-20 shrink-0 overflow-hidden rounded-md bg-cream">
                  <img src={src} alt={name} className="h-full w-full object-cover" style={{ objectPosition: '50% 20%' }} />
                </button>
              ))}
            </div>
          </div>
        )}
        {reviews.length === 0 && <p className="text-muted">No reviews yet. Be the first to review this style!</p>}
        <div className="divide-y divide-line">
          {reviews.map((r) => (
            <div key={r.id} className="py-5">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 rounded bg-[#2F7D4F] px-1.5 py-0.5 text-xs font-medium text-white">{r.rating} ★</span>
                <span className="font-medium">{r.customer_name}</span>
                <span className="text-xs text-muted">{fmtDate(r.created_at)}</span>
              </div>
              {r.comment && <p className="mt-2 text-[15px] leading-relaxed text-ink/90">{r.comment}</p>}
            </div>
          ))}
        </div>
      </div>
      {view && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setView(null)}>
          <img src={view} alt={name} className="max-h-full max-w-full object-contain" />
        </div>
      )}
    </section>
  );
}
