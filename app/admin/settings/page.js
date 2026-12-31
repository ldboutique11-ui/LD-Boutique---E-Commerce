'use client';
import { useEffect, useState } from 'react';
import { arpc, apiPost } from '@/lib/admin';
import { supabase } from '@/lib/supabase';
import PageHead from '@/components/admin/PageHead';

function Section({ title, sub, status, children, onSave, saving, extra }) {
  return (
    <div className="card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-medium">{title}</p>{sub && <p className="text-xs text-muted">{sub}</p>}</div>
        {status}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {onSave && <button onClick={onSave} disabled={saving} className="a-btn">{saving ? 'Saving…' : 'Save'}</button>}
        {extra}
      </div>
    </div>
  );
}

const Badge = ({ on, onText = 'Connected', offText = 'Not connected' }) => (
  <span className={`pill ${on ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{on ? onText : offText}</span>
);

export default function Settings() {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState('');
  const [msg, setMsg] = useState({});
  const [cats, setCats] = useState([]);
  const [newCat, setNewCat] = useState('');
  const [pw, setPw] = useState({ old: '', n: '' });

  useEffect(() => {
    arpc('admin_get_settings').then((v) => setS({ store_info: {}, openai: {}, gmail: {}, whatsapp: {}, ...v }));
    loadCats();
  }, []);
  const loadCats = () => supabase.from('categories').select('*').order('sort').then(({ data }) => setCats(data || []));
  if (!s) return <p className="text-muted">Loading…</p>;

  const upd = (k, field, v) => setS({ ...s, [k]: { ...s[k], [field]: v } });
  const save = async (k) => {
    setSaving(k); setMsg({ ...msg, [k]: '' });
    try { await arpc('admin_save_setting', { p_key: k, p_value: s[k] }); setMsg({ ...msg, [k]: 'Saved ✓' }); } catch (e) { setMsg({ ...msg, [k]: e.message }); }
    setSaving('');
  };
  const inp = (k, field, label, props = {}) => (
    <div className={props.full ? 'sm:col-span-2' : ''}><label className="label">{label}</label>
      <input value={s[k]?.[field] || ''} onChange={(e) => upd(k, field, e.target.value)} className="input" {...props} full={undefined} /></div>
  );
  const toggle = (k, label) => (
    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={!!s[k]?.enabled} onChange={() => upd(k, 'enabled', !s[k]?.enabled)} /> {label}</label>
  );

  const testMail = async () => {
    setMsg({ ...msg, gmail: 'Saving and sending test email…' });
    try {
      await arpc('admin_save_setting', { p_key: 'gmail', p_value: s.gmail });
      const r = await apiPost('/api/admin/email', { type: 'test' });
      setMsg({ ...msg, gmail: r.sent ? `Test email sent to ${s.gmail.email} ✓` : r.reason });
    } catch (e) { setMsg({ ...msg, gmail: e.message }); }
  };

  return (
    <div className="space-y-5">
      <PageHead title="Settings & Integrations" sub="Connect Gmail, OpenAI and WhatsApp, manage categories and your admin password" />

      <Section title="Gmail – order confirmation emails" sub="Customers get an order confirmation (with their login) from your Gmail when they order."
        status={<Badge on={s.gmail.enabled && s.gmail.email && s.gmail.app_password} />}
        onSave={() => save('gmail')} saving={saving === 'gmail'}
        extra={<><button onClick={testMail} className="a-btn-ghost">Send test email</button><span className="text-sm text-muted">{msg.gmail}</span></>}>
        {inp('gmail', 'email', 'Gmail address', { type: 'email', placeholder: 'ldboutique11@gmail.com' })}
        {inp('gmail', 'sender_name', 'Sender name', { placeholder: 'LD Boutique' })}
        {inp('gmail', 'app_password', 'Gmail app password', { type: 'password', placeholder: '16-letter app password', full: true })}
        <p className="text-xs text-muted sm:col-span-2">Create an app password at myaccount.google.com → Security → 2-Step Verification → App passwords. Your normal Gmail password will not work.</p>
        {toggle('gmail', 'Send emails automatically')}
      </Section>

      <Section title="OpenAI (ChatGPT) – read WhatsApp orders" sub="Used on the WhatsApp Order Import page to read free-text order messages."
        status={<Badge on={!!s.openai.api_key} />}
        onSave={() => save('openai')} saving={saving === 'openai'} extra={<span className="text-sm text-muted">{msg.openai}</span>}>
        {inp('openai', 'api_key', 'OpenAI API key', { type: 'password', placeholder: 'sk-…', full: true })}
        <div><label className="label">Model</label>
          <select value={s.openai.model || 'gpt-4o-mini'} onChange={(e) => upd('openai', 'model', e.target.value)} className="input">
            <option value="gpt-4o-mini">gpt-4o-mini (fast, low cost)</option><option value="gpt-4o">gpt-4o</option><option value="gpt-4.1-mini">gpt-4.1-mini</option><option value="gpt-4.1">gpt-4.1</option>
          </select>
        </div>
      </Section>

      <Section title="WhatsApp Business (Cloud API)" sub="Save your Meta details now. Automatic WhatsApp messages to customers will use these once switched on in a later stage."
        status={<Badge on={!!(s.whatsapp.access_token && s.whatsapp.phone_number_id)} onText="Details saved" offText="Not set up" />}
        onSave={() => save('whatsapp')} saving={saving === 'whatsapp'} extra={<span className="text-sm text-muted">{msg.whatsapp}</span>}>
        {inp('whatsapp', 'business_account_id', 'WhatsApp Business Account ID')}
        {inp('whatsapp', 'phone_number_id', 'Phone number ID')}
        {inp('whatsapp', 'access_token', 'Permanent access token', { type: 'password', full: true })}
        {inp('whatsapp', 'order_number', 'Number that receives orders', { placeholder: '919978442998' })}
      </Section>

      <Section title="Store details (shown on bills)" onSave={() => save('store_info')} saving={saving === 'store_info'} extra={<span className="text-sm text-muted">{msg.store_info}</span>}>
        {inp('store_info', 'gstin', 'GSTIN (optional)')}
        {inp('store_info', 'invoice_note', 'Note at the bottom of bills', { placeholder: 'Thank you for shopping with us!' })}
      </Section>

      <div className="card">
        <p className="mb-1 font-medium">Categories</p>
        <p className="mb-4 text-xs text-muted">These appear in the website menu and filters.</p>
        <div className="space-y-2">
          {cats.map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              <input defaultValue={c.name} onBlur={async (e) => { if (e.target.value !== c.name) { await arpc('admin_upsert_category', { p: { ...c, name: e.target.value, slug: '' } }); loadCats(); } }} className="input max-w-xs" />
              <input type="number" defaultValue={c.sort} title="Order" onBlur={async (e) => { await arpc('admin_upsert_category', { p: { ...c, sort: e.target.value } }); loadCats(); }} className="input w-20" />
              <button onClick={async () => { if (confirm(`Delete category "${c.name}"? Products stay but lose this category.`)) { await arpc('admin_delete_category', { p_id: c.id }); loadCats(); } }} className="px-2 text-sm text-red-700">Delete</button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name" className="input max-w-xs" />
          <button onClick={async () => { if (newCat) { await arpc('admin_upsert_category', { p: { name: newCat, sort: cats.length + 1 } }); setNewCat(''); loadCats(); } }} className="a-btn">Add</button>
        </div>
      </div>

      <div className="card">
        <p className="mb-4 font-medium">Change admin password</p>
        <div className="flex flex-wrap gap-2">
          <input type="password" placeholder="Current password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} className="input max-w-xs" autoComplete="current-password" />
          <input type="password" placeholder="New password" value={pw.n} onChange={(e) => setPw({ ...pw, n: e.target.value })} className="input max-w-xs" autoComplete="new-password" />
          <button onClick={async () => { try { await arpc('admin_change_password', { p_old: pw.old, p_new: pw.n }); setMsg({ ...msg, pw: 'Password changed ✓' }); setPw({ old: '', n: '' }); } catch (e) { setMsg({ ...msg, pw: e.message }); } }} className="a-btn">Change</button>
        </div>
        {msg.pw && <p className="mt-2 text-sm text-muted">{msg.pw}</p>}
      </div>
    </div>
  );
}
