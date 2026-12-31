'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { arpc } from '@/lib/admin';
import { supabase } from '@/lib/supabase';
import { SIZES } from '@/lib/store';
import { inr } from '@/lib/format';
import PageHead from '@/components/admin/PageHead';
import Uploader from '@/components/admin/Uploader';

const blank = { name: '', sku: '', category_id: '', description: '', price: '', mrp: '', color: '', fabric: '', images: [], video_url: '', sizes: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }, extra_details: [], tags: [], is_active: true };
const TAGS = [['new', 'New arrival'], ['trending', 'Top trending'], ['bestseller', 'Top buying']];

function Editor() {
  const id = useSearchParams().get('id');
  const router = useRouter();
  const [p, setP] = useState(id ? null : blank);
  const [cats, setCats] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [urlIn, setUrlIn] = useState('');

  useEffect(() => {
    supabase.from('categories').select('*').order('sort').then(({ data }) => setCats(data || []));
    if (id) arpc('admin_list_products').then((all) => setP(all.find((x) => x.id === id) || blank));
  }, [id]);
  if (!p) return <p className="text-muted">Loading…</p>;

  const set = (k, v) => setP({ ...p, [k]: v });
  const disc = p.mrp && p.price ? Math.round((1 - p.price / p.mrp) * 100) : '';
  const setDisc = (d) => p.mrp && set('price', Math.round(p.mrp * (1 - (Number(d) || 0) / 100)));
  const move = (i, dir) => { const a = [...p.images]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set('images', a); };

  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (!p.name || !p.price) { setErr('Name and price are required'); return; }
    setBusy(true);
    try {
      const sizes = Object.fromEntries(Object.entries(p.sizes).map(([k, v]) => [k, Number(v) || 0]));
      await arpc('admin_upsert_product', { p: { ...p, sizes, price: Number(p.price), mrp: p.mrp ? Number(p.mrp) : '', category_id: p.category_id ? String(p.category_id) : '', extra_details: p.extra_details.filter((d) => d.label && d.value) } });
      router.push('/admin/products');
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <form onSubmit={save}>
      <PageHead title={id ? 'Edit product' : 'Add product'} sub={id ? p.name : 'Photos, video, sizes, price and details'}>
        <button type="button" onClick={() => router.back()} className="a-btn-ghost">Cancel</button>
        <button disabled={busy} className="a-btn">{busy ? 'Saving…' : 'Save product'}</button>
      </PageHead>
      {err && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <div className="card grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label">Product name *</label><input value={p.name} onChange={(e) => set('name', e.target.value)} className="input" /></div>
            <div><label className="label">Category</label>
              <select value={p.category_id || ''} onChange={(e) => set('category_id', e.target.value)} className="input"><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </div>
            <div><label className="label">SKU / code</label><input value={p.sku || ''} onChange={(e) => set('sku', e.target.value)} className="input" /></div>
            <div><label className="label">Colour</label><input value={p.color || ''} onChange={(e) => set('color', e.target.value)} className="input" /></div>
            <div><label className="label">Fabric</label><input value={p.fabric || ''} onChange={(e) => set('fabric', e.target.value)} className="input" /></div>
            <div className="sm:col-span-2"><label className="label">Description</label><textarea rows={5} value={p.description || ''} onChange={(e) => set('description', e.target.value)} className="input" /></div>
          </div>

          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium">Photos <span className="text-xs font-normal text-muted">(first photo is the cover)</span></p>
              <Uploader onUploaded={(urls) => set('images', [...p.images, ...urls])} label="+ Upload photos" />
            </div>
            <div className="flex flex-wrap gap-3">
              {p.images.map((src, i) => (
                <div key={src + i} className="w-28">
                  <div className="h-36 overflow-hidden rounded-md border border-line bg-cream"><img src={src} alt="" className="h-full w-full object-cover" /></div>
                  <div className="mt-1 flex justify-between text-xs">
                    <button type="button" onClick={() => move(i, -1)}>◀</button>
                    <button type="button" onClick={() => set('images', p.images.filter((_, k) => k !== i))} className="text-red-700">Remove</button>
                    <button type="button" onClick={() => move(i, 1)}>▶</button>
                  </div>
                </div>
              ))}
              {p.images.length === 0 && <p className="text-sm text-muted">No photos yet.</p>}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={urlIn} onChange={(e) => setUrlIn(e.target.value)} placeholder="…or paste an image link" className="input py-2" />
              <button type="button" onClick={() => { if (urlIn) { set('images', [...p.images, urlIn.trim()]); setUrlIn(''); } }} className="a-btn-ghost">Add</button>
            </div>
          </div>

          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium">Product video <span className="text-xs font-normal text-muted">(plays in the product gallery)</span></p>
              <Uploader accept="video/*" multiple={false} onUploaded={(urls) => set('video_url', urls[0])} label={p.video_url ? 'Replace video' : '+ Upload video'} />
            </div>
            {p.video_url ? (
              <div className="flex items-start gap-3">
                <video src={p.video_url} controls className="h-48 rounded-md bg-black" />
                <button type="button" onClick={() => set('video_url', '')} className="text-sm text-red-700">Remove</button>
              </div>
            ) : <p className="text-sm text-muted">No video. MP4 from your phone works best.</p>}
          </div>

          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-medium">Extra details</p>
              <button type="button" onClick={() => set('extra_details', [...p.extra_details, { label: '', value: '' }])} className="a-btn-ghost">+ Add detail</button>
            </div>
            <p className="mb-3 text-xs text-muted">e.g. Dupatta: Included · Work: Mirror work · Wash care: Hand wash · Length: 46 inch</p>
            <div className="space-y-2">
              {p.extra_details.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <input value={d.label} placeholder="Label" onChange={(e) => set('extra_details', p.extra_details.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} className="input w-40" />
                  <input value={d.value} placeholder="Value" onChange={(e) => set('extra_details', p.extra_details.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} className="input" />
                  <button type="button" onClick={() => set('extra_details', p.extra_details.filter((_, k) => k !== i))} className="px-2 text-red-700">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card space-y-3">
            <p className="font-medium">Pricing</p>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">MRP ₹</label><input type="number" value={p.mrp || ''} onChange={(e) => set('mrp', e.target.value)} className="input" /></div>
              <div><label className="label">Discount %</label><input type="number" value={disc} onChange={(e) => setDisc(e.target.value)} className="input" disabled={!p.mrp} /></div>
            </div>
            <div><label className="label">Selling price ₹ *</label><input type="number" value={p.price} onChange={(e) => set('price', e.target.value)} className="input" /></div>
            {p.price && <p className="text-xs text-muted">Customer sees {inr(p.price)}{disc > 0 ? ` (${disc}% off ${inr(p.mrp)})` : ''}</p>}
          </div>
          <div className="card">
            <p className="mb-3 font-medium">Sizes & stock</p>
            <div className="grid grid-cols-2 gap-2">
              {SIZES.map((s) => {
                const on = s in p.sizes;
                return (
                  <div key={s} className={`flex items-center gap-2 rounded-md border p-2 ${on ? 'border-brand/40 bg-brand-light/40' : 'border-line'}`}>
                    <label className="flex w-14 items-center gap-1 text-sm">
                      <input type="checkbox" checked={on} onChange={() => { const n = { ...p.sizes }; on ? delete n[s] : (n[s] = 0); set('sizes', n); }} /> {s}
                    </label>
                    {on && <input type="number" min={0} value={p.sizes[s]} onChange={(e) => set('sizes', { ...p.sizes, [s]: e.target.value })} className="input py-1" />}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card space-y-2">
            <p className="font-medium">Show on home page</p>
            {TAGS.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={p.tags.includes(k)} onChange={() => set('tags', p.tags.includes(k) ? p.tags.filter((t) => t !== k) : [...p.tags, k])} /> {l}
              </label>
            ))}
            <label className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-sm">
              <input type="checkbox" checked={p.is_active} onChange={() => set('is_active', !p.is_active)} /> Live on website
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function EditPage() {
  return <Suspense><Editor /></Suspense>;
}
