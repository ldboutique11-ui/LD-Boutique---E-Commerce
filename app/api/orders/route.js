import { NextResponse } from 'next/server';
import { rpc } from '@/lib/supabase';
import { getSettingsInternal, sendMail, orderEmail, siteUrlFrom } from '@/lib/server';

export async function POST(req) {
  try {
    const body = await req.json();
    const order = await rpc('place_order', {
      p: {
        name: String(body.name || '').trim(),
        phone: String(body.phone || ''),
        email: String(body.email || '').trim(),
        address: String(body.address || '').trim(),
        items: (body.items || []).map((i) => ({ product_id: i.product_id, size: i.size, qty: Number(i.qty) || 1 })),
      },
    });
    let email = { sent: false };
    if (body.email) {
      try {
        const settings = await getSettingsInternal();
        email = await sendMail(settings, {
          to: body.email,
          subject: `Order ${order.order_no} received – LD Boutique`,
          html: orderEmail({ ...order, customer_name: body.name, address: body.address }, { username: order.username, password: order.password }, siteUrlFrom(req)),
        });
      } catch (e) {
        email = { sent: false, reason: e.message };
      }
    }
    return NextResponse.json({ ...order, email_sent: email.sent });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
