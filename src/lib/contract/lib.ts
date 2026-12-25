/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Generated TypeScript Sails v2 client for AetherBladeContract.
 * Interface source of truth: src/lib/contract/aether_blade_contract.idl
 * Regenerate via: npm run contract:client
 */
import type { GearApi, HexString } from '@gear-js/api';
import type { SailsProgram, SailsService } from 'sails-js';

export type AffinityIdl = 'Fire' | 'Ice' | 'Earth' | 'Wind';
export type RankIdl = 'StreetRunner' | 'AetherAdept' | 'BladeMaster' | 'CyberLegend';

export interface KillsByTypeIdl {
  beetle: number;
  wasp: number;
  wizard: number;
  golem: number;
}

export interface SpellsCastByTypeIdl {
  fire: number;
  ice: number;
  earth: number;
  wind: number;
  volt: number;
  cryo: number;
}

export interface RunInputIdl {
  affinity: AffinityIdl;
  distance_m: number;
  wave: number;
  rank: RankIdl;
  duration_ms: number | bigint;
  biome_reached: number;
  kills_by_type: KillsByTypeIdl;
  spells_cast_by_type: SpellsCastByTypeIdl;
  max_kick_combo: number;
  damage_taken: number;
  death_cause: string;
  event_log_hash: number[] | Uint8Array;
}

export interface RunRecordIdl {
  session_id: string;
  affinity: AffinityIdl;
  distance_m: number;
  wave: number;
  rank: RankIdl;
  duration_ms: string | number | bigint;
  biome_reached: number;
  kills_by_type: KillsByTypeIdl;
  spells_cast_by_type: SpellsCastByTypeIdl;
  max_kick_combo: number;
  damage_taken: number;
  death_cause: string;
  event_log_hash: number[] | string;
  submitted_at: string | number | bigint;
  seq: string | number | bigint;
}

export interface PlayerProfileIdl {
  player: string;
  name: string;
  total_runs: number;
  best_distance: number;
  best_wave: number;
  total_kills: number;
  favorite_affinity: AffinityIdl;
  registered_at: string | number | bigint;
}

export interface LeaderboardEntryIdl {
  player: string;
  name: string;
  affinity: AffinityIdl;
  distance_m: number;
  wave: number;
  rank: RankIdl;
  submitted_at: string | number | bigint;
  seq: string | number | bigint;
}

export interface LeaderboardPageIdl {
  entries: LeaderboardEntryIdl[];
  total: number;
}

export interface PlayerRunsPageIdl {
  runs: RunRecordIdl[];
  total: number;
}

export interface GlobalStatsPageIdl {
  total_players: number;
  total_runs: string | number | bigint;
  total_kills: string | number | bigint;
  best_distance: number;
  top_player_name: string | null;
  paused: boolean;
  admin: string;
  operator: string;
  recent_runs: Array<{
    player: string;
    name: string;
    run: RunRecordIdl;
  }>;
  total_recent: number;
}

export const AETHER_BLADE_IDL = `!@sails: 1.0.1

service AetherBlade@0x48c1b549db18764d {
    events {
        ContractPaused,
        ContractUnpaused,
        OperatorUpdated {
            operator: ActorId,
        },
        PlayerRegistered {
            player: ActorId,
            name: String,
        },
        RunSubmitted {
            player: ActorId,
            name: String,
            session_id: String,
            affinity: Affinity,
            distance_m: u32,
            wave: u32,
            rank: Rank,
            duration_ms: u64,
            biome_reached: u8,
            kills_by_type: KillsByType,
            spells_cast_by_type: SpellsCastByType,
            max_kick_combo: u8,
            damage_taken: u32,
            death_cause: String,
            event_log_hash: [u8; 32],
            submitted_at: u64,
        },
    }
    functions {
        @query
        GetGlobalStats(offset: u32, limit: u32) -> GlobalStatsPage;
        @query
        GetLeaderboard(affinity: Option<Affinity>, offset: u32, limit: u32) -> LeaderboardPage;
        @query
        GetPlayer(player: ActorId) -> Option<PlayerProfile>;
        @query
        GetPlayerRuns(player: ActorId, offset: u32, limit: u32) -> PlayerRunsPage;
        Pause() throws ContractError;
        Register(player: ActorId) -> PlayerProfile throws ContractError;
        SetOperator(new_operator: ActorId) throws ContractError;
        SubmitRun(player: ActorId, session_id: String, run_data: RunInput) -> RunRecord throws ContractError;
        Unpause() throws ContractError;
    }
    types {
        enum Affinity {
            Fire,
            Ice,
            Earth,
            Wind,
        }
        enum ContractError {
            Unauthorized,
            Paused,
            AlreadyRegistered,
            PlayerNotRegistered,
            DuplicateSessionId,
            InvalidInput,
            CapacityExceeded,
        }
        struct GlobalRunSummary {
            player: ActorId,
            name: String,
            run: RunRecord,
        }
        struct GlobalStatsPage {
            total_players: u32,
            total_runs: u64,
            total_kills: u64,
            best_distance: u32,
            top_player_name: Option<String>,
            paused: bool,
            admin: ActorId,
            operator: ActorId,
            recent_runs: [GlobalRunSummary],
            total_recent: u32,
        }
        struct KillsByType {
            beetle: u32,
            wasp: u32,
            wizard: u32,
            golem: u32,
        }
        struct LeaderboardEntry {
            player: ActorId,
            name: String,
            affinity: Affinity,
            distance_m: u32,
            wave: u32,
            rank: Rank,
            submitted_at: u64,
            seq: u64,
        }
        struct LeaderboardPage {
            entries: [LeaderboardEntry],
            total: u32,
        }
        struct PlayerProfile {
            player: ActorId,
            name: String,
            total_runs: u32,
            best_distance: u32,
            best_wave: u32,
            total_kills: u32,
            favorite_affinity: Affinity,
            registered_at: u64,
        }
        struct PlayerRunsPage {
            runs: [RunRecord],
            total: u32,
        }
        enum Rank {
            StreetRunner,
            AetherAdept,
            BladeMaster,
            CyberLegend,
        }
        struct RunInput {
            affinity: Affinity,
            distance_m: u32,
            wave: u32,
            rank: Rank,
            duration_ms: u64,
            biome_reached: u8,
            kills_by_type: KillsByType,
            spells_cast_by_type: SpellsCastByType,
            max_kick_combo: u8,
            damage_taken: u32,
            death_cause: String,
            event_log_hash: [u8; 32],
        }
        struct RunRecord {
            session_id: String,
            affinity: Affinity,
            distance_m: u32,
            wave: u32,
            rank: Rank,
            duration_ms: u64,
            biome_reached: u8,
            kills_by_type: KillsByType,
            spells_cast_by_type: SpellsCastByType,
            max_kick_combo: u8,
            damage_taken: u32,
            death_cause: String,
            event_log_hash: [u8; 32],
            submitted_at: u64,
            seq: u64,
        }
        struct SpellsCastByType {
            fire: u32,
            ice: u32,
            earth: u32,
            wind: u32,
            volt: u32,
            cryo: u32,
        }
    }
}

program AetherBladeContract {
    constructors {
        New(operator: ActorId);
    }
    services {
        AetherBlade@0x48c1b549db18764d,
    }
}`;

export class AetherBladeProgramClient {
  public readonly raw: SailsProgram;
  public readonly service: SailsService;

  private constructor(raw: SailsProgram) {
    this.raw = raw;
    this.service = raw.services.AetherBlade;
  }

  static async create(api: GearApi, programId?: HexString): Promise<AetherBladeProgramClient> {
    const { SailsProgram } = (await import('sails-js')) as any;
    const { SailsIdlParser, normalizeIdl } = await import('sails-js/parser');
    const parser = new SailsIdlParser();
    await parser.init();
    const doc = normalizeIdl(parser.parse(AETHER_BLADE_IDL));
    const program: SailsProgram = new SailsProgram(doc);
    program.setApi(api);
    if (programId) {
      program.setProgramId(programId);
    }
    return new AetherBladeProgramClient(program);
  }

  newCtorFromCode(code: Uint8Array, operator: HexString) {
    return this.raw.ctors!.New.fromCode(code, operator);
  }

  register(player: HexString) {
    return this.service.functions.Register<PlayerProfileIdl>(player);
  }

  submitRun(player: HexString, sessionId: string, runData: RunInputIdl) {
    return this.service.functions.SubmitRun<RunRecordIdl>(player, sessionId, runData);
  }

  setOperator(newOperator: HexString) {
    return this.service.functions.SetOperator<void>(newOperator);
  }

  pause() {
    return this.service.functions.Pause<void>();
  }

  unpause() {
    return this.service.functions.Unpause<void>();
  }

  getPlayer(player: HexString): Promise<PlayerProfileIdl | null> {
    return this.service.queries.GetPlayer<PlayerProfileIdl | null>(player).call();
  }

  getLeaderboard(affinity: AffinityIdl | null, offset: number, limit: number): Promise<LeaderboardPageIdl> {
    return this.service.queries.GetLeaderboard<LeaderboardPageIdl>(affinity, offset, limit).call();
  }

  getPlayerRuns(player: HexString, offset: number, limit: number): Promise<PlayerRunsPageIdl> {
    return this.service.queries.GetPlayerRuns<PlayerRunsPageIdl>(player, offset, limit).call();
  }

  getGlobalStats(offset: number, limit: number): Promise<GlobalStatsPageIdl> {
    return this.service.queries.GetGlobalStats<GlobalStatsPageIdl>(offset, limit).call();
  }

  subscribeRunSubmitted(cb: (event: Record<string, any>) => void | Promise<void>) {
    return this.service.events.RunSubmitted.subscribe(cb);
  }
}
