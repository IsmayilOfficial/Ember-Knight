export interface MetaUpgrades {
  vitality: number; // 0..2 extra max HP hearts
  emberFlask: number; // 0..2 starting fireball charges
  keenBlade: number; // 0..1 bonus slash damage
  swiftGreaves: number; // 0..2 faster dash cooldown
  aegisWard: number; // 0..1 start non-Daily runs with Aegis Shield
}

export const DEFAULT_META_UPGRADES: MetaUpgrades = {
  vitality: 0,
  emberFlask: 0,
  keenBlade: 0,
  swiftGreaves: 0,
  aegisWard: 0,
};

export interface CampfireUpgradeDef {
  key: keyof MetaUpgrades;
  npc: 'bram' | 'lyra';
  name: string;
  shortStat: string;
  description: string;
  maxLevel: number;
  costs: number[];
  accent: string;
}

export const CAMPFIRE_UPGRADES: CampfireUpgradeDef[] = [
  {
    key: 'vitality',
    npc: 'bram',
    name: 'Vitality Heart',
    shortStat: '+1 Max HP / rank',
    description: 'Tempers the knight’s plate for extra hearts on non-Daily runs.',
    maxLevel: 2,
    costs: [60, 140],
    accent: '#ff6e6e',
  },
  {
    key: 'emberFlask',
    npc: 'bram',
    name: 'Ember Flask',
    shortStat: '+1 Fireball / rank',
    description: 'Carry extra flame charges when beginning every fresh run.',
    maxLevel: 2,
    costs: [50, 120],
    accent: '#ff9f40',
  },
  {
    key: 'keenBlade',
    npc: 'bram',
    name: 'Keen Blade',
    shortStat: '+1 Slash DMG',
    description: 'Hones your edge to deal +1 bonus damage on every sword swing.',
    maxLevel: 1,
    costs: [160],
    accent: '#fee761',
  },
  {
    key: 'swiftGreaves',
    npc: 'bram',
    name: 'Swift Greaves',
    shortStat: '-15% / -28% Dash CD',
    description: 'Lightens your boots so Dash Dodge recharges faster.',
    maxLevel: 2,
    costs: [55, 130],
    accent: '#64e3ff',
  },
  {
    key: 'aegisWard',
    npc: 'lyra',
    name: 'Aegis Ward',
    shortStat: 'Start w/ Shield',
    description: 'Weaves a protective rune shield around you at the start of runs.',
    maxLevel: 1,
    costs: [110],
    accent: '#7ce8ff',
  },
];

export const LYRA_LORE_TIPS: string[] = [
  'Slash incoming spores, orbs, or turret bolts to PARRY them right back with bonus points.',
  'Hold Down + Slash in mid-air to pogo off spikes, crates, and guardians—resets Dash and Double Jump.',
  'Dash + Slash triggers a 2-damage Dash-Strike that pierces heavy armor with cyan sparks.',
  'Daily Challenge runs disable Campfire forging so every knight competes on equal footing.',
  'Checkpoints ignite with emerald light and heal your resolve—look for secret cracked walls nearby.',
  'Relic Shrines offer three blessings between Campaign stages, Boss Rush rounds, and even Tower floors.',
];

export function sanitizeMetaUpgrades(raw: unknown): MetaUpgrades {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_META_UPGRADES };
  const rec = raw as Partial<Record<keyof MetaUpgrades, unknown>>;
  const clampInt = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  return {
    vitality: clampInt(rec.vitality, 2),
    emberFlask: clampInt(rec.emberFlask, 2),
    keenBlade: clampInt(rec.keenBlade, 1),
    swiftGreaves: clampInt(rec.swiftGreaves, 2),
    aegisWard: clampInt(rec.aegisWard, 1),
  };
}
