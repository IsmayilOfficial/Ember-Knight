export type AchievementCategory = 'combat' | 'collection' | 'speed' | 'mastery';

export type BadgeIconKind =
  | 'sword'
  | 'bolt'
  | 'crate'
  | 'coin'
  | 'vault'
  | 'clock'
  | 'star'
  | 'shield'
  | 'crown'
  | 'flawless'
  | 'flame'
  | 'trophy';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  points: number;
  accent: string;
  icon: BadgeIconKind;
}

export interface CareerKillsByKind {
  slime: number;
  bat: number;
  beetle: number;
  wisp: number;
  boss: number;
}

export interface AchievementState {
  unlocked: Record<string, string>; // id -> ISO date string
  perfectedCoinStages: number[]; // stage indices where 100% coins collected
  foundRelics: number[]; // stage indices where hidden relic discovered
  practiceDefeatedBosses?: number[]; // boss indices beaten in Practice Arena
  dashEvadesCount?: number; // career dash evades
  parriesCount?: number; // career projectile parries
  totalShardsEarned?: number; // lifetime Ember Shards earned
  killsByKind?: CareerKillsByKind; // lifetime kills by enemy archetype
  totalDeaths?: number; // lifetime deaths
}

export const ACHIEVEMENTS_STORAGE_KEY = 'ember_knight_achievements_v1';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    title: 'First Strike',
    description: 'Defeat your first enemy in any stage.',
    category: 'combat',
    points: 100,
    accent: '#e0523d',
    icon: 'sword',
  },
  {
    id: 'combo_master',
    title: 'Chain Reaction',
    description: 'Reach a 4x enemy combo streak.',
    category: 'combat',
    points: 200,
    accent: '#ff9f40',
    icon: 'bolt',
  },
  {
    id: 'crate_smasher',
    title: 'Treasure Hunter',
    description: 'Break 3 wooden crates in a single run.',
    category: 'collection',
    points: 150,
    accent: '#d49a57',
    icon: 'crate',
  },
  {
    id: 'coin_sweeper',
    title: 'Coin Sweeper',
    description: 'Collect every coin in any single world.',
    category: 'collection',
    points: 200,
    accent: '#fee761',
    icon: 'coin',
  },
  {
    id: 'full_vault',
    title: 'Royal Mint',
    description: 'Collect every coin across all six worlds.',
    category: 'collection',
    points: 400,
    accent: '#ffca3a',
    icon: 'vault',
  },
  {
    id: 'speed_runner',
    title: 'Quick Feet',
    description: 'Clear a stage at least 15s under par time.',
    category: 'speed',
    points: 250,
    accent: '#3acbe8',
    icon: 'clock',
  },
  {
    id: 's_rank',
    title: 'Gold Standard',
    description: 'Earn an S Rank on any stage clear.',
    category: 'speed',
    points: 250,
    accent: '#7ee072',
    icon: 'star',
  },
  {
    id: 'no_hit_stage',
    title: 'Iron Cloak',
    description: 'Clear any stage without taking damage.',
    category: 'mastery',
    points: 300,
    accent: '#b8c0d8',
    icon: 'shield',
  },
  {
    id: 'crown_slayer',
    title: 'Crown Breaker',
    description: 'Defeat the Crown Golem in Citadel Keep.',
    category: 'combat',
    points: 300,
    accent: '#f79617',
    icon: 'crown',
  },
  {
    id: 'flawless_boss',
    title: 'Untouchable',
    description: 'Defeat the Crown Golem, Ember Wyrm, or Apex Frost Sovereign without taking damage.',
    category: 'mastery',
    points: 500,
    accent: '#ff6e4a',
    icon: 'flawless',
  },
  {
    id: 'hard_victory',
    title: 'Ember Legend',
    description: 'Conquer all six worlds on Hard Mode.',
    category: 'mastery',
    points: 500,
    accent: '#ff5e3a',
    icon: 'flame',
  },
  {
    id: 'high_scorer',
    title: 'Arcade Royalty',
    description: 'Reach a total score of 5,000 points or higher.',
    category: 'mastery',
    points: 250,
    accent: '#fee761',
    icon: 'trophy',
  },
  {
    id: 'power_master',
    title: 'Ember Adept',
    description: 'Defeat an enemy or scorch the boss with a fireball.',
    category: 'combat',
    points: 200,
    accent: '#ff9f40',
    icon: 'flame',
  },
  {
    id: 'relic_finder',
    title: 'Secret Seeker',
    description: 'Break open a cracked wall and claim a hidden relic.',
    category: 'collection',
    points: 250,
    accent: '#ffca3a',
    icon: 'star',
  },
  {
    id: 'all_relics',
    title: 'Grand Archivist',
    description: 'Recover all six hidden relics across the kingdom.',
    category: 'collection',
    points: 500,
    accent: '#3acbe8',
    icon: 'vault',
  },
  {
    id: 'dash_evade',
    title: 'Phantom Step',
    description: 'Dash cleanly through an enemy without taking damage.',
    category: 'combat',
    points: 200,
    accent: '#64e3ff',
    icon: 'bolt',
  },
  {
    id: 'boss_rusher',
    title: 'Gauntlet Champion',
    description: 'Defeat all six guardians in Boss Rush mode.',
    category: 'speed',
    points: 400,
    accent: '#ffca3a',
    icon: 'crown',
  },
  {
    id: 'tower_climber',
    title: 'Skybreaker',
    description: 'Reach Floor 5 in the Endless Tower.',
    category: 'mastery',
    points: 450,
    accent: '#a7f070',
    icon: 'trophy',
  },
  {
    id: 'volcano_slayer',
    title: 'Wyrm Vanquisher',
    description: 'Defeat the Ember Wyrm in Obsidian Caldera.',
    category: 'combat',
    points: 400,
    accent: '#ff5e3a',
    icon: 'flame',
  },
  {
    id: 'frost_slayer',
    title: 'Shattered Crown',
    description: 'Defeat the Apex Frost Sovereign in Frostpeak Keep.',
    category: 'combat',
    points: 450,
    accent: '#64e3ff',
    icon: 'crown',
  },
  {
    id: 'pogo_master',
    title: 'Sky Pogo',
    description: 'Bounce off a foe, crate, or spike using Down + Slash.',
    category: 'combat',
    points: 200,
    accent: '#fff6bd',
    icon: 'bolt',
  },
  {
    id: 'ng_plus_victory',
    title: 'Ashen Paragon',
    description: 'Conquer all six worlds in New Game Plus.',
    category: 'mastery',
    points: 600,
    accent: '#ffca3a',
    icon: 'crown',
  },
  {
    id: 'practice_nohit',
    title: 'Arena Ace',
    description: 'Defeat any boss in Practice Arena without taking damage.',
    category: 'mastery',
    points: 300,
    accent: '#64e3ff',
    icon: 'shield',
  },
  {
    id: 'practice_all',
    title: 'Scholar of War',
    description: 'Defeat all six bosses in the Practice Arena.',
    category: 'mastery',
    points: 450,
    accent: '#fee761',
    icon: 'crown',
  },
  {
    id: 'forge_clear',
    title: 'Master Builder',
    description: 'Clear a custom stage created or imported in Level Forge.',
    category: 'collection',
    points: 250,
    accent: '#7ee072',
    icon: 'crate',
  },
  {
    id: 'forge_share',
    title: 'Architect',
    description: 'Share a custom stage code from Level Forge.',
    category: 'collection',
    points: 150,
    accent: '#ffca3a',
    icon: 'star',
  },
  {
    id: 'daily_clear',
    title: 'Daily Challenger',
    description: 'Complete a seeded Daily Challenge run.',
    category: 'speed',
    points: 300,
    accent: '#3acbe8',
    icon: 'clock',
  },
  {
    id: 'daily_flawless',
    title: 'Solar Reflex',
    description: 'Clear a Daily Challenge without taking damage.',
    category: 'mastery',
    points: 450,
    accent: '#ff9f40',
    icon: 'flawless',
  },
  {
    id: 'evade_master',
    title: 'Close Call',
    description: 'Dash cleanly past 3 enemy threats across your career.',
    category: 'combat',
    points: 250,
    accent: '#64e3ff',
    icon: 'bolt',
  },
  {
    id: 'first_parry',
    title: 'Blade Deflector',
    description: 'Parry an incoming enemy projectile with your sword.',
    category: 'combat',
    points: 200,
    accent: '#64e3ff',
    icon: 'shield',
  },
  {
    id: 'parry_master',
    title: 'Mirror Edge',
    description: 'Parry 5 enemy projectiles across your career.',
    category: 'mastery',
    points: 400,
    accent: '#d6faff',
    icon: 'flawless',
  },
  {
    id: 'campfire_upgrade',
    title: 'Kindled Steel',
    description: 'Forge your first permanent upgrade at the Campfire Hub.',
    category: 'collection',
    points: 200,
    accent: '#ff9f40',
    icon: 'flame',
  },
  {
    id: 'campfire_max',
    title: 'Hearth Forged',
    description: 'Reach max rank on any Campfire Hub upgrade.',
    category: 'mastery',
    points: 450,
    accent: '#fee761',
    icon: 'crown',
  },
  {
    id: 'skin_collector',
    title: 'Ashen Wardrobe',
    description: 'Unlock 3 different Knight skins and capes.',
    category: 'collection',
    points: 300,
    accent: '#a68cff',
    icon: 'star',
  },
  {
    id: 'ember_tycoon',
    title: 'Shard Collector',
    description: 'Earn 150 lifetime Ember Shards across your runs.',
    category: 'mastery',
    points: 350,
    accent: '#ff9f40',
    icon: 'vault',
  },
];

export const TOTAL_ACHIEVEMENT_POINTS = ACHIEVEMENTS.reduce((sum, a) => sum + a.points, 0);

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

export const EMPTY_KILLS_BY_KIND: CareerKillsByKind = {
  slime: 0,
  bat: 0,
  beetle: 0,
  wisp: 0,
  boss: 0,
};

export const EMPTY_ACHIEVEMENT_STATE: AchievementState = {
  unlocked: {},
  perfectedCoinStages: [],
  foundRelics: [],
  practiceDefeatedBosses: [],
  dashEvadesCount: 0,
  parriesCount: 0,
  totalShardsEarned: 0,
  killsByKind: { ...EMPTY_KILLS_BY_KIND },
  totalDeaths: 0,
};

export function loadAchievementState(): AchievementState {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) {
      return {
        unlocked: {},
        perfectedCoinStages: [],
        foundRelics: [],
        practiceDefeatedBosses: [],
        dashEvadesCount: 0,
        parriesCount: 0,
        totalShardsEarned: 0,
        killsByKind: { ...EMPTY_KILLS_BY_KIND },
        totalDeaths: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AchievementState>;
    const unlocked: Record<string, string> = {};
    if (parsed.unlocked && typeof parsed.unlocked === 'object') {
      for (const [key, val] of Object.entries(parsed.unlocked)) {
        if (ACHIEVEMENT_MAP[key] && typeof val === 'string') {
          unlocked[key] = val;
        }
      }
    }
    const perfectedCoinStages = Array.isArray(parsed.perfectedCoinStages)
      ? [...new Set(parsed.perfectedCoinStages.filter((n) => typeof n === 'number' && n >= 0 && n < 6))]
      : [];
    const foundRelics = Array.isArray(parsed.foundRelics)
      ? [...new Set(parsed.foundRelics.filter((n) => typeof n === 'number' && n >= 0 && n < 6))]
      : [];
    const practiceDefeatedBosses = Array.isArray(parsed.practiceDefeatedBosses)
      ? [...new Set(parsed.practiceDefeatedBosses.filter((n) => typeof n === 'number' && n >= 0 && n < 6))]
      : [];
    const dashEvadesCount =
      typeof parsed.dashEvadesCount === 'number' && Number.isFinite(parsed.dashEvadesCount)
        ? Math.max(0, Math.floor(parsed.dashEvadesCount))
        : 0;
    const parriesCount =
      typeof parsed.parriesCount === 'number' && Number.isFinite(parsed.parriesCount)
        ? Math.max(0, Math.floor(parsed.parriesCount))
        : 0;
    const totalShardsEarned =
      typeof parsed.totalShardsEarned === 'number' && Number.isFinite(parsed.totalShardsEarned)
        ? Math.max(0, Math.floor(parsed.totalShardsEarned))
        : 0;
    const rawKills = (
      parsed.killsByKind && typeof parsed.killsByKind === 'object' ? parsed.killsByKind : {}
    ) as Partial<Record<keyof CareerKillsByKind, unknown>>;
    const numOrZero = (v: unknown): number =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
    const killsByKind: CareerKillsByKind = {
      slime: numOrZero(rawKills.slime),
      bat: numOrZero(rawKills.bat),
      beetle: numOrZero(rawKills.beetle),
      wisp: numOrZero(rawKills.wisp),
      boss: numOrZero(rawKills.boss),
    };
    const totalDeaths =
      typeof parsed.totalDeaths === 'number' && Number.isFinite(parsed.totalDeaths)
        ? Math.max(0, Math.floor(parsed.totalDeaths))
        : 0;
    return {
      unlocked,
      perfectedCoinStages,
      foundRelics,
      practiceDefeatedBosses,
      dashEvadesCount,
      parriesCount,
      totalShardsEarned,
      killsByKind,
      totalDeaths,
    };
  } catch {
    return {
      unlocked: {},
      perfectedCoinStages: [],
      foundRelics: [],
      practiceDefeatedBosses: [],
      dashEvadesCount: 0,
      parriesCount: 0,
      totalShardsEarned: 0,
      killsByKind: { ...EMPTY_KILLS_BY_KIND },
      totalDeaths: 0,
    };
  }
}

export function saveAchievementState(state: AchievementState): void {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function getUnlockedPoints(state: AchievementState): number {
  return ACHIEVEMENTS.reduce((sum, a) => (state.unlocked[a.id] ? sum + a.points : sum), 0);
}
