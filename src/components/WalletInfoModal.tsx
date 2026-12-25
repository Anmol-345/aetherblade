'use client';

import React, { useState } from 'react';
import { useVaraWallet } from '@/lib/vara/walletContext';

export function WalletInfoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { account, username, disconnect } = useVaraWallet();
  const [copied, setCopied] = useState(false);

  if (!open || !account) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(account.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0E0C2B]/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-info-title"
        className="w-[440px] max-w-[92vw] border-2 border-[#3DE8E0] bg-[#1A1745] p-5 text-[#F2F0FF] glow-cyan-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-4 flex items-center justify-between gap-3 border-b-2 border-[#2E2D4D] pb-3">
          <h2
            id="wallet-info-title"
            className="font-headline text-base font-bold uppercase tracking-wider text-[#F2F0FF]"
          >
            RUNNER IDENTITY
          </h2>
          <button
            type="button"
            aria-label="Close wallet info"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border-2 border-[#2E2D4D] bg-[#24205C] text-xs font-bold text-[#F2F0FF] hover:border-[#3DE8E0] hover:text-[#3DE8E0] cursor-pointer"
          >
            ✕
          </button>
        </header>

        <div className="space-y-4">
          <div className="border-2 border-[#2E2D4D] bg-[#0E0C2B] p-3">
            <div className="font-label text-[10px] uppercase tracking-widest text-[#AAA7CE]">
              USERNAME
            </div>
            <div className="mt-1 font-mono text-base font-bold text-[#3DE8E0]">
              {username || 'ASSIGNING...'}
            </div>
          </div>

          <div className="border-2 border-[#2E2D4D] bg-[#0E0C2B] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[10px] uppercase tracking-widest text-[#AAA7CE]">
                WALLET ADDRESS
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="border border-[#3DE8E0] bg-[#1A1745] px-2 py-0.5 font-label text-[10px] font-bold uppercase text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B] cursor-pointer"
              >
                {copied ? 'COPIED' : 'COPY'}
              </button>
            </div>
            <div className="mt-1.5 break-all font-mono text-xs leading-relaxed text-[#F2F0FF]">
              {account.address}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                disconnect();
                onClose();
              }}
              className="border border-[#FF5449] bg-[#260909] px-3 py-1.5 font-label text-[11px] font-bold uppercase tracking-wider text-[#FF5449] hover:bg-[#3d0e0e] cursor-pointer"
            >
              DISCONNECT
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border-2 border-[#3DE8E0] bg-[#3DE8E0] px-4 py-1.5 font-label text-[11px] font-bold uppercase tracking-wider text-[#0E0C2B] hover:brightness-110 cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
