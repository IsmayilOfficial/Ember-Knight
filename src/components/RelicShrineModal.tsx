import React from 'react';
import { Crown, Feather, Flame, HeartPulse, Sparkles, Sword, Wind } from 'lucide-react';
import type { RelicDef } from '../game/relics';

interface RelicShrineModalProps {
  choices: RelicDef[];
  subtitle?: string;
  onSelect: (relic: RelicDef) => void;
  onSkip: () => void;
}

export const RelicIcon: React.FC<{ symbol: RelicDef['symbol']; className?: string }> = ({
  symbol,
  className = 'w-5 h-5',
}) => {
  switch (symbol) {
    case 'feather':
      return <Feather className={className} />;
    case 'fang':
      return <HeartPulse className={className} />;
    case 'ember':
      return <Flame className={className} />;
    case 'cloak':
      return <Wind className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'blade':
      return <Sword className={className} />;
  }
};

export const RelicShrineModal: React.FC<RelicShrineModalProps> = ({
  choices,
  subtitle = 'Choose one relic to bless the rest of this run.',
  onSelect,
  onSkip,
}) => {
  if (choices.length === 0) return null;

  return (
    <div className="absolute inset-0 bg-[#121622]/90 flex flex-col items-center justify-center p-4 sm:p-6 z-30 text-center">
      <div className="inline-flex items-center gap-2 font-pixel text-[11px] sm:text-xs text-[#fee761]">
        <Sparkles className="w-4 h-4" />
        <span>Relic Shrine</span>
        <Sparkles className="w-4 h-4" />
      </div>
      <p className="mt-1.5 text-xs sm:text-sm text-[#cbd2e1] max-w-md">{subtitle}</p>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-[680px]">
        {choices.map((relic) => (
          <button
            key={relic.id}
            type="button"
            onClick={() => onSelect(relic)}
            className="text-left p-3.5 bg-[#1e2436] hover:bg-[#2a3350] border-2 transition-colors flex flex-col gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fee761]"
            style={{ borderColor: relic.accent }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="w-9 h-9 inline-flex items-center justify-center bg-[#141824] border border-current shrink-0"
                style={{ color: relic.accent }}
              >
                <RelicIcon symbol={relic.symbol} className="w-4 h-4" />
              </span>
              <span
                className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#141824] border border-current/40"
                style={{ color: relic.accent }}
              >
                {relic.shortTag}
              </span>
            </div>
            <div>
              <div className="font-pixel text-[10px] sm:text-[11px] text-[#fffdf7]">
                {relic.name}
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-[#cbd2e1]">
                {relic.description}
              </p>
            </div>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="mt-4 px-4 py-1.5 text-[11px] text-[#9fa9c2] hover:text-[#f3f0e6] border border-[#f3f0e6]/25 cursor-pointer"
      >
        Skip Blessing
      </button>
    </div>
  );
};
