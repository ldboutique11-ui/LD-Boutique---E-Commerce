'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { rpc } from '@/lib/supabase';
import { setToken } from '@/lib/admin';

export default function AdminLogin() {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { setToken(await rpc('admin_login', { p_username: u.trim(), p_password: p })); router.replace('/admin'); }
    catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-sm">
        <img src="/logo-dark.jpg" alt="LD Boutique" className="mx-auto mb-2 h-24 w-auto rounded-lg" />
        <p className="mb-6 text-center text-xs uppercase tracking-[0.25em] text-muted">Admin login</p>
        <label className="label">Admin ID</label>
        <input value={u} onChange={(e) => setU(e.target.value)} className="input mb-4" autoComplete="username" required />
        <label className="label">Password</label>
        <input type="password" value={p} onChange={(e) => setP(e.target.value)} className="input mb-4" autoComplete="current-password" required />
        {err && <p className="mb-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="a-btn w-full py-2.5">{busy ? 'Signing in…' : 'Login'}</button>
      </form>
    </div>
  );
}
