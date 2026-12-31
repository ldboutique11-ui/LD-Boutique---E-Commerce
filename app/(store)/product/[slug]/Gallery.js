'use client';
import { useState } from 'react';
import ProductImage from '@/components/ProductImage';

// Amazon-style gallery: thumbnails + main view; the product video sits in the same strip
export default function Gallery({ images, video, name }) {
  const media = [...images.map((src) => ({ type: 'img', src })), ...(video ? [{ type: 'video', src: video }] : [])];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const cur = media[i];

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {media.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:max-h-[680px] md:flex-col md:overflow-y-auto">
          {media.map((m, k) => (
            <button key={k} onClick={() => setI(k)} className={`relative h-24 w-[72px] shrink-0 overflow-hidden rounded-md border-2 bg-cream ${k === i ? 'border-brand' : 'border-transparent'}`}>
              {m.type === 'img' ? <ProductImage src={m.src} alt="" /> : (
                <>
                  <video src={m.src} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1 overflow-hidden rounded-xl bg-[#EDEBE8]">
        <div className="flex h-[78vh] max-h-[820px] min-h-[420px] w-full items-center justify-center">
          {!cur && <ProductImage alt={name} />}
          {cur?.type === 'img' && (
            <button onClick={() => setZoom(true)} className="block h-full w-full cursor-zoom-in"><ProductImage src={cur.src} alt={name} fit="contain" /></button>
          )}
          {cur?.type === 'video' && (
            <video key={cur.src} src={cur.src} controls autoPlay muted loop playsInline className="h-full w-full bg-black object-contain" />
          )}
        </div>
        {video && cur?.type !== 'video' && (
          <button onClick={() => setI(media.length - 1)} className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-medium shadow">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg> Watch video
          </button>
        )}
      </div>
      {zoom && cur?.type === 'img' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setZoom(false)}>
          <img src={cur.src} alt={name} className="max-h-full max-w-full object-contain" />
          <button className="absolute right-5 top-4 text-3xl text-white">×</button>
        </div>
      )}
    </div>
  );
}
