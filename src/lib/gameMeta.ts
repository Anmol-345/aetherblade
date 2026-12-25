export type AffinityKey = 'FIRE' | 'ICE' | 'EARTH' | 'WIND';

export const AFFINITY_META: Record<
  AffinityKey,
  {
    label: string;
    key: string;
    hex: string;
    bg: string;
    border: string;
    desc: string;
    spell: string;
  }
> = {
  FIRE: {
    label: 'FIRE',
    key: 'Q',
    hex: '#ff4400',
    bg: 'rgba(255, 68, 0, 0.12)',
    border: '#ff4400',
    desc: 'Explosive magma bursts. Wide burning arc.',
    spell: 'Triple Magma Fireballs',
  },
  ICE: {
    label: 'ICE',
    key: 'W',
    hex: '#44ddff',
    bg: 'rgba(68, 221, 255, 0.12)',
    border: '#44ddff',
    desc: 'Swift freeze dash. Icy precision lunge.',
    spell: 'Cryo Blitz Dash + 5 Shards',
  },
  EARTH: {
    label: 'EARTH',
    key: 'E',
    hex: '#88aa22',
    bg: 'rgba(136, 170, 34, 0.14)',
    border: '#88aa22',
    desc: 'Platform summon. Heavy slam crush.',
    spell: 'Summon Platform + Quake Slam',
  },
  WIND: {
    label: 'WIND',
    key: 'R',
    hex: '#aaffaa',
    bg: 'rgba(170, 255, 170, 0.12)',
    border: '#aaffaa',
    desc: 'Piercing tornados. Swift gust cut.',
    spell: 'Triple Piercing Tornados',
  },
};

export function normalizeRank(rank: string | undefined): string {
  switch (rank) {
    case 'CyberLegend':
    case 'CYBER LEGEND':
      return 'CYBER LEGEND';
    case 'BladeMaster':
    case 'BLADE MASTER':
      return 'BLADE MASTER';
    case 'AetherAdept':
    case 'AETHER ADEPT':
      return 'AETHER ADEPT';
    default:
      return 'STREET RUNNER';
  }
}

export function normalizeAffinity(aff: string | undefined): AffinityKey {
  const up = (aff || 'FIRE').toUpperCase();
  if (up === 'ICE' || up === 'EARTH' || up === 'WIND') return up;
  return 'FIRE';
}
