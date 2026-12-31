import { NextResponse } from 'next/server';
import { rpc } from '@/lib/supabase';

// Reads a free-text WhatsApp order with OpenAI and matches it to catalogue products
export async function POST(req) {
  const token = req.headers.get('x-admin-token');
  try {
    const { text } = await req.json();
    const settings = await rpc('admin_get_settings', { p_token: token });
    const ai = settings?.openai || {};
    if (!ai.api_key) return NextResponse.json({ error: 'OpenAI key is not added in Settings → Integrations' }, { status: 400 });
    const products = await rpc('admin_list_products', { p_token: token });
    const catalogue = products.map((p) => ({ id: p.id, name: p.name, color: p.color, price: Number(p.price), sizes: Object.keys(p.sizes || {}) }));

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.api_key}` },
      body: JSON.stringify({
        model: ai.model || 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You read customer order messages for LD Boutique, an Indian women\'s clothing store. Messages may be in English, Gujarati, Hindi or a mix. ' +
              'Return JSON: {"name":string,"phone":string (10 digits),"email":string,"address":string,"notes":string,"items":[{"product_id":string|null,"name":string,"size":string,"qty":number}]}. ' +
              'Match each item to the closest product in the catalogue and copy its id; use null if nothing matches. Sizes must be one of XS,S,M,L,XL,XXL,3XL. Use "" for anything not in the message. Never invent details.\n\nCatalogue:\n' +
              JSON.stringify(catalogue),
          },
          { role: 'user', content: String(text || '').slice(0, 6000) },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || 'OpenAI request failed');
    const order = JSON.parse(data.choices?.[0]?.message?.content || '{}');
    const ids = new Set(products.map((p) => p.id));
    order.items = (order.items || []).map((i) => ({ ...i, product_id: ids.has(i.product_id) ? i.product_id : '', hint: i.name }));
    order.phone = String(order.phone || '').replace(/\D/g, '').slice(-10);
    return NextResponse.json({ order });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
