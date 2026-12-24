import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogIn, LogOut, RefreshCw, Trophy, Upload, X } from 'lucide-react';
import { getUtcDateKey } from '../game/customLevels';
import { ARMOR_PALETTES, ArmorPaletteId, getHeroPreviewDataUrl } from '../game/sprites';
import {
  LeaderboardCategory,
  LeaderboardRow,
  fetchLeaderboard,
  sanitizeKnightName,
} from '../services/leaderboard';

interface LeaderboardModalProps {
  user: User | null;
  authReady: boolean;
  knightTag: string;
  onChangeKnightTag: (tag: string) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncLocalPbs: () => Promise<string>;
  hasLocalPbs: boolean;
  onClose: () => void;
}

const TABS: Array<{ id: LeaderboardCategory; label: string }> = [
  { id: 'speedrun', label: 'Speedrun' },
  { id: 'boss_rush', label: 'Boss Rush' },
  { id: 'endless', label: 'Endless Tower' },
  { id: 'daily', label: 'Daily' },
];

function formatSpeedTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const wholeSecs = Math.floor(clamped % 60);
  const centis = Math.floor((clamped % 1) * 100);
  return `${mins}:${wholeSecs.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  user,
  authReady,
  knightTag,
  onChangeKnightTag,
  onSignIn,
  onSignOut,
  onSyncLocalPbs,
  hasLocalPbs,
  onClose,
}) => {
  const [category, setCategory] = useState<LeaderboardCategory>('speedrun');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const armorPreviews = useMemo(() => {
    const map: Partial<Record<ArmorPaletteId, string>> = {};
    for (const a of ARMOR_PALETTES) {
      map[a.id] = getHeroPreviewDataUrl(a.id);
    }
    return map;
  }, []);

  const todayUtc = useMemo(() => getUtcDateKey(), []);

  const loadCategory = useCallback(async (cat: LeaderboardCategory) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchLeaderboard(cat, cat === 'daily' ? todayUtc : undefined);
      setRows(data);
    } catch {
      setErrorMsg('Unable to load global rankings right now.');
    } finally {
      setLoading(false);
    }
  }, [todayUtc]);

  useEffect(() => {
    void loadCategory(category);
  }, [category, loadCategory]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setSyncNotice(null);
    try {
      await onSignIn();
    } catch {
      setSyncNotice('Sign-in was cancelled or blocked.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSync = async () => {
    setAuthBusy(true);
    setSyncNotice(null);
    try {
      const msg = await onSyncLocalPbs();
      setSyncNotice(msg);
      await loadCategory(category);
    } catch {
      setSyncNotice('Could not upload personal bests.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-[#141824]/95 flex flex-col p-4 sm:p-6 z-20">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 shrink-0">
        <div>
          <h2 className="font-pixel text-sm sm:text-base text-[#fee761] flex items-center gap-2">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Global Ranks</span>
          </h2>
          <p className="mt-1 text-xs text-[#9fa9c2]">
            {category === 'daily'
              ? `Today's seeded Daily Challenge (${todayUtc} UTC) · Fastest clears.`
              : 'Top 20 knights across Speedrun, Boss Rush, Endless Tower, and Daily.'}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close global ranks"
          className="p-2 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Account & Sync Bar */}
      <div className="mt-3 p-2.5 sm:p-3 bg-[#1e2436] border border-[#f3f0e6]/25 flex flex-wrap items-center justify-between gap-2.5 shrink-0 text-xs">
        {!authReady ? (
          <span className="text-[#9fa9c2]">Checking sign-in status...</span>
        ) : user ? (
          <>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <label htmlFor="knight-tag-input" className="text-[#9fa9c2] whitespace-nowrap">
                Knight Tag
              </label>
              <input
                id="knight-tag-input"
                type="text"
                maxLength={24}
                value={knightTag}
                onChange={(e) => onChangeKnightTag(e.target.value)}
                onBlur={() => onChangeKnightTag(sanitizeKnightName(knightTag))}
                className="w-36 sm:w-44 px-2 py-1 bg-[#141824] border border-[#f3f0e6]/30 text-[#f3f0e6] text-xs focus:outline-none focus:border-[#fee761]"
                placeholder="Knight name"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hasLocalPbs && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSync}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#3ca35a] hover:bg-[#49b869] disabled:opacity-50 text-[#fffdf7] font-medium whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Sync PBs</span>
                </button>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#141824] hover:bg-[#262f47] text-[#cbd2e1] border border-[#f3f0e6]/25 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="text-[#cbd2e1]">
              Sign in with Google to submit your personal bests to the global board.
            </span>
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#e0523d] hover:bg-[#f0644e] disabled:opacity-50 text-[#fffdf7] font-medium border border-[#fffdf7] whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in with Google</span>
            </button>
          </>
        )}
      </div>

      {syncNotice && (
        <div className="mt-1.5 text-[11px] text-[#7ee072] shrink-0">{syncNotice}</div>
      )}

      {/* Category Tabs + Refresh */}
      <div className="mt-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCategory(t.id)}
              className={`px-3 py-1.5 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                category === t.id
                  ? 'bg-[#fee761] text-[#181425] border-[#fee761]'
                  : 'bg-[#1e2436] text-[#cbd2e1] border-[#f3f0e6]/15 hover:text-[#ffffff]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadCategory(category)}
          aria-label="Refresh rankings"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] text-[#cbd2e1] hover:text-[#ffffff] bg-[#1e2436] border border-[#f3f0e6]/20 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Leaderboard Table */}
      <div className="mt-3 flex-1 overflow-y-auto border-2 border-[#f3f0e6]/30 bg-[#181d2c] min-h-0">
        {loading ? (
          <div className="h-full flex items-center justify-center text-xs text-[#9fa9c2] py-10">
            Loading rankings...
          </div>
        ) : errorMsg ? (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-[#ff9f40] py-10 px-4 text-center">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => void loadCategory(category)}
              className="px-3 py-1 bg-[#1e2436] border border-[#f3f0e6]/30 text-[#f3f0e6]"
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[#9fa9c2] py-10 px-4 text-center">
            No runs recorded in this category yet. Claim the #1 crown!
          </div>
        ) : (
          <div className="divide-y divide-[#f3f0e6]/10 text-xs tabular-nums">
            <div className="grid grid-cols-[44px_1fr_92px_82px_68px] px-3 py-2 bg-[#121622] text-[10px] font-pixel text-[#8c97b3]">
              <span>#</span>
              <span>Knight</span>
              <span className="text-right">{category === 'endless' ? 'Floor' : 'Time'}</span>
              <span className="text-right">Score</span>
              <span className="text-right">Mode</span>
            </div>
            {rows.map((row, idx) => {
              const isMe = Boolean(user && row.uid === user.uid);
              const rankColor =
                idx === 0
                  ? 'text-[#fee761]'
                  : idx === 1
                    ? 'text-[#e2e8f0]'
                    : idx === 2
                      ? 'text-[#f79617]'
                      : 'text-[#8c97b3]';
              return (
                <div
                  key={row.uid}
                  className={`grid grid-cols-[44px_1fr_92px_82px_68px] items-center px-3 py-2 ${
                    isMe ? 'bg-[#2a3350]' : 'hover:bg-[#1e2436]/70'
                  }`}
                >
                  <span className={`font-pixel text-[10px] ${rankColor}`}>#{idx + 1}</span>
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    {armorPreviews[row.armorId] && (
                      <img
                        src={armorPreviews[row.armorId]}
                        alt={row.armorId}
                        className="w-5 h-6 pixelated shrink-0"
                      />
                    )}
                    <span className={`truncate font-medium ${isMe ? 'text-[#fee761]' : 'text-[#f3f0e6]'}`}>
                      {row.displayName}
                    </span>
                  </div>
                  <span className="text-right font-pixel text-[10px] text-[#7ee072]">
                    {category === 'endless'
                      ? `Floor ${row.floor ?? 1}`
                      : row.timeSec !== undefined
                        ? formatSpeedTime(row.timeSec)
                        : '--'}
                  </span>
                  <span className="text-right text-[#cbd2e1]">{row.score.toLocaleString()}</span>
                  <span
                    className={`text-right text-[10px] font-medium ${
                      row.difficulty === 'hard' ? 'text-[#ff6e4a]' : 'text-[#9fa9c2]'
                    }`}
                  >
                    {row.difficulty === 'hard' ? 'Hard 2x' : 'Normal'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
