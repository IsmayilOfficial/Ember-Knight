export interface RelicDef {
  id: number;
  slug: string;
  name: string;
  shortTag: string;
  description: string;
  accent: string;
  symbol: 'feather' | 'fang' | 'ember' | 'cloak' | 'crown' | 'blade';
}

export const RELICS: RelicDef[] = [
  {
    id: 0,
    slug: 'feather_boots',
    name: 'Feather Boots',
    shortTag: '2xJ',
    description: 'Grants a mid-air Double Jump. Resets on ground, wall-jump, pogo, or spring.',
    accent: '#64e3ff',
    symbol: 'feather',
  },
  {
    id: 1,
    slug: 'vampiric_fang',
    name: 'Vampiric Fang',
    shortTag: 'VMP',
    description: 'Defeating 4 enemies restores +1 HP up to your maximum health.',
    accent: '#ff6e6e',
    symbol: 'fang',
  },
  {
    id: 2,
    slug: 'ember_core',
    name: 'Ember Core',
    shortTag: 'EMB',
    description: '+3 Fireball charges now, plus +1 on every broken crate or cleared round.',
    accent: '#ff9f40',
    symbol: 'ember',
  },
  {
    id: 3,
    slug: 'storm_cloak',
    name: 'Storm Cloak',
    shortTag: 'STR',
    description: '30% faster Dash cooldown and longer dash invulnerability frames.',
    accent: '#7ce8ff',
    symbol: 'cloak',
  },
  {
    id: 4,
    slug: 'gilded_crown',
    name: 'Gilded Crown',
    shortTag: 'GLD',
    description: '+50% bonus points from coins, gems, crates, enemies, and bosses.',
    accent: '#fee761',
    symbol: 'crown',
  },
  {
    id: 5,
    slug: 'titan_edge',
    name: 'Titan Edge',
    shortTag: 'TTN',
    description: '+1 bonus slash damage against all enemies and guardians.',
    accent: '#ffca3a',
    symbol: 'blade',
  },
];

export const RELIC_MAP: Record<number, RelicDef> = Object.fromEntries(
  RELICS.map((r) => [r.id, r]),
);

export function rollShrineChoices(activeRelics: number[], count = 3): RelicDef[] {
  const owned = new Set(activeRelics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}
