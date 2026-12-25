export type AffinityId = 'FIRE' | 'ICE' | 'EARTH' | 'WIND';
export type RankTitle = 'STREET RUNNER' | 'AETHER ADEPT' | 'BLADE MASTER' | 'CYBER LEGEND';

export interface KillsByType {
  beetle: number;
  wasp: number;
  wizard: number;
  golem: number;
}

export interface SpellsCastByType {
  FIRE: number;
  ICE: number;
  EARTH: number;
  WIND: number;
  VOLT: number;
  CRYO: number;
}

export interface RunStartedPayload {
  affinity: AffinityId;
  startedAt: number;
}

export interface RunStatsPayload {
  affinity: AffinityId;
  distance_m: number;
  wave: number;
  rank: RankTitle;
  duration_ms: number;
  biome_reached: number;
  kills_by_type: KillsByType;
  spells_cast_by_type: SpellsCastByType;
  max_kick_combo: number;
  damage_taken: number;
}

export interface RunEndedPayload extends RunStatsPayload {
  death_cause: string;
  event_log_hash: string;
}

export type GameBridgeEvent =
  | { type: 'run_started'; payload: RunStartedPayload }
  | { type: 'run_stats'; payload: RunStatsPayload }
  | { type: 'run_ended'; payload: RunEndedPayload };

export type GameBridgeListener = (event: GameBridgeEvent) => void;

const listeners = new Set<GameBridgeListener>();

export function getRankForDistance(distM: number): RankTitle {
  if (distM > 3000) return 'CYBER LEGEND';
  if (distM > 1500) return 'BLADE MASTER';
  if (distM > 500) return 'AETHER ADEPT';
  return 'STREET RUNNER';
}

export function subscribeGameEvents(listener: GameBridgeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitGameEvent(event: GameBridgeEvent): void {
  listeners.forEach((fn) => {
    try {
      fn(event);
    } catch {
      // Isolate React UI subscriber errors from Phaser's animation frame
    }
  });
}

export function hashEventLogSync(entries: Array<{ t: number; e: string; d?: string | number }>): string {
  const raw = JSON.stringify(entries);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return '0x' + h1.toString(16).padStart(8, '0').repeat(4) + h2.toString(16).padStart(8, '0').repeat(4);
}

export async function hashEventLog(entries: Array<{ t: number; e: string; d?: string | number }>): Promise<string> {
  const raw = JSON.stringify(entries);
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(raw);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return '0x' + hex;
  }
  return hashEventLogSync(entries);
}
