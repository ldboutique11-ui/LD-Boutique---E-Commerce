import Link from 'next/link';
import Rail from '@/components/Rail';
import ProductImage from '@/components/ProductImage';
import Stars from '@/components/Stars';
import ShareButton from '@/components/ShareButton';
import { getCategories, getProducts, getRatings } from '@/lib/catalog';
import { supabase } from '@/lib/supabase';
import { STORE } from '@/lib/store';
import { InstagramIcon, WhatsAppIcon } from '@/components/Icons';

export const revalidate = 30;

export default async function Home() {
  const [products, categories, ratings] = await Promise.all([getProducts(), getCategories(), getRatings()]);
  const { data: topReviews } = await supabase.from('reviews').select('*, products(name, slug, images)').gte('rating', 4).order('created_at', { ascending: false }).limit(6);
  const withPhoto = products.filter((p) => p.images?.length);
  const tagged = (t) => products.filter((p) => p.tags?.includes(t));
  const newArrivals = tagged('new').length ? tagged('new') : products.slice(0, 8);
  const trending = tagged('trending');
  const best = tagged('bestseller');
  const hero = withPhoto.slice(0, 3);
  const rv = Object.values(ratings);
  const overall = rv.length ? rv.reduce((a, r) => a + r.sum, 0) / rv.reduce((a, r) => a + r.count, 0) : 0;

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
          <div className="animate-fadeUp">
            <p className="eyebrow">LD Boutique · Vadodara</p>
            <h1 className="mt-4 font-serif text-5xl leading-[1.05] md:text-7xl">Elegance,<br /><em className="text-brand">ready to wear.</em></h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">
              Handpicked readymade kurtis, kurta sets, Anarkalis, dresses, tops and Indo-western styles for every occasion –
              from everyday office wear to festive evenings. Sizes XS to 3XL.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop?tag=new" className="btn-primary">Shop New Arrivals</Link>
              <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer" className="btn-outline"><WhatsAppIcon size={16} /> Order on WhatsApp</a>
            </div>
            <div className="mt-10 flex gap-8 text-sm">
              <div><p className="font-serif text-3xl text-brand">{products.length}+</p><p className="text-muted">Styles in stock</p></div>
              <div><p className="font-serif text-3xl text-brand">XS–3XL</p><p className="text-muted">Inclusive sizing</p></div>
              {overall > 0 && <div><p className="font-serif text-3xl text-brand">{overall.toFixed(1)}★</p><p className="text-muted">Average rating</p></div>}
            </div>
          </div>
          <div className="relative grid h-[440px] grid-cols-3 gap-3 md:h-[560px]">
            {hero.map((p, i) => (
              <Link key={p.id} href={`/product/${p.slug}`} className={`overflow-hidden rounded-2xl shadow-lg ${i === 1 ? 'mt-10' : i === 2 ? 'mt-20' : ''}`}>
                <ProductImage src={p.images[0]} alt={p.name} position="50% 30%" className="transition duration-700 hover:scale-105" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* USP */}
      <section className="border-y border-line bg-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 text-center text-sm md:grid-cols-4">
          {[['✦', 'Handpicked designs', 'Fresh styles every week'], ['◈', 'XS to 3XL', 'Sizes for every body'], ['✆', 'Easy WhatsApp ordering', 'Quick replies & updates'], ['⌂', 'Visit our store', 'Tarsali, Vadodara']].map(([i, t, s]) => (
            <div key={t}><p className="text-xl text-gold">{i}</p><p className="mt-1 font-medium">{t}</p><p className="text-xs text-muted">{s}</p></div>
          ))}
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="mb-8 flex items-end justify-between">
          <div><p className="eyebrow">Just landed</p><h2 className="section-title mt-2">New Arrivals</h2></div>
          <Link href="/shop?tag=new" className="text-sm underline underline-offset-4">View all</Link>
        </div>
        <Rail products={newArrivals} ratings={ratings} auto />
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <div className="mb-8 text-center"><p className="eyebrow">Find your style</p><h2 className="section-title mt-2">Shop by Category</h2></div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((c) => {
            const cover = c.image || products.find((p) => p.category_id === c.id && p.images?.length)?.images?.[0];
            const n = products.filter((p) => p.category_id === c.id).length;
            return (
              <Link key={c.id} href={`/shop?category=${c.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-xl">
                <ProductImage src={cover} alt={c.name} position="50% 25%" className="transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="font-serif text-2xl">{c.name}</p>
                  <p className="text-xs uppercase tracking-widest opacity-80">{n} styles · Shop now →</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* TRENDING */}
      {trending.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20">
          <div className="mb-8 flex items-end justify-between">
            <div><p className="eyebrow">Everyone's talking about</p><h2 className="section-title mt-2">Top Trending</h2></div>
            <Link href="/shop?tag=trending" className="text-sm underline underline-offset-4">View all</Link>
          </div>
          <Rail products={trending} ratings={ratings} />
        </section>
      )}

      {/* ABOUT */}
      <section className="mt-20 bg-brand text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-gold-light">What we do</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">Your neighbourhood boutique, now online.</h2>
          </div>
          <div className="space-y-4 text-[15px] leading-relaxed text-white/85">
            <p>LD Boutique is a women's readymade wear store in Vadodara. We curate kurtis, kurta sets with dupattas, Anarkali sets, gowns, dresses, tops and Indo-western outfits in fabrics you'll love wearing – cotton, rayon, silk blends, georgette and more.</p>
            <p>Browse the full collection here, pick your size and order in a few taps – your order comes straight to us on WhatsApp and we keep you updated until it reaches you. Prefer to try in person? Visit our store at Sky Heights, Tarsali.</p>
            <Link href="/contact" className="inline-block border-b border-white pb-0.5 text-sm uppercase tracking-widest">Visit / contact us →</Link>
          </div>
        </div>
      </section>

      {/* BEST SELLERS */}
      {best.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20">
          <div className="mb-8 flex items-end justify-between">
            <div><p className="eyebrow">Most loved</p><h2 className="section-title mt-2">Top Buying</h2></div>
            <Link href="/shop?tag=bestseller" className="text-sm underline underline-offset-4">View all</Link>
          </div>
          <Rail products={best} ratings={ratings} />
        </section>
      )}

      {/* REVIEWS */}
      {topReviews?.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20">
          <div className="mb-8 text-center"><p className="eyebrow">Customer love</p><h2 className="section-title mt-2">What our customers say</h2></div>
          <div className="grid gap-5 md:grid-cols-3">
            {topReviews.slice(0, 3).map((r) => (
              <div key={r.id} className="rounded-xl border border-line bg-white p-6">
                <Stars value={r.rating} />
                <p className="mt-3 text-[15px] leading-relaxed">“{r.comment}”</p>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="font-medium">{r.customer_name}</span>
                  {r.products && <Link href={`/product/${r.products.slug}`} className="text-xs text-brand underline">{r.products.name}</Link>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* INSTAGRAM */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="grid md:grid-cols-[1fr_1.4fr]">
            <div className="flex flex-col justify-center p-8 md:p-12">
              <p className="eyebrow">@{STORE.instagram}</p>
              <h2 className="section-title mt-2">Follow us on Instagram</h2>
              <p className="mt-3 text-sm text-muted">New arrivals, styling reels and offers – posted daily. Follow and share with your friends!</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={STORE.instagramUrl} target="_blank" rel="noreferrer" className="btn-primary"><InstagramIcon size={16} /> Follow</a>
                <ShareButton />
              </div>
            </div>
            <div className="grid grid-cols-3">
              {withPhoto.slice(3, 9).map((p) => (
                <a key={p.id} href={STORE.instagramUrl} target="_blank" rel="noreferrer" className="group relative aspect-square overflow-hidden">
                  <ProductImage src={p.images[0]} alt={p.name} position="50% 25%" className="transition duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100"><InstagramIcon size={28} /></div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
