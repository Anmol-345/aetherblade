'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { shortenAddress, useVaraWallet } from '@/lib/vara/walletContext';
import { WalletInfoModal } from './WalletInfoModal';

export function Navbar() {
  const pathname = usePathname();
  const [walletInfoOpen, setWalletInfoOpen] = useState(false);
  const {
    status,
    account,
    accounts,
    username,
    signature,
    connectWallet,
    selectAccount,
    disconnect,
    signOwnershipProof,
  } = useVaraWallet();

  // The landing page renders its full-bleed transparent Stitch hero header
  if (pathname === '/') return null;

  const navLinks = [
    { href: '/', label: 'HOME' },
    { href: '/play', label: 'PLAY' },
    { href: '/how-to-play', label: 'HOW TO PLAY' },
    { href: '/leaderboard', label: 'LEADERBOARD' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-[#2E2D4D] bg-[#0E0C2B]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-[0.16em] text-[#3DE8E0] drop-shadow-[0_0_8px_rgba(61,232,224,0.55)] whitespace-nowrap"
            >
              <img src="/logo.png" alt="Aether Blade" className="h-7 w-7 object-contain" />
              <span className="font-headline text-[#F2F0FF]">AETHER BLADE</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
              {navLinks.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`border px-2 py-1 text-[11px] sm:px-2.5 sm:text-xs font-bold tracking-wider transition ${
                      active
                        ? 'border-[#3DE8E0] bg-[#1A1745] text-[#3DE8E0] shadow-neon-cyan'
                        : 'border-transparent text-[#AAA7CE] hover:border-[#2E2D4D] hover:text-[#3DE8E0]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {status === 'loading' && (
              <span className="border border-[#2E2D4D] bg-[#0E0C2B] px-3 py-1 text-xs text-[#AAA7CE]">
                CHECKING...
              </span>
            )}

            {status === 'no-extension' && (
              <a
                href="https://www.subwallet.app/"
                target="_blank"
                rel="noreferrer"
                className="border border-[#FF7A1A] bg-[#2a1204] px-3 py-1 text-xs font-bold text-[#FF7A1A] hover:bg-[#3f1c07]"
              >
                INSTALL WALLET
              </a>
            )}

            {status === 'disconnected' && (
              <button onClick={connectWallet} className="cyber-btn px-3 py-1 text-xs font-bold">
                CONNECT WALLET
              </button>
            )}

            {status === 'connected' && account && (
              <div className="flex flex-wrap items-center gap-2">
                {accounts.length > 1 ? (
                  <>
                    <select
                      aria-label="Select Vara account"
                      value={account.address}
                      onChange={(e) => selectAccount(e.target.value)}
                      className="border border-[#2E2D4D] bg-[#0E0C2B] px-2 py-1 text-xs text-[#F2F0FF]"
                    >
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address}>
                          {a.address === account.address && username
                            ? username
                            : a.name
                              ? `${a.name} (${shortenAddress(a.address)})`
                              : shortenAddress(a.address)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setWalletInfoOpen(true)}
                      className="border border-[#3DE8E0] bg-[#1A1745] px-2.5 py-1 text-xs font-bold text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B] cursor-pointer"
                    >
                      {username || shortenAddress(account.address)}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setWalletInfoOpen(true)}
                    className="border border-[#3DE8E0] bg-[#1A1745] px-2.5 py-1 text-xs font-bold text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B] cursor-pointer"
                  >
                    {username || shortenAddress(account.address)}
                  </button>
                )}

                {!signature && (
                  <button
                    onClick={signOwnershipProof}
                    className="border border-[#FFD166] bg-[#292203] px-2.5 py-1 text-xs font-bold text-[#FFD166] hover:bg-[#3f3506]"
                  >
                    SIGN PROOF
                  </button>
                )}

                <button
                  onClick={disconnect}
                  className="border border-[#2E2D4D] bg-[#1A1745] px-2 py-1 text-xs text-[#AAA7CE] hover:border-[#FF5449] hover:text-[#FF5449]"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <WalletInfoModal open={walletInfoOpen} onClose={() => setWalletInfoOpen(false)} />
    </>
  );
}
