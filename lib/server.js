import nodemailer from 'nodemailer';
import { rpc } from './supabase';
import { inr } from './format';
import { STORE } from './store';

export async function getSettingsInternal() {
  if (!process.env.APP_SECRET) return {};
  try {
    return (await rpc('internal_get_settings', { p_secret: process.env.APP_SECRET })) || {};
  } catch {
    return {};
  }
}

export async function sendMail(settings, { to, subject, html }) {
  const g = settings?.gmail || {};
  if (!g.enabled || !g.email || !g.app_password) return { sent: false, reason: 'Gmail is not connected' };
  if (!to) return { sent: false, reason: 'No customer email' };
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: g.email, pass: String(g.app_password).replace(/\s/g, '') },
  });
  await transporter.sendMail({ from: `"${g.sender_name || STORE.name}" <${g.email}>`, to, subject, html });
  return { sent: true };
}

const shell = (body, siteUrl) => `
<div style="background:#FBF7F2;padding:24px;font-family:Arial,sans-serif;color:#1F1A17">
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #E8DFD5;border-radius:12px;overflow:hidden">
    <div style="background:#7A1F3D;color:#fff;padding:20px 24px;font-family:Georgia,serif;font-size:24px;letter-spacing:1px">${STORE.name}</div>
    <div style="padding:24px">${body}</div>
    <div style="padding:16px 24px;background:#F4ECE3;font-size:12px;color:#6B625C">
      ${STORE.addressLines.join(', ')}<br/>WhatsApp: +91 ${STORE.phone} · Instagram: @${STORE.instagram}
      ${siteUrl ? `<br/><a href="${siteUrl}" style="color:#7A1F3D">${siteUrl.replace(/^https?:\/\//, '')}</a>` : ''}
    </div>
  </div>
</div>`;

export function orderEmail(order, creds, siteUrl) {
  const rows = order.items
    .map((it) => `<tr><td style="padding:6px 0">${it.name}<br/><span style="color:#6B625C;font-size:12px">Size ${it.size} × ${it.qty}</span></td><td style="text-align:right">${inr(it.price * it.qty)}</td></tr>`)
    .join('');
  const credBlock = creds?.password
    ? `<div style="margin-top:20px;padding:16px;background:#F6E7EC;border-radius:8px">
        <b>Your LD Boutique account</b><br/>Track your order any time at <a href="${siteUrl}/account" style="color:#7A1F3D">${(siteUrl || '').replace(/^https?:\/\//, '')}/account</a><br/>
        User ID: <b>${creds.username}</b><br/>Password: <b>${creds.password}</b></div>`
    : creds?.username
    ? `<p style="margin-top:16px">Track this order at <a href="${siteUrl}/account" style="color:#7A1F3D">My Orders</a> with your user ID <b>${creds.username}</b>.</p>`
    : '';
  return shell(
    `<h2 style="font-family:Georgia,serif;margin:0 0 8px">Thank you for your order!</h2>
     <p>Hi ${order.customer_name || ''}, we have received your order <b>${order.order_no}</b>. Our team will confirm it on WhatsApp shortly.</p>
     <table style="width:100%;border-collapse:collapse;margin-top:12px;font-size:14px">${rows}
       <tr><td style="padding-top:10px;border-top:1px solid #E8DFD5"><b>Total</b></td><td style="text-align:right;padding-top:10px;border-top:1px solid #E8DFD5"><b>${inr(order.total)}</b></td></tr></table>
     <p style="font-size:13px;color:#6B625C">Delivery address: ${order.address || ''}</p>${credBlock}`,
    siteUrl
  );
}

export function credentialsEmail(c, siteUrl) {
  return shell(
    `<h2 style="font-family:Georgia,serif;margin:0 0 8px">Your LD Boutique login</h2>
     <p>Hi ${c.name || ''}, use these details to see your orders and their status.</p>
     <div style="padding:16px;background:#F6E7EC;border-radius:8px">User ID: <b>${c.username}</b><br/>Password: <b>${c.password}</b></div>
     <p><a href="${siteUrl}/account" style="color:#7A1F3D">Login to My Orders</a></p>`,
    siteUrl
  );
}

export const siteUrlFrom = (req) => {
  const h = req.headers;
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || 'https';
  return host ? `${proto}://${host}` : '';
};
