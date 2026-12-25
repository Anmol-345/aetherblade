'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  VARA_NETWORK_NAME,
  VARA_SS58_PREFIX,
  buildOwnershipMessage,
  isProgramConfigured,
  shortenAddress,
} from './config';
import type { PlayerProfileDTO } from './types';

export type WalletStatus = 'loading' | 'no-extension' | 'disconnected' | 'connected';

export interface WalletAccount {
  address: string;
  name?: string;
  source: string;
}

interface WalletContextValue {
  status: WalletStatus;
  accounts: WalletAccount[];
  account: WalletAccount | null;
  signature: string | null;
  profile: PlayerProfileDTO | null;
  username: string | null;
  profileLoading: boolean;
  error: string | null;
  connectWallet: () => Promise<void>;
  selectAccount: (address: string) => void;
  disconnect: () => void;
  signOwnershipProof: () => Promise<string | null>;
  clearSignature: () => void;
  refreshProfile: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

const STORAGE_SELECTED_ADDR = 'aether_blade_wallet_addr';
const STORAGE_SIG_PREFIX = `aether_blade_sig_v2_${VARA_NETWORK_NAME.toLowerCase().replace(/\s+/g, '_')}_`;
const STORAGE_USERNAME_PREFIX = 'aether_blade_username_';

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>('loading');
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [account, setAccount] = useState<WalletAccount | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [profile, setProfile] = useState<PlayerProfileDTO | null>(null);
  const [assignedUsername, setAssignedUsername] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSavedSig = useCallback((addr: string): string | null => {
    try {
      return window.localStorage.getItem(STORAGE_SIG_PREFIX + addr);
    } catch {
      return null;
    }
  }, []);

  const ensureUsernameForAddress = useCallback(async (address: string) => {
    try {
      const cached = window.localStorage.getItem(STORAGE_USERNAME_PREFIX + address);
      if (cached) setAssignedUsername(cached);

      const postRes = await fetch('/api/player/username', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_address: address }),
      });
      if (postRes.ok) {
        const data = await postRes.json();
        if (data?.username) {
          setAssignedUsername(data.username);
          window.localStorage.setItem(STORAGE_USERNAME_PREFIX + address, data.username);
        }
      }
    } catch {
      // Keep cached username if network is temporarily offline
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!account?.address) {
      setProfile(null);
      setAssignedUsername(null);
      return;
    }

    ensureUsernameForAddress(account.address);

    if (!isProgramConfigured()) {
      setProfile(null);
      return;
    }
    setProfileLoading(true);
    try {
      const { fetchPlayerProfile } = await import('./client');
      const p = await fetchPlayerProfile(account.address);
      setProfile(p);
      if (p?.name) {
        setAssignedUsername(p.name);
        try {
          window.localStorage.setItem(STORAGE_USERNAME_PREFIX + account.address, p.name);
        } catch {
          // ignore
        }
      }
    } catch {
      // Keep previous profile on transient RPC hiccup
    } finally {
      setProfileLoading(false);
    }
  }, [account?.address, ensureUsernameForAddress]);

  const discoverExtensions = useCallback(
    async (autoSelectSaved: boolean) => {
      try {
        const { web3Enable, web3Accounts } = await import('@polkadot/extension-dapp');
        const extensions = await web3Enable('Aether Blade');
        if (!extensions || extensions.length === 0) {
          setStatus('no-extension');
          setAccounts([]);
          setAccount(null);
          return [];
        }
        const raw = await web3Accounts({ ss58Format: VARA_SS58_PREFIX });
        const mapped: WalletAccount[] = raw.map((a) => ({
          address: a.address,
          name: a.meta.name,
          source: a.meta.source,
        }));
        setAccounts(mapped);

        if (mapped.length === 0) {
          setStatus('disconnected');
          setAccount(null);
          return mapped;
        }

        const savedAddr = autoSelectSaved
          ? window.localStorage.getItem(STORAGE_SELECTED_ADDR)
          : null;
        const chosen =
          (savedAddr && mapped.find((a) => a.address === savedAddr)) ||
          (!autoSelectSaved ? mapped[0] : null);

        if (chosen) {
          setAccount(chosen);
          setSignature(loadSavedSig(chosen.address));
          setStatus('connected');
        } else {
          setStatus('disconnected');
        }
        return mapped;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to access browser wallet extensions');
        setStatus('disconnected');
        return [];
      }
    },
    [loadSavedSig],
  );

  useEffect(() => {
    discoverExtensions(true);
  }, [discoverExtensions]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const connectWallet = useCallback(async () => {
    setError(null);
    setStatus('loading');
    const found = await discoverExtensions(false);
    if (found.length === 0) {
      setError('Install or unlock SubWallet, Talisman, or Polkadot.js extension');
    } else if (found[0]) {
      try {
        window.localStorage.setItem(STORAGE_SELECTED_ADDR, found[0].address);
      } catch {
        // ignore storage error
      }
    }
  }, [discoverExtensions]);

  const selectAccount = useCallback(
    (address: string) => {
      const match = accounts.find((a) => a.address === address);
      if (!match) return;
      setAccount(match);
      setSignature(loadSavedSig(match.address));
      setStatus('connected');
      setError(null);
      try {
        window.localStorage.setItem(STORAGE_SELECTED_ADDR, match.address);
      } catch {
        // ignore
      }
    },
    [accounts, loadSavedSig],
  );

  const disconnect = useCallback(() => {
    setAccount(null);
    setSignature(null);
    setProfile(null);
    setAssignedUsername(null);
    setStatus(accounts.length > 0 ? 'disconnected' : 'no-extension');
    try {
      window.localStorage.removeItem(STORAGE_SELECTED_ADDR);
    } catch {
      // ignore
    }
  }, [accounts.length]);

  const clearSignature = useCallback(() => {
    setSignature(null);
    if (account?.address) {
      try {
        window.localStorage.removeItem(STORAGE_SIG_PREFIX + account.address);
      } catch {
        // ignore
      }
    }
  }, [account?.address]);

  const signOwnershipProof = useCallback(async (): Promise<string | null> => {
    if (!account) {
      setError('Connect a wallet first');
      return null;
    }
    if (signature) return signature;
    setError(null);
    try {
      const { web3FromSource } = await import('@polkadot/extension-dapp');
      const { stringToHex } = await import('@polkadot/util');
      const injector = await web3FromSource(account.source);
      if (!injector.signer?.signRaw) {
        throw new Error('Wallet extension does not support raw message signing');
      }
      const message = buildOwnershipMessage(account.address);
      const result = await injector.signer.signRaw({
        address: account.address,
        data: stringToHex(message),
        type: 'bytes',
      });
      setSignature(result.signature);
      try {
        window.localStorage.setItem(STORAGE_SIG_PREFIX + account.address, result.signature);
      } catch {
        // ignore
      }
      return result.signature;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Signature declined';
      setError(msg);
      return null;
    }
  }, [account, signature]);

  const effectiveUsername = profile?.name || assignedUsername;
  const isConnected = status === 'connected' && Boolean(account);

  useEffect(() => {
    const w = window as unknown as {
      __AETHER_REQUIRE_WALLET?: boolean;
      __AETHER_WALLET_CONNECTED?: boolean;
    };
    w.__AETHER_REQUIRE_WALLET = true;
    w.__AETHER_WALLET_CONNECTED = isConnected;
  }, [isConnected]);

  return (
    <WalletContext.Provider
      value={{
        status,
        accounts,
        account,
        signature,
        profile,
        username: effectiveUsername,
        profileLoading,
        error,
        connectWallet,
        selectAccount,
        disconnect,
        signOwnershipProof,
        clearSignature,
        refreshProfile,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useVaraWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useVaraWallet must be used inside WalletProvider');
  return ctx;
}

export { shortenAddress };
