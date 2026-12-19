import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sword,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { sound } from './game/audio';
import { GameEngine } from './game/engine';
import { LEVELS } from './game/levels';
import type { Difficulty, HudSnapshot, InputState, SavedProgress } from './game/types';

const STORAGE_KEY = 'ember_knight_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  highScore: 0,
  bestTime: null,
  unlockedStage: 0,
  sfxMuted: false,
  musicMuted: false,
  scanlines: true,
};

function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      bestTime: typeof parsed.bestTime === 'number' ? parsed.bestTime : null,
      unlockedStage: typeof parsed.unlockedStage === 'number' ? parsed.unlockedStage : 0,
      sfxMuted: Boolean(parsed.sfxMuted),
      musicMuted: Boolean(parsed.musicMuted),
      scanlines: parsed.scanlines !== false,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export default function App() {
  const initialProgress = useRef<SavedProgress>(loadProgress());
  const engineRef = useRef<GameEngine | null>(null);
  const touchInputRef = useRef<Partial<InputState>>({
    left: false,
    right: false,
    jump: false,
    attack: false,
  });

  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [sfxMuted, setSfxMuted] = useState(initialProgress.current.sfxMuted);
  const [musicMuted, setMusicMuted] = useState(initialProgress.current.musicMuted);
  const [scanlines, setScanlines] = useState(initialProgress.current.scanlines);
  const [unlockedStage, setUnlockedStage] = useState(initialProgress.current.unlockedStage);
  const [bestTime, setBestTime] = useState<number | null>(initialProgress.current.bestTime);
  const [activeModal, setActiveModal] = useState<'stages' | 'controls' | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    state: 'TITLE_MENU',
    score: 0,
    highScore: initialProgress.current.highScore,
    coins: 0,
    totalCoinsInStage: 0,
    hp: 3,
    maxHp: 3,
    stageIndex: 0,
    stageCount: LEVELS.length,
    stageName: LEVELS[0].name,
    stageTime: 0,
    totalTime: 0,
    combo: 0,
    bestCombo: 0,
    difficulty: 'normal',
    bossHp: 0,
    bossMaxHp: 0,
    bossActive: false,
    checkpointReached: false,
    enemiesDefeated: 0,
    totalEnemiesInStage: 0,
    stageBonus: 0,
    timeBonus: 0,
    clearRank: 'A',
  });

  useEffect(() => {
    sound.setSfxMuted(sfxMuted);
    sound.setMusicMuted(musicMuted);
  }, [sfxMuted, musicMuted]);

  const persistProgress = useCallback(
    (patch: Partial<SavedProgress>) => {
      try {
        const next: SavedProgress = {
          highScore: patch.highScore ?? hud.highScore,
          bestTime: patch.bestTime !== undefined ? patch.bestTime : bestTime,
          unlockedStage: patch.unlockedStage ?? unlockedStage,
          sfxMuted: patch.sfxMuted ?? sfxMuted,
          musicMuted: patch.musicMuted ?? musicMuted,
          scanlines: patch.scanlines ?? scanlines,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors in restricted environments
      }
    },
    [hud.highScore, bestTime, unlockedStage, sfxMuted, musicMuted, scanlines],
  );

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
    if (snapshot.state === 'ROUND_SUMMARY' || snapshot.state === 'VICTORY') {
      setUnlockedStage((prev) => {
        const target = Math.min(LEVELS.length - 1, snapshot.stageIndex + (snapshot.state === 'ROUND_SUMMARY' ? 1 : 0));
        return Math.max(prev, target);
      });
    }
    if (snapshot.state === 'VICTORY') {
      setBestTime((prev) => (prev === null || snapshot.totalTime < prev ? snapshot.totalTime : prev));
    }
  }, []);

  // Save updated progress automatically on key state milestones
  useEffect(() => {
    persistProgress({
      highScore: hud.highScore,
      bestTime,
      unlockedStage,
      sfxMuted,
      musicMuted,
      scanlines,
    });
  }, [hud.highScore, bestTime, unlockedStage, sfxMuted, musicMuted, scanlines, persistProgress]);

  const handleEngineReady = useCallback((engine: GameEngine) => {
    engineRef.current = engine;
    engine.setHighScore(initialProgress.current.highScore);
  }, []);

  const toggleSfx = useCallback(() => {
    sound.unlock();
    setSfxMuted((prev) => {
      const next = !prev;
      sound.setSfxMuted(next);
      return next;
    });
  }, []);

  const toggleMusic = useCallback(() => {
    sound.unlock();
    setMusicMuted((prev) => {
      const next = !prev;
      sound.setMusicMuted(next);
      return next;
    });
  }, []);

  const toggleAllMuteShortcut = useCallback(() => {
    const nextMuted = !(sfxMuted && musicMuted);
    setSfxMuted(nextMuted);
    setMusicMuted(nextMuted);
    sound.setSfxMuted(nextMuted);
    sound.setMusicMuted(nextMuted);
  }, [sfxMuted, musicMuted]);

  const handlePauseShortcut = useCallback(() => {
    if (activeModal) {
      setActiveModal(null);
      return;
    }
    engineRef.current?.togglePause();
  }, [activeModal]);

  const handleRestartShortcut = useCallback(() => {
    setActiveModal(null);
    engineRef.current?.restartStage();
  }, []);

  const handlePrimaryHeaderAction = () => {
    setActiveModal(null);
    if (hud.state === 'PLAYING' || hud.state === 'PAUSED') {
      engineRef.current?.togglePause();
    } else {
      engineRef.current?.startNewGame(0);
    }
  };

  const handleStartStage = (index: number) => {
    setActiveModal(null);
    engineRef.current?.startNewGame(index);
  };

  const updateTouch = (key: keyof InputState, pressed: boolean) => {
    sound.unlock();
    touchInputRef.current[key] = pressed;
    engineRef.current?.setInput({
      left: Boolean(touchInputRef.current.left),
      right: Boolean(touchInputRef.current.right),
      jump: Boolean(touchInputRef.current.jump),
      attack: Boolean(touchInputRef.current.attack),
    });
  };

  const touchButtonProps = (key: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      updateTouch(key, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      updateTouch(key, false);
    },
    onPointerLeave: () => updateTouch(key, false),
    onPointerCancel: () => updateTouch(key, false),
  });

  const isPlayingOrPaused = hud.state === 'PLAYING' || hud.state === 'PAUSED';

  return (
    <div className="min-h-screen flex flex-col bg-[#141824] text-[#f3f0e6]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="w-full max-w-[1200px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-8 border-b border-[#f3f0e6]/12 shrink-0">
        <button
          onClick={() => {
            setActiveModal(null);
            engineRef.current?.returnToTitle();
          }}
          className="font-pixel text-sm sm:text-base tracking-wide text-[#fee761] hover:text-[#fff6bd] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fee761]"
        >
          Ember Knight
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#cbd2e1]">
          <button
            onClick={() => {
              setActiveModal(null);
              if (hud.state === 'TITLE_MENU') {
                engineRef.current?.startNewGame(0);
              } else {
                engineRef.current?.returnToTitle();
              }
            }}
            className="hover:text-[#f3f0e6] transition-colors whitespace-nowrap shrink-0"
          >
            {hud.state === 'TITLE_MENU' ? 'Play' : 'Title'}
          </button>
          <button
            onClick={() => setActiveModal('stages')}
            className="hover:text-[#f3f0e6] transition-colors whitespace-nowrap shrink-0"
          >
            Stages
          </button>
          <button
            onClick={() => setActiveModal('controls')}
            className="hover:text-[#f3f0e6] transition-colors whitespace-nowrap shrink-0"
          >
            Controls
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            onClick={handlePrimaryHeaderAction}
            className="pixel-button px-4 py-2 text-[11px] bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_3px_0_#7d2219] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fee761]"
          >
            {hud.state === 'PLAYING' ? 'Pause' : hud.state === 'PAUSED' ? 'Resume' : 'Start Game'}
          </button>
        </div>
      </header>

      {/* Main Arcade Stage */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col items-center justify-center gap-4">
        {/* Console Cabinet Frame */}
        <section className="w-full max-w-[960px] bg-[#1e2436] border-[3px] border-[#f3f0e6] shadow-[0_8px_0_#0b0e17] overflow-hidden">
          {/* Unobtrusive Top HUD Bar (outside play field so nothing obscures gameplay) */}
          <div className="px-3 sm:px-5 py-2.5 bg-[#121622] border-b-2 border-[#f3f0e6]/25 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-[11px] sm:text-xs font-pixel tabular-nums">
            {/* HP Hearts */}
            <div className="flex items-center gap-2" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              <span className="text-[#9fa9c2] text-[10px]">HP</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: hud.maxHp }).map((_, i) => (
                  <span
                    key={i}
                    className={`inline-block w-3 h-3 sm:w-3.5 sm:h-3.5 border border-[#181425] ${
                      i < hud.hp ? 'bg-[#e43b44] shadow-[inset_1px_1px_0_#ff99a1]' : 'bg-[#2c3348]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Center Telemetry */}
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 bg-[#fee761] border border-[#b07d14]" />
                <span className="text-[#fee761]">
                  {hud.coins}
                  <span className="text-[#6e7994]">/{hud.totalCoinsInStage}</span>
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-2 text-[#cbd2e1]">
                <span className="text-[#6e7994]">STG</span>
                <span>
                  {hud.stageIndex + 1}/{hud.stageCount}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[#cbd2e1]">
                <span className="text-[#6e7994]">TIME</span>
                <span>{formatTime(hud.stageTime)}</span>
              </div>
            </div>

            {/* Score & High Score */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="flex items-center gap-1.5 text-[#f3f0e6]">
                <span className="text-[#6e7994] text-[10px]">PTS</span>
                <span>{hud.score.toString().padStart(5, '0')}</span>
              </div>
              <div className="hidden md:flex items-center gap-1.5 text-[#9fa9c2]">
                <span className="text-[#6e7994] text-[10px]">HI</span>
                <span>{hud.highScore.toString().padStart(5, '0')}</span>
              </div>
            </div>
          </div>

          {/* Crisp 320x180 Pixel Art Canvas + Clean Overlays */}
          <div className="relative w-full">
            <GameCanvas
              onEngineReady={handleEngineReady}
              onHudUpdate={handleHudUpdate}
              initialHighScore={initialProgress.current.highScore}
              difficulty={difficulty}
              scanlines={scanlines}
              onTogglePauseShortcut={handlePauseShortcut}
              onRestartShortcut={handleRestartShortcut}
              onToggleMuteShortcut={toggleAllMuteShortcut}
              externalInputRef={touchInputRef}
            />

            {/* Boss Health Bar inside bottom edge only during boss fight */}
            {hud.bossActive && hud.bossMaxHp > 0 && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[72%] max-w-[420px] bg-[#141824]/90 border-2 border-[#f3f0e6] px-3 py-1.5">
                <div className="flex items-center justify-between font-pixel text-[9px] text-[#fee761] mb-1">
                  <span>Crown Golem</span>
                  <span>
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#2a1f2b] border border-[#181425]">
                  <div
                    className="h-full bg-[#e0523d] transition-[width] duration-150"
                    style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Combo indicator during hot streak */}
            {hud.state === 'PLAYING' && hud.combo > 1 && (
              <div className="pointer-events-none absolute top-3 right-3 font-pixel text-[11px] sm:text-xs text-[#fee761] drop-shadow-[2px_2px_0_#181425]">
                {hud.combo}x Combo
              </div>
            )}

            {/* Stage Name micro-banner on opening seconds */}
            {hud.state === 'PLAYING' && hud.stageTime < 2.2 && (
              <div className="pointer-events-none absolute top-3 left-3 font-pixel text-[10px] sm:text-[11px] text-[#fffdf7] drop-shadow-[2px_2px_0_#181425]">
                Stage {hud.stageIndex + 1} · {hud.stageName}
              </div>
            )}

            {/* TITLE OVERLAY (live sunlit game world animates behind!) */}
            {hud.state === 'TITLE_MENU' && !activeModal && (
              <div className="absolute inset-0 bg-gradient-to-b from-[#141824]/45 via-[#141824]/30 to-[#141824]/65 flex flex-col items-center justify-center px-6 text-center">
                <h1 className="font-pixel text-2xl sm:text-4xl md:text-5xl text-[#fee761] drop-shadow-[4px_4px_0_#181425] leading-snug tracking-wide text-balance">
                  Ember Knight
                </h1>
                <p className="mt-3 text-sm sm:text-base font-medium text-[#f4f0e8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] max-w-md">
                  Four pixel worlds. Tight jumps, sword slashes, and classic 8-bit chiptunes.
                </p>

                {/* Difficulty selector */}
                <div className="mt-5 flex items-center gap-1 p-1 bg-[#141824]/85 border-2 border-[#f3f0e6]/70">
                  <button
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setDifficulty('normal');
                    }}
                    className={`pixel-button px-3.5 py-2 text-[10px] whitespace-nowrap shrink-0 ${
                      difficulty === 'normal'
                        ? 'bg-[#fee761] text-[#181425]'
                        : 'text-[#cbd2e1] hover:text-[#ffffff]'
                    }`}
                  >
                    Normal · 3 HP
                  </button>
                  <button
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setDifficulty('hard');
                    }}
                    className={`pixel-button px-3.5 py-2 text-[10px] whitespace-nowrap shrink-0 ${
                      difficulty === 'hard'
                        ? 'bg-[#e0523d] text-[#fffdf7]'
                        : 'text-[#cbd2e1] hover:text-[#ffffff]'
                    }`}
                  >
                    Hard · 2x Pts
                  </button>
                </div>

                {/* Primary Start CTA */}
                <button
                  onClick={() => engineRef.current?.startNewGame(0)}
                  className="pixel-button mt-5 px-8 py-3.5 text-xs sm:text-sm bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-[3px] border-[#fffdf7] shadow-[0_5px_0_#7d2219] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fee761]"
                >
                  Start Game
                </button>

                <div className="mt-4 flex items-center gap-3 text-xs text-[#f4f0e8]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  <span>High Score: {hud.highScore.toLocaleString()}</span>
                  {bestTime !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Best Clear: {formatTime(bestTime)}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* PAUSED OVERLAY */}
            {hud.state === 'PAUSED' && !activeModal && (
              <div className="absolute inset-0 bg-[#141824]/80 flex flex-col items-center justify-center px-6 text-center">
                <h2 className="font-pixel text-2xl sm:text-3xl text-[#fee761] drop-shadow-[3px_3px_0_#0b0e17]">
                  Paused
                </h2>
                <p className="mt-2 text-sm text-[#cbd2e1]">
                  Stage {hud.stageIndex + 1} · {hud.stageName}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => engineRef.current?.togglePause()}
                    className="pixel-button px-5 py-2.5 text-[11px] bg-[#3ca35a] hover:bg-[#49b869] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#1e5930] whitespace-nowrap shrink-0"
                  >
                    Resume
                  </button>
                  <button
                    onClick={() => engineRef.current?.restartStage()}
                    className="pixel-button px-5 py-2.5 text-[11px] bg-[#2f3854] hover:bg-[#3e4a6e] text-[#f3f0e6] border-2 border-[#f3f0e6] shadow-[0_4px_0_#111524] whitespace-nowrap shrink-0"
                  >
                    Restart
                  </button>
                  <button
                    onClick={() => engineRef.current?.returnToTitle()}
                    className="pixel-button px-5 py-2.5 text-[11px] bg-[#1e2436] hover:bg-[#2c344d] text-[#cbd2e1] border-2 border-[#cbd2e1]/70 shadow-[0_4px_0_#0b0e17] whitespace-nowrap shrink-0"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            )}

            {/* ROUND SUMMARY OVERLAY */}
            {hud.state === 'ROUND_SUMMARY' && (
              <div className="absolute inset-0 bg-[#141824]/85 flex flex-col items-center justify-center px-6 text-center">
                <span className="font-pixel text-[11px] text-[#7ee072]">Stage Clear</span>
                <h2 className="mt-2 font-pixel text-xl sm:text-3xl text-[#fee761] drop-shadow-[3px_3px_0_#0b0e17]">
                  {hud.stageName}
                </h2>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[500px] text-left bg-[#1e2436] border-2 border-[#f3f0e6]/70 p-4 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Rank</div>
                    <div className="font-pixel text-xl text-[#fee761] mt-1">{hud.clearRank}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Coins</div>
                    <div className="font-pixel text-sm text-[#f3f0e6] mt-2">
                      {hud.coins}/{hud.totalCoinsInStage}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Time Bonus</div>
                    <div className="font-pixel text-sm text-[#7ee072] mt-2">+{hud.timeBonus}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Score</div>
                    <div className="font-pixel text-sm text-[#f3f0e6] mt-2">{hud.score}</div>
                  </div>
                </div>

                <button
                  onClick={() => engineRef.current?.nextStage()}
                  className="pixel-button mt-6 px-7 py-3 text-xs bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] whitespace-nowrap shrink-0"
                >
                  Next Stage
                </button>
              </div>
            )}

            {/* GAME OVER OVERLAY */}
            {hud.state === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-[#141824]/86 flex flex-col items-center justify-center px-6 text-center">
                <h2 className="font-pixel text-2xl sm:text-4xl text-[#ff6e4a] drop-shadow-[3px_3px_0_#0b0e17]">
                  Game Over
                </h2>
                <p className="mt-2 text-sm text-[#cbd2e1]">
                  Stage {hud.stageIndex + 1} · {hud.stageName}
                </p>

                <div className="mt-5 flex items-center gap-6 bg-[#1e2436] border-2 border-[#f3f0e6]/60 px-6 py-3.5 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Score</div>
                    <div className="font-pixel text-base text-[#f3f0e6] mt-1">{hud.score}</div>
                  </div>
                  <div className="h-8 w-px bg-[#f3f0e6]/20" />
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">High Score</div>
                    <div className="font-pixel text-base text-[#fee761] mt-1">{hud.highScore}</div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => engineRef.current?.restartStage()}
                    className="pixel-button px-6 py-3 text-xs bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] whitespace-nowrap shrink-0"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => engineRef.current?.returnToTitle()}
                    className="pixel-button px-5 py-3 text-xs bg-[#1e2436] hover:bg-[#2c344d] text-[#cbd2e1] border-2 border-[#cbd2e1]/70 shadow-[0_4px_0_#0b0e17] whitespace-nowrap shrink-0"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            )}

            {/* VICTORY OVERLAY */}
            {hud.state === 'VICTORY' && (
              <div className="absolute inset-0 bg-[#141824]/70 flex flex-col items-center justify-center px-6 text-center">
                <span className="font-pixel text-[11px] text-[#fee761]">Citadel Conquered</span>
                <h2 className="mt-2 font-pixel text-2xl sm:text-4xl text-[#fffdf7] drop-shadow-[4px_4px_0_#9e2835]">
                  Victory
                </h2>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[520px] bg-[#1e2436]/95 border-2 border-[#fee761] p-4 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Score</div>
                    <div className="font-pixel text-sm text-[#fee761] mt-1.5">{hud.score}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Total Time</div>
                    <div className="font-pixel text-sm text-[#f3f0e6] mt-1.5">{formatTime(hud.totalTime)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Best Combo</div>
                    <div className="font-pixel text-sm text-[#7ee072] mt-1.5">{hud.bestCombo}x</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Rank</div>
                    <div className="font-pixel text-xl text-[#fee761] mt-0.5">{hud.clearRank}</div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => engineRef.current?.startNewGame(0)}
                    className="pixel-button px-7 py-3 text-xs bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] whitespace-nowrap shrink-0"
                  >
                    Play Again
                  </button>
                  <button
                    onClick={() => engineRef.current?.returnToTitle()}
                    className="pixel-button px-5 py-3 text-xs bg-[#1e2436] hover:bg-[#2c344d] text-[#cbd2e1] border-2 border-[#cbd2e1]/70 shadow-[0_4px_0_#0b0e17] whitespace-nowrap shrink-0"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            )}

            {/* Modal: Stages Picker */}
            {activeModal === 'stages' && (
              <div className="absolute inset-0 bg-[#141824]/92 flex flex-col items-center justify-center p-5 sm:p-8">
                <div className="w-full max-w-[540px]">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-pixel text-base sm:text-lg text-[#fee761]">Select Stage</h2>
                    <button
                      onClick={() => setActiveModal(null)}
                      aria-label="Close stages"
                      className="p-2 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {LEVELS.map((lvl, idx) => (
                      <button
                        key={lvl.id}
                        onClick={() => handleStartStage(idx)}
                        className="text-left p-4 bg-[#1e2436] hover:bg-[#29324a] border-2 border-[#f3f0e6]/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#fee761]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-[11px] text-[#fee761]">Stage {idx + 1}</span>
                          <span className="text-[11px] text-[#9fa9c2]">Par {lvl.parTime}s</span>
                        </div>
                        <div className="mt-2 font-semibold text-base text-[#f3f0e6]">{lvl.name}</div>
                        <div className="text-xs text-[#9fa9c2] mt-0.5">{lvl.subtitle}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Modal: Controls Reference */}
            {activeModal === 'controls' && (
              <div className="absolute inset-0 bg-[#141824]/92 flex flex-col items-center justify-center p-5 sm:p-8">
                <div className="w-full max-w-[460px]">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-pixel text-base sm:text-lg text-[#fee761]">Controls</h2>
                    <button
                      onClick={() => setActiveModal(null)}
                      aria-label="Close controls"
                      className="p-2 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-[#f3f0e6]/15 border-2 border-[#f3f0e6]/50 bg-[#1e2436] text-sm">
                    {[
                      ['Move Left / Right', 'Arrow Keys or A / D'],
                      ['Jump (hold for higher)', 'Space, W, Up, or Z'],
                      ['Sword Slash / Break Crates', 'X, J, or Shift'],
                      ['Pause / Resume', 'P or Esc'],
                      ['Restart Stage', 'R'],
                      ['Mute All Audio', 'M'],
                    ].map(([action, keys]) => (
                      <div key={action} className="px-4 py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#cbd2e1]">{action}</span>
                        <span className="font-pixel text-[10px] text-[#fee761] text-right">{keys}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-[#9fa9c2]">
                    Jump on enemies to bounce and chain combos. Slash fiery wisps and wooden crates for hidden gems and hearts.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quiet Utility Bar below Canvas */}
          <div className="px-3 sm:px-5 py-2.5 bg-[#121622] border-t-2 border-[#f3f0e6]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#9fa9c2] hidden sm:flex items-center gap-2">
              <span>Arrows / WASD Move</span>
              <span aria-hidden="true">·</span>
              <span>Space Jump</span>
              <span aria-hidden="true">·</span>
              <span>X / Shift Slash</span>
              <span aria-hidden="true">·</span>
              <span>R Restart</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              {isPlayingOrPaused && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => engineRef.current?.togglePause()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#f3f0e6] bg-[#1e2436] hover:bg-[#2b344d] border border-[#f3f0e6]/25 whitespace-nowrap shrink-0"
                  >
                    {hud.state === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{hud.state === 'PAUSED' ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    onClick={() => engineRef.current?.restartStage()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#f3f0e6] bg-[#1e2436] hover:bg-[#2b344d] border border-[#f3f0e6]/25 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleSfx}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    sfxMuted
                      ? 'text-[#7e89a6] bg-[#141824] border-[#f3f0e6]/15'
                      : 'text-[#fee761] bg-[#1e2436] border-[#fee761]/45'
                  }`}
                >
                  {sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>SFX {sfxMuted ? 'Off' : 'On'}</span>
                </button>

                <button
                  onClick={toggleMusic}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    musicMuted
                      ? 'text-[#7e89a6] bg-[#141824] border-[#f3f0e6]/15'
                      : 'text-[#7ee072] bg-[#1e2436] border-[#7ee072]/45'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Music {musicMuted ? 'Off' : 'On'}</span>
                </button>

                <button
                  onClick={() => setScanlines((s) => !s)}
                  className={`inline-flex items-center px-2.5 py-1.5 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    scanlines
                      ? 'text-[#f3f0e6] bg-[#1e2436] border-[#f3f0e6]/35'
                      : 'text-[#7e89a6] bg-[#141824] border-[#f3f0e6]/15'
                  }`}
                >
                  CRT {scanlines ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Mobile Touch Controls (shown cleanly on narrow screens) */}
        <div className="w-full max-w-[960px] flex md:hidden items-center justify-between gap-4 pt-1 select-none touch-none">
          <div className="flex items-center gap-3">
            <button
              aria-label="Move Left"
              {...touchButtonProps('left')}
              className="w-14 h-14 flex items-center justify-center bg-[#1e2436] active:bg-[#313b59] border-2 border-[#f3f0e6] shadow-[0_4px_0_#0b0e17] text-[#f3f0e6]"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              aria-label="Move Right"
              {...touchButtonProps('right')}
              className="w-14 h-14 flex items-center justify-center bg-[#1e2436] active:bg-[#313b59] border-2 border-[#f3f0e6] shadow-[0_4px_0_#0b0e17] text-[#f3f0e6]"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              aria-label="Slash"
              {...touchButtonProps('attack')}
              className="w-14 h-14 flex items-center justify-center bg-[#f79617] active:bg-[#ffad3b] border-2 border-[#fffdf7] shadow-[0_4px_0_#8a4e05] text-[#181425]"
            >
              <Sword className="w-6 h-6" />
            </button>
            <button
              aria-label="Jump"
              {...touchButtonProps('jump')}
              className="w-14 h-14 flex items-center justify-center bg-[#e0523d] active:bg-[#f0644e] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] text-[#fffdf7]"
            >
              <ArrowUp className="w-6 h-6" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
