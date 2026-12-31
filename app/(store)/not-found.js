import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-serif text-5xl">Page not found</p>
      <p className="mt-3 text-muted">This style may have sold out or moved.</p>
      <Link href="/shop" className="btn-primary mt-8">Browse the collection</Link>
    </div>
  );
}
