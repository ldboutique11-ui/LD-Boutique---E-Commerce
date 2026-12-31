'use client';
import { useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { getToken } from '@/lib/admin';

export default function Uploader({ accept = 'image/*', multiple = true, onUploaded, label = 'Upload' }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const files = [...(e.target.files || [])];
    setErr('');
    const urls = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setBusy(`Uploading ${i + 1}/${files.length}…`);
      try {
        const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, '-');
        const r = await upload(`products/${safe}`, f, { access: 'public', handleUploadUrl: '/api/admin/upload', clientPayload: getToken() || '' });
        urls.push(r.url);
      } catch (x) { setErr(x.message || 'Upload failed'); }
    }
    setBusy('');
    if (ref.current) ref.current.value = '';
    if (urls.length) onUploaded(urls);
  };
  return (
    <div>
      <input ref={ref} type="file" accept={accept} multiple={multiple} onChange={pick} className="hidden" />
      <button type="button" disabled={!!busy} onClick={() => ref.current?.click()} className="a-btn-ghost">{busy || label}</button>
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
    </div>
  );
}
