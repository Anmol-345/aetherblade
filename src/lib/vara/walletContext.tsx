'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  hashEventLogSync,
  subscribeGameEvents,
  type RunEndedPayload,
  type RunStatsPayload,
} from '@/game/bridge';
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

export type RunSaveState =
  | { state: 'idle' }
  | { state: 'saving'; distance: number }
  | { state: 'confirmed'; distance: number; txHash: string; blockHash: string; playerName: string }
  | { state: 'failed'; distance: number; error: string; sessionId: string; run: RunEndedPayload };

export interface StoredRunTx {
  tx_hash: string;
  block_hash: string;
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
  liveStats: RunStatsPayload | null;
  saveState: RunSaveState;
  runTxMap: Record<string, StoredRunTx>;
  connectWallet: () => Promise<void>;
  selectAccount: (address: string) => void;
  disconnect: () => void;
  signOwnershipProof: () => Promise<string | null>;
  clearSignature: () => void;
  refreshProfile: () => Promise<void>;
  retrySave: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

const STORAGE_SELECTED_ADDR = 'aether_blade_wallet_addr';
const STORAGE_SIG_PREFIX = `aether_blade_sig_v2_${VARA_NETWORK_NAME.toLowerCase().replace(/\s+/g, '_')}_`;
const STORAGE_USERNAME_PREFIX = 'aether_blade_username_';
const STORAGE_TXS_PREFIX = 'aether_blade_txs_';

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>('loading');
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [account, setAccount] = useState<WalletAccount | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [profile, setProfile] = useState<PlayerProfileDTO | null>(null);
  const [assignedUsername, setAssignedUsername] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [liveStats, setLiveStats] = useState<RunStatsPayload | null>(null);
  const [saveState, setSaveState] = useState<RunSaveState>({ state: 'idle' });
  const [runTxMap, setRunTxMap] = useState<Record<string, StoredRunTx>>({});

  const accountRef = useRef(account);
  const signatureRef = useRef(signature);
  const usernameRef = useRef<string | null>(null);
  const activeSessionRef = useRef<string | null>(null);
  const latestStatsRef = useRef<RunStatsPayload | null>(null);
  const runSubmittedRef = useRef<boolean>(false);

  const effectiveUsername = profile?.name || assignedUsername;
  const isConnected = status === 'connected' && Boolean(account);

  useEffect(() => {
    accountRef.current = account;
    signatureRef.current = signature;
    usernameRef.current = effectiveUsername;
  }, [account, signature, effectiveUsername]);

  const loadSavedSig = useCallback((addr: string): string | null => {
    try {
      return window.localStorage.getItem(STORAGE_SIG_PREFIX + addr);
    } catch {
      return null;
    }
  }, []);

  const loadSavedTxs = useCallback((addr: string): Record<string, StoredRunTx> => {
    try {
      const raw = window.localStorage.getItem(STORAGE_TXS_PREFIX + addr);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }, []);

  const persistRunTx = useCallback((addr: string, sessionId: string, txHash: string, blockHash: string) => {
    if (!addr || !sessionId || !txHash) return;
    setRunTxMap((prev) => {
      const next = { ...prev, [sessionId]: { tx_hash: txHash, block_hash: blockHash } };
      try {
        window.localStorage.setItem(STORAGE_TXS_PREFIX + addr, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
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

  useEffect(() => {
    if (!account?.address) {
      setRunTxMap({});
      return;
    }
    setRunTxMap(loadSavedTxs(account.address));
  }, [account?.address, loadSavedTxs]);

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
  }, [account?.address, ensureUsernameForAddress, loadSavedTxs]);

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

  const submitEndedRun = useCallback(
    async (sessionId: string, run: RunEndedPayload) => {
      const acc = accountRef.current;
      const sig = signatureRef.current;
      if (!acc || !sig) {
        setSaveState({
          state: 'failed',
          distance: run.distance_m,
          error: 'Wallet or signature missing — connect wallet & sign ownership proof, then click Retry.',
          sessionId,
          run,
        });
        return;
      }

      runSubmittedRef.current = true;
      setSaveState({ state: 'saving', distance: run.distance_m });
      try {
        const res = await fetch('/api/run/submit', {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId,
            player_address: acc.address,
            signature: sig,
            ...run,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            clearSignature();
          }
          throw new Error(data?.error || 'Submission failed');
        }
        const txHash = data.tx_hash || data.block_hash || 'confirmed';
        const blockHash = data.block_hash || '';
        persistRunTx(acc.address, sessionId, txHash, blockHash);
        setSaveState({
          state: 'confirmed',
          distance: run.distance_m,
          txHash,
          blockHash,
          playerName: data.player_name || usernameRef.current || 'REGISTERED',
        });
        refreshProfile();
      } catch (err) {
        setSaveState({
          state: 'failed',
          distance: run.distance_m,
          error: err instanceof Error ? err.message : 'Network error',
          sessionId,
          run,
        });
      }
    },
    [clearSignature, persistRunTx, refreshProfile],
  );

  // Global background game bridge listener (persists even after modal close or route switch)
  useEffect(() => {
    const unsub = subscribeGameEvents(async (ev) => {
      if (ev.type === 'run_started') {
        setSaveState({ state: 'idle' });
        activeSessionRef.current = null;
        latestStatsRef.current = null;
        runSubmittedRef.current = false;
        const acc = accountRef.current;
        if (!acc) return;
        try {
          const res = await fetch('/api/run/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              player_address: acc.address,
              affinity: ev.payload.affinity,
            }),
          });
          const data = await res.json();
          if (res.ok && data.session_id) {
            activeSessionRef.current = data.session_id;
          }
        } catch {
          // Will surface retryable note on run end
        }
      } else if (ev.type === 'run_stats') {
        latestStatsRef.current = ev.payload;
        setLiveStats(ev.payload);
      } else if (ev.type === 'run_ended') {
        latestStatsRef.current = ev.payload;
        setLiveStats(ev.payload);
        if (runSubmittedRef.current) return;
        const acc = accountRef.current;
        const sig = signatureRef.current;
        if (!acc || !sig) {
          setSaveState({ state: 'idle' });
          return;
        }
        const sessId = activeSessionRef.current;
        if (!sessId) {
          setSaveState({
            state: 'failed',
            distance: ev.payload.distance_m,
            error: 'Missing run session token (start a new run after connecting wallet).',
            sessionId: '',
            run: ev.payload,
          });
          return;
        }
        await submitEndedRun(sessId, ev.payload);
      }
    });

    const onPageHide = () => {
      if (runSubmittedRef.current) return;
      const acc = accountRef.current;
      const sig = signatureRef.current;
      const sessId = activeSessionRef.current;
      const stats = latestStatsRef.current;
      if (!acc || !sig || !sessId || !stats || stats.duration_ms < 1000) return;

      runSubmittedRef.current = true;
      const payload = {
        session_id: sessId,
        player_address: acc.address,
        signature: sig,
        ...stats,
        death_cause: 'player_exit',
        event_log_hash: hashEventLogSync([
          { t: 0, e: 'start', d: stats.affinity },
          { t: stats.duration_ms, e: 'exit', d: stats.distance_m },
        ]),
      };
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          '/api/run/submit',
          new Blob([JSON.stringify(payload)], { type: 'application/json' }),
        );
      }
    };

    window.addEventListener('pagehide', onPageHide);
    return () => {
      unsub();
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [submitEndedRun]);

  const retrySave = useCallback(async () => {
    if (saveState.state === 'failed' && saveState.sessionId) {
      await submitEndedRun(saveState.sessionId, saveState.run);
    }
  }, [saveState, submitEndedRun]);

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
    setRunTxMap({});
    setStatus(accounts.length > 0 ? 'disconnected' : 'no-extension');
    try {
      window.localStorage.removeItem(STORAGE_SELECTED_ADDR);
    } catch {
      // ignore
    }
  }, [accounts.length]);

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
        liveStats,
        saveState,
        runTxMap,
        connectWallet,
        selectAccount,
        disconnect,
        signOwnershipProof,
        clearSignature,
        refreshProfile,
        retrySave,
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
