import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Flame,
  Hammer,
  Map,
  Shield,
  Shirt,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  CAMPFIRE_UPGRADES,
  LYRA_LORE_TIPS,
  MetaUpgrades,
} from '../game/campfire';
import {
  ARMOR_PALETTES,
  ArmorPaletteId,
  getHeroPreviewDataUrl,
  isArmorUnlocked,
} from '../game/sprites';
import { sound } from '../game/audio';

type CampfireNpc = 'bram' | 'lyra' | 'cinder' | 'wardrobe';

interface CampfireHubModalProps {
  emberShards: number;
  upgrades: MetaUpgrades;
  highScore: number;
  bestEndlessFloor: number;
  unlockedBadges: number;
  totalBadges: number;
  unlockedBadgeMap: Record<string, string>;
  selectedArmor: ArmorPaletteId;
  purchasedSkins: string[];
  onSelectArmor: (id: ArmorPaletteId) => void;
  onBuySkin: (id: ArmorPaletteId, cost: number) => void;
  onBuyUpgrade: (key: keyof MetaUpgrades, cost: number) => void;
  onOpenStages: () => void;
  onOpenPractice: () => void;
  onOpenEditor: () => void;
  onOpenCodex?: () => void;
  onPlayDaily: () => void;
  onClose: () => void;
}

const CampfireBackdrop: React.FC<{
  activeNpc: CampfireNpc;
  selectedArmor: ArmorPaletteId;
}> = ({ activeNpc, selectedArmor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = getHeroPreviewDataUrl(selectedArmor);
    heroImgRef.current = img;
  }, [selectedArmor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 320;
    const H = 88;
    let raf = 0;
    const start = performance.now();

    const sparks = Array.from({ length: 18 }, (_, i) => ({
      x: 160 + ((i * 19) % 18) - 9,
      y: 66 - ((i * 13) % 44),
      phase: i * 1.1,
      speed: 14 + (i % 4) * 5,
    }));

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.imageSmoothingEnabled = false;

      // Dusk sky gradient bands
      ctx.fillStyle = '#121526';
      ctx.fillRect(0, 0, W, 28);
      ctx.fillStyle = '#1c213d';
      ctx.fillRect(0, 28, W, 22);
      ctx.fillStyle = '#2d233c';
      ctx.fillRect(0, 50, W, 20);

      // Stars
      for (let i = 0; i < 28; i++) {
        const sx = (i * 53 + 11) % W;
        const sy = (i * 29 + 5) % 42;
        const tw = Math.sin(t * 2.5 + i * 1.7) > 0.25 ? '#f3f0e6' : '#6e7994';
        ctx.fillStyle = tw;
        ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
      }

      // Distant pines silhouette
      ctx.fillStyle = '#161b29';
      for (let i = 0; i < 16; i++) {
        const px = i * 22 - 4;
        const ph = 18 + ((i * 7) % 16);
        ctx.fillRect(px + 6, 70 - ph, 4, ph);
        ctx.fillRect(px + 3, 70 - ph + 5, 10, ph - 5);
        ctx.fillRect(px + 1, 70 - ph + 11, 14, ph - 11);
      }

      // Ground
      ctx.fillStyle = '#203025';
      ctx.fillRect(0, 70, W, 6);
      ctx.fillStyle = '#151c20';
      ctx.fillRect(0, 76, W, 12);

      // Warm radial firelight halo (stepped pixel bands)
      const flick = Math.sin(t * 14) * 2 + Math.cos(t * 9) * 1.5;
      ctx.fillStyle = 'rgba(255, 130, 50, 0.12)';
      ctx.fillRect(102, 34, 116, 46);
      ctx.fillStyle = 'rgba(255, 165, 60, 0.16)';
      ctx.fillRect(124, 42, 72, 34);
      ctx.fillStyle = 'rgba(254, 231, 97, 0.16)';
      ctx.fillRect(142, 50, 36, 22);

      // Logs
      ctx.fillStyle = '#5c3824';
      ctx.fillRect(148, 68, 24, 4);
      ctx.fillStyle = '#3b2215';
      ctx.fillRect(150, 67, 20, 2);

      // Campfire animated pixel flames
      const fh = Math.round(14 + flick);
      ctx.fillStyle = '#e0523d';
      ctx.fillRect(152, 68 - fh, 16, fh);
      ctx.fillRect(154, 65 - fh, 12, 4);
      ctx.fillStyle = '#ff9f40';
      ctx.fillRect(154, 68 - Math.round(fh * 0.78), 12, Math.round(fh * 0.78));
      ctx.fillRect(156, 66 - Math.round(fh * 0.85), 8, 4);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(157, 68 - Math.round(fh * 0.5), 6, Math.round(fh * 0.5));
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(158, 68 - Math.round(fh * 0.25), 4, Math.round(fh * 0.25));

      // Rising ember sparks
      for (const s of sparks) {
        const py = 66 - (((t * s.speed + s.phase * 12) % 48));
        const px = s.x + Math.sin(t * 3 + s.phase) * 5;
        ctx.fillStyle = py < 35 ? '#e0523d' : py < 50 ? '#ff9f40' : '#fee761';
        ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
      }

      // Draw 3 cozy pixel NPCs around the campfire
      const bob = (offset: number) => (Math.sin(t * 3.2 + offset) > 0.3 ? -1 : 0);

      // Bram (Blacksmith) left
      const bx = 98;
      const by = 52 + bob(0);
      if (activeNpc === 'bram') {
        ctx.fillStyle = 'rgba(254, 231, 97, 0.28)';
        ctx.fillRect(bx - 3, by - 3, 18, 22);
      }
      ctx.fillStyle = '#3d2c28';
      ctx.fillRect(bx + 1, by + 2, 10, 14);
      ctx.fillStyle = '#e09e75';
      ctx.fillRect(bx + 2, by + 3, 8, 6);
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(bx + 1, by + 7, 10, 4); // beard
      ctx.fillStyle = '#b85d3b';
      ctx.fillRect(bx, by + 11, 12, 7); // apron
      ctx.fillStyle = '#9fa9c2';
      ctx.fillRect(bx - 4, by + 6, 4, 3); // hammer head
      ctx.fillStyle = '#7a5136';
      ctx.fillRect(bx - 3, by + 9, 2, 8);

      // Lyra (Sage) mid-right
      const lx = 204;
      const ly = 51 + bob(1.5);
      if (activeNpc === 'lyra') {
        ctx.fillStyle = 'rgba(100, 227, 255, 0.28)';
        ctx.fillRect(lx - 3, ly - 3, 18, 23);
      }
      ctx.fillStyle = '#262f5c';
      ctx.fillRect(lx + 1, ly + 1, 10, 18); // cloak
      ctx.fillStyle = '#64e3ff';
      ctx.fillRect(lx + 2, ly + 1, 8, 2); // hood trim
      ctx.fillStyle = '#e8c2a5';
      ctx.fillRect(lx + 3, ly + 4, 6, 5);
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(lx + 4, ly + 6, 1, 1);
      ctx.fillRect(lx + 7, ly + 6, 1, 1);
      ctx.fillStyle = '#7ce8ff';
      ctx.fillRect(lx + 12, ly + 2 + bob(2.2), 2, 2); // lantern orb
      ctx.fillStyle = '#7a5136';
      ctx.fillRect(lx + 12, ly + 4, 1, 14);

      // Cinder (Cartographer) far-right
      const cx = 248;
      const cy = 53 + bob(3.0);
      if (activeNpc === 'cinder') {
        ctx.fillStyle = 'rgba(126, 224, 114, 0.28)';
        ctx.fillRect(cx - 3, cy - 3, 18, 21);
      }
      ctx.fillStyle = '#2e6e48';
      ctx.fillRect(cx + 1, cy + 4, 10, 13);
      ctx.fillStyle = '#7ee072';
      ctx.fillRect(cx + 1, cy + 1, 10, 4); // hat
      ctx.fillStyle = '#fee761';
      ctx.fillRect(cx - 1, cy + 4, 14, 1);
      ctx.fillStyle = '#f0c4a3';
      ctx.fillRect(cx + 3, cy + 5, 6, 4);
      ctx.fillStyle = '#f4f0e8';
      ctx.fillRect(cx + 10, cy + 9, 4, 5); // scroll

      // Player Knight sitting/standing by the fire wearing the equipped skin & fluttering cape
      const skinDef = ARMOR_PALETTES.find((p) => p.id === selectedArmor) ?? ARMOR_PALETTES[0];
      const kx = 128;
      const ky = 54 + bob(0.7);
      if (activeNpc === 'wardrobe') {
        ctx.fillStyle = 'rgba(166, 140, 255, 0.3)';
        ctx.fillRect(kx - 4, ky - 3, 22, 21);
      }
      // Billowing pixel cape behind the knight
      for (let seg = 0; seg < 4; seg++) {
        const wave = Math.round(Math.sin(t * 5.5 + seg * 0.7) * (seg >= 2 ? 1 : 0));
        ctx.fillStyle = seg === 0 ? skinDef.swatch[2] : skinDef.swatch[0];
        ctx.fillRect(kx - 1 - seg, ky + 7 + seg * 2 + wave, 3 + (seg === 3 ? 1 : 0), 2);
      }
      if (heroImgRef.current && heroImgRef.current.complete) {
        ctx.drawImage(heroImgRef.current, kx, ky);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [activeNpc, selectedArmor]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={88}
      className="w-full h-[108px] sm:h-[132px] pixelated border-2 border-[#f3f0e6]/40 bg-[#121526] block"
    />
  );
};

export const CampfireHubModal: React.FC<CampfireHubModalProps> = ({
  emberShards,
  upgrades,
  highScore,
  bestEndlessFloor,
  unlockedBadges,
  totalBadges,
  unlockedBadgeMap,
  selectedArmor,
  purchasedSkins,
  onSelectArmor,
  onBuySkin,
  onBuyUpgrade,
  onOpenStages,
  onOpenPractice,
  onOpenEditor,
  onOpenCodex,
  onPlayDaily,
  onClose,
}) => {
  const [npc, setNpc] = useState<CampfireNpc>('bram');
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    sound.startCampfireMusic();
    return () => {
      sound.stopCampfireMusic();
    };
  }, []);

  const visibleUpgrades = CAMPFIRE_UPGRADES.filter((u) => u.npc === npc);

  return (
    <div className="absolute inset-0 bg-[#121622]/96 flex flex-col p-3 sm:p-5 z-25 overflow-y-auto">
      <div className="w-full max-w-[760px] mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Flame className="w-5 h-5 text-[#ff9f40] shrink-0" />
            <h2 className="font-pixel text-sm sm:text-base text-[#fee761] truncate">
              Campfire Hub
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1e2436] border border-[#ff9f40]/70 font-pixel text-[10px] text-[#ff9f40] tabular-nums">
              <Flame className="w-3 h-3" />
              <span>{emberShards} Shards</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Campfire Hub"
              className="p-1.5 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Animated Pixel Campfire Scene */}
        <CampfireBackdrop activeNpc={npc} selectedArmor={selectedArmor} />

        {/* NPC & Wardrobe Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setNpc('bram')}
            className={`p-2 text-left border-2 transition-colors ${
              npc === 'bram'
                ? 'bg-[#2a2333] border-[#fee761] text-[#fee761]'
                : 'bg-[#1a2030] border-[#f3f0e6]/20 text-[#cbd2e1] hover:border-[#f3f0e6]/45'
            }`}
          >
            <div className="flex items-center gap-1.5 font-pixel text-[9px] sm:text-[10px]">
              <Hammer className="w-3.5 h-3.5 shrink-0" />
              <span>Bram</span>
            </div>
            <div className="mt-0.5 text-[10px] text-[#9fa9c2]">Blacksmith</div>
          </button>

          <button
            type="button"
            onClick={() => setNpc('lyra')}
            className={`p-2 text-left border-2 transition-colors ${
              npc === 'lyra'
                ? 'bg-[#1f2940] border-[#64e3ff] text-[#64e3ff]'
                : 'bg-[#1a2030] border-[#f3f0e6]/20 text-[#cbd2e1] hover:border-[#f3f0e6]/45'
            }`}
          >
            <div className="flex items-center gap-1.5 font-pixel text-[9px] sm:text-[10px]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Lyra</span>
            </div>
            <div className="mt-0.5 text-[10px] text-[#9fa9c2]">Sage</div>
          </button>

          <button
            type="button"
            onClick={() => setNpc('cinder')}
            className={`p-2 text-left border-2 transition-colors ${
              npc === 'cinder'
                ? 'bg-[#1d2e29] border-[#7ee072] text-[#7ee072]'
                : 'bg-[#1a2030] border-[#f3f0e6]/20 text-[#cbd2e1] hover:border-[#f3f0e6]/45'
            }`}
          >
            <div className="flex items-center gap-1.5 font-pixel text-[9px] sm:text-[10px]">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Cinder</span>
            </div>
            <div className="mt-0.5 text-[10px] text-[#9fa9c2]">Cartographer</div>
          </button>

          <button
            type="button"
            onClick={() => setNpc('wardrobe')}
            className={`p-2 text-left border-2 transition-colors ${
              npc === 'wardrobe'
                ? 'bg-[#262040] border-[#a68cff] text-[#c7b8ff]'
                : 'bg-[#1a2030] border-[#f3f0e6]/20 text-[#cbd2e1] hover:border-[#f3f0e6]/45'
            }`}
          >
            <div className="flex items-center gap-1.5 font-pixel text-[9px] sm:text-[10px]">
              <Shirt className="w-3.5 h-3.5 shrink-0" />
              <span>Wardrobe</span>
            </div>
            <div className="mt-0.5 text-[10px] text-[#9fa9c2]">Skins & Capes</div>
          </button>
        </div>

        {/* NPC Dialogue & Content */}
        {npc === 'bram' && (
          <div className="bg-[#1a2030] border-2 border-[#f3f0e6]/30 p-3 flex flex-col gap-2.5">
            <p className="text-xs text-[#f4f0e8]">
              <span className="text-[#fee761] font-semibold">Bram:</span>{' '}
              “Bring me Ember Shards from cleared stages, bosses, or Endless climbs. I’ll temper your gear for good—except on Daily runs, where every knight fights fair.”
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visibleUpgrades.map((u) => {
                const lv = upgrades[u.key];
                const maxed = lv >= u.maxLevel;
                const cost = maxed ? 0 : u.costs[lv];
                const canAfford = !maxed && emberShards >= cost;
                return (
                  <div
                    key={u.key}
                    className="p-2.5 bg-[#141824] border flex flex-col justify-between gap-2"
                    style={{ borderColor: maxed ? '#7ee072' : `${u.accent}66` }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-[10px] text-[#fffdf7]">{u.name}</span>
                        <span
                          className="font-pixel text-[9px] tabular-nums"
                          style={{ color: maxed ? '#7ee072' : u.accent }}
                        >
                          Lv {lv}/{u.maxLevel}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] font-medium" style={{ color: u.accent }}>
                        {u.shortStat}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#9fa9c2] leading-snug">
                        {u.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(u.key, cost)}
                      className={`pixel-button py-1.5 px-2.5 text-[9px] border transition-colors ${
                        maxed
                          ? 'bg-[#1d2e29] border-[#7ee072]/60 text-[#7ee072] cursor-default'
                          : canAfford
                            ? 'bg-[#e0523d] hover:bg-[#f0644e] border-[#fffdf7] text-[#fffdf7]'
                            : 'bg-[#1e2436] border-[#f3f0e6]/15 text-[#6e7994] cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'Maxed Out' : `Forge · ${cost} Shards`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {npc === 'lyra' && (
          <div className="bg-[#1a2030] border-2 border-[#64e3ff]/40 p-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-xs text-[#f4f0e8] flex-1 min-w-[200px]">
                <span className="text-[#64e3ff] font-semibold">Lyra:</span>{' '}
                “{LYRA_LORE_TIPS[tipIndex]}”
              </p>
              <button
                type="button"
                onClick={() => setTipIndex((i) => (i + 1) % LYRA_LORE_TIPS.length)}
                className="px-2.5 py-1 text-[10px] font-pixel bg-[#141824] hover:bg-[#262f5c] text-[#64e3ff] border border-[#64e3ff]/50 whitespace-nowrap shrink-0"
              >
                Next Tip
              </button>
            </div>

            {visibleUpgrades.map((u) => {
              const lv = upgrades[u.key];
              const maxed = lv >= u.maxLevel;
              const cost = maxed ? 0 : u.costs[lv];
              const canAfford = !maxed && emberShards >= cost;
              return (
                <div
                  key={u.key}
                  className="p-3 bg-[#141824] border border-[#7ce8ff]/60 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <Shield className="w-5 h-5 text-[#7ce8ff] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-pixel text-[10px] text-[#fffdf7]">{u.name}</div>
                      <p className="mt-1 text-[11px] text-[#9fa9c2]">{u.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyUpgrade(u.key, cost)}
                    className={`pixel-button py-2 px-3 text-[9px] border whitespace-nowrap shrink-0 ${
                      maxed
                        ? 'bg-[#1d2e29] border-[#7ee072]/60 text-[#7ee072] cursor-default'
                        : canAfford
                          ? 'bg-[#262f5c] hover:bg-[#34407a] border-[#7ce8ff] text-[#fffdf7]'
                          : 'bg-[#1e2436] border-[#f3f0e6]/15 text-[#6e7994] cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'Ward Active' : `Bless · ${cost} Shards`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {npc === 'cinder' && (
          <div className="bg-[#1a2030] border-2 border-[#7ee072]/40 p-3 flex flex-col gap-3">
            <p className="text-xs text-[#f4f0e8]">
              <span className="text-[#7ee072] font-semibold">Cinder:</span>{' '}
              “Every road out of the Caldera is charted. Pick your destination and earn more shards along the way.”
            </p>
            <div className="grid grid-cols-3 gap-2 text-center bg-[#141824] border border-[#f3f0e6]/20 p-2.5 tabular-nums">
              <div>
                <div className="text-[10px] text-[#9fa9c2]">High Score</div>
                <div className="font-pixel text-[11px] text-[#fee761] mt-1">
                  {highScore.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#9fa9c2]">Tower Best</div>
                <div className="font-pixel text-[11px] text-[#64e3ff] mt-1">
                  {bestEndlessFloor > 0 ? `F${bestEndlessFloor}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#9fa9c2]">Badges</div>
                <div className="font-pixel text-[11px] text-[#7ee072] mt-1">
                  {unlockedBadges}/{totalBadges}
                </div>
              </div>
            </div>
            <div className={`grid grid-cols-2 ${onOpenCodex ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} gap-2`}>
              <button
                type="button"
                onClick={onOpenStages}
                className="pixel-button inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[9px] bg-[#1e2436] hover:bg-[#2b344d] text-[#fee761] border border-[#fee761]/55"
              >
                <Map className="w-3.5 h-3.5" />
                <span>Stages</span>
              </button>
              <button
                type="button"
                onClick={onPlayDaily}
                className="pixel-button inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[9px] bg-[#1e2436] hover:bg-[#2b344d] text-[#ff9f40] border border-[#ff9f40]/55"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Daily</span>
              </button>
              <button
                type="button"
                onClick={onOpenPractice}
                className="pixel-button inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[9px] bg-[#1e2436] hover:bg-[#2b344d] text-[#64e3ff] border border-[#64e3ff]/55"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>Practice</span>
              </button>
              <button
                type="button"
                onClick={onOpenEditor}
                className="pixel-button inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[9px] bg-[#1e2436] hover:bg-[#2b344d] text-[#f3f0e6] border border-[#f3f0e6]/45"
              >
                <Hammer className="w-3.5 h-3.5" />
                <span>Forge</span>
              </button>
              {onOpenCodex && (
                <button
                  type="button"
                  onClick={onOpenCodex}
                  className="pixel-button inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[9px] bg-[#1e2436] hover:bg-[#2b344d] text-[#7ee072] border border-[#7ee072]/55 col-span-2 sm:col-span-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Codex</span>
                </button>
              )}
            </div>
          </div>
        )}

        {npc === 'wardrobe' && (
          <div className="bg-[#1a2030] border-2 border-[#a68cff]/45 p-3 flex flex-col gap-2.5">
            <p className="text-xs text-[#f4f0e8]">
              <span className="text-[#c7b8ff] font-semibold">Wardrobe:</span>{' '}
              Equip a Knight armor and matching billowing cape. Each skin tints your sword smears and dash trail—unlock via Ember Shards or badges.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ARMOR_PALETTES.map((skin) => {
                const unlocked = isArmorUnlocked(skin, unlockedBadgeMap, purchasedSkins);
                const equipped = selectedArmor === skin.id;
                const canAfford = !unlocked && emberShards >= skin.shardCost;
                return (
                  <div
                    key={skin.id}
                    className="p-2.5 bg-[#141824] border flex flex-col justify-between gap-2"
                    style={{
                      borderColor: equipped ? '#fee761' : unlocked ? `${skin.swatch[2]}77` : 'rgba(243,240,230,0.16)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={getHeroPreviewDataUrl(skin.id)}
                        alt={skin.name}
                        className="w-10 h-11 pixelated bg-[#1e2436] border border-[#f3f0e6]/20 p-0.5 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-pixel text-[9px] text-[#fffdf7] truncate">
                          {skin.name}
                        </div>
                        <div className="text-[10px] text-[#cbd2e1] truncate">
                          {skin.capeName}
                        </div>
                        <div className="mt-1 flex items-center gap-1">
                          {skin.swatch.map((hex) => (
                            <span
                              key={hex}
                              className="w-3 h-3 border border-[#0b0e17]"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectArmor(skin.id)}
                        className={`pixel-button inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[9px] border ${
                          equipped
                            ? 'bg-[#2a2718] border-[#fee761] text-[#fee761]'
                            : 'bg-[#1e2436] hover:bg-[#2b344d] border-[#f3f0e6]/35 text-[#f3f0e6]'
                        }`}
                      >
                        {equipped && <Check className="w-3 h-3" />}
                        <span>{equipped ? 'Equipped' : 'Equip'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuySkin(skin.id, skin.shardCost)}
                        className={`pixel-button py-1.5 px-2 text-[9px] border ${
                          canAfford
                            ? 'bg-[#6b4fd1] hover:bg-[#7d62e3] border-[#fffdf7] text-[#fffdf7]'
                            : 'bg-[#1e2436] border-[#f3f0e6]/15 text-[#6e7994] cursor-not-allowed'
                        }`}
                        title={skin.unlockHint}
                      >
                        Unlock · {skin.shardCost} Shards
                      </button>
                    )}
                    {!unlocked && (
                      <div className="text-[9px] text-[#9fa9c2] truncate" title={skin.unlockHint}>
                        {skin.unlockHint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
