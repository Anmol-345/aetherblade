import { NextRequest, NextResponse } from 'next/server';
import { consumeRunSession, unconsumeRunSession } from '@/lib/server/sessionStore';
import { validateRunData, verifyWalletOwnership, type SubmittedRunPayload } from '@/lib/server/validation';
import { submitRunAsOperator } from '@/lib/server/operatorQueue';
import { recordRunTx } from '@/lib/server/runTxStore';

export async function POST(req: NextRequest) {
  let consumedSessionId: string | null = null;
  try {
    const payload = (await req.json()) as SubmittedRunPayload;

    if (!payload?.session_id || !payload?.player_address || !payload?.signature) {
      return NextResponse.json(
        { error: 'session_id, player_address, and signature are required' },
        { status: 400 },
      );
    }

    // 1. Verify wallet ownership signature before consuming the one-time session
    const sigValid = await verifyWalletOwnership(payload.player_address, payload.signature);
    if (!sigValid) {
      return NextResponse.json({ error: 'Invalid wallet ownership signature' }, { status: 401 });
    }

    // 2. Atomically consume the one-time session_id
    const consumed = consumeRunSession(payload.session_id, payload.player_address);
    if (!consumed.ok) {
      return NextResponse.json({ error: consumed.reason }, { status: 409 });
    }
    consumedSessionId = payload.session_id;

    // 3. Validate physics, wave, rank, biome, kills, spells, and server-measured duration
    const serverElapsedMs = Math.max(0, Date.now() - consumed.session.createdAtMs);
    const fairCheck = validateRunData(payload, serverElapsedMs, consumed.session.affinity);
    if (!fairCheck.ok) {
      // Invalid / tampered run fails permanently for this session_id
      return NextResponse.json({ error: `Fair-play check failed: ${fairCheck.reason}` }, { status: 400 });
    }

    // 4. Submit queued on-chain transaction via server operator key
    const result = await submitRunAsOperator(payload);
    recordRunTx(payload.player_address, payload.session_id, result.txHash, result.blockHash);
    return NextResponse.json({
      ok: true,
      session_id: payload.session_id,
      tx_hash: result.txHash,
      block_hash: result.blockHash,
      player_name: result.playerName,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'On-chain submission failed';
    // Allow client retry on transient transport/RPC failures (never if contract rejected duplicate)
    if (consumedSessionId && !/DuplicateSessionId|AlreadySubmitted/i.test(message)) {
      unconsumeRunSession(consumedSessionId);
    }
    return NextResponse.json({ error: message, retryable: true }, { status: 502 });
  }
}
