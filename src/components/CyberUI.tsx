'use client';

import React from 'react';
import {
  AFFINITY_META,
  normalizeAffinity,
  normalizeRank,
  type AffinityKey,
} from '@/lib/gameMeta';

export { AFFINITY_META, normalizeAffinity, normalizeRank, type AffinityKey };

export function RankBadge({ rank }: { rank?: string }) {
  const label = normalizeRank(rank);
  const styles: Record<string, string> = {
    'STREET RUNNER': 'border-[#557799] bg-[#0a1328] text-[#aabbdd]',
    'AETHER ADEPT':
      'border-[#44ddff] bg-[#062233] text-[#44ddff] shadow-[0_0_10px_rgba(68,221,255,0.28)]',
    'BLADE MASTER':
      'border-[#ff8822] bg-[#2a1204] text-[#ff8822] shadow-[0_0_10px_rgba(255,136,34,0.32)]',
    'CYBER LEGEND':
      'border-[#ffee44] bg-[#2b2403] text-[#ffee44] shadow-[0_0_14px_rgba(255,238,68,0.4)]',
  };
  return (
    <span
      className={`inline-block border px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase ${styles[label] || styles['STREET RUNNER']}`}
    >
      {label}
    </span>
  );
}

export function AffinityTag({ affinity }: { affinity?: string }) {
  const key = normalizeAffinity(affinity);
  const meta = AFFINITY_META[key];
  return (
    <span
      className="inline-block border px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase"
      style={{
        borderColor: meta.border,
        backgroundColor: meta.bg,
        color: meta.hex,
      }}
    >
      {meta.label}
    </span>
  );
}
