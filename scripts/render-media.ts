import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { LEVELS } from '../src/game/levels';
import type { LevelDefinition } from '../src/game/types';

const W = 320;
const H = 180;
const TILE = 16;

// Load exact PALETTE and SPRITES straight from src/game/sprites.ts so every pixel matches the live game.
const spritesSource = fs.readFileSync(path.resolve('src/game/sprites.ts'), 'utf8');
const paletteMatch = spritesSource.match(/const PALETTE[^=]*=\s*(\{[\s\S]*?\n\});/);
const spritesMatch = spritesSource.match(/const SPRITES[^=]*=\s*(\{[\s\S]*?\n\});/);
if (!paletteMatch || !spritesMatch) {
  throw new Error('Could not read PALETTE/SPRITES from src/game/sprites.ts');
}
const PALETTE: Record<string, string> = new Function(`return (${paletteMatch[1]});`)();
const SPRITES: Record<string, string[]> = new Function(`return (${spritesMatch[1]});`)();

// Minimal crisp 5x5 pixel bitmap font for in-frame titles/HUD inside rendered screenshots
const FONT: Record<string, string[]> = {
  A: ['01110','10001','11111','10001','10001'],
  B: ['11110','10001','11110','10001','11110'],
  C: ['01111','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','11110'],
  E: ['11111','10000','11110','10000','11111'],
  F: ['11111','10000','11110','10000','10000'],
  G: ['01111','10000','10111','10001','01111'],
  H: ['10001','10001','11111','10001','10001'],
  I: ['11111','00100','00100','00100','11111'],
  J: ['00111','00010','00010','10010','01100'],
  K: ['10001','10010','11100','10010','10001'],
  L: ['10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10001','10001'],
  N: ['10001','11001','10101','10011','10001'],
  O: ['01110','10001','10001','10001','01110'],
  P: ['11110','10001','11110','10000','10000'],
  Q: ['01110','10001','10101','10010','01101'],
  R: ['11110','10001','11110','10010','10001'],
  S: ['01111','10000','01110','00001','11110'],
  T: ['11111','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','01010','00100'],
  W: ['10001','10001','10101','11011','10001'],
  X: ['10001','01010','00100','01010','10001'],
  Y: ['10001','01010','00100','00100','00100'],
  Z: ['11111','00010','00100','01000','11111'],
  '0': ['01110','10011','10101','11001','01110'],
  '1': ['00100','01100','00100','00100','01110'],
  '2': ['01110','10001','00110','01000','11111'],
  '3': ['11110','00001','01110','00001','11110'],
  '4': ['10010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','11110'],
  '6': ['01110','10000','11110','10001','01110'],
  '7': ['11111','00010','00100','01000','01000'],
  '8': ['01110','10001','01110','10001','01110'],
  '9': ['01110','10001','01111','00001','01110'],
  ':': ['00000','00100','00000','00100','00000'],
  '/': ['00001','00010','00100','01000','10000'],
  '+': ['00000','00100','01110','00100','00000'],
  '-': ['00000','00000','11111','00000','00000'],
  '.': ['00000','00000','00000','00000','00100'],
  '!': ['00100','00100','00100','00000','00100'],
  ' ': ['00000','00000','00000','00000','00000'],
};

type RGBA = [number, number, number, number];
function hexToRgba(hex: string, alpha = 255): RGBA {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, alpha];
}

class FrameBuffer {
  public data = Buffer.alloc(W * H * 4);

  setPixel(x: number, y: number, col: RGBA): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    const i = (iy * W + ix) * 4;
    const a = col[3] / 255;
    if (a >= 0.999) {
      this.data[i] = col[0];
      this.data[i + 1] = col[1];
      this.data[i + 2] = col[2];
      this.data[i + 3] = 255;
    } else if (a > 0) {
      this.data[i] = Math.round(this.data[i] * (1 - a) + col[0] * a);
      this.data[i + 1] = Math.round(this.data[i + 1] * (1 - a) + col[1] * a);
      this.data[i + 2] = Math.round(this.data[i + 2] * (1 - a) + col[2] * a);
      this.data[i + 3] = 255;
    }
  }

  fillRect(x: number, y: number, w: number, h: number, hex: string, alpha = 255): void {
    const col = hexToRgba(hex, alpha);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(W, Math.round(x + w));
    const y1 = Math.min(H, Math.round(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.setPixel(px, py, col);
      }
    }
  }

  drawSprite(name: string, x: number, y: number, flipX = false): void {
    const mat = SPRITES[name];
    if (!mat) return;
    const sh = mat.length;
    const sw = mat[0].length;
    for (let sy = 0; sy < sh; sy++) {
      const row = mat[sy];
      for (let sx = 0; sx < sw; sx++) {
        const ch = row[sx];
        if (!ch || ch === '.') continue;
        const hex = PALETTE[ch];
        if (!hex || hex === 'transparent') continue;
        const dx = flipX ? sw - 1 - sx : sx;
        this.setPixel(Math.round(x) + dx, Math.round(y) + sy, hexToRgba(hex));
      }
    }
  }

  drawText(text: string, cx: number, y: number, hex: string, scale = 1, align: 'left' | 'center' | 'right' = 'center', shadow?: string): void {
    const upper = text.toUpperCase();
    const tw = upper.length * 6 * scale - scale;
    let startX = Math.round(cx);
    if (align === 'center') startX = Math.round(cx - tw / 2);
    if (align === 'right') startX = Math.round(cx - tw);

    if (shadow) {
      this.drawTextRaw(upper, startX + scale, Math.round(y) + scale, hexToRgba(shadow), scale);
    }
    this.drawTextRaw(upper, startX, Math.round(y), hexToRgba(hex), scale);
  }

  private drawTextRaw(text: string, x: number, y: number, col: RGBA, scale: number): void {
    let cursor = x;
    for (const ch of text) {
      const glyph = FONT[ch] ?? FONT[' '];
      for (let gy = 0; gy < 5; gy++) {
        for (let gx = 0; gx < 5; gx++) {
          if (glyph[gy][gx] === '1') {
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) {
                this.setPixel(cursor + gx * scale + sx, y + gy * scale + sy, col);
              }
            }
          }
        }
      }
      cursor += 6 * scale;
    }
  }

  addScanlines(): void {
    for (let y = 2; y < H; y += 3) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        this.data[i] = Math.round(this.data[i] * 0.9);
        this.data[i + 1] = Math.round(this.data[i + 1] * 0.9);
        this.data[i + 2] = Math.round(this.data[i + 2] * 0.9);
      }
    }
  }
}

interface SceneOptions {
  level: LevelDefinition;
  camX: number;
  time: number;
  heroX: number;
  heroY: number;
  heroSprite: string;
  heroFlip?: boolean;
  slashing?: boolean;
  hud?: { hp: number; maxHp: number; coins: number; totalCoins: number; score: number; stage: number; time: string };
  bossHp?: number;
  bossMaxHp?: number;
  bossX?: number;
  bossY?: number;
  bossFrame?: number;
  hideEnemyAtTx?: number[];
  collectedCoins?: Set<string>;
  particles?: Array<{ x: number; y: number; color: string; size?: number }>;
  floatingText?: { x: number; y: number; text: string; color: string };
  titleOverlay?: boolean;
  bannerText?: string;
  scanlines?: boolean;
}

function drawMountainLayer(fb: FrameBuffer, scrollX: number, baseY: number, height: number, color: string, peakWidth: number): void {
  const offset = Math.floor(scrollX) % peakWidth;
  for (let x = -peakWidth; x < W + peakWidth; x += peakWidth) {
    const px = x - offset;
    const mid = px + peakWidth / 2;
    for (let step = 0; step < 6; step++) {
      const w = peakWidth - step * (peakWidth / 6.5);
      const y = baseY - step * (height / 5.5);
      fb.fillRect(mid - w / 2, y, w, H - y, color);
    }
  }
}

function renderScene(opts: SceneOptions): Buffer {
  const fb = new FrameBuffer();
  const lvl = opts.level;
  const t = lvl.theme;
  const cx = Math.round(opts.camX);
  const cy = 12; // 192 - 180

  // Sky bands + dither
  fb.fillRect(0, 0, W, 54, t.skyTop);
  fb.fillRect(0, 54, W, 58, t.skyMid);
  fb.fillRect(0, 112, W, H - 112, t.skyBottom);
  for (let x = 0; x < W; x += 4) {
    fb.fillRect(x, 52, 2, 2, t.skyMid);
    fb.fillRect(x + 2, 50, 2, 2, t.skyMid);
    fb.fillRect(x, 110, 2, 2, t.skyBottom);
    fb.fillRect(x + 2, 108, 2, 2, t.skyBottom);
  }

  // Stars
  if (t.hasStars) {
    for (let i = 0; i < 42; i++) {
      const sx = (i * 73) % W;
      const sy = (i * 41) % 88;
      if (Math.sin(opts.time * 3 + i * 0.7) > -0.3) {
        fb.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, t.starColor);
      }
    }
  }

  // Sun / moon
  const sunX = 248 - Math.round(cx * 0.04);
  const sunY = t.hasStars ? 32 : 34;
  fb.fillRect(sunX - 15, sunY - 11, 30, 22, t.sunGlow);
  fb.fillRect(sunX - 11, sunY - 15, 22, 30, t.sunGlow);
  fb.fillRect(sunX - 11, sunY - 11, 22, 22, t.sunColor);
  if (t.hasStars) {
    fb.fillRect(sunX + 3, sunY - 12, 12, 24, t.skyTop);
    fb.fillRect(sunX + 1, sunY - 11, 4, 18, t.skyTop);
  }

  // Clouds
  for (let i = 0; i < 8; i++) {
    const cw = 22 + (i % 3) * 12;
    const rawX = (i * 58 - opts.time * (5 + (i % 3) * 3) - cx * 0.1) % (W + 100);
    const drawX = rawX < -40 ? rawX + W + 100 : rawX;
    const ry = 14 + (i % 4) * 13;
    fb.fillRect(drawX, ry + 4, cw, 5, t.cloudShadow);
    fb.fillRect(drawX + 2, ry, cw - 4, 6, t.cloudColor);
    fb.fillRect(drawX + 5, ry - 3, Math.max(8, cw - 14), 4, t.cloudColor);
  }

  // Parallax mountains
  drawMountainLayer(fb, cx * 0.15, 118, 34, t.mountainFar, 64);
  drawMountainLayer(fb, cx * 0.3, 134, 24, t.mountainNear, 46);

  const grid = lvl.grid;
  const rows = grid.length;
  const cols = grid[0].length;
  const isSolid = (tx: number, ty: number) => {
    if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) return false;
    const ch = grid[ty][tx];
    return ch === '#' || ch === '=';
  };

  // Tiles & static props
  const coinFrame = Math.floor(opts.time * 8) % 4;
  const coinSprite = coinFrame === 3 ? 'coin_1' : `coin_${coinFrame}`;

  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const ch = grid[ty][tx];
      const px = tx * TILE - cx;
      const py = ty * TILE - cy;
      if (px < -32 || px > W + 32) continue;

      if (ch === '#') {
        fb.fillRect(px, py + 4, TILE, TILE - 4, t.fillMain);
        fb.fillRect(px + ((tx * 5) % 9), py + 8, 5, 4, t.fillAlt);
        fb.fillRect(px + ((tx * 7 + ty * 3) % 10), py + 12, 4, 3, t.fillAlt);
        fb.fillRect(px, py, TILE, 6, t.topTileDark);
        fb.fillRect(px, py + 1, TILE, 4, t.topTileMain);
        fb.fillRect(px, py, TILE, 2, t.topTileHi);
        const tooth = (tx * 3) % 4;
        fb.fillRect(px + 2 + tooth, py + 5, 3, 2, t.topTileMain);
        fb.fillRect(px + 9, py + 5, 4, 2, t.topTileMain);
        fb.fillRect(px + 2 + tooth, py + 7, 3, 1, t.topTileDark);
        fb.fillRect(px + 9, py + 7, 4, 1, t.topTileDark);
        if (!isSolid(tx - 1, ty)) fb.fillRect(px, py, 1, TILE, t.fillDark);
        if (!isSolid(tx + 1, ty)) fb.fillRect(px + TILE - 1, py, 1, TILE, t.fillDark);
      } else if (ch === '=') {
        fb.fillRect(px, py, TILE, TILE, t.fillMain);
        fb.fillRect(px, py + 7, TILE, 1, t.fillDark);
        fb.fillRect(px, py + 15, TILE, 1, t.fillDark);
        const shift = (ty % 2) * 8;
        fb.fillRect(px + ((shift + 7) % 16), py, 1, 8, t.fillDark);
        fb.fillRect(px + ((shift + 15) % 16), py + 8, 1, 8, t.fillDark);
        if ((tx + ty) % 2 === 0) {
          fb.fillRect(px + 2, py + 2, 4, 3, t.fillAlt);
          fb.fillRect(px + 9, py + 10, 5, 3, t.fillAlt);
        } else {
          fb.fillRect(px + 10, py + 2, 4, 3, t.fillAlt);
          fb.fillRect(px + 2, py + 10, 4, 3, t.fillAlt);
        }
      } else if (ch === 'B') {
        fb.fillRect(px, py, TILE, 6, '#181425');
        fb.fillRect(px, py + 1, TILE, 3, t.bridgeMain);
        fb.fillRect(px, py + 4, TILE, 2, t.bridgeDark);
        fb.fillRect(px + 4, py + 1, 1, 4, t.bridgeDark);
        fb.fillRect(px + 11, py + 1, 1, 4, t.bridgeDark);
      } else if (ch === '^') {
        for (const off of [0, 8]) {
          fb.fillRect(px + off + 3, py + 6, 2, 2, '#181425');
          fb.fillRect(px + off + 2, py + 8, 4, 2, '#181425');
          fb.fillRect(px + off + 1, py + 10, 6, 6, '#181425');
          fb.fillRect(px + off + 3, py + 8, 2, 8, '#b8c0d8');
          fb.fillRect(px + off + 2, py + 10, 4, 6, '#b8c0d8');
          fb.fillRect(px + off + 3, py + 8, 1, 5, '#f4f0e8');
        }
      } else if (ch === 'C') {
        fb.drawSprite('crate', px, py);
      } else if (ch === 'S') {
        fb.drawSprite('spring_idle', px, py + 6);
      } else if (ch === 'T') {
        fb.fillRect(px + 7, py + 6, 2, 10, '#3e2d34');
        fb.fillRect(px + 6, py + 5, 4, 3, '#784421');
        const flick = Math.sin(opts.time * 12 + tx) > 0;
        fb.fillRect(px + 6, py + (flick ? 1 : 2), 4, flick ? 4 : 3, '#ff9f40');
        fb.fillRect(px + 7, py + 2, 2, 2, '#fee761');
        fb.fillRect(px + 1, py - 3, 14, 14, '#ffc85a', 45);
      } else if (ch === 'K') {
        fb.fillRect(px + 6, py - 6, 3, 22, '#181425');
        fb.fillRect(px + 7, py - 5, 1, 20, '#cfd4e6');
        fb.fillRect(px + 9, py - 4, 8, 6, '#38b764');
        fb.fillRect(px + 9, py - 4, 6, 2, '#a7f070');
        fb.fillRect(px + 6, py - 7, 3, 2, '#fee761');
      } else if (ch === 'G') {
        const gx = px;
        const gy = py - 16;
        fb.fillRect(gx + 1, gy + 2, 14, 30, '#181425');
        fb.fillRect(gx + 2, gy + 3, 12, 29, '#3a4466');
        fb.fillRect(gx + 4, gy + 8, 8, 24, '#fee761');
        fb.fillRect(gx + 6, gy + 10, 4, 20, '#fff9d6');
        fb.fillRect(gx + 3, gy, 10, 3, '#ffca3a');
        fb.fillRect(gx + 7, gy - 3, 2, 3, '#ffca3a');
      } else if (ch === 'o' && !opts.collectedCoins?.has(`${tx},${ty}`)) {
        const bob = Math.sin(opts.time * 4 + tx * 0.5) * 2;
        fb.drawSprite(coinSprite, px + 4, py + 3 + bob);
      } else if (ch === 'g') {
        const bob = Math.sin(opts.time * 4 + tx * 0.6) * 2;
        fb.drawSprite('gem', px + 3, py + 3 + bob);
      } else if (ch === 'h') {
        fb.drawSprite('heart', px + 3, py + 3);
      } else if (ch === 'e' && !opts.hideEnemyAtTx?.includes(tx)) {
        const f = Math.floor(opts.time * 4 + tx) % 2;
        fb.drawSprite(`slime_${f}`, px, py + 2, true);
      } else if (ch === 'b' && !opts.hideEnemyAtTx?.includes(tx)) {
        const f = Math.floor(opts.time * 7 + tx) % 2;
        const dy = Math.sin(opts.time * 4.5 + tx) * 7;
        fb.drawSprite(`bat_${f}`, px, py + dy, false);
      } else if (ch === 'r' && !opts.hideEnemyAtTx?.includes(tx)) {
        const f = Math.floor(opts.time * 6 + tx) % 2;
        fb.drawSprite(`beetle_${f}`, px, py + 2, true);
      } else if (ch === 'w' && !opts.hideEnemyAtTx?.includes(tx)) {
        const f = Math.floor(opts.time * 6 + tx) % 2;
        const dy = Math.sin(opts.time * 3.8 + tx) * 5;
        fb.drawSprite(`wisp_${f}`, px + 1, py + dy);
      } else if (ch === 'X' && opts.bossX === undefined) {
        const f = Math.floor(opts.time * 3) % 2;
        fb.drawSprite(`boss_${f}`, px - 6, py - 10, false);
      }
    }
  }

  // Moving platforms
  if (lvl.movingPlatforms) {
    for (const mp of lvl.movingPlatforms) {
      const ease = (Math.sin(opts.time * mp.speed * 1.4) + 1) / 2;
      const mx = (mp.tx + (mp.endTx - mp.tx) * ease) * TILE - cx;
      const my = (mp.ty + (mp.endTy - mp.ty) * ease) * TILE - cy;
      const mw = mp.widthTiles * TILE;
      fb.fillRect(mx, my, mw, 6, '#181425');
      fb.fillRect(mx + 1, my + 1, mw - 2, 4, t.bridgeMain);
      fb.fillRect(mx + 2, my + 1, mw - 4, 1, '#fee761');
    }
  }

  // Custom animated boss
  if (opts.bossX !== undefined && opts.bossY !== undefined) {
    const f = opts.bossFrame ?? Math.floor(opts.time * 3) % 2;
    fb.drawSprite(`boss_${f}`, opts.bossX - cx, opts.bossY - cy, false);
  }

  // Hero
  const hx = opts.heroX - cx;
  const hy = opts.heroY - cy;
  fb.drawSprite(opts.heroSprite, hx, hy, opts.heroFlip ?? false);

  if (opts.slashing) {
    const sx = opts.heroFlip ? hx - 16 : hx + 11;
    fb.fillRect(sx + 2, hy + 2, 11, 2, '#fff9d6');
    fb.fillRect(sx + (opts.heroFlip ? 0 : 8), hy + 4, 7, 8, '#fee761');
    fb.fillRect(sx + 3, hy + 12, 11, 2, '#fff9d6');
    fb.fillRect(sx + (opts.heroFlip ? 4 : 6), hy + 5, 3, 6, '#f79617');
  }

  // Particles
  if (opts.particles) {
    for (const pt of opts.particles) {
      fb.fillRect(pt.x - cx, pt.y - cy, pt.size ?? 2, pt.size ?? 2, pt.color);
    }
  }

  // Floating score popup
  if (opts.floatingText) {
    fb.drawText(opts.floatingText.text, opts.floatingText.x - cx, opts.floatingText.y - cy, opts.floatingText.color, 1, 'center', '#181425');
  }

  // HUD strip overlay (slim translucent bar at very top)
  if (opts.hud) {
    fb.fillRect(0, 0, W, 14, '#121622', 225);
    fb.fillRect(0, 14, W, 1, '#f3f0e6', 70);
    for (let i = 0; i < opts.hud.maxHp; i++) {
      const col = i < opts.hud.hp ? '#e43b44' : '#2c3348';
      fb.fillRect(6 + i * 9, 4, 7, 6, '#181425');
      fb.fillRect(7 + i * 9, 5, 5, 4, col);
      if (i < opts.hud.hp) fb.fillRect(7 + i * 9, 5, 2, 1, '#ff99a1');
    }
    fb.fillRect(42, 5, 4, 4, '#fee761');
    fb.drawText(`${opts.hud.coins}/${opts.hud.totalCoins}`, 49, 5, '#fee761', 1, 'left');
    fb.drawText(`STG ${opts.hud.stage}`, 142, 5, '#cbd2e1', 1, 'center');
    fb.drawText(opts.hud.time, 204, 5, '#cbd2e1', 1, 'center');
    fb.drawText(`PTS ${String(opts.hud.score).padStart(5, '0')}`, 314, 5, '#f3f0e6', 1, 'right');
  }

  // Boss HP bar
  if (opts.bossHp !== undefined && opts.bossMaxHp !== undefined) {
    fb.fillRect(76, 155, 168, 17, '#141824', 235);
    fb.fillRect(76, 155, 168, 1, '#f3f0e6');
    fb.fillRect(76, 171, 168, 1, '#f3f0e6');
    fb.fillRect(76, 155, 1, 17, '#f3f0e6');
    fb.fillRect(243, 155, 1, 17, '#f3f0e6');
    fb.drawText(`CROWN GOLEM  ${opts.bossHp}/${opts.bossMaxHp}`, 160, 158, '#fee761', 1, 'center');
    fb.fillRect(82, 165, 156, 4, '#2a1f2b');
    fb.fillRect(82, 165, Math.round(156 * (opts.bossHp / opts.bossMaxHp)), 4, '#e0523d');
  }

  // Title screen overlay
  if (opts.titleOverlay) {
    fb.fillRect(0, 0, W, H, '#141824', 110);
    fb.drawText('EMBER KNIGHT', W / 2, 42, '#fee761', 3, 'center', '#181425');
    fb.drawText('RETRO PIXEL ACTION PLATFORMER', W / 2, 68, '#f4f0e8', 1, 'center', '#181425');
    // Normal / Hard toggle look
    fb.fillRect(92, 86, 66, 14, '#fee761');
    fb.drawText('NORMAL 3HP', 125, 91, '#181425', 1, 'center');
    fb.fillRect(160, 86, 68, 14, '#141824');
    fb.drawText('HARD 2X', 194, 91, '#cbd2e1', 1, 'center');
    // Start Game button
    fb.fillRect(108, 110, 104, 22, '#fffdf7');
    fb.fillRect(110, 112, 100, 18, '#e0523d');
    fb.drawText('START GAME', W / 2, 118, '#fffdf7', 1, 'center');
    fb.drawText('4 WORLDS  8-BIT AUDIO  BOSS BATTLE', W / 2, 146, '#f4f0e8', 1, 'center', '#181425');
  }

  if (opts.bannerText) {
    fb.fillRect(0, 20, W, 14, '#141824', 180);
    fb.drawText(opts.bannerText, W / 2, 25, '#fee761', 1, 'center', '#181425');
  }

  if (opts.scanlines !== false) {
    fb.addScanlines();
  }

  return fb.data;
}

function savePng(rawRgba: Buffer, outPath: string, scale = 3): void {
  const proc = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-i', 'pipe:0',
    '-vf', `scale=${W * scale}:${H * scale}:flags=neighbor`,
    '-frames:v', '1',
    outPath,
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  return new Promise<void>((resolve, reject) => {
    proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg png failed ${code}`))));
    proc.stdin.end(rawRgba);
  }) as unknown as void;
}

async function savePngAsync(rawRgba: Buffer, outPath: string, scale = 3): Promise<void> {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const proc = spawn('ffmpeg', [
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${W}x${H}`,
      '-i', 'pipe:0',
      '-vf', `scale=${W * scale}:${H * scale}:flags=neighbor`,
      '-frames:v', '1',
      outPath,
    ], { stdio: ['pipe', 'ignore', 'ignore'] });
    proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg png failed ${code}`))));
    proc.stdin.end(rawRgba);
  });
}

// Synthesize an authentic 16-bit PCM WAV file matching Ember Knight's 8-bit melody + SFX!
function generateChiptuneWav(outPath: string, durationSec: number): void {
  const sampleRate = 22050;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);

  const freqs: Record<string, number> = {
    R: 0,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A2: 110.0, B2: 123.47, G2: 98.0,
    A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77, C6: 1046.5,
  };
  const lead = [
    'E5','R','G5','A5','R','G5','E5','C5','D5','R','F5','E5','R','D5','C5','R',
    'E5','R','G5','B5','A5','R','G5','E5','F5','E5','D5','C5','D5','R','R','R',
    'G5','R','E5','C5','A4','R','C5','E5','F5','R','D5','B4','G4','R','B4','D5',
    'C5','E5','G5','A5','G5','E5','D5','C5','D5','R','G4','R','C5','R','R','R',
  ];
  const bass = [
    'C3','R','G3','R','C3','R','G3','R','F3','R','C3','R','G3','R','D3','R',
    'A2','R','E3','R','A2','R','E3','R','F3','R','C3','R','G3','R','G2','R',
    'C3','R','G3','R','A2','R','E3','R','D3','R','A2','R','G2','R','D3','R',
    'C3','R','E3','R','F3','R','G3','R','G2','R','D3','R','C3','R','G2','R',
  ];

  const stepSec = 60 / 152 / 2;
  let phaseL = 0;
  let phaseB = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const step = Math.floor(t / stepSec);
    const localT = t - step * stepSec;
    const env = Math.max(0, 1 - localT / (stepSec * 0.92));

    const ln = lead[step % lead.length];
    const bn = bass[step % bass.length];
    const lf = freqs[ln] ?? 0;
    const bf = freqs[bn] ?? 0;

    let v = 0;
    if (lf > 0) {
      phaseL += lf / sampleRate;
      const sq = (phaseL % 1) < 0.5 ? 1 : -1;
      v += sq * 0.14 * env;
    }
    if (bf > 0) {
      phaseB += bf / sampleRate;
      const tri = 4 * Math.abs((phaseB % 1) - 0.5) - 1;
      v += tri * 0.22 * env;
    }
    // Crisp 8-bit hi-hat pulse
    if (step % 2 === 1 && localT < 0.03) {
      v += (Math.random() * 2 - 1) * 0.06 * (1 - localT / 0.03);
    }
    samples[i] = v;
  }

  // Add subtle coin & slash SFX cues at key walkthrough timestamps
  const addChime = (startSec: number, f1: number, f2: number) => {
    const s0 = Math.floor(startSec * sampleRate);
    const len = Math.floor(0.16 * sampleRate);
    let p = 0;
    for (let k = 0; k < len && s0 + k < totalSamples; k++) {
      const f = k < len * 0.35 ? f1 : f2;
      p += f / sampleRate;
      const env = 1 - k / len;
      samples[s0 + k] += ((p % 1) < 0.5 ? 1 : -1) * 0.18 * env;
    }
  };
  const addJump = (startSec: number) => {
    const s0 = Math.floor(startSec * sampleRate);
    const len = Math.floor(0.13 * sampleRate);
    let p = 0;
    for (let k = 0; k < len && s0 + k < totalSamples; k++) {
      const prog = k / len;
      p += (190 + prog * 340) / sampleRate;
      samples[s0 + k] += ((p % 1) < 0.5 ? 1 : -1) * 0.16 * (1 - prog);
    }
  };
  const addHit = (startSec: number) => {
    const s0 = Math.floor(startSec * sampleRate);
    const len = Math.floor(0.14 * sampleRate);
    let p = 0;
    for (let k = 0; k < len && s0 + k < totalSamples; k++) {
      const prog = k / len;
      p += (380 - prog * 280) / sampleRate;
      const n = (Math.random() * 2 - 1) * 0.16;
      samples[s0 + k] += (((p % 1) < 0.5 ? 1 : -1) * 0.15 + n) * (1 - prog);
    }
  };

  addJump(1.6);
  addChime(2.1, 987.77, 1318.51);
  addChime(2.6, 987.77, 1318.51);
  addHit(3.6);
  addJump(5.2);
  addChime(6.4, 783.99, 1567.98);
  addJump(8.2);
  addHit(9.4);
  addJump(10.6);
  addHit(11.3);
  addHit(12.2);
  addChime(12.7, 523.25, 1046.5);

  // Fade out final 0.5s cleanly
  const fadeSamples = Math.floor(0.5 * sampleRate);
  for (let i = 0; i < fadeSamples; i++) {
    samples[totalSamples - 1 - i] *= i / fadeSamples;
  }

  // Write RIFF WAV (16-bit mono PCM)
  const buf = Buffer.alloc(44 + totalSamples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + totalSamples * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(totalSamples * 2, 40);
  for (let i = 0; i < totalSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outPath, buf);
}

async function main() {
  const shotDir = path.resolve('docs/screenshots');
  const mediaDir = path.resolve('docs/media');
  fs.mkdirSync(shotDir, { recursive: true });
  fs.mkdirSync(mediaDir, { recursive: true });

  console.log('1) Rendering 5 crisp pixel-art screenshots...');

  // 01: Title Screen
  await savePngAsync(
    renderScene({
      level: LEVELS[0],
      camX: 0,
      time: 1.2,
      heroX: 72,
      heroY: 128,
      heroSprite: 'hero_run_0',
      titleOverlay: true,
    }),
    path.join(shotDir, '01-title-screen.png'),
  );

  // Helper: real coin count in a stage
  const countCoins = (lvl: LevelDefinition) =>
    lvl.grid.reduce((sum, row) => sum + (row.match(/o/g)?.length ?? 0), 0);

  // 02: Meadow Ruins — sword slash + slime burst
  await savePngAsync(
    renderScene({
      level: LEVELS[0],
      camX: 118,
      time: 2.8,
      heroX: 256,
      heroY: 118,
      heroSprite: 'hero_attack',
      slashing: true,
      hideEnemyAtTx: [16],
      collectedCoins: new Set(['9,8', '11,8', '13,8']),
      hud: { hp: 3, maxHp: 3, coins: 3, totalCoins: countCoins(LEVELS[0]), score: 450, stage: 1, time: '0:09' },
      particles: [
        { x: 280, y: 120, color: '#7ee072', size: 2 },
        { x: 288, y: 116, color: '#a7f070', size: 2 },
        { x: 292, y: 124, color: '#fee761', size: 2 },
        { x: 282, y: 128, color: '#38b764', size: 2 },
        { x: 286, y: 110, color: '#ffffff', size: 1 },
      ],
      floatingText: { x: 280, y: 104, text: '+200 X2', color: '#fee761' },
    }),
    path.join(shotDir, '02-meadow-ruins.png'),
  );

  // 03: Amber Canyon — sunset cliffs + jump + bat
  await savePngAsync(
    renderScene({
      level: LEVELS[1],
      camX: 290,
      time: 4.1,
      heroX: 430,
      heroY: 82,
      heroSprite: 'hero_jump',
      hud: { hp: 3, maxHp: 3, coins: 9, totalCoins: countCoins(LEVELS[1]), score: 1650, stage: 2, time: '0:21' },
      particles: [
        { x: 434, y: 100, color: '#f4f0e8', size: 2 },
        { x: 440, y: 104, color: '#f4f0e8', size: 2 },
      ],
      floatingText: { x: 450, y: 66, text: '+100', color: '#fee761' },
    }),
    path.join(shotDir, '03-amber-canyon.png'),
  );

  // 04: Starlight Spire — twilight castle with torches & wisps
  await savePngAsync(
    renderScene({
      level: LEVELS[2],
      camX: 460,
      time: 6.0,
      heroX: 604,
      heroY: 84,
      heroSprite: 'hero_attack',
      slashing: true,
      hud: { hp: 2, maxHp: 3, coins: 12, totalCoins: countCoins(LEVELS[2]), score: 2850, stage: 3, time: '0:33' },
      particles: [
        { x: 626, y: 86, color: '#fee761', size: 2 },
        { x: 632, y: 80, color: '#ff9f40', size: 2 },
        { x: 630, y: 92, color: '#fff9d6', size: 1 },
      ],
    }),
    path.join(shotDir, '04-starlight-spire.png'),
  );

  // 05: Stage 4 Crown Golem Boss Arena
  await savePngAsync(
    renderScene({
      level: LEVELS[3],
      camX: 620,
      time: 8.2,
      heroX: 730,
      heroY: 96,
      heroSprite: 'hero_jump',
      bossX: 792,
      bossY: 104,
      bossFrame: 0,
      bossHp: 3,
      bossMaxHp: 5,
      hud: { hp: 3, maxHp: 3, coins: 8, totalCoins: countCoins(LEVELS[3]), score: 4200, stage: 4, time: '0:49' },
      particles: [
        { x: 796, y: 124, color: '#ff9f40', size: 2 },
        { x: 808, y: 120, color: '#fee761', size: 2 },
        { x: 816, y: 125, color: '#cfd4e6', size: 2 },
      ],
    }),
    path.join(shotDir, '05-boss-fight.png'),
  );

  console.log('2) Generating 8-bit chiptune WAV track...');
  const wavPath = path.join(mediaDir, '_tmp_audio.wav');
  const fps = 24;
  const durationSec = 14;
  const totalFrames = fps * durationSec;
  generateChiptuneWav(wavPath, durationSec);

  console.log('3) Rendering MP4 walkthrough video with H.264 + 8-bit audio...');
  const mp4Path = path.join(mediaDir, 'gameplay-walkthrough.mp4');
  const ff = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-r', String(fps),
    '-i', 'pipe:0',
    '-i', wavPath,
    '-vf', `scale=${W * 3}:${H * 3}:flags=neighbor`,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'medium',
    '-crf', '22',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-shortest',
    '-movflags', '+faststart',
    mp4Path,
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  const done = new Promise<void>((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg mp4 failed ${code}`))));
  });

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    let frame: Buffer;

    if (t < 1.5) {
      // Title screen intro
      frame = renderScene({
        level: LEVELS[0],
        camX: t * 14,
        time: t,
        heroX: 66 + t * 28,
        heroY: 128,
        heroSprite: `hero_run_${Math.floor(t * 9) % 3}`,
        titleOverlay: true,
      });
    } else if (t < 5.0) {
      // Stage 1: Meadow Ruins action run + jump + slime slash
      const lt = t - 1.5;
      const hx = 68 + lt * 64;
      const jumpArc = lt > 0.2 && lt < 0.9 ? Math.sin(((lt - 0.2) / 0.7) * Math.PI) * 32 : 0;
      const hy = 128 - jumpArc;
      const slashing = lt > 2.0 && lt < 2.28;
      const defeated = lt > 2.1;
      const coinsGot = new Set<string>();
      if (hx > 140) coinsGot.add('9,8');
      if (hx > 172) coinsGot.add('11,8');
      if (hx > 204) coinsGot.add('13,8');
      frame = renderScene({
        level: LEVELS[0],
        camX: Math.max(0, hx - 120),
        time: t,
        heroX: hx,
        heroY: hy,
        heroSprite: slashing ? 'hero_attack' : jumpArc > 4 ? 'hero_jump' : `hero_run_${Math.floor(t * 10) % 3}`,
        slashing,
        hideEnemyAtTx: defeated ? [16] : [],
        collectedCoins: coinsGot,
        bannerText: lt < 1.2 ? 'STAGE 1  MEADOW RUINS' : undefined,
        hud: { hp: 3, maxHp: 3, coins: coinsGot.size, totalCoins: 24, score: coinsGot.size * 100 + (defeated ? 100 : 0), stage: 1, time: `0:0${Math.floor(lt)}` },
        particles: defeated && lt < 2.6 ? [
          { x: 262 + (lt - 2.1) * 40, y: 126 - (lt - 2.1) * 20, color: '#7ee072', size: 2 },
          { x: 256 - (lt - 2.1) * 30, y: 128 - (lt - 2.1) * 35, color: '#fee761', size: 2 },
          { x: 268 + (lt - 2.1) * 25, y: 132 + (lt - 2.1) * 18, color: '#a7f070', size: 2 },
        ] : undefined,
        floatingText: defeated && lt < 2.8 ? { x: 262, y: 118 - (lt - 2.1) * 22, text: '+100', color: '#fee761' } : undefined,
      });
    } else if (t < 8.0) {
      // Stage 2: Amber Canyon sunset run & spring jump
      const lt = t - 5.0;
      const hx = 280 + lt * 60;
      const jumpArc = lt > 0.2 && lt < 1.1 ? Math.sin(((lt - 0.2) / 0.9) * Math.PI) * 38 : 0;
      const hy = 112 - jumpArc;
      frame = renderScene({
        level: LEVELS[1],
        camX: Math.max(0, hx - 125),
        time: t,
        heroX: hx,
        heroY: hy,
        heroSprite: jumpArc > 4 ? 'hero_jump' : `hero_run_${Math.floor(t * 10) % 3}`,
        bannerText: lt < 1.1 ? 'STAGE 2  AMBER CANYON' : undefined,
        hud: { hp: 3, maxHp: 3, coins: 8, totalCoins: 24, score: 1350 + Math.floor(lt * 100), stage: 2, time: `0:${Math.floor(18 + lt)}` },
      });
    } else if (t < 10.5) {
      // Stage 3: Starlight Spire night run & slash
      const lt = t - 8.0;
      const hx = 510 + lt * 52;
      const slashing = lt > 1.3 && lt < 1.55;
      frame = renderScene({
        level: LEVELS[2],
        camX: Math.max(0, hx - 130),
        time: t,
        heroX: hx,
        heroY: 96,
        heroSprite: slashing ? 'hero_attack' : `hero_run_${Math.floor(t * 10) % 3}`,
        slashing,
        bannerText: lt < 1.1 ? 'STAGE 3  STARLIGHT SPIRE' : undefined,
        hud: { hp: 2, maxHp: 3, coins: 12, totalCoins: 23, score: 2650 + Math.floor(lt * 120), stage: 3, time: `0:${Math.floor(31 + lt)}` },
      });
    } else {
      // Stage 4: Crown Golem Boss Battle!
      const lt = t - 10.5;
      const jump = lt > 0.15 && lt < 1.0 ? Math.sin(((lt - 0.15) / 0.85) * Math.PI) * 38 : 0;
      const slashing = (lt > 1.1 && lt < 1.35) || (lt > 2.0 && lt < 2.25);
      const bossHp = lt > 2.1 ? 2 : lt > 1.2 ? 3 : 4;
      const bossJump = lt > 1.4 && lt < 2.1 ? Math.sin(((lt - 1.4) / 0.7) * Math.PI) * 28 : 0;
      const hx = 716 + Math.sin(lt * 2.2) * 34 + (lt > 1.8 ? 14 : 0);
      frame = renderScene({
        level: LEVELS[3],
        camX: 620,
        time: t,
        heroX: hx,
        heroY: 112 - jump,
        heroSprite: slashing ? 'hero_attack' : jump > 5 ? 'hero_jump' : `hero_run_${Math.floor(t * 10) % 3}`,
        slashing,
        bossX: 792 - Math.sin(lt * 1.4) * 18,
        bossY: 104 - bossJump,
        bossHp,
        bossMaxHp: 5,
        bannerText: lt < 1.1 ? 'STAGE 4  CITADEL KEEP' : undefined,
        hud: { hp: 3, maxHp: 3, coins: 8, totalCoins: countCoins(LEVELS[3]), score: 4200 + (4 - bossHp) * 250, stage: 4, time: `0:${Math.floor(47 + lt)}` },
        particles: slashing ? [
          { x: 785, y: 110, color: '#fee761', size: 2 },
          { x: 796, y: 106, color: '#ff9f40', size: 2 },
          { x: 802, y: 116, color: '#fff9d6', size: 1 },
        ] : undefined,
        floatingText: lt > 2.1 && lt < 2.9 ? { x: 796, y: 90 - (lt - 2.1) * 18, text: 'HIT!', color: '#ff9f40' } : undefined,
      });
    }

    if (!ff.stdin.write(frame)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  }
  ff.stdin.end();
  await done;

  console.log('4) Generating looping GIF preview from MP4...');
  const gifPath = path.join(mediaDir, 'gameplay-walkthrough.gif');
  execSync(
    `ffmpeg -y -i "${mp4Path}" -vf "fps=12,scale=640:360:flags=neighbor,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3" "${gifPath}"`,
    { stdio: 'ignore' },
  );

  fs.unlinkSync(wavPath);
  console.log('Done! Generated screenshots, GIF walkthrough, and MP4 walkthrough with 8-bit audio.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
