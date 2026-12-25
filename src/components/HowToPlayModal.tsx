'use client';

import React from 'react';
import Link from 'next/link';
import { AFFINITY_META, type AffinityKey } from '@/lib/gameMeta';
import { RankBadge } from './CyberUI';

const AFFINITIES: AffinityKey[] = ['FIRE', 'ICE', 'EARTH', 'WIND'];

const CONTROLS_LIST = [
  { key: 'SPACE (x2)', desc: 'Jump & Double Jump (DOWN + SPACE drops through platforms)' },
  { key: 'C', desc: 'Air / Ground Blitz Dash with Invulnerability Frames' },
  { key: 'F / CLICK', desc: 'Elemental Katana Slash (infuses active combo aura)' },
  { key: 'D (x3)', desc: '3-Hit Kick Combo: Snap Kick → Rising Spin Kick → Hurricane x3' },
  { key: 'Q / W / E / R', desc: 'Channel Fire, Ice, Earth, Wind (Q+W = Volt Blink, W+R = Cryo Freeze)' },
  { key: 'SHIFT + ELEM', desc: 'Unleash Aether Spell (35 Aether cost, 3.0s cooldown)' },
];

export function HowToPlayContent({ showLaunch = true }: { showLaunch?: boolean }) {
  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <h3 className="font-label text-xs font-bold uppercase tracking-wider text-[#3DE8E0]">
          CONTROLS &amp; COMBAT
        </h3>
        <div className="space-y-2 border-2 border-[#2E2D4D] bg-[#0E0C2B] p-3">
          {CONTROLS_LIST.map((c) => (
            <div key={c.key} className="flex flex-wrap items-center gap-3 border-b border-[#2E2D4D]/70 pb-1.5 last:border-b-0 last:pb-0 text-xs">
              <span className="min-w-[116px] border border-[#3DE8E0]/60 bg-[#1A1745] px-2 py-0.5 text-center font-mono text-[11px] font-bold text-[#3DE8E0]">
                {c.key}
              </span>
              <span className="text-[#AAA7CE]">{c.desc}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-label text-xs font-bold uppercase tracking-wider text-[#FF7A1A]">
          ELEMENTAL AFFINITIES
        </h3>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {AFFINITIES.map((k) => {
            const af = AFFINITY_META[k];
            return (
              <div
                key={k}
                className="border-2 bg-[#0E0C2B] p-3"
                style={{ borderColor: af.border }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-headline text-xs font-bold" style={{ color: af.hex }}>
                    {af.label} [{af.key}]
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#AAA7CE]">{af.spell}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#2E2D4D] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <RankBadge rank="STREET RUNNER" />
          <RankBadge rank="AETHER ADEPT" />
          <RankBadge rank="BLADE MASTER" />
          <RankBadge rank="CYBER LEGEND" />
        </div>
        {showLaunch && (
          <Link
            href="/play"
            className="pixel-notch-sm bg-[#FF7A1A] px-4 py-2 font-label text-xs font-bold uppercase tracking-wider text-[#0E0C2B] hover:brightness-110"
          >
            ► LAUNCH GAME
          </Link>
        )}
      </div>
    </div>
  );
}

export function HowToPlayModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0C2B]/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="howto-modal-title"
        className="w-[660px] max-w-[94vw] max-h-[90vh] overflow-y-auto border-2 border-[#9B2FE0] bg-[#1A1745] p-6 text-[#F2F0FF] glow-purple"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-4 flex items-center justify-between border-b-2 border-[#2E2D4D] pb-3">
          <h2 id="howto-modal-title" className="font-headline text-2xl font-bold uppercase text-[#F2F0FF]">
            HOW TO PLAY
          </h2>
          <button
            type="button"
            aria-label="Close how to play"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border-2 border-[#2E2D4D] bg-[#24205C] text-sm font-bold hover:border-[#3DE8E0] hover:text-[#3DE8E0]"
          >
            ✕
          </button>
        </header>
        <HowToPlayContent />
      </div>
    </div>
  );
}
