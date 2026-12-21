import { sound } from './audio';
import { BOSS_RUSH_LEVELS, LEVELS, generateEndlessFloor } from './levels';
import { ArmorPaletteId, drawBossSprite, drawSprite } from './sprites';
import {
  BossVariant,
  Checkpoint,
  Crate,
  CrumblingBridge,
  Difficulty,
  Enemy,
  FlameTurret,
  FloatingText,
  GameMilestoneEvent,
  GameMode,
  GameState,
  HudSnapshot,
  InputState,
  LevelDefinition,
  MovingPlatform,
  Particle,
  Pickup,
  PickupKind,
  Projectile,
  SecretWall,
  Spring,
  TILE_SIZE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './types';

interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  attackTimer: number;
  attackCooldown: number;
  invulnTimer: number;
  animTimer: number;
  hp: number;
  maxHp: number;
  spawnX: number;
  spawnY: number;
  onPlatform: MovingPlatform | null;
  dead: boolean;
  hasShield: boolean;
  fireballCharges: number;
  dashTimer: number;
  dashCooldown: number;
  canAirDash: boolean;
  dashEvadeAwardedThisDash: boolean;
  downSlashTimer: number;
  dashStrikeTimer: number;
  pogoBouncedThisSwing: boolean;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  speed: number;
  layer: number;
}

interface Star {
  x: number;
  y: number;
  phase: number;
  big: boolean;
}

const GRAVITY = 560;
const FALL_GRAVITY = 720;
const MOVE_SPEED = 104;
const GROUND_ACCEL = 880;
const GROUND_DECEL = 940;
const AIR_ACCEL = 640;
const AIR_DECEL = 280;
const JUMP_VEL = -218;
const SPRING_VEL = -305;
const STOMP_VEL = -195;
const MAX_FALL = 290;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 0.55;
const DASH_SPEED = 248;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMilestone?: (event: GameMilestoneEvent) => void;

  private state: GameState = 'TITLE_MENU';
  private mode: GameMode = 'campaign';
  private endlessFloor = 1;
  private bossRushRound = 0;
  private difficulty: Difficulty = 'normal';
  private newGamePlus = false;
  private bossMusicActive = false;
  private stageIndex = 0;
  private level: LevelDefinition = LEVELS[0];
  private grid: string[] = [];
  private levelCols = 0;
  private levelRows = 0;
  private worldWidth = 0;
  private worldHeight = 0;

  private player!: Player;
  private enemies: Enemy[] = [];
  private pickups: Pickup[] = [];
  private crates: Crate[] = [];
  private secretWalls: SecretWall[] = [];
  private crumblingBridges: CrumblingBridge[] = [];
  private flameTurrets: FlameTurret[] = [];
  private projectiles: Projectile[] = [];
  private springs: Spring[] = [];
  private checkpoints: Checkpoint[] = [];
  private torches: Array<{ x: number; y: number; phase: number }> = [];
  private movingPlatforms: MovingPlatform[] = [];
  private goalPos = { x: 0, y: 0 };
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private clouds: Cloud[] = [];
  private stars: Star[] = [];

  private score = 0;
  private highScore = 0;
  private coins = 0;
  private totalCoinsInStage = 0;
  private stageTime = 0;
  private totalTime = 0;
  private combo = 0;
  private bestCombo = 0;
  private comboTimer = 0;
  private enemiesDefeated = 0;
  private totalEnemiesInStage = 0;
  private stageBonus = 0;
  private timeBonus = 0;
  private clearRank = 'A';
  private checkpointReached = false;
  private stageDamageTaken = 0;
  private bossDamageTaken = 0;
  private bossEngaged = false;
  private cratesBrokenInRun = 0;
  private allCoinsEmittedForStage = false;
  private relicFoundInStage = false;
  private armorId: ArmorPaletteId = 'crimson';

  private camX = 0;
  private camY = 12;
  private shakeTimer = 0;
  private shakeMagnitude = 0;
  private hitstopTimer = 0;
  private time = 0;
  private accumulator = 0;
  private lastTimestamp = 0;
  private rafId: number | null = null;
  private hudEmitTimer = 0;
  private nextId = 1;
  private attackHitIds = new Set<number>();

  private input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    jumpPressed: false,
    attack: false,
    attackPressed: false,
    dash: false,
    dashPressed: false,
  };

  private titleAutoDir = 1;
  private titleJumpTimer = 1.6;
  private victoryFireworkTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    initialHighScore = 0,
    onMilestone?: (event: GameMilestoneEvent) => void,
  ) {
    this.canvas = canvas;
    this.canvas.width = VIEW_WIDTH;
    this.canvas.height = VIEW_HEIGHT;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;
    this.onHudUpdate = onHudUpdate;
    this.onMilestone = onMilestone;
    this.highScore = initialHighScore;

    this.initBackdropProps();
    this.loadStage(0, true);
    this.emitHud();
  }

  private initBackdropProps(): void {
    this.clouds = [];
    for (let i = 0; i < 10; i++) {
      this.clouds.push({
        x: (i * 48 + Math.random() * 20) % 420,
        y: 12 + (i % 4) * 14 + Math.random() * 6,
        w: 22 + (i % 3) * 12,
        speed: 4 + (i % 3) * 3.5,
        layer: i % 2,
      });
    }
    this.stars = [];
    for (let i = 0; i < 48; i++) {
      this.stars.push({
        x: Math.floor((i * 73) % VIEW_WIDTH),
        y: Math.floor((i * 41) % 92),
        phase: i * 0.7,
        big: i % 5 === 0,
      });
    }
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      this.accumulator += dt;
      const fixedStep = 1 / 60;
      while (this.accumulator >= fixedStep) {
        this.update(fixedStep);
        this.accumulator -= fixedStep;
      }

      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.stopMusic();
  }

  public setInput(partial: Partial<InputState>): void {
    if (partial.jump && !this.input.jump) {
      this.input.jumpPressed = true;
    }
    if (partial.attack && !this.input.attack) {
      this.input.attackPressed = true;
    }
    if (partial.dash && !this.input.dash) {
      this.input.dashPressed = true;
    }
    Object.assign(this.input, partial);
  }

  public setDifficulty(diff: Difficulty): void {
    this.difficulty = diff;
    if (this.state === 'TITLE_MENU') {
      this.player.maxHp = diff === 'hard' ? 2 : 3;
      this.player.hp = this.player.maxHp;
    }
    this.emitHud();
  }

  public setNewGamePlus(enabled: boolean): void {
    this.newGamePlus = enabled;
    if (this.state === 'TITLE_MENU' && this.player) {
      this.player.fireballCharges = enabled ? 1 : 0;
    }
    this.emitHud();
  }

  public setHighScore(score: number): void {
    this.highScore = Math.max(this.highScore, score);
    this.emitHud();
  }

  public setArmor(armorId: ArmorPaletteId): void {
    this.armorId = armorId;
  }

  public startNewGame(startStage = 0): void {
    sound.unlock();
    sound.playSelect();
    this.mode = 'campaign';
    this.endlessFloor = 1;
    this.bossRushRound = 0;
    this.score = 0;
    this.totalTime = 0;
    this.bestCombo = 0;
    this.cratesBrokenInRun = 0;
    this.loadStage(startStage, false);
    this.state = 'PLAYING';
    sound.startMusic(this.level.theme.musicIndex);
    this.emitHud();
  }

  public startBossRush(): void {
    sound.unlock();
    sound.playSelect();
    this.mode = 'boss_rush';
    this.bossRushRound = 0;
    this.endlessFloor = 1;
    this.score = 0;
    this.totalTime = 0;
    this.bestCombo = 0;
    this.cratesBrokenInRun = 0;
    this.stageIndex = 0;
    this.loadLevelDefinition(BOSS_RUSH_LEVELS[0], false);
    this.state = 'PLAYING';
    sound.startMusic(this.level.theme.musicIndex);
    this.emitHud();
  }

  public startEndlessTower(): void {
    sound.unlock();
    sound.playSelect();
    this.mode = 'endless';
    this.endlessFloor = 1;
    this.bossRushRound = 0;
    this.score = 0;
    this.totalTime = 0;
    this.bestCombo = 0;
    this.cratesBrokenInRun = 0;
    this.stageIndex = 0;
    this.loadLevelDefinition(generateEndlessFloor(1), false);
    this.onMilestone?.({ type: 'endless_floor_reached', floor: 1, score: 0 });
    this.state = 'PLAYING';
    sound.startMusic(this.level.theme.musicIndex);
    this.emitHud();
  }

  public nextStage(): void {
    sound.unlock();
    sound.playSelect();
    if (this.mode === 'boss_rush') {
      this.startBossRush();
      return;
    }
    if (this.mode === 'endless') {
      this.startEndlessTower();
      return;
    }
    if (this.stageIndex + 1 < LEVELS.length) {
      this.loadStage(this.stageIndex + 1, false);
      this.state = 'PLAYING';
      sound.setTrack(this.level.theme.musicIndex);
      sound.startMusic(this.level.theme.musicIndex);
    } else {
      this.startNewGame(0);
    }
    this.emitHud();
  }

  public restartStage(): void {
    sound.unlock();
    sound.playSelect();
    if (this.mode === 'boss_rush') {
      this.startBossRush();
      return;
    }
    if (this.mode === 'endless') {
      this.startEndlessTower();
      return;
    }
    this.loadStage(this.stageIndex, false);
    this.state = 'PLAYING';
    sound.startMusic(this.level.theme.musicIndex);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      sound.stopMusic();
      sound.playSelect();
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      sound.startMusic(this.bossMusicActive ? 5 : this.level.theme.musicIndex);
      sound.playSelect();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    sound.stopMusic();
    sound.playSelect();
    this.mode = 'campaign';
    this.state = 'TITLE_MENU';
    this.loadStage(0, true);
    this.emitHud();
  }

  public getState(): GameState {
    return this.state;
  }

  private loadStage(index: number, isTitlePreview: boolean): void {
    this.stageIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.loadLevelDefinition(LEVELS[this.stageIndex], isTitlePreview);
  }

  private loadLevelDefinition(
    levelDef: LevelDefinition,
    isTitlePreview: boolean,
    preserveCarry?: { hp: number; hasShield: boolean; fireballCharges: number },
  ): void {
    this.level = levelDef;
    this.grid = this.level.grid.map((row) => row);
    this.levelRows = this.grid.length;
    this.levelCols = this.grid[0].length;
    this.worldWidth = this.levelCols * TILE_SIZE;
    this.worldHeight = this.levelRows * TILE_SIZE;

    this.enemies = [];
    this.pickups = [];
    this.crates = [];
    this.secretWalls = [];
    this.crumblingBridges = [];
    this.flameTurrets = [];
    this.projectiles = [];
    this.springs = [];
    this.checkpoints = [];
    this.torches = [];
    this.movingPlatforms = [];
    this.particles = [];
    this.floatingTexts = [];
    this.attackHitIds.clear();

    this.coins = 0;
    this.totalCoinsInStage = 0;
    this.stageTime = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.enemiesDefeated = 0;
    this.checkpointReached = false;
    this.stageDamageTaken = 0;
    this.bossDamageTaken = 0;
    this.bossEngaged = false;
    this.bossMusicActive = false;
    this.allCoinsEmittedForStage = false;
    this.relicFoundInStage = false;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;

    const regularEnemyHp = this.newGamePlus ? 2 : 1;

    let spawnX = 32;
    let spawnY = 96;

    for (let ty = 0; ty < this.levelRows; ty++) {
      const row = this.grid[ty];
      for (let tx = 0; tx < this.levelCols; tx++) {
        const ch = row[tx];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        switch (ch) {
          case 'P':
            spawnX = px + 3;
            spawnY = py + 2;
            break;
          case 'o':
            this.pickups.push({
              id: this.nextId++,
              kind: 'coin',
              x: px + 4,
              y: py + 3,
              baseY: py + 3,
              bobOffset: tx * 0.5,
              collected: false,
            });
            this.totalCoinsInStage += 1;
            break;
          case 'g':
            this.pickups.push({
              id: this.nextId++,
              kind: 'gem',
              x: px + 3,
              y: py + 3,
              baseY: py + 3,
              bobOffset: tx * 0.6,
              collected: false,
            });
            break;
          case 'h':
            this.pickups.push({
              id: this.nextId++,
              kind: 'heart',
              x: px + 3,
              y: py + 3,
              baseY: py + 3,
              bobOffset: tx * 0.4,
              collected: false,
            });
            break;
          case 'C': {
            const loot: PickupKind = (tx + ty) % 5 === 0 ? 'heart' : 'gem';
            this.crates.push({
              id: this.nextId++,
              tx,
              ty,
              x: px,
              y: py,
              broken: false,
              loot,
            });
            break;
          }
          case 'D':
            this.secretWalls.push({
              id: this.nextId++,
              tx,
              ty,
              x: px,
              y: py,
              broken: false,
            });
            break;
          case 'V':
            this.crumblingBridges.push({
              id: this.nextId++,
              tx,
              ty,
              x: px,
              y: py,
              state: 'intact',
              timer: 0,
            });
            break;
          case 'L':
            this.flameTurrets.push({
              id: this.nextId++,
              tx,
              ty,
              x: px,
              y: py,
              dir: -1,
              timer: 1.5 + (tx % 3) * 0.35,
              telegraphTimer: 0,
            });
            break;
          case 'A':
            this.pickups.push({
              id: this.nextId++,
              kind: 'shield',
              x: px + 2,
              y: py + 2,
              baseY: py + 2,
              bobOffset: tx * 0.5,
              collected: false,
            });
            break;
          case 'F':
            this.pickups.push({
              id: this.nextId++,
              kind: 'fireball',
              x: px + 2,
              y: py + 2,
              baseY: py + 2,
              bobOffset: tx * 0.7,
              collected: false,
            });
            break;
          case 'R':
            this.pickups.push({
              id: this.nextId++,
              kind: 'relic',
              x: px + 2,
              y: py + 2,
              baseY: py + 2,
              bobOffset: tx * 0.3,
              collected: false,
            });
            break;
          case 'S':
            this.springs.push({
              id: this.nextId++,
              x: px,
              y: py + 6,
              bounceTimer: 0,
            });
            break;
          case 'K':
            this.checkpoints.push({
              id: this.nextId++,
              x: px,
              y: py - 8,
              activated: false,
              waveTimer: 0,
            });
            break;
          case 'T':
            this.torches.push({ x: px + 8, y: py + 6, phase: tx * 0.9 });
            break;
          case 'G':
            this.goalPos = { x: px, y: py - 16 };
            break;
          case 'e':
            this.enemies.push({
              id: this.nextId++,
              kind: 'slime',
              x: px + 1,
              y: py + 4,
              w: 12,
              h: 10,
              vx: 28,
              vy: 0,
              dir: -1,
              hp: regularEnemyHp,
              maxHp: regularEnemyHp,
              baseX: px,
              baseY: py + 4,
              animTimer: Math.random() * 4,
              stateTimer: 1.0 + Math.random() * 0.8,
              hurtTimer: 0,
              grounded: false,
              alive: true,
            });
            break;
          case 'b':
            this.enemies.push({
              id: this.nextId++,
              kind: 'bat',
              x: px,
              y: py,
              w: 14,
              h: 10,
              vx: 36,
              vy: 0,
              dir: -1,
              hp: regularEnemyHp,
              maxHp: regularEnemyHp,
              baseX: px,
              baseY: py,
              animTimer: Math.random() * 3,
              stateTimer: 0,
              hurtTimer: 0,
              grounded: false,
              alive: true,
            });
            break;
          case 'r':
            this.enemies.push({
              id: this.nextId++,
              kind: 'beetle',
              x: px,
              y: py + 4,
              w: 14,
              h: 10,
              vx: 30,
              vy: 0,
              dir: 1,
              hp: regularEnemyHp,
              maxHp: regularEnemyHp,
              baseX: px,
              baseY: py + 4,
              animTimer: Math.random() * 2,
              stateTimer: 0,
              hurtTimer: 0,
              grounded: false,
              alive: true,
            });
            break;
          case 'w':
            this.enemies.push({
              id: this.nextId++,
              kind: 'wisp',
              x: px + 2,
              y: py + 1,
              w: 10,
              h: 12,
              vx: 24,
              vy: 0,
              dir: -1,
              hp: regularEnemyHp,
              maxHp: regularEnemyHp,
              baseX: px + 2,
              baseY: py + 1,
              animTimer: Math.random() * 3,
              stateTimer: 0,
              hurtTimer: 0,
              grounded: false,
              alive: true,
            });
            break;
          case 'M':
          case 'X': {
            const isFinal = ch === 'X';
            const themeId = this.level.theme.id;
            const variant: BossVariant = isFinal
              ? themeId === 'volcano'
                ? 'volcano'
                : 'citadel'
              : themeId === 'meadow'
                ? 'meadow'
                : themeId === 'canyon'
                  ? 'canyon'
                  : 'spire';
            const bossName =
              variant === 'volcano'
                ? 'Ember Wyrm'
                : variant === 'citadel'
                  ? 'Crown Golem'
                  : variant === 'meadow'
                    ? 'Moss Titan'
                    : variant === 'canyon'
                      ? 'Canyon Brute'
                      : 'Astral Sentinel';
            const baseHp = variant === 'volcano' ? 6 : isFinal ? 5 : variant === 'meadow' ? 3 : 4;
            const bossHp =
              baseHp +
              (this.difficulty === 'hard' ? (isFinal ? 2 : 1) : 0) +
              (this.newGamePlus ? 2 : 0);
            const w = isFinal ? 20 : 18;
            const h = isFinal ? 22 : 18;
            const arena = this.computeBossArena(tx, ty, w);
            this.enemies.push({
              id: this.nextId++,
              kind: 'boss',
              x: px - 4,
              y: py - (isFinal ? 8 : 4),
              w,
              h,
              vx: 0,
              vy: 0,
              dir: -1,
              hp: bossHp,
              maxHp: bossHp,
              baseX: px - 4,
              baseY: py - (isFinal ? 8 : 4),
              animTimer: 0,
              stateTimer: 1.2,
              hurtTimer: 0,
              grounded: false,
              alive: true,
              bossPhase: 'idle',
              bossJumpCount: 0,
              bossVariant: variant,
              bossName,
              arenaMinX: arena.minX,
              arenaMaxX: arena.maxX,
            });
            break;
          }
          default:
            break;
        }
      }
    }

    if (this.level.movingPlatforms) {
      for (const mp of this.level.movingPlatforms) {
        this.movingPlatforms.push({
          x: mp.tx * TILE_SIZE,
          y: mp.ty * TILE_SIZE,
          w: mp.widthTiles * TILE_SIZE,
          h: 6,
          startX: mp.tx * TILE_SIZE,
          startY: mp.ty * TILE_SIZE,
          endX: mp.endTx * TILE_SIZE,
          endY: mp.endTy * TILE_SIZE,
          speed: mp.speed,
          t: 0,
          dir: 1,
          dx: 0,
          dy: 0,
        });
      }
    }

    this.totalEnemiesInStage = this.enemies.length;
    const maxHp = this.difficulty === 'hard' ? 2 : 3;

    this.player = {
      x: spawnX,
      y: spawnY,
      w: 10,
      h: 14,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      invulnTimer: 0,
      animTimer: 0,
      hp: preserveCarry ? Math.min(maxHp, Math.max(1, preserveCarry.hp)) : maxHp,
      maxHp,
      spawnX,
      spawnY,
      onPlatform: null,
      dead: false,
      hasShield: preserveCarry?.hasShield ?? false,
      fireballCharges: preserveCarry ? preserveCarry.fireballCharges : this.newGamePlus ? 1 : 0,
      dashTimer: 0,
      dashCooldown: 0,
      canAirDash: true,
      dashEvadeAwardedThisDash: false,
      downSlashTimer: 0,
      dashStrikeTimer: 0,
      pogoBouncedThisSwing: false,
    };

    this.camX = Math.max(0, Math.min(this.worldWidth - VIEW_WIDTH, spawnX - (isTitlePreview ? 80 : 120)));
    this.camY = Math.max(0, this.worldHeight - VIEW_HEIGHT);
  }

  private getTile(tx: number, ty: number): string {
    if (tx < 0 || tx >= this.levelCols) return '='; // solid side walls
    if (ty < 0) return '.';
    if (ty >= this.levelRows) return '.';
    return this.grid[ty][tx];
  }

  private isSolid(tx: number, ty: number): boolean {
    const ch = this.getTile(tx, ty);
    if (ch === '#' || ch === '=' || ch === 'L') return true;
    if (ch === 'C') {
      const crate = this.crates.find((c) => c.tx === tx && c.ty === ty && !c.broken);
      return Boolean(crate);
    }
    if (ch === 'D') {
      const wall = this.secretWalls.find((w) => w.tx === tx && w.ty === ty && !w.broken);
      return Boolean(wall);
    }
    return false;
  }

  private isOneWay(tx: number, ty: number): boolean {
    const ch = this.getTile(tx, ty);
    if (ch === 'B') return true;
    if (ch === 'V') {
      const bridge = this.crumblingBridges.find((b) => b.tx === tx && b.ty === ty);
      return Boolean(bridge && bridge.state !== 'broken');
    }
    return false;
  }

  private update(dt: number): void {
    this.time += dt;

    // Drift clouds gently in all active/title states
    for (const c of this.clouds) {
      c.x -= c.speed * dt;
      if (c.x + c.w < -20) {
        c.x = VIEW_WIDTH + 30 + Math.random() * 40;
      }
    }

    if (this.state === 'PAUSED') {
      this.consumePressedInputs();
      return;
    }

    if (this.state === 'VICTORY') {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.victoryFireworkTimer -= dt;
      if (this.victoryFireworkTimer <= 0) {
        this.victoryFireworkTimer = 0.45 + Math.random() * 0.4;
        const fx = this.camX + 40 + Math.random() * (VIEW_WIDTH - 80);
        const fy = 26 + Math.random() * 64;
        const colors = ['#fee761', '#ff5e3a', '#3acbe8', '#a7f070', '#ffffff'];
        this.spawnBurst(fx, fy, colors[Math.floor(Math.random() * colors.length)], 14, 75, 90);
      }
      this.consumePressedInputs();
      return;
    }

    if (this.state === 'ROUND_SUMMARY' || this.state === 'GAME_OVER') {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.consumePressedInputs();
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      if (this.shakeTimer > 0) this.shakeTimer -= dt;
      return;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    this.updateMovingPlatforms(dt);
    this.updateCrumblingBridges(dt);

    if (this.state === 'TITLE_MENU') {
      this.updateTitlePreview(dt);
    } else if (this.state === 'PLAYING') {
      this.stageTime += dt;
      this.totalTime += dt;
      this.updatePlayer(dt);
      this.updateFlameTurrets(dt);

      const activeBoss = this.enemies.find((e) => e.kind === 'boss' && e.alive);
      const shouldPlayBossTheme = Boolean(
        activeBoss &&
          (this.mode === 'boss_rush' ||
            Math.abs(this.player.x - activeBoss.x) < 175 ||
            activeBoss.hp < activeBoss.maxHp),
      );
      if (shouldPlayBossTheme && !this.bossMusicActive) {
        this.bossMusicActive = true;
        sound.setTrack(5);
      } else if (!shouldPlayBossTheme && this.bossMusicActive) {
        this.bossMusicActive = false;
        sound.setTrack(this.level.theme.musicIndex);
      }
    }

    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateSpringsAndCheckpoints(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateCamera(dt);

    this.consumePressedInputs();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private consumePressedInputs(): void {
    this.input.jumpPressed = false;
    this.input.attackPressed = false;
    this.input.dashPressed = false;
  }

  private computeBossArena(tx: number, ty: number, width: number): { minX: number; maxX: number } {
    let left = tx;
    while (left > 0) {
      const floor = this.getTile(left - 1, ty + 1);
      const wall = this.getTile(left - 1, ty);
      if ((floor === '#' || floor === '=') && wall !== '#' && wall !== '=') {
        left -= 1;
      } else {
        break;
      }
    }
    let right = tx;
    while (right < this.levelCols - 1) {
      const floor = this.getTile(right + 1, ty + 1);
      const wall = this.getTile(right + 1, ty);
      if ((floor === '#' || floor === '=') && wall !== '#' && wall !== '=') {
        right += 1;
      } else {
        break;
      }
    }
    const minX = left * TILE_SIZE + 2;
    const maxX = Math.max(minX + 16, (right + 1) * TILE_SIZE - width - 2);
    return { minX, maxX };
  }

  private updateTitlePreview(dt: number): void {
    // Showcase patrol along the sunny opening meadow
    const p = this.player;
    if (p.x > 165) this.titleAutoDir = -1;
    if (p.x < 40) this.titleAutoDir = 1;
    this.titleJumpTimer -= dt;
    p.facing = this.titleAutoDir;
    p.vx = this.titleAutoDir * 44;
    if (this.titleJumpTimer <= 0 && p.grounded) {
      p.vy = -175;
      p.grounded = false;
      this.titleJumpTimer = 1.9 + Math.random() * 1.1;
      this.spawnDust(p.x + p.w / 2, p.y + p.h, 4);
    }
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
    this.moveEntityWithCollision(p, dt);
    p.animTimer += dt * 7;
  }

  private updateMovingPlatforms(dt: number): void {
    for (const mp of this.movingPlatforms) {
      const oldX = mp.x;
      const oldY = mp.y;
      mp.t += mp.dir * mp.speed * dt;
      if (mp.t >= 1) {
        mp.t = 1;
        mp.dir = -1;
      } else if (mp.t <= 0) {
        mp.t = 0;
        mp.dir = 1;
      }
      // Smooth ease-in-out
      const ease = mp.t * mp.t * (3 - 2 * mp.t);
      mp.x = mp.startX + (mp.endX - mp.startX) * ease;
      mp.y = mp.startY + (mp.endY - mp.startY) * ease;
      mp.dx = mp.x - oldX;
      mp.dy = mp.y - oldY;
    }
  }

  private updateCrumblingBridges(dt: number): void {
    for (const b of this.crumblingBridges) {
      if (b.state === 'shaking') {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = 'broken';
          b.timer = 2.6;
          sound.playCrumble();
          this.spawnBurst(b.x + 8, b.y + 4, this.level.theme.bridgeMain, 8, 70, 220);
        }
      } else if (b.state === 'broken') {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = 'intact';
          b.timer = 0;
          this.spawnBurst(b.x + 8, b.y + 4, '#fee761', 4, 38, 20);
        }
      }
    }
  }

  private triggerCrumblingBridge(tx: number, ty: number): void {
    const b = this.crumblingBridges.find((item) => item.tx === tx && item.ty === ty);
    if (b && b.state === 'intact') {
      b.state = 'shaking';
      b.timer = 0.42;
      sound.playCrumble();
    }
  }

  private updateFlameTurrets(dt: number): void {
    const p = this.player;
    for (const t of this.flameTurrets) {
      t.dir = p.x + p.w / 2 >= t.x + 8 ? 1 : -1;
      if (Math.abs(p.x - t.x) > 175) {
        t.telegraphTimer = 0;
        continue;
      }
      t.timer -= dt;
      if (t.timer <= 0.45 && t.timer > 0) {
        t.telegraphTimer = t.timer;
      }
      if (t.timer <= 0) {
        t.timer = this.difficulty === 'hard' ? 1.85 : 2.35;
        t.telegraphTimer = 0;
        sound.playTurretFire();
        const speed = (this.difficulty === 'hard' ? 136 : 118) * (this.newGamePlus ? 1.1 : 1);
        this.projectiles.push({
          id: this.nextId++,
          x: t.dir > 0 ? t.x + 15 : t.x - 6,
          y: t.y + 5,
          vx: t.dir * speed,
          vy: 0,
          w: 7,
          h: 5,
          life: 1.75,
          fromPlayer: false,
          kind: 'turret_bolt',
          gravity: 0,
          color: '#ff5e3a',
        });
        this.spawnBurst(t.dir > 0 ? t.x + 16 : t.x, t.y + 7, '#ff9f40', 4, 45, 20);
      }
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.attackTimer > 0) p.attackTimer -= dt;
    if (p.downSlashTimer > 0) p.downSlashTimer = Math.max(0, p.downSlashTimer - dt);
    if (p.dashStrikeTimer > 0) p.dashStrikeTimer = Math.max(0, p.dashStrikeTimer - dt);
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);

    // Carry player with moving platform
    if (p.onPlatform) {
      p.x += p.onPlatform.dx;
      p.y += p.onPlatform.dy;
    }

    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);

    // Trigger Dash Dodge with invulnerability frames
    if (
      this.input.dashPressed &&
      p.dashTimer <= 0 &&
      p.dashCooldown <= 0 &&
      (p.grounded || p.canAirDash)
    ) {
      if (moveDir !== 0) {
        p.facing = moveDir;
      }
      p.dashTimer = DASH_DURATION;
      p.dashCooldown = DASH_COOLDOWN;
      if (!p.grounded) {
        p.canAirDash = false;
      }
      p.dashEvadeAwardedThisDash = false;
      p.invulnTimer = Math.max(p.invulnTimer, DASH_DURATION + 0.06);
      p.vx = p.facing * DASH_SPEED;
      p.vy = 0;
      p.onPlatform = null;
      sound.playDash();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#64e3ff', 7, 70, 20);
      this.emitHud();
    }

    if (p.dashTimer > 0) {
      p.vx = p.facing * DASH_SPEED;
      p.vy = 0;
      if (Math.random() < 0.85) {
        this.particles.push({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 4,
          y: p.y + 3 + Math.random() * 8,
          vx: -p.facing * 24,
          vy: (Math.random() - 0.5) * 14,
          life: 0.14,
          maxLife: 0.14,
          color: Math.random() > 0.4 ? '#64e3ff' : '#fff9d6',
          size: 2,
          gravity: 0,
        });
      }
    } else {
      // Horizontal movement
      if (moveDir !== 0) {
        p.facing = moveDir;
        const accel = p.grounded ? GROUND_ACCEL : AIR_ACCEL;
        p.vx += moveDir * accel * dt;
        if (Math.abs(p.vx) > MOVE_SPEED) {
          p.vx = Math.sign(p.vx) * Math.max(MOVE_SPEED, Math.abs(p.vx) - 420 * dt);
        }
      } else {
        const decel = p.grounded ? GROUND_DECEL : AIR_DECEL;
        if (Math.abs(p.vx) <= decel * dt) {
          p.vx = 0;
        } else {
          p.vx -= Math.sign(p.vx) * decel * dt;
        }
      }

      // Coyote time & jump buffer
      if (p.grounded) {
        p.coyoteTimer = 0.11;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (this.input.jumpPressed) {
        p.jumpBufferTimer = 0.12;
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = JUMP_VEL;
        p.grounded = false;
        p.onPlatform = null;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        sound.playJump();
        this.spawnDust(p.x + p.w / 2, p.y + p.h, 5);
      }

      // Variable jump height cut
      if (!this.input.jump && p.vy < -75) {
        p.vy += FALL_GRAVITY * 1.1 * dt;
      }
    }

    // Sword attack: Dash-Strike, Down-Slash Aerial Pogo, or Standard Slash (+ Fireball)
    if (this.input.attackPressed && p.attackCooldown <= 0) {
      this.attackHitIds.clear();
      if (p.dashTimer > 0) {
        p.dashStrikeTimer = 0.18;
        p.downSlashTimer = 0;
        p.attackTimer = 0.18;
        p.attackCooldown = 0.28;
        sound.playDashStrike();
        this.spawnBurst(
          p.x + (p.facing > 0 ? p.w + 4 : -4),
          p.y + p.h / 2,
          '#fee761',
          8,
          95,
          25,
        );
      } else if (!p.grounded && this.input.down) {
        p.downSlashTimer = 0.17;
        p.dashStrikeTimer = 0;
        p.attackTimer = 0.17;
        p.attackCooldown = 0.24;
        p.pogoBouncedThisSwing = false;
        sound.playSlash();
      } else {
        p.downSlashTimer = 0;
        p.dashStrikeTimer = 0;
        p.attackTimer = 0.16;
        p.attackCooldown = 0.28;
        if (Math.abs(p.vx) < 120) {
          p.vx += p.facing * 52;
        }
        sound.playSlash();
        if (p.fireballCharges > 0) {
          p.fireballCharges -= 1;
          const projX = p.facing > 0 ? p.x + p.w + 1 : p.x - 9;
          const projY = p.y + 3;
          this.projectiles.push({
            id: this.nextId++,
            x: projX,
            y: projY,
            vx: p.facing * 205,
            vy: 0,
            w: 8,
            h: 8,
            life: 1.5,
            fromPlayer: true,
          });
          sound.playFireball();
          this.spawnBurst(projX + 4, projY + 4, '#ff9f40', 4, 40, 20);
          this.emitHud();
        }
      }
    }

    // Gravity (paused while dashing horizontally)
    if (p.dashTimer <= 0) {
      const g = p.vy > 0 ? FALL_GRAVITY : GRAVITY;
      p.vy = Math.min(MAX_FALL, p.vy + g * dt);
    }

    const wasGrounded = p.grounded;
    this.movePlayerWithCollisions(dt);

    if (p.grounded) {
      p.canAirDash = true;
    }
    if (!wasGrounded && p.grounded) {
      this.spawnDust(p.x + p.w / 2, p.y + p.h, 4);
    }

    // Animation
    if (Math.abs(p.vx) > 8 && p.grounded) {
      p.animTimer += dt * 11;
    } else {
      p.animTimer += dt * 3;
    }

    // Active slash hitbox
    if (p.attackTimer > 0) {
      this.checkSlashHits();
    }

    // Spikes check
    const leftTx = Math.floor((p.x + 2) / TILE_SIZE);
    const rightTx = Math.floor((p.x + p.w - 3) / TILE_SIZE);
    const footTy = Math.floor((p.y + p.h - 2) / TILE_SIZE);
    const midTy = Math.floor((p.y + p.h / 2) / TILE_SIZE);
    if (
      this.getTile(leftTx, footTy) === '^' ||
      this.getTile(rightTx, footTy) === '^' ||
      this.getTile(leftTx, midTy) === '^' ||
      this.getTile(rightTx, midTy) === '^'
    ) {
      this.damagePlayer(1, p.facing * -1);
    }

    // Pit fall
    if (p.y > this.worldHeight + 18) {
      this.damagePlayer(1, 0, true);
    }

    // Goal check
    const bossAlive = this.enemies.some((e) => e.kind === 'boss' && e.alive);
    if (!bossAlive) {
      const dx = p.x + p.w / 2 - (this.goalPos.x + 8);
      const dy = p.y + p.h / 2 - (this.goalPos.y + 18);
      if (Math.abs(dx) < 16 && Math.abs(dy) < 26) {
        this.completeStage();
      }
    }
  }

  private movePlayerWithCollisions(dt: number): void {
    const p = this.player;
    const prevBottom = p.y + p.h;

    // Horizontal
    p.x += p.vx * dt;
    if (p.x < 2) {
      p.x = 2;
      p.vx = 0;
    }
    if (p.x + p.w > this.worldWidth - 2) {
      p.x = this.worldWidth - 2 - p.w;
      p.vx = 0;
    }

    const topTy = Math.floor((p.y + 1) / TILE_SIZE);
    const botTy = Math.floor((p.y + p.h - 1) / TILE_SIZE);
    if (p.vx > 0) {
      const rTx = Math.floor((p.x + p.w) / TILE_SIZE);
      for (let ty = topTy; ty <= botTy; ty++) {
        if (this.isSolid(rTx, ty)) {
          p.x = rTx * TILE_SIZE - p.w;
          p.vx = 0;
          break;
        }
      }
    } else if (p.vx < 0) {
      const lTx = Math.floor(p.x / TILE_SIZE);
      for (let ty = topTy; ty <= botTy; ty++) {
        if (this.isSolid(lTx, ty)) {
          p.x = (lTx + 1) * TILE_SIZE;
          p.vx = 0;
          break;
        }
      }
    }

    // Vertical
    p.y += p.vy * dt;
    p.grounded = false;
    p.onPlatform = null;

    const lTx = Math.floor((p.x + 1) / TILE_SIZE);
    const rTx = Math.floor((p.x + p.w - 1) / TILE_SIZE);

    if (p.vy >= 0) {
      const bTy = Math.floor((p.y + p.h) / TILE_SIZE);
      for (let tx = lTx; tx <= rTx; tx++) {
        if (this.isSolid(tx, bTy)) {
          p.y = bTy * TILE_SIZE - p.h;
          p.vy = 0;
          p.grounded = true;
          break;
        }
        if (this.isOneWay(tx, bTy) && prevBottom <= bTy * TILE_SIZE + 4) {
          p.y = bTy * TILE_SIZE - p.h;
          p.vy = 0;
          p.grounded = true;
          if (this.getTile(tx, bTy) === 'V') {
            this.triggerCrumblingBridge(tx, bTy);
          }
          break;
        }
      }
      // Moving platform one-way landing
      if (!p.grounded) {
        for (const mp of this.movingPlatforms) {
          const overlapX = p.x + p.w > mp.x + 1 && p.x < mp.x + mp.w - 1;
          if (overlapX && prevBottom <= mp.y + 6 && p.y + p.h >= mp.y) {
            p.y = mp.y - p.h;
            p.vy = 0;
            p.grounded = true;
            p.onPlatform = mp;
            break;
          }
        }
      }
    } else {
      const tTy = Math.floor(p.y / TILE_SIZE);
      for (let tx = lTx; tx <= rTx; tx++) {
        if (this.isSolid(tx, tTy)) {
          p.y = (tTy + 1) * TILE_SIZE;
          p.vy = 0;
          break;
        }
      }
    }
  }

  private moveEntityWithCollision(e: { x: number; y: number; w: number; h: number; vx: number; vy: number; grounded: boolean }, dt: number): boolean {
    let hitWall = false;
    e.x += e.vx * dt;
    const topTy = Math.floor((e.y + 1) / TILE_SIZE);
    const botTy = Math.floor((e.y + e.h - 1) / TILE_SIZE);

    if (e.vx > 0) {
      const rTx = Math.floor((e.x + e.w) / TILE_SIZE);
      for (let ty = topTy; ty <= botTy; ty++) {
        if (this.isSolid(rTx, ty)) {
          e.x = rTx * TILE_SIZE - e.w;
          hitWall = true;
          break;
        }
      }
    } else if (e.vx < 0) {
      const lTx = Math.floor(e.x / TILE_SIZE);
      for (let ty = topTy; ty <= botTy; ty++) {
        if (this.isSolid(lTx, ty)) {
          e.x = (lTx + 1) * TILE_SIZE;
          hitWall = true;
          break;
        }
      }
    }

    e.y += e.vy * dt;
    e.grounded = false;
    const lTx = Math.floor((e.x + 1) / TILE_SIZE);
    const rTx = Math.floor((e.x + e.w - 1) / TILE_SIZE);
    if (e.vy >= 0) {
      const bTy = Math.floor((e.y + e.h) / TILE_SIZE);
      for (let tx = lTx; tx <= rTx; tx++) {
        if (this.isSolid(tx, bTy) || this.isOneWay(tx, bTy)) {
          e.y = bTy * TILE_SIZE - e.h;
          e.vy = 0;
          e.grounded = true;
          break;
        }
      }
    } else {
      const tTy = Math.floor(e.y / TILE_SIZE);
      for (let tx = lTx; tx <= rTx; tx++) {
        if (this.isSolid(tx, tTy)) {
          e.y = (tTy + 1) * TILE_SIZE;
          e.vy = 0;
          break;
        }
      }
    }
    return hitWall;
  }

  private getSlashRect(): { x: number; y: number; w: number; h: number } {
    const p = this.player;
    if (p.downSlashTimer > 0) {
      return {
        x: p.x - 5,
        y: p.y + p.h - 2,
        w: p.w + 10,
        h: 16,
      };
    }
    if (p.dashStrikeTimer > 0) {
      const w = 28;
      const h = 20;
      return {
        x: p.facing > 0 ? p.x + p.w - 4 : p.x - w + 4,
        y: p.y - 3,
        w,
        h,
      };
    }
    const w = 22;
    const h = 16;
    const x = p.facing > 0 ? p.x + p.w - 2 : p.x - w + 2;
    const y = p.y - 1;
    return { x, y, w, h };
  }

  private checkSlashHits(): void {
    const p = this.player;
    const slash = this.getSlashRect();
    let pogoHit = false;
    const isDashStrike = p.dashStrikeTimer > 0;
    const slashDamage = isDashStrike ? 2 : 1;

    // Break crates
    for (const c of this.crates) {
      if (c.broken) continue;
      if (this.rectsOverlap(slash.x, slash.y, slash.w, slash.h, c.x, c.y, TILE_SIZE, TILE_SIZE)) {
        c.broken = true;
        pogoHit = true;
        sound.playCrateBreak();
        this.shake(0.12, 2);
        this.spawnBurst(c.x + 8, c.y + 8, '#c9884a', 10, 90, 260);
        this.addScore(50, c.x + 8, c.y, '#fee761');
        this.cratesBrokenInRun += 1;
        this.onMilestone?.({ type: 'crate_broken', cratesInRun: this.cratesBrokenInRun });
        // Spawn loot popping out
        this.pickups.push({
          id: this.nextId++,
          kind: c.loot,
          x: c.x + 3,
          y: c.y,
          baseY: c.y,
          bobOffset: 0,
          collected: false,
          vy: -135,
          fromCrate: true,
        });
      }
    }

    // Break secret cracked walls
    for (const w of this.secretWalls) {
      if (w.broken) continue;
      if (this.rectsOverlap(slash.x, slash.y, slash.w, slash.h, w.x, w.y, TILE_SIZE, TILE_SIZE)) {
        this.breakSecretWall(w);
        pogoHit = true;
      }
    }

    // Hit enemies
    for (const e of this.enemies) {
      if (!e.alive || this.attackHitIds.has(e.id)) continue;
      if (this.rectsOverlap(slash.x, slash.y, slash.w, slash.h, e.x, e.y, e.w, e.h)) {
        this.attackHitIds.add(e.id);
        this.hurtEnemy(e, slashDamage, 'slash');
        pogoHit = true;
        if (isDashStrike) {
          this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#64e3ff', 10, 95, 110);
          this.onMilestone?.({ type: 'dash_strike_hit' });
        }
      }
    }

    // Down-slash pogo bounce off enemies, crates, secret walls, or spikes (^)
    if (p.downSlashTimer > 0 && !p.pogoBouncedThisSwing) {
      if (!pogoHit) {
        const minTx = Math.floor(slash.x / TILE_SIZE);
        const maxTx = Math.floor((slash.x + slash.w - 1) / TILE_SIZE);
        const minTy = Math.floor(slash.y / TILE_SIZE);
        const maxTy = Math.floor((slash.y + slash.h - 1) / TILE_SIZE);
        for (let ty = minTy; ty <= maxTy; ty++) {
          for (let tx = minTx; tx <= maxTx; tx++) {
            if (this.getTile(tx, ty) === '^') {
              pogoHit = true;
              break;
            }
          }
          if (pogoHit) break;
        }
      }

      if (pogoHit) {
        p.pogoBouncedThisSwing = true;
        p.vy = -214;
        p.grounded = false;
        p.onPlatform = null;
        p.canAirDash = true;
        sound.playPogo();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h + 3, '#fff9d6', 7, 70, 80);
        this.onMilestone?.({ type: 'pogo_bounce' });
      }
    }
  }

  private breakSecretWall(w: SecretWall): void {
    w.broken = true;
    sound.playSecret();
    this.shake(0.18, 2.5);
    this.spawnBurst(w.x + 8, w.y + 8, this.level.theme.fillAlt, 10, 95, 240);
    this.spawnBurst(w.x + 8, w.y + 8, '#fee761', 7, 75, 110);
    this.addScore(150, w.x + 8, w.y - 2, '#fee761');
    this.floatingTexts[this.floatingTexts.length - 1].text = 'SECRET!';
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.gravity) {
        pr.vy += pr.gravity * dt;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.groundHugging) {
        const midTx = Math.floor((pr.x + pr.w / 2) / TILE_SIZE);
        const footTy = Math.floor((pr.y + pr.h) / TILE_SIZE);
        if (this.isSolid(midTx, footTy) && pr.vy >= 0) {
          pr.y = footTy * TILE_SIZE - pr.h;
          pr.vy = pr.kind === 'rock' ? -75 : 0;
        }
      }

      if (Math.random() < 0.55) {
        const trailColor = pr.color ?? (Math.random() > 0.5 ? '#fee761' : '#ff5e3a');
        this.particles.push({
          x: pr.x + pr.w / 2 + (Math.random() - 0.5) * 3,
          y: pr.y + pr.h / 2 + (Math.random() - 0.5) * 3,
          vx: -pr.vx * 0.08 + (Math.random() - 0.5) * 14,
          vy: -10 - Math.random() * 12,
          life: 0.14 + Math.random() * 0.08,
          maxLife: 0.22,
          color: trailColor,
          size: Math.random() > 0.5 ? 2 : 1,
          gravity: -10,
        });
      }

      let hit = false;

      if (pr.fromPlayer) {
        // Hit crates
        for (const c of this.crates) {
          if (c.broken) continue;
          if (this.rectsOverlap(pr.x, pr.y, pr.w, pr.h, c.x, c.y, TILE_SIZE, TILE_SIZE)) {
            c.broken = true;
            sound.playCrateBreak();
            this.shake(0.12, 2);
            this.spawnBurst(c.x + 8, c.y + 8, '#c9884a', 10, 90, 260);
            this.addScore(50, c.x + 8, c.y, '#fee761');
            this.cratesBrokenInRun += 1;
            this.onMilestone?.({ type: 'crate_broken', cratesInRun: this.cratesBrokenInRun });
            this.pickups.push({
              id: this.nextId++,
              kind: c.loot,
              x: c.x + 3,
              y: c.y,
              baseY: c.y,
              bobOffset: 0,
              collected: false,
              vy: -135,
              fromCrate: true,
            });
            hit = true;
            break;
          }
        }

        // Hit secret cracked walls
        if (!hit) {
          for (const w of this.secretWalls) {
            if (w.broken) continue;
            if (this.rectsOverlap(pr.x, pr.y, pr.w, pr.h, w.x, w.y, TILE_SIZE, TILE_SIZE)) {
              this.breakSecretWall(w);
              hit = true;
              break;
            }
          }
        }

        // Hit enemies
        if (!hit) {
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (this.rectsOverlap(pr.x, pr.y, pr.w, pr.h, e.x, e.y, e.w, e.h)) {
              this.hurtEnemy(e, 1, 'fireball');
              hit = true;
              break;
            }
          }
        }
      } else if (this.state === 'PLAYING') {
        // Enemy / Boss projectile vs Player
        if (this.rectsOverlap(p.x, p.y, p.w, p.h, pr.x, pr.y, pr.w, pr.h)) {
          if (p.dashTimer > 0) {
            if (!p.dashEvadeAwardedThisDash) {
              p.dashEvadeAwardedThisDash = true;
              this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#64e3ff', 8, 80, 50);
              this.spawnFloatingText(p.x + p.w / 2, p.y - 6, 'EVADE!', '#64e3ff');
              this.onMilestone?.({ type: 'dash_evaded' });
            }
          } else {
            const knockDir = pr.vx !== 0 ? Math.sign(pr.vx) : p.x < pr.x ? -1 : 1;
            this.damagePlayer(1, knockDir);
            hit = true;
          }
        }
      }

      // Hit solid terrain (groundHugging checks center-side walls only)
      if (!hit) {
        const tx = Math.floor((pr.x + pr.w / 2) / TILE_SIZE);
        const checkY = pr.groundHugging ? pr.y + pr.h * 0.45 : pr.y + pr.h / 2;
        const ty = Math.floor(checkY / TILE_SIZE);
        if (pr.x < 0 || pr.x + pr.w > this.worldWidth || this.isSolid(tx, ty)) {
          hit = true;
        }
      }

      if (hit) {
        this.spawnBurst(pr.x + pr.w / 2, pr.y + pr.h / 2, pr.color ?? '#ff9f40', 8, 70, 90);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private hurtEnemy(e: Enemy, amount: number, source: 'stomp' | 'slash' | 'fireball'): void {
    e.hp -= amount;
    e.hurtTimer = 0.2;

    if (e.kind === 'boss') {
      if (source === 'fireball') {
        this.onMilestone?.({ type: 'boss_damaged_fireball' });
      }
      if (e.hp <= 0) {
        e.alive = false;
        this.enemiesDefeated += 1;
        this.hitstopTimer = 0.14;
        this.shake(0.45, 4);
        sound.playBossSlam();
        sound.playStageClear();
        const variant: BossVariant = e.bossVariant ?? 'citadel';
        const isFinalBoss = variant === 'volcano' || variant === 'citadel';
        this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#ffca3a', 26, 130, 180);
        this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#cfd4e6', 18, 100, 260);
        this.addScore(
          variant === 'volcano' ? 2000 : isFinalBoss ? 1500 : 800,
          e.x + e.w / 2,
          e.y - 6,
          '#fee761',
        );
        this.onMilestone?.({
          type: 'boss_defeated',
          damageTakenDuringBoss: this.bossDamageTaken,
          difficulty: this.difficulty,
          isFinalBoss,
          bossVariant: variant,
        });
      } else {
        this.hitstopTimer = 0.06;
        this.shake(0.18, 3);
        sound.playBossHit();
        this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#ff9f40', 10, 85, 160);
        if (source === 'slash') {
          e.vx = this.player.facing * 50;
        }
      }
      this.emitHud();
      return;
    }

    if (e.hp <= 0) {
      e.alive = false;
      this.enemiesDefeated += 1;
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.comboTimer = 2.6;
      const pts = 100 * this.combo;
      this.hitstopTimer = 0.04;
      this.shake(0.1, 1.5);
      if (source === 'stomp') {
        sound.playStomp(this.combo);
      } else {
        sound.playEnemyDefeat();
      }
      const burstColor =
        e.kind === 'slime' ? '#7ee072' : e.kind === 'bat' ? '#d978c4' : e.kind === 'wisp' ? '#ff9f40' : '#f7a440';
      this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, burstColor, 11, 80, 200);
      const label = this.combo > 1 ? `+${pts} x${this.combo}` : `+${pts}`;
      this.addScore(pts, e.x + e.w / 2, e.y - 2, this.combo > 1 ? '#fee761' : '#ffffff');
      if (this.combo > 1) {
        this.floatingTexts[this.floatingTexts.length - 1].text = label;
      }
      this.onMilestone?.({ type: 'enemy_defeated', combo: this.combo, viaFireball: source === 'fireball' });
    }
  }

  private damagePlayer(amount: number, knockDir: number, fellInPit = false): void {
    const p = this.player;
    if (!fellInPit && p.invulnTimer > 0) return;

    if (!fellInPit && p.hasShield) {
      p.hasShield = false;
      p.invulnTimer = 1.25;
      p.vx = (knockDir || -p.facing) * 105;
      p.vy = -125;
      p.grounded = false;
      sound.playShieldBreak();
      this.shake(0.18, 2.5);
      this.hitstopTimer = 0.05;
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#64e3ff', 14, 105, 190);
      this.spawnFloatingText(p.x + p.w / 2, p.y - 4, 'BLOCKED!', '#64e3ff');
      this.emitHud();
      return;
    }

    p.hp -= amount;
    this.stageDamageTaken += amount;
    const activeBoss = this.enemies.find((e) => e.kind === 'boss' && e.alive);
    if (activeBoss && (this.bossEngaged || Math.abs(p.x - activeBoss.x) < 175)) {
      this.bossEngaged = true;
      this.bossDamageTaken += amount;
    }
    this.combo = 0;
    this.comboTimer = 0;
    sound.playHurt();
    this.shake(0.24, 3);
    this.hitstopTimer = 0.06;
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ff6e4a', 12, 95, 220);

    if (p.hp <= 0) {
      this.triggerGameOver();
      return;
    }

    if (fellInPit) {
      p.x = p.spawnX;
      p.y = p.spawnY;
      p.vx = 0;
      p.vy = 0;
      p.invulnTimer = 1.6;
    } else {
      p.vx = (knockDir || -p.facing) * 115;
      p.vy = -145;
      p.grounded = false;
      p.invulnTimer = 1.35;
    }
    this.emitHud();
  }

  private triggerGameOver(): void {
    this.state = 'GAME_OVER';
    sound.stopMusic();
    sound.playGameOver();
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
    if (this.mode === 'endless') {
      this.onMilestone?.({ type: 'endless_floor_reached', floor: this.endlessFloor, score: this.score });
    }
    this.emitHud();
  }

  private completeStage(): void {
    if (this.mode === 'boss_rush') {
      const par = this.level.parTime;
      const speedBonus = Math.max(0, Math.round((par - this.stageTime) * 20));
      this.score += 500 + speedBonus;
      if (this.score > this.highScore) this.highScore = this.score;

      if (this.bossRushRound + 1 < BOSS_RUSH_LEVELS.length) {
        const carry = {
          hp: Math.min(this.player.maxHp, this.player.hp + 1),
          hasShield: this.player.hasShield,
          fireballCharges: this.player.fireballCharges,
        };
        this.bossRushRound += 1;
        sound.playFloorUp();
        this.loadLevelDefinition(BOSS_RUSH_LEVELS[this.bossRushRound], false, carry);
        sound.setTrack(this.level.theme.musicIndex);
        this.spawnFloatingText(this.player.x + 5, this.player.y - 10, `ROUND ${this.bossRushRound + 1}!`, '#fee761');
        this.emitHud();
        return;
      }

      sound.stopMusic();
      sound.playStageClear();
      this.clearRank = this.totalTime <= 95 ? 'S' : this.totalTime <= 135 ? 'A' : 'B';
      this.onMilestone?.({
        type: 'boss_rush_cleared',
        totalTime: this.totalTime,
        difficulty: this.difficulty,
      });
      this.onMilestone?.({ type: 'score_reached', score: this.score });
      this.state = 'VICTORY';
      this.victoryFireworkTimer = 0.25;
      this.emitHud();
      return;
    }

    if (this.mode === 'endless') {
      const floorClearPts = 250 + this.endlessFloor * 40;
      this.score += floorClearPts;
      if (this.score > this.highScore) this.highScore = this.score;
      this.endlessFloor += 1;
      const carry = {
        hp: this.endlessFloor % 3 === 1 ? Math.min(this.player.maxHp, this.player.hp + 1) : this.player.hp,
        hasShield: this.player.hasShield,
        fireballCharges: this.player.fireballCharges,
      };
      sound.playFloorUp();
      this.loadLevelDefinition(generateEndlessFloor(this.endlessFloor), false, carry);
      sound.setTrack(this.level.theme.musicIndex);
      this.spawnFloatingText(this.player.x + 5, this.player.y - 10, `FLOOR ${this.endlessFloor}`, '#7ee072');
      this.onMilestone?.({
        type: 'endless_floor_reached',
        floor: this.endlessFloor,
        score: this.score,
      });
      this.onMilestone?.({ type: 'score_reached', score: this.score });
      this.emitHud();
      return;
    }

    sound.stopMusic();
    sound.playStageClear();
    const par = this.level.parTime;
    const speedBonus = Math.max(0, Math.round((par - this.stageTime) * 20));
    const coinRatio = this.totalCoinsInStage > 0 ? this.coins / this.totalCoinsInStage : 1;
    const clearBonus =
      300 +
      (coinRatio >= 0.85 ? 250 : 0) +
      (this.difficulty === 'hard' ? 400 : 0) +
      (this.newGamePlus ? 400 : 0);
    this.timeBonus = speedBonus;
    this.stageBonus = clearBonus;
    this.score += speedBonus + clearBonus;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }

    const totalRatio = (coinRatio + Math.min(1, par / Math.max(10, this.stageTime))) / 2;
    this.clearRank = totalRatio >= 0.92 ? 'S' : totalRatio >= 0.72 ? 'A' : totalRatio >= 0.5 ? 'B' : 'C';

    this.spawnBurst(this.goalPos.x + 8, this.goalPos.y + 8, '#fee761', 20, 110, 140);

    this.onMilestone?.({
      type: 'stage_cleared',
      stageIndex: this.stageIndex,
      stageCount: LEVELS.length,
      stageTime: this.stageTime,
      parTime: par,
      damageTaken: this.stageDamageTaken,
      clearRank: this.clearRank,
      difficulty: this.difficulty,
      newGamePlus: this.newGamePlus,
      allCoinsCollected: this.totalCoinsInStage > 0 && this.coins >= this.totalCoinsInStage,
      score: this.score,
      coins: this.coins,
    });
    this.onMilestone?.({ type: 'score_reached', score: this.score });

    if (this.stageIndex + 1 >= LEVELS.length) {
      this.state = 'VICTORY';
      this.victoryFireworkTimer = 0.25;
    } else {
      this.state = 'ROUND_SUMMARY';
    }
    this.emitHud();
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const speedScale = (this.difficulty === 'hard' ? 1.25 : 1) * (this.newGamePlus ? 1.12 : 1);

    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.animTimer += dt * 5;
      if (e.hurtTimer > 0) e.hurtTimer -= dt;

      if (e.kind === 'slime') {
        e.stateTimer -= dt;
        if (e.grounded && e.stateTimer <= 0) {
          e.vy = -125;
          e.vx = e.dir * 32 * speedScale;
          e.grounded = false;
          e.stateTimer = 1.1 + Math.random() * 0.7;
        } else if (e.grounded) {
          e.vx *= 0.82;
        }
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
        const hitWall = this.moveEntityWithCollision(e, dt);
        if (hitWall || this.isEdgeAhead(e)) {
          e.dir *= -1;
          e.vx = e.dir * 30 * speedScale;
        }
      } else if (e.kind === 'beetle') {
        e.vx = e.dir * 34 * speedScale;
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
        const hitWall = this.moveEntityWithCollision(e, dt);
        if (hitWall || this.isEdgeAhead(e)) {
          e.dir *= -1;
        }
      } else if (e.kind === 'bat') {
        e.x += e.dir * 38 * speedScale * dt;
        if (Math.abs(e.x - e.baseX) > 38) {
          e.dir *= -1;
        }
        e.y = e.baseY + Math.sin(this.time * 4.5 + e.id) * 9;
      } else if (e.kind === 'wisp') {
        e.x += e.dir * 26 * speedScale * dt;
        if (Math.abs(e.x - e.baseX) > 28) {
          e.dir *= -1;
        }
        e.y = e.baseY + Math.sin(this.time * 3.8 + e.id) * 6;
      } else if (e.kind === 'boss') {
        this.updateBoss(e, dt, speedScale);
      }

      // Skip damage collisions in title showcase
      if (this.state !== 'PLAYING') continue;

      if (this.rectsOverlap(p.x, p.y, p.w, p.h, e.x, e.y, e.w, e.h)) {
        if (p.dashTimer > 0) {
          if (!p.dashEvadeAwardedThisDash) {
            p.dashEvadeAwardedThisDash = true;
            this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#64e3ff', 8, 80, 50);
            this.spawnFloatingText(p.x + p.w / 2, p.y - 6, 'EVADE!', '#64e3ff');
            this.onMilestone?.({ type: 'dash_evaded' });
          }
          continue;
        }
        const playerBottom = p.y + p.h;
        const stompable = e.kind !== 'wisp';
        const isStomp = stompable && p.vy > 0 && playerBottom - p.vy * dt <= e.y + 8;

        if (isStomp) {
          p.vy = e.kind === 'boss' ? -235 : STOMP_VEL;
          p.grounded = false;
          this.hurtEnemy(e, 1, 'stomp');
        } else {
          const knockDir = p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
          this.damagePlayer(1, knockDir);
        }
      }
    }
  }

  private updateBoss(b: Enemy, dt: number, speedScale: number): void {
    const p = this.player;
    const distX = p.x - b.x;
    const arenaMinX = b.arenaMinX ?? 43 * TILE_SIZE;
    const arenaMaxX = b.arenaMaxX ?? 56 * TILE_SIZE - b.w;
    const variant: BossVariant = b.bossVariant ?? 'citadel';
    const enraged = b.hp <= Math.ceil(b.maxHp / 2);
    const cadence = (enraged ? 0.82 : 1) * (this.newGamePlus ? 0.88 : 1);

    // Wait until player nears boss room
    if (Math.abs(distX) > 155 && b.bossPhase === 'idle' && b.hp === b.maxHp) {
      b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);
      this.moveEntityWithCollision(b, dt);
      return;
    }

    b.stateTimer -= dt;
    b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);

    const telegraphColor =
      variant === 'meadow'
        ? '#a7f070'
        : variant === 'canyon'
          ? '#ff9f40'
          : variant === 'spire'
            ? '#64e3ff'
            : variant === 'volcano'
              ? '#ff5e3a'
              : '#fee761';

    if (b.bossPhase === 'idle' || !b.bossPhase) {
      b.vx *= 0.84;
      b.dir = distX >= 0 ? 1 : -1;
      if (b.stateTimer <= 0) {
        if ((b.bossJumpCount ?? 0) >= 1) {
          b.bossPhase = 'telegraph';
          b.bossAttackNext = 'signature';
          b.stateTimer = (variant === 'citadel' || variant === 'volcano' ? 0.62 : 0.56) * cadence;
          b.bossJumpCount = 0;
          sound.playBossTelegraph(variant);
          this.spawnBurst(b.x + b.w / 2, b.y + 4, telegraphColor, 8, 55, 20);
        } else {
          b.bossPhase = 'jump';
          b.vy = variant === 'spire' ? -195 : -215;
          b.vx = b.dir * (variant === 'canyon' ? 76 : 64) * speedScale;
          b.grounded = false;
          b.stateTimer = 1.15;
          b.bossJumpCount = (b.bossJumpCount ?? 0) + 1;
        }
      }
    } else if (b.bossPhase === 'telegraph') {
      b.vx *= 0.78;
      b.dir = distX >= 0 ? 1 : -1;
      if (Math.random() < 0.45) {
        this.particles.push({
          x: b.x + b.w / 2 + (Math.random() - 0.5) * 14,
          y: b.y + b.h / 2 + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 20,
          vy: -18 - Math.random() * 14,
          life: 0.16,
          maxLife: 0.16,
          color: telegraphColor,
          size: 2,
          gravity: -15,
        });
      }
      if (b.stateTimer <= 0) {
        sound.playBossCast(variant);
        if (variant === 'meadow') {
          // Moss Titan: Spore Mortar Lob + short leap
          for (const speedX of [66, 108]) {
            this.projectiles.push({
              id: this.nextId++,
              x: b.x + b.w / 2 - 3,
              y: b.y + 2,
              vx: b.dir * speedX * speedScale,
              vy: -175,
              w: 6,
              h: 6,
              life: 2.2,
              fromPlayer: false,
              kind: 'spore',
              gravity: 300,
              color: '#a7f070',
            });
          }
          b.bossPhase = 'jump';
          b.vy = -165;
          b.vx = b.dir * 48 * speedScale;
          b.grounded = false;
          b.stateTimer = 1.0;
        } else if (variant === 'canyon') {
          // Canyon Brute: Toss ground boulder + high-speed bull rush
          this.projectiles.push({
            id: this.nextId++,
            x: b.dir > 0 ? b.x + b.w : b.x - 8,
            y: b.y + b.h - 10,
            vx: b.dir * 108 * speedScale,
            vy: -95,
            w: 8,
            h: 8,
            life: 2.0,
            fromPlayer: false,
            kind: 'rock',
            gravity: 280,
            groundHugging: true,
            color: '#f7c56a',
          });
          b.bossPhase = 'charge';
          b.stateTimer = 0.85;
          b.vx = b.dir * 124 * speedScale;
        } else if (variant === 'spire') {
          // Astral Sentinel: 3-way starlight orb volley
          const aimY = p.y - b.y;
          for (const spreadVy of [-34, 0, 34]) {
            this.projectiles.push({
              id: this.nextId++,
              x: b.dir > 0 ? b.x + b.w : b.x - 6,
              y: b.y + 6,
              vx: b.dir * 116 * speedScale,
              vy: spreadVy + Math.max(-24, Math.min(24, aimY * 0.35)),
              w: 6,
              h: 6,
              life: 2.1,
              fromPlayer: false,
              kind: 'orb',
              gravity: 0,
              color: '#64e3ff',
            });
          }
          b.vy = -55;
          b.bossPhase = 'idle';
          b.stateTimer = 0.78 * cadence;
        } else if (variant === 'volcano') {
          // Ember Wyrm: Aerial leap + 3 arcing magma meteors + flame slam
          for (const speedX of [48, 86, 124]) {
            this.projectiles.push({
              id: this.nextId++,
              x: b.x + b.w / 2 - 4,
              y: b.y + 2,
              vx: b.dir * speedX * speedScale,
              vy: -195,
              w: 7,
              h: 7,
              life: 2.2,
              fromPlayer: false,
              kind: 'meteor',
              gravity: 280,
              color: '#ff5e3a',
            });
          }
          b.bossPhase = 'slam';
          b.vy = -235;
          b.vx = b.dir * 66 * speedScale;
          b.grounded = false;
          b.stateTimer = 1.1;
        } else {
          // Crown Golem: High leap into Crown Slam Shockwaves
          b.bossPhase = 'slam';
          b.vy = -255;
          b.vx = b.dir * 72 * speedScale;
          b.grounded = false;
          b.stateTimer = 1.1;
        }
      }
    } else if (b.bossPhase === 'charge') {
      b.vx = b.dir * (variant === 'canyon' ? 124 : 96) * speedScale;
      if (Math.random() < 0.6) {
        this.spawnDust(b.x + b.w / 2, b.y + b.h, 1);
      }
      if (b.stateTimer <= 0 || b.x <= arenaMinX + 4 || b.x >= arenaMaxX - 4) {
        b.bossPhase = 'idle';
        b.stateTimer = 0.78 * cadence;
        b.vx = 0;
        this.shake(0.16, 2);
      }
    } else if (b.bossPhase === 'slam') {
      if (b.grounded && b.vy >= 0 && b.stateTimer < 0.95) {
        sound.playBossSlam();
        this.shake(0.32, 3.5);
        this.spawnDust(b.x + b.w / 2, b.y + b.h, 12);
        // Spawn twin ground-hugging shockwaves left and right
        for (const dir of [-1, 1]) {
          this.projectiles.push({
            id: this.nextId++,
            x: b.x + b.w / 2 - 4,
            y: b.y + b.h - 9,
            vx: dir * (enraged ? 142 : 122),
            vy: 0,
            w: 8,
            h: 9,
            life: 1.6,
            fromPlayer: false,
            kind: 'shockwave',
            gravity: 0,
            groundHugging: true,
            color: '#fee761',
          });
        }
        b.bossPhase = 'idle';
        b.stateTimer = 0.76 * cadence;
        b.vx = 0;
      }
    } else if (b.bossPhase === 'jump') {
      if (b.grounded && b.vy >= 0 && b.stateTimer < 0.98) {
        sound.playBossSlam();
        this.shake(0.2, 2.5);
        this.spawnDust(b.x + b.w / 2, b.y + b.h, 8);
        b.bossPhase = 'idle';
        b.stateTimer = 0.68 * cadence;
        b.vx = 0;
      }
    }

    this.moveEntityWithCollision(b, dt);
    if (b.x < arenaMinX) {
      b.x = arenaMinX;
      b.dir = 1;
    } else if (b.x > arenaMaxX) {
      b.x = arenaMaxX;
      b.dir = -1;
    }
  }

  private isEdgeAhead(e: Enemy): boolean {
    if (!e.grounded) return false;
    const probeX = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
    const probeTx = Math.floor(probeX / TILE_SIZE);
    const belowTy = Math.floor((e.y + e.h + 2) / TILE_SIZE);
    return !this.isSolid(probeTx, belowTy) && !this.isOneWay(probeTx, belowTy);
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (const item of this.pickups) {
      if (item.collected) continue;
      if (item.fromCrate && item.vy !== undefined) {
        item.vy += GRAVITY * 0.8 * dt;
        item.y += item.vy * dt;
        if (item.y >= item.baseY - 4) {
          item.y = item.baseY - 4;
          item.baseY = item.y;
          item.vy = undefined;
          item.fromCrate = false;
        }
      } else {
        item.y = item.baseY + Math.sin(this.time * 4 + item.bobOffset) * 2.5;
      }

      if (this.state !== 'PLAYING') continue;

      if (this.rectsOverlap(p.x, p.y, p.w, p.h, item.x - 1, item.y - 1, 10, 10)) {
        item.collected = true;
        if (item.kind === 'coin') {
          this.coins += 1;
          sound.playCoin();
          this.spawnBurst(item.x + 4, item.y + 4, '#fee761', 6, 55, 110);
          this.addScore(100, item.x + 4, item.y - 2, '#fee761');
          if (!this.allCoinsEmittedForStage && this.totalCoinsInStage > 0 && this.coins >= this.totalCoinsInStage) {
            this.allCoinsEmittedForStage = true;
            this.onMilestone?.({ type: 'all_coins_in_stage', stageIndex: this.stageIndex });
          }
        } else if (item.kind === 'gem') {
          sound.playGem();
          this.spawnBurst(item.x + 5, item.y + 5, '#3acbe8', 10, 75, 120);
          this.addScore(250, item.x + 5, item.y - 2, '#7ce8ff');
        } else if (item.kind === 'heart') {
          sound.playHeart();
          if (p.hp < p.maxHp) {
            p.hp += 1;
            this.spawnFloatingText(item.x + 5, item.y - 2, '+1 HP', '#ff99a1');
          } else {
            this.addScore(300, item.x + 5, item.y - 2, '#ff99a1');
          }
          this.spawnBurst(item.x + 5, item.y + 5, '#ff99a1', 9, 65, 100);
        } else if (item.kind === 'shield') {
          p.hasShield = true;
          sound.playPowerup();
          this.spawnBurst(item.x + 6, item.y + 6, '#64e3ff', 12, 85, 110);
          this.spawnFloatingText(item.x + 6, item.y - 3, '+SHIELD', '#64e3ff');
        } else if (item.kind === 'fireball') {
          p.fireballCharges += 8;
          sound.playPowerup();
          this.spawnBurst(item.x + 6, item.y + 6, '#ff9f40', 12, 85, 100);
          this.spawnFloatingText(item.x + 6, item.y - 3, '+8 FIRE', '#fee761');
        } else if (item.kind === 'relic') {
          this.relicFoundInStage = true;
          sound.playSecret();
          this.spawnBurst(item.x + 6, item.y + 6, '#fee761', 16, 95, 90);
          this.addScore(500, item.x + 6, item.y - 3, '#fee761');
          this.floatingTexts[this.floatingTexts.length - 1].text = 'RELIC!';
          this.onMilestone?.({ type: 'relic_found', stageIndex: this.stageIndex });
        }
        this.emitHud();
      }
    }
  }

  private updateSpringsAndCheckpoints(dt: number): void {
    const p = this.player;
    for (const s of this.springs) {
      if (s.bounceTimer > 0) s.bounceTimer -= dt;
      if (this.state !== 'PLAYING') continue;
      if (
        p.vy >= 0 &&
        this.rectsOverlap(p.x, p.y + p.h - 4, p.w, 6, s.x + 1, s.y, 14, 10)
      ) {
        p.vy = SPRING_VEL;
        p.grounded = false;
        p.y = s.y - p.h;
        s.bounceTimer = 0.28;
        sound.playSpring();
        this.spawnBurst(s.x + 8, s.y + 2, '#f4f0e8', 6, 65, 100);
      }
    }

    for (const cp of this.checkpoints) {
      if (cp.activated) {
        cp.waveTimer += dt * 7;
        continue;
      }
      if (this.state !== 'PLAYING') continue;
      if (Math.abs(p.x + p.w / 2 - (cp.x + 8)) < 14 && Math.abs(p.y + p.h - (cp.y + 24)) < 26) {
        cp.activated = true;
        this.checkpointReached = true;
        p.spawnX = cp.x + 3;
        p.spawnY = cp.y + 8;
        sound.playCheckpoint();
        this.spawnBurst(cp.x + 8, cp.y + 6, '#fee761', 12, 70, 120);
        this.spawnFloatingText(cp.x + 8, cp.y - 2, 'SAVED!', '#fee761');
        this.emitHud();
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 24 * dt;
    }
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    const lookAhead = this.state === 'TITLE_MENU' ? 30 : p.facing * 24;
    const targetX = p.x + p.w / 2 - VIEW_WIDTH / 2 + lookAhead;
    const maxCamX = Math.max(0, this.worldWidth - VIEW_WIDTH);
    const clampedX = Math.max(0, Math.min(maxCamX, targetX));
    this.camX += (clampedX - this.camX) * Math.min(1, dt * 6.5);
    this.camY = Math.max(0, this.worldHeight - VIEW_HEIGHT);
  }

  private addScore(points: number, x: number, y: number, color: string): void {
    const mult = (this.difficulty === 'hard' ? 2 : 1) * (this.newGamePlus ? 2 : 1);
    const total = points * mult;
    this.score += total;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
    this.onMilestone?.({ type: 'score_reached', score: this.score });
    this.spawnFloatingText(x, y, `+${total}`, color);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({ x, y, text, color, life: 0.72, maxLife: 0.72 });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number, gravity: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const mag = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 25,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
        color,
        size: Math.random() > 0.4 ? 2 : 1,
        gravity,
      });
    }
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y - 1,
        vx: (Math.random() - 0.5) * 32,
        vy: -12 - Math.random() * 20,
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.36,
        color: '#f4f0e8',
        size: 2,
        gravity: 30,
      });
    }
  }

  private shake(duration: number, magnitude: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  private rectsOverlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.kind === 'boss');
    const bossActive = Boolean(
      boss && boss.alive && this.state === 'PLAYING' && Math.abs(this.player.x - boss.x) < 175,
    );
    if (bossActive && !this.bossEngaged) {
      this.bossEngaged = true;
    }
    const dashCd = this.player?.dashCooldown ?? 0;
    this.onHudUpdate({
      state: this.state,
      mode: this.mode,
      score: this.score,
      highScore: this.highScore,
      coins: this.coins,
      totalCoinsInStage: this.totalCoinsInStage,
      hp: this.player?.hp ?? 3,
      maxHp: this.player?.maxHp ?? 3,
      stageIndex: this.stageIndex,
      stageCount: LEVELS.length,
      stageName: this.level.name,
      stageTime: this.stageTime,
      totalTime: this.totalTime,
      combo: this.combo,
      bestCombo: this.bestCombo,
      difficulty: this.difficulty,
      newGamePlus: this.newGamePlus,
      bossHp: boss?.hp ?? 0,
      bossMaxHp: boss?.maxHp ?? 0,
      bossActive,
      bossName: boss?.bossName ?? 'Crown Golem',
      checkpointReached: this.checkpointReached,
      enemiesDefeated: this.enemiesDefeated,
      totalEnemiesInStage: this.totalEnemiesInStage,
      stageBonus: this.stageBonus,
      timeBonus: this.timeBonus,
      clearRank: this.clearRank,
      stageDamageTaken: this.stageDamageTaken,
      hasShield: this.player?.hasShield ?? false,
      fireballCharges: this.player?.fireballCharges ?? 0,
      relicFoundInStage: this.relicFoundInStage,
      isDashing: (this.player?.dashTimer ?? 0) > 0,
      dashCooldownPct: Math.max(0, Math.min(1, 1 - dashCd / DASH_COOLDOWN)),
      endlessFloor: this.endlessFloor,
      bossRushRound: this.bossRushRound + 1,
      bossRushTotal: BOSS_RUSH_LEVELS.length,
    });
  }

  // ==================== PIXEL RENDERER ====================
  private render(): void {
    const ctx = this.ctx;
    const theme = this.level.theme;

    const shakeX = this.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude) : 0;
    const shakeY = this.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude) : 0;
    const cx = Math.round(this.camX) - shakeX;
    const cy = Math.round(this.camY) - shakeY;

    // 1. Banded retro sky gradient
    ctx.fillStyle = theme.skyTop;
    ctx.fillRect(0, 0, VIEW_WIDTH, 54);
    ctx.fillStyle = theme.skyMid;
    ctx.fillRect(0, 54, VIEW_WIDTH, 58);
    ctx.fillStyle = theme.skyBottom;
    ctx.fillRect(0, 112, VIEW_WIDTH, VIEW_HEIGHT - 112);

    // Dithered pixel seam lines between sky bands
    ctx.fillStyle = theme.skyMid;
    for (let x = 0; x < VIEW_WIDTH; x += 4) {
      ctx.fillRect(x, 52, 2, 2);
      ctx.fillRect(x + 2, 50, 2, 2);
    }
    ctx.fillStyle = theme.skyBottom;
    for (let x = 0; x < VIEW_WIDTH; x += 4) {
      ctx.fillRect(x, 110, 2, 2);
      ctx.fillRect(x + 2, 108, 2, 2);
    }

    // 2. Twinkling stars for night worlds
    if (theme.hasStars) {
      ctx.fillStyle = theme.starColor;
      for (const s of this.stars) {
        const twinkle = Math.sin(this.time * 3 + s.phase);
        if (twinkle > -0.3) {
          ctx.fillRect(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1);
        }
      }
    }

    // 3. Sun or Moon
    const sunX = 248 - Math.round(this.camX * 0.04);
    const sunY = theme.hasStars ? 32 : 34;
    ctx.fillStyle = theme.sunGlow;
    ctx.fillRect(sunX - 15, sunY - 11, 30, 22);
    ctx.fillRect(sunX - 11, sunY - 15, 22, 30);
    ctx.fillStyle = theme.sunColor;
    ctx.fillRect(sunX - 11, sunY - 11, 22, 22);
    if (theme.hasStars) {
      // Crescent shading for moon
      ctx.fillStyle = theme.skyTop;
      ctx.fillRect(sunX + 3, sunY - 12, 12, 24);
      ctx.fillRect(sunX + 1, sunY - 11, 4, 18);
    }

    // 4. Drifting pixel clouds
    for (const c of this.clouds) {
      const rx = Math.round(c.x - this.camX * (c.layer === 0 ? 0.08 : 0.14));
      const drawX = ((rx + 60) % (VIEW_WIDTH + 120)) - 60;
      ctx.fillStyle = theme.cloudShadow;
      ctx.fillRect(drawX, Math.round(c.y) + 4, c.w, 5);
      ctx.fillStyle = theme.cloudColor;
      ctx.fillRect(drawX + 2, Math.round(c.y), c.w - 4, 6);
      ctx.fillRect(drawX + 5, Math.round(c.y) - 3, Math.max(8, c.w - 14), 4);
    }

    // 5. Distant parallax mountains
    this.drawMountainLayer(ctx, this.camX * 0.15, 118, 34, theme.mountainFar, 64);
    this.drawMountainLayer(ctx, this.camX * 0.3, 134, 24, theme.mountainNear, 46);

    ctx.save();
    ctx.translate(-cx, -cy);

    // 6. Torches & lanterns (background props)
    for (const t of this.torches) {
      ctx.fillStyle = '#3e2d34';
      ctx.fillRect(t.x - 1, t.y, 2, 10);
      ctx.fillStyle = '#784421';
      ctx.fillRect(t.x - 2, t.y - 1, 4, 3);
      const flick = Math.sin(this.time * 14 + t.phase) > 0;
      ctx.fillStyle = '#ff9f40';
      ctx.fillRect(t.x - 2, t.y - (flick ? 5 : 4), 4, flick ? 4 : 3);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(t.x - 1, t.y - 4, 2, 2);
      // Warm pixel aura
      ctx.fillStyle = 'rgba(255, 200, 90, 0.18)';
      ctx.fillRect(t.x - 7, t.y - 9, 14, 14);
    }

    // 7. Tilemap
    const startCol = Math.max(0, Math.floor(cx / TILE_SIZE) - 1);
    const endCol = Math.min(this.levelCols - 1, Math.ceil((cx + VIEW_WIDTH) / TILE_SIZE) + 1);
    for (let ty = 0; ty < this.levelRows; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const ch = this.grid[ty][tx];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        if (ch === '#') {
          this.drawTopTile(ctx, px, py, tx, ty);
        } else if (ch === '=') {
          this.drawFillTile(ctx, px, py, tx, ty);
        } else if (ch === 'B') {
          this.drawBridgeTile(ctx, px, py);
        } else if (ch === '^') {
          this.drawSpikeTile(ctx, px, py);
        }
      }
    }

    // 7b. Crumbling bridges
    for (const cb of this.crumblingBridges) {
      if (cb.state === 'broken') {
        ctx.fillStyle = 'rgba(244, 240, 232, 0.25)';
        ctx.fillRect(cb.x + 2, cb.y + 2, 3, 2);
        ctx.fillRect(cb.x + 11, cb.y + 2, 3, 2);
        continue;
      }
      const jitter = cb.state === 'shaking' && Math.floor(this.time * 40) % 2 === 0 ? 1 : -1;
      const drawX = cb.state === 'shaking' ? cb.x + jitter : cb.x;
      ctx.fillStyle = '#181425';
      ctx.fillRect(drawX, cb.y, TILE_SIZE, 6);
      ctx.fillStyle = cb.state === 'shaking' ? '#ff9f40' : theme.bridgeMain;
      ctx.fillRect(drawX + 1, cb.y + 1, TILE_SIZE - 2, 3);
      ctx.fillStyle = theme.bridgeDark;
      ctx.fillRect(drawX + 1, cb.y + 4, TILE_SIZE - 2, 2);
      ctx.fillStyle = '#181425';
      ctx.fillRect(drawX + 7, cb.y + 1, 2, 4);
    }

    // 7c. Flame Turrets
    for (const ft of this.flameTurrets) {
      const charging = ft.telegraphTimer > 0;
      ctx.fillStyle = '#181425';
      ctx.fillRect(ft.x, ft.y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = theme.fillDark;
      ctx.fillRect(ft.x + 1, ft.y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = theme.fillAlt;
      ctx.fillRect(ft.x + 2, ft.y + 2, TILE_SIZE - 4, 3);
      // Barrel nozzle facing player
      const nozzleX = ft.dir > 0 ? ft.x + 11 : ft.x + 1;
      ctx.fillStyle = '#181425';
      ctx.fillRect(nozzleX, ft.y + 5, 4, 5);
      ctx.fillStyle = charging
        ? Math.floor(this.time * 24) % 2 === 0
          ? '#fee761'
          : '#ff5e3a'
        : '#ff6e4a';
      ctx.fillRect(ft.x + 6, ft.y + 6, 4, 4);
      if (charging) {
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(ft.dir > 0 ? ft.x + 13 : ft.x + 1, ft.y + 6, 2, 3);
      }
    }

    // 8. Moving platforms
    for (const mp of this.movingPlatforms) {
      const mx = Math.round(mp.x);
      const my = Math.round(mp.y);
      ctx.fillStyle = '#181425';
      ctx.fillRect(mx, my, mp.w, mp.h);
      ctx.fillStyle = theme.bridgeMain;
      ctx.fillRect(mx + 1, my + 1, mp.w - 2, mp.h - 2);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(mx + 2, my + 1, mp.w - 4, 1);
      ctx.fillStyle = theme.bridgeDark;
      ctx.fillRect(mx + 3, my + 3, 2, 1);
      ctx.fillRect(mx + mp.w - 5, my + 3, 2, 1);
    }

    // 9. Breakable crates
    for (const c of this.crates) {
      if (c.broken) continue;
      drawSprite(ctx, 'crate', c.x, c.y);
    }

    // 9b. Secret cracked walls
    const crackGlow = Math.sin(this.time * 4.5) * 0.5 + 0.5;
    for (const w of this.secretWalls) {
      if (w.broken) continue;
      this.drawFillTile(ctx, w.x, w.y, w.tx, w.ty);
      ctx.fillStyle = '#181425';
      ctx.fillRect(w.x + 5, w.y + 2, 2, 3);
      ctx.fillRect(w.x + 7, w.y + 5, 2, 4);
      ctx.fillRect(w.x + 5, w.y + 9, 3, 2);
      ctx.fillRect(w.x + 9, w.y + 10, 2, 4);
      ctx.fillRect(w.x + 2, w.y + 6, 3, 2);
      if (crackGlow > 0.35) {
        ctx.fillStyle = '#fee761';
        ctx.globalAlpha = crackGlow * 0.75;
        ctx.fillRect(w.x + 6, w.y + 5, 1, 2);
        ctx.fillRect(w.x + 8, w.y + 8, 1, 2);
        ctx.globalAlpha = 1;
      }
    }

    // 10. Springs
    for (const s of this.springs) {
      drawSprite(ctx, s.bounceTimer > 0 ? 'spring_up' : 'spring_idle', s.x, s.y);
    }

    // 11. Checkpoints
    for (const cp of this.checkpoints) {
      const bx = Math.round(cp.x);
      const by = Math.round(cp.y);
      ctx.fillStyle = '#181425';
      ctx.fillRect(bx + 6, by + 2, 3, 22);
      ctx.fillStyle = '#cfd4e6';
      ctx.fillRect(bx + 7, by + 3, 1, 20);
      const wave = cp.activated && Math.sin(cp.waveTimer) > 0 ? 1 : 0;
      ctx.fillStyle = cp.activated ? '#38b764' : '#7d8ab5';
      ctx.fillRect(bx + 9, by + 4 + wave, 8, 6);
      ctx.fillStyle = cp.activated ? '#a7f070' : '#b8c0d8';
      ctx.fillRect(bx + 9, by + 4 + wave, 6, 2);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(bx + 6, by + 1, 3, 2);
    }

    // 12. Goal Banner
    this.drawGoalBanner(ctx);

    // 13. Pickups
    const coinFrame = Math.floor(this.time * 8) % 4;
    const coinSprite = coinFrame === 3 ? 'coin_1' : `coin_${coinFrame}`;
    for (const item of this.pickups) {
      if (item.collected) continue;
      if (item.kind === 'coin') {
        drawSprite(ctx, coinSprite, item.x, item.y);
      } else if (item.kind === 'gem') {
        drawSprite(ctx, 'gem', item.x, item.y);
      } else if (item.kind === 'heart') {
        drawSprite(ctx, 'heart', item.x, item.y);
      } else if (item.kind === 'shield') {
        drawSprite(ctx, 'shield_pickup', item.x, item.y);
      } else if (item.kind === 'fireball') {
        drawSprite(ctx, 'fireball_pickup', item.x, item.y);
      } else if (item.kind === 'relic') {
        ctx.fillStyle = 'rgba(254, 231, 97, 0.24)';
        ctx.fillRect(Math.round(item.x - 2), Math.round(item.y - 2), 16, 16);
        drawSprite(ctx, 'relic', item.x, item.y);
      }
    }

    // 13b. Player & Boss Projectiles
    const fbFrame = Math.floor(this.time * 16) % 2;
    for (const pr of this.projectiles) {
      if (pr.fromPlayer) {
        drawSprite(ctx, `fireball_${fbFrame}`, pr.x, pr.y, pr.vx < 0);
      } else {
        const px = Math.round(pr.x);
        const py = Math.round(pr.y);
        if (pr.kind === 'shockwave') {
          ctx.fillStyle = '#181425';
          ctx.fillRect(px, py + 1, pr.w, pr.h - 1);
          ctx.fillStyle = '#ff9f40';
          ctx.fillRect(px + 1, py + 2, pr.w - 2, pr.h - 2);
          ctx.fillStyle = '#fee761';
          ctx.fillRect(px + 2, py + 1, pr.w - 4, 4);
        } else if (pr.kind === 'orb') {
          ctx.fillStyle = '#181425';
          ctx.fillRect(px, py + 1, 6, 4);
          ctx.fillRect(px + 1, py, 4, 6);
          ctx.fillStyle = '#64e3ff';
          ctx.fillRect(px + 1, py + 1, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px + 2, py + 2, 2, 2);
        } else if (pr.kind === 'spore') {
          ctx.fillStyle = '#181425';
          ctx.fillRect(px, py + 1, 6, 4);
          ctx.fillRect(px + 1, py, 4, 6);
          ctx.fillStyle = '#3ca35a';
          ctx.fillRect(px + 1, py + 1, 4, 4);
          ctx.fillStyle = '#a7f070';
          ctx.fillRect(px + 2, py + 1, 2, 2);
        } else if (pr.kind === 'turret_bolt' || pr.kind === 'meteor') {
          ctx.fillStyle = '#181425';
          ctx.fillRect(px, py, pr.w, pr.h);
          ctx.fillStyle = '#ff5e3a';
          ctx.fillRect(px + 1, py + 1, pr.w - 2, pr.h - 2);
          ctx.fillStyle = '#fee761';
          ctx.fillRect(px + 2, py + 1, Math.max(2, pr.w - 4), Math.max(2, pr.h - 3));
        } else {
          ctx.fillStyle = '#181425';
          ctx.fillRect(px, py + 1, 8, 6);
          ctx.fillRect(px + 1, py, 6, 8);
          ctx.fillStyle = '#c46c50';
          ctx.fillRect(px + 1, py + 1, 6, 6);
          ctx.fillStyle = '#f7c56a';
          ctx.fillRect(px + 2, py + 2, 3, 2);
        }
      }
    }

    // 14. Enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const flash = e.hurtTimer > 0 && Math.floor(this.time * 30) % 2 === 0;
      if (flash) continue;
      const frame = Math.floor(e.animTimer) % 2;
      if (e.kind === 'slime') {
        drawSprite(ctx, `slime_${frame}`, e.x - 1, e.y - 2, e.dir < 0);
      } else if (e.kind === 'bat') {
        drawSprite(ctx, `bat_${frame}`, e.x - 1, e.y - 1, e.dir > 0);
      } else if (e.kind === 'beetle') {
        drawSprite(ctx, `beetle_${frame}`, e.x - 1, e.y - 2, e.dir < 0);
      } else if (e.kind === 'wisp') {
        drawSprite(ctx, `wisp_${frame}`, e.x - 1, e.y - 1);
      } else if (e.kind === 'boss') {
        if (e.bossPhase === 'telegraph') {
          const warnX = Math.round(e.x + e.w / 2);
          const warnY = Math.round(e.y - 11);
          const pulseColor =
            e.bossVariant === 'meadow'
              ? '#a7f070'
              : e.bossVariant === 'canyon'
                ? '#ff9f40'
                : e.bossVariant === 'spire'
                  ? '#64e3ff'
                  : e.bossVariant === 'volcano'
                    ? '#ff5e3a'
                    : '#fee761';
          ctx.fillStyle = '#181425';
          ctx.fillRect(warnX - 2, warnY - 1, 5, 9);
          ctx.fillStyle = Math.floor(this.time * 18) % 2 === 0 ? pulseColor : '#ffffff';
          ctx.fillRect(warnX - 1, warnY, 3, 5);
          ctx.fillRect(warnX - 1, warnY + 6, 3, 2);
        }
        drawBossSprite(ctx, e.bossVariant ?? 'citadel', frame, e.x - 2, e.y - 2, e.dir > 0);
      }
    }

    // 15. Player
    this.drawPlayer(ctx);

    // 16. Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 17. Floating pixel score popups
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      const fx = Math.round(ft.x);
      const fy = Math.round(ft.y);
      ctx.fillStyle = '#181425';
      ctx.fillText(ft.text, fx + 1, fy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, fx, fy);
    }

    ctx.restore();
  }

  private drawMountainLayer(
    ctx: CanvasRenderingContext2D,
    scrollX: number,
    baseY: number,
    height: number,
    color: string,
    peakWidth: number,
  ): void {
    ctx.fillStyle = color;
    const offset = Math.floor(scrollX) % peakWidth;
    for (let x = -peakWidth; x < VIEW_WIDTH + peakWidth; x += peakWidth) {
      const px = x - offset;
      const mid = px + peakWidth / 2;
      // Stepped pixel mountain silhouette
      for (let step = 0; step < 6; step++) {
        const w = peakWidth - step * (peakWidth / 6.5);
        const y = baseY - step * (height / 5.5);
        ctx.fillRect(Math.round(mid - w / 2), Math.round(y), Math.round(w), VIEW_HEIGHT - Math.round(y));
      }
    }
  }

  private drawTopTile(ctx: CanvasRenderingContext2D, px: number, py: number, tx: number, ty: number): void {
    const t = this.level.theme;
    // Base soil/stone
    ctx.fillStyle = t.fillMain;
    ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 4);
    ctx.fillStyle = t.fillAlt;
    ctx.fillRect(px + ((tx * 5) % 9), py + 8, 5, 4);
    ctx.fillRect(px + ((tx * 7 + ty * 3) % 10), py + 12, 4, 3);

    // Lush / themed cap
    ctx.fillStyle = t.topTileDark;
    ctx.fillRect(px, py, TILE_SIZE, 6);
    ctx.fillStyle = t.topTileMain;
    ctx.fillRect(px, py + 1, TILE_SIZE, 4);
    ctx.fillStyle = t.topTileHi;
    ctx.fillRect(px, py, TILE_SIZE, 2);

    // Overhang teeth
    const toothOffset = (tx * 3) % 4;
    ctx.fillStyle = t.topTileMain;
    ctx.fillRect(px + 2 + toothOffset, py + 5, 3, 2);
    ctx.fillRect(px + 9, py + 5, 4, 2);
    ctx.fillStyle = t.topTileDark;
    ctx.fillRect(px + 2 + toothOffset, py + 7, 3, 1);
    ctx.fillRect(px + 9, py + 7, 4, 1);

    // Left / right pixel outline if exposed
    if (!this.isSolid(tx - 1, ty)) {
      ctx.fillStyle = t.fillDark;
      ctx.fillRect(px, py, 1, TILE_SIZE);
    }
    if (!this.isSolid(tx + 1, ty)) {
      ctx.fillStyle = t.fillDark;
      ctx.fillRect(px + TILE_SIZE - 1, py, 1, TILE_SIZE);
    }
  }

  private drawFillTile(ctx: CanvasRenderingContext2D, px: number, py: number, tx: number, ty: number): void {
    const t = this.level.theme;
    ctx.fillStyle = t.fillMain;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = t.fillDark;
    ctx.fillRect(px, py + 7, TILE_SIZE, 1);
    ctx.fillRect(px, py + 15, TILE_SIZE, 1);
    const brickShift = (ty % 2) * 8;
    ctx.fillRect(px + ((brickShift + 7) % 16), py, 1, 8);
    ctx.fillRect(px + ((brickShift + 15) % 16), py + 8, 1, 8);

    ctx.fillStyle = t.fillAlt;
    if ((tx + ty) % 2 === 0) {
      ctx.fillRect(px + 2, py + 2, 4, 3);
      ctx.fillRect(px + 9, py + 10, 5, 3);
    } else {
      ctx.fillRect(px + 10, py + 2, 4, 3);
      ctx.fillRect(px + 2, py + 10, 4, 3);
    }
  }

  private drawBridgeTile(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    const t = this.level.theme;
    ctx.fillStyle = '#181425';
    ctx.fillRect(px, py, TILE_SIZE, 6);
    ctx.fillStyle = t.bridgeMain;
    ctx.fillRect(px, py + 1, TILE_SIZE, 3);
    ctx.fillStyle = t.bridgeDark;
    ctx.fillRect(px, py + 4, TILE_SIZE, 2);
    ctx.fillRect(px + 4, py + 1, 1, 4);
    ctx.fillRect(px + 11, py + 1, 1, 4);
  }

  private drawSpikeTile(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    // Two crisp metallic triangular spikes per 16px tile
    for (const offset of [0, 8]) {
      ctx.fillStyle = '#181425';
      ctx.fillRect(px + offset + 3, py + 6, 2, 2);
      ctx.fillRect(px + offset + 2, py + 8, 4, 2);
      ctx.fillRect(px + offset + 1, py + 10, 6, 6);
      ctx.fillStyle = '#b8c0d8';
      ctx.fillRect(px + offset + 3, py + 8, 2, 8);
      ctx.fillRect(px + offset + 2, py + 10, 4, 6);
      ctx.fillStyle = '#f4f0e8';
      ctx.fillRect(px + offset + 3, py + 8, 1, 5);
    }
  }

  private drawGoalBanner(ctx: CanvasRenderingContext2D): void {
    const gx = Math.round(this.goalPos.x);
    const gy = Math.round(this.goalPos.y);
    const bossAlive = this.enemies.some((e) => e.kind === 'boss' && e.alive);

    // Tall checkered portal arch
    ctx.fillStyle = '#181425';
    ctx.fillRect(gx + 1, gy + 2, 14, 30);
    ctx.fillStyle = bossAlive ? '#592338' : '#3a4466';
    ctx.fillRect(gx + 2, gy + 3, 12, 29);

    // Glowing inner doorway
    const pulse = Math.sin(this.time * 6) * 0.5 + 0.5;
    if (bossAlive) {
      ctx.fillStyle = '#9e2835';
      ctx.fillRect(gx + 4, gy + 8, 8, 24);
      ctx.fillStyle = '#ff5e3a';
      ctx.fillRect(gx + 4, gy + 15, 8, 2);
      ctx.fillRect(gx + 7, gy + 12, 2, 8);
    } else {
      ctx.fillStyle = pulse > 0.5 ? '#fee761' : '#f79617';
      ctx.fillRect(gx + 4, gy + 8, 8, 24);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(gx + 6, gy + 10, 4, 20);
    }

    // Crown crest above arch
    ctx.fillStyle = '#ffca3a';
    ctx.fillRect(gx + 3, gy, 10, 3);
    ctx.fillRect(gx + 3, gy - 2, 2, 2);
    ctx.fillRect(gx + 7, gy - 3, 2, 3);
    ctx.fillRect(gx + 11, gy - 2, 2, 2);
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const blink = p.dashTimer <= 0 && p.invulnTimer > 0 && Math.floor(this.time * 22) % 2 === 0;
    if (blink) return;

    if (p.dashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      drawSprite(ctx, 'hero_jump', p.x - 2 - p.facing * 6, p.y - 2, p.facing < 0, 0.5, this.armorId);
      ctx.fillStyle = '#64e3ff';
      ctx.fillRect(Math.round(p.x - p.facing * 8), Math.round(p.y + 3), 8, 2);
      ctx.fillRect(Math.round(p.x - p.facing * 10), Math.round(p.y + 8), 10, 2);
      ctx.restore();
    }

    let sprite = 'hero_idle_0';
    if (p.attackTimer > 0) {
      sprite = 'hero_attack';
    } else if (p.dashTimer > 0) {
      sprite = 'hero_jump';
    } else if (!p.grounded) {
      sprite = p.vy < 0 ? 'hero_jump' : 'hero_fall';
    } else if (Math.abs(p.vx) > 8) {
      const f = Math.floor(p.animTimer) % 3;
      sprite = `hero_run_${f}`;
    } else {
      sprite = Math.floor(this.time * 2.5) % 2 === 0 ? 'hero_idle_0' : 'hero_idle_1';
    }

    drawSprite(ctx, sprite, p.x - 2, p.y - 2, p.facing < 0, 1, this.armorId);

    // Subtle orbiting cyan pixel outline when Aegis Shield is active
    if (p.hasShield) {
      const shimmer = 0.55 + Math.sin(this.time * 8) * 0.25;
      ctx.save();
      ctx.globalAlpha = shimmer;
      ctx.fillStyle = '#64e3ff';
      const sx = Math.round(p.x - 2);
      const sy = Math.round(p.y - 2);
      ctx.fillRect(sx, sy - 1, 14, 1);
      ctx.fillRect(sx, sy + 16, 14, 1);
      ctx.fillRect(sx - 1, sy, 1, 16);
      ctx.fillRect(sx + 14, sy, 1, 16);
      const orbitA = this.time * 5;
      const ox = Math.round(p.x + p.w / 2 + Math.cos(orbitA) * 9);
      const oy = Math.round(p.y + p.h / 2 + Math.sin(orbitA) * 7);
      ctx.fillStyle = '#d6faff';
      ctx.fillRect(ox - 1, oy - 1, 2, 2);
      ctx.restore();
    }

    // Bright pixel slash crescent (standard, down-slash pogo, or dash-strike lance)
    if (p.attackTimer > 0) {
      const s = this.getSlashRect();
      if (p.downSlashTimer > 0) {
        const progress = 1 - p.downSlashTimer / 0.17;
        ctx.fillStyle = progress < 0.5 ? '#fff9d6' : '#fee761';
        ctx.fillRect(Math.round(s.x + 2), Math.round(s.y + 4), s.w - 4, 3);
        ctx.fillRect(Math.round(s.x + 4), Math.round(s.y + 7), s.w - 8, 5);
        ctx.fillStyle = '#f79617';
        ctx.fillRect(Math.round(s.x + 6), Math.round(s.y + 2), s.w - 12, 3);
      } else if (p.dashStrikeTimer > 0) {
        ctx.fillStyle = '#64e3ff';
        ctx.fillRect(Math.round(s.x + (p.facing > 0 ? 4 : 2)), Math.round(s.y + 3), s.w - 6, 13);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(Math.round(s.x + (p.facing > 0 ? 8 : 0)), Math.round(s.y + 6), s.w - 8, 7);
        ctx.fillStyle = '#fee761';
        ctx.fillRect(Math.round(s.x + (p.facing > 0 ? 12 : 4)), Math.round(s.y + 8), s.w - 16, 3);
      } else {
        const progress = 1 - p.attackTimer / 0.16;
        ctx.fillStyle = progress < 0.5 ? '#fff9d6' : '#fee761';
        if (p.facing > 0) {
          ctx.fillRect(Math.round(s.x + 6), Math.round(s.y + 1), 11, 2);
          ctx.fillRect(Math.round(s.x + 12), Math.round(s.y + 3), 8, 9);
          ctx.fillRect(Math.round(s.x + 7), Math.round(s.y + 12), 11, 2);
          ctx.fillStyle = '#f79617';
          ctx.fillRect(Math.round(s.x + 10), Math.round(s.y + 4), 4, 7);
        } else {
          ctx.fillRect(Math.round(s.x + 5), Math.round(s.y + 1), 11, 2);
          ctx.fillRect(Math.round(s.x + 2), Math.round(s.y + 3), 8, 9);
          ctx.fillRect(Math.round(s.x + 4), Math.round(s.y + 12), 11, 2);
          ctx.fillStyle = '#f79617';
          ctx.fillRect(Math.round(s.x + 8), Math.round(s.y + 4), 4, 7);
        }
      }
    }
  }
}
