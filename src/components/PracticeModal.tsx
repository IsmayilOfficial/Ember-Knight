import React, { useState } from 'react';
import { Flame, Shield, Swords, X } from 'lucide-react';
import type { Difficulty } from '../game/types';

interface PracticeModalProps {
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  onStartPractice: (bossIndex: number, fullPower: boolean) => void;
  onClose: () => void;
}

const BOSS_ROSTER = [
  {
    index: 0,
    name: 'Moss Titan',
    biome: 'Meadow Ruins',
    trait: 'Spore lob & leaping slam',
    accent: '#7ee072',
    bg: '#1c2b21',
  },
  {
    index: 1,
    name: 'Canyon Brute',
    biome: 'Amber Canyon',
    trait: 'Bouncing rocks & bull charge',
    accent: '#ff9f40',
    bg: '#2b1e16',
  },
  {
    index: 2,
    name: 'Astral Sentinel',
    biome: 'Starlight Spire',
    trait: 'Spread star orbs & warp jump',
    accent: '#64e3ff',
    bg: '#182138',
  },
  {
    index: 3,
    name: 'Crown Golem',
    biome: 'Citadel Keep',
    trait: 'Twin ground shockwaves',
    accent: '#fee761',
    bg: '#2a1c29',
  },
  {
    index: 4,
    name: 'Ember Wyrm',
    biome: 'Obsidian Caldera',
    trait: 'Meteor rain & flame waves',
    accent: '#ff5e3a',
    bg: '#2f1417',
  },
] as const;

export const PracticeModal: React.FC<PracticeModalProps> = ({
  difficulty,
  onChangeDifficulty,
  onStartPractice,
  onClose,
}) => {
  const [fullPower, setFullPower] = useState(false);

  return (
    <div className="absolute inset-0 bg-[#121521]/95 flex flex-col p-4 sm:p-6 z-20">
      <div className="flex items-start justify-between gap-4 shrink-0">
        <div>
          <h2 className="font-pixel text-sm sm:text-base text-[#fee761] flex items-center gap-2">
            <Swords className="w-4 h-4 shrink-0" />
            <span>Boss Practice Arena</span>
          </h2>
          <p className="mt-1 text-xs text-[#9fa9c2]">
            Challenge any guardian or boss directly to sharpen dodges, pogo bounces, and no-hit clears.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 bg-[#2c344d] hover:bg-[#9e2835] border border-[#181425] text-[#f4f0e8] cursor-pointer"
          aria-label="Close practice arena"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Options */}
      <div className="mt-3 flex flex-wrap items-center gap-2 shrink-0">
        <div className="inline-flex border border-[#3a4466] bg-[#181425]">
          <button
            type="button"
            onClick={() => onChangeDifficulty('normal')}
            className={`px-2.5 py-1 text-[10px] font-pixel cursor-pointer ${
              difficulty === 'normal' ? 'bg-[#3ca35a] text-[#181425]' : 'text-[#c7d0e5]'
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => onChangeDifficulty('hard')}
            className={`px-2.5 py-1 text-[10px] font-pixel cursor-pointer ${
              difficulty === 'hard' ? 'bg-[#e43b44] text-white' : 'text-[#c7d0e5]'
            }`}
          >
            Hard
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFullPower((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-pixel border cursor-pointer ${
            fullPower
              ? 'bg-[#1e3547] border-[#64e3ff] text-[#64e3ff]'
              : 'bg-[#181425] border-[#3a4466] text-[#9fa9c2]'
          }`}
        >
          <Shield className="w-3 h-3" />
          <Flame className="w-3 h-3" />
          <span>{fullPower ? 'Full Kit: ON' : 'Standard Kit'}</span>
        </button>
      </div>

      {/* Boss Grid */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto flex-1">
        {BOSS_ROSTER.map((boss) => (
          <button
            key={boss.index}
            type="button"
            onClick={() => onStartPractice(boss.index, fullPower)}
            className="text-left p-3 border-2 border-[#3a4466] hover:border-[#fee761] transition-colors flex flex-col justify-between gap-2 cursor-pointer"
            style={{ backgroundColor: boss.bg }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[11px]" style={{ color: boss.accent }}>
                  {boss.name}
                </span>
                <span className="text-[9px] font-mono text-[#9fa9c2]">#{boss.index + 1}</span>
              </div>
              <div className="mt-1 text-[11px] text-[#e2e8f0]">{boss.biome}</div>
              <div className="mt-1 text-[10px] text-[#9fa9c2]">{boss.trait}</div>
            </div>
            <div className="pt-1 border-t border-white/10 font-pixel text-[9px] text-[#fee761]">
              Fight Boss →
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
