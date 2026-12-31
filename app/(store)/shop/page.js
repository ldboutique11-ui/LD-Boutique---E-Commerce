import { Suspense } from 'react';
import ShopClient from './ShopClient';
import { getCategories, getProducts, getRatings } from '@/lib/catalog';

export const revalidate = 30;
export const metadata = { title: 'Shop' };

export default async function ShopPage() {
  const [products, categories, ratings] = await Promise.all([getProducts(), getCategories(), getRatings()]);
  return (
    <Suspense>
      <ShopClient products={products} categories={categories} ratings={ratings} />
    </Suspense>
  );
}
