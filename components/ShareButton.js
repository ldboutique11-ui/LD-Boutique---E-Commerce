'use client';
import { ShareIcon } from './Icons';

export default function ShareButton({ title = 'LD Boutique', text = 'Check out LD Boutique – kurtis, dresses & Indo-western wear!', path = '', className = 'btn-outline', label = 'Share' }) {
  const share = async () => {
    const url = window.location.origin + (path || '');
    if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch {} }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank');
  };
  return <button onClick={share} className={className}><ShareIcon size={16} /> {label}</button>;
}
