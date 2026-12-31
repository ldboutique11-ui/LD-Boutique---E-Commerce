import { NextResponse } from 'next/server';
import { rpc } from '@/lib/supabase';
import { sendMail, orderEmail, credentialsEmail, siteUrlFrom } from '@/lib/server';

// type: 'order' (order confirmation, optional login) | 'credentials' | 'test'
export async function POST(req) {
  const token = req.headers.get('x-admin-token');
  try {
    const body = await req.json();
    const settings = await rpc('admin_get_settings', { p_token: token });
    const site = siteUrlFrom(req);
    if (body.type === 'test') {
      const r = await sendMail(settings, { to: settings?.gmail?.email, subject: 'LD Boutique – test email', html: '<p>Gmail is connected to your LD Boutique website ✓</p>' });
      return NextResponse.json(r);
    }
    if (body.type === 'credentials') {
      const r = await sendMail(settings, { to: body.email, subject: 'Your LD Boutique login', html: credentialsEmail(body, site) });
      return NextResponse.json(r);
    }
    const o = await rpc('admin_get_order', { p_token: token, p_key: body.order_id });
    if (!o) throw new Error('Order not found');
    const r = await sendMail(settings, {
      to: o.email,
      subject: `Order ${o.order_no} confirmed – LD Boutique`,
      html: orderEmail(o, { username: body.username, password: body.password }, site),
    });
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
