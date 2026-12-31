'use client';
import { useEffect, useState } from 'react';
import { arpc, apiPost } from '@/lib/admin';
import { inr, fmtDate } from '@/lib/format';
import PageHead from '@/components/admin/PageHead';

export default function Customers() {
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [creds, setCreds] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { arpc('admin_list_customers').then(setList); }, []);
  if (!list) return <p className="text-muted">Loading…</p>;
  const shown = list.filter((c) => !q || `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(q.toLowerCase()));

  const reset = async (c) => {
    if (!confirm(`Create a new password for ${c.name}? The old one will stop working.`)) return;
    setMsg(''); setCreds(await arpc('admin_reset_customer_password', { p_id: c.id }));
  };
  const email = async () => {
    setMsg('Sending…');
    try { const r = await apiPost('/api/admin/email', { type: 'credentials', ...creds }); setMsg(r.sent ? 'Email sent ✓' : r.reason); } catch (e) { setMsg(e.message); }
  };

  return (
    <div>
      <PageHead title="Customers" sub="Accounts are created automatically when someone orders. User ID = mobile number.">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="input w-64 py-2" />
      </PageHead>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>Customer</th><th>User ID</th><th>Email</th><th>Orders</th><th>Spent</th><th>Since</th><th></th></tr></thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">{c.name}<p className="max-w-[220px] text-xs font-normal text-muted">{c.address}</p></td>
                <td className="font-mono">{c.username}</td>
                <td>{c.email || '—'}</td>
                <td>{c.orders}</td>
                <td>{inr(c.spent)}</td>
                <td className="text-muted">{fmtDate(c.created_at)}</td>
                <td><button onClick={() => reset(c)} className="a-btn-ghost py-1 text-xs">New password</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {creds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="card w-full max-w-sm">
            <p className="font-medium">New login for {creds.name}</p>
            <div className="mt-3 rounded-md bg-cream p-3 font-mono text-sm">User ID: {creds.username}<br />Password: {creds.password}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="a-btn" target="_blank" rel="noreferrer" href={`https://wa.me/91${creds.phone}?text=${encodeURIComponent(`Hi ${creds.name}, your LD Boutique login to track orders:\nUser ID: ${creds.username}\nPassword: ${creds.password}`)}`}>Send on WhatsApp</a>
              {creds.email && <button onClick={email} className="a-btn-ghost">Email it</button>}
              <button onClick={() => setCreds(null)} className="a-btn-ghost">Close</button>
            </div>
            {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
