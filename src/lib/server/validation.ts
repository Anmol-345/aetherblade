import { signatureVerify, cryptoWaitReady } from '@polkadot/util-crypto';
import { buildOwnershipMessage } from '../vara/config';
import type { AffinityStr } from './sessionStore';

export interface SubmittedRunPayload {
  session_id: string;
  player_address: string;
  signature: string;
  affinity: AffinityStr;
  distance_m: number;
  wave: number;
  rank: string;
  duration_ms: number;
  biome_reached: number;
  kills_by_type: {
    beetle: number;
    wasp: number;
    wizard: number;
    golem: number;
  };
  spells_cast_by_type: {
    FIRE: number;
    ICE: number;
    EARTH: number;
    WIND: number;
    VOLT: number;
    CRYO: number;
  };
  max_kick_combo: number;
  damage_taken: number;
  death_cause: string;
  event_log_hash: string;
}

const VALID_AFFINITIES = new Set<string>(['FIRE', 'ICE', 'EARTH', 'WIND']);

export async function verifyWalletOwnership(address: string, signature: string): Promise<boolean> {
  if (!address || !signature || !/^0x[0-9a-fA-F]+$/.test(signature)) {
    return false;
  }
  await cryptoWaitReady();
  try {
    const msg = buildOwnershipMessage(address);
    const res = signatureVerify(msg, signature, address);
    return res.isValid;
  } catch {
    return false;
  }
}

export function expectedRankForDistance(distM: number): string {
  if (distM > 3000) return 'CYBER LEGEND';
  if (distM > 1500) return 'BLADE MASTER';
  if (distM > 500) return 'AETHER ADEPT';
  return 'STREET RUNNER';
}

export function validateRunData(
  run: SubmittedRunPayload,
  serverElapsedMs: number,
  sessionAffinity: AffinityStr,
): { ok: true } | { ok: false; reason: string } {
  if (!VALID_AFFINITIES.has(run.affinity)) {
    return { ok: false, reason: 'Invalid affinity' };
  }
  if (run.affinity !== sessionAffinity) {
    return { ok: false, reason: 'Affinity mismatch against session start' };
  }
  if (!Number.isInteger(run.distance_m) || run.distance_m < 0 || run.distance_m > 250_000) {
    return { ok: false, reason: 'Invalid distance_m' };
  }
  if (!Number.isInteger(run.duration_ms) || run.duration_ms < 250) {
    return { ok: false, reason: 'Run duration too short' };
  }
  // Server elapsed wall-clock check (+4s grace for frame scheduling / startup latency)
  if (run.duration_ms > serverElapsedMs + 4000) {
    return { ok: false, reason: `Claimed duration (${run.duration_ms}ms) exceeds server elapsed time (${serverElapsedMs}ms)` };
  }

  // Wave check: GameScene formula wave = Math.max(1, Math.floor(distance / 600) + 1)
  const expectedWave = Math.max(1, Math.floor(run.distance_m / 600) + 1);
  if (run.wave !== expectedWave) {
    return { ok: false, reason: `Wave mismatch: got ${run.wave}, expected ${expectedWave} for ${run.distance_m}m` };
  }

  // Rank check
  const expectedRank = expectedRankForDistance(run.distance_m);
  if (run.rank !== expectedRank) {
    return { ok: false, reason: `Rank mismatch: got ${run.rank}, expected ${expectedRank}` };
  }

  // Biome reached check (switches every 350m mod 4; 0 always reachable)
  if (!Number.isInteger(run.biome_reached) || run.biome_reached < 0 || run.biome_reached > 3) {
    return { ok: false, reason: 'Invalid biome_reached' };
  }
  if (run.distance_m < run.biome_reached * 350) {
    return { ok: false, reason: `Biome ${run.biome_reached} unreachable at ${run.distance_m}m` };
  }

  // Physics upper bound on distance for duration_ms across wave speed escalation:
  // baseSpeed = 220 * (1 + (wave - 1) * 0.08) px/s, 12 px = 1m.
  // Burst caps: dash 2.45x (0.15s / 0.45s cd), kick3 2.05x, ice dash 770 px/s (0.45s / 3s cd),
  // volt blink +280 px (+23.33m) per 3s cd. Allow 1.25x safety headroom + 25m grace.
  const durationSec = run.duration_ms / 1000;
  const maxBasePx = 220 * (1 + (run.wave - 1) * 0.08);
  const maxEffectiveMetersPerSec = (maxBasePx * 1.65) / 12 + 23.33 / 3.0;
  const maxPossibleDistance = Math.ceil(durationSec * maxEffectiveMetersPerSec * 1.25 + 25);
  if (run.distance_m > maxPossibleDistance) {
    return {
      ok: false,
      reason: `Distance ${run.distance_m}m exceeds physical cap ${maxPossibleDistance}m for ${durationSec.toFixed(1)}s`,
    };
  }

  // Kills check against enemy spawn interval floor (min 1.0s at wave >= 9)
  const k = run.kills_by_type;
  if (
    !k ||
    k.beetle < 0 ||
    k.wasp < 0 ||
    k.wizard < 0 ||
    k.golem < 0 ||
    ![k.beetle, k.wasp, k.wizard, k.golem].every(Number.isInteger)
  ) {
    return { ok: false, reason: 'Invalid kills_by_type' };
  }
  const totalKills = k.beetle + k.wasp + k.wizard + k.golem;
  if (run.wave === 1 && (k.wizard > 0 || k.golem > 0)) {
    return { ok: false, reason: 'Wizard/Golem cannot spawn in wave 1' };
  }
  const minSpawnRateSec = Math.max(1.0, 3.5 - run.wave * 0.3);
  const maxPlausibleKills = Math.ceil((durationSec / minSpawnRateSec) * 1.5) + 6;
  if (totalKills > maxPlausibleKills) {
    return { ok: false, reason: `Total kills (${totalKills}) exceed spawn cap (${maxPlausibleKills})` };
  }

  // Spells cast check (3.0s spell cooldown)
  const sp = run.spells_cast_by_type;
  if (
    !sp ||
    ![sp.FIRE, sp.ICE, sp.EARTH, sp.WIND, sp.VOLT, sp.CRYO].every(
      (v) => Number.isInteger(v) && v >= 0,
    )
  ) {
    return { ok: false, reason: 'Invalid spells_cast_by_type' };
  }
  const totalSpells = sp.FIRE + sp.ICE + sp.EARTH + sp.WIND + sp.VOLT + sp.CRYO;
  const maxSpells = Math.floor(durationSec / 2.85) + 2;
  if (totalSpells > maxSpells) {
    return { ok: false, reason: `Total spells (${totalSpells}) exceed cooldown cap (${maxSpells})` };
  }

  if (!Number.isInteger(run.max_kick_combo) || run.max_kick_combo < 0 || run.max_kick_combo > 3) {
    return { ok: false, reason: 'Invalid max_kick_combo' };
  }
  const isManualExit = run.death_cause === 'player_exit';
  const minDamage = isManualExit ? 0 : 3;
  if (!Number.isInteger(run.damage_taken) || run.damage_taken < minDamage || run.damage_taken > 12) {
    return { ok: false, reason: 'Invalid damage_taken on death' };
  }
  if (!run.death_cause || run.death_cause.length > 48) {
    return { ok: false, reason: 'Invalid death_cause' };
  }
  if (!/^0x[0-9a-fA-F]{64}$/.test(run.event_log_hash)) {
    return { ok: false, reason: 'Invalid event_log_hash' };
  }

  return { ok: true };
}
