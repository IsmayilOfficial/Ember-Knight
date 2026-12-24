import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Flame, Shield, Skull, Swords, Trophy, Wind, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  AchievementState,
  EMPTY_KILLS_BY_KIND,
} from '../game/achievements';
import { getBossPreviewDataUrl, getEnemyPreviewDataUrl } from '../game/sprites';
import type { BossVariant } from '../game/types';

type CodexTab = 'career' | 'bestiary';

interface CodexModalProps {
  achievements: AchievementState;
  highScore: number;
  bestTime: number | null;
  bossRushBestTime: number | null;
  bestEndlessFloor: number;
  emberShards: number;
  clearedCommunityCount: number;
  onClose: () => void;
}

const ENEMY_ENTRIES: Array<{
  kind: 'slime' | 'bat' | 'beetle' | 'wisp';
  name: string;
  hp: string;
  biome: string;
  accent: string;
  tip: string;
}> = [
  {
    kind: 'slime',
    name: 'Mire Slime',
    hp: '2 HP',
    biome: 'Meadow & Ruins',
    accent: '#7ee072',
    tip: 'Patrols ledges back and forth. Pogo bounce (Down + Slash) to clear hazards above it.',
  },
  {
    kind: 'bat',
    name: 'Cave Bat',
    hp: '2 HP',
    biome: 'Caverns & Spires',
    accent: '#b47bff',
    tip: 'Swoops in tight sine waves. Time an upward jump-slash or spend a fireball at range.',
  },
  {
    kind: 'beetle',
    name: 'Armored Beetle',
    hp: '4 HP',
    biome: 'Canyon & Keep',
    accent: '#ff6e4a',
    tip: 'Heavy shell shrugs off light taps. Dash-Strike deals 2 DMG and punches straight through.',
  },
  {
    kind: 'wisp',
    name: 'Flame Wisp',
    hp: '2 HP',
    biome: 'Citadel & Caldera',
    accent: '#ff9f40',
    tip: 'Hovers and fires ranged embers. Slash incoming bolts to parry them back at high speed.',
  },
];

const BOSS_ENTRIES: Array<{
  index: number;
  variant: BossVariant;
  name: string;
  biome: string;
  hp: string;
  accent: string;
  badgeId?: string;
  tip: string;
}> = [
  {
    index: 0,
    variant: 'meadow',
    name: 'Moss Titan',
    biome: 'Meadow Ruins',
    hp: '5 / 6 HP',
    accent: '#7ee072',
    tip: 'Lobs bouncing spore globes and leaps high. Phase 2 enrage (<50% HP) doubles spore volleys—parry them back.',
  },
  {
    index: 1,
    variant: 'canyon',
    name: 'Canyon Brute',
    biome: 'Amber Canyon',
    hp: '6 / 7 HP',
    accent: '#ff9f40',
    tip: 'Telegraphs bull charges across the floor. Jump-pogo its crown or Dash cleanly through; Phase 2 chains double rock throws.',
  },
  {
    index: 2,
    variant: 'spire',
    name: 'Astral Sentinel',
    biome: 'Starlight Spire',
    hp: '6 / 8 HP',
    accent: '#64e3ff',
    tip: 'Warp-jumps between corners firing fanned star orbs. Phase 2 casts wider star fans—deflect cyan orbs for safe burst.',
  },
  {
    index: 3,
    variant: 'citadel',
    name: 'Crown Golem',
    biome: 'Citadel Keep',
    hp: '7 / 9 HP',
    accent: '#fee761',
    badgeId: 'crown_slayer',
    tip: 'Slams twin ground shockwaves that hug stone tiles. Pogo over waves and punish its recovery window.',
  },
  {
    index: 4,
    variant: 'volcano',
    name: 'Ember Wyrm',
    biome: 'Obsidian Caldera',
    hp: '8 / 10 HP',
    accent: '#ff5e3a',
    badgeId: 'volcano_slayer',
    tip: 'Calls blazing meteor showers and flame waves. Watch for telegraph sparks and dash between falling embers in Phase 2.',
  },
  {
    index: 5,
    variant: 'frost',
    name: 'Apex Frost Sovereign',
    biome: 'Frostpeak Keep',
    hp: '7 / 9 HP',
    accent: '#7ce8ff',
    badgeId: 'frost_slayer',
    tip: 'Unleashes piercing ice shards and glacial slams over slick stone. Counter-dash ice momentum and parry hail shards in Phase 2.',
  },
];

function formatClock(sec: number | null): string {
  if (sec === null) return '—';
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const whole = Math.floor(clamped % 60);
  const centis = Math.floor((clamped % 1) * 100);
  return `${mins}:${whole.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
}

export const CodexModal: React.FC<CodexModalProps> = ({
  achievements,
  highScore,
  bestTime,
  bossRushBestTime,
  bestEndlessFloor,
  emberShards,
  clearedCommunityCount,
  onClose,
}) => {
  const [tab, setTab] = useState<CodexTab>('career');

  const kills = achievements.killsByKind ?? EMPTY_KILLS_BY_KIND;
  const totalKills = kills.slime + kills.bat + kills.beetle + kills.wisp + kills.boss;
  const lifetimeShards = Math.max(achievements.totalShardsEarned ?? 0, emberShards);
  const unlockedBadges = Object.keys(achievements.unlocked).length;
  const practiceBosses = achievements.practiceDefeatedBosses?.length ?? 0;

  const enemyPreviews = useMemo(() => {
    return {
      slime: getEnemyPreviewDataUrl('slime'),
      bat: getEnemyPreviewDataUrl('bat'),
      beetle: getEnemyPreviewDataUrl('beetle'),
      wisp: getEnemyPreviewDataUrl('wisp'),
    };
  }, []);

  const bossPreviews = useMemo(() => {
    const map: Partial<Record<BossVariant, string>> = {};
    for (const b of BOSS_ENTRIES) {
      map[b.variant] = getBossPreviewDataUrl(b.variant);
    }
    return map;
  }, []);

  return (
    <div className="absolute inset-0 bg-[#121622]/96 flex flex-col p-4 sm:p-6 z-25">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 shrink-0">
        <div>
          <h2 className="font-pixel text-sm sm:text-base text-[#fee761] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#7ee072] shrink-0" />
            <span>Knight Codex</span>
          </h2>
          <p className="mt-1 text-xs text-[#9fa9c2]">
            Lifetime combat records, parry &amp; evade mastery, and monster bestiary notes.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close codex"
          className="p-2 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Switcher */}
      <div className="mt-3 flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setTab('career')}
          className={`px-3 py-1.5 font-pixel text-[10px] border transition-colors cursor-pointer ${
            tab === 'career'
              ? 'bg-[#fee761] text-[#181425] border-[#fee761]'
              : 'bg-[#1a2030] text-[#cbd2e1] border-[#3a4466] hover:text-[#ffffff]'
          }`}
        >
          Career Stats
        </button>
        <button
          type="button"
          onClick={() => setTab('bestiary')}
          className={`px-3 py-1.5 font-pixel text-[10px] border transition-colors cursor-pointer ${
            tab === 'bestiary'
              ? 'bg-[#64e3ff] text-[#181425] border-[#64e3ff]'
              : 'bg-[#1a2030] text-[#cbd2e1] border-[#3a4466] hover:text-[#ffffff]'
          }`}
        >
          Bestiary ({ENEMY_ENTRIES.length + BOSS_ENTRIES.length})
        </button>
      </div>

      {/* Body */}
      <div className="mt-3 flex-1 min-h-0 overflow-y-auto pr-1">
        {tab === 'career' ? (
          <div className="flex flex-col gap-3 pb-2">
            {/* Combat Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
              <div className="p-3 bg-[#1a2030] border-2 border-[#f3f0e6]/25">
                <div className="flex items-center gap-1.5 text-[10px] text-[#9fa9c2]">
                  <Swords className="w-3.5 h-3.5 text-[#ff6e4a]" />
                  <span>Total Defeated</span>
                </div>
                <div className="mt-1.5 font-pixel text-base text-[#f3f0e6]">
                  {totalKills.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-[#1a2030] border-2 border-[#64e3ff]/35">
                <div className="flex items-center gap-1.5 text-[10px] text-[#9fa9c2]">
                  <Shield className="w-3.5 h-3.5 text-[#64e3ff]" />
                  <span>Career Parries</span>
                </div>
                <div className="mt-1.5 font-pixel text-base text-[#64e3ff]">
                  {(achievements.parriesCount ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-[#1a2030] border-2 border-[#7ee072]/35">
                <div className="flex items-center gap-1.5 text-[10px] text-[#9fa9c2]">
                  <Wind className="w-3.5 h-3.5 text-[#7ee072]" />
                  <span>Dash Evades</span>
                </div>
                <div className="mt-1.5 font-pixel text-base text-[#7ee072]">
                  {(achievements.dashEvadesCount ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-[#1a2030] border-2 border-[#e0523d]/35">
                <div className="flex items-center gap-1.5 text-[10px] text-[#9fa9c2]">
                  <Skull className="w-3.5 h-3.5 text-[#e0523d]" />
                  <span>Career Deaths</span>
                </div>
                <div className="mt-1.5 font-pixel text-base text-[#ff9f40]">
                  {(achievements.totalDeaths ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Progression & Treasure Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="flex items-center gap-1.5 text-[10px] text-[#9fa9c2]">
                  <Flame className="w-3.5 h-3.5 text-[#ff9f40]" />
                  <span>Lifetime Shards</span>
                </div>
                <div className="mt-1 font-pixel text-sm text-[#ff9f40]">
                  {lifetimeShards.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Relics Found</div>
                <div className="mt-1 font-pixel text-sm text-[#7ce8ff]">
                  {achievements.foundRelics.length}/6
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Coins Perfected</div>
                <div className="mt-1 font-pixel text-sm text-[#fee761]">
                  {achievements.perfectedCoinStages.length}/6
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="flex items-center gap-1.5 text-[10px] text-[#9fa9c2]">
                  <Trophy className="w-3.5 h-3.5 text-[#fee761]" />
                  <span>Badges Unlocked</span>
                </div>
                <div className="mt-1 font-pixel text-sm text-[#7ee072]">
                  {unlockedBadges}/{ACHIEVEMENTS.length}
                </div>
              </div>
            </div>

            {/* Mode Personal Bests */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">High Score</div>
                <div className="mt-1 font-pixel text-sm text-[#fee761]">
                  {highScore.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Campaign Clear PB</div>
                <div className="mt-1 font-pixel text-sm text-[#f3f0e6]">
                  {formatClock(bestTime)}
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Boss Rush PB</div>
                <div className="mt-1 font-pixel text-sm text-[#f3f0e6]">
                  {formatClock(bossRushBestTime)}
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Best Endless Floor</div>
                <div className="mt-1 font-pixel text-sm text-[#64e3ff]">
                  {bestEndlessFloor > 0 ? `F${bestEndlessFloor}` : '—'}
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Practice Bosses</div>
                <div className="mt-1 font-pixel text-sm text-[#a68cff]">
                  {practiceBosses}/6
                </div>
              </div>
              <div className="p-3 bg-[#171c2b] border border-[#f3f0e6]/20">
                <div className="text-[10px] text-[#9fa9c2]">Community Clears</div>
                <div className="mt-1 font-pixel text-sm text-[#7ee072]">
                  {clearedCommunityCount}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 pb-2">
            {/* Field Enemies */}
            <div>
              <h3 className="font-pixel text-[10px] text-[#fee761] mb-2">
                Field Foes
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ENEMY_ENTRIES.map((enemy) => (
                  <div
                    key={enemy.kind}
                    className="p-2.5 bg-[#1a2030] border border-[#3a4466] flex items-start gap-2.5"
                  >
                    <img
                      src={enemyPreviews[enemy.kind]}
                      alt={enemy.name}
                      className="w-10 h-10 pixelated bg-[#101420] border border-white/15 p-1 shrink-0 object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-[10px]" style={{ color: enemy.accent }}>
                          {enemy.name}
                        </span>
                        <span className="text-[10px] font-mono text-[#fee761] tabular-nums shrink-0">
                          Slain: {kills[enemy.kind].toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#cbd2e1]">
                        {enemy.hp} · {enemy.biome}
                      </div>
                      <p className="mt-1 text-[11px] text-[#9fa9c2] leading-snug">
                        {enemy.tip}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Guardians & Bosses */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-pixel text-[10px] text-[#ff9f40]">
                  Guardians &amp; Bosses
                </h3>
                <span className="text-[10px] font-mono text-[#ff9f40] tabular-nums">
                  Bosses Slain: {kills.boss.toLocaleString()}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BOSS_ENTRIES.map((boss) => {
                  const defeated =
                    Boolean(achievements.practiceDefeatedBosses?.includes(boss.index)) ||
                    Boolean(boss.badgeId && achievements.unlocked[boss.badgeId]);
                  return (
                    <div
                      key={boss.variant}
                      className="p-2.5 bg-[#171c2b] border border-[#3a4466] flex items-start gap-2.5"
                    >
                      <img
                        src={bossPreviews[boss.variant]}
                        alt={boss.name}
                        className="w-11 h-11 pixelated bg-[#0e121e] border border-white/15 p-0.5 shrink-0 object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-[10px] truncate" style={{ color: boss.accent }}>
                            {boss.name}
                          </span>
                          {defeated ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] text-[#7ee072] shrink-0">
                              <Check className="w-3 h-3" />
                              <span>Felled</span>
                            </span>
                          ) : (
                            <span className="text-[9px] text-[#6e7994] shrink-0">#{boss.index + 1}</span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#cbd2e1]">
                          {boss.hp} · {boss.biome}
                        </div>
                        <p className="mt-1 text-[11px] text-[#9fa9c2] leading-snug">
                          {boss.tip}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
