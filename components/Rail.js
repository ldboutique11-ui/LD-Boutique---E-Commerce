'use client';
import { useEffect, useRef } from 'react';
import ProductCard from './ProductCard';

// Horizontal product channel with arrows; `auto` makes it slide on its own
export default function Rail({ products, ratings = {}, auto = false }) {
  const ref = useRef(null);
  const scroll = (dir) => {
    const el = ref.current;
    if (!el) return;
    const w = el.firstChild ? el.firstChild.getBoundingClientRect().width + 20 : 260;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 5;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else el.scrollBy({ left: dir * w, behavior: 'smooth' });
  };
  useEffect(() => {
    if (!auto) return;
    let paused = false;
    const el = ref.current;
    const on = () => (paused = true), off = () => (paused = false);
    el?.addEventListener('mouseenter', on); el?.addEventListener('mouseleave', off);
    el?.addEventListener('touchstart', on, { passive: true });
    const t = setInterval(() => !paused && scroll(1), 3500);
    return () => { clearInterval(t); el?.removeEventListener('mouseenter', on); el?.removeEventListener('mouseleave', off); };
  }, [auto]);

  if (!products.length) return null;
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar flex snap-x gap-5 overflow-x-auto scroll-smooth pb-2">
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]"><ProductCard p={p} rating={ratings[p.id]} /></div>
        ))}
      </div>
      <button onClick={() => scroll(-1)} className="absolute -left-3 top-[38%] hidden h-10 w-10 items-center justify-center rounded-full bg-white shadow-md md:flex" aria-label="Previous">‹</button>
      <button onClick={() => scroll(1)} className="absolute -right-3 top-[38%] hidden h-10 w-10 items-center justify-center rounded-full bg-white shadow-md md:flex" aria-label="Next">›</button>
    </div>
  );
}
