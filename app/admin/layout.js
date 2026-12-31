'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { rpc } from '@/lib/supabase';
import { getToken, setToken } from '@/lib/admin';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: '◧' },
  { href: '/admin/orders', label: 'Orders', icon: '☰' },
  { href: '/admin/orders/import', label: 'WhatsApp Order Import', icon: '✆' },
  { href: '/admin/orders/new', label: 'New Offline Order', icon: '＋' },
  { href: '/admin/products', label: 'Products', icon: '◈' },
  { href: '/admin/inventory', label: 'Stock / Inventory', icon: '▤' },
  { href: '/admin/reviews', label: 'Ratings & Reviews', icon: '★' },
  { href: '/admin/customers', label: 'Customers', icon: '◉' },
  { href: '/admin/analytics', label: 'Analysis', icon: '↗' },
  { href: '/admin/accounting', label: 'Accounting & Bills', icon: '₹' },
  { href: '/admin/settings', label: 'Settings & Integrations', icon: '⚙' },
];

export default function AdminLayout({ children }) {
  const path = usePathname();
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [menu, setMenu] = useState(false);
  const isLogin = path === '/admin/login';
  const isPrint = path.startsWith('/admin/invoice');

  useEffect(() => {
    if (isLogin) { setOk(true); return; }
    const t = getToken();
    if (!t) { router.replace('/admin/login'); return; }
    rpc('admin_check', { p_token: t }).then((v) => (v ? setOk(true) : (setToken(null), router.replace('/admin/login')))).catch(() => router.replace('/admin/login'));
  }, [path]); // eslint-disable-line

  if (!ok) return <div className="flex min-h-screen items-center justify-center text-muted">Loading…</div>;
  if (isLogin || isPrint) return children;

  const logout = async () => { try { await rpc('admin_logout', { p_token: getToken() }); } catch {} setToken(null); router.replace('/admin/login'); };
  const active = (h) => (h === '/admin' ? path === '/admin' : path === h || (path.startsWith(h + '/') && !NAV.some((n) => n.href !== h && path.startsWith(n.href) && n.href.length > h.length)));

  return (
    <div className="min-h-screen bg-[#F7F4F0]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col border-r border-line bg-white transition md:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="border-b border-line px-5 py-5">
          <img src="/logo.png" alt="LD Boutique" className="h-12 w-auto" />
          <p className="mt-1 text-[11px] uppercase tracking-[0.25em] text-muted">Admin panel</p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)} className={`flex items-center gap-3 rounded-md px-3 py-2 text-[14px] ${active(n.href) ? 'bg-brand text-white' : 'text-ink hover:bg-cream'}`}>
              <span className="w-4 text-center">{n.icon}</span>{n.label}
            </Link>
          ))}
        </nav>
        <div className="shrink-0 border-t border-line p-3">
          <Link href="/" target="_blank" className="block rounded-md px-3 py-2 text-sm hover:bg-cream">View website ↗</Link>
          <button onClick={logout} className="w-full rounded-md px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50">Logout</button>
        </div>
      </aside>
      {menu && <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setMenu(false)} />}
      <div className="md:pl-64">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur md:px-8">
          <button onClick={() => setMenu(true)} className="text-xl md:hidden" aria-label="Menu">☰</button>
          <span className="font-serif text-xl text-brand md:hidden">LD Admin</span>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/admin/orders/import" className="a-btn-ghost hidden sm:inline-flex">✆ WhatsApp import</Link>
            <Link href="/admin/settings" className={`a-btn ${path === '/admin/settings' ? 'bg-brand-dark' : ''}`}>⚙ Settings & Integrations</Link>
          </div>
        </div>
        <div className="mx-auto max-w-7xl p-4 md:p-8">{children}</div>
      </div>
    </div>
  );
}
