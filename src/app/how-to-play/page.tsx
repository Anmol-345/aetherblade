import type { Metadata } from 'next';
import { HowToPlayContent } from '@/components/HowToPlayModal';

export const metadata: Metadata = {
  title: 'How To Play',
  description: 'Controls, affinities, 3-hit kick combos, and fusion spells for Aether Blade.',
};

export default function HowToPlayPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="cyber-panel p-6 space-y-5">
        <div>
          <p className="font-label text-xs font-bold tracking-[0.2em] text-[#3DE8E0]">
            FIELD MANUAL
          </p>
          <h1 className="mt-1 font-headline text-3xl font-bold text-[#F2F0FF]">HOW TO PLAY</h1>
          <p className="mt-1 text-xs text-[#AAA7CE]">
            Master movement, 3-hit kick chains, and dual-element fusion spells across four cyber realms.
          </p>
        </div>
        <HowToPlayContent />
      </div>
    </div>
  );
}
