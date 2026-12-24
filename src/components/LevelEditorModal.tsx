import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  Globe,
  Hammer,
  MoveHorizontal,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  CommunityDifficulty,
  CommunityLevelRow,
  deleteCommunityLevel,
  fetchCommunityLevels,
  incrementCommunityPlays,
  likeCommunityLevel,
  publishCommunityLevel,
} from '../services/communityLevels';
import {
  CustomLevelData,
  CustomMovingPlatform,
  EDITOR_ROWS,
  EDITOR_THEMES,
  EditorWidth,
  PALETTE_MAP,
  PALETTE_TILES,
  createStarterTemplate,
  decodeLevelCode,
  encodeLevelCode,
  resizeLevelWidth,
  validateCustomLevel,
} from '../game/customLevels';

interface LevelEditorModalProps {
  levels: CustomLevelData[];
  initialLevelId?: string | null;
  clearedIds?: string[];
  user?: User | null;
  knightTag?: string;
  onSignIn?: () => Promise<void>;
  onSaveLevels: (levels: CustomLevelData[]) => void;
  onPlayLevel: (level: CustomLevelData) => void;
  onPlayCommunity?: (row: CommunityLevelRow, decoded: CustomLevelData) => void;
  onCodeShared?: () => void;
  onClose: () => void;
}

const MAX_HISTORY = 30;

function cloneLevel(lvl: CustomLevelData): CustomLevelData {
  return {
    ...lvl,
    grid: [...lvl.grid],
    movingPlatforms: (lvl.movingPlatforms ?? []).map((m) => ({ ...m })),
  };
}

const THEME_SKY_BOTTOM: Record<number, string> = {
  0: '#9cd6e8',
  1: '#f2b880',
  2: '#505e9c',
  3: '#874259',
  4: '#a83424',
  5: '#78b8e0',
};

const THEME_HILL: Record<number, string> = {
  0: '#2d7a47',
  1: '#9c522b',
  2: '#323c6e',
  3: '#452236',
  4: '#2e1116',
  5: '#274f78',
};

export const LevelEditorModal: React.FC<LevelEditorModalProps> = ({
  levels,
  initialLevelId,
  clearedIds = [],
  user = null,
  knightTag = 'Ember Knight',
  onSignIn,
  onSaveLevels,
  onPlayLevel,
  onPlayCommunity,
  onCodeShared,
  onClose,
}) => {
  const clearedIdSet = useMemo(() => new Set(clearedIds), [clearedIds]);
  const initialLevel = useMemo(() => {
    if (initialLevelId) {
      const found = levels.find((l) => l.id === initialLevelId);
      if (found) return found;
    }
    return levels[0] ?? createStarterTemplate('walljump');
  }, [levels, initialLevelId]);

  const [draft, setDraft] = useState<CustomLevelData>(() => cloneLevel(initialLevel));
  const [past, setPast] = useState<CustomLevelData[]>([]);
  const [future, setFuture] = useState<CustomLevelData[]>([]);
  const [selectedTile, setSelectedTile] = useState<string>('#');
  const [notice, setNotice] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [showPlatforms, setShowPlatforms] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [galleryRows, setGalleryRows] = useState<CommunityLevelRow[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [gallerySort, setGallerySort] = useState<'popular' | 'newest'>('popular');
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryThemeFilter, setGalleryThemeFilter] = useState<number | 'all'>('all');
  const [galleryCreatorFilter, setGalleryCreatorFilter] = useState<string | null>(null);
  const [publishDiff, setPublishDiff] = useState<CommunityDifficulty>('normal');
  const [publishing, setPublishing] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [copied, setCopied] = useState(false);
  const paintingRef = useRef<'paint' | 'erase' | null>(null);
  const strokeSavedRef = useRef(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const flash = (text: string, kind: 'ok' | 'err' = 'ok') => {
    setNotice({ text, kind });
  };

  const pushHistory = useCallback((snapshot: CustomLevelData) => {
    setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), cloneLevel(snapshot)]);
    setFuture([]);
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [cloneLevel(draft), ...f.slice(0, MAX_HISTORY - 1)]);
      setDraft(cloneLevel(previous));
      return prev.slice(0, -1);
    });
  }, [draft]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneLevel(draft)]);
      setDraft(cloneLevel(next));
      return prev.slice(1);
    });
  }, [draft]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Live miniature pixel-art preview renderer
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const tilePx = 4;
    const w = draft.width * tilePx;
    const h = EDITOR_ROWS * tilePx;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const themeIdx = draft.themeIndex % EDITOR_THEMES.length;
    const theme = EDITOR_THEMES[themeIdx];
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.sky);
    grad.addColorStop(1, THEME_SKY_BOTTOM[themeIdx] ?? theme.sky);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle parallax hills
    ctx.fillStyle = THEME_HILL[themeIdx] ?? '#2c344d';
    for (let x = 0; x < draft.width; x += 6) {
      const hillH = 8 + ((x * 7 + themeIdx * 5) % 10);
      ctx.fillRect(x * tilePx, h - hillH, 8 * tilePx, hillH);
    }

    // Tiles
    for (let y = 0; y < EDITOR_ROWS; y++) {
      const row = draft.grid[y] ?? '';
      for (let x = 0; x < draft.width; x++) {
        const ch = row[x] ?? '.';
        if (ch === '.') continue;
        const px = x * tilePx;
        const py = y * tilePx;
        if (ch === 'T') {
          const glow = ctx.createRadialGradient(px + 2, py + 2, 1, px + 2, py + 2, 9);
          glow.addColorStop(0, 'rgba(255, 210, 90, 0.7)');
          glow.addColorStop(1, 'rgba(255, 130, 30, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(px - 7, py - 7, 18, 18);
          ctx.fillStyle = '#f79617';
          ctx.fillRect(px + 1, py + 1, 2, 3);
        } else if (ch === 'B' || ch === 'V') {
          ctx.fillStyle = ch === 'V' ? '#ff9f40' : '#d49a57';
          ctx.fillRect(px, py, tilePx, 2);
        } else if (ch === '^') {
          ctx.fillStyle = '#d8e0f2';
          ctx.fillRect(px + 1, py + 2, 2, 2);
        } else if (ch === 'o' || ch === 'g' || ch === 'h' || ch === 'A' || ch === 'F' || ch === 'R') {
          ctx.fillStyle = PALETTE_MAP[ch]?.color ?? '#fee761';
          ctx.fillRect(px + 1, py + 1, 2, 2);
        } else {
          ctx.fillStyle = PALETTE_MAP[ch]?.color ?? theme.ground;
          ctx.fillRect(px, py, tilePx, tilePx);
        }
      }
    }

    // Moving platforms and dashed travel tracks
    for (const mp of draft.movingPlatforms ?? []) {
      ctx.strokeStyle = 'rgba(100, 227, 255, 0.7)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo((mp.tx + mp.widthTiles * 0.5) * tilePx, (mp.ty + 0.5) * tilePx);
      ctx.lineTo((mp.endTx + mp.widthTiles * 0.5) * tilePx, (mp.endTy + 0.5) * tilePx);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#64e3ff';
      ctx.fillRect(mp.tx * tilePx, mp.ty * tilePx, mp.widthTiles * tilePx, 3);
    }
  }, [draft]);

  const applyTileAt = (x: number, y: number, tileChar: string) => {
    setDraft((prev) => {
      if (y < 0 || y >= EDITOR_ROWS || x < 0 || x >= prev.width) return prev;
      if (prev.grid[y][x] === tileChar) return prev;
      if (!strokeSavedRef.current) {
        pushHistory(prev);
        strokeSavedRef.current = true;
      }
      const nextGrid = [...prev.grid];
      if (tileChar === 'P' || tileChar === 'G') {
        for (let r = 0; r < EDITOR_ROWS; r++) {
          if (nextGrid[r].includes(tileChar)) {
            nextGrid[r] = nextGrid[r].replaceAll(tileChar, '.');
          }
        }
      }
      const row = nextGrid[y];
      nextGrid[y] = row.slice(0, x) + tileChar + row.slice(x + 1);
      return { ...prev, grid: nextGrid, updatedAt: Date.now() };
    });
  };

  const handleSave = (): CustomLevelData => {
    const clean: CustomLevelData = {
      ...cloneLevel(draft),
      name: draft.name.trim() || 'Untitled Stage',
      updatedAt: Date.now(),
    };
    const exists = levels.some((l) => l.id === clean.id);
    const updated = exists ? levels.map((l) => (l.id === clean.id ? clean : l)) : [clean, ...levels];
    onSaveLevels(updated);
    setDraft(clean);
    flash('Saved locally.');
    return clean;
  };

  const handlePlay = () => {
    const err = validateCustomLevel(draft);
    if (err) {
      flash(err, 'err');
      return;
    }
    const saved = handleSave();
    onPlayLevel(saved);
  };

  const handleNew = (template: 'gauntlet' | 'walljump' | 'boss') => {
    pushHistory(draft);
    const created = createStarterTemplate(template);
    setDraft(cloneLevel(created));
    flash(`Loaded ${created.name} template.`);
  };

  const handleDelete = (id: string) => {
    const remaining = levels.filter((l) => l.id !== id);
    onSaveLevels(remaining);
    if (draft.id === id) {
      pushHistory(draft);
      setDraft(cloneLevel(remaining[0] ?? createStarterTemplate('gauntlet')));
    }
    flash('Level deleted.');
  };

  const handleCopyCode = async () => {
    const code = encodeLevelCode(draft);
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onCodeShared?.();
      flash('EK2 share code copied!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setImportText(code);
      setShowImport(true);
      onCodeShared?.();
      flash('Copy the EK2 code below.');
    }
  };

  const handleImport = () => {
    const decoded = decodeLevelCode(importText);
    if (!decoded) {
      flash('Invalid level code. Codes start with EK2: or EK1:', 'err');
      return;
    }
    pushHistory(draft);
    const next = [decoded, ...levels];
    onSaveLevels(next);
    setDraft(cloneLevel(decoded));
    setImportText('');
    setShowImport(false);
    flash(`Imported "${decoded.name}"!`);
  };

  const loadGallery = useCallback(async () => {
    setGalleryLoading(true);
    try {
      const list = await fetchCommunityLevels();
      setGalleryRows(list);
    } catch {
      flash('Could not load community levels.', 'err');
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  const handleToggleGallery = () => {
    setShowGallery((prev) => {
      const next = !prev;
      if (next) void loadGallery();
      return next;
    });
  };

  const handlePublish = async () => {
    const err = validateCustomLevel(draft);
    if (err) {
      flash(err, 'err');
      return;
    }
    if (!user) {
      if (onSignIn) {
        try {
          await onSignIn();
        } catch {
          flash('Sign in with Google to publish stages.', 'err');
        }
      } else {
        flash('Sign in with Google to publish stages.', 'err');
      }
      return;
    }
    setPublishing(true);
    try {
      await publishCommunityLevel(user, knightTag, draft, publishDiff);
      onCodeShared?.();
      flash(`Published "${draft.name}" to gallery!`);
      setShowGallery(true);
      await loadGallery();
    } catch {
      flash('Failed to publish stage.', 'err');
    } finally {
      setPublishing(false);
    }
  };

  const handleLikeLevel = async (row: CommunityLevelRow) => {
    if (!user) {
      flash('Sign in with Google to like stages.', 'err');
      return;
    }
    if (likedIds.has(row.id)) return;
    setLikedIds((prev) => new Set(prev).add(row.id));
    setGalleryRows((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, likes: r.likes + 1 } : r)),
    );
    try {
      await likeCommunityLevel(user, row.id);
    } catch {
      flash('Could not save like.', 'err');
    }
  };

  const handlePlayCommunity = (row: CommunityLevelRow) => {
    const decoded = decodeLevelCode(row.code);
    if (!decoded) {
      flash('Could not decode level data.', 'err');
      return;
    }
    if (user) {
      setGalleryRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, plays: r.plays + 1 } : r)),
      );
      void incrementCommunityPlays(user, row.id);
    }
    const levelPayload = { ...decoded, name: row.name };
    if (onPlayCommunity) {
      onPlayCommunity(row, levelPayload);
    } else {
      onPlayLevel(levelPayload);
    }
  };

  const handleCloneCommunity = (row: CommunityLevelRow) => {
    const decoded = decodeLevelCode(row.code);
    if (!decoded) {
      flash('Could not decode level data.', 'err');
      return;
    }
    pushHistory(draft);
    const cloned = { ...decoded, id: `lvl_${Date.now()}_cln`, name: row.name };
    const next = [cloned, ...levels];
    onSaveLevels(next);
    setDraft(cloneLevel(cloned));
    setShowGallery(false);
    flash(`Cloned "${row.name}" into Forge!`);
  };

  const handleDeleteCommunity = async (row: CommunityLevelRow) => {
    if (!user || user.uid !== row.uid) return;
    try {
      await deleteCommunityLevel(user, row.id);
      setGalleryRows((prev) => prev.filter((r) => r.id !== row.id));
      flash(`Removed "${row.name}" from gallery.`);
    } catch {
      flash('Could not remove stage.', 'err');
    }
  };

  const creatorCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const row of galleryRows) {
      map[row.authorName] = (map[row.authorName] ?? 0) + 1;
    }
    return map;
  }, [galleryRows]);

  const sortedGallery = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    const filtered = galleryRows.filter((row) => {
      if (galleryThemeFilter !== 'all' && row.themeIndex !== galleryThemeFilter) return false;
      if (galleryCreatorFilter && row.authorName !== galleryCreatorFilter) return false;
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.authorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (gallerySort === 'popular') {
      filtered.sort((a, b) => b.likes - a.likes || b.plays - a.plays || b.createdAtMs - a.createdAtMs);
    } else {
      filtered.sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    return filtered;
  }, [galleryRows, gallerySort, gallerySearch, galleryThemeFilter, galleryCreatorFilter]);

  const markerCounts = useMemo(() => {
    let p = 0;
    let k = 0;
    let m = 0;
    let x = 0;
    let g = 0;
    for (const row of draft.grid) {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === 'P') p += 1;
        else if (ch === 'K') k += 1;
        else if (ch === 'M') m += 1;
        else if (ch === 'X') x += 1;
        else if (ch === 'G') g += 1;
      }
    }
    return { p, k, m, x, g };
  }, [draft.grid]);

  const themeBossName =
    (['Moss Titan', 'Canyon Brute', 'Astral Sentinel', 'Crown Golem', 'Ember Wyrm', 'Apex Frost Sovereign'] as const)[
      draft.themeIndex % 6
    ] ?? 'Crown Golem';

  const movingPlatforms = draft.movingPlatforms ?? [];

  const handleAddPlatform = () => {
    if (movingPlatforms.length >= 12) {
      flash('Maximum 12 moving platforms per stage.', 'err');
      return;
    }
    pushHistory(draft);
    const baseTx = Math.min(draft.width - 8, 8 + movingPlatforms.length * 4);
    const nextMp: CustomMovingPlatform = {
      tx: Math.max(1, baseTx),
      ty: 7,
      endTx: Math.min(draft.width - 3, Math.max(1, baseTx) + 6),
      endTy: 7,
      widthTiles: 2,
      speed: 0.85,
    };
    setDraft((p) => ({
      ...p,
      movingPlatforms: [...(p.movingPlatforms ?? []), nextMp],
      updatedAt: Date.now(),
    }));
    setShowPlatforms(true);
  };

  const handleUpdatePlatform = (index: number, patch: Partial<CustomMovingPlatform>) => {
    pushHistory(draft);
    setDraft((p) => {
      const list = [...(p.movingPlatforms ?? [])];
      if (!list[index]) return p;
      const merged = { ...list[index], ...patch };
      list[index] = {
        tx: Math.max(0, Math.min(p.width - 2, Math.round(merged.tx))),
        ty: Math.max(1, Math.min(10, Math.round(merged.ty))),
        endTx: Math.max(0, Math.min(p.width - 2, Math.round(merged.endTx))),
        endTy: Math.max(1, Math.min(10, Math.round(merged.endTy))),
        widthTiles: Math.max(1, Math.min(5, Math.round(merged.widthTiles))),
        speed: Math.max(0.3, Math.min(2.5, Number(merged.speed.toFixed(2)))),
      };
      return { ...p, movingPlatforms: list, updatedAt: Date.now() };
    });
  };

  const handleDeletePlatform = (index: number) => {
    pushHistory(draft);
    setDraft((p) => ({
      ...p,
      movingPlatforms: (p.movingPlatforms ?? []).filter((_, i) => i !== index),
      updatedAt: Date.now(),
    }));
  };

  const mpMarkers = useMemo(() => {
    const map = new Map<string, string>();
    movingPlatforms.forEach((mp, idx) => {
      map.set(`${mp.tx}_${mp.ty}`, `M${idx + 1}`);
      map.set(`${mp.endTx}_${mp.endTy}`, `E${idx + 1}`);
    });
    return map;
  }, [movingPlatforms]);

  const theme = EDITOR_THEMES[draft.themeIndex % EDITOR_THEMES.length];

  return (
    <div
      className="absolute inset-0 bg-[#121521]/98 flex flex-col p-2.5 sm:p-4 z-30 select-none"
      onMouseUp={() => {
        paintingRef.current = null;
        strokeSavedRef.current = false;
      }}
      onMouseLeave={() => {
        paintingRef.current = null;
        strokeSavedRef.current = false;
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#3a4466] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Hammer className="w-4 h-4 text-[#fee761] shrink-0" />
          <h2 className="font-pixel text-[11px] sm:text-xs text-[#fee761] truncate">
            Level Forge
          </h2>
          <input
            type="text"
            value={draft.name}
            maxLength={28}
            onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
            className="bg-[#181425] border border-[#3a4466] focus:border-[#fee761] outline-none px-2 py-0.5 text-[11px] text-[#f4f0e8] w-28 sm:w-44"
            aria-label="Level name"
          />
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            className="p-1 bg-[#2c344d] hover:bg-[#3a4466] disabled:opacity-40 border border-[#181425] text-[#f4f0e8] cursor-pointer disabled:cursor-default"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            className="p-1 bg-[#2c344d] hover:bg-[#3a4466] disabled:opacity-40 border border-[#181425] text-[#f4f0e8] cursor-pointer disabled:cursor-default"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handlePlay}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#3ca35a] hover:bg-[#52c472] border border-[#181425] font-pixel text-[9px] text-[#181425] cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>Play</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#2c344d] hover:bg-[#3a4466] border border-[#181425] text-[10px] text-[#f4f0e8] cursor-pointer"
            title="Save level"
          >
            <Save className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleToggleGallery}
            className={`inline-flex items-center gap-1 px-2 py-1 border text-[10px] cursor-pointer ${
              showGallery
                ? 'bg-[#1f4259] border-[#64e3ff] text-[#64e3ff]'
                : 'bg-[#2c344d] hover:bg-[#3a4466] border-[#181425] text-[#7ee072]'
            }`}
            title="Browse Community Level Gallery"
          >
            <Globe className="w-3 h-3" />
            <span className="hidden sm:inline">Gallery</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePublish()}
            disabled={publishing}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#2c344d] hover:bg-[#3a4466] disabled:opacity-50 border border-[#181425] text-[10px] text-[#ff9f40] cursor-pointer"
            title="Publish current stage to Community Gallery"
          >
            <CloudUpload className="w-3 h-3" />
            <span className="hidden md:inline">{publishing ? 'Publishing...' : 'Publish'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#2c344d] hover:bg-[#3a4466] border border-[#181425] text-[10px] text-[#fee761] cursor-pointer"
            title="Copy shareable EK2 level code"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#2c344d] hover:bg-[#3a4466] border border-[#181425] text-[10px] text-[#64e3ff] cursor-pointer"
            title="Import level code"
          >
            <Download className="w-3 h-3" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 bg-[#2c344d] hover:bg-[#9e2835] border border-[#181425] text-[#f4f0e8] cursor-pointer"
            aria-label="Close level editor"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Import Drawer */}
      {showImport && (
        <div className="mt-1.5 flex items-center gap-1.5 bg-[#181425] border border-[#3a4466] p-1.5 shrink-0">
          <input
            type="text"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste EK2: or EK1: level code"
            className="flex-1 min-w-0 bg-[#121521] border border-[#3a4466] focus:border-[#64e3ff] outline-none px-2 py-1 text-[10px] text-[#f4f0e8] font-mono"
          />
          <button
            type="button"
            onClick={handleImport}
            className="px-2.5 py-1 bg-[#64e3ff] text-[#181425] font-pixel text-[9px] border border-[#181425] cursor-pointer"
          >
            Load
          </button>
        </div>
      )}

      {/* Community Gallery Drawer */}
      {showGallery && (
        <div className="mt-1.5 p-2 bg-[#181425] border border-[#7ee072]/60 shrink-0 max-h-56 overflow-y-auto text-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-pixel text-[8px] text-[#7ee072]">Community Forge Gallery</span>
              <select
                value={gallerySort}
                onChange={(e) => setGallerySort(e.target.value as 'popular' | 'newest')}
                className="bg-[#121521] border border-[#3a4466] text-[#cbd2e1] px-1 py-0.5 text-[10px]"
              >
                <option value="popular">Popular</option>
                <option value="newest">Newest</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={publishDiff}
                onChange={(e) => setPublishDiff(e.target.value as CommunityDifficulty)}
                className="bg-[#121521] border border-[#3a4466] text-[#ff9f40] px-1 py-0.5 text-[10px]"
                aria-label="Publish difficulty tag"
              >
                <option value="easy">Tag: Easy</option>
                <option value="normal">Tag: Normal</option>
                <option value="hard">Tag: Hard</option>
              </select>
              <button
                type="button"
                onClick={() => void loadGallery()}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#20263a] hover:bg-[#2e3854] border border-[#3a4466] text-[#cbd2e1] cursor-pointer"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${galleryLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Search, Theme Filter & Creator Tag Reset */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            <div className="relative flex-1 min-w-[140px]">
              <Search className="w-3 h-3 text-[#6e7994] absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={gallerySearch}
                onChange={(e) => setGallerySearch(e.target.value)}
                placeholder="Search stages or creators..."
                className="w-full bg-[#121521] border border-[#3a4466] focus:border-[#7ee072] pl-5 pr-2 py-0.5 text-[10px] text-[#f3f0e6] placeholder:text-[#6e7994] outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setGalleryThemeFilter('all')}
                className={`px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                  galleryThemeFilter === 'all'
                    ? 'bg-[#7ee072] text-[#181425] border-[#7ee072] font-bold'
                    : 'bg-[#121521] text-[#9fa9c2] border-[#3a4466] hover:text-[#f3f0e6]'
                }`}
              >
                All
              </button>
              {EDITOR_THEMES.map((t) => (
                <button
                  key={t.index}
                  type="button"
                  onClick={() => setGalleryThemeFilter(t.index)}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                    galleryThemeFilter === t.index
                      ? 'bg-[#2f3959] text-[#fee761] border-[#fee761]'
                      : 'bg-[#121521] text-[#9fa9c2] border-[#3a4466] hover:text-[#f3f0e6]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 shrink-0"
                    style={{ backgroundColor: t.ground }}
                  />
                  <span>{t.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>
            {galleryCreatorFilter && (
              <button
                type="button"
                onClick={() => setGalleryCreatorFilter(null)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] bg-[#262f5c] text-[#64e3ff] border border-[#64e3ff]/60 cursor-pointer"
              >
                <span>Creator: {galleryCreatorFilter}</span>
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>

          {galleryLoading ? (
            <div className="py-3 text-center text-[#8c97b3]">Loading community stages...</div>
          ) : sortedGallery.length === 0 ? (
            <div className="py-3 text-center text-[#8c97b3]">
              {galleryRows.length === 0
                ? 'No published stages yet. Sign in and publish yours!'
                : 'No stages match your search or theme filter.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {sortedGallery.map((row) => {
                const th = EDITOR_THEMES[row.themeIndex % EDITOR_THEMES.length];
                const isMine = Boolean(user && user.uid === row.uid);
                const isCleared = clearedIdSet.has(row.id);
                const isStarred = likedIds.has(row.id);
                const createdCount = creatorCounts[row.authorName] ?? 1;
                const creatorTier = createdCount >= 3 ? 'Veteran' : createdCount >= 2 ? 'Builder' : 'Creator';
                return (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between gap-2 bg-[#121521] border px-2 py-1.5 ${
                      isCleared ? 'border-[#7ee072]/60' : 'border-[#3a4466]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 shrink-0 border border-black/40"
                          style={{ backgroundColor: th.ground }}
                        />
                        <span className="font-semibold text-[#f3f0e6] truncate">{row.name}</span>
                        {isCleared && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1 py-0 bg-[#173022] border border-[#7ee072]/70 text-[#7ee072] text-[8px] font-pixel shrink-0"
                            title="Cleared"
                          >
                            <Check className="w-2.5 h-2.5" />
                            <span>Cleared</span>
                          </span>
                        )}
                        <span
                          className={`text-[9px] uppercase shrink-0 ${
                            row.difficulty === 'hard'
                              ? 'text-[#ff6e4a]'
                              : row.difficulty === 'easy'
                                ? 'text-[#7ee072]'
                                : 'text-[#fee761]'
                          }`}
                        >
                          {row.difficulty}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[9px] text-[#8c97b3]">
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryCreatorFilter((curr) =>
                              curr === row.authorName ? null : row.authorName,
                            )
                          }
                          title={`Filter levels by ${row.authorName} (${createdCount} published)`}
                          className="inline-flex items-center gap-1 px-1 py-0 bg-[#1a2030] hover:bg-[#262f5c] border border-[#64e3ff]/40 text-[#64e3ff] cursor-pointer"
                        >
                          <span>{creatorTier}</span>
                          <span className="text-[#f3f0e6]">{row.authorName}</span>
                        </button>
                        <span>· {th.name.split(' ')[0]} ·</span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums" title="Total plays">
                          <Play className="w-2.5 h-2.5 text-[#9fa9c2]" />
                          <span>{row.plays}</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleLikeLevel(row)}
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 border cursor-pointer tabular-nums ${
                          isStarred
                            ? 'bg-[#382f12] border-[#fee761] text-[#fee761]'
                            : 'bg-[#181425] border-[#3a4466] text-[#cbd2e1] hover:text-[#fee761]'
                        }`}
                        title="Star level"
                      >
                        <Star className="w-2.5 h-2.5" fill={isStarred ? '#fee761' : 'none'} />
                        <span>{row.likes}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloneCommunity(row)}
                        className="px-1.5 py-0.5 bg-[#20263a] hover:bg-[#2e3854] border border-[#3a4466] text-[#64e3ff] cursor-pointer"
                        title="Clone into Forge"
                      >
                        Clone
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayCommunity(row)}
                        className="px-1.5 py-0.5 bg-[#3ca35a] hover:bg-[#52c472] border border-[#181425] text-[#181425] font-bold cursor-pointer"
                      >
                        Play
                      </button>
                      {isMine && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCommunity(row)}
                          className="p-0.5 text-[#9fa9c2] hover:text-[#ff5e3a] cursor-pointer"
                          aria-label={`Remove ${row.name}`}
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Controls Bar */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10px] shrink-0">
        <div className="flex flex-wrap items-center gap-1">
          <select
            value={draft.themeIndex}
            onChange={(e) => {
              pushHistory(draft);
              setDraft((p) => ({ ...p, themeIndex: Number(e.target.value) }));
            }}
            className="bg-[#181425] border border-[#3a4466] text-[#f4f0e8] px-1.5 py-0.5 text-[10px]"
            aria-label="Biome theme"
          >
            {EDITOR_THEMES.map((t) => (
              <option key={t.index} value={t.index}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={draft.width}
            onChange={(e) => {
              pushHistory(draft);
              setDraft((p) => resizeLevelWidth(p, Number(e.target.value) as EditorWidth));
            }}
            className="bg-[#181425] border border-[#3a4466] text-[#f4f0e8] px-1.5 py-0.5 text-[10px]"
            aria-label="Stage width"
          >
            <option value={32}>32 tiles</option>
            <option value={48}>48 tiles</option>
            <option value={64}>64 tiles</option>
          </select>
          <button
            type="button"
            onClick={() => setShowPlatforms((v) => !v)}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 border cursor-pointer ${
              showPlatforms
                ? 'bg-[#1f4259] border-[#64e3ff] text-[#64e3ff]'
                : 'bg-[#20263a] hover:bg-[#2e3854] border-[#3a4466] text-[#64e3ff]'
            }`}
          >
            <MoveHorizontal className="w-3 h-3" />
            <span>Platforms ({movingPlatforms.length})</span>
          </button>
          <button
            type="button"
            onClick={() => handleNew('walljump')}
            className="px-1.5 py-0.5 bg-[#20263a] hover:bg-[#2e3854] border border-[#3a4466] text-[#d8e0f2] cursor-pointer"
          >
            + Wall-Jump
          </button>
          <button
            type="button"
            onClick={() => handleNew('gauntlet')}
            className="px-1.5 py-0.5 bg-[#20263a] hover:bg-[#2e3854] border border-[#3a4466] text-[#d8e0f2] cursor-pointer"
          >
            + Gauntlet
          </button>
          <button
            type="button"
            onClick={() => handleNew('boss')}
            className="px-1.5 py-0.5 bg-[#20263a] hover:bg-[#2e3854] border border-[#3a4466] text-[#d8e0f2] cursor-pointer"
          >
            + Boss Arena
          </button>
        </div>

        {notice && (
          <span
            className={`px-2 py-0.5 border text-[10px] ${
              notice.kind === 'err'
                ? 'bg-[#4f161d] border-[#ff5e3a] text-[#ffd4c7]'
                : 'bg-[#1a3324] border-[#3ca35a] text-[#a7f070]'
            }`}
          >
            {notice.text}
          </span>
        )}
      </div>

      {/* Moving Platforms Drawer */}
      {showPlatforms && (
        <div className="mt-1.5 p-2 bg-[#181425] border border-[#64e3ff]/60 shrink-0 max-h-28 overflow-y-auto text-[10px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-pixel text-[8px] text-[#64e3ff]">
              Moving Platforms (Cyan M=Start, E=End)
            </span>
            <button
              type="button"
              onClick={handleAddPlatform}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#1f4259] hover:bg-[#285a7a] border border-[#64e3ff] text-[#fffdf7] cursor-pointer"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>Add</span>
            </button>
          </div>
          {movingPlatforms.length === 0 ? (
            <div className="text-[#8c97b3]">No moving platforms yet. Click Add to place one.</div>
          ) : (
            <div className="space-y-1">
              {movingPlatforms.map((mp, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-1.5 bg-[#121521] border border-[#3a4466] px-2 py-1">
                  <span className="font-pixel text-[8px] text-[#64e3ff] w-6">#{idx + 1}</span>
                  <label className="inline-flex items-center gap-1 text-[#9fa9c2]">
                    X
                    <input
                      type="number"
                      min={0}
                      max={draft.width - 2}
                      value={mp.tx}
                      onChange={(e) => handleUpdatePlatform(idx, { tx: Number(e.target.value) })}
                      className="w-10 bg-[#181425] border border-[#3a4466] text-[#f3f0e6] px-1"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1 text-[#9fa9c2]">
                    Y
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={mp.ty}
                      onChange={(e) => handleUpdatePlatform(idx, { ty: Number(e.target.value) })}
                      className="w-10 bg-[#181425] border border-[#3a4466] text-[#f3f0e6] px-1"
                    />
                  </label>
                  <span className="text-[#6e7994]">→</span>
                  <label className="inline-flex items-center gap-1 text-[#9fa9c2]">
                    X2
                    <input
                      type="number"
                      min={0}
                      max={draft.width - 2}
                      value={mp.endTx}
                      onChange={(e) => handleUpdatePlatform(idx, { endTx: Number(e.target.value) })}
                      className="w-10 bg-[#181425] border border-[#3a4466] text-[#f3f0e6] px-1"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1 text-[#9fa9c2]">
                    Y2
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={mp.endTy}
                      onChange={(e) => handleUpdatePlatform(idx, { endTy: Number(e.target.value) })}
                      className="w-10 bg-[#181425] border border-[#3a4466] text-[#f3f0e6] px-1"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1 text-[#9fa9c2]">
                    W
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={mp.widthTiles}
                      onChange={(e) => handleUpdatePlatform(idx, { widthTiles: Number(e.target.value) })}
                      className="w-9 bg-[#181425] border border-[#3a4466] text-[#f3f0e6] px-1"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1 text-[#9fa9c2]">
                    Spd
                    <input
                      type="number"
                      step={0.1}
                      min={0.3}
                      max={2.5}
                      value={mp.speed}
                      onChange={(e) => handleUpdatePlatform(idx, { speed: Number(e.target.value) })}
                      className="w-11 bg-[#181425] border border-[#3a4466] text-[#f3f0e6] px-1"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDeletePlatform(idx)}
                    className="ml-auto text-[#9fa9c2] hover:text-[#ff5e3a] cursor-pointer"
                    aria-label={`Delete platform ${idx + 1}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Pixel Preview Strip */}
      <div className="mt-1.5 flex items-center gap-2 bg-[#181425] border border-[#3a4466] px-2 py-1 shrink-0 overflow-x-auto">
        <span className="font-pixel text-[8px] text-[#9fa9c2] shrink-0">Preview</span>
        <canvas
          ref={previewCanvasRef}
          className="h-10 sm:h-12 w-auto pixelated border border-[#3a4466]/80 shrink-0"
        />
      </div>

      {/* Main Editor Grid */}
      <div
        className="mt-1.5 flex-1 min-h-0 overflow-auto border-2 border-[#3a4466]"
        style={{ backgroundColor: theme.sky }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className="inline-grid p-1 gap-px"
          style={{
            gridTemplateColumns: `repeat(${draft.width}, 18px)`,
            gridTemplateRows: `repeat(${EDITOR_ROWS}, 18px)`,
          }}
        >
          {draft.grid.map((row, y) =>
            row.split('').map((ch, x) => {
              const def = PALETTE_MAP[ch] ?? PALETTE_MAP['.'];
              const isEmpty = ch === '.';
              const mpMarker = mpMarkers.get(`${x}_${y}`);
              return (
                <button
                  key={`${x}_${y}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    strokeSavedRef.current = false;
                    if (e.button === 2) {
                      paintingRef.current = 'erase';
                      applyTileAt(x, y, '.');
                    } else {
                      paintingRef.current = 'paint';
                      applyTileAt(x, y, selectedTile);
                    }
                  }}
                  onMouseEnter={() => {
                    if (paintingRef.current === 'paint') {
                      applyTileAt(x, y, selectedTile);
                    } else if (paintingRef.current === 'erase') {
                      applyTileAt(x, y, '.');
                    }
                  }}
                  className={`w-[18px] h-[18px] flex items-center justify-center font-mono text-[9px] font-bold leading-none cursor-crosshair transition-none ${
                    mpMarker ? 'ring-1 ring-inset ring-[#64e3ff]' : ''
                  }`}
                  style={{
                    backgroundColor: isEmpty
                      ? mpMarker
                        ? 'rgba(31,66,89,0.72)'
                        : 'rgba(24,20,37,0.38)'
                      : def.color,
                    color: mpMarker ? '#64e3ff' : isEmpty ? 'rgba(255,255,255,0.16)' : def.textColor,
                  }}
                  title={`${def.label} (${x},${y})${mpMarker ? ` · Platform ${mpMarker}` : ''}`}
                >
                  {isEmpty ? (mpMarker ?? '') : def.short}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Quick-Place Bosses, Checkpoints & Key Objectives */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[9px] shrink-0 bg-[#181425] border border-[#3a4466] px-2 py-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-pixel text-[8px] text-[#9fa9c2] mr-1">Key Markers:</span>
          {(
            [
              { ch: 'P', label: `Spawn (${markerCounts.p})`, accent: '#64e3ff' },
              { ch: 'K', label: `Checkpoint (${markerCounts.k})`, accent: '#38b764' },
              { ch: 'M', label: `Guardian (${markerCounts.m})`, accent: '#ffbe0b' },
              { ch: 'X', label: `Boss: ${themeBossName} (${markerCounts.x})`, accent: '#ff6e4a' },
              { ch: 'G', label: `Goal (${markerCounts.g})`, accent: '#fee761' },
            ] as const
          ).map((item) => (
            <button
              key={item.ch}
              type="button"
              onClick={() => setSelectedTile(item.ch)}
              className={`px-1.5 py-0.5 border cursor-pointer ${
                selectedTile === item.ch
                  ? 'bg-[#2f3959] text-[#fffdf7]'
                  : 'bg-[#121521] text-[#cbd2e1] hover:bg-[#1e2436]'
              }`}
              style={{ borderColor: selectedTile === item.ch ? item.accent : `${item.accent}66` }}
            >
              <span className="font-mono font-bold mr-1" style={{ color: item.accent }}>
                {item.ch}
              </span>
              {item.label}
            </button>
          ))}
        </div>
        <span className="text-[#8c97b3] hidden lg:inline">
          Click grid to place · Theme boss auto-matches biome
        </span>
      </div>

      {/* Tile Palette */}
      <div className="mt-1.5 flex flex-wrap items-center gap-1 shrink-0">
        {PALETTE_TILES.map((t) => {
          const active = selectedTile === t.char;
          return (
            <button
              key={t.char}
              type="button"
              onClick={() => setSelectedTile(t.char)}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                active
                  ? 'border-[#fee761] bg-[#2f3959] text-[#fee761]'
                  : 'border-[#3a4466] bg-[#181425] text-[#c7d0e5] hover:border-[#64e3ff]'
              }`}
              title={t.label}
            >
              <span
                className="w-3 h-3 inline-flex items-center justify-center font-mono text-[9px] font-bold border border-black/40"
                style={{ backgroundColor: t.color, color: t.textColor }}
              >
                {t.short}
              </span>
              <span className="hidden md:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Saved Library Strip */}
      <div className="mt-1.5 pt-1.5 border-t border-[#3a4466] flex items-center gap-1.5 overflow-x-auto shrink-0">
        <span className="font-pixel text-[8px] text-[#9fa9c2] shrink-0">Saved:</span>
        {levels.length === 0 ? (
          <span className="text-[10px] text-[#66718c]">No saved levels yet.</span>
        ) : (
          levels.map((lvl) => {
            const active = lvl.id === draft.id;
            return (
              <div
                key={lvl.id}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 border text-[10px] shrink-0 ${
                  active
                    ? 'bg-[#2a334e] border-[#fee761] text-[#fee761]'
                    : 'bg-[#181425] border-[#3a4466] text-[#c7d0e5]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    pushHistory(draft);
                    setDraft(cloneLevel(lvl));
                    flash(`Editing "${lvl.name}"`);
                  }}
                  className="cursor-pointer truncate max-w-[110px]"
                >
                  {lvl.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(lvl.id)}
                  className="text-[#9fa9c2] hover:text-[#ff5e3a] cursor-pointer"
                  aria-label={`Delete ${lvl.name}`}
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })
        )}
        <button
          type="button"
          onClick={() => handleNew('gauntlet')}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#20263a] hover:bg-[#2e3854] border border-[#3a4466] text-[10px] text-[#7ee072] shrink-0 cursor-pointer"
        >
          <Plus className="w-2.5 h-2.5" />
          <span>New</span>
        </button>
      </div>
    </div>
  );
};
