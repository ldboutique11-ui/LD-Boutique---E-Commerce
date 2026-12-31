'use client';
import { useEffect, useState } from 'react';
import { STORE } from '@/lib/store';
import { WhatsAppIcon, InstagramIcon, ShareIcon } from './Icons';

export default function WhatsAppWidget() {
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('ld_wa_seen')) return;
    const t = setTimeout(() => setNudge(true), 6000);
    return () => clearTimeout(t);
  }, []);
  const close = () => { setOpen(false); setNudge(false); sessionStorage.setItem('ld_wa_seen', '1'); };

  const share = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `Check out LD Boutique – beautiful kurtis, dresses & Indo-western wear! ${url}`;
    if (navigator.share) { try { await navigator.share({ title: 'LD Boutique', text, url }); return; } catch {} }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {(open || nudge) && (
        <div className="w-[300px] animate-fadeUp overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
          <div className="flex items-center gap-3 bg-[#075E54] px-4 py-3 text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 font-serif text-lg">LD</div>
            <div className="flex-1"><p className="text-sm font-medium">LD Boutique</p><p className="text-[11px] opacity-80">Usually replies within minutes</p></div>
            <button onClick={close} className="text-xl leading-none" aria-label="Close">×</button>
          </div>
          <div className="bg-[#ECE5DD] p-4">
            <div className="max-w-[230px] rounded-lg rounded-tl-none bg-white p-3 text-[13px] shadow-sm">
              Hello! 👋 Looking for a kurti, dress or festive set? Chat with us for sizes, colours & new arrivals.
            </div>
          </div>
          <div className="space-y-2 p-3">
            <a href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent('Hi LD Boutique! I would like to know more about your collection.')}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-2.5 text-sm font-medium text-white">
              <WhatsAppIcon size={18} /> Chat on WhatsApp
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a href={STORE.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-full border border-line py-2 text-xs">
                <InstagramIcon size={15} /> Follow
              </a>
              <button onClick={share} className="flex items-center justify-center gap-1.5 rounded-full border border-line py-2 text-xs">
                <ShareIcon size={14} /> Share
              </button>
            </div>
          </div>
        </div>
      )}
      <button onClick={() => (open || nudge ? close() : setOpen(true))} className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition hover:scale-105" aria-label="WhatsApp">
        <WhatsAppIcon size={28} />
      </button>
    </div>
  );
}
