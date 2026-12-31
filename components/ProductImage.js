const palette = ['#7A1F3D', '#2F5D50', '#B8893B', '#3E4A7A', '#8A4B2F', '#5B3A6B'];

export default function ProductImage({ src, alt = '', className = '', fit = 'cover', position = '50% 18%' }) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
        style={{ objectPosition: position }}
      />
    );
  }
  const c = palette[(alt || '').length % palette.length];
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center text-center ${className}`}
      style={{ background: `linear-gradient(160deg, ${c}22, ${c}55)` }}
    >
      <span className="font-serif text-4xl tracking-widest" style={{ color: c }}>LD</span>
      <span className="mt-1 px-4 text-[11px] uppercase tracking-[0.2em] text-muted">Photo coming soon</span>
    </div>
  );
}
