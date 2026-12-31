'use client';
import { useEffect, useState } from 'react';
import { rpc } from '@/lib/supabase';
import { inr, fmtDate, fmtDateTime } from '@/lib/format';
import { ORDER_STATUSES, STORE } from '@/lib/store';
import ProductImage from '@/components/ProductImage';

export default function Account() {
  const [token, setToken] = useState(null);
  const [data, setData] = useState(null);
  const [f, setF] = useState({ u: '', p: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (t) => {
    try { setData(await rpc('customer_orders', { p_token: t })); }
    catch (e) { localStorage.removeItem('ld_cust'); setToken(null); setErr(e.message); }
  };
  useEffect(() => { const t = localStorage.getItem('ld_cust'); if (t) { setToken(t); load(t); } }, []);

  const login = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await rpc('customer_login', { p_username: f.u.trim(), p_password: f.p });
      localStorage.setItem('ld_cust', r.token); setToken(r.token); await load(r.token);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const logout = () => { localStorage.removeItem('ld_cust'); setToken(null); setData(null); };

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="text-center font-serif text-4xl">My Orders</h1>
        <p className="mt-2 text-center text-sm text-muted">Login with the user ID and password you received after placing your order.</p>
        <form onSubmit={login} className="mt-8 space-y-4 rounded-xl border border-line bg-white p-6">
          <div><label className="label">User ID (mobile number)</label><input required value={f.u} onChange={(e) => setF({ ...f, u: e.target.value })} className="input" autoComplete="username" /></div>
          <div><label className="label">Password</label><input required type="password" value={f.p} onChange={(e) => setF({ ...f, p: e.target.value })} className="input" autoComplete="current-password" /></div>
          {err && <p className="text-sm text-brand">{err}</p>}
          <button disabled={busy} className="btn-primary w-full">{busy ? 'Logging in…' : 'Login'}</button>
          <p className="text-center text-xs text-muted">Your account is created automatically with your first order. Forgot password? <a className="underline" href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent('Hi, I need my LD Boutique login details.')}`}>Ask us on WhatsApp</a></p>
        </form>
      </div>
    );
  }

  if (!data) return <p className="py-20 text-center text-muted">Loading…</p>;
  const steps = ORDER_STATUSES;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Welcome back</p><h1 className="font-serif text-4xl">{data.customer?.name}</h1></div>
        <button onClick={logout} className="text-sm underline">Logout</button>
      </div>
      {data.orders.length === 0 && <p className="mt-10 text-muted">No orders yet.</p>}
      <div className="mt-8 space-y-6">
        {data.orders.map((o) => {
          const idx = steps.findIndex((s) => s.key === o.status);
          const at = (k) => (o.status_history || []).filter((h) => h.status === k).slice(-1)[0]?.at;
          return (
            <div key={o.order_no} className="rounded-xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="font-medium">Order {o.order_no}</p><p className="text-xs text-muted">Placed on {fmtDate(o.created_at)} · {inr(o.total)}</p></div>
                {o.status === 'cancelled'
                  ? <span className="pill bg-red-50 text-red-700">Cancelled</span>
                  : <span className="pill bg-brand-light text-brand">{steps[idx]?.label}</span>}
              </div>
              {o.status !== 'cancelled' && (
                <ol className="mt-6 grid grid-cols-5 gap-1">
                  {steps.map((s, i) => (
                    <li key={s.key} className="text-center">
                      <div className="relative flex items-center justify-center">
                        {i > 0 && <span className={`absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2 ${i <= idx ? 'bg-brand' : 'bg-line'}`} />}
                        <span className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs ${i <= idx ? 'bg-brand text-white' : 'bg-cream text-muted'}`}>{i <= idx ? '✓' : i + 1}</span>
                      </div>
                      <p className={`mt-2 text-[11px] leading-tight ${i <= idx ? 'text-ink' : 'text-muted'}`}>{s.short}</p>
                      {at(s.key) && <p className="text-[10px] text-muted">{fmtDate(at(s.key))}</p>}
                    </li>
                  ))}
                </ol>
              )}
              {(o.courier_name || o.tracking_no) && (
                <p className="mt-4 rounded-md bg-cream p-3 text-sm">Courier: <b>{o.courier_name || '-'}</b>{o.tracking_no && <> · Tracking no: <b>{o.tracking_no}</b></>}</p>
              )}
              <div className="mt-5 space-y-2 border-t border-line pt-4">
                {o.items.map((it, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-cream"><ProductImage src={it.image} alt={it.name} /></div>
                    <span className="flex-1">{it.name} <span className="text-muted">· Size {it.size} × {it.qty}</span></span>
                    <span>{inr(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>
              {o.status_history?.length > 0 && <p className="mt-3 text-[11px] text-muted">Last update: {fmtDateTime(o.status_history[o.status_history.length - 1].at)}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
