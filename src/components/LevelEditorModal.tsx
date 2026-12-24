import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Hammer,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomLevelData,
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
  onSaveLevels: (levels: CustomLevelData[]) => void;
  onPlayLevel: (level: CustomLevelData) => void;
  onClose: () => void;
}

export const LevelEditorModal: React.FC<LevelEditorModalProps> = ({
  levels,
  initialLevelId,
  onSaveLevels,
  onPlayLevel,
  onClose,
}) => {
  const initialLevel = useMemo(() => {
    if (initialLevelId) {
      const found = levels.find((l) => l.id === initialLevelId);
      if (found) return found;
    }
    return levels[0] ?? createStarterTemplate('walljump');
  }, [levels, initialLevelId]);

  const [draft, setDraft] = useState<CustomLevelData>(() => ({
    ...initialLevel,
    grid: [...initialLevel.grid],
  }));
  const [selectedTile, setSelectedTile] = useState<string>('#');
  const [notice, setNotice] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [copied, setCopied] = useState(false);
  const paintingRef = useRef<'paint' | 'erase' | null>(null);

  const flash = (text: string, kind: 'ok' | 'err' = 'ok') => {
    setNotice({ text, kind });
  };

  const applyTileAt = (x: number, y: number, tileChar: string) => {
    setDraft((prev) => {
      if (y < 0 || y >= EDITOR_ROWS || x < 0 || x >= prev.width) return prev;
      if (prev.grid[y][x] === tileChar) return prev;
      const nextGrid = [...prev.grid];
      // Enforce single Spawn (P) and Goal (G) for clean level behavior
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
      ...draft,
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
    const created = createStarterTemplate(template);
    setDraft(created);
    flash(`Loaded ${created.name} template.`);
  };

  const handleDelete = (id: string) => {
    const remaining = levels.filter((l) => l.id !== id);
    onSaveLevels(remaining);
    if (draft.id === id) {
      setDraft(remaining[0] ?? createStarterTemplate('gauntlet'));
    }
    flash('Level deleted.');
  };

  const handleCopyCode = async () => {
    const code = encodeLevelCode(draft);
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      flash('Share code copied!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setImportText(code);
      setShowImport(true);
      flash('Copy the EK1 code below.');
    }
  };

  const handleImport = () => {
    const decoded = decodeLevelCode(importText);
    if (!decoded) {
      flash('Invalid level code. Codes start with EK1:', 'err');
      return;
    }
    const next = [decoded, ...levels];
    onSaveLevels(next);
    setDraft(decoded);
    setImportText('');
    setShowImport(false);
    flash(`Imported "${decoded.name}"!`);
  };

  const theme = EDITOR_THEMES[draft.themeIndex % EDITOR_THEMES.length];

  return (
    <div
      className="absolute inset-0 bg-[#121521]/98 flex flex-col p-2.5 sm:p-4 z-30 select-none"
      onMouseUp={() => {
        paintingRef.current = null;
      }}
      onMouseLeave={() => {
        paintingRef.current = null;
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
            className="bg-[#181425] border border-[#3a4466] focus:border-[#fee761] outline-none px-2 py-0.5 text-[11px] text-[#f4f0e8] w-32 sm:w-44"
            aria-label="Level name"
          />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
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
            onClick={() => void handleCopyCode()}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#2c344d] hover:bg-[#3a4466] border border-[#181425] text-[10px] text-[#fee761] cursor-pointer"
            title="Copy shareable level code"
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
        <div className="mt-2 flex items-center gap-1.5 bg-[#181425] border border-[#3a4466] p-1.5 shrink-0">
          <input
            type="text"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste EK1:... level code"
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

      {/* Controls Bar */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={draft.themeIndex}
            onChange={(e) => setDraft((p) => ({ ...p, themeIndex: Number(e.target.value) }))}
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
            onChange={(e) => setDraft((p) => resizeLevelWidth(p, Number(e.target.value) as EditorWidth))}
            className="bg-[#181425] border border-[#3a4466] text-[#f4f0e8] px-1.5 py-0.5 text-[10px]"
            aria-label="Stage width"
          >
            <option value={32}>32 tiles</option>
            <option value={48}>48 tiles</option>
            <option value={64}>64 tiles</option>
          </select>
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

      {/* Main Editor Grid */}
      <div
        className="mt-2 flex-1 min-h-0 overflow-auto border-2 border-[#3a4466]"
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
              return (
                <button
                  key={`${x}_${y}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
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
                  className="w-[18px] h-[18px] flex items-center justify-center font-mono text-[10px] font-bold leading-none cursor-crosshair transition-none"
                  style={{
                    backgroundColor: isEmpty ? 'rgba(24,20,37,0.38)' : def.color,
                    color: isEmpty ? 'rgba(255,255,255,0.16)' : def.textColor,
                  }}
                  title={`${def.label} (${x},${y})`}
                >
                  {isEmpty ? '' : def.short}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Tile Palette */}
      <div className="mt-2 flex flex-wrap items-center gap-1 shrink-0">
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
      <div className="mt-2 pt-1.5 border-t border-[#3a4466] flex items-center gap-1.5 overflow-x-auto shrink-0">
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
                    setDraft({ ...lvl, grid: [...lvl.grid] });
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
