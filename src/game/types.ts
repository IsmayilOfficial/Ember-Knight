export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 180;
export const TILE_SIZE = 16;

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER'
  | 'VICTORY';

export type Difficulty = 'normal' | 'hard';

export type GameMode = 'campaign' | 'boss_rush' | 'endless' | 'custom' | 'practice' | 'daily';

export type BossVariant = 'meadow' | 'canyon' | 'spire' | 'citadel' | 'volcano' | 'frost';

export type KeyAction = 'left' | 'right' | 'jump' | 'attack' | 'dash';

export type KeyBindings = Record<KeyAction, string>;

export type EnemyKind = 'slime' | 'bat' | 'beetle' | 'wisp' | 'boss';

export type PickupKind = 'coin' | 'gem' | 'heart' | 'shield' | 'fireball' | 'relic';

export type WeatherKind = 'pollen' | 'dust' | 'snow_squall' | 'rain' | 'ash_embers';

export type TileKind =
  | '.' // Empty
  | '#' // Ground / top grass or themed surface
  | '=' // Solid fill / brick / stone
  | 'B' // Decorative bridge / one-way platform
  | 'V' // Crumbling bridge platform
  | 'L' // Flame turret trap
  | '^' // Spikes (up)
  | 'C' // Breakable crate
  | 'D' // Breakable cracked secret wall
  | 'S' // Spring pad
  | 'K' // Checkpoint
  | 'G' // Goal banner
  | 'T' // Torch / lantern prop
  | 'P' // Player spawn
  | 'o' // Coin
  | 'g' // Gem
  | 'h' // Heart
  | 'A' // Aegis Shield pickup
  | 'F' // Ember Fireball pickup
  | 'R' // Hidden Relic
  | 'e' // Slime enemy
  | 'b' // Bat enemy
  | 'r' // Beetle enemy
  | 'w' // Flame wisp
  | 'M' // Mini-boss guardian
  | 'X'; // Stage / Final Boss

export interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  t: number;
  dir: number;
  dx: number;
  dy: number;
}

export interface CrumblingBridge {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  state: 'intact' | 'shaking' | 'broken';
  timer: number;
}

export interface FlameTurret {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  dir: number;
  timer: number;
  telegraphTimer: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: number;
  hp: number;
  maxHp: number;
  baseX: number;
  baseY: number;
  animTimer: number;
  stateTimer: number;
  hurtTimer: number;
  grounded: boolean;
  alive: boolean;
  bossPhase?: 'idle' | 'telegraph' | 'charge' | 'jump' | 'slam' | 'recover';
  bossJumpCount?: number;
  bossAttackNext?: 'signature' | 'jump' | 'charge';
  bossVariant?: BossVariant;
  bossName?: string;
  arenaMinX?: number;
  arenaMaxX?: number;
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  baseY: number;
  bobOffset: number;
  collected: boolean;
  vy?: number;
  fromCrate?: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  life: number;
  fromPlayer: boolean;
  kind?: 'fireball' | 'spore' | 'rock' | 'orb' | 'shockwave' | 'turret_bolt' | 'meteor' | 'ice_shard';
  gravity?: number;
  groundHugging?: boolean;
  color?: string;
}

export interface Crate {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  broken: boolean;
  loot: PickupKind;
}

export interface SecretWall {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  broken: boolean;
}

export interface StageRecord {
  bestTime: number;
  bestScore: number;
  bestCoins: number;
}

export interface Spring {
  id: number;
  x: number;
  y: number;
  bounceTimer: number;
}

export interface Checkpoint {
  id: number;
  x: number;
  y: number;
  activated: boolean;
  waveTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelTheme {
  id: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  mountainFar: string;
  mountainNear: string;
  cloudColor: string;
  cloudShadow: string;
  topTileMain: string;
  topTileHi: string;
  topTileDark: string;
  fillMain: string;
  fillAlt: string;
  fillDark: string;
  bridgeMain: string;
  bridgeDark: string;
  hasStars: boolean;
  starColor: string;
  weather: WeatherKind;
  musicIndex: number;
  accentColor: string;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  relicName: string;
  theme: LevelTheme;
  grid: string[];
  movingPlatforms?: Array<{
    tx: number;
    ty: number;
    endTx: number;
    endTy: number;
    widthTiles: number;
    speed: number;
  }>;
  parTime: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
  attack: boolean;
  attackPressed: boolean;
  dash: boolean;
  dashPressed: boolean;
}

export interface HudSnapshot {
  state: GameState;
  mode: GameMode;
  score: number;
  highScore: number;
  coins: number;
  totalCoinsInStage: number;
  hp: number;
  maxHp: number;
  stageIndex: number;
  stageCount: number;
  stageName: string;
  stageTime: number;
  totalTime: number;
  combo: number;
  bestCombo: number;
  difficulty: Difficulty;
  newGamePlus: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  bossName: string;
  checkpointReached: boolean;
  enemiesDefeated: number;
  totalEnemiesInStage: number;
  stageBonus: number;
  timeBonus: number;
  clearRank: string;
  stageDamageTaken: number;
  hasShield: boolean;
  fireballCharges: number;
  relicFoundInStage: boolean;
  isDashing: boolean;
  dashCooldownPct: number;
  endlessFloor: number;
  bossRushRound: number;
  bossRushTotal: number;
  activeRelics?: number[];
}

export type GameMilestoneEvent =
  | { type: 'enemy_defeated'; combo: number; viaFireball: boolean; enemyKind?: EnemyKind }
  | { type: 'player_died' }
  | { type: 'crate_broken'; cratesInRun: number }
  | { type: 'all_coins_in_stage'; stageIndex: number }
  | { type: 'relic_found'; stageIndex: number }
  | { type: 'boss_damaged_fireball' }
  | { type: 'dash_evaded' }
  | { type: 'pogo_bounce' }
  | { type: 'dash_strike_hit' }
  | { type: 'projectile_parried' }
  | {
      type: 'boss_defeated';
      damageTakenDuringBoss: number;
      difficulty: Difficulty;
      isFinalBoss: boolean;
      bossVariant: BossVariant;
    }
  | { type: 'boss_rush_cleared'; totalTime: number; difficulty: Difficulty }
  | { type: 'endless_floor_reached'; floor: number; score: number }
  | { type: 'practice_boss_defeated'; bossIndex: number; damageTakenDuringBoss: number; difficulty: Difficulty }
  | { type: 'custom_stage_cleared'; damageTaken: number; score: number }
  | {
      type: 'daily_cleared';
      dateKey: string;
      totalTime: number;
      score: number;
      damageTaken: number;
      clearRank: string;
      difficulty: Difficulty;
    }
  | { type: 'score_reached'; score: number }
  | { type: 'shrine_offer' }
  | {
      type: 'stage_cleared';
      stageIndex: number;
      stageCount: number;
      stageTime: number;
      parTime: number;
      damageTaken: number;
      clearRank: string;
      difficulty: Difficulty;
      newGamePlus: boolean;
      allCoinsCollected: boolean;
      score: number;
      coins: number;
    };

export interface SavedProgress {
  highScore: number;
  bestTime: number | null;
  unlockedStage: number;
  sfxMuted: boolean;
  musicMuted: boolean;
  sfxVolume: number;
  musicVolume: number;
  scanlines: boolean;
  speedrunTimer: boolean;
  newGamePlus: boolean;
  selectedArmor: string;
  stageRecords: Record<number, StageRecord>;
  campaignCleared: boolean;
  bossRushBestTime: number | null;
  bestEndlessFloor: number;
  bestEndlessScore: number;
  dailyBestTimes?: Record<string, number>;
  emberShards?: number;
  purchasedSkins?: string[];
  clearedCommunityIds?: string[];
  metaUpgrades?: {
    vitality: number;
    emberFlask: number;
    keenBlade: number;
    swiftGreaves: number;
    aegisWard: number;
  };
  keyBindings: KeyBindings;
}
