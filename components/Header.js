'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import { STORE } from '@/lib/store';
import { BagIcon, UserIcon, SearchIcon, InstagramIcon } from './Icons';

export default function Header({ categories = [] }) {
  const { count, setDrawer } = useCart();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const router = useRouter();
  const search = (e) => {
    e.preventDefault();
    setOpen(false);
    router.push(`/shop${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur">
      <div className="overflow-hidden bg-brand text-[12px] tracking-wide text-white">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap py-1.5">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex gap-12">
              <span>✦ New festive arrivals every week</span>
              <span>✦ Order on WhatsApp: +91 {STORE.phone}</span>
              <span>✦ Visit our store at Tarsali, Vadodara</span>
              <span>✦ Sizes XS to 3XL</span>
              <span>✦ Follow @{STORE.instagram} for daily new looks</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 md:py-4">
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <Link href="/" className="flex flex-col leading-none">
          <span className="font-serif text-[28px] font-semibold tracking-[0.08em] text-brand md:text-[32px]">LD Boutique</span>
          <span className="hidden text-[10px] uppercase tracking-[0.35em] text-muted md:block">Vadodara · Since day one</span>
        </Link>
        <nav className="ml-8 hidden items-center gap-6 text-[14px] md:flex">
          <Link href="/shop?tag=new" className="hover:text-brand">New Arrivals</Link>
          {categories.slice(0, 4).map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="hover:text-brand">{c.name}</Link>
          ))}
          <Link href="/contact" className="hover:text-brand">Contact</Link>
        </nav>
        <form onSubmit={search} className="ml-auto hidden items-center rounded-full border border-line bg-white px-3 lg:flex">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search kurtis, dresses…" className="w-48 bg-transparent py-2 text-sm outline-none" />
          <button aria-label="Search" className="text-muted"><SearchIcon size={18} /></button>
        </form>
        <div className="ml-auto flex items-center gap-4 lg:ml-2">
          <Link href="/shop" className="lg:hidden" aria-label="Search"><SearchIcon /></Link>
          <a href={STORE.instagramUrl} target="_blank" rel="noreferrer" className="hidden hover:text-brand sm:block" aria-label="Instagram"><InstagramIcon /></a>
          <Link href="/account" className="hover:text-brand" aria-label="My orders"><UserIcon /></Link>
          <button onClick={() => setDrawer(true)} className="relative hover:text-brand" aria-label="Cart">
            <BagIcon />
            {count > 0 && <span className="absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] text-white">{count}</span>}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-ivory px-4 pb-4 md:hidden">
          <form onSubmit={search} className="my-3 flex items-center rounded-full border border-line bg-white px-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-full bg-transparent py-2 text-sm outline-none" />
            <SearchIcon size={18} />
          </form>
          {[{ href: '/shop?tag=new', name: 'New Arrivals' }, { href: '/shop', name: 'Shop All' }, ...categories.map((c) => ({ href: `/shop?category=${c.slug}`, name: c.name })), { href: '/account', name: 'My Orders' }, { href: '/contact', name: 'Contact Us' }].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-line py-3 text-[15px]">{l.name}</Link>
          ))}
        </div>
      )}
    </header>
  );
}
