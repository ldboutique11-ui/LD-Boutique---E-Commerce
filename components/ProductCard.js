import Link from 'next/link';
import ProductImage from './ProductImage';
import Stars from './Stars';
import { inr, discountPct, totalStock } from '@/lib/format';

export default function ProductCard({ p, rating }) {
  const off = discountPct(p.price, p.mrp);
  const out = totalStock(p.sizes) === 0;
  const isNew = p.tags?.includes('new');
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[3/5] overflow-hidden rounded-lg bg-cream">
        <ProductImage src={p.images?.[0]} alt={p.name} className="transition duration-700 group-hover:scale-[1.04]" />
        {p.images?.[1] && (
          <img src={p.images[1]} alt="" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100" style={{ objectPosition: '50% 18%' }} />
        )}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {isNew && <span className="rounded-sm bg-ink px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">New</span>}
          {off > 0 && !out && <span className="rounded-sm bg-brand px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">{off}% off</span>}
        </div>
        {p.video_url && (
          <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-brand shadow" title="Has video">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
        )}
        {out && (
          <div className="absolute inset-x-0 bottom-0 bg-white/90 py-2 text-center text-xs font-medium uppercase tracking-wider text-muted">
            Not available in stock
          </div>
        )}
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <p className="text-[11px] uppercase tracking-[0.15em] text-muted">{p.categories?.name || ''}</p>
        <h3 className="line-clamp-1 text-[15px] text-ink group-hover:text-brand">{p.name}</h3>
        {rating?.count ? (
          <div className="flex items-center gap-1 text-xs text-muted"><Stars value={rating.avg} size={12} /> ({rating.count})</div>
        ) : null}
        <div className="flex items-baseline gap-2">
          <span className="font-medium text-ink">{inr(p.price)}</span>
          {off > 0 && <span className="text-sm text-muted line-through">{inr(p.mrp)}</span>}
        </div>
      </div>
    </Link>
  );
}
