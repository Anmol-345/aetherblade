import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ADJECTIVES = [
  'Neon', 'Cyber', 'Chrome', 'Shadow', 'Volt', 'Cryo', 'Pyro', 'Aether',
  'Razor', 'Ghost', 'Pixel', 'Nova', 'Hyper', 'Synth', 'Plasma', 'Iron',
];

const NOUNS = [
  'Ronin', 'Blade', 'Drifter', 'Samurai', 'Phantom', 'Runner',
  'Striker', 'Reaper', 'Kitsune', 'Viper', 'Valkyrie', 'Shogun',
];

const DATA_FILE = path.join(process.cwd(), '.data', 'usernames.json');

interface StoreShape {
  byAddress: Record<string, string>;
}

const g = globalThis as unknown as { __abUserStore?: StoreShape };

function loadStore(): StoreShape {
  if (g.__abUserStore) return g.__abUserStore;
  let loaded: StoreShape = { byAddress: {} };
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (parsed && typeof parsed.byAddress === 'object' && parsed.byAddress !== null) {
        loaded = { byAddress: parsed.byAddress };
      }
    }
  } catch {
    loaded = { byAddress: {} };
  }
  g.__abUserStore = loaded;
  return loaded;
}

function saveStore(st: StoreShape): void {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(st, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors; in-memory state stays intact
  }
}

function isNameTaken(st: StoreShape, name: string, excludeAddress?: string): boolean {
  const target = name.toLowerCase();
  for (const [addr, existing] of Object.entries(st.byAddress)) {
    if (excludeAddress && addr === excludeAddress) continue;
    if (existing.toLowerCase() === target) return true;
  }
  return false;
}

function generateUniqueCyberName(address: string, st: StoreShape): string {
  for (let attempt = 0; attempt < 64; attempt++) {
    const hash = crypto.createHash('sha256').update(`${address}:${attempt}`).digest();
    const adj = ADJECTIVES[hash[0] % ADJECTIVES.length];
    const noun = NOUNS[hash[1] % NOUNS.length];
    const digits = 1000 + (((hash[2] << 8) | hash[3]) % 9000);
    const candidate = `${adj}${noun}-${digits}`;
    if (!isNameTaken(st, candidate, address)) {
      return candidate;
    }
  }
  return `NeonRunner-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function getAssignedUsername(address: string): string | null {
  const st = loadStore();
  return st.byAddress[address] || null;
}

/** Permanently assigns a unique cyberpunk username once per wallet address (read-only afterward). */
export function ensureAssignedUsername(address: string): string {
  const st = loadStore();
  if (st.byAddress[address]) {
    return st.byAddress[address];
  }
  const generated = generateUniqueCyberName(address, st);
  st.byAddress[address] = generated;
  saveStore(st);
  return generated;
}
