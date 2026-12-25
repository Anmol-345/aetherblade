'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { VARA_NETWORK_NAME, isProgramConfigured, shortenAddress } from '@/lib/vara/config';
import { useVaraWallet } from '@/lib/vara/walletContext';
import type { LeaderboardEntryDTO } from '@/lib/vara/types';
import { HowToPlayModal } from './HowToPlayModal';
import { WalletInfoModal } from './WalletInfoModal';
import { GameModal } from './GameModal';

function AffinityGlyph({ affinity }: { affinity: string }) {
  const up = affinity.toUpperCase();
  if (up === 'FIRE') return <span title="Fire" className="text-[#FF7A1A]">▲</span>;
  if (up === 'ICE') return <span title="Ice" className="text-[#3DE8E0]">❄</span>;
  if (up === 'EARTH') return <span title="Earth" className="text-[#88aa22]">◆</span>;
  return <span title="Wind" className="text-[#aaffaa]">✦</span>;
}

export function StitchHero({ initialGameOpen = false }: { initialGameOpen?: boolean }) {
  const {
    status,
    account,
    profile,
    username,
    signature,
    connectWallet,
    signOwnershipProof,
    refreshProfile,
  } = useVaraWallet();

  const [lbOpen, setLbOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [walletInfoOpen, setWalletInfoOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(initialGameOpen);
  const [entries, setEntries] = useState<LeaderboardEntryDTO[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    if (!isProgramConfigured()) return;
    setLoadingLb(true);
    try {
      const { fetchLeaderboard, decodeActorId } = await import('@/lib/vara/client');
      const res = await fetchLeaderboard(null, 0, 100);
      const withSs58 = await Promise.all(
        res.entries.map(async (e) => ({
          ...e,
          playerSs58: await decodeActorId(e.player),
        })),
      );
      setEntries(withSs58 as LeaderboardEntryDTO[]);
    } catch {
      // Keep UI responsive on offline / RPC errors
    } finally {
      setLoadingLb(false);
    }
  }, []);

  useEffect(() => {
    if (lbOpen) {
      loadLeaderboard();
      refreshProfile();
    }
  }, [lbOpen, loadLeaderboard, refreshProfile]);

  const myIndex = account
    ? entries.findIndex(
        (e) =>
          (e as LeaderboardEntryDTO & { playerSs58?: string }).playerSs58 === account.address ||
          e.player === account.address,
      )
    : -1;
  const myBestDistance =
    profile?.best_distance ?? (myIndex >= 0 ? entries[myIndex]?.distance_m : 0) ?? 0;

  return (
    <section
      id="top"
      className="relative w-full min-h-screen bg-navy overflow-hidden flex flex-col justify-between"
    >
      {/* Full-bleed looping hero video */}
      <video
        src="/hero.mp4"
        poster="/hero-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 h-full w-full object-cover object-center md:object-right pointer-events-none select-none"
      />
      {/* Left-side gradient scrim */}
      <div className="absolute inset-0 hero-scrim pointer-events-none" />
      {/* Subtle CRT scanlines */}
      <div className="absolute inset-0 scanlines pointer-events-none" />

      {/* Transparent Top Bar */}
      <header className="relative z-10 flex w-full flex-wrap items-center justify-between gap-4 px-6 py-6 sm:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3DE8E0]"
        >
          <img
            src="/logo.png"
            alt="Aether Blade Logo"
            className="h-9 w-9 object-contain drop-shadow-[0_0_10px_rgba(61,232,224,0.45)]"
          />
          <span className="font-headline text-lg tracking-wider text-[#F2F0FF] uppercase">
            AETHER BLADE
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-3 sm:gap-5" aria-label="Primary actions">
          <button
            type="button"
            onClick={() => setHowToOpen(true)}
            className="inline-flex items-center gap-2 border-2 border-transparent px-3 py-2 font-label text-xs sm:text-[13px] font-bold uppercase tracking-wider text-[#F2F0FF] transition-colors hover:border-[#2E2D4D] hover:text-[#3DE8E0] cursor-pointer"
          >
            HOW TO PLAY
          </button>

          <button
            type="button"
            onClick={() => setLbOpen(true)}
            className="inline-flex items-center gap-2 border-2 border-transparent px-3 py-2 font-label text-xs sm:text-[13px] font-bold uppercase tracking-wider text-[#F2F0FF] transition-colors hover:border-[#2E2D4D] hover:text-[#3DE8E0] cursor-pointer"
          >
            <span className="text-[#FF7A1A]" aria-hidden="true">🏆</span>
            <span>LEADERBOARD</span>
          </button>

          {status === 'no-extension' ? (
            <a
              href="https://www.subwallet.app/"
              target="_blank"
              rel="noreferrer"
              className="pixel-notch-sm glow-cyan border-2 border-[#3DE8E0] bg-[#1A1745]/85 px-4 py-2 font-label text-xs font-bold uppercase tracking-wider text-[#3DE8E0] transition-colors hover:bg-[#3DE8E0] hover:text-[#0E0C2B]"
            >
              GET WALLET
            </a>
          ) : status === 'connected' && account ? (
            <div className="flex items-center gap-2">
              {!signature && (
                <button
                  type="button"
                  onClick={signOwnershipProof}
                  className="pixel-notch-sm border-2 border-[#FFD166] bg-[#1A1745]/90 px-3 py-2 font-label text-xs font-bold uppercase tracking-wider text-[#FFD166] hover:bg-[#FFD166] hover:text-[#0E0C2B]"
                >
                  SIGN PROOF
                </button>
              )}
              <button
                type="button"
                onClick={() => setWalletInfoOpen(true)}
                className="pixel-notch-sm glow-cyan border-2 border-[#3DE8E0] bg-[#1A1745]/85 px-4 py-2 font-label text-xs font-bold uppercase tracking-wider text-[#3DE8E0] transition-colors hover:bg-[#3DE8E0] hover:text-[#0E0C2B] cursor-pointer"
              >
                {username || shortenAddress(account.address)}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={connectWallet}
              className="pixel-notch-sm glow-cyan border-2 border-[#3DE8E0] bg-[#1A1745]/85 px-5 py-2 font-label text-xs sm:text-[13px] font-bold uppercase tracking-wider text-[#3DE8E0] transition-colors hover:bg-[#3DE8E0] hover:text-[#0E0C2B] cursor-pointer"
            >
              {status === 'loading' ? 'CHECKING...' : 'CONNECT WALLET'}
            </button>
          )}
        </nav>
      </header>

      {/* Left-aligned, vertically centered Hero Content anchored to the left side */}
      <div className="relative z-10 flex w-full flex-1 items-center px-6 pb-12 sm:px-12">
        <div className="flex w-full max-w-[540px] flex-col items-start gap-6">
          <div className="flex flex-col items-start gap-4">
            <div className="inline-flex items-center gap-2 border-2 border-[#9B2FE0] bg-[#1A1745] px-3 py-1">
              <span className="inline-block h-2 w-2 bg-[#3DE8E0]" aria-hidden="true" />
              <span className="font-label text-xs uppercase tracking-[0.15em] text-[#3DE8E0]">
                ENDLESS CYBERPUNK ACTION
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-[56px] sm:leading-[62px] font-bold uppercase tracking-wide text-[#F2F0FF] text-shadow-pixel">
              WIELD THE ELEMENTS
            </h1>

            <p className="font-body text-base sm:text-lg leading-relaxed text-[#AAA7CE] max-w-prose">
              Choose your affinity, slash through four neon zones, and carve your name into the on-chain leaderboard.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setGameOpen(true)}
            className="pixel-notch glow-orange inline-block border-2 border-[#FF7A1A] bg-[#FF7A1A] px-12 py-4 font-label text-base font-bold uppercase tracking-[0.1em] text-[#0E0C2B] transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3DE8E0] cursor-pointer"
          >
            LAUNCH GAME
          </button>
        </div>
      </div>

      <div className="relative z-10 h-6 pointer-events-none" aria-hidden="true" />

      {/* Stitch Centered Leaderboard Modal */}
      {lbOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0C2B]/75 p-4 backdrop-blur-md"
          onClick={() => setLbOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stitch-lb-title"
            className="w-[640px] max-w-[94vw] border-2 border-[#9B2FE0] bg-[#1A1745] p-6 text-[#F2F0FF] glow-purple"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="mb-4 flex items-center justify-between gap-4 border-b-2 border-[#2E2D4D] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-xl text-[#FF7A1A]" aria-hidden="true">🏆</span>
                <h2
                  id="stitch-lb-title"
                  className="font-headline text-2xl font-bold uppercase tracking-wide text-[#F2F0FF]"
                >
                  LEADERBOARD
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close leaderboard"
                onClick={() => setLbOpen(false)}
                className="flex h-9 w-9 items-center justify-center border-2 border-[#2E2D4D] bg-[#24205C] text-sm font-bold text-[#F2F0FF] hover:border-[#3DE8E0] hover:text-[#3DE8E0] cursor-pointer"
              >
                ✕
              </button>
            </header>

            <div className="flex flex-col gap-4">
              <div className="glow-cyan-soft flex flex-wrap items-center justify-between gap-3 border-2 border-[#3DE8E0] bg-[#24205C] px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="border border-[#3DE8E0] bg-[#0E0C2B] px-2 py-0.5 font-label text-[11px] uppercase tracking-wider text-[#3DE8E0]">
                    YOUR RANK
                  </span>
                  <span className="font-mono text-sm font-bold text-[#3DE8E0]">
                    {myIndex >= 0 ? `#${myIndex + 1}` : '--'}
                  </span>
                  <span className="font-body text-sm text-[#F2F0FF]">
                    {username || (account ? shortenAddress(account.address) : 'Connect wallet to rank')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-body text-xs text-[#AAA7CE]">Best Distance</span>
                  <span className="font-mono text-sm font-bold text-[#3DE8E0] tabular-nums">
                    {myBestDistance.toLocaleString()}m
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto border-2 border-[#2E2D4D] bg-[#0E0C2B]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b-2 border-[#2E2D4D] bg-[#24205C]">
                      <th className="px-3 py-2 font-label text-[11px] uppercase tracking-wider text-[#AAA7CE]">Rank</th>
                      <th className="px-3 py-2 font-label text-[11px] uppercase tracking-wider text-[#AAA7CE]">Player</th>
                      <th className="px-3 py-2 text-center font-label text-[11px] uppercase tracking-wider text-[#AAA7CE]">Affinity</th>
                      <th className="px-3 py-2 text-right font-label text-[11px] uppercase tracking-wider text-[#AAA7CE]">Wave</th>
                      <th className="px-3 py-2 text-right font-label text-[11px] uppercase tracking-wider text-[#AAA7CE]">Distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E2D4D]">
                    {!isProgramConfigured() ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center font-body text-xs text-[#AAA7CE]">
                          Deploy contract &amp; set <code className="text-[#3DE8E0]">NEXT_PUBLIC_PROGRAM_ID</code> to display live {VARA_NETWORK_NAME} rankings.
                        </td>
                      </tr>
                    ) : loadingLb ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center font-label text-xs text-[#3DE8E0] uppercase">
                          QUERYING {VARA_NETWORK_NAME}...
                        </td>
                      </tr>
                    ) : entries.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center font-body text-xs text-[#AAA7CE]">
                          No runs logged on-chain yet. Click LAUNCH GAME to claim #1!
                        </td>
                      </tr>
                    ) : (
                      entries.slice(0, 10).map((row, idx) => {
                        const rankColor =
                          idx === 0
                            ? 'text-[#FFD166]'
                            : idx === 1
                              ? 'text-[#C8D0E0]'
                              : idx === 2
                                ? 'text-[#E08E55]'
                                : 'text-[#AAA7CE]';
                        return (
                          <tr
                            key={`${row.player}-${row.seq}`}
                            className={idx < 3 ? 'bg-[#24205C]/50' : idx % 2 === 1 ? 'bg-[#1A1745]/40' : ''}
                          >
                            <td className={`px-3 py-2 font-mono text-sm font-bold tabular-nums ${rankColor}`}>
                              #{idx + 1}
                            </td>
                            <td className={`px-3 py-2 font-body text-sm font-semibold ${idx < 3 ? rankColor : 'text-[#F2F0FF]'}`}>
                              {row.name}
                            </td>
                            <td className="px-3 py-2 text-center text-base">
                              <AffinityGlyph affinity={row.affinity} />
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-sm text-[#F2F0FF] tabular-nums">
                              {row.wave}
                            </td>
                            <td className={`px-3 py-2 text-right font-mono text-sm font-bold tabular-nums ${idx < 3 ? rankColor : 'text-[#F2F0FF]'}`}>
                              {row.distance_m.toLocaleString()}m
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setLbOpen(false);
                    setGameOpen(true);
                  }}
                  className="pixel-notch-sm bg-[#FF7A1A] px-4 py-2 font-label text-xs font-bold uppercase tracking-wider text-[#0E0C2B] hover:brightness-110 cursor-pointer"
                >
                  ► LAUNCH GAME
                </button>
                <Link
                  href="/leaderboard"
                  className="font-label text-xs font-bold uppercase tracking-wider text-[#3DE8E0] hover:underline"
                >
                  FULL TOP 100 &amp; FILTERS →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <HowToPlayModal open={howToOpen} onClose={() => setHowToOpen(false)} />
      <WalletInfoModal open={walletInfoOpen} onClose={() => setWalletInfoOpen(false)} />
      <GameModal open={gameOpen} onClose={() => setGameOpen(false)} />
    </section>
  );
}
