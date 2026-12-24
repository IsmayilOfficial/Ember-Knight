import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Feather,
  Flame,
  Gamepad2,
  Hammer,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sword,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { BadgeIcon } from './components/BadgeIcon';
import { BadgesModal } from './components/BadgesModal';
import { BossIntroCard } from './components/BossIntroCard';
import { CampfireHubModal } from './components/CampfireHubModal';
import { CodexModal } from './components/CodexModal';
import { DEFAULT_KEY_BINDINGS, GameCanvas } from './components/GameCanvas';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LevelEditorModal } from './components/LevelEditorModal';
import { PracticeModal } from './components/PracticeModal';
import { RelicIcon, RelicShrineModal } from './components/RelicShrineModal';
import { VictoryCelebration } from './components/VictoryCelebration';
import {
  CAMPFIRE_UPGRADES,
  DEFAULT_META_UPGRADES,
  MetaUpgrades,
  sanitizeMetaUpgrades,
} from './game/campfire';
import { RELIC_MAP, RelicDef, rollShrineChoices } from './game/relics';
import {
  CustomLevelData,
  getUtcDateInt,
  getUtcDateKey,
  loadSavedCustomLevels,
  saveCustomLevels,
  toWasmLevelPayload,
} from './game/customLevels';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_MAP,
  AchievementDef,
  AchievementState,
  EMPTY_ACHIEVEMENT_STATE,
  EMPTY_KILLS_BY_KIND,
  loadAchievementState,
  saveAchievementState,
} from './game/achievements';
import { sound } from './game/audio';
import { GameEngine } from './game/rustEngine';
import type { CommunityLevelRow } from './services/communityLevels';
import {
  sanitizeKnightName,
  submitDailyScore,
  submitEndlessScore,
  submitTimeScore,
} from './services/leaderboard';
import { BOSS_RUSH_LEVELS, LEVELS } from './game/levels';
import { ARMOR_PALETTES, ArmorPaletteId, isArmorUnlocked } from './game/sprites';
import type {
  Difficulty,
  GameMilestoneEvent,
  GameMode,
  HudSnapshot,
  InputState,
  KeyAction,
  KeyBindings,
  SavedProgress,
  StageRecord,
} from './game/types';

const STORAGE_KEY = 'ember_knight_progress_v1';
const TAG_STORAGE_KEY = 'ember_knight_tag_v1';

const VALID_ARMOR_IDS = new Set<string>(ARMOR_PALETTES.map((a) => a.id));

const DEFAULT_PROGRESS: SavedProgress = {
  highScore: 0,
  bestTime: null,
  unlockedStage: 0,
  sfxMuted: false,
  musicMuted: false,
  sfxVolume: 0.85,
  musicVolume: 0.75,
  scanlines: true,
  speedrunTimer: true,
  selectedArmor: 'crimson',
  stageRecords: {},
  campaignCleared: false,
  newGamePlus: false,
  bossRushBestTime: null,
  bestEndlessFloor: 0,
  bestEndlessScore: 0,
  dailyBestTimes: {},
  emberShards: 0,
  purchasedSkins: [],
  clearedCommunityIds: [],
  metaUpgrades: { ...DEFAULT_META_UPGRADES },
  keyBindings: DEFAULT_KEY_BINDINGS,
};

function sanitizeBindings(raw: unknown): KeyBindings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_KEY_BINDINGS };
  const rec = raw as Partial<Record<KeyAction, unknown>>;
  return {
    left: typeof rec.left === 'string' && rec.left ? rec.left : DEFAULT_KEY_BINDINGS.left,
    right: typeof rec.right === 'string' && rec.right ? rec.right : DEFAULT_KEY_BINDINGS.right,
    jump: typeof rec.jump === 'string' && rec.jump ? rec.jump : DEFAULT_KEY_BINDINGS.jump,
    attack: typeof rec.attack === 'string' && rec.attack ? rec.attack : DEFAULT_KEY_BINDINGS.attack,
    dash: typeof rec.dash === 'string' && rec.dash ? rec.dash : DEFAULT_KEY_BINDINGS.dash,
  };
}

function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const selectedArmor =
      typeof parsed.selectedArmor === 'string' && VALID_ARMOR_IDS.has(parsed.selectedArmor)
        ? parsed.selectedArmor
        : 'crimson';
    const stageRecords =
      parsed.stageRecords && typeof parsed.stageRecords === 'object' ? parsed.stageRecords : {};
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      bestTime: typeof parsed.bestTime === 'number' ? parsed.bestTime : null,
      unlockedStage: typeof parsed.unlockedStage === 'number' ? parsed.unlockedStage : 0,
      sfxMuted: Boolean(parsed.sfxMuted),
      musicMuted: Boolean(parsed.musicMuted),
      sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.85,
      musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : 0.75,
      scanlines: parsed.scanlines !== false,
      speedrunTimer: parsed.speedrunTimer !== false,
      selectedArmor,
      stageRecords,
      campaignCleared: Boolean(parsed.campaignCleared) || typeof parsed.bestTime === 'number',
      newGamePlus: Boolean(parsed.newGamePlus),
      bossRushBestTime: typeof parsed.bossRushBestTime === 'number' ? parsed.bossRushBestTime : null,
      bestEndlessFloor: typeof parsed.bestEndlessFloor === 'number' ? parsed.bestEndlessFloor : 0,
      bestEndlessScore: typeof parsed.bestEndlessScore === 'number' ? parsed.bestEndlessScore : 0,
      dailyBestTimes:
        parsed.dailyBestTimes && typeof parsed.dailyBestTimes === 'object'
          ? parsed.dailyBestTimes
          : {},
      emberShards:
        typeof parsed.emberShards === 'number' && Number.isFinite(parsed.emberShards)
          ? Math.max(0, Math.floor(parsed.emberShards))
          : 0,
      purchasedSkins: Array.isArray(parsed.purchasedSkins)
        ? [...new Set(parsed.purchasedSkins.filter((s): s is string => typeof s === 'string' && VALID_ARMOR_IDS.has(s)))]
        : [],
      clearedCommunityIds: Array.isArray(parsed.clearedCommunityIds)
        ? [...new Set(parsed.clearedCommunityIds.filter((s): s is string => typeof s === 'string' && s.length > 0))]
        : [],
      metaUpgrades: sanitizeMetaUpgrades(parsed.metaUpgrades),
      keyBindings: sanitizeBindings(parsed.keyBindings),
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

function formatSpeedTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const wholeSecs = Math.floor(clamped % 60);
  const centis = Math.floor((clamped % 1) * 100);
  return `${mins}:${wholeSecs.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
}

function formatKeyCode(code: string): string {
  if (code === 'Space') return 'Space';
  if (code === 'ArrowLeft') return 'Left';
  if (code === 'ArrowRight') return 'Right';
  if (code === 'ArrowUp') return 'Up';
  if (code === 'ArrowDown') return 'Down';
  if (code === 'ShiftLeft') return 'L-Shift';
  if (code === 'ShiftRight') return 'R-Shift';
  if (code === 'ControlLeft') return 'L-Ctrl';
  if (code === 'ControlRight') return 'R-Ctrl';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export default function App() {
  const initialProgress = useRef<SavedProgress>(loadProgress());
  const engineRef = useRef<GameEngine | null>(null);
  const touchInputRef = useRef<Partial<InputState>>({
    left: false,
    right: false,
    down: false,
    jump: false,
    attack: false,
    dash: false,
  });

  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [newGamePlus, setNewGamePlus] = useState(initialProgress.current.newGamePlus);
  const [selectedMode, setSelectedMode] = useState<GameMode>('campaign');
  const [sfxMuted, setSfxMuted] = useState(initialProgress.current.sfxMuted);
  const [musicMuted, setMusicMuted] = useState(initialProgress.current.musicMuted);
  const [sfxVolume, setSfxVolume] = useState(initialProgress.current.sfxVolume);
  const [musicVolume, setMusicVolume] = useState(initialProgress.current.musicVolume);
  const [scanlines, setScanlines] = useState(initialProgress.current.scanlines);
  const [speedrunTimer, setSpeedrunTimer] = useState(initialProgress.current.speedrunTimer);
  const [unlockedStage, setUnlockedStage] = useState(initialProgress.current.unlockedStage);
  const [bestTime, setBestTime] = useState<number | null>(initialProgress.current.bestTime);
  const [campaignCleared, setCampaignCleared] = useState(initialProgress.current.campaignCleared);
  const [bossRushBestTime, setBossRushBestTime] = useState<number | null>(
    initialProgress.current.bossRushBestTime,
  );
  const bossRushBestRef = useRef<number | null>(bossRushBestTime);
  bossRushBestRef.current = bossRushBestTime;
  const [lastBossRushPrevBest, setLastBossRushPrevBest] = useState<{
    prevBest: number | null;
    newTime: number;
  } | null>(null);
  const [bestEndlessFloor, setBestEndlessFloor] = useState(initialProgress.current.bestEndlessFloor);
  const [bestEndlessScore, setBestEndlessScore] = useState(initialProgress.current.bestEndlessScore);
  const [dailyBestTimes, setDailyBestTimes] = useState<Record<string, number>>(
    initialProgress.current.dailyBestTimes ?? {},
  );
  const dailyBestTimesRef = useRef<Record<string, number>>(dailyBestTimes);
  dailyBestTimesRef.current = dailyBestTimes;
  const todayUtcKey = getUtcDateKey();
  const todayDailyBest = dailyBestTimes[todayUtcKey] ?? null;
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(initialProgress.current.keyBindings);
  const [listeningAction, setListeningAction] = useState<KeyAction | null>(null);
  const [gamepadName, setGamepadName] = useState<string | null>(null);

  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const fbUserRef = useRef<User | null>(null);
  fbUserRef.current = fbUser;
  const [knightTag, setKnightTag] = useState<string>(() => {
    try {
      return window.localStorage.getItem(TAG_STORAGE_KEY) || 'Ember Knight';
    } catch {
      return 'Ember Knight';
    }
  });
  const knightTagRef = useRef<string>(knightTag);
  knightTagRef.current = knightTag;

  const [stageRecords, setStageRecords] = useState<Record<number, StageRecord>>(
    initialProgress.current.stageRecords,
  );
  const stageRecordsRef = useRef<Record<number, StageRecord>>(stageRecords);
  stageRecordsRef.current = stageRecords;
  const [lastStagePrevBest, setLastStagePrevBest] = useState<{
    stageIndex: number;
    prevBest: number | null;
    newTime: number;
  } | null>(null);
  const [activeModal, setActiveModal] = useState<
    'stages' | 'ranks' | 'badges' | 'controls' | 'editor' | 'practice' | 'campfire' | 'codex' | null
  >(null);
  const [emberShards, setEmberShards] = useState<number>(initialProgress.current.emberShards ?? 0);
  const [metaUpgrades, setMetaUpgrades] = useState<MetaUpgrades>(() =>
    sanitizeMetaUpgrades(initialProgress.current.metaUpgrades),
  );
  const [customLevels, setCustomLevels] = useState<CustomLevelData[]>(() => loadSavedCustomLevels());
  const [activeCustomLevelId, setActiveCustomLevelId] = useState<string | null>(null);
  const [clearedCommunityIds, setClearedCommunityIds] = useState<string[]>(
    () => initialProgress.current.clearedCommunityIds ?? [],
  );
  const playingCommunityIdRef = useRef<string | null>(null);
  const [lastPracticeBoss, setLastPracticeBoss] = useState<{ index: number; fullPower: boolean }>({
    index: 0,
    fullPower: false,
  });
  const [startDoubleJump, setStartDoubleJump] = useState(false);
  const [shrineChoices, setShrineChoices] = useState<RelicDef[]>([]);
  const [shrineResumeAfterPick, setShrineResumeAfterPick] = useState(false);
  const [campaignShrinePicked, setCampaignShrinePicked] = useState(false);
  const [campaignShrineChoices, setCampaignShrineChoices] = useState<RelicDef[]>([]);
  const [achievements, setAchievements] = useState<AchievementState>(() => loadAchievementState());
  const achievementsRef = useRef<AchievementState>(achievements);
  achievementsRef.current = achievements;
  const [purchasedSkins, setPurchasedSkins] = useState<string[]>(
    () => initialProgress.current.purchasedSkins ?? [],
  );
  const [selectedArmor, setSelectedArmor] = useState<ArmorPaletteId>(() => {
    const initialId = initialProgress.current.selectedArmor as ArmorPaletteId;
    const def = ARMOR_PALETTES.find((a) => a.id === initialId);
    const savedAch = loadAchievementState();
    return def && isArmorUnlocked(def, savedAch.unlocked, initialProgress.current.purchasedSkins)
      ? initialId
      : 'crimson';
  });
  const selectedArmorRef = useRef<ArmorPaletteId>(selectedArmor);
  selectedArmorRef.current = selectedArmor;
  const prevBossRef = useRef<{ active: boolean; name: string }>({ active: false, name: '' });
  const [bossIntro, setBossIntro] = useState<{ bossName: string; key: number } | null>(null);
  const [toastQueue, setToastQueue] = useState<AchievementDef[]>([]);
  const [stageNewBadges, setStageNewBadges] = useState<AchievementDef[]>([]);

  const isEndlessUnlocked =
    campaignCleared ||
    bestTime !== null ||
    Boolean(
      achievements.unlocked.crown_slayer ||
        achievements.unlocked.volcano_slayer ||
        achievements.unlocked.frost_slayer,
    );
  const isNgPlusUnlocked = isEndlessUnlocked;
  const effectiveNgPlus = isNgPlusUnlocked && newGamePlus;

  const [hud, setHud] = useState<HudSnapshot>({
    state: 'TITLE_MENU',
    mode: 'campaign',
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
    newGamePlus: false,
    bossHp: 0,
    bossMaxHp: 0,
    bossActive: false,
    bossName: 'Crown Golem',
    checkpointReached: false,
    enemiesDefeated: 0,
    totalEnemiesInStage: 0,
    stageBonus: 0,
    timeBonus: 0,
    clearRank: 'A',
    stageDamageTaken: 0,
    hasShield: false,
    fireballCharges: 0,
    relicFoundInStage: false,
    isDashing: false,
    dashCooldownPct: 1,
    endlessFloor: 1,
    bossRushRound: 1,
    bossRushTotal: BOSS_RUSH_LEVELS.length,
    activeRelics: [],
  });

  const prevHudStateRef = useRef<HudSnapshot['state']>('TITLE_MENU');
  const activeRelicsRef = useRef<number[]>([]);
  const hudScoreRef = useRef<number>(0);
  hudScoreRef.current = hud.score;

  const prevVitalsRef = useRef<{ hp: number; coins: number; state: HudSnapshot['state'] }>({
    hp: hud.hp,
    coins: hud.coins,
    state: hud.state,
  });
  const [hpPulse, setHpPulse] = useState<{
    dir: 'gain' | 'loss';
    tick: number;
    from: number;
    to: number;
  } | null>(null);
  const [coinPulseTick, setCoinPulseTick] = useState(0);

  useEffect(() => {
    const prev = prevVitalsRef.current;
    if (hud.state === 'TITLE_MENU') {
      setHpPulse(null);
      setCoinPulseTick(0);
    } else if (prev.state === 'PLAYING' || hud.state === 'PLAYING') {
      if (hud.hp !== prev.hp) {
        setHpPulse((curr) => ({
          dir: hud.hp > prev.hp ? 'gain' : 'loss',
          tick: (curr?.tick ?? 0) + 1,
          from: prev.hp,
          to: hud.hp,
        }));
      }
      if (hud.coins > prev.coins) {
        setCoinPulseTick((t) => t + 1);
      }
    }
    prevVitalsRef.current = { hp: hud.hp, coins: hud.coins, state: hud.state };
  }, [hud.hp, hud.coins, hud.state]);

  useEffect(() => {
    sound.setSfxMuted(sfxMuted);
    sound.setMusicMuted(musicMuted);
    sound.setSfxVolume(sfxVolume);
    sound.setMusicVolume(musicVolume);
  }, [sfxMuted, musicMuted, sfxVolume, musicVolume]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user?.displayName) {
        setKnightTag((prev) => {
          if (prev && prev !== 'Ember Knight') return prev;
          const next = sanitizeKnightName(user.displayName);
          try {
            window.localStorage.setItem(TAG_STORAGE_KEY, next);
          } catch {
            // ignore
          }
          return next;
        });
      }
    });
    return unsubscribe;
  }, []);

  const handleChangeKnightTag = useCallback((tag: string) => {
    setKnightTag(tag);
    try {
      window.localStorage.setItem(TAG_STORAGE_KEY, tag);
    } catch {
      // ignore
    }
  }, []);

  const persistProgress = useCallback(
    (patch: Partial<SavedProgress>) => {
      try {
        const next: SavedProgress = {
          highScore: patch.highScore ?? hud.highScore,
          bestTime: patch.bestTime !== undefined ? patch.bestTime : bestTime,
          unlockedStage: patch.unlockedStage ?? unlockedStage,
          sfxMuted: patch.sfxMuted ?? sfxMuted,
          musicMuted: patch.musicMuted ?? musicMuted,
          sfxVolume: patch.sfxVolume ?? sfxVolume,
          musicVolume: patch.musicVolume ?? musicVolume,
          scanlines: patch.scanlines ?? scanlines,
          speedrunTimer: patch.speedrunTimer ?? speedrunTimer,
          selectedArmor: patch.selectedArmor ?? selectedArmor,
          stageRecords: patch.stageRecords ?? stageRecords,
          campaignCleared: patch.campaignCleared ?? campaignCleared,
          newGamePlus: patch.newGamePlus ?? newGamePlus,
          bossRushBestTime:
            patch.bossRushBestTime !== undefined ? patch.bossRushBestTime : bossRushBestTime,
          bestEndlessFloor: patch.bestEndlessFloor ?? bestEndlessFloor,
          bestEndlessScore: patch.bestEndlessScore ?? bestEndlessScore,
          dailyBestTimes: patch.dailyBestTimes ?? dailyBestTimes,
          emberShards: patch.emberShards ?? emberShards,
          purchasedSkins: patch.purchasedSkins ?? purchasedSkins,
          clearedCommunityIds: patch.clearedCommunityIds ?? clearedCommunityIds,
          metaUpgrades: patch.metaUpgrades ?? metaUpgrades,
          keyBindings: patch.keyBindings ?? keyBindings,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors in restricted environments
      }
    },
    [
      hud.highScore,
      bestTime,
      unlockedStage,
      sfxMuted,
      musicMuted,
      sfxVolume,
      musicVolume,
      scanlines,
      speedrunTimer,
      selectedArmor,
      stageRecords,
      campaignCleared,
      newGamePlus,
      bossRushBestTime,
      bestEndlessFloor,
      bestEndlessScore,
      dailyBestTimes,
      emberShards,
      purchasedSkins,
      clearedCommunityIds,
      metaUpgrades,
      keyBindings,
    ],
  );

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    const prevState = prevHudStateRef.current;
    prevHudStateRef.current = snapshot.state;
    activeRelicsRef.current = snapshot.activeRelics ?? [];
    setHud(snapshot);

    // Trigger retro boss intro splash card on boss encounter start
    const prevBoss = prevBossRef.current;
    const isNowActive = snapshot.state === 'PLAYING' && snapshot.bossActive && snapshot.bossMaxHp > 0;
    if (isNowActive && (!prevBoss.active || prevBoss.name !== snapshot.bossName)) {
      setBossIntro((curr) => ({ bossName: snapshot.bossName, key: (curr?.key ?? 0) + 1 }));
    } else if (!snapshot.bossActive || snapshot.state === 'TITLE_MENU') {
      if (prevBoss.active) {
        setBossIntro(null);
      }
    }
    prevBossRef.current = { active: isNowActive, name: snapshot.bossName };

    if (snapshot.mode === 'campaign' && (snapshot.state === 'ROUND_SUMMARY' || snapshot.state === 'VICTORY')) {
      setUnlockedStage((prev) => {
        const target = Math.min(LEVELS.length - 1, snapshot.stageIndex + (snapshot.state === 'ROUND_SUMMARY' ? 1 : 0));
        return Math.max(prev, target);
      });
    }
    if (snapshot.mode === 'campaign' && snapshot.state === 'VICTORY') {
      setCampaignCleared(true);
      setBestTime((prev) => (prev === null || snapshot.totalTime < prev ? snapshot.totalTime : prev));
      if (prevState !== 'VICTORY' && fbUserRef.current) {
        void submitTimeScore('speedrun', fbUserRef.current, {
          displayName: knightTagRef.current,
          armorId: selectedArmorRef.current,
          difficulty: snapshot.difficulty,
          score: snapshot.score,
          timeSec: snapshot.totalTime,
        }).catch(() => {});
      }
    }
    if (snapshot.mode === 'endless' && snapshot.state === 'GAME_OVER' && prevState !== 'GAME_OVER') {
      if (fbUserRef.current) {
        void submitEndlessScore(fbUserRef.current, {
          displayName: knightTagRef.current,
          armorId: selectedArmorRef.current,
          difficulty: snapshot.difficulty,
          score: snapshot.score,
          floor: snapshot.endlessFloor,
        }).catch(() => {});
      }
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
      sfxVolume,
      musicVolume,
      scanlines,
      speedrunTimer,
      selectedArmor,
      stageRecords,
      campaignCleared,
      newGamePlus,
      bossRushBestTime,
      bestEndlessFloor,
      bestEndlessScore,
      dailyBestTimes,
      emberShards,
      purchasedSkins,
      clearedCommunityIds,
      metaUpgrades,
      keyBindings,
    });
  }, [
    hud.highScore,
    bestTime,
    unlockedStage,
    sfxMuted,
    musicMuted,
    sfxVolume,
    musicVolume,
    scanlines,
    speedrunTimer,
    selectedArmor,
    stageRecords,
    campaignCleared,
    newGamePlus,
    bossRushBestTime,
    bestEndlessFloor,
    bestEndlessScore,
    dailyBestTimes,
    emberShards,
    purchasedSkins,
    clearedCommunityIds,
    metaUpgrades,
    keyBindings,
    persistProgress,
  ]);

  // Keep Rust engine in sync with Campfire Hub upgrades
  useEffect(() => {
    engineRef.current?.setMetaUpgrades(metaUpgrades);
  }, [metaUpgrades]);

  // Check skin collector badge whenever unlocked skins change
  useEffect(() => {
    const unlockedCount = ARMOR_PALETTES.filter((p) =>
      isArmorUnlocked(p, achievements.unlocked, purchasedSkins),
    ).length;
    if (unlockedCount >= 3 && !achievementsRef.current.unlocked.skin_collector) {
      const prev = achievementsRef.current;
      const def = ACHIEVEMENT_MAP.skin_collector;
      if (def) {
        const nextState: AchievementState = {
          ...prev,
          unlocked: { ...prev.unlocked, skin_collector: new Date().toISOString() },
        };
        achievementsRef.current = nextState;
        setAchievements(nextState);
        saveAchievementState(nextState);
        sound.playAchievement();
        setToastQueue((q) => [...q, def]);
      }
    }
  }, [purchasedSkins, achievements.unlocked]);

  // Listen for new custom keybinding when user is remapping a control
  useEffect(() => {
    if (!listeningAction) return;
    const onCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      setKeyBindings((prev) => {
        const next = { ...prev };
        const previousKey = prev[listeningAction];
        for (const act of Object.keys(next) as KeyAction[]) {
          if (act !== listeningAction && next[act] === e.code) {
            next[act] = previousKey;
          }
        }
        next[listeningAction] = e.code;
        return next;
      });
      sound.unlock();
      sound.playSelect();
      setListeningAction(null);
    };
    window.addEventListener('keydown', onCapture, true);
    return () => window.removeEventListener('keydown', onCapture, true);
  }, [listeningAction]);

  // Auto-advance achievement unlock toast queue
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toastQueue]);

  const handleMilestone = useCallback((event: GameMilestoneEvent) => {
    const prev = achievementsRef.current;
    const nextUnlocked = { ...prev.unlocked };
    let nextPerfected = prev.perfectedCoinStages;
    let nextFoundRelics = prev.foundRelics;
    let nextPracticeBosses = prev.practiceDefeatedBosses ?? [];
    let nextDashEvades = prev.dashEvadesCount ?? 0;
    let nextParries = prev.parriesCount ?? 0;
    let nextTotalShards = prev.totalShardsEarned ?? 0;
    let nextKills = prev.killsByKind ?? EMPTY_KILLS_BY_KIND;
    let nextTotalDeaths = prev.totalDeaths ?? 0;
    const newlyUnlocked: AchievementDef[] = [];

    const addShards = (amount: number) => {
      if (amount <= 0) return;
      setEmberShards((s) => s + amount);
      nextTotalShards += amount;
    };

    const tryUnlock = (id: string) => {
      if (nextUnlocked[id]) return;
      const def = ACHIEVEMENT_MAP[id];
      if (!def) return;
      nextUnlocked[id] = new Date().toISOString();
      newlyUnlocked.push(def);
    };

    switch (event.type) {
      case 'enemy_defeated':
        tryUnlock('first_blood');
        if (event.combo >= 4) tryUnlock('combo_master');
        if (event.viaFireball) tryUnlock('power_master');
        if (event.enemyKind && event.enemyKind in nextKills) {
          nextKills = {
            ...nextKills,
            [event.enemyKind]: nextKills[event.enemyKind] + 1,
          };
        }
        break;
      case 'player_died':
        nextTotalDeaths += 1;
        break;
      case 'boss_damaged_fireball':
        tryUnlock('power_master');
        break;
      case 'dash_evaded':
        tryUnlock('dash_evade');
        nextDashEvades += 1;
        if (nextDashEvades >= 3) tryUnlock('evade_master');
        break;
      case 'pogo_bounce':
        tryUnlock('pogo_master');
        break;
      case 'projectile_parried':
        tryUnlock('first_parry');
        nextParries += 1;
        if (nextParries >= 5) tryUnlock('parry_master');
        break;
      case 'crate_broken':
        if (event.cratesInRun >= 3) tryUnlock('crate_smasher');
        break;
      case 'relic_found':
        tryUnlock('relic_finder');
        if (!nextFoundRelics.includes(event.stageIndex)) {
          nextFoundRelics = [...nextFoundRelics, event.stageIndex].sort((a, b) => a - b);
        }
        if (LEVELS.every((_, idx) => nextFoundRelics.includes(idx))) {
          tryUnlock('all_relics');
        }
        break;
      case 'all_coins_in_stage':
        tryUnlock('coin_sweeper');
        if (!nextPerfected.includes(event.stageIndex)) {
          nextPerfected = [...nextPerfected, event.stageIndex].sort((a, b) => a - b);
        }
        if (LEVELS.every((_, idx) => nextPerfected.includes(idx))) {
          tryUnlock('full_vault');
        }
        break;
      case 'boss_defeated':
        addShards(event.isFinalBoss ? 50 : 35);
        nextKills = { ...nextKills, boss: nextKills.boss + 1 };
        if (event.bossVariant === 'citadel') {
          tryUnlock('crown_slayer');
        }
        if (event.bossVariant === 'volcano') {
          tryUnlock('volcano_slayer');
          setCampaignCleared(true);
        }
        if (event.bossVariant === 'frost') {
          tryUnlock('frost_slayer');
          setCampaignCleared(true);
        }
        if (event.isFinalBoss && event.damageTakenDuringBoss === 0) {
          tryUnlock('flawless_boss');
        }
        break;
      case 'boss_rush_cleared': {
        addShards(80);
        tryUnlock('boss_rusher');
        const prevBest = bossRushBestRef.current;
        setLastBossRushPrevBest({ prevBest, newTime: event.totalTime });
        setBossRushBestTime((curr) => (curr === null || event.totalTime < curr ? event.totalTime : curr));
        if (fbUserRef.current) {
          void submitTimeScore('boss_rush', fbUserRef.current, {
            displayName: knightTagRef.current,
            armorId: selectedArmorRef.current,
            difficulty: event.difficulty,
            score: hudScoreRef.current,
            timeSec: event.totalTime,
          }).catch(() => {});
        }
        break;
      }
      case 'endless_floor_reached':
        addShards(10);
        if (event.floor >= 5) tryUnlock('tower_climber');
        setBestEndlessFloor((curr) => Math.max(curr, event.floor));
        setBestEndlessScore((curr) => Math.max(curr, event.score));
        break;
      case 'practice_boss_defeated':
        if (event.damageTakenDuringBoss === 0) tryUnlock('practice_nohit');
        if (!nextPracticeBosses.includes(event.bossIndex)) {
          nextPracticeBosses = [...nextPracticeBosses, event.bossIndex].sort((a, b) => a - b);
        }
        if ([0, 1, 2, 3, 4, 5].every((idx) => nextPracticeBosses.includes(idx))) {
          tryUnlock('practice_all');
        }
        break;
      case 'custom_stage_cleared': {
        addShards(15);
        tryUnlock('forge_clear');
        const commId = playingCommunityIdRef.current;
        if (commId) {
          setClearedCommunityIds((curr) => (curr.includes(commId) ? curr : [...curr, commId]));
        }
        break;
      }
      case 'daily_cleared': {
        addShards(45);
        tryUnlock('daily_clear');
        if (event.damageTaken === 0) tryUnlock('daily_flawless');
        const dateKey = event.dateKey || getUtcDateKey();
        const prevBest = dailyBestTimesRef.current[dateKey];
        if (prevBest === undefined || event.totalTime < prevBest) {
          const updated = { ...dailyBestTimesRef.current, [dateKey]: event.totalTime };
          dailyBestTimesRef.current = updated;
          setDailyBestTimes(updated);
        }
        if (fbUserRef.current) {
          void submitDailyScore(fbUserRef.current, {
            dateKey,
            displayName: knightTagRef.current,
            armorId: selectedArmorRef.current,
            difficulty: event.difficulty,
            score: event.score,
            timeSec: event.totalTime,
          }).catch(() => {});
        }
        break;
      }
      case 'score_reached':
        if (event.score >= 5000) tryUnlock('high_scorer');
        break;
      case 'shrine_offer': {
        const rolled = rollShrineChoices(activeRelicsRef.current, 3);
        if (rolled.length > 0) {
          if (prevHudStateRef.current === 'PLAYING') {
            engineRef.current?.togglePause();
          }
          setShrineChoices(rolled);
          setShrineResumeAfterPick(true);
        }
        break;
      }
      case 'stage_cleared': {
        const bonusShards =
          25 +
          (event.clearRank === 'S' ? 15 : 0) +
          (event.difficulty === 'hard' ? 15 : 0) +
          (event.newGamePlus ? 20 : 0);
        addShards(bonusShards);
        setCampaignShrinePicked(false);
        if (event.stageIndex + 1 >= event.stageCount) {
          setCampaignCleared(true);
          setCampaignShrineChoices([]);
        } else {
          setCampaignShrineChoices(rollShrineChoices(activeRelicsRef.current, 3));
        }
        const prevRec = stageRecordsRef.current[event.stageIndex];
        const prevBest = prevRec ? prevRec.bestTime : null;
        setLastStagePrevBest({
          stageIndex: event.stageIndex,
          prevBest,
          newTime: event.stageTime,
        });
        const nextRec: StageRecord = {
          bestTime: prevRec ? Math.min(prevRec.bestTime, event.stageTime) : event.stageTime,
          bestScore: prevRec ? Math.max(prevRec.bestScore, event.score) : event.score,
          bestCoins: prevRec ? Math.max(prevRec.bestCoins, event.coins) : event.coins,
        };
        const updatedRecords = { ...stageRecordsRef.current, [event.stageIndex]: nextRec };
        stageRecordsRef.current = updatedRecords;
        setStageRecords(updatedRecords);

        if (event.allCoinsCollected) {
          tryUnlock('coin_sweeper');
          if (!nextPerfected.includes(event.stageIndex)) {
            nextPerfected = [...nextPerfected, event.stageIndex].sort((a, b) => a - b);
          }
          if (LEVELS.every((_, idx) => nextPerfected.includes(idx))) {
            tryUnlock('full_vault');
          }
        }
        if (event.parTime - event.stageTime >= 15) tryUnlock('speed_runner');
        if (event.clearRank === 'S') tryUnlock('s_rank');
        if (event.damageTaken === 0) tryUnlock('no_hit_stage');
        if (event.stageIndex + 1 >= event.stageCount && event.difficulty === 'hard') {
          tryUnlock('hard_victory');
        }
        if (event.stageIndex + 1 >= event.stageCount && event.newGamePlus) {
          tryUnlock('ng_plus_victory');
        }
        break;
      }
    }

    if (nextTotalShards >= 150) {
      tryUnlock('ember_tycoon');
    }

    const perfectedChanged = nextPerfected !== prev.perfectedCoinStages;
    const relicsChanged = nextFoundRelics !== prev.foundRelics;
    const practiceChanged = nextPracticeBosses !== (prev.practiceDefeatedBosses ?? []);
    const evadesChanged = nextDashEvades !== (prev.dashEvadesCount ?? 0);
    const parriesChanged = nextParries !== (prev.parriesCount ?? 0);
    const shardsChanged = nextTotalShards !== (prev.totalShardsEarned ?? 0);
    const killsChanged = nextKills !== (prev.killsByKind ?? EMPTY_KILLS_BY_KIND);
    const deathsChanged = nextTotalDeaths !== (prev.totalDeaths ?? 0);
    if (
      newlyUnlocked.length > 0 ||
      perfectedChanged ||
      relicsChanged ||
      practiceChanged ||
      evadesChanged ||
      parriesChanged ||
      shardsChanged ||
      killsChanged ||
      deathsChanged
    ) {
      const nextState: AchievementState = {
        unlocked: nextUnlocked,
        perfectedCoinStages: nextPerfected,
        foundRelics: nextFoundRelics,
        practiceDefeatedBosses: nextPracticeBosses,
        dashEvadesCount: nextDashEvades,
        parriesCount: nextParries,
        totalShardsEarned: nextTotalShards,
        killsByKind: nextKills,
        totalDeaths: nextTotalDeaths,
      };
      achievementsRef.current = nextState;
      setAchievements(nextState);
      saveAchievementState(nextState);
    }

    if (newlyUnlocked.length > 0) {
      sound.playAchievement();
      setToastQueue((q) => [...q, ...newlyUnlocked]);
      setStageNewBadges((curr) => {
        const existingIds = new Set(curr.map((b) => b.id));
        const uniqueNew = newlyUnlocked.filter((b) => !existingIds.has(b.id));
        return uniqueNew.length > 0 ? [...curr, ...uniqueNew] : curr;
      });
    }
  }, []);

  const unlockBadge = useCallback((id: string) => {
    const prev = achievementsRef.current;
    if (prev.unlocked[id]) return;
    const def = ACHIEVEMENT_MAP[id];
    if (!def) return;
    const nextState: AchievementState = {
      ...prev,
      unlocked: { ...prev.unlocked, [id]: new Date().toISOString() },
    };
    achievementsRef.current = nextState;
    setAchievements(nextState);
    saveAchievementState(nextState);
    sound.playAchievement();
    setToastQueue((q) => [...q, def]);
  }, []);

  const handleResetAchievements = useCallback(() => {
    achievementsRef.current = EMPTY_ACHIEVEMENT_STATE;
    setAchievements(EMPTY_ACHIEVEMENT_STATE);
    saveAchievementState(EMPTY_ACHIEVEMENT_STATE);
    setSelectedArmor('crimson');
    setStageNewBadges([]);
    setToastQueue([]);
  }, []);

  const handleEngineReady = useCallback((engine: GameEngine) => {
    engineRef.current = engine;
    engine.setHighScore(initialProgress.current.highScore);
    engine.setMetaUpgrades(sanitizeMetaUpgrades(initialProgress.current.metaUpgrades));
  }, []);

  const handleBuyUpgrade = useCallback(
    (key: keyof MetaUpgrades, cost: number) => {
      setEmberShards((curr) => {
        if (curr < cost) return curr;
        sound.unlock();
        sound.playPowerup();
        setMetaUpgrades((prev) => {
          const nextLv = prev[key] + 1;
          const def = CAMPFIRE_UPGRADES.find((u) => u.key === key);
          unlockBadge('campfire_upgrade');
          if (def && nextLv >= def.maxLevel) {
            unlockBadge('campfire_max');
          }
          return { ...prev, [key]: nextLv };
        });
        return curr - cost;
      });
    },
    [unlockBadge],
  );

  const handleBuySkin = useCallback(
    (id: ArmorPaletteId, cost: number) => {
      setEmberShards((curr) => {
        if (curr < cost) return curr;
        sound.unlock();
        sound.playPowerup();
        setPurchasedSkins((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setSelectedArmor(id);
        return curr - cost;
      });
    },
    [],
  );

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

  const clearShrineState = useCallback(() => {
    setShrineChoices([]);
    setShrineResumeAfterPick(false);
    setCampaignShrinePicked(false);
    setCampaignShrineChoices([]);
  }, []);

  const handlePickRelic = useCallback(
    (relic: RelicDef) => {
      sound.unlock();
      sound.playSelect();
      engineRef.current?.grantRelic(relic.id);
      if (!activeRelicsRef.current.includes(relic.id)) {
        activeRelicsRef.current = [...activeRelicsRef.current, relic.id];
      }
      setShrineChoices([]);
      if (shrineResumeAfterPick) {
        setShrineResumeAfterPick(false);
        if (prevHudStateRef.current === 'PAUSED') {
          engineRef.current?.togglePause();
        }
      } else {
        setCampaignShrinePicked(true);
        setCampaignShrineChoices([]);
      }
    },
    [shrineResumeAfterPick],
  );

  const handleSkipShrine = useCallback(() => {
    sound.unlock();
    sound.playSelect();
    setShrineChoices([]);
    if (shrineResumeAfterPick) {
      setShrineResumeAfterPick(false);
      if (prevHudStateRef.current === 'PAUSED') {
        engineRef.current?.togglePause();
      }
    } else {
      setCampaignShrinePicked(true);
      setCampaignShrineChoices([]);
    }
  }, [shrineResumeAfterPick]);

  const handlePauseShortcut = useCallback(() => {
    if (shrineChoices.length > 0) {
      handleSkipShrine();
      return;
    }
    if (activeModal) {
      setListeningAction(null);
      setActiveModal(null);
      return;
    }
    engineRef.current?.togglePause();
  }, [activeModal, shrineChoices.length, handleSkipShrine]);

  const handleRestartShortcut = useCallback(() => {
    setActiveModal(null);
    clearShrineState();
    engineRef.current?.restartStage();
  }, [clearShrineState]);

  const launchSelectedMode = (modeOverride?: GameMode) => {
    const mode = modeOverride ?? selectedMode;
    if (mode !== 'custom') {
      playingCommunityIdRef.current = null;
    }
    setActiveModal(null);
    clearShrineState();
    setStageNewBadges([]);
    setLastBossRushPrevBest(null);
    if (mode === 'boss_rush') {
      engineRef.current?.startBossRush();
      if (startDoubleJump) engineRef.current?.grantRelic(0);
    } else if (mode === 'endless') {
      if (!isEndlessUnlocked) return;
      engineRef.current?.startEndlessTower();
      if (startDoubleJump) engineRef.current?.grantRelic(0);
    } else if (mode === 'daily') {
      engineRef.current?.startDaily(getUtcDateInt());
      if (startDoubleJump) engineRef.current?.grantRelic(0);
    } else if (mode === 'practice') {
      engineRef.current?.startPractice(lastPracticeBoss.index, lastPracticeBoss.fullPower);
      if (startDoubleJump) engineRef.current?.grantRelic(0);
    } else if (mode === 'custom') {
      const target =
        customLevels.find((l) => l.id === activeCustomLevelId) ?? customLevels[0];
      if (target) {
        engineRef.current?.startCustomLevel(toWasmLevelPayload(target));
        if (startDoubleJump) engineRef.current?.grantRelic(0);
      } else {
        setActiveModal('editor');
      }
    } else {
      engineRef.current?.startNewGame(0);
    }
  };

  const handlePlayCustomLevel = (level: CustomLevelData) => {
    playingCommunityIdRef.current = null;
    setActiveCustomLevelId(level.id);
    setSelectedMode('custom');
    setActiveModal(null);
    clearShrineState();
    setStageNewBadges([]);
    engineRef.current?.startCustomLevel(toWasmLevelPayload(level));
    if (startDoubleJump) engineRef.current?.grantRelic(0);
  };

  const handlePlayCommunityLevel = (row: CommunityLevelRow, level: CustomLevelData) => {
    playingCommunityIdRef.current = row.id;
    setSelectedMode('custom');
    setActiveModal(null);
    clearShrineState();
    setStageNewBadges([]);
    engineRef.current?.startCustomLevel(toWasmLevelPayload(level));
    if (startDoubleJump) engineRef.current?.grantRelic(0);
  };

  const handleSaveCustomLevels = (next: CustomLevelData[]) => {
    setCustomLevels(next);
    saveCustomLevels(next);
  };

  const handleStartPractice = (bossIndex: number, fullPower: boolean) => {
    playingCommunityIdRef.current = null;
    setLastPracticeBoss({ index: bossIndex, fullPower });
    setSelectedMode('practice');
    setActiveModal(null);
    clearShrineState();
    setStageNewBadges([]);
    engineRef.current?.startPractice(bossIndex, fullPower);
    if (startDoubleJump) engineRef.current?.grantRelic(0);
  };

  const handleReturnToTitle = () => {
    playingCommunityIdRef.current = null;
    engineRef.current?.returnToTitle();
  };

  const handlePrimaryHeaderAction = () => {
    setActiveModal(null);
    if (shrineChoices.length > 0) return;
    if (hud.state === 'PLAYING' || hud.state === 'PAUSED') {
      engineRef.current?.togglePause();
    } else {
      launchSelectedMode();
    }
  };

  const handleStartStage = (index: number) => {
    playingCommunityIdRef.current = null;
    setActiveModal(null);
    clearShrineState();
    setStageNewBadges([]);
    setSelectedMode('campaign');
    engineRef.current?.startNewGame(index);
  };

  const updateTouch = (key: keyof InputState, pressed: boolean) => {
    sound.unlock();
    touchInputRef.current[key] = pressed;
    engineRef.current?.setInput({
      left: Boolean(touchInputRef.current.left),
      right: Boolean(touchInputRef.current.right),
      down: Boolean(touchInputRef.current.down),
      jump: Boolean(touchInputRef.current.jump),
      attack: Boolean(touchInputRef.current.attack),
      dash: Boolean(touchInputRef.current.dash),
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
            handleReturnToTitle();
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
                playingCommunityIdRef.current = null;
                engineRef.current?.startNewGame(0);
              } else {
                handleReturnToTitle();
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
            onClick={() => setActiveModal('campfire')}
            className="hover:text-[#ff9f40] transition-colors whitespace-nowrap shrink-0"
          >
            Campfire
          </button>
          <button
            onClick={() => setActiveModal('codex')}
            className="hover:text-[#7ee072] transition-colors whitespace-nowrap shrink-0"
          >
            Codex
          </button>
          <button
            onClick={() => setActiveModal('ranks')}
            className="hover:text-[#f3f0e6] transition-colors whitespace-nowrap shrink-0"
          >
            Ranks
          </button>
          <button
            onClick={() => setActiveModal('badges')}
            className="hover:text-[#f3f0e6] transition-colors whitespace-nowrap shrink-0"
          >
            Badges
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
            {/* HP Hearts & Active Power-Ups */}
            <div className="flex items-center gap-3" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              <div className="flex items-center gap-2">
                <span className="text-[#9fa9c2] text-[10px]">HP</span>
                <div
                  key={hpPulse?.dir === 'loss' ? `hp-loss-${hpPulse.tick}` : 'hp-row'}
                  className={`flex items-center gap-1 ${hpPulse?.dir === 'loss' ? 'hud-hp-row-shake' : ''}`}
                >
                  {Array.from({ length: hud.maxHp }).map((_, i) => {
                    const isFilled = i < hud.hp;
                    const wasGained =
                      hpPulse?.dir === 'gain' && i >= hpPulse.from && i < hpPulse.to;
                    const wasLost =
                      hpPulse?.dir === 'loss' && i >= hpPulse.to && i < hpPulse.from;
                    const isLowPulse =
                      hud.state === 'PLAYING' && hud.hp === 1 && isFilled && !wasGained;
                    const animClass = wasGained
                      ? 'hud-pop-heart-gain'
                      : wasLost
                        ? 'hud-pop-heart-loss'
                        : isLowPulse
                          ? 'hud-low-hp-pulse'
                          : '';
                    return (
                      <span
                        key={`${i}-${wasGained || wasLost ? hpPulse?.tick : 0}`}
                        className={`inline-block w-3 h-3 sm:w-3.5 sm:h-3.5 border border-[#181425] transition-colors duration-150 ${
                          isFilled
                            ? 'bg-[#e43b44] shadow-[inset_1px_1px_0_#ff99a1]'
                            : 'bg-[#2c3348]'
                        } ${animClass}`}
                      />
                    );
                  })}
                </div>
              </div>
              {hud.hasShield && (
                <div className="flex items-center gap-1 text-[#64e3ff] text-[10px]" title="Aegis Shield active">
                  <span className="inline-block w-2.5 h-2.5 bg-[#64e3ff] border border-[#1e469e]" />
                  <span>SHD</span>
                </div>
              )}
              {hud.fireballCharges > 0 && (
                <div className="flex items-center gap-1 text-[#ff9f40] text-[10px]" title="Fireball charges">
                  <span className="inline-block w-2.5 h-2.5 bg-[#ff5e3a] border border-[#fee761]" />
                  <span>x{hud.fireballCharges}</span>
                </div>
              )}
              {isPlayingOrPaused && (
                <div
                  className={`hidden sm:flex items-center gap-1 text-[10px] ${
                    hud.dashCooldownPct >= 1 ? 'text-[#7ce8ff]' : 'text-[#6e7994]'
                  }`}
                  title="Dash Dodge readiness"
                >
                  <span
                    className={`inline-block w-2 h-2 border border-[#181425] ${
                      hud.dashCooldownPct >= 1 ? 'bg-[#64e3ff]' : 'bg-[#2c3348]'
                    }`}
                  />
                  <span>DSH</span>
                </div>
              )}
              {(hud.activeRelics?.length ?? 0) > 0 && (
                <div className="flex items-center gap-1" title="Active Run Relics">
                  {(hud.activeRelics ?? []).map((id) => {
                    const def = RELIC_MAP[id];
                    if (!def) return null;
                    return (
                      <span
                        key={id}
                        title={`${def.name}: ${def.description}`}
                        className="inline-flex items-center justify-center w-5 h-5 bg-[#1a2030] border"
                        style={{ borderColor: def.accent, color: def.accent }}
                      >
                        <RelicIcon symbol={def.symbol} className="w-3 h-3" />
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Center Telemetry */}
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-1.5">
                <span
                  key={`coin-icon-${coinPulseTick}`}
                  className={`inline-block w-2.5 h-2.5 bg-[#fee761] border border-[#b07d14] ${
                    coinPulseTick > 0 ? 'hud-pop-coin-icon' : ''
                  }`}
                />
                <span
                  key={`coin-val-${coinPulseTick}`}
                  className={`inline-block text-[#fee761] ${coinPulseTick > 0 ? 'hud-pop-coin' : ''}`}
                >
                  {hud.coins}
                  <span className="text-[#6e7994]">/{hud.totalCoinsInStage}</span>
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-2 text-[#cbd2e1]">
                {hud.newGamePlus && (
                  <span className="px-1.5 py-0.5 bg-[#ff5e3a] text-[#fffdf7] text-[9px] leading-none">
                    NG+
                  </span>
                )}
                <span className="text-[#6e7994]">
                  {hud.mode === 'endless'
                    ? 'FLR'
                    : hud.mode === 'boss_rush'
                      ? 'RUSH'
                      : hud.mode === 'daily'
                        ? 'DAY'
                        : hud.mode === 'practice'
                          ? 'PRAC'
                          : hud.mode === 'custom'
                            ? 'FORGE'
                            : 'STG'}
                </span>
                <span>
                  {hud.mode === 'endless'
                    ? hud.endlessFloor
                    : hud.mode === 'boss_rush'
                      ? `${hud.bossRushRound}/${hud.bossRushTotal}`
                      : hud.mode === 'daily'
                        ? todayUtcKey.slice(5)
                        : hud.mode === 'practice'
                          ? `B${hud.bossRushRound}`
                          : hud.mode === 'custom'
                            ? '1/1'
                            : `${hud.stageIndex + 1}/${hud.stageCount}`}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[#cbd2e1]">
                <span className="text-[#6e7994]">TIME</span>
                <span>{formatTime(hud.mode === 'campaign' ? hud.stageTime : hud.totalTime)}</span>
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
              onMilestone={handleMilestone}
              onGamepadChange={setGamepadName}
              initialHighScore={initialProgress.current.highScore}
              difficulty={difficulty}
              newGamePlus={effectiveNgPlus}
              armorId={selectedArmor}
              keyBindings={keyBindings}
              suspendKeyboard={
                Boolean(listeningAction) ||
                activeModal === 'ranks' ||
                activeModal === 'editor' ||
                activeModal === 'codex' ||
                shrineChoices.length > 0
              }
              scanlines={scanlines}
              onTogglePauseShortcut={handlePauseShortcut}
              onRestartShortcut={handleRestartShortcut}
              onToggleMuteShortcut={toggleAllMuteShortcut}
              externalInputRef={touchInputRef}
            />

            {/* Low-HP pulse vignette around edges when down to last heart */}
            {hud.state === 'PLAYING' && hud.hp === 1 && (
              <div
                className="pointer-events-none absolute inset-0 z-10 low-hp-vignette"
                aria-hidden="true"
              />
            )}

            {/* Dramatic retro Boss Intro splash card */}
            {hud.state === 'PLAYING' && bossIntro && (
              <BossIntroCard bossName={bossIntro.bossName} showKey={bossIntro.key} />
            )}

            {/* Live Achievement Unlock Toast (non-blocking) */}
            {toastQueue.length > 0 && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-3.5 py-2 bg-[#121622]/95 border-2 border-[#fee761] shadow-[0_4px_0_#0b0e17] max-w-[92%]"
              >
                <BadgeIcon
                  icon={toastQueue[0].icon}
                  accent={toastQueue[0].accent}
                  unlocked
                  size={22}
                />
                <div className="min-w-0">
                  <div className="font-pixel text-[8px] text-[#fee761]">Badge Unlocked</div>
                  <div className="mt-0.5 text-xs font-semibold text-[#f3f0e6] truncate">
                    {toastQueue[0].title}{' '}
                    <span className="text-[#7ee072] font-normal">+{toastQueue[0].points} pts</span>
                  </div>
                </div>
              </div>
            )}

            {/* Boss Health Bar inside bottom edge only during boss fight */}
            {hud.bossActive && hud.bossMaxHp > 0 && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[72%] max-w-[420px] bg-[#141824]/90 border-2 border-[#f3f0e6] px-3 py-1.5">
                <div className="flex items-center justify-between font-pixel text-[9px] text-[#fee761] mb-1">
                  <span>{hud.bossName}</span>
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
              <div
                key={`combo-${hud.combo}`}
                className={`pointer-events-none absolute top-3 right-3 font-pixel text-[11px] sm:text-xs hud-pop-combo ${
                  hud.combo >= 10
                    ? 'text-[#fff6bd] drop-shadow-[2px_2px_0_#9e2835]'
                    : hud.combo >= 6
                      ? 'text-[#ff9f40] drop-shadow-[2px_2px_0_#181425]'
                      : 'text-[#fee761] drop-shadow-[2px_2px_0_#181425]'
                }`}
              >
                {hud.combo}x Combo
              </div>
            )}

            {/* Stage / Floor / Round micro-banner on opening seconds */}
            {hud.state === 'PLAYING' && hud.stageTime < 2.2 && (
              <div className="pointer-events-none absolute top-3 left-3 font-pixel text-[10px] sm:text-[11px] text-[#fffdf7] drop-shadow-[2px_2px_0_#181425]">
                {hud.mode === 'endless'
                  ? `Tower Floor ${hud.endlessFloor} · ${hud.stageName}`
                  : hud.mode === 'boss_rush'
                    ? `Boss Rush ${hud.bossRushRound}/${hud.bossRushTotal} · ${hud.stageName}`
                    : hud.mode === 'daily'
                      ? `Daily Challenge · ${hud.stageName}`
                      : hud.mode === 'practice'
                        ? `Practice Arena · ${hud.bossName}`
                        : hud.mode === 'custom'
                          ? `Custom Stage · ${hud.stageName}`
                          : `Stage ${hud.stageIndex + 1} · ${hud.stageName}`}
              </div>
            )}

            {/* Toggleable Speedrun Split Timer */}
            {hud.state === 'PLAYING' && speedrunTimer && hud.stageTime >= 2.2 && (() => {
              const displayTime = hud.mode === 'boss_rush' ? hud.totalTime : hud.stageTime;
              const pb =
                hud.mode === 'campaign'
                  ? stageRecords[hud.stageIndex]?.bestTime
                  : hud.mode === 'boss_rush'
                    ? bossRushBestTime ?? undefined
                    : undefined;
              const delta = pb !== undefined ? displayTime - pb : null;
              return (
                <div className="pointer-events-none absolute top-2.5 left-3 font-pixel text-[9px] sm:text-[10px] tabular-nums drop-shadow-[2px_2px_0_#181425] flex items-center gap-2">
                  <span className="text-[#fffdf7]">{formatSpeedTime(displayTime)}</span>
                  {pb !== undefined && (
                    <>
                      <span className="text-[#cbd2e1]">PB {formatSpeedTime(pb)}</span>
                      {delta !== null && (
                        <span className={delta <= 0 ? 'text-[#7ee072]' : 'text-[#ff9f40]'}>
                          {delta <= 0 ? `${delta.toFixed(1)}s` : `+${delta.toFixed(1)}s`}
                        </span>
                      )}
                    </>
                  )}
                  {hud.mode === 'endless' && bestEndlessFloor > 0 && (
                    <span className="text-[#7ee072]">Best F{bestEndlessFloor}</span>
                  )}
                </div>
              );
            })()}

            {/* TITLE OVERLAY (live sunlit game world animates behind!) */}
            {hud.state === 'TITLE_MENU' && !activeModal && (
              <div className="absolute inset-0 bg-gradient-to-b from-[#141824]/45 via-[#141824]/30 to-[#141824]/65 flex flex-col items-center justify-center px-4 sm:px-6 text-center">
                <h1 className="font-pixel text-2xl sm:text-4xl md:text-5xl text-[#fee761] drop-shadow-[4px_4px_0_#181425] leading-snug tracking-wide text-balance">
                  Ember Knight
                </h1>
                <p className="mt-2 text-xs sm:text-sm font-medium text-[#f4f0e8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] max-w-md">
                  Six pixel worlds, aerial pogo, dash-strike, and 8-bit chiptunes.
                </p>

                {/* Mode & Difficulty selectors */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-[#141824]/85 border-2 border-[#f3f0e6]/70">
                    {(
                      [
                        { id: 'campaign', label: 'Campaign' },
                        { id: 'daily', label: 'Daily' },
                        { id: 'boss_rush', label: 'Boss Rush' },
                        { id: 'endless', label: 'Endless Tower' },
                      ] as const
                    ).map((m) => {
                      const locked = m.id === 'endless' && !isEndlessUnlocked;
                      return (
                        <button
                          key={m.id}
                          onClick={() => {
                            if (locked) return;
                            sound.unlock();
                            sound.playSelect();
                            setSelectedMode(m.id);
                          }}
                          disabled={locked}
                          title={locked ? 'Clear the campaign to unlock Endless Tower' : m.label}
                          className={`pixel-button inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0 ${
                            selectedMode === m.id
                              ? 'bg-[#fee761] text-[#181425]'
                              : locked
                                ? 'text-[#6e7994] opacity-70 cursor-not-allowed'
                                : 'text-[#cbd2e1] hover:text-[#ffffff]'
                          }`}
                        >
                          {locked && <Lock className="w-2.5 h-2.5" />}
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-[#141824]/85 border-2 border-[#f3f0e6]/70">
                    <button
                      onClick={() => {
                        sound.unlock();
                        sound.playSelect();
                        setDifficulty('normal');
                      }}
                      className={`pixel-button px-2.5 py-1.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0 ${
                        difficulty === 'normal'
                          ? 'bg-[#fee761] text-[#181425]'
                          : 'text-[#cbd2e1] hover:text-[#ffffff]'
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      onClick={() => {
                        sound.unlock();
                        sound.playSelect();
                        setDifficulty('hard');
                      }}
                      className={`pixel-button px-2.5 py-1.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0 ${
                        difficulty === 'hard'
                          ? 'bg-[#e0523d] text-[#fffdf7]'
                          : 'text-[#cbd2e1] hover:text-[#ffffff]'
                      }`}
                    >
                      Hard 2x
                    </button>
                    <button
                      onClick={() => {
                        if (!isNgPlusUnlocked) return;
                        sound.unlock();
                        sound.playSelect();
                        setNewGamePlus((v) => !v);
                      }}
                      disabled={!isNgPlusUnlocked}
                      title={
                        isNgPlusUnlocked
                          ? 'New Game Plus: tougher foes, 1 fireball, 2x score'
                          : 'Clear the campaign to unlock NG+'
                      }
                      className={`pixel-button inline-flex items-center gap-1 px-2.5 py-1.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0 ${
                        effectiveNgPlus
                          ? 'bg-[#ff9f40] text-[#181425]'
                          : !isNgPlusUnlocked
                            ? 'text-[#6e7994] opacity-65 cursor-not-allowed'
                            : 'text-[#cbd2e1] hover:text-[#ffffff]'
                      }`}
                    >
                      {!isNgPlusUnlocked && <Lock className="w-2.5 h-2.5" />}
                      <span>NG+</span>
                    </button>
                    <button
                      onClick={() => {
                        sound.unlock();
                        sound.playSelect();
                        setStartDoubleJump((v) => !v);
                      }}
                      title="Start Boss Rush, Endless, Daily, Practice, and Custom runs with Feather Boots (Double Jump). Campaign earns relics at Shrines."
                      className={`pixel-button inline-flex items-center gap-1 px-2.5 py-1.5 text-[9px] sm:text-[10px] whitespace-nowrap shrink-0 ${
                        startDoubleJump
                          ? 'bg-[#64e3ff] text-[#181425]'
                          : 'text-[#cbd2e1] hover:text-[#ffffff]'
                      }`}
                    >
                      <Feather className="w-2.5 h-2.5" />
                      <span>2x Jump</span>
                    </button>
                  </div>
                </div>

                {/* Primary Start CTA + Practice & Level Forge Shortcuts */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    onClick={() => launchSelectedMode()}
                    className="pixel-button px-8 py-3 text-xs sm:text-sm bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-[3px] border-[#fffdf7] shadow-[0_5px_0_#7d2219] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fee761]"
                  >
                    {selectedMode === 'boss_rush'
                      ? 'Start Boss Rush'
                      : selectedMode === 'daily'
                        ? `Play Daily ${todayUtcKey.slice(5)}`
                        : selectedMode === 'endless'
                          ? 'Climb Endless Tower'
                          : 'Start Game'}
                  </button>
                  <button
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setActiveModal('campfire');
                    }}
                    className="pixel-button inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[10px] sm:text-[11px] bg-[#36201a] hover:bg-[#4a2b22] text-[#ff9f40] border-2 border-[#ff9f40]/85 shadow-[0_4px_0_#1a0f0c] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Campfire</span>
                  </button>
                  <button
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setActiveModal('practice');
                    }}
                    className="pixel-button inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[10px] sm:text-[11px] bg-[#262f5c] hover:bg-[#34407a] text-[#64e3ff] border-2 border-[#64e3ff]/80 shadow-[0_4px_0_#131830] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>Practice</span>
                  </button>
                  <button
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setActiveModal('editor');
                    }}
                    className="pixel-button inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[10px] sm:text-[11px] bg-[#2c253d] hover:bg-[#3d3354] text-[#fee761] border-2 border-[#fee761]/80 shadow-[0_4px_0_#161221] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>Level Forge</span>
                  </button>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-[#f4f0e8]/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  <span className="text-[#ff9f40]">Shards: {emberShards}</span>
                  <span aria-hidden="true">·</span>
                  <span>High Score: {hud.highScore.toLocaleString()}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Badges: {Object.keys(achievements.unlocked).length}/{ACHIEVEMENTS.length}
                  </span>
                  {bestTime !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Best Clear: {formatTime(bestTime)}</span>
                    </>
                  )}
                  {bossRushBestTime !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Rush PB: {formatSpeedTime(bossRushBestTime)}</span>
                    </>
                  )}
                  {bestEndlessFloor > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Tower Best: F{bestEndlessFloor}</span>
                    </>
                  )}
                  {todayDailyBest !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Daily PB: {formatSpeedTime(todayDailyBest)}</span>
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
                  {hud.mode === 'endless'
                    ? `Endless Tower · Floor ${hud.endlessFloor}`
                    : hud.mode === 'boss_rush'
                      ? `Boss Rush · Round ${hud.bossRushRound}/${hud.bossRushTotal}`
                      : hud.mode === 'daily'
                        ? `Daily Challenge · ${hud.stageName}`
                        : hud.mode === 'practice'
                          ? `Practice Arena · ${hud.bossName}`
                          : hud.mode === 'custom'
                            ? `Custom Stage · ${hud.stageName}`
                            : `Stage ${hud.stageIndex + 1} · ${hud.stageName}`}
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
                  {hud.mode === 'custom' && (
                    <button
                      onClick={() => {
                        handleReturnToTitle();
                        setActiveModal('editor');
                      }}
                      className="pixel-button px-5 py-2.5 text-[11px] bg-[#2c253d] hover:bg-[#3d3354] text-[#fee761] border-2 border-[#fee761]/80 shadow-[0_4px_0_#161221] whitespace-nowrap shrink-0"
                    >
                      Edit Level
                    </button>
                  )}
                  <button
                    onClick={handleReturnToTitle}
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

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[520px] text-left bg-[#1e2436] border-2 border-[#f3f0e6]/70 p-4 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Rank</div>
                    <div className="font-pixel text-xl text-[#fee761] mt-1">{hud.clearRank}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Time</div>
                    <div className="font-pixel text-xs text-[#f3f0e6] mt-2">
                      {formatSpeedTime(hud.stageTime)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Coins</div>
                    <div className="font-pixel text-sm text-[#f3f0e6] mt-2">
                      {hud.coins}/{hud.totalCoinsInStage}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Score</div>
                    <div className="font-pixel text-sm text-[#f3f0e6] mt-2">{hud.score}</div>
                  </div>
                </div>

                {lastStagePrevBest &&
                  lastStagePrevBest.stageIndex === hud.stageIndex &&
                  (lastStagePrevBest.prevBest === null ||
                    lastStagePrevBest.newTime < lastStagePrevBest.prevBest) && (
                    <div className="mt-2.5 text-xs text-[#7ee072] tabular-nums">
                      {lastStagePrevBest.prevBest === null
                        ? 'Personal Best Recorded'
                        : `New Best Time! -${(lastStagePrevBest.prevBest - lastStagePrevBest.newTime).toFixed(2)}s`}
                    </div>
                  )}

                {hud.relicFoundInStage && (
                  <div className="mt-1.5 text-xs text-[#7ce8ff]">
                    Relic found: {LEVELS[hud.stageIndex].relicName}
                  </div>
                )}

                {stageNewBadges.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-[#fee761]">
                    <span className="text-[#9fa9c2]">Earned:</span>
                    {stageNewBadges.map((b, i) => (
                      <React.Fragment key={b.id}>
                        {i > 0 && <span aria-hidden="true" className="text-[#6e7994]">·</span>}
                        <span className="font-medium">{b.title}</span>
                      </React.Fragment>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {!campaignShrinePicked && campaignShrineChoices.length > 0 && (
                    <button
                      onClick={() => {
                        sound.unlock();
                        sound.playSelect();
                        setShrineResumeAfterPick(false);
                        setShrineChoices(campaignShrineChoices);
                      }}
                      className="pixel-button inline-flex items-center gap-1.5 px-5 py-3 text-xs bg-[#262f5c] hover:bg-[#34407a] text-[#fee761] border-2 border-[#fee761] shadow-[0_4px_0_#131830] whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Relic Shrine</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setStageNewBadges([]);
                      setCampaignShrinePicked(false);
                      setCampaignShrineChoices([]);
                      engineRef.current?.nextStage();
                    }}
                    className="pixel-button px-7 py-3 text-xs bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] whitespace-nowrap shrink-0"
                  >
                    Next Stage
                  </button>
                </div>
              </div>
            )}

            {/* GAME OVER OVERLAY */}
            {hud.state === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-[#141824]/86 flex flex-col items-center justify-center px-6 text-center">
                <h2 className="font-pixel text-2xl sm:text-4xl text-[#ff6e4a] drop-shadow-[3px_3px_0_#0b0e17]">
                  {hud.mode === 'endless' ? 'Tower Run Ended' : 'Game Over'}
                </h2>
                <p className="mt-2 text-sm text-[#cbd2e1]">
                  {hud.mode === 'endless'
                    ? `Reached Floor ${hud.endlessFloor} · Best Floor ${bestEndlessFloor}`
                    : hud.mode === 'boss_rush'
                      ? `Boss Rush · Defeated at Round ${hud.bossRushRound}/${hud.bossRushTotal}`
                      : hud.mode === 'daily'
                        ? `Daily Challenge · ${hud.stageName}`
                        : hud.mode === 'practice'
                          ? `Practice Arena · ${hud.bossName}`
                          : hud.mode === 'custom'
                            ? `Custom Stage · ${hud.stageName}`
                            : `Stage ${hud.stageIndex + 1} · ${hud.stageName}`}
                </p>

                <div className="mt-5 flex items-center gap-6 bg-[#1e2436] border-2 border-[#f3f0e6]/60 px-6 py-3.5 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Score</div>
                    <div className="font-pixel text-base text-[#f3f0e6] mt-1">{hud.score}</div>
                  </div>
                  <div className="h-8 w-px bg-[#f3f0e6]/20" />
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">
                      {hud.mode === 'endless' ? 'Best Floor' : 'High Score'}
                    </div>
                    <div className="font-pixel text-base text-[#fee761] mt-1">
                      {hud.mode === 'endless' ? `F${bestEndlessFloor}` : hud.highScore}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => engineRef.current?.restartStage()}
                    className="pixel-button px-6 py-3 text-xs bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] whitespace-nowrap shrink-0"
                  >
                    Try Again
                  </button>
                  {hud.mode === 'custom' && (
                    <button
                      onClick={() => {
                        handleReturnToTitle();
                        setActiveModal('editor');
                      }}
                      className="pixel-button px-5 py-3 text-xs bg-[#2c253d] hover:bg-[#3d3354] text-[#fee761] border-2 border-[#fee761]/80 shadow-[0_4px_0_#161221] whitespace-nowrap shrink-0"
                    >
                      Edit Level
                    </button>
                  )}
                  <button
                    onClick={handleReturnToTitle}
                    className="pixel-button px-5 py-3 text-xs bg-[#1e2436] hover:bg-[#2c344d] text-[#cbd2e1] border-2 border-[#cbd2e1]/70 shadow-[0_4px_0_#0b0e17] whitespace-nowrap shrink-0"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            )}

            {/* VICTORY OVERLAY */}
            {hud.state === 'VICTORY' && (
              <div className="absolute inset-0 bg-[#141824]/68 overflow-hidden flex flex-col items-center justify-center px-6 text-center">
                <VictoryCelebration
                  variant={
                    hud.mode === 'boss_rush'
                      ? 'boss_rush'
                      : hud.mode === 'daily'
                        ? 'daily'
                        : hud.mode === 'custom'
                          ? 'custom'
                          : hud.mode === 'practice'
                            ? 'practice'
                            : hud.newGamePlus
                              ? 'ng_plus'
                              : 'campaign'
                  }
                />
                <div className="relative z-10 flex flex-col items-center justify-center w-full">
                <span className="font-pixel text-[11px] text-[#fee761] drop-shadow-[2px_2px_0_#181425]">
                  {hud.mode === 'boss_rush'
                    ? `All ${hud.bossRushTotal} Guardians Defeated`
                    : hud.mode === 'daily'
                      ? `${hud.stageName} · ${todayUtcKey} UTC`
                      : hud.mode === 'practice'
                        ? `${hud.bossName} Defeated`
                        : hud.mode === 'custom'
                          ? hud.stageName
                          : hud.newGamePlus
                            ? 'Ashen Frostpeak Conquered'
                            : 'Frostpeak Conquered'}
                </span>
                <h2 className="mt-2 font-pixel text-2xl sm:text-4xl text-[#fffdf7] drop-shadow-[4px_4px_0_#9e2835]">
                  {hud.mode === 'boss_rush'
                    ? 'Gauntlet Clear'
                    : hud.mode === 'daily'
                      ? 'Daily Clear'
                      : hud.mode === 'practice'
                        ? 'Arena Clear'
                        : hud.mode === 'custom'
                          ? 'Stage Clear'
                          : hud.newGamePlus
                            ? 'Ashen Victory'
                            : 'Victory'}
                </h2>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[520px] bg-[#1e2436]/95 border-2 border-[#fee761] p-4 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Score</div>
                    <div className="font-pixel text-sm text-[#fee761] mt-1.5">{hud.score}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#9fa9c2]">Total Time</div>
                    <div className="font-pixel text-xs text-[#f3f0e6] mt-2">{formatSpeedTime(hud.totalTime)}</div>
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

                {hud.mode === 'boss_rush' &&
                  lastBossRushPrevBest &&
                  (lastBossRushPrevBest.prevBest === null ||
                    lastBossRushPrevBest.newTime < lastBossRushPrevBest.prevBest) && (
                    <div className="mt-2.5 text-xs text-[#7ee072] tabular-nums">
                      {lastBossRushPrevBest.prevBest === null
                        ? 'Boss Rush Personal Best Recorded'
                        : `New Boss Rush Best! -${(lastBossRushPrevBest.prevBest - lastBossRushPrevBest.newTime).toFixed(2)}s`}
                    </div>
                  )}

                {hud.mode === 'campaign' &&
                  lastStagePrevBest &&
                  lastStagePrevBest.stageIndex === hud.stageIndex &&
                  (lastStagePrevBest.prevBest === null ||
                    lastStagePrevBest.newTime < lastStagePrevBest.prevBest) && (
                    <div className="mt-2.5 text-xs text-[#7ee072] tabular-nums">
                      {lastStagePrevBest.prevBest === null
                        ? `Stage ${hud.stageCount} Time: ${formatSpeedTime(hud.stageTime)}`
                        : `New Stage ${hud.stageCount} Best! -${(lastStagePrevBest.prevBest - lastStagePrevBest.newTime).toFixed(2)}s`}
                    </div>
                  )}

                {stageNewBadges.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-[#fee761]">
                    <span className="text-[#cbd2e1]">Badges Earned:</span>
                    {stageNewBadges.map((b, i) => (
                      <React.Fragment key={b.id}>
                        {i > 0 && <span aria-hidden="true" className="text-[#9fa9c2]">·</span>}
                        <span className="font-medium">{b.title}</span>
                      </React.Fragment>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => launchSelectedMode(hud.mode)}
                    className="pixel-button px-7 py-3 text-xs bg-[#e0523d] hover:bg-[#f0644e] text-[#fffdf7] border-2 border-[#fffdf7] shadow-[0_4px_0_#7d2219] whitespace-nowrap shrink-0"
                  >
                    Play Again
                  </button>
                  {hud.mode === 'custom' && (
                    <button
                      onClick={() => {
                        handleReturnToTitle();
                        setActiveModal('editor');
                      }}
                      className="pixel-button px-5 py-3 text-xs bg-[#2c253d] hover:bg-[#3d3354] text-[#fee761] border-2 border-[#fee761]/80 shadow-[0_4px_0_#161221] whitespace-nowrap shrink-0"
                    >
                      Edit Level
                    </button>
                  )}
                  <button
                    onClick={() => setActiveModal(hud.mode === 'practice' ? 'practice' : 'badges')}
                    className="pixel-button px-5 py-3 text-xs bg-[#2f3854] hover:bg-[#3e4a6e] text-[#fee761] border-2 border-[#fee761]/80 shadow-[0_4px_0_#111524] whitespace-nowrap shrink-0"
                  >
                    {hud.mode === 'practice' ? 'Boss Select' : 'Badges'}
                  </button>
                  <button
                    onClick={handleReturnToTitle}
                    className="pixel-button px-5 py-3 text-xs bg-[#1e2436] hover:bg-[#2c344d] text-[#cbd2e1] border-2 border-[#cbd2e1]/70 shadow-[0_4px_0_#0b0e17] whitespace-nowrap shrink-0"
                  >
                    Main Menu
                  </button>
                </div>
                </div>
              </div>
            )}

            {/* Relic Shrine Overlay (Mid-Run & Between Stages) */}
            {shrineChoices.length > 0 && (
              <RelicShrineModal
                choices={shrineChoices}
                subtitle={
                  shrineResumeAfterPick
                    ? 'A Relic Shrine hums with emberlight. Choose one blessing for this run.'
                    : 'Choose one relic blessing to carry into the next stage.'
                }
                onSelect={handlePickRelic}
                onSkip={handleSkipShrine}
              />
            )}

            {/* Modal: Stages Picker */}
            {activeModal === 'stages' && (
              <div className="absolute inset-0 bg-[#141824]/92 flex flex-col items-center p-4 sm:p-6 overflow-y-auto z-20">
                <div className="w-full max-w-[680px] my-auto">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-pixel text-base sm:text-lg text-[#fee761]">Select Stage</h2>
                    <button
                      onClick={() => setActiveModal(null)}
                      aria-label="Close stages"
                      className="p-2 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {LEVELS.map((lvl, idx) => {
                      const rec = stageRecords[idx];
                      const relicFound = achievements.foundRelics.includes(idx);
                      return (
                        <button
                          key={lvl.id}
                          onClick={() => handleStartStage(idx)}
                          className="text-left p-3 bg-[#1e2436] hover:bg-[#29324a] border-2 border-[#f3f0e6]/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#fee761]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-pixel text-[10px] text-[#fee761]">Stage {idx + 1}</span>
                            <span className="text-[11px] text-[#9fa9c2]">Par {lvl.parTime}s</span>
                          </div>
                          <div className="mt-1.5 font-semibold text-sm text-[#f3f0e6]">{lvl.name}</div>
                          <div className="text-[11px] text-[#9fa9c2] mt-0.5 truncate">{lvl.subtitle}</div>
                          <div className="mt-2 pt-1.5 border-t border-[#f3f0e6]/12 flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                            <span className={rec ? 'text-[#7ee072]' : 'text-[#6e7994]'}>
                              {rec ? `Best ${formatSpeedTime(rec.bestTime)}` : 'No PB yet'}
                            </span>
                            {rec && (
                              <>
                                <span aria-hidden="true" className="text-[#6e7994]">·</span>
                                <span className="text-[#cbd2e1]">{rec.bestScore.toLocaleString()} pts</span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-[#6e7994]">·</span>
                            <span className={relicFound ? 'text-[#7ce8ff]' : 'text-[#6e7994]'}>
                              {relicFound ? 'Relic Found' : 'Relic Hidden'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Special Modes row: Boss Rush & Endless Tower */}
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      onClick={() => {
                        setSelectedMode('boss_rush');
                        launchSelectedMode('boss_rush');
                      }}
                      className="text-left p-3 bg-[#1a2030] hover:bg-[#262f47] border-2 border-[#fee761]/55 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-[11px] text-[#fee761]">Boss Rush</span>
                        <span className="text-[11px] text-[#9fa9c2] tabular-nums">
                          {bossRushBestTime !== null ? `Best ${formatSpeedTime(bossRushBestTime)}` : '6 Guardians'}
                        </span>
                      </div>
                      <div className="text-xs text-[#cbd2e1] mt-1">
                        Fight all six guardians back-to-back on a single timer.
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        if (!isEndlessUnlocked) return;
                        setSelectedMode('endless');
                        launchSelectedMode('endless');
                      }}
                      disabled={!isEndlessUnlocked}
                      className={`text-left p-3 border-2 transition-colors ${
                        isEndlessUnlocked
                          ? 'bg-[#1a2030] hover:bg-[#262f47] border-[#7ce8ff]/55'
                          : 'bg-[#171c2b] border-[#f3f0e6]/15 opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-pixel text-[11px] text-[#7ce8ff]">
                          {!isEndlessUnlocked && <Lock className="w-3 h-3" />}
                          <span>Endless Tower</span>
                        </span>
                        <span className="text-[11px] text-[#9fa9c2] tabular-nums">
                          {isEndlessUnlocked
                            ? bestEndlessFloor > 0
                              ? `Best Floor ${bestEndlessFloor}`
                              : 'Unlocked'
                            : 'Beat Campaign'}
                        </span>
                      </div>
                      <div className="text-xs text-[#cbd2e1] mt-1">
                        {isEndlessUnlocked
                          ? 'Procedural ascent with bosses every 5th floor.'
                          : 'Clear Frostpeak Keep (Stage 6) to unlock endless climbing.'}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Modal: Badges Trophy Cabinet */}
            {activeModal === 'badges' && (
              <BadgesModal
                state={achievements}
                selectedArmor={selectedArmor}
                purchasedSkins={purchasedSkins}
                onSelectArmor={(id) => {
                  sound.unlock();
                  sound.playSelect();
                  setSelectedArmor(id);
                }}
                onClose={() => setActiveModal(null)}
                onReset={handleResetAchievements}
              />
            )}

            {/* Modal: Global Leaderboards */}
            {activeModal === 'ranks' && (
              <LeaderboardModal
                user={fbUser}
                authReady={authReady}
                knightTag={knightTag}
                onChangeKnightTag={handleChangeKnightTag}
                onSignIn={async () => {
                  await signInWithGoogle();
                }}
                onSignOut={async () => {
                  await signOutUser();
                }}
                hasLocalPbs={
                  bestTime !== null ||
                  bossRushBestTime !== null ||
                  bestEndlessFloor > 0 ||
                  todayDailyBest !== null
                }
                onSyncLocalPbs={async () => {
                  if (!fbUser) return 'Sign in required.';
                  let count = 0;
                  if (bestTime !== null) {
                    const res = await submitTimeScore('speedrun', fbUser, {
                      displayName: knightTag,
                      armorId: selectedArmor,
                      difficulty,
                      score: hud.highScore,
                      timeSec: bestTime,
                    });
                    if (res === 'submitted') count += 1;
                  }
                  if (bossRushBestTime !== null) {
                    const res = await submitTimeScore('boss_rush', fbUser, {
                      displayName: knightTag,
                      armorId: selectedArmor,
                      difficulty,
                      score: hud.highScore,
                      timeSec: bossRushBestTime,
                    });
                    if (res === 'submitted') count += 1;
                  }
                  if (bestEndlessFloor > 0) {
                    const res = await submitEndlessScore(fbUser, {
                      displayName: knightTag,
                      armorId: selectedArmor,
                      difficulty,
                      score: Math.max(bestEndlessScore, hud.highScore),
                      floor: bestEndlessFloor,
                    });
                    if (res === 'submitted') count += 1;
                  }
                  if (todayDailyBest !== null) {
                    const res = await submitDailyScore(fbUser, {
                      dateKey: todayUtcKey,
                      displayName: knightTag,
                      armorId: selectedArmor,
                      difficulty,
                      score: hud.highScore,
                      timeSec: todayDailyBest,
                    });
                    if (res === 'submitted') count += 1;
                  }
                  return count > 0
                    ? `Uploaded ${count} personal best${count > 1 ? 's' : ''}.`
                    : 'Global records already up to date.';
                }}
                onClose={() => setActiveModal(null)}
              />
            )}

            {/* Modal: Custom Level Forge Editor */}
            {activeModal === 'editor' && (
              <LevelEditorModal
                levels={customLevels}
                initialLevelId={activeCustomLevelId}
                clearedIds={clearedCommunityIds}
                user={fbUser}
                knightTag={knightTag}
                onSignIn={async () => {
                  await signInWithGoogle();
                }}
                onSaveLevels={handleSaveCustomLevels}
                onPlayLevel={handlePlayCustomLevel}
                onPlayCommunity={handlePlayCommunityLevel}
                onCodeShared={() => unlockBadge('forge_share')}
                onClose={() => setActiveModal(null)}
              />
            )}

            {/* Modal: Boss Practice Arena */}
            {activeModal === 'practice' && (
              <PracticeModal
                difficulty={difficulty}
                onChangeDifficulty={setDifficulty}
                onStartPractice={handleStartPractice}
                onClose={() => setActiveModal(null)}
              />
            )}

            {/* Modal: Campfire Hub (NPCs & Ember Shard Upgrades) */}
            {activeModal === 'campfire' && (
              <CampfireHubModal
                emberShards={emberShards}
                upgrades={metaUpgrades}
                highScore={hud.highScore}
                bestEndlessFloor={bestEndlessFloor}
                unlockedBadges={Object.keys(achievements.unlocked).length}
                totalBadges={ACHIEVEMENTS.length}
                unlockedBadgeMap={achievements.unlocked}
                selectedArmor={selectedArmor}
                purchasedSkins={purchasedSkins}
                onSelectArmor={(id) => {
                  sound.unlock();
                  sound.playSelect();
                  setSelectedArmor(id);
                }}
                onBuySkin={handleBuySkin}
                onBuyUpgrade={handleBuyUpgrade}
                onOpenStages={() => setActiveModal('stages')}
                onOpenPractice={() => setActiveModal('practice')}
                onOpenEditor={() => setActiveModal('editor')}
                onOpenCodex={() => setActiveModal('codex')}
                onPlayDaily={() => {
                  setSelectedMode('daily');
                  launchSelectedMode('daily');
                }}
                onClose={() => setActiveModal(null)}
              />
            )}

            {/* Modal: Career Codex & Bestiary */}
            {activeModal === 'codex' && (
              <CodexModal
                achievements={achievements}
                highScore={hud.highScore}
                bestTime={bestTime}
                bossRushBestTime={bossRushBestTime}
                bestEndlessFloor={bestEndlessFloor}
                emberShards={emberShards}
                clearedCommunityCount={clearedCommunityIds.length}
                onClose={() => setActiveModal(null)}
              />
            )}

            {/* Modal: Controls, Audio & Display */}
            {activeModal === 'controls' && (
              <div className="absolute inset-0 bg-[#141824]/95 flex flex-col items-center justify-center p-3 sm:p-5 overflow-y-auto z-20">
                <div className="w-full max-w-[540px] my-auto">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-3">
                      <h2 className="font-pixel text-sm sm:text-base text-[#fee761]">Controls & Audio</h2>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#cbd2e1]">
                        <Gamepad2
                          className={`w-3.5 h-3.5 ${gamepadName ? 'text-[#7ee072]' : 'text-[#6e7994]'}`}
                        />
                        <span>{gamepadName ? 'Pad Connected' : 'No Gamepad'}</span>
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setListeningAction(null);
                        setActiveModal(null);
                      }}
                      aria-label="Close controls"
                      className="p-1.5 text-[#cbd2e1] hover:text-[#ffffff] border border-[#f3f0e6]/25"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Audio Sliders & CRT Filter */}
                  <div className="mb-2.5 p-3 border-2 border-[#f3f0e6]/45 bg-[#1e2436] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[#f3f0e6] font-medium">Music Volume</span>
                        <span className="text-[#7ee072] tabular-nums">
                          {musicMuted ? 'Muted' : `${Math.round(musicVolume * 100)}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(musicVolume * 100)}
                        onChange={(e) => {
                          sound.unlock();
                          const val = Number(e.target.value) / 100;
                          setMusicVolume(val);
                          if (val > 0 && musicMuted) setMusicMuted(false);
                        }}
                        aria-label="Music volume"
                        className="w-full pixel-slider h-1.5"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[#f3f0e6] font-medium">SFX Volume</span>
                        <span className="text-[#fee761] tabular-nums">
                          {sfxMuted ? 'Muted' : `${Math.round(sfxVolume * 100)}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(sfxVolume * 100)}
                        onChange={(e) => {
                          sound.unlock();
                          const val = Number(e.target.value) / 100;
                          setSfxVolume(val);
                          if (val > 0 && sfxMuted) setSfxMuted(false);
                        }}
                        aria-label="Sound effects volume"
                        className="w-full pixel-slider h-1.5"
                      />
                    </div>
                    <div className="sm:col-span-2 pt-2 border-t border-[#f3f0e6]/12 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#9fa9c2]">CRT Scanline Filter & Speedrun Split</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setScanlines((s) => !s)}
                          className={`px-2.5 py-1 border text-[11px] font-medium whitespace-nowrap shrink-0 ${
                            scanlines
                              ? 'bg-[#fee761] text-[#181425] border-[#fee761]'
                              : 'bg-[#141824] text-[#cbd2e1] border-[#f3f0e6]/25'
                          }`}
                        >
                          CRT {scanlines ? 'On' : 'Off'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpeedrunTimer((t) => !t)}
                          className={`px-2.5 py-1 border text-[11px] font-medium whitespace-nowrap shrink-0 ${
                            speedrunTimer
                              ? 'bg-[#7ce8ff] text-[#181425] border-[#7ce8ff]'
                              : 'bg-[#141824] text-[#cbd2e1] border-[#f3f0e6]/25'
                          }`}
                        >
                          Timer {speedrunTimer ? 'On' : 'Off'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Key Remapping */}
                  <div className="divide-y divide-[#f3f0e6]/15 border-2 border-[#f3f0e6]/50 bg-[#1e2436] text-xs">
                    {(
                      [
                        { action: 'left', label: 'Move Left', pad: 'D-Pad / Stick Left' },
                        { action: 'right', label: 'Move Right', pad: 'D-Pad / Stick Right' },
                        { action: 'jump', label: 'Jump (hold higher)', pad: 'A / Cross' },
                        { action: 'attack', label: 'Slash / Fireball', pad: 'X / Square' },
                        { action: 'dash', label: 'Dash Dodge (i-frames)', pad: 'B / Circle / RB' },
                      ] as const
                    ).map((row) => {
                      const listening = listeningAction === row.action;
                      return (
                        <div key={row.action} className="px-3 py-1.5 flex items-center justify-between gap-3">
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="text-[#f3f0e6] truncate">{row.label}</span>
                            <span className="text-[10px] text-[#8c97b3] hidden sm:inline">({row.pad})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setListeningAction(listening ? null : row.action)}
                            className={`px-2.5 py-1 font-pixel text-[9px] border transition-colors whitespace-nowrap shrink-0 ${
                              listening
                                ? 'bg-[#fee761] text-[#181425] border-[#fffdf7]'
                                : 'bg-[#141824] text-[#fee761] border-[#f3f0e6]/30 hover:border-[#fee761]'
                            }`}
                          >
                            {listening ? 'Press key...' : formatKeyCode(keyBindings[row.action])}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="px-3 py-2 bg-[#1a2030] border border-[#f3f0e6]/25 flex items-center justify-between gap-2">
                      <span className="text-[#fff6bd] font-medium">Aerial Pogo</span>
                      <span className="text-[#cbd2e1]">Down + Slash in air</span>
                    </div>
                    <div className="px-3 py-2 bg-[#1a2030] border border-[#f3f0e6]/25 flex items-center justify-between gap-2">
                      <span className="text-[#64e3ff] font-medium">Dash-Strike (2 DMG)</span>
                      <span className="text-[#cbd2e1]">Dash + Slash</span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9fa9c2]">
                    <span>P / Esc Pause · R Restart · M Mute · Click key to remap</span>
                    <button
                      type="button"
                      onClick={() => {
                        setListeningAction(null);
                        setKeyBindings(DEFAULT_KEY_BINDINGS);
                      }}
                      className="text-[#cbd2e1] hover:text-[#fee761] transition-colors whitespace-nowrap shrink-0"
                    >
                      Reset Keys
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quiet Utility Bar below Canvas */}
          <div className="px-3 sm:px-5 py-2.5 bg-[#121622] border-t-2 border-[#f3f0e6]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#9fa9c2] hidden sm:flex items-center gap-2">
              <span>{formatKeyCode(keyBindings.left)}/{formatKeyCode(keyBindings.right)} Move</span>
              <span aria-hidden="true">·</span>
              <span>{formatKeyCode(keyBindings.jump)} Jump</span>
              <span aria-hidden="true">·</span>
              <span>{formatKeyCode(keyBindings.attack)} Slash</span>
              <span aria-hidden="true">·</span>
              <span>{formatKeyCode(keyBindings.dash)} Dash</span>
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
                  onClick={() => setActiveModal('codex')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#7ee072] bg-[#1e2436] hover:bg-[#2b344d] border border-[#7ee072]/45 whitespace-nowrap shrink-0 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Codex</span>
                </button>

                <button
                  onClick={() => setActiveModal('ranks')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#fee761] bg-[#1e2436] hover:bg-[#2b344d] border border-[#fee761]/45 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Ranks</span>
                </button>

                <button
                  onClick={() => setActiveModal('badges')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#fee761] bg-[#1e2436] hover:bg-[#2b344d] border border-[#fee761]/45 whitespace-nowrap shrink-0 transition-colors tabular-nums"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>
                    {Object.keys(achievements.unlocked).length}/{ACHIEVEMENTS.length}
                  </span>
                </button>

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
                  onClick={() => setSpeedrunTimer((t) => !t)}
                  className={`inline-flex items-center px-2.5 py-1.5 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                    speedrunTimer
                      ? 'text-[#7ce8ff] bg-[#1e2436] border-[#7ce8ff]/45'
                      : 'text-[#7e89a6] bg-[#141824] border-[#f3f0e6]/15'
                  }`}
                >
                  Timer {speedrunTimer ? 'On' : 'Off'}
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
        <div className="w-full max-w-[960px] flex md:hidden items-center justify-between gap-3 pt-1 select-none touch-none">
          <div className="flex items-center gap-2">
            <button
              aria-label="Move Left"
              {...touchButtonProps('left')}
              className="w-13 h-14 flex items-center justify-center bg-[#1e2436] active:bg-[#313b59] border-2 border-[#f3f0e6] shadow-[0_4px_0_#0b0e17] text-[#f3f0e6]"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              aria-label="Hold Down for Pogo"
              {...touchButtonProps('down')}
              className="w-11 h-14 flex items-center justify-center bg-[#1e2436] active:bg-[#313b59] border-2 border-[#f3f0e6]/80 shadow-[0_4px_0_#0b0e17] text-[#cbd2e1]"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              aria-label="Move Right"
              {...touchButtonProps('right')}
              className="w-13 h-14 flex items-center justify-center bg-[#1e2436] active:bg-[#313b59] border-2 border-[#f3f0e6] shadow-[0_4px_0_#0b0e17] text-[#f3f0e6]"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              aria-label="Dash"
              {...touchButtonProps('dash')}
              className="w-12 h-14 flex items-center justify-center bg-[#289bb8] active:bg-[#3acbe8] border-2 border-[#fffdf7] shadow-[0_4px_0_#13556e] text-[#fffdf7]"
            >
              <Wind className="w-5 h-5" />
            </button>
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
