'use client';
import { useEffect, useState } from 'react';
import { arpc, apiPost, STATUS_STYLE } from '@/lib/admin';
import { parseOrderMessage } from '@/lib/whatsapp';
import { inr } from '@/lib/format';
import { statusLabel } from '@/lib/store';
import PageHead from '@/components/admin/PageHead';
import OrderForm from '@/components/admin/OrderForm';
import OrderPanel from '@/components/admin/OrderPanel';

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export default function ImportOrder() {
  const [text, setText] = useState('');
  const [products, setProducts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [found, setFound] = useState(null);   // existing online order
  const [draft, setDraft] = useState(null);   // new order from free text
  const [via, setVia] = useState('');
  const [panel, setPanel] = useState(false);

  useEffect(() => { arpc('admin_list_products').then(setProducts); }, []);

  const matchProduct = (name) => {
    const n = norm(name);
    return products.find((p) => norm(p.name) === n) || products.find((p) => norm(p.name).includes(n) || n.includes(norm(p.name)));
  };

  const read = async () => {
    setErr(''); setFound(null); setDraft(null); setBusy(true);
    try {
      const parsed = parseOrderMessage(text);
      if (parsed.order_no) {
        const o = await arpc('admin_get_order', { p_key: parsed.order_no });
        if (o) { setFound(o); setVia('Order number found in the message'); setBusy(false); return; }
      }
      let d = null;
      try {
        const ai = await apiPost('/api/admin/parse-order', { text });
        d = ai.order; setVia('Read with AI (OpenAI)');
      } catch (e) {
        if (!parsed.items.length) throw new Error(`${e.message}. Without AI, the message must be in the website's order format.`);
        d = { ...parsed, items: parsed.items.map((it) => { const p = matchProduct(it.name); return { product_id: p?.id || '', size: it.size, qty: it.qty, price: p ? Number(p.price) : '', hint: it.name }; }) };
        setVia('Read from the website order format');
      }
      setDraft({ ...d, items: (d.items || []).map((i) => ({ product_id: i.product_id || '', size: i.size || '', qty: i.qty || 1, price: i.price ?? (products.find((p) => p.id === i.product_id)?.price || ''), hint: i.hint || i.name })) });
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div>
      <PageHead title="WhatsApp order import" sub="Paste the order message you got on WhatsApp – it gets booked and stock is deducted" />
      <div className="card">
        <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} className="input font-mono text-[13px]" placeholder={'Paste the WhatsApp message here…\n\ne.g.\n🛍️ New Order – LD Boutique\nOrder No: LD1042\nName: …\n\nor any free-text message like:\n"Hi, I want the maroon kurta set in M size and the denim dress in L. Riya Shah 98250xxxxx, Alkapuri Vadodara"'} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button disabled={busy || !text.trim()} onClick={read} className="a-btn">{busy ? 'Reading…' : 'Read order'}</button>
          {via && <span className="text-xs text-muted">{via}</span>}
          {err && <span className="text-sm text-red-700">{err}</span>}
        </div>
      </div>

      {found && (
        <div className="card mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold">Order {found.order_no} · {inr(found.total)}</p>
              <p className="text-sm text-muted">{found.customer_name} · {found.phone}</p>
            </div>
            <span className={`pill ${STATUS_STYLE[found.status]}`}>{statusLabel(found.status)}</span>
          </div>
          <ul className="mt-3 text-sm">{found.items.map((i, k) => <li key={k}>• {i.name} – {i.size} × {i.qty}</li>)}</ul>
          {found.stock_deducted ? (
            <p className="mt-4 text-sm text-emerald-700">This order is already booked (stock deducted, bill {found.invoice_no}).</p>
          ) : (
            <button disabled={busy} onClick={async () => { setBusy(true); try { setFound(await arpc('admin_confirm_order', { p_id: found.id })); } catch (e) { setErr(e.message); } setBusy(false); }} className="a-btn mt-4">Book order & deduct stock</button>
          )}
          <button onClick={() => setPanel(true)} className="a-btn-ghost ml-2 mt-4">Open order</button>
          {panel && <OrderPanel order={found} onClose={() => setPanel(false)} onChange={setFound} />}
        </div>
      )}

      {draft && (
        <div className="mt-5">
          <p className="mb-3 text-sm text-muted">Check the details below, fix anything the message didn't make clear, then book.</p>
          <OrderForm source="whatsapp" initial={draft} products={products} />
        </div>
      )}
    </div>
  );
}
