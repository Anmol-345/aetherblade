export type ContractAffinity = 'Fire' | 'Ice' | 'Earth' | 'Wind';

export interface KillsByTypeDTO {
  beetle: number;
  wasp: number;
  wizard: number;
  golem: number;
}

export interface SpellsCastByTypeDTO {
  fire: number;
  ice: number;
  earth: number;
  wind: number;
  volt: number;
  cryo: number;
}

export interface RunRecordDTO {
  session_id: string;
  affinity: ContractAffinity;
  distance_m: number;
  wave: number;
  rank: string;
  duration_ms: number;
  biome_reached: number;
  kills_by_type: KillsByTypeDTO;
  spells_cast_by_type: SpellsCastByTypeDTO;
  max_kick_combo: number;
  damage_taken: number;
  death_cause: string;
  event_log_hash: string;
  submitted_at: number;
  seq: number;
  tx_hash?: string;
  block_hash?: string;
}

export interface PlayerProfileDTO {
  player: string;
  name: string;
  total_runs: number;
  best_distance: number;
  best_wave: number;
  total_kills: number;
  favorite_affinity: ContractAffinity;
  registered_at: number;
}

export interface LeaderboardEntryDTO {
  player: string;
  name: string;
  affinity: ContractAffinity;
  distance_m: number;
  wave: number;
  rank: string;
  submitted_at: number;
  seq: number;
}

export interface LeaderboardPageDTO {
  entries: LeaderboardEntryDTO[];
  total: number;
}

export interface PlayerRunsPageDTO {
  runs: RunRecordDTO[];
  total: number;
}

export interface GlobalStatsDTO {
  total_players: number;
  total_runs: number;
  total_kills: number;
  best_distance: number;
  top_player_name: string | null;
  paused: boolean;
  admin: string;
  operator: string;
  recent_runs: Array<{
    player: string;
    name: string;
    run: RunRecordDTO;
  }>;
  total_recent: number;
}
