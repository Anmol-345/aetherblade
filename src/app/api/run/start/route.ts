import { NextRequest, NextResponse } from 'next/server';
import { createRunSession, type AffinityStr } from '@/lib/server/sessionStore';

const ALLOWED_AFFINITIES = new Set<string>(['FIRE', 'ICE', 'EARTH', 'WIND']);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const playerAddress = typeof body?.player_address === 'string' ? body.player_address.trim() : '';
    const affinityRaw = typeof body?.affinity === 'string' ? body.affinity.toUpperCase() : '';

    if (!playerAddress || playerAddress.length < 10 || playerAddress.length > 80) {
      return NextResponse.json({ error: 'Valid player_address is required' }, { status: 400 });
    }
    if (!ALLOWED_AFFINITIES.has(affinityRaw)) {
      return NextResponse.json({ error: 'Invalid affinity' }, { status: 400 });
    }

    const session = createRunSession(playerAddress, affinityRaw as AffinityStr);
    return NextResponse.json({
      session_id: session.sessionId,
      created_at_ms: session.createdAtMs,
      expires_at_ms: session.expiresAtMs,
    });
  } catch {
    return NextResponse.json({ error: 'Malformed request body' }, { status: 400 });
  }
}
