'use client';
import { RANGES } from '@/lib/admin';

export default function DateFilter({ value, onChange }) {
  const { key, from, to } = value;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
        {RANGES.map((r) => (
          <button key={r.key} onClick={() => onChange({ ...value, key: r.key })} className={`rounded-md px-3 py-1.5 text-xs ${key === r.key ? 'bg-ink text-white' : 'hover:bg-cream'}`}>{r.label}</button>
        ))}
      </div>
      {key === 'custom' && (
        <div className="flex items-center gap-2 text-xs">
          <input type="date" value={from || ''} onChange={(e) => onChange({ ...value, from: e.target.value })} className="input w-auto py-1.5" />
          <span>to</span>
          <input type="date" value={to || ''} onChange={(e) => onChange({ ...value, to: e.target.value })} className="input w-auto py-1.5" />
        </div>
      )}
    </div>
  );
}
