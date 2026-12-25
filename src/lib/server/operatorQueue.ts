import { GearApi, GearKeyring, type HexString } from '@gear-js/api';
import { decodeAddress } from '@polkadot/util-crypto';
import { u8aToHex } from '@polkadot/util';
import { AetherBladeProgramClient, type AffinityIdl, type RankIdl } from '../contract/lib';
import type { SubmittedRunPayload } from './validation';
import { ZERO_PROGRAM_ID } from '../vara/config';

const VARA_WS_ENDPOINT =
  process.env.VARA_WS_ENDPOINT || process.env.NEXT_PUBLIC_VARA_WS || 'wss://rpc.vara.network';
const PROGRAM_ID = (process.env.NEXT_PUBLIC_PROGRAM_ID || '') as HexString;

interface OperatorSingletons {
  apiPromise?: Promise<GearApi>;
  programPromise?: Promise<AetherBladeProgramClient>;
  txQueue: Promise<unknown>;
}

const g = globalThis as unknown as { __abOperator?: OperatorSingletons };
if (!g.__abOperator) {
  g.__abOperator = { txQueue: Promise.resolve() };
}
const singletons = g.__abOperator;

function getOperatorKeyring() {
  const seed = process.env.VARA_OPERATOR_SEED?.trim();
  if (!seed) {
    throw new Error('Server VARA_OPERATOR_SEED is not configured');
  }
  if (/^(0x)?[0-9a-fA-F]{64}$/.test(seed)) {
    return GearKeyring.fromSuri(seed.startsWith('0x') ? seed : `0x${seed}`);
  }
  if (seed.startsWith('//')) {
    return GearKeyring.fromSuri(seed);
  }
  return GearKeyring.fromMnemonic(seed);
}

async function getServerProgram(): Promise<AetherBladeProgramClient> {
  if (!PROGRAM_ID || !/^0x[0-9a-fA-F]{64}$/.test(PROGRAM_ID) || PROGRAM_ID === ZERO_PROGRAM_ID) {
    throw new Error('NEXT_PUBLIC_PROGRAM_ID is not configured');
  }
  if (!singletons.apiPromise) {
    singletons.apiPromise = GearApi.create({ providerAddress: VARA_WS_ENDPOINT }).catch((err) => {
      singletons.apiPromise = undefined;
      throw err;
    });
  }
  if (!singletons.programPromise) {
    singletons.programPromise = (async () => {
      const api = await singletons.apiPromise!;
      return AetherBladeProgramClient.create(api, PROGRAM_ID);
    })().catch((err) => {
      singletons.programPromise = undefined;
      throw err;
    });
  }
  return singletons.programPromise;
}

function toAffinityIdl(aff: string): AffinityIdl {
  switch (aff.toUpperCase()) {
    case 'ICE':
      return 'Ice';
    case 'EARTH':
      return 'Earth';
    case 'WIND':
      return 'Wind';
    default:
      return 'Fire';
  }
}

function toRankIdl(rank: string): RankIdl {
  switch (rank) {
    case 'CYBER LEGEND':
      return 'CyberLegend';
    case 'BLADE MASTER':
      return 'BladeMaster';
    case 'AETHER ADEPT':
      return 'AetherAdept';
    default:
      return 'StreetRunner';
  }
}

function hexHashToBytes(hex: string): number[] {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes: number[] = [];
  for (let i = 0; i < 64; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16));
  }
  return bytes;
}

async function execSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = singletons.txQueue.then(fn, fn);
  singletons.txQueue = next.catch(() => undefined);
  return next;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry deterministic contract/auth errors
      if (/Unauthorized|Paused|DuplicateSessionId|InvalidInput|PlayerNotRegistered|AlreadyRegistered/i.test(msg)) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastErr;
}

export async function submitRunAsOperator(payload: SubmittedRunPayload): Promise<{
  txHash: string;
  blockHash: string;
  playerName: string;
}> {
  return execSerialized(async () => {
    const program = await getServerProgram();
    const operatorPair = await getOperatorKeyring();
    const playerActor = u8aToHex(decodeAddress(payload.player_address)) as HexString;

    // Auto-register player if not registered yet (zero gas / zero popup for player)
    let profile = await program.getPlayer(playerActor);
    if (!profile) {
      profile = await withRetry(async () => {
        const regTx = program.register(playerActor).withAccount(operatorPair);
        await regTx.calculateGas();
        const { response } = await regTx.signAndSend();
        return await response();
      });
    }

    const runInput = {
      affinity: toAffinityIdl(payload.affinity),
      distance_m: payload.distance_m,
      wave: payload.wave,
      rank: toRankIdl(payload.rank),
      duration_ms: BigInt(payload.duration_ms),
      biome_reached: payload.biome_reached,
      kills_by_type: payload.kills_by_type,
      spells_cast_by_type: {
        fire: payload.spells_cast_by_type.FIRE,
        ice: payload.spells_cast_by_type.ICE,
        earth: payload.spells_cast_by_type.EARTH,
        wind: payload.spells_cast_by_type.WIND,
        volt: payload.spells_cast_by_type.VOLT,
        cryo: payload.spells_cast_by_type.CRYO,
      },
      max_kick_combo: payload.max_kick_combo,
      damage_taken: payload.damage_taken,
      death_cause: payload.death_cause,
      event_log_hash: hexHashToBytes(payload.event_log_hash),
    };

    const submitResult = await withRetry(async () => {
      // Idempotency guard: if a previous retry actually landed on-chain before HTTP response,
      // check recent player runs for session_id so we never double-submit!
      const recent = await program.getPlayerRuns(playerActor, 0, 20);
      const already = recent.runs.find((r) => r.session_id === payload.session_id);
      if (already) {
        return { txHash: 'idempotent-confirmed', blockHash: 'on-chain' };
      }

      const tx = program.submitRun(playerActor, payload.session_id, runInput).withAccount(operatorPair);
      await tx.calculateGas();
      const { txHash, blockHash, response } = await tx.signAndSend();
      await response();
      return { txHash: String(txHash), blockHash: String(blockHash) };
    });

    return {
      txHash: submitResult.txHash,
      blockHash: submitResult.blockHash,
      playerName: profile.name,
    };
  });
}
