'use client';
import PageHead from '@/components/admin/PageHead';
import OrderForm from '@/components/admin/OrderForm';

export default function NewOrder() {
  return (
    <div>
      <PageHead title="New offline order" sub="For sales at the store – stock is deducted right away and a bill is generated" />
      <OrderForm source="offline" />
    </div>
  );
}
