import type { Metadata } from 'next';
import { LeaderboardView } from '@/components/LeaderboardView';
import { VARA_NETWORK_NAME } from '@/lib/vara/config';

export const metadata: Metadata = {
  title: 'Global Leaderboard',
  description: 'Top 100 Aether Blade runners ranked on-chain on Vara Network.',
};

export default function LeaderboardPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.25em] text-[#00ffcc] uppercase">
            {VARA_NETWORK_NAME} ON-CHAIN
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-wider text-[#00ffff]">
            GLOBAL LEADERBOARD
          </h1>
          <p className="mt-1 text-xs text-[#8fb4db]">
            Top 100 runners, one best run per wallet. Ties broken by highest wave, then earliest submission.
          </p>
        </div>
      </div>

      <LeaderboardView />
    </div>
  );
}
