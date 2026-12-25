'use client';

import React, { useState } from 'react';
import { useVaraWallet, shortenAddress } from '@/lib/vara/walletContext';
import { VARA_NETWORK_NAME, getSubscanExtrinsicUrl } from '@/lib/vara/config';
import { AffinityTag, RankBadge } from './CyberUI';
import { LeaderboardView } from './LeaderboardView';
import { WalletInfoModal } from './WalletInfoModal';
import PhaserGame from '@/components/PhaserGame';

export function GameModal({
  open = true,
  onClose,
}: {
  open?: boolean;
  onClose: () => void;
}) {
  const {
    status,
    account,
    signature,
    username,
    liveStats,
    saveState,
    connectWallet,
    signOwnershipProof,
    retrySave,
  } = useVaraWallet();

  const [walletInfoOpen, setWalletInfoOpen] = useState(false);
  const walletConnected = status === 'connected' && Boolean(account);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0E0C2B]/80 p-3 sm:p-5 backdrop-blur-md transition-opacity duration-150 ${
        open ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
      }`}
      role="dialog"
      aria-modal={open ? 'true' : undefined}
      aria-hidden={!open}
      aria-labelledby="game-modal-title"
    >
      <div className="w-[1000px] max-w-[96vw] max-h-[95vh] overflow-y-auto border-2 border-[#9B2FE0] bg-[#1A1745] p-4 sm:p-5 text-[#F2F0FF] glow-purple space-y-3">
        {/* Modal Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#2E2D4D] pb-3">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Aether Blade" className="h-7 w-7 object-contain" />
            <h2 id="game-modal-title" className="font-headline text-lg sm:text-xl font-bold uppercase text-[#F2F0FF]">
              AETHER BLADE
            </h2>
            {account && username && (
              <button
                type="button"
                onClick={() => setWalletInfoOpen(true)}
                className="border border-[#3DE8E0] bg-[#0E0C2B] px-2.5 py-0.5 font-label text-[11px] font-bold text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B] cursor-pointer"
              >
                {username}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {status === 'no-extension' && (
              <a
                href="https://www.subwallet.app/"
                target="_blank"
                rel="noreferrer"
                className="border-2 border-[#FF7A1A] bg-[#2a1204] px-3 py-1 text-xs font-bold text-[#FF7A1A] hover:bg-[#3f1c07]"
              >
                INSTALL WALLET
              </a>
            )}
            {status === 'disconnected' && (
              <button onClick={connectWallet} className="cyber-btn px-3 py-1 text-xs font-bold">
                CONNECT WALLET
              </button>
            )}
            {status === 'connected' && !signature && (
              <button
                onClick={signOwnershipProof}
                className="border-2 border-[#FFD166] bg-[#2a2204] px-3 py-1 text-xs font-bold text-[#FFD166] hover:bg-[#413506]"
              >
                SIGN ONCE TO LOG ON-CHAIN
              </button>
            )}
            {status === 'connected' && signature && (
              <span className="border border-[#3DE8E0] bg-[#062328] px-2.5 py-1 text-[11px] font-bold text-[#3DE8E0]">
                ✓ GASLESS RELAY ARMED
              </span>
            )}
            <button
              type="button"
              aria-label="Close game"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center border-2 border-[#2E2D4D] bg-[#24205C] text-sm font-bold text-[#F2F0FF] hover:border-[#3DE8E0] hover:text-[#3DE8E0] cursor-pointer"
            >
              ✕
            </button>
          </div>
        </header>

        {/* Desktop Phaser Canvas (gated until Vara wallet is connected) */}
        <div className="hidden md:block space-y-3">
          <div className="relative">
            <PhaserGame active={open && walletConnected} />
            {!walletConnected && (
              <div
                data-testid="wallet-gate"
                className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 border-2 border-[#3DE8E0] bg-[#050712]/95 p-6 text-center backdrop-blur-sm"
              >
                <div className="inline-flex items-center gap-2 border border-[#9B2FE0] bg-[#1A1745] px-3 py-1 font-label text-[11px] uppercase tracking-[0.18em] text-[#3DE8E0]">
                  WALLET REQUIRED TO PLAY
                </div>
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#F2F0FF]">
                  CONNECT YOUR VARA WALLET
                </h3>
                <p className="max-w-md font-body text-sm leading-relaxed text-[#AAA7CE]">
                  Aether Blade assigns your permanent cyberpunk callsign and records every run on-chain. Connect SubWallet, Talisman, or Polkadot.js to enter the arena.
                </p>
                {status === 'no-extension' ? (
                  <a
                    href="https://www.subwallet.app/"
                    target="_blank"
                    rel="noreferrer"
                    className="pixel-notch-sm glow-orange border-2 border-[#FF7A1A] bg-[#FF7A1A] px-7 py-3 font-label text-xs font-bold uppercase tracking-wider text-[#0E0C2B] hover:brightness-110"
                  >
                    INSTALL SUBWALLET EXTENSION
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={status === 'loading'}
                    onClick={connectWallet}
                    className="pixel-notch-sm glow-cyan border-2 border-[#3DE8E0] bg-[#3DE8E0] px-7 py-3 font-label text-xs font-bold uppercase tracking-wider text-[#0E0C2B] transition-transform hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
                  >
                    {status === 'loading' ? 'CHECKING WALLET...' : 'CONNECT VARA WALLET'}
                  </button>
                )}
              </div>
            )}
          </div>

          {saveState.state === 'saving' && (
            <div className="border-2 border-[#3DE8E0] bg-[#0E0C2B] px-4 py-2 text-xs font-bold text-[#3DE8E0] uppercase">
              SAVING {saveState.distance}m RUN TO {VARA_NETWORK_NAME}... (LOGS IN BACKGROUND IF YOU EXIT)
            </div>
          )}
          {saveState.state === 'confirmed' && (
            <div className="border-2 border-[#3DE8E0] bg-[#062116] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#00ff88]">
                ✓ RUN CONFIRMED ON VARA ({saveState.distance}m · {saveState.playerName})
              </span>
              {saveState.txHash.startsWith('0x') ? (
                <a
                  href={getSubscanExtrinsicUrl(saveState.txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-[#3DE8E0] bg-[#0E0C2B] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B]"
                >
                  SUBSCAN TX: {shortenAddress(saveState.txHash, 8, 6)} ↗
                </a>
              ) : (
                <span className="text-[#AAA7CE]">TX: {shortenAddress(saveState.txHash, 10, 8)}</span>
              )}
            </div>
          )}
          {saveState.state === 'failed' && (
            <div className="border-2 border-[#FF5449] bg-[#24060b] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-bold text-[#FF5449]">ON-CHAIN SAVE FAILED: </span>
                <span className="text-[#ffaaaa]">{saveState.error}</span>
              </div>
              {saveState.sessionId && (
                <button
                  onClick={retrySave}
                  className="border border-[#FFD166] bg-[#2d2204] px-3 py-1 font-bold text-[#FFD166] hover:bg-[#463608] cursor-pointer"
                >
                  RETRY SAVE
                </button>
              )}
            </div>
          )}

          {liveStats && (
            <div className="grid grid-cols-2 gap-3 border-2 border-[#2E2D4D] bg-[#0E0C2B] px-4 py-2.5 text-xs sm:grid-cols-6">
              <div>
                <div className="text-[10px] text-[#AAA7CE]">DISTANCE</div>
                <div className="font-bold text-[#3DE8E0]">{liveStats.distance_m}m</div>
              </div>
              <div>
                <div className="text-[10px] text-[#AAA7CE]">WAVE / AFFINITY</div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#FF7A1A]">W{liveStats.wave}</span>
                  <AffinityTag affinity={liveStats.affinity} />
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#AAA7CE]">RANK</div>
                <div className="mt-0.5">
                  <RankBadge rank={liveStats.rank} />
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#AAA7CE]">KILLS</div>
                <div className="font-bold text-[#F2F0FF]">
                  {liveStats.kills_by_type.beetle +
                    liveStats.kills_by_type.wasp +
                    liveStats.kills_by_type.wizard +
                    liveStats.kills_by_type.golem}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#AAA7CE]">MAX COMBO</div>
                <div className="font-bold text-[#FFD166]">x{liveStats.max_kick_combo}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#AAA7CE]">TIME</div>
                <div className="font-bold text-[#3DE8E0]">{(liveStats.duration_ms / 1000).toFixed(1)}s</div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Notice + Compact Leaderboard */}
        {open && (
          <div className="md:hidden space-y-4">
            <div className="border-2 border-[#FF7A1A] bg-[#1e0b05] p-4 text-center">
              <h3 className="font-headline text-sm font-bold text-[#FF7A1A]">PLAY ON DESKTOP</h3>
              <p className="mt-1.5 text-xs text-[#F2F0FF]">
                Aether Blade requires a desktop keyboard. Open this page on desktop to play!
              </p>
            </div>
            <LeaderboardView compact />
          </div>
        )}
      </div>
      <WalletInfoModal open={walletInfoOpen} onClose={() => setWalletInfoOpen(false)} />
    </div>
  );
}
