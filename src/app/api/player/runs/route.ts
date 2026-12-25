import { NextRequest, NextResponse } from 'next/server';
import { getPlayerRunTxs } from '@/lib/server/runTxStore';

export async function GET(req: NextRequest) {
  const playerAddress = req.nextUrl.searchParams.get('player_address')?.trim() || '';
  if (!playerAddress) {
    return NextResponse.json({ error: 'player_address is required' }, { status: 400 });
  }
  return NextResponse.json({
    player_address: playerAddress,
    txBySession: getPlayerRunTxs(playerAddress),
  });
}
