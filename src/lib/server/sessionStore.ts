import crypto from 'node:crypto';

export type AffinityStr = 'FIRE' | 'ICE' | 'EARTH' | 'WIND';

export interface RunSession {
  sessionId: string;
  playerAddress: string;
  affinity: AffinityStr;
  createdAtMs: number;
  expiresAtMs: number;
  used: boolean;
}

const MAX_SESSIONS = 5000;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

// Persist across Next.js dev hot-reloads
const g = globalThis as unknown as { __abSessions?: Map<string, RunSession> };
const sessions = g.__abSessions ?? new Map<string, RunSession>();
g.__abSessions = sessions;

function pruneExpired(now: number): void {
  for (const [id, sess] of sessions) {
    if (sess.expiresAtMs <= now) {
      sessions.delete(id);
    }
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

export function createRunSession(playerAddress: string, affinity: AffinityStr): RunSession {
  const now = Date.now();
  pruneExpired(now);
  const sessionId = 'ab-' + crypto.randomUUID();
  const session: RunSession = {
    sessionId,
    playerAddress,
    affinity,
    createdAtMs: now,
    expiresAtMs: now + SESSION_TTL_MS,
    used: false,
  };
  sessions.set(sessionId, session);
  return session;
}

export function consumeRunSession(sessionId: string, playerAddress: string): { ok: true; session: RunSession } | { ok: false; reason: string } {
  const now = Date.now();
  const sess = sessions.get(sessionId);
  if (!sess) {
    return { ok: false, reason: 'Unknown or expired session_id' };
  }
  if (sess.expiresAtMs <= now) {
    sessions.delete(sessionId);
    return { ok: false, reason: 'Session expired' };
  }
  if (sess.playerAddress !== playerAddress) {
    return { ok: false, reason: 'Session does not belong to this wallet' };
  }
  if (sess.used) {
    return { ok: false, reason: 'Duplicate submission for session_id' };
  }
  sess.used = true;
  return { ok: true, session: sess };
}

export function unconsumeRunSession(sessionId: string): void {
  const sess = sessions.get(sessionId);
  if (sess) sess.used = false;
}
