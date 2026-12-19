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

export type EnemyKind = 'slime' | 'bat' | 'beetle' | 'wisp' | 'boss';

export type PickupKind = 'coin' | 'gem' | 'heart';

export type TileKind =
  | '.' // Empty
  | '#' // Ground / top grass or themed surface
  | '=' // Solid fill / brick / stone
  | 'B' // Decorative bridge / one-way platform
  | '^' // Spikes (up)
  | 'C' // Breakable crate
  | 'S' // Spring pad
  | 'K' // Checkpoint
  | 'G' // Goal banner
  | 'T' // Torch / lantern prop
  | 'P' // Player spawn
  | 'o' // Coin
  | 'g' // Gem
  | 'h' // Heart
  | 'e' // Slime enemy
  | 'b' // Bat enemy
  | 'r' // Beetle enemy
  | 'w' // Flame wisp
  | 'X'; // Boss (Crown Golem)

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
  bossPhase?: 'idle' | 'charge' | 'jump' | 'slam' | 'recover';
  bossJumpCount?: number;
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

export interface Crate {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  broken: boolean;
  loot: PickupKind;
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
  musicIndex: number;
  accentColor: string;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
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
}

export interface HudSnapshot {
  state: GameState;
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
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  checkpointReached: boolean;
  enemiesDefeated: number;
  totalEnemiesInStage: number;
  stageBonus: number;
  timeBonus: number;
  clearRank: string;
}

export interface SavedProgress {
  highScore: number;
  bestTime: number | null;
  unlockedStage: number;
  sfxMuted: boolean;
  musicMuted: boolean;
  scanlines: boolean;
}
