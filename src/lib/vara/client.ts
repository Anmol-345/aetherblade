'use client';

import type { HexString } from '@gear-js/api';
import { PROGRAM_ID, VARA_SS58_PREFIX, VARA_WS, isProgramConfigured } from './config';
import type { AffinityIdl, AetherBladeProgramClient } from '../contract/lib';
import type {
  ContractAffinity,
  GlobalStatsDTO,
  LeaderboardPageDTO,
  PlayerProfileDTO,
  PlayerRunsPageDTO,
} from './types';

let apiPromise: Promise<import('@gear-js/api').GearApi> | null = null;
let clientPromise: Promise<AetherBladeProgramClient> | null = null;

async function getApi() {
  if (!apiPromise) {
    apiPromise = (async () => {
      const { GearApi } = await import('@gear-js/api');
      return GearApi.create({ providerAddress: VARA_WS });
    })().catch((err) => {
      apiPromise = null;
      throw err;
    });
  }
  return apiPromise;
}

async function getProgram(): Promise<AetherBladeProgramClient> {
  if (!isProgramConfigured()) {
    throw new Error('NEXT_PUBLIC_PROGRAM_ID is not configured');
  }
  if (!clientPromise) {
    clientPromise = (async () => {
      const api = await getApi();
      const { AetherBladeProgramClient } = await import('../contract/lib');
      return AetherBladeProgramClient.create(api, PROGRAM_ID as HexString);
    })().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

export async function encodeActorId(addressOrHex: string): Promise<HexString> {
  if (/^0x[0-9a-fA-F]{64}$/.test(addressOrHex)) return addressOrHex as HexString;
  const { decodeAddress } = await import('@polkadot/util-crypto');
  const { u8aToHex } = await import('@polkadot/util');
  return u8aToHex(decodeAddress(addressOrHex)) as HexString;
}

export async function decodeActorId(actorHex: string): Promise<string> {
  try {
    if (!/^0x[0-9a-fA-F]{64}$/.test(actorHex)) return actorHex;
    const { encodeAddress } = await import('@polkadot/util-crypto');
    return encodeAddress(actorHex, VARA_SS58_PREFIX);
  } catch {
    return actorHex;
  }
}

function normHash(h: number[] | string): string {
  if (typeof h === 'string') return h.startsWith('0x') ? h : '0x' + h;
  return '0x' + Array.from(h, (b) => Number(b).toString(16).padStart(2, '0')).join('');
}

export async function fetchPlayerProfile(address: string): Promise<PlayerProfileDTO | null> {
  const prog = await getProgram();
  const actor = await encodeActorId(address);
  const res = await prog.getPlayer(actor);
  if (!res) return null;
  return {
    player: res.player,
    name: res.name,
    total_runs: Number(res.total_runs),
    best_distance: Number(res.best_distance),
    best_wave: Number(res.best_wave),
    total_kills: Number(res.total_kills),
    favorite_affinity: res.favorite_affinity as ContractAffinity,
    registered_at: Number(res.registered_at),
  };
}

export async function fetchLeaderboard(
  affinity: ContractAffinity | null,
  offset = 0,
  limit = 100,
): Promise<LeaderboardPageDTO> {
  const prog = await getProgram();
  const page = await prog.getLeaderboard(affinity as AffinityIdl | null, offset, limit);
  return {
    total: Number(page.total),
    entries: page.entries.map((e) => ({
      player: e.player,
      name: e.name,
      affinity: e.affinity as ContractAffinity,
      distance_m: Number(e.distance_m),
      wave: Number(e.wave),
      rank: String(e.rank),
      submitted_at: Number(e.submitted_at),
      seq: Number(e.seq),
    })),
  };
}

export async function fetchPlayerRuns(
  address: string,
  offset = 0,
  limit = 20,
): Promise<PlayerRunsPageDTO> {
  const prog = await getProgram();
  const actor = await encodeActorId(address);
  const page = await prog.getPlayerRuns(actor, offset, limit);
  return {
    total: Number(page.total),
    runs: page.runs.map((r) => ({
      session_id: r.session_id,
      affinity: r.affinity as ContractAffinity,
      distance_m: Number(r.distance_m),
      wave: Number(r.wave),
      rank: String(r.rank),
      duration_ms: Number(r.duration_ms),
      biome_reached: Number(r.biome_reached),
      kills_by_type: {
        beetle: Number(r.kills_by_type.beetle),
        wasp: Number(r.kills_by_type.wasp),
        wizard: Number(r.kills_by_type.wizard),
        golem: Number(r.kills_by_type.golem),
      },
      spells_cast_by_type: {
        fire: Number(r.spells_cast_by_type.fire),
        ice: Number(r.spells_cast_by_type.ice),
        earth: Number(r.spells_cast_by_type.earth),
        wind: Number(r.spells_cast_by_type.wind),
        volt: Number(r.spells_cast_by_type.volt),
        cryo: Number(r.spells_cast_by_type.cryo),
      },
      max_kick_combo: Number(r.max_kick_combo),
      damage_taken: Number(r.damage_taken),
      death_cause: r.death_cause,
      event_log_hash: normHash(r.event_log_hash),
      submitted_at: Number(r.submitted_at),
      seq: Number(r.seq),
    })),
  };
}

export async function fetchGlobalStats(offset = 0, limit = 5): Promise<GlobalStatsDTO> {
  const prog = await getProgram();
  const st = await prog.getGlobalStats(offset, limit);
  return {
    total_players: Number(st.total_players),
    total_runs: Number(st.total_runs),
    total_kills: Number(st.total_kills),
    best_distance: Number(st.best_distance),
    top_player_name: st.top_player_name ?? null,
    paused: Boolean(st.paused),
    admin: st.admin,
    operator: st.operator,
    total_recent: Number(st.total_recent),
    recent_runs: (st.recent_runs || []).map((item) => ({
      player: item.player,
      name: item.name,
      run: {
        session_id: item.run.session_id,
        affinity: item.run.affinity as ContractAffinity,
        distance_m: Number(item.run.distance_m),
        wave: Number(item.run.wave),
        rank: String(item.run.rank),
        duration_ms: Number(item.run.duration_ms),
        biome_reached: Number(item.run.biome_reached),
        kills_by_type: item.run.kills_by_type,
        spells_cast_by_type: item.run.spells_cast_by_type,
        max_kick_combo: Number(item.run.max_kick_combo),
        damage_taken: Number(item.run.damage_taken),
        death_cause: item.run.death_cause,
        event_log_hash: normHash(item.run.event_log_hash),
        submitted_at: Number(item.run.submitted_at),
        seq: Number(item.run.seq),
      },
    })),
  };
}

export async function subscribeRunSubmitted(cb: () => void): Promise<() => void> {
  const prog = await getProgram();
  return prog.subscribeRunSubmitted(() => {
    cb();
  });
}
