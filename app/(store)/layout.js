import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import WhatsAppWidget from '@/components/WhatsAppWidget';
import { CartProvider } from '@/lib/cart';
import { getCategories } from '@/lib/catalog';

export const revalidate = 30;

export default async function StoreLayout({ children }) {
  const categories = await getCategories();
  return (
    <CartProvider>
      <Header categories={categories} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer categories={categories} />
      <CartDrawer />
      <WhatsAppWidget />
    </CartProvider>
  );
}
