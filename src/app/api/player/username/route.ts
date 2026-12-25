import { NextRequest, NextResponse } from 'next/server';
import { ensureAssignedUsername, getAssignedUsername } from '@/lib/server/playerStore';

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get('address')?.trim() || '';
  if (!address || address.length < 6 || address.length > 96) {
    return NextResponse.json({ error: 'Valid address query param required' }, { status: 400 });
  }
  const username = getAssignedUsername(address);
  return NextResponse.json({ address, username });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = typeof body?.player_address === 'string' ? body.player_address.trim() : '';

    if (!address || address.length < 6 || address.length > 96) {
      return NextResponse.json({ error: 'Valid player_address is required' }, { status: 400 });
    }

    const username = ensureAssignedUsername(address);
    return NextResponse.json({ address, username });
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }
}
