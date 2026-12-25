import fs from 'node:fs';
import path from 'node:path';

export interface RunTxEntry {
  tx_hash: string;
  block_hash: string;
  recorded_at: number;
}

interface RunTxStoreShape {
  byPlayer: Record<string, Record<string, RunTxEntry>>;
}

const DATA_FILE = path.join(process.cwd(), '.data', 'run_txs.json');
const MAX_PER_PLAYER = 50;

const g = globalThis as unknown as { __abRunTxStore?: RunTxStoreShape };

function loadStore(): RunTxStoreShape {
  if (g.__abRunTxStore) return g.__abRunTxStore;
  let loaded: RunTxStoreShape = { byPlayer: {} };
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (parsed && typeof parsed.byPlayer === 'object' && parsed.byPlayer !== null) {
        loaded = { byPlayer: parsed.byPlayer };
      }
    }
  } catch {
    loaded = { byPlayer: {} };
  }
  g.__abRunTxStore = loaded;
  return loaded;
}

function saveStore(st: RunTxStoreShape): void {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(st, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors; in-memory state stays intact
  }
}

export function recordRunTx(
  playerAddress: string,
  sessionId: string,
  txHash: string,
  blockHash: string,
): void {
  if (!playerAddress || !sessionId || !txHash) return;
  const st = loadStore();
  const map = { ...(st.byPlayer[playerAddress] || {}) };
  map[sessionId] = {
    tx_hash: txHash,
    block_hash: blockHash,
    recorded_at: Date.now(),
  };

  // Keep bounded per-player history
  const entries = Object.entries(map);
  if (entries.length > MAX_PER_PLAYER) {
    entries.sort((a, b) => b[1].recorded_at - a[1].recorded_at);
    st.byPlayer[playerAddress] = Object.fromEntries(entries.slice(0, MAX_PER_PLAYER));
  } else {
    st.byPlayer[playerAddress] = map;
  }
  saveStore(st);
}

export function getPlayerRunTxs(playerAddress: string): Record<string, RunTxEntry> {
  if (!playerAddress) return {};
  const st = loadStore();
  return st.byPlayer[playerAddress] || {};
}
