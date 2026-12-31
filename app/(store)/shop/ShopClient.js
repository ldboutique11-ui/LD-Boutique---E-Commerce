'use client';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { SIZES } from '@/lib/store';
import { totalStock } from '@/lib/format';

const PRICE_RANGES = [
  { key: '0-999', label: 'Under ₹1,000', min: 0, max: 999 },
  { key: '1000-1999', label: '₹1,000 – ₹1,999', min: 1000, max: 1999 },
  { key: '2000-2999', label: '₹2,000 – ₹2,999', min: 2000, max: 2999 },
  { key: '3000-99999', label: '₹3,000 & above', min: 3000, max: 99999 },
];
const TAGS = { new: 'New Arrivals', trending: 'Top Trending', bestseller: 'Top Buying' };

export default function ShopClient({ products, categories, ratings }) {
  const sp = useSearchParams();
  const router = useRouter();
  const [showFilters, setShowFilters] = useState(false);

  const f = {
    category: sp.get('category') || '',
    size: sp.get('size') || '',
    price: sp.get('price') || '',
    min: sp.get('min') || '',
    max: sp.get('max') || '',
    color: sp.get('color') || '',
    fabric: sp.get('fabric') || '',
    tag: sp.get('tag') || '',
    q: sp.get('q') || '',
    stock: sp.get('stock') || '',
    sort: sp.get('sort') || 'new',
  };
  const set = (k, v) => {
    const n = new URLSearchParams(sp.toString());
    if (!v || n.get(k) === v) n.delete(k); else n.set(k, v);
    if (k === 'price') { n.delete('min'); n.delete('max'); }
    router.replace(`/shop?${n.toString()}`, { scroll: false });
  };
  const clearAll = () => router.replace('/shop', { scroll: false });

  const colors = [...new Set(products.map((p) => p.color).filter(Boolean))].sort();
  const fabrics = [...new Set(products.map((p) => p.fabric).filter(Boolean))].sort();

  const list = useMemo(() => {
    let r = products.filter((p) => {
      if (f.category && p.categories?.slug !== f.category) return false;
      if (f.size && !(Number(p.sizes?.[f.size]) > 0)) return false;
      if (f.color && p.color !== f.color) return false;
      if (f.fabric && p.fabric !== f.fabric) return false;
      if (f.tag && !p.tags?.includes(f.tag)) return false;
      if (f.stock === 'in' && totalStock(p.sizes) === 0) return false;
      const pr = PRICE_RANGES.find((x) => x.key === f.price);
      if (pr && (p.price < pr.min || p.price > pr.max)) return false;
      if (f.min && p.price < Number(f.min)) return false;
      if (f.max && p.price > Number(f.max)) return false;
      if (f.q) {
        const hay = `${p.name} ${p.color} ${p.fabric} ${p.description} ${p.categories?.name}`.toLowerCase();
        if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const sorters = {
      new: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      rating: (a, b) => (ratings[b.id]?.avg || 0) - (ratings[a.id]?.avg || 0),
    };
    r = [...r].sort(sorters[f.sort] || sorters.new);
    // in-stock first
    const score = (p) => (totalStock(p.sizes) > 0 ? 2 : 0) + (p.images?.length ? 1 : 0);
    return r.sort((a, b) => score(b) - score(a));
  }, [products, sp]); // eslint-disable-line

  const title = f.q ? `Results for “${f.q}”` : f.tag ? TAGS[f.tag] : categories.find((c) => c.slug === f.category)?.name || 'Shop All';
  const activeCount = ['category', 'size', 'price', 'color', 'fabric', 'tag', 'stock', 'min', 'max'].filter((k) => f[k]).length;

  const Chip = ({ active, onClick, children }) => (
    <button onClick={onClick} className={`rounded-full border px-3 py-1.5 text-xs transition ${active ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-ink'}`}>{children}</button>
  );
  const Group = ({ title, children }) => (
    <div className="border-b border-line py-5"><p className="mb-3 text-xs font-medium uppercase tracking-[0.18em]">{title}</p><div className="flex flex-wrap gap-2">{children}</div></div>
  );

  const filters = (
    <div>
      <Group title="Category">
        {categories.map((c) => <Chip key={c.id} active={f.category === c.slug} onClick={() => set('category', c.slug)}>{c.name}</Chip>)}
      </Group>
      <Group title="Size">
        {SIZES.map((s) => <Chip key={s} active={f.size === s} onClick={() => set('size', s)}>{s}</Chip>)}
      </Group>
      <Group title="Price">
        {PRICE_RANGES.map((p) => <Chip key={p.key} active={f.price === p.key} onClick={() => set('price', p.key)}>{p.label}</Chip>)}
        <form className="mt-2 flex w-full items-center gap-2" onSubmit={(e) => { e.preventDefault(); const n = new URLSearchParams(sp.toString()); n.delete('price'); const mi = e.target.min.value, ma = e.target.max.value; mi ? n.set('min', mi) : n.delete('min'); ma ? n.set('max', ma) : n.delete('max'); router.replace(`/shop?${n}`, { scroll: false }); }}>
          <input name="min" type="number" defaultValue={f.min} placeholder="Min ₹" className="input py-1.5" />
          <input name="max" type="number" defaultValue={f.max} placeholder="Max ₹" className="input py-1.5" />
          <button className="rounded-md bg-ink px-3 py-1.5 text-xs text-white">Go</button>
        </form>
      </Group>
      {colors.length > 0 && <Group title="Colour">{colors.map((c) => <Chip key={c} active={f.color === c} onClick={() => set('color', c)}>{c}</Chip>)}</Group>}
      {fabrics.length > 0 && <Group title="Fabric">{fabrics.map((c) => <Chip key={c} active={f.fabric === c} onClick={() => set('fabric', c)}>{c}</Chip>)}</Group>}
      <Group title="Availability"><Chip active={f.stock === 'in'} onClick={() => set('stock', 'in')}>In stock only</Chip></Group>
      {activeCount > 0 && <button onClick={clearAll} className="mt-4 text-sm underline">Clear all filters</button>}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">LD Boutique</p>
          <h1 className="mt-1 font-serif text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-muted">{list.length} styles</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowFilters(true)} className="a-btn-ghost lg:hidden">Filters{activeCount ? ` (${activeCount})` : ''}</button>
          <select value={f.sort} onChange={(e) => set('sort', e.target.value === 'new' ? '' : e.target.value)} className="input w-auto">
            <option value="new">Newest first</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </div>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto no-scrollbar">
        <Chip active={!f.category} onClick={() => set('category', '')}>All</Chip>
        {categories.map((c) => <Chip key={c.id} active={f.category === c.slug} onClick={() => set('category', c.slug)}>{c.name}</Chip>)}
        {Object.entries(TAGS).map(([k, v]) => <Chip key={k} active={f.tag === k} onClick={() => set('tag', k)}>{v}</Chip>)}
      </div>
      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">{filters}</aside>
        <div>
          {list.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line py-20 text-center">
              <p className="font-serif text-2xl">No styles match these filters</p>
              <button onClick={clearAll} className="btn-outline mt-5">Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
              {list.map((p) => <ProductCard key={p.id} p={p} rating={ratings[p.id]} />)}
            </div>
          )}
        </div>
      </div>
      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowFilters(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-ivory p-5">
            <div className="flex items-center justify-between"><p className="font-serif text-2xl">Filters</p><button onClick={() => setShowFilters(false)} className="text-2xl">×</button></div>
            {filters}
            <button onClick={() => setShowFilters(false)} className="btn-primary mt-5 w-full">Show {list.length} styles</button>
          </div>
        </div>
      )}
    </div>
  );
}
