import { sound } from './audio';
import type { ArmorPaletteId } from './sprites';
import {
  Difficulty,
  GameMilestoneEvent,
  GameState,
  HudSnapshot,
  InputState,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  type BossVariant,
} from './types';

interface EmberWasmExports extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  engine_init: (initialHighScore: number) => void;
  engine_step: (dt: number) => void;
  engine_render: () => void;
  engine_frame_ptr: () => number;
  engine_frame_len: () => number;
  engine_hud_ptr: () => number;
  engine_hud_len: () => number;
  engine_events_flush: () => number;
  engine_events_ptr: () => number;
  engine_set_input: (mask: number) => void;
  engine_set_difficulty: (diff: number) => void;
  engine_set_ng_plus: (enabled: number) => void;
  engine_set_high_score: (score: number) => void;
  engine_set_armor: (id: number) => void;
  engine_start_new_game: (stage: number) => void;
  engine_start_boss_rush: () => void;
  engine_start_endless: () => void;
  engine_start_practice: (bossIndex: number, fullPower: number) => void;
  engine_start_daily: (dateYyyymmdd: number) => void;
  engine_scratch_ptr: () => number;
  engine_scratch_len: () => number;
  engine_load_custom_level: (len: number) => number;
  engine_start_custom: () => void;
  engine_next_stage: () => void;
  engine_restart_stage: () => void;
  engine_toggle_pause: () => void;
  engine_return_to_title: () => void;
  engine_get_state: () => number;
  engine_grant_relic: (relicId: number) => void;
  engine_clear_relics: () => void;
  engine_set_meta_upgrades: (
    bonusHp: number,
    bonusFb: number,
    bonusDmg: number,
    dashLv: number,
    startShield: number,
  ) => void;
}

const STATE_BY_ID: GameState[] = [
  'TITLE_MENU',
  'PLAYING',
  'PAUSED',
  'ROUND_SUMMARY',
  'GAME_OVER',
  'VICTORY',
];

const ARMOR_TO_ID: Record<ArmorPaletteId, number> = {
  crimson: 0,
  azure: 1,
  emerald: 2,
  solar: 3,
  obsidian: 4,
  astral: 5,
};

const FIXED_DT = 1 / 60;
const WASM_URL = '/ember_engine.wasm';

interface RawEngineEvent {
  e: 'sfx' | 'music_start' | 'music_set' | 'music_stop' | 'ms';
  k?: string;
  c?: number;
  v?: string;
  t?: number;
  type?: GameMilestoneEvent['type'];
  [key: string]: unknown;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imageData: ImageData;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMilestone?: (event: GameMilestoneEvent) => void;
  private initialHighScore: number;

  private wasm: EmberWasmExports | null = null;
  private decoder = new TextDecoder();
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private hudEmitTimer = 0;
  private destroyed = false;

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

  private pendingCalls: Array<(w: EmberWasmExports) => void> = [];
  private currentState: GameState = 'TITLE_MENU';

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    initialHighScore = 0,
    onMilestone?: (event: GameMilestoneEvent) => void,
  ) {
    this.canvas = canvas;
    this.canvas.width = VIEW_WIDTH;
    this.canvas.height = VIEW_HEIGHT;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.imageData = this.ctx.createImageData(VIEW_WIDTH, VIEW_HEIGHT);
    this.onHudUpdate = onHudUpdate;
    this.onMilestone = onMilestone;
    this.initialHighScore = initialHighScore;
  }

  public start(): void {
    if (this.destroyed || this.wasm || this.rafId !== null) return;
    void this.loadWasm();
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.stopMusic();
    this.pendingCalls = [];
    this.wasm = null;
  }

  private async loadWasm(): Promise<void> {
    try {
      const response = await fetch(WASM_URL);
      let instance: WebAssembly.Instance;
      if (WebAssembly.instantiateStreaming && response.headers.get('content-type')?.includes('application/wasm')) {
        const result = await WebAssembly.instantiateStreaming(response, {});
        instance = result.instance;
      } else {
        const bytes = await response.arrayBuffer();
        const result = await WebAssembly.instantiate(bytes, {});
        instance = result.instance;
      }

      if (this.destroyed) return;

      const exports = instance.exports as EmberWasmExports;
      this.wasm = exports;
      exports.engine_init(this.initialHighScore >>> 0);
      this.syncInputToWasm();

      const queued = this.pendingCalls;
      this.pendingCalls = [];
      for (const fn of queued) {
        fn(exports);
      }

      this.flushEvents();
      this.emitHud();
      this.renderFrame();

      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    } catch (err) {
      console.error('Failed to initialize Rust/WASM engine:', err);
    }
  }

  private withWasm(fn: (w: EmberWasmExports) => void, flush = false): void {
    if (this.destroyed) return;
    if (!this.wasm) {
      this.pendingCalls.push(fn);
      return;
    }
    fn(this.wasm);
    if (flush) {
      this.flushEvents();
      this.syncStateFromWasm();
      this.emitHud();
      this.renderFrame();
    }
  }

  private syncInputToWasm(): void {
    if (!this.wasm) return;
    let mask = 0;
    if (this.input.left) mask |= 1;
    if (this.input.right) mask |= 2;
    if (this.input.up) mask |= 4;
    if (this.input.down) mask |= 8;
    if (this.input.jump) mask |= 16;
    if (this.input.attack) mask |= 32;
    if (this.input.dash) mask |= 64;
    this.wasm.engine_set_input(mask);
  }

  private syncStateFromWasm(): void {
    if (!this.wasm) return;
    const id = this.wasm.engine_get_state();
    this.currentState = STATE_BY_ID[id] ?? 'TITLE_MENU';
  }

  public setInput(partial: Partial<InputState>): void {
    Object.assign(this.input, partial);
    this.syncInputToWasm();
  }

  public setDifficulty(difficulty: Difficulty): void {
    const code = difficulty === 'hard' ? 1 : 0;
    this.withWasm((w) => w.engine_set_difficulty(code), Boolean(this.wasm));
  }

  public setNewGamePlus(enabled: boolean): void {
    const flag = enabled ? 1 : 0;
    this.withWasm((w) => w.engine_set_ng_plus(flag), Boolean(this.wasm));
  }

  public setHighScore(score: number): void {
    const val = Math.max(0, Math.floor(score)) >>> 0;
    this.withWasm((w) => w.engine_set_high_score(val), Boolean(this.wasm));
  }

  public setArmor(armorId: ArmorPaletteId): void {
    const id = ARMOR_TO_ID[armorId] ?? 0;
    this.withWasm((w) => w.engine_set_armor(id), Boolean(this.wasm));
  }

  public startNewGame(stageIndex = 0): void {
    this.withWasm((w) => w.engine_start_new_game(Math.max(0, stageIndex) >>> 0), true);
  }

  public startBossRush(): void {
    this.withWasm((w) => w.engine_start_boss_rush(), true);
  }

  public startEndlessTower(): void {
    this.withWasm((w) => w.engine_start_endless(), true);
  }

  public startPractice(bossIndex: number, fullPower = false): void {
    const idx = Math.max(0, Math.min(5, Math.floor(bossIndex)));
    const fp = fullPower ? 1 : 0;
    this.withWasm((w) => w.engine_start_practice(idx, fp), true);
  }

  public startDaily(dateYyyymmdd: number): void {
    this.withWasm((w) => w.engine_start_daily(dateYyyymmdd >>> 0), true);
  }

  public startCustomLevel(payload: string): boolean {
    if (!this.wasm) return false;
    const encoded = new TextEncoder().encode(payload);
    const maxLen = this.wasm.engine_scratch_len();
    const ptr = this.wasm.engine_scratch_ptr();
    if (ptr === 0 || maxLen === 0 || encoded.length > maxLen) return false;
    const dst = new Uint8Array(this.wasm.memory.buffer, ptr, encoded.length);
    dst.set(encoded);
    const ok = this.wasm.engine_load_custom_level(encoded.length) === 1;
    if (!ok) return false;
    this.withWasm((w) => w.engine_start_custom(), true);
    return true;
  }

  public nextStage(): void {
    this.withWasm((w) => w.engine_next_stage(), true);
  }

  public restartStage(): void {
    this.withWasm((w) => w.engine_restart_stage(), true);
  }

  public togglePause(): void {
    this.withWasm((w) => w.engine_toggle_pause(), true);
  }

  public returnToTitle(): void {
    this.withWasm((w) => w.engine_return_to_title(), true);
  }

  public grantRelic(relicId: number): void {
    const id = Math.max(0, Math.min(5, Math.floor(relicId)));
    this.withWasm((w) => w.engine_grant_relic(id), true);
  }

  public clearRelics(): void {
    this.withWasm((w) => w.engine_clear_relics(), true);
  }

  public setMetaUpgrades(upgrades: {
    vitality: number;
    emberFlask: number;
    keenBlade: number;
    swiftGreaves: number;
    aegisWard: number;
  }): void {
    this.withWasm(
      (w) =>
        w.engine_set_meta_upgrades(
          upgrades.vitality,
          upgrades.emberFlask,
          upgrades.keenBlade,
          upgrades.swiftGreaves,
          upgrades.aegisWard > 0 ? 1 : 0,
        ),
      false,
    );
  }

  public getState(): GameState {
    if (this.wasm) {
      this.syncStateFromWasm();
    }
    return this.currentState;
  }

  private loop = (timestamp: number): void => {
    if (this.destroyed || !this.wasm) return;
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(rawDt, 0.05);
    this.accumulator += dt;

    while (this.accumulator >= FIXED_DT) {
      this.wasm.engine_step(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    this.flushEvents();
    this.syncStateFromWasm();
    this.renderFrame();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private renderFrame(): void {
    if (!this.wasm) return;
    this.wasm.engine_render();
    const ptr = this.wasm.engine_frame_ptr();
    const len = this.wasm.engine_frame_len();
    if (ptr === 0 || len !== this.imageData.data.length) return;
    const frame = new Uint8Array(this.wasm.memory.buffer, ptr, len);
    this.imageData.data.set(frame);
    this.ctx.putImageData(this.imageData, 0, 0);
  }

  private emitHud(): void {
    if (!this.wasm) return;
    const ptr = this.wasm.engine_hud_ptr();
    const len = this.wasm.engine_hud_len();
    if (ptr === 0 || len === 0) return;
    const bytes = new Uint8Array(this.wasm.memory.buffer, ptr, len);
    const json = this.decoder.decode(bytes);
    try {
      const snapshot = JSON.parse(json) as HudSnapshot;
      this.currentState = snapshot.state;
      this.onHudUpdate(snapshot);
    } catch (err) {
      console.error('Failed to parse HUD snapshot from WASM:', err);
    }
  }

  private flushEvents(): void {
    if (!this.wasm) return;
    const len = this.wasm.engine_events_flush();
    if (len === 0) return;
    const ptr = this.wasm.engine_events_ptr();
    if (ptr === 0) return;
    const bytes = new Uint8Array(this.wasm.memory.buffer, ptr, len);
    const json = this.decoder.decode(bytes);
    let events: RawEngineEvent[];
    try {
      events = JSON.parse(json) as RawEngineEvent[];
    } catch (err) {
      console.error('Failed to parse events from WASM:', err);
      return;
    }

    for (const ev of events) {
      if (ev.e === 'sfx') {
        this.playSfx(ev.k ?? '', ev.c, ev.v);
      } else if (ev.e === 'music_start') {
        sound.startMusic(ev.t ?? 0);
      } else if (ev.e === 'music_set') {
        sound.setTrack(ev.t ?? 0);
      } else if (ev.e === 'music_stop') {
        sound.stopMusic();
      } else if (ev.e === 'ms' && ev.type && this.onMilestone) {
        const milestone = { ...ev } as Record<string, unknown>;
        delete milestone.e;
        this.onMilestone(milestone as unknown as GameMilestoneEvent);
      }
    }
  }

  private playSfx(kind: string, combo?: number, variant?: string): void {
    switch (kind) {
      case 'unlock':
        sound.unlock();
        break;
      case 'select':
        sound.playSelect();
        break;
      case 'jump':
        sound.playJump();
        break;
      case 'spring':
        sound.playSpring();
        break;
      case 'slash':
        sound.playSlash();
        break;
      case 'dash':
        sound.playDash();
        break;
      case 'dash_strike':
        sound.playDashStrike();
        break;
      case 'pogo':
        sound.playPogo();
        break;
      case 'parry':
        sound.playParry();
        break;
      case 'fireball':
        sound.playFireball();
        break;
      case 'coin':
        sound.playCoin();
        break;
      case 'gem':
        sound.playGem();
        break;
      case 'heart':
        sound.playHeart();
        break;
      case 'powerup':
        sound.playPowerup();
        break;
      case 'secret':
        sound.playSecret();
        break;
      case 'crate_break':
        sound.playCrateBreak();
        break;
      case 'crumble':
        sound.playCrumble();
        break;
      case 'turret_fire':
        sound.playTurretFire();
        break;
      case 'stomp':
        sound.playStomp(combo ?? 1);
        break;
      case 'enemy_defeat':
        sound.playEnemyDefeat();
        break;
      case 'boss_hit':
        sound.playBossHit();
        break;
      case 'boss_slam':
        sound.playBossSlam();
        break;
      case 'boss_telegraph':
        sound.playBossTelegraph((variant ?? 'citadel') as BossVariant);
        break;
      case 'boss_cast':
        sound.playBossCast((variant ?? 'citadel') as BossVariant);
        break;
      case 'shield_break':
        sound.playShieldBreak();
        break;
      case 'hurt':
        sound.playHurt();
        break;
      case 'checkpoint':
        sound.playCheckpoint();
        break;
      case 'floor_up':
        sound.playFloorUp();
        break;
      case 'stage_clear':
        sound.playStageClear();
        break;
      case 'game_over':
        sound.playGameOver();
        break;
      default:
        break;
    }
  }
}

export { GameEngine as RustGameEngine };
