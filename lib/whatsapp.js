import { inr } from './format';
import { STORE } from './store';

// Message the customer sends to the shop after placing an order
export function buildOrderMessage(order, customer) {
  const lines = [
    `🛍️ *New Order – ${STORE.name}*`,
    `Order No: ${order.order_no}`,
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`,
    customer.email ? `Email: ${customer.email}` : null,
    `Address: ${customer.address}`,
    '',
    '*Items*',
    ...order.items.map((it, i) => `${i + 1}. ${it.name} | Size: ${it.size} | Qty: ${it.qty} | ${inr(it.price * it.qty)}`),
    '',
    `*Total: ${inr(order.total)}*`,
  ].filter((l) => l !== null);
  return lines.join('\n');
}

export const waLink = (text, number = STORE.whatsapp) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

// Reads an order message in the format above (works without AI)
export function parseOrderMessage(text) {
  const get = (label) => {
    const m = text.match(new RegExp(`${label}\\s*[:\\-]\\s*(.+)`, 'i'));
    return m ? m[1].trim() : '';
  };
  const orderNo = (text.match(/\bLD\s?-?\d{4,}\b/i) || [''])[0].replace(/[\s-]/g, '').toUpperCase();
  const items = [];
  const re = /^\s*\d+\.\s*(.+?)\s*\|\s*Size\s*:\s*([A-Z0-9]+)\s*\|\s*Qty\s*:\s*(\d+)/gim;
  let m;
  while ((m = re.exec(text))) items.push({ name: m[1].trim(), size: m[2].toUpperCase(), qty: Number(m[3]) });
  return {
    order_no: orderNo,
    name: get('Name'),
    phone: get('Phone').replace(/\D/g, '').slice(-10),
    email: get('Email'),
    address: get('Address'),
    items,
  };
}
