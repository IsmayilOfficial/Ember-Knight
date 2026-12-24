export const CUSTOM_LEVELS_STORAGE_KEY = 'ember_knight_custom_levels_v1';
export const EDITOR_ROWS = 12;

export type EditorWidth = 32 | 48 | 64;

export interface CustomMovingPlatform {
  tx: number;
  ty: number;
  endTx: number;
  endTy: number;
  widthTiles: number;
  speed: number;
}

export interface CustomLevelData {
  id: string;
  name: string;
  themeIndex: number;
  width: EditorWidth;
  parTime: number;
  grid: string[]; // 12 rows of length `width`
  movingPlatforms?: CustomMovingPlatform[];
  updatedAt: number;
}

export function getUtcDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUtcDateInt(date = new Date()): number {
  return date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
}

export interface PaletteTileDef {
  char: string;
  label: string;
  short: string;
  color: string;
  textColor: string;
  group: 'terrain' | 'hazards' | 'items' | 'enemies' | 'special';
}

export const EDITOR_THEMES = [
  { index: 0, name: 'Meadow Ruins', sky: '#5ca9d6', ground: '#3ca35a' },
  { index: 1, name: 'Amber Canyon', sky: '#d97a45', ground: '#d98a3c' },
  { index: 2, name: 'Starlight Spire', sky: '#262f5c', ground: '#52628f' },
  { index: 3, name: 'Citadel Keep', sky: '#592338', ground: '#6e5c6b' },
  { index: 4, name: 'Obsidian Caldera', sky: '#4f161d', ground: '#ff6e4a' },
  { index: 5, name: 'Frostpeak Keep', sky: '#274f78', ground: '#64e3ff' },
] as const;

export const PALETTE_TILES: PaletteTileDef[] = [
  { char: '.', label: 'Erase', short: '·', color: '#181425', textColor: '#66718c', group: 'terrain' },
  { char: '#', label: 'Surface', short: '#', color: '#3ca35a', textColor: '#ffffff', group: 'terrain' },
  { char: '=', label: 'Brick', short: '=', color: '#7a5136', textColor: '#fff5b8', group: 'terrain' },
  { char: 'B', label: 'Bridge', short: 'B', color: '#d49a57', textColor: '#181425', group: 'terrain' },
  { char: 'V', label: 'Crumble', short: 'V', color: '#ff9f40', textColor: '#181425', group: 'terrain' },
  { char: 'D', label: 'Secret Wall', short: 'D', color: '#59423a', textColor: '#fee761', group: 'terrain' },
  { char: '^', label: 'Spikes', short: '^', color: '#b8c0d8', textColor: '#181425', group: 'hazards' },
  { char: 'L', label: 'Turret', short: 'L', color: '#9e2835', textColor: '#fee761', group: 'hazards' },
  { char: 'S', label: 'Spring', short: 'S', color: '#e43b44', textColor: '#ffffff', group: 'special' },
  { char: 'C', label: 'Crate', short: 'C', color: '#a66d42', textColor: '#ffe07a', group: 'special' },
  { char: 'T', label: 'Torch', short: 'T', color: '#f79617', textColor: '#181425', group: 'special' },
  { char: 'K', label: 'Checkpt', short: 'K', color: '#38b764', textColor: '#181425', group: 'special' },
  { char: 'P', label: 'Spawn', short: 'P', color: '#64e3ff', textColor: '#181425', group: 'special' },
  { char: 'G', label: 'Goal', short: 'G', color: '#fee761', textColor: '#181425', group: 'special' },
  { char: 'o', label: 'Coin', short: 'o', color: '#ffca3a', textColor: '#181425', group: 'items' },
  { char: 'g', label: 'Gem', short: 'g', color: '#2ce8f5', textColor: '#181425', group: 'items' },
  { char: 'h', label: 'Heart', short: 'h', color: '#ff4d6d', textColor: '#ffffff', group: 'items' },
  { char: 'A', label: 'Shield', short: 'A', color: '#4ea8de', textColor: '#ffffff', group: 'items' },
  { char: 'F', label: 'Fireball', short: 'F', color: '#ff6e4a', textColor: '#fff9d6', group: 'items' },
  { char: 'R', label: 'Relic', short: 'R', color: '#ffe57f', textColor: '#592338', group: 'items' },
  { char: 'e', label: 'Slime', short: 'e', color: '#7ee072', textColor: '#181425', group: 'enemies' },
  { char: 'b', label: 'Bat', short: 'b', color: '#9b5de5', textColor: '#ffffff', group: 'enemies' },
  { char: 'r', label: 'Beetle', short: 'r', color: '#d62828', textColor: '#ffffff', group: 'enemies' },
  { char: 'w', label: 'Wisp', short: 'w', color: '#ff7b00', textColor: '#181425', group: 'enemies' },
  { char: 'M', label: 'Guardian', short: 'M', color: '#ffbe0b', textColor: '#181425', group: 'enemies' },
  { char: 'X', label: 'Boss', short: 'X', color: '#e63946', textColor: '#fee761', group: 'enemies' },
];

export const PALETTE_MAP: Record<string, PaletteTileDef> = Object.fromEntries(
  PALETTE_TILES.map((t) => [t.char, t]),
);

const ALLOWED_CHARS = new Set(PALETTE_TILES.map((t) => t.char));

function makeEmptyGrid(width: EditorWidth): string[] {
  return Array.from({ length: EDITOR_ROWS }, (_, r) => {
    if (r === 11 || r === 10) return '='.repeat(width);
    if (r === 9) return '#'.repeat(width);
    return '.'.repeat(width);
  });
}

function setCell(grid: string[], x: number, y: number, ch: string): void {
  if (y < 0 || y >= EDITOR_ROWS || x < 0 || x >= grid[y].length) return;
  const row = grid[y];
  grid[y] = row.slice(0, x) + ch + row.slice(x + 1);
}

export function createStarterTemplate(kind: 'gauntlet' | 'walljump' | 'boss'): CustomLevelData {
  if (kind === 'walljump') {
    const w: EditorWidth = 48;
    const g = Array.from({ length: EDITOR_ROWS }, () => '.'.repeat(w));
    for (let x = 0; x < w; x++) {
      if (x < 9 || (x >= 18 && x < 24) || (x >= 31 && x < 36) || x >= 41) {
        setCell(g, x, 9, '#');
        setCell(g, x, 10, '=');
        setCell(g, x, 11, '=');
      }
    }
    // Tall chimney for wall-jumping
    for (let y = 3; y <= 8; y++) {
      setCell(g, 11, y, '=');
      setCell(g, 15, y, '=');
    }
    setCell(g, 11, 2, '#');
    setCell(g, 15, 2, '#');
    setCell(g, 13, 6, 'o');
    setCell(g, 13, 4, 'o');
    setCell(g, 13, 2, 'g');
    setCell(g, 16, 2, 'B');
    setCell(g, 17, 2, 'B');
    setCell(g, 20, 4, 'V');
    setCell(g, 21, 4, 'V');
    setCell(g, 22, 4, 'V');
    setCell(g, 25, 6, 'B');
    setCell(g, 26, 6, 'B');
    setCell(g, 27, 6, 'V');
    setCell(g, 28, 6, 'V');
    setCell(g, 29, 5, 'o');
    setCell(g, 33, 4, 'T');
    setCell(g, 32, 8, 'K');
    setCell(g, 38, 7, 'S');
    setCell(g, 37, 8, '#');
    setCell(g, 38, 8, '#');
    setCell(g, 37, 9, '=');
    setCell(g, 38, 9, '=');
    setCell(g, 4, 8, 'P');
    setCell(g, 45, 8, 'G');
    setCell(g, 42, 7, 'T');
    setCell(g, 21, 8, 'e');
    setCell(g, 33, 6, 'b');
    return {
      id: `lvl_${Date.now()}_wj`,
      name: 'Wall-Jump Spire',
      themeIndex: 2,
      width: w,
      parTime: 45,
      grid: g,
      movingPlatforms: [
        { tx: 22, ty: 7, endTx: 29, endTy: 5, widthTiles: 2, speed: 0.85 },
      ],
      updatedAt: Date.now(),
    };
  }

  if (kind === 'boss') {
    const w: EditorWidth = 32;
    const g = makeEmptyGrid(w);
    for (let x = 0; x < w; x++) {
      setCell(g, x, 0, '=');
    }
    for (let y = 1; y <= 8; y++) {
      setCell(g, 0, y, '=');
      setCell(g, w - 1, y, '=');
    }
    for (const x of [6, 7, 8, 23, 24, 25]) {
      setCell(g, x, 6, 'B');
    }
    for (const x of [13, 14, 15, 16, 17, 18]) {
      setCell(g, x, 4, 'V');
    }
    setCell(g, 4, 8, 'P');
    setCell(g, 5, 6, 'T');
    setCell(g, 26, 6, 'T');
    setCell(g, 7, 5, 'A');
    setCell(g, 24, 5, 'F');
    setCell(g, 15, 3, 'R');
    setCell(g, 21, 8, 'X');
    setCell(g, 28, 8, 'G');
    return {
      id: `lvl_${Date.now()}_boss`,
      name: 'Caldera Duel',
      themeIndex: 4,
      width: w,
      parTime: 40,
      grid: g,
      updatedAt: Date.now(),
    };
  }

  const w: EditorWidth = 48;
  const g = Array.from({ length: EDITOR_ROWS }, () => '.'.repeat(w));
  for (let x = 0; x < w; x++) {
    if ((x >= 11 && x <= 14) || (x >= 26 && x <= 29)) continue;
    setCell(g, x, 9, '#');
    setCell(g, x, 10, '=');
    setCell(g, x, 11, '=');
  }
  setCell(g, 3, 8, 'P');
  setCell(g, 6, 6, 'T');
  setCell(g, 8, 8, 'C');
  setCell(g, 11, 7, 'B');
  setCell(g, 12, 7, 'V');
  setCell(g, 13, 7, 'V');
  setCell(g, 14, 7, 'B');
  setCell(g, 12, 5, 'o');
  setCell(g, 13, 5, 'o');
  setCell(g, 18, 8, 'e');
  setCell(g, 20, 6, 'B');
  setCell(g, 21, 6, 'B');
  setCell(g, 22, 6, 'B');
  setCell(g, 21, 5, 'F');
  setCell(g, 24, 8, 'K');
  setCell(g, 27, 8, '^');
  setCell(g, 26, 6, 'V');
  setCell(g, 27, 6, 'V');
  setCell(g, 28, 6, 'V');
  setCell(g, 29, 6, 'V');
  setCell(g, 33, 8, 'r');
  setCell(g, 35, 7, 'L');
  setCell(g, 35, 8, '=');
  setCell(g, 35, 6, 'T');
  setCell(g, 39, 8, 'M');
  setCell(g, 44, 8, 'G');
  setCell(g, 42, 6, 'T');
  setCell(g, 40, 5, 'g');
  return {
    id: `lvl_${Date.now()}_gt`,
    name: 'Ember Gauntlet',
    themeIndex: 0,
    width: w,
    parTime: 50,
    grid: g,
    updatedAt: Date.now(),
  };
}

export function validateCustomLevel(level: CustomLevelData): string | null {
  let hasSpawn = false;
  let hasGoalOrBoss = false;
  for (const row of level.grid) {
    if (row.includes('P')) hasSpawn = true;
    if (row.includes('G') || row.includes('M') || row.includes('X')) hasGoalOrBoss = true;
  }
  if (!hasSpawn) return 'Place a Spawn (P) tile before playing.';
  if (!hasGoalOrBoss) return 'Place a Goal (G) or Boss (M/X) tile before playing.';
  return null;
}

export function toWasmLevelPayload(level: CustomLevelData): string {
  const safeName = level.name.replace(/[\r\n"\\]/g, '').trim() || 'Custom Stage';
  const lines = [safeName, String(level.themeIndex % 6), String(Math.round(level.parTime))];
  for (const row of level.grid) {
    lines.push(row);
  }
  for (const mp of level.movingPlatforms ?? []) {
    lines.push(
      `MP:${Math.round(mp.tx)},${Math.round(mp.ty)},${Math.round(mp.endTx)},${Math.round(mp.endTy)},${Math.round(mp.widthTiles)},${mp.speed.toFixed(2)}`,
    );
  }
  return lines.join('\n');
}

function rleEncode(raw: string): string {
  if (!raw) return '';
  let out = '';
  let prev = raw[0];
  let count = 1;
  for (let i = 1; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === prev) {
      count++;
    } else {
      out += count > 2 ? `${count}${prev}` : prev.repeat(count);
      prev = ch;
      count = 1;
    }
  }
  out += count > 2 ? `${count}${prev}` : prev.repeat(count);
  return out;
}

function rleDecode(encoded: string): string {
  let out = '';
  let num = '';
  for (let i = 0; i < encoded.length; i++) {
    const ch = encoded[i];
    if (ch >= '0' && ch <= '9') {
      num += ch;
    } else {
      const count = num ? Math.min(2000, parseInt(num, 10)) : 1;
      out += ch.repeat(count);
      num = '';
    }
  }
  return out;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeLevelCode(level: CustomLevelData): string {
  const safeName = level.name.replace(/[|\r\n]/g, '').trim().slice(0, 28) || 'Custom Stage';
  const flat = level.grid.join('');
  const mps = (level.movingPlatforms ?? [])
    .slice(0, 12)
    .map((m) => `${Math.round(m.tx)},${Math.round(m.ty)},${Math.round(m.endTx)},${Math.round(m.endTy)},${Math.round(m.widthTiles)},${m.speed.toFixed(2)}`)
    .join(';');
  const payload = [safeName, level.themeIndex % 6, level.width, Math.round(level.parTime), rleEncode(flat), mps].join('|');
  return `EK2:${toBase64Url(payload)}`;
}

export function decodeLevelCode(code: string): CustomLevelData | null {
  const trimmed = code.trim();
  const isV2 = trimmed.startsWith('EK2:');
  const isV1 = trimmed.startsWith('EK1:');
  if (!isV1 && !isV2) return null;
  try {
    const raw = fromBase64Url(trimmed.slice(4));
    const parts = raw.split('|');
    if (parts.length < 5) return null;
    const name = parts[0].trim().slice(0, 28) || 'Shared Stage';
    const themeIndex = Math.max(0, Math.min(5, parseInt(parts[1], 10) || 0));
    const rawW = parseInt(parts[2], 10);
    const width: EditorWidth = rawW === 32 || rawW === 48 || rawW === 64 ? rawW : 48;
    const parTime = Math.max(15, Math.min(300, parseInt(parts[3], 10) || 50));
    const flat = rleDecode(parts[4]);
    if (flat.length < EDITOR_ROWS * width) return null;
    const grid: string[] = [];
    for (let r = 0; r < EDITOR_ROWS; r++) {
      let row = '';
      for (let c = 0; c < width; c++) {
        const ch = flat[r * width + c] ?? '.';
        row += ALLOWED_CHARS.has(ch) ? ch : '.';
      }
      grid.push(row);
    }
    const movingPlatforms: CustomMovingPlatform[] = [];
    if (isV2 && parts[5]) {
      for (const entry of parts[5].split(';')) {
        const p = entry.split(',');
        if (p.length >= 6 && movingPlatforms.length < 12) {
          movingPlatforms.push({
            tx: Math.max(0, Math.min(width - 2, parseInt(p[0], 10) || 0)),
            ty: Math.max(1, Math.min(10, parseInt(p[1], 10) || 6)),
            endTx: Math.max(0, Math.min(width - 2, parseInt(p[2], 10) || 0)),
            endTy: Math.max(1, Math.min(10, parseInt(p[3], 10) || 6)),
            widthTiles: Math.max(1, Math.min(5, parseInt(p[4], 10) || 2)),
            speed: Math.max(0.25, Math.min(2.5, parseFloat(p[5]) || 0.85)),
          });
        }
      }
    }
    return {
      id: `lvl_${Date.now()}_imp`,
      name,
      themeIndex,
      width,
      parTime,
      grid,
      movingPlatforms,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function resizeLevelWidth(level: CustomLevelData, nextWidth: EditorWidth): CustomLevelData {
  if (level.width === nextWidth) return level;
  const grid = level.grid.map((row, r) => {
    if (row.length > nextWidth) return row.slice(0, nextWidth);
    const padChar = r >= 10 ? '=' : r === 9 ? '#' : '.';
    return row + padChar.repeat(nextWidth - row.length);
  });
  return { ...level, width: nextWidth, grid, updatedAt: Date.now() };
}

export function loadSavedCustomLevels(): CustomLevelData[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_LEVELS_STORAGE_KEY);
    if (!raw) return [createStarterTemplate('walljump'), createStarterTemplate('gauntlet')];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [createStarterTemplate('walljump')];
    return parsed.filter(
      (item): item is CustomLevelData =>
        Boolean(item && typeof item === 'object' && Array.isArray((item as CustomLevelData).grid)),
    );
  } catch {
    return [createStarterTemplate('walljump')];
  }
}

export function saveCustomLevels(levels: CustomLevelData[]): void {
  try {
    window.localStorage.setItem(CUSTOM_LEVELS_STORAGE_KEY, JSON.stringify(levels.slice(0, 24)));
  } catch {
    // Ignore storage quota errors
  }
}
