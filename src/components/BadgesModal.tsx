import React, { useMemo, useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  AchievementCategory,
  AchievementState,
  TOTAL_ACHIEVEMENT_POINTS,
  getUnlockedPoints,
} from '../game/achievements';
import {
  ARMOR_PALETTES,
  ArmorPaletteId,
  getHeroPreviewDataUrl,
  isArmorUnlocked,
} from '../game/sprites';
import { BadgeIcon } from './BadgeIcon';

type FilterMode = 'all' | 'unlocked' | 'locked' | AchievementCategory;

interface BadgesModalProps {
  state: AchievementState;
  selectedArmor: ArmorPaletteId;
  purchasedSkins?: string[];
  onSelectArmor: (armorId: ArmorPaletteId) => void;
  onClose: () => void;
  onReset: () => void;
}

const FILTER_OPTIONS: Array<{ id: FilterMode; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'unlocked', label: 'Unlocked' },
  { id: 'locked', label: 'Locked' },
  { id: 'combat', label: 'Combat' },
  { id: 'collection', label: 'Collection' },
  { id: 'speed', label: 'Speed' },
  { id: 'mastery', label: 'Mastery' },
];

const CATEGORY_LABELS: Record<AchievementCategory, string> = {
  combat: 'Combat',
  collection: 'Collection',
  speed: 'Speed',
  mastery: 'Mastery',
};

export const BadgesModal: React.FC<BadgesModalProps> = ({
  state,
  selectedArmor,
  purchasedSkins,
  onSelectArmor,
  onClose,
  onReset,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const armorPreviews = useMemo(() => {
    const map: Partial<Record<ArmorPaletteId, string>> = {};
    for (const armor of ARMOR_PALETTES) {
      map[armor.id] = getHeroPreviewDataUrl(armor.id);
    }
    return map;
  }, []);

  const unlockedCount = Object.keys(state.unlocked).length;
  const earnedPoints = getUnlockedPoints(state);
  const progressPct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  const filtered = ACHIEVEMENTS.filter((a) => {
    const isUnlocked = Boolean(state.unlocked[a.id]);
    if (filter === 'all') return true;
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return a.category === filter;
  });

  return (
    <div className="absolute inset-0 bg-[#141824]/95 flex flex-col p-4 sm:p-6 z-20">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 shrink-0">
        <div>
          <h2 className="font-pixel text-sm sm:text-base text-[#fee761]">Badges</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#cbd2e1] tabular-nums">
            <span>
              {unlockedCount} / {ACHIEVEMENTS.length} unlocked
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {earnedPoints.toLocaleString()} / {TOTAL_ACHIEVEMENT_POINTS.toLocaleString()} pts
            </span>
            <span aria-hidden="true">·</span>
            <span>{progressPct}% complete</span>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close badges"
          className="p-2 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Slim Trophy Progress Bar */}
      <div className="mt-3 w-full h-2 bg-[#232a3f] border border-[#f3f0e6]/25 shrink-0">
        <div
          className="h-full bg-[#fee761] transition-[width] duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Knight Armor Palettes Selector */}
      <div className="mt-3 shrink-0">
        <div className="flex items-center justify-between text-[10px] font-pixel text-[#9fa9c2] mb-1.5">
          <span>Knight Armor</span>
          <span className="font-sans text-[11px] font-normal text-[#cbd2e1]">
            {ARMOR_PALETTES.find((a) => a.id === selectedArmor)?.name ?? 'Ember Knight'}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {ARMOR_PALETTES.map((armor) => {
            const unlocked = isArmorUnlocked(armor, state.unlocked, purchasedSkins);
            const active = selectedArmor === armor.id;
            return (
              <button
                key={armor.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectArmor(armor.id)}
                title={unlocked ? armor.name : `${armor.name} · ${armor.unlockHint}`}
                className={`relative flex flex-col items-center gap-1 py-1.5 px-1 border transition-colors ${
                  active
                    ? 'bg-[#2a3350] border-[#fee761]'
                    : unlocked
                      ? 'bg-[#1e2436] border-[#f3f0e6]/20 hover:border-[#f3f0e6]/55'
                      : 'bg-[#171c2b] border-[#f3f0e6]/10 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="relative w-7 h-8 flex items-center justify-center">
                  {armorPreviews[armor.id] && (
                    <img
                      src={armorPreviews[armor.id]}
                      alt={armor.name}
                      className={`w-7 h-8 pixelated ${unlocked ? '' : 'grayscale opacity-50'}`}
                    />
                  )}
                  {!unlocked && (
                    <Lock className="absolute w-3 h-3 text-[#cbd2e1] drop-shadow-[0_1px_2px_#0b0e17]" />
                  )}
                </div>
                <span
                  className={`text-[9px] truncate max-w-full leading-none ${
                    active ? 'text-[#fee761] font-semibold' : unlocked ? 'text-[#cbd2e1]' : 'text-[#6e7994]'
                  }`}
                >
                  {armor.name.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Segmented Control */}
      <div className="mt-3 flex items-center gap-1 overflow-x-auto pb-1 shrink-0">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => setFilter(opt.id)}
            className={`px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
              filter === opt.id
                ? 'bg-[#fee761] text-[#181425] border-[#fee761]'
                : 'bg-[#1e2436] text-[#cbd2e1] border-[#f3f0e6]/15 hover:text-[#ffffff]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Badge Grid */}
      <div className="mt-3 flex-1 overflow-y-auto pr-1 min-h-0">
        {filtered.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[#9fa9c2] py-8">
            No badges match this filter yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-1">
            {filtered.map((badge) => {
              const unlockedAt = state.unlocked[badge.id];
              const isUnlocked = Boolean(unlockedAt);
              return (
                <div
                  key={badge.id}
                  className={`flex items-start gap-3 p-3 border transition-colors ${
                    isUnlocked
                      ? 'bg-[#1e2436] border-[#f3f0e6]/45'
                      : 'bg-[#171c2b] border-[#f3f0e6]/12'
                  }`}
                >
                  <BadgeIcon icon={badge.icon} accent={badge.accent} unlocked={isUnlocked} size={26} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3
                        className={`font-pixel text-[10px] truncate ${
                          isUnlocked ? 'text-[#f3f0e6]' : 'text-[#8c97b3]'
                        }`}
                      >
                        {badge.title}
                      </h3>
                      <span
                        className={`text-[10px] font-medium whitespace-nowrap shrink-0 ${
                          isUnlocked ? 'text-[#7ee072]' : 'text-[#6e7994]'
                        }`}
                      >
                        {isUnlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <p className={`mt-1 text-xs leading-snug ${isUnlocked ? 'text-[#cbd2e1]' : 'text-[#7984a1]'}`}>
                      {badge.description}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#8c97b3] tabular-nums">
                      <span>{CATEGORY_LABELS[badge.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{badge.points} pts</span>
                      {badge.id === 'full_vault' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#fee761]">
                            {[0, 1, 2, 3, 4, 5]
                              .map((s) => `S${s + 1}${state.perfectedCoinStages.includes(s) ? '✓' : '·'}`)
                              .join(' ')}
                          </span>
                        </>
                      )}
                      {badge.id === 'all_relics' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7ce8ff]">
                            {[0, 1, 2, 3, 4, 5]
                              .map((s) => `R${s + 1}${state.foundRelics.includes(s) ? '✓' : '·'}`)
                              .join(' ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: Reset action */}
      <div className="mt-3 pt-2.5 border-t border-[#f3f0e6]/15 flex items-center justify-between gap-3 text-xs shrink-0">
        <span className="text-[#8c97b3]">Saved automatically in browser storage</span>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            disabled={
              unlockedCount === 0 &&
              state.perfectedCoinStages.length === 0 &&
              state.foundRelics.length === 0
            }
            className="text-[#cbd2e1] hover:text-[#ff6e4a] disabled:opacity-35 disabled:hover:text-[#cbd2e1] transition-colors whitespace-nowrap shrink-0"
          >
            Reset Badges
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[#ff9f40]">Clear all?</span>
            <button
              onClick={() => {
                onReset();
                setConfirmReset(false);
              }}
              className="px-2.5 py-1 bg-[#e0523d] text-[#fffdf7] font-medium whitespace-nowrap shrink-0"
            >
              Confirm
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 bg-[#1e2436] text-[#cbd2e1] border border-[#f3f0e6]/25 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
