import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { CustomLevelData, encodeLevelCode } from '../game/customLevels';
import { sanitizeKnightName } from './leaderboard';

export type CommunityDifficulty = 'easy' | 'normal' | 'hard';

export interface CommunityLevelRow {
  id: string;
  uid: string;
  authorName: string;
  name: string;
  themeIndex: number;
  width: number;
  code: string;
  difficulty: CommunityDifficulty;
  likes: number;
  plays: number;
  createdAtMs: number;
}

const COLLECTION = 'community_levels';

export async function fetchCommunityLevels(): Promise<CommunityLevelRow[]> {
  try {
    // Filter themeIndex >= 0 to match Firestore static list rule evaluation with zero composite index
    const q = query(collection(db, COLLECTION), where('themeIndex', '>=', 0), limit(40));
    const snap = await getDocs(q);
    const rows: CommunityLevelRow[] = snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs =
        data.createdAt && typeof data.createdAt.toMillis === 'function'
          ? data.createdAt.toMillis()
          : 0;
      const diff: CommunityDifficulty =
        data.difficulty === 'easy' || data.difficulty === 'hard' ? data.difficulty : 'normal';
      return {
        id: d.id,
        uid: typeof data.uid === 'string' ? data.uid : '',
        authorName: sanitizeKnightName(typeof data.authorName === 'string' ? data.authorName : undefined),
        name: typeof data.name === 'string' ? data.name.slice(0, 28) : 'Custom Stage',
        themeIndex: typeof data.themeIndex === 'number' ? Math.max(0, Math.min(5, Math.floor(data.themeIndex))) : 0,
        width: data.width === 32 || data.width === 64 ? data.width : 48,
        code: typeof data.code === 'string' ? data.code : '',
        difficulty: diff,
        likes: typeof data.likes === 'number' ? Math.max(0, Math.floor(data.likes)) : 0,
        plays: typeof data.plays === 'number' ? Math.max(0, Math.floor(data.plays)) : 0,
        createdAtMs,
      };
    });
    return rows.filter((r) => r.code.startsWith('EK2:') || r.code.startsWith('EK1:'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function publishCommunityLevel(
  user: User,
  authorName: string,
  level: CustomLevelData,
  difficulty: CommunityDifficulty,
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Verified Google sign-in required.');
  }
  const code = encodeLevelCode(level);
  if (code.length < 8 || code.length > 6000) {
    throw new Error('Level code size is outside publishable bounds.');
  }
  const safeId = `${Date.now().toString(36)}_${user.uid.slice(0, 8)}`;
  const docRef = doc(db, COLLECTION, safeId);
  try {
    await setDoc(docRef, {
      uid: user.uid,
      authorName: sanitizeKnightName(authorName),
      name: (level.name.trim() || 'Custom Stage').slice(0, 28),
      themeIndex: Math.max(0, Math.min(5, Math.floor(level.themeIndex))),
      width: level.width === 32 || level.width === 64 ? level.width : 48,
      code,
      difficulty,
      likes: 0,
      plays: 0,
      createdAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTION}/${safeId}`);
  }
}

export async function likeCommunityLevel(user: User, levelId: string): Promise<void> {
  if (!user.emailVerified) return;
  try {
    await updateDoc(doc(db, COLLECTION, levelId), { likes: increment(1) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${levelId}`);
  }
}

export async function incrementCommunityPlays(user: User, levelId: string): Promise<void> {
  if (!user.emailVerified) return;
  try {
    await updateDoc(doc(db, COLLECTION, levelId), { plays: increment(1) });
  } catch {
    // Non-fatal counter update
  }
}

export async function deleteCommunityLevel(user: User, levelId: string): Promise<void> {
  if (!user.emailVerified) return;
  try {
    await deleteDoc(doc(db, COLLECTION, levelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${levelId}`);
  }
}
