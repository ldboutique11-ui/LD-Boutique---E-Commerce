import Link from 'next/link';
import { STORE } from '@/lib/store';
import { InstagramIcon, WhatsAppIcon } from './Icons';

export default function Footer({ categories = [] }) {
  return (
    <footer className="mt-20 bg-ink text-[#d9d1c9]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <img src="/logo.png" alt="LD Boutique" className="h-16 w-auto" />
          <p className="mt-3 text-sm leading-relaxed">{STORE.tagline}. Kurtis, kurta sets, dresses, tops and Indo-western styles – handpicked in Vadodara.</p>
          <div className="mt-5 flex gap-3">
            <a href={STORE.instagramUrl} target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 hover:bg-white/10"><InstagramIcon size={18} /></a>
            <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 hover:bg-white/10"><WhatsAppIcon size={18} /></a>
          </div>
        </div>
        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.2em] text-white">Shop</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/shop?tag=new" className="hover:text-white">New Arrivals</Link></li>
            <li><Link href="/shop?tag=trending" className="hover:text-white">Trending</Link></li>
            {categories.map((c) => <li key={c.id}><Link href={`/shop?category=${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.2em] text-white">Help</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/account" className="hover:text-white">Track my order</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact us</Link></li>
            <li><a href={`https://wa.me/${STORE.whatsapp}`} className="hover:text-white">Chat on WhatsApp</a></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.2em] text-white">Visit the store</p>
          <address className="text-sm not-italic leading-relaxed">
            {STORE.addressLines.map((l) => <span key={l} className="block">{l}</span>)}
          </address>
          <p className="mt-3 text-sm">+91 {STORE.phone} · +91 {STORE.phone2}</p>
          <p className="text-sm">{STORE.email}</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">© {new Date().getFullYear()} LD Boutique, Vadodara. All rights reserved.</div>
    </footer>
  );
}
