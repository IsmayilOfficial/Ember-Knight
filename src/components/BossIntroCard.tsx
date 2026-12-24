import React, { useEffect, useState } from 'react';

interface BossMeta {
  title: string;
  accent: string;
  glow: string;
}

const BOSS_META: Record<string, BossMeta> = {
  'Moss Titan': {
    title: 'Warden of the Meadow Ruins',
    accent: '#7ee072',
    glow: 'rgba(126, 224, 114, 0.32)',
  },
  'Canyon Brute': {
    title: 'Breaker of Amber Stone',
    accent: '#ff9f40',
    glow: 'rgba(255, 159, 64, 0.32)',
  },
  'Astral Sentinel': {
    title: 'Keeper of the Starlight Spire',
    accent: '#64e3ff',
    glow: 'rgba(100, 227, 255, 0.32)',
  },
  'Crown Golem': {
    title: 'Sovereign of Citadel Keep',
    accent: '#fee761',
    glow: 'rgba(254, 231, 97, 0.34)',
  },
  'Ember Wyrm': {
    title: 'Heart of Obsidian Caldera',
    accent: '#ff5e3a',
    glow: 'rgba(255, 94, 58, 0.38)',
  },
  'Apex Frost Sovereign': {
    title: 'Archon of Perpetual Ice',
    accent: '#64e3ff',
    glow: 'rgba(100, 227, 255, 0.42)',
  },
  'Frost Sovereign': {
    title: 'Archon of Perpetual Ice',
    accent: '#64e3ff',
    glow: 'rgba(100, 227, 255, 0.38)',
  },
};

interface BossIntroCardProps {
  bossName: string;
  showKey: number;
}

export const BossIntroCard: React.FC<BossIntroCardProps> = ({ bossName, showKey }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 2200);
    return () => window.clearTimeout(timer);
  }, [bossName, showKey]);

  if (!visible) return null;

  const meta = BOSS_META[bossName] ?? {
    title: 'Guardian Awakens',
    accent: '#ff9f40',
    glow: 'rgba(255, 159, 64, 0.32)',
  };

  return (
    <div
      key={`${bossName}-${showKey}`}
      className="pointer-events-none absolute inset-x-0 top-[26%] sm:top-[28%] z-15 flex flex-col items-center justify-center px-4 boss-intro-anim"
      aria-live="polite"
    >
      <div
        className="w-full max-w-[440px] border-y-2 bg-[#0d101a]/88 py-2.5 sm:py-3 px-4 text-center relative overflow-hidden"
        style={{
          borderColor: meta.accent,
          boxShadow: `0 0 28px ${meta.glow}, 0 6px 0 rgba(0, 0, 0, 0.45)`,
        }}
      >
        <div
          className="h-[2px] w-full absolute top-0 left-0 opacity-80"
          style={{ background: `linear-gradient(90deg, transparent, ${meta.accent}, transparent)` }}
        />
        <div className="font-pixel text-[8px] sm:text-[9px] uppercase tracking-[0.22em] text-[#cbd2e1]">
          Guardian Encounter
        </div>
        <div
          className="mt-1 font-pixel text-sm sm:text-lg tracking-wider drop-shadow-[0_2px_0_#090b12]"
          style={{ color: meta.accent }}
        >
          {bossName}
        </div>
        <div className="mt-1 text-[10px] sm:text-xs font-medium text-[#f3f0e6]/90 tracking-wide">
          {meta.title}
        </div>
        <div
          className="h-[2px] w-full absolute bottom-0 left-0 opacity-80"
          style={{ background: `linear-gradient(90deg, transparent, ${meta.accent}, transparent)` }}
        />
      </div>
    </div>
  );
};
