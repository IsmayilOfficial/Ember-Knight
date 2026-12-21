import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { ArmorPaletteId } from '../game/sprites';
import type { Difficulty } from '../game/types';

export type LeaderboardCategory = 'speedrun' | 'boss_rush' | 'endless';

export interface LeaderboardRow {
  uid: string;
  displayName: string;
  armorId: ArmorPaletteId;
  difficulty: Difficulty;
  score: number;
  timeSec?: number;
  floor?: number;
}

// Validation synchronicity with firebase-blueprint.json
const DISPLAY_NAME_MAX = 24;
const DISPLAY_NAME_PATTERN = /^[a-zA-Z0-9 _\-.]+$/;
const VALID_ARMORS = new Set<ArmorPaletteId>(['crimson', 'azure', 'emerald', 'solar', 'obsidian']);

export function sanitizeKnightName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '')
    .replace(/[^a-zA-Z0-9 _\-.]/g, '')
    .trim()
    .slice(0, DISPLAY_NAME_MAX);
  if (cleaned.length >= 1 && DISPLAY_NAME_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return 'Ember Knight';
}

function normalizeArmor(raw: unknown): ArmorPaletteId {
  if (typeof raw === 'string' && VALID_ARMORS.has(raw as ArmorPaletteId)) {
    return raw as ArmorPaletteId;
  }
  return 'crimson';
}

function normalizeDifficulty(raw: unknown): Difficulty {
  return raw === 'hard' ? 'hard' : 'normal';
}

const COLLECTION_FOR_CATEGORY: Record<LeaderboardCategory, string> = {
  speedrun: 'speedrun_scores',
  boss_rush: 'boss_rush_scores',
  endless: 'endless_scores',
};

export async function fetchLeaderboard(category: LeaderboardCategory): Promise<LeaderboardRow[]> {
  const colPath = COLLECTION_FOR_CATEGORY[category];
  try {
    const q =
      category === 'endless'
        ? query(collection(db, colPath), where('floor', '>=', 1), orderBy('floor', 'desc'), limit(20))
        : query(collection(db, colPath), where('timeSec', '>=', 0.5), orderBy('timeSec', 'asc'), limit(20));

    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        displayName: sanitizeKnightName(typeof data.displayName === 'string' ? data.displayName : undefined),
        armorId: normalizeArmor(data.armorId),
        difficulty: normalizeDifficulty(data.difficulty),
        score: typeof data.score === 'number' ? Math.max(0, Math.round(data.score)) : 0,
        timeSec: typeof data.timeSec === 'number' ? data.timeSec : undefined,
        floor: typeof data.floor === 'number' ? data.floor : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function submitTimeScore(
  category: 'speedrun' | 'boss_rush',
  user: User,
  input: {
    displayName: string;
    armorId: ArmorPaletteId;
    difficulty: Difficulty;
    score: number;
    timeSec: number;
  },
): Promise<'submitted' | 'skipped'> {
  if (!user.emailVerified) return 'skipped';
  const colPath = COLLECTION_FOR_CATEGORY[category];
  const docRef = doc(db, colPath, user.uid);
  const clampedTime = Math.max(0.5, Math.min(36000, Number(input.timeSec.toFixed(2))));
  const clampedScore = Math.max(0, Math.min(9999999, Math.round(input.score)));

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const prevTime = existingSnap.data().timeSec;
      const prevScore = existingSnap.data().score;
      if (typeof prevTime === 'number' && clampedTime > prevTime) {
        return 'skipped';
      }
      if (typeof prevTime === 'number' && clampedTime === prevTime && typeof prevScore === 'number' && clampedScore <= prevScore) {
        return 'skipped';
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${colPath}/${user.uid}`);
  }

  try {
    await setDoc(docRef, {
      uid: user.uid,
      displayName: sanitizeKnightName(input.displayName),
      armorId: normalizeArmor(input.armorId),
      difficulty: normalizeDifficulty(input.difficulty),
      score: clampedScore,
      timeSec: clampedTime,
      updatedAt: serverTimestamp(),
    });
    return 'submitted';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colPath}/${user.uid}`);
  }
}

export async function submitEndlessScore(
  user: User,
  input: {
    displayName: string;
    armorId: ArmorPaletteId;
    difficulty: Difficulty;
    score: number;
    floor: number;
  },
): Promise<'submitted' | 'skipped'> {
  if (!user.emailVerified) return 'skipped';
  const colPath = COLLECTION_FOR_CATEGORY.endless;
  const docRef = doc(db, colPath, user.uid);
  const clampedFloor = Math.max(1, Math.min(9999, Math.floor(input.floor)));
  const clampedScore = Math.max(0, Math.min(9999999, Math.round(input.score)));

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const prevFloor = existingSnap.data().floor ?? 0;
      const prevScore = existingSnap.data().score ?? 0;
      if (clampedFloor < prevFloor || (clampedFloor === prevFloor && clampedScore <= prevScore)) {
        return 'skipped';
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${colPath}/${user.uid}`);
  }

  try {
    await setDoc(docRef, {
      uid: user.uid,
      displayName: sanitizeKnightName(input.displayName),
      armorId: normalizeArmor(input.armorId),
      difficulty: normalizeDifficulty(input.difficulty),
      score: clampedScore,
      floor: clampedFloor,
      updatedAt: serverTimestamp(),
    });
    return 'submitted';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colPath}/${user.uid}`);
  }
}
