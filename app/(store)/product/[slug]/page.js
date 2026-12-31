import { notFound } from 'next/navigation';
import Link from 'next/link';
import Gallery from './Gallery';
import BuyBox from './BuyBox';
import Reviews from './Reviews';
import Rail from '@/components/Rail';
import { getProduct, getProducts, getRatings, getReviews } from '@/lib/catalog';

export const revalidate = 30;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  return p ? { title: p.name, description: p.description?.slice(0, 150), openGraph: { images: p.images?.slice(0, 1) } } : {};
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const [reviews, all, ratings] = await Promise.all([getReviews(p.id), getProducts(), getRatings()]);
  const related = all.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 8);

  const details = [
    ['Category', p.categories?.name],
    ['Colour', p.color],
    ['Fabric', p.fabric],
    ['SKU', p.sku],
    ...(p.extra_details || []).map((d) => [d.label, d.value]),
  ].filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-5 text-xs text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> / <Link href="/shop" className="hover:text-ink">Shop</Link>
        {p.categories && <> / <Link href={`/shop?category=${p.categories.slug}`} className="hover:text-ink">{p.categories.name}</Link></>} / <span className="text-ink">{p.name}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <Gallery images={p.images || []} video={p.video_url} name={p.name} />
        <div>
          <BuyBox p={p} rating={ratings[p.id]} />
          <div className="mt-8 border-t border-line pt-6">
            <h2 className="mb-3 text-xs font-medium uppercase tracking-[0.2em]">Product details</h2>
            {p.description && <p className="mb-5 whitespace-pre-line text-[15px] leading-relaxed text-muted">{p.description}</p>}
            <dl className="grid grid-cols-[130px_1fr] gap-y-2.5 text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <Reviews productId={p.id} initial={reviews} images={p.images || []} name={p.name} />

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="section-title mb-8">You may also like</h2>
          <Rail products={related} ratings={ratings} />
        </section>
      )}
    </div>
  );
}
