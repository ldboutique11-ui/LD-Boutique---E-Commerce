import { STORE } from '@/lib/store';
import { InstagramIcon, WhatsAppIcon } from '@/components/Icons';
import ShareButton from '@/components/ShareButton';

export const metadata = { title: 'Contact Us' };

export default function Contact() {
  const cards = [
    { t: 'Call / WhatsApp', v: [`+91 ${STORE.phone}`, `+91 ${STORE.phone2}`], href: `https://wa.me/${STORE.whatsapp}`, cta: 'Chat on WhatsApp', icon: <WhatsAppIcon size={20} /> },
    { t: 'Email', v: [STORE.email], href: `mailto:${STORE.email}`, cta: 'Send an email', icon: <span className="text-lg">✉</span> },
    { t: 'Instagram', v: [`@${STORE.instagram}`], href: STORE.instagramUrl, cta: 'Follow us', icon: <InstagramIcon size={20} /> },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="text-center">
        <p className="eyebrow">We'd love to hear from you</p>
        <h1 className="mt-2 font-serif text-5xl">Contact Us</h1>
        <p className="mx-auto mt-3 max-w-lg text-muted">Questions about a size, colour or your order? Message us on WhatsApp for the quickest reply, or visit our store in Vadodara.</p>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {cards.map((c) => (
          <div key={c.t} className="rounded-xl border border-line bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-light text-brand">{c.icon}</div>
            <p className="mt-4 text-xs font-medium uppercase tracking-[0.2em] text-muted">{c.t}</p>
            {c.v.map((v) => <p key={v} className="mt-1 text-lg">{v}</p>)}
            <a href={c.href} target="_blank" rel="noreferrer" className="mt-4 inline-block border-b border-brand text-sm text-brand">{c.cta} →</a>
          </div>
        ))}
      </div>
      <div className="mt-8 grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-2">
        <div className="p-8 md:p-10">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Visit our store</p>
          <p className="mt-3 font-serif text-3xl">LD Boutique</p>
          <address className="mt-3 text-[17px] not-italic leading-relaxed">
            {STORE.addressLines.map((l) => <span key={l} className="block">{l}</span>)}
          </address>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={STORE.mapsUrl} target="_blank" rel="noreferrer" className="btn-primary">Get directions</a>
            <ShareButton text="LD Boutique – Sky Heights, Tarsali, Vadodara" />
          </div>
        </div>
        <iframe
          title="LD Boutique location"
          src="https://www.google.com/maps?q=Sky+Heights,+Opp+Sanjivani+Hospital,+Tarsali,+Vadodara&output=embed"
          className="h-80 w-full border-0 md:h-full"
          loading="lazy"
        />
      </div>
    </div>
  );
}
