'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AffinityTag, RankBadge } from './CyberUI';
import {
  VARA_NETWORK_NAME,
  getSubscanAccountUrl,
  getSubscanExtrinsicUrl,
  isProgramConfigured,
  shortenAddress,
} from '@/lib/vara/config';
import { useVaraWallet } from '@/lib/vara/walletContext';
import type {
  ContractAffinity,
  GlobalStatsDTO,
  LeaderboardEntryDTO,
  RunRecordDTO,
} from '@/lib/vara/types';

type FilterTab = 'ALL' | ContractAffinity;

const TABS: { id: FilterTab; label: string; activeCls: string }[] = [
  { id: 'ALL', label: 'ALL RUNNERS', activeCls: 'border-[#00ffff] bg-[#082244] text-[#00ffff] shadow-neon-cyan' },
  { id: 'Fire', label: 'FIRE', activeCls: 'border-[#ff4400] bg-[#2a0c02] text-[#ff4400] shadow-neon-fire' },
  { id: 'Ice', label: 'ICE', activeCls: 'border-[#44ddff] bg-[#052333] text-[#44ddff]' },
  { id: 'Earth', label: 'EARTH', activeCls: 'border-[#88aa22] bg-[#1a2404] text-[#aadd33]' },
  { id: 'Wind', label: 'WIND', activeCls: 'border-[#77ffaa] bg-[#042416] text-[#88ffbb]' },
];

function decodeHexIfNeeded(val: string): string {
  if (val.startsWith('0x')) {
    try {
      const clean = val.slice(2);
      let out = '';
      for (let i = 0; i < clean.length; i += 2) {
        out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
      }
      return out;
    } catch {
      return val;
    }
  }
  return val;
}

export function LeaderboardView({ compact = false }: { compact?: boolean }) {
  const { account, profile, username, saveState, runTxMap, connectWallet, refreshProfile } =
    useVaraWallet();
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [viewMode, setViewMode] = useState<'leaderboard' | 'myRuns'>('leaderboard');
  const [entries, setEntries] = useState<LeaderboardEntryDTO[]>([]);
  const [myRuns, setMyRuns] = useState<RunRecordDTO[]>([]);
  const [loadingMyRuns, setLoadingMyRuns] = useState(false);
  const [stats, setStats] = useState<GlobalStatsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadData = useCallback(async () => {
    if (!isProgramConfigured()) {
      setLoading(false);
      return;
    }
    try {
      const { fetchLeaderboard, fetchGlobalStats, decodeActorId } = await import('@/lib/vara/client');
      const affArg = filter === 'ALL' ? null : filter;
      const limit = compact ? 10 : 100;
      const [lb, gs] = await Promise.all([
        fetchLeaderboard(affArg, 0, limit),
        fetchGlobalStats(0, 5),
      ]);
      const normalized = await Promise.all(
        lb.entries.map(async (e) => ({
          ...e,
          playerSs58: await decodeActorId(e.player),
        })),
      );
      setEntries(normalized as LeaderboardEntryDTO[]);
      setStats(gs);
      setError(null);
      setLastUpdated(new Date());
      refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Vara leaderboard');
    } finally {
      setLoading(false);
    }
  }, [filter, compact, refreshProfile]);

  const loadMyRuns = useCallback(async () => {
    if (!account?.address || !isProgramConfigured()) {
      setMyRuns([]);
      return;
    }
    setLoadingMyRuns(true);
    try {
      const [runsRes, txRes] = await Promise.all([
        import('@/lib/vara/client').then((m) => m.fetchPlayerRuns(account.address, 0, 20)),
        fetch(`/api/player/runs?player_address=${encodeURIComponent(account.address)}`)
          .then((r) => (r.ok ? r.json() : { txBySession: {} }))
          .catch(() => ({ txBySession: {} })),
      ]);
      const serverTxMap: Record<string, { tx_hash: string; block_hash: string }> =
        txRes?.txBySession || {};

      const merged = runsRes.runs.map((run) => {
        const serverTx = serverTxMap[run.session_id];
        return {
          ...run,
          tx_hash: serverTx?.tx_hash,
          block_hash: serverTx?.block_hash,
        };
      });
      setMyRuns(merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load player runs');
    } finally {
      setLoadingMyRuns(false);
    }
  }, [account?.address]);

  useEffect(() => {
    setLoading(true);
    loadData();
    const timer = setInterval(loadData, 12_000);
    return () => clearInterval(timer);
  }, [loadData]);

  useEffect(() => {
    if (viewMode === 'myRuns') {
      loadMyRuns();
    }
  }, [viewMode, loadMyRuns, saveState.state]);

  // Subscribe to live on-chain RunSubmitted events for immediate refresh
  useEffect(() => {
    if (!isProgramConfigured()) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;
    import('@/lib/vara/client')
      .then(async ({ subscribeRunSubmitted }) => {
        const stop = await subscribeRunSubmitted(() => {
          if (!cancelled) {
            loadData();
            if (viewMode === 'myRuns') loadMyRuns();
          }
        });
        if (cancelled) stop();
        else unsub = stop;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [loadData, loadMyRuns, viewMode]);

  const myIdx = account
    ? entries.findIndex((e) => {
        const ss58 = (e as LeaderboardEntryDTO & { playerSs58?: string }).playerSs58;
        return ss58 === account.address || e.player === account.address;
      })
    : -1;

  if (!isProgramConfigured()) {
    return (
      <div className="cyber-panel p-6 text-center">
        <p className="text-sm font-bold text-[#ffcc44]">PROGRAM ID NOT CONFIGURED</p>
        <p className="mt-2 text-xs text-[#8fb4db]">
          Deploy the Vara smart contract and set{' '}
          <code className="text-[#00ffcc]">NEXT_PUBLIC_PROGRAM_ID</code> in{' '}
          <code className="text-[#00ffcc]">.env.local</code> to load live on-chain rankings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!compact && stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="cyber-panel p-3">
            <div className="text-[11px] text-[#6b85a6]">TOTAL RUNNERS</div>
            <div className="mt-1 text-xl font-bold text-[#00ffcc]">{stats.total_players}</div>
          </div>
          <div className="cyber-panel p-3">
            <div className="text-[11px] text-[#6b85a6]">LOGGED RUNS</div>
            <div className="mt-1 text-xl font-bold text-[#00ffff]">{stats.total_runs}</div>
          </div>
          <div className="cyber-panel p-3">
            <div className="text-[11px] text-[#6b85a6]">ENEMIES SLAIN</div>
            <div className="mt-1 text-xl font-bold text-[#ff8822]">{stats.total_kills}</div>
          </div>
          <div className="cyber-panel p-3">
            <div className="text-[11px] text-[#6b85a6]">RECORD DISTANCE</div>
            <div className="mt-1 text-xl font-bold text-[#ffee44]">{stats.best_distance}m</div>
          </div>
        </div>
      )}

      {saveState.state === 'saving' && (
        <div className="border-2 border-[#3DE8E0] bg-[#0E0C2B] px-4 py-2 text-xs font-bold text-[#3DE8E0] uppercase">
          LOGGING {saveState.distance}m RUN ON-CHAIN IN BACKGROUND...
        </div>
      )}
      {saveState.state === 'confirmed' && (
        <div className="border-2 border-[#3DE8E0] bg-[#062116] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#00ff88]">
            ✓ BACKGROUND LOG CONFIRMED ({saveState.distance}m · {saveState.playerName})
          </span>
          {saveState.txHash.startsWith('0x') && (
            <a
              href={getSubscanExtrinsicUrl(saveState.txHash)}
              target="_blank"
              rel="noreferrer"
              className="border border-[#3DE8E0] bg-[#0E0C2B] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B]"
            >
              SUBSCAN TX: {shortenAddress(saveState.txHash, 8, 6)} ↗
            </a>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setViewMode('leaderboard');
                setFilter(t.id);
              }}
              className={`border px-3 py-1.5 text-xs font-bold tracking-wider transition cursor-pointer ${
                viewMode === 'leaderboard' && filter === t.id
                  ? t.activeCls
                  : 'border-[#183d66] bg-[#060b1a] text-[#8fb4db] hover:border-[#00d8ff]'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'myRuns' ? 'leaderboard' : 'myRuns')}
            className={`border px-3 py-1.5 text-xs font-bold tracking-wider transition cursor-pointer ${
              viewMode === 'myRuns'
                ? 'border-[#9B2FE0] bg-[#241247] text-[#3DE8E0] shadow-neon-cyan'
                : 'border-[#9B2FE0] bg-[#140e30] text-[#E6CEFF] hover:border-[#3DE8E0] hover:text-[#3DE8E0]'
            }`}
          >
            MY RUNS
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#6b85a6]">
          {lastUpdated && <span>LIVE · {lastUpdated.toLocaleTimeString()}</span>}
          <button
            onClick={() => (viewMode === 'myRuns' ? loadMyRuns() : loadData())}
            className="cyber-btn px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            REFRESH
          </button>
        </div>
      </div>

      {account && (
        <div className="cyber-panel flex flex-wrap items-center justify-between gap-2 border-[#00ffcc] px-4 py-2.5">
          <div className="text-xs">
            <span className="text-[#8fb4db]">MY STATUS: </span>
            <span className="font-bold text-[#00ffcc]">
              {username || profile?.name || shortenAddress(account.address)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
            <span className="text-[#00ffff]">
              BEST DISTANCE:{' '}
              {(
                profile?.best_distance ??
                (myIdx >= 0 ? entries[myIdx]?.distance_m : 0) ??
                0
              ).toLocaleString()}
              m
            </span>
            <span className="text-[#ffee44]">
              {myIdx >= 0
                ? `RANK #${myIdx + 1} IN ${filter === 'ALL' ? 'GLOBAL TOP 100' : filter.toUpperCase()}`
                : 'NOT IN THIS TOP LIST YET — LAUNCH GAME TO RANK'}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="border border-[#ff4444] bg-[#26070c] px-4 py-3 text-xs text-[#ff8888]">
          {error}
        </div>
      )}

      {viewMode === 'myRuns' ? (
        <div className="cyber-panel overflow-x-auto">
          {!account ? (
            <div className="px-4 py-8 text-center space-y-3">
              <p className="text-xs text-[#8fb4db]">
                Connect your Vara wallet to inspect your logged runs and Subscan transaction links.
              </p>
              <button onClick={connectWallet} className="cyber-btn px-4 py-1.5 text-xs font-bold">
                CONNECT WALLET
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#183d66] bg-[#060b1a] text-[#6b85a6]">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">AFFINITY</th>
                  <th className="px-4 py-3 text-right">DISTANCE</th>
                  <th className="px-4 py-3 text-right">WAVE</th>
                  <th className="px-4 py-3">RANK</th>
                  <th className="px-4 py-3 text-right">TIME</th>
                  <th className="px-4 py-3 text-right">SUBSCAN</th>
                </tr>
              </thead>
              <tbody>
                {loadingMyRuns ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#8fb4db] uppercase">
                      LOADING YOUR ON-CHAIN RUNS...
                    </td>
                  </tr>
                ) : myRuns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#8fb4db]">
                      No runs recorded for this wallet yet. Play a run on /play!
                    </td>
                  </tr>
                ) : (
                  myRuns.map((run, idx) => {
                    const txHash = run.tx_hash || runTxMap[run.session_id]?.tx_hash;
                    const txUrl = txHash
                      ? getSubscanExtrinsicUrl(txHash)
                      : getSubscanAccountUrl(account.address);
                    return (
                      <tr
                        key={`${run.session_id}-${run.seq}`}
                        className="border-b border-[#0f2244] hover:bg-[#0a152e]"
                      >
                        <td className="px-4 py-2.5 font-mono font-bold text-[#00ffff]">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2.5">
                          <AffinityTag affinity={run.affinity} />
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#00ffcc]">
                          {run.distance_m.toLocaleString()}m
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#ff8822]">
                          W{run.wave}
                        </td>
                        <td className="px-4 py-2.5">
                          <RankBadge rank={run.rank} />
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-[#AAA7CE]">
                          {(run.duration_ms / 1000).toFixed(1)}s
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <a
                            href={txUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block border border-[#3DE8E0] bg-[#0E0C2B] px-2.5 py-1 font-mono text-[11px] font-bold text-[#3DE8E0] hover:bg-[#3DE8E0] hover:text-[#0E0C2B]"
                          >
                            {txHash ? `TX ${shortenAddress(txHash, 6, 4)} ↗` : 'SUBSCAN ↗'}
                          </a>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="cyber-panel overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#183d66] bg-[#060b1a] text-[#6b85a6]">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">RUNNER</th>
                <th className="px-4 py-3">AFFINITY</th>
                <th className="px-4 py-3 text-right">DISTANCE</th>
                <th className="px-4 py-3 text-right">WAVE</th>
                <th className="px-4 py-3">RANK</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#8fb4db] uppercase">
                    QUERYING {VARA_NETWORK_NAME}...
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#8fb4db]">
                    No runs logged yet for this filter. Launch the game to claim #1!
                  </td>
                </tr>
              ) : (
                entries.map((row, i) => {
                  const ss58 =
                    (row as LeaderboardEntryDTO & { playerSs58?: string }).playerSs58 || row.player;
                  const isMe = Boolean(account && ss58 === account.address);
                  return (
                    <tr
                      key={`${row.player}-${row.seq}`}
                      className={`border-b border-[#0f2244] transition ${
                        isMe ? 'bg-[#082838] text-[#ffffff]' : 'hover:bg-[#0a152e]'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-bold text-[#00ffff]">
                        {i === 0 ? '★ 1' : i + 1}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-[#d9ebff]">
                          {decodeHexIfNeeded(row.name)}
                          {isMe && (
                            <span className="ml-2 border border-[#00ffcc] px-1 text-[10px] text-[#00ffcc]">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#6b85a6]">{shortenAddress(ss58)}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <AffinityTag affinity={row.affinity} />
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#00ffcc]">
                        {row.distance_m}m
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#ff8822]">
                        W{row.wave}
                      </td>
                      <td className="px-4 py-2.5">
                        <RankBadge rank={row.rank} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
