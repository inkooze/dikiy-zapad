import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { createStarterRanch } from '../game/worldGen';
import type { GiftItem, NeighborProfile, RanchState } from '../game/types';
import { auth, db, isCloudConfigured } from './config';

const LOCAL_SAVE_KEY = 'dikiy_zapad_save_v5';
const LEGACY_V4_KEY = 'dikiy_zapad_save_v4';
const LEGACY_SAVE_KEY = 'dikiy_zapad_save_v3';

export function migrateStateDefaults(s: RanchState): RanchState {
  if (!s.activeLocation) s.activeLocation = 'main';
  if (!s.locations) s.locations = {};
  if (!s.equippedOutfit) s.equippedOutfit = s.avatarGender === 'cowgirl' ? 'cowgirl_classic' : 'cowboy_classic';
  if (!s.unlockedOutfits) s.unlockedOutfits = ['cowboy_classic', 'cowgirl_classic'];
  if (!s.craftedItems) s.craftedItems = { fire: 2, pin: 1 };
  if (!s.meals) s.meals = { breakfast: 3, lunch: 2, dinner: 1 };
  if (!s.academyLessons) s.academyLessons = {};
  if (!s.atelierStaff) s.atelierStaff = {};
  if (!s.buildingSkins) s.buildingSkins = {};
  if (s.animationsEnabled === undefined) s.animationsEnabled = true;
  if (!s.wishlist) s.wishlist = [];
  if (s.stamps === undefined) s.stamps = 5;
  if (!s.shedLevel) s.shedLevel = 1;
  if (!s.sheepFarmLevel) s.sheepFarmLevel = 1;
  if (!s.greenhouseLevel) s.greenhouseLevel = 1;
  if (!s.greenhouseSlots) s.greenhouseSlots = [
    { cropId: null, plantedAt: 0 },
    { cropId: null, plantedAt: 0 },
    { cropId: null, plantedAt: 0 },
    { cropId: null, plantedAt: 0 },
  ];
  if (!s.sheriffLevel) s.sheriffLevel = 1;
  if (!s.claimedBounties) s.claimedBounties = [];
  if (s.trapTamedCount === undefined) s.trapTamedCount = 0;
  if (s.santaStockings === undefined) s.santaStockings = 0;
  if (s.butterfliesCaught === undefined) s.butterfliesCaught = 0;
  if (s.banditsDefeated === undefined) s.banditsDefeated = 0;
  return s;
}

export function loadLocalSave(): RanchState | null {
  try {
    const rawV5 = localStorage.getItem(LOCAL_SAVE_KEY);
    if (rawV5) {
      const parsed = JSON.parse(rawV5) as RanchState;
      if (parsed && parsed.entities && parsed.resources) return migrateStateDefaults(parsed);
    }
    // Migrate v4/v3 player progress cleanly onto fresh spotless v5 starter layout (with Вокзал/Депо & clean orchard!)
    const rawOld = localStorage.getItem(LEGACY_V4_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    if (!rawOld) return null;
    const old = JSON.parse(rawOld) as RanchState;
    if (!old || !old.resources) return null;
    const fresh = createStarterRanch(old.uid || `ranch_${Date.now().toString(36)}`, old.rancherName || 'Роман', old.avatarGender || 'cowboy');
    fresh.resources = { ...fresh.resources, ...old.resources, energy: Math.max(old.resources.energy, 25) };
    fresh.inventory = { ...fresh.inventory, ...(old.inventory ?? {}) };
    fresh.materials = { ...fresh.materials, ...(old.materials ?? {}) };
    fresh.collections = { ...fresh.collections, ...(old.collections ?? {}) };
    fresh.quests = { ...fresh.quests, ...(old.quests ?? {}) };
    fresh.stats = { ...fresh.stats, ...(old.stats ?? {}) };
    saveLocalSave(fresh);
    return migrateStateDefaults(fresh);
  } catch {
    return null;
  }
}

export function saveLocalSave(state: RanchState): void {
  try {
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Local save failed:', err);
  }
}

export function clearLocalSave(): void {
  try {
    localStorage.removeItem(LOCAL_SAVE_KEY);
  } catch {
    // ignore
  }
}

export async function ensureCloudUser(): Promise<User | null> {
  if (!isCloudConfigured || !auth) return null;
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth!, async (user) => {
      unsub();
      if (user) {
        resolve(user);
      } else {
        try {
          const cred = await signInAnonymously(auth!);
          resolve(cred.user);
        } catch (err) {
          console.warn('Anonymous sign-in failed:', err);
          resolve(null);
        }
      }
    });
  });
}

export async function cloudSignInEmail(email: string, password: string, register: boolean): Promise<User> {
  if (!auth) throw new Error('Облако Firebase не подключено');
  const cred = register
    ? await createUserWithEmailAndPassword(auth, email, password)
    : await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function loadCloudRanch(uid: string): Promise<RanchState | null> {
  if (!isCloudConfigured || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'ranches', uid));
    if (!snap.exists()) return null;
    return snap.data() as RanchState;
  } catch {
    return null;
  }
}

export async function saveCloudRanch(state: RanchState): Promise<boolean> {
  if (!isCloudConfigured || !db || !auth?.currentUser) return false;
  const uid = auth.currentUser.uid;
  try {
    const cleanState: RanchState = { ...state, uid, updatedAt: Date.now() };
    await setDoc(doc(db, 'ranches', uid), cleanState);
    // Update public neighbor snapshot
    await setDoc(doc(db, 'publicRanches', uid), {
      uid,
      rancherName: cleanState.rancherName.slice(0, 40),
      level: Math.max(1, Math.min(999, Math.round(cleanState.resources.level))),
      reputation: Math.max(0, Math.min(100000, Math.round(cleanState.resources.reputation))),
      avatarGender: cleanState.avatarGender,
      season: cleanState.season,
      mapSize: Math.max(18, Math.min(28, Math.round(cleanState.mapSize))),
      entities: cleanState.entities.slice(0, 600),
      updatedAt: cleanState.updatedAt,
    });
    return true;
  } catch (err) {
    console.warn('Cloud save failed:', err);
    return false;
  }
}

export async function fetchFriendRanch(friendUid: string): Promise<NeighborProfile | null> {
  if (!isCloudConfigured || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'publicRanches', friendUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: data.uid,
      name: data.rancherName,
      level: data.level,
      reputation: data.reputation ?? 10,
      avatarGender: data.avatarGender ?? 'cowboy',
      season: data.season ?? 'summer',
      isNpc: false,
      bio: 'Реальный друг с Дикого Запада!',
      mapSize: data.mapSize ?? 18,
      entities: data.entities ?? [],
    };
  } catch {
    return null;
  }
}

export async function sendFriendInboxAction(
  targetUid: string,
  fromUid: string,
  fromName: string,
  kind: 'help' | 'gift',
  payload?: { itemKind?: GiftItem['itemKind']; itemId?: string; amount?: number; label?: string; entityId?: string }
): Promise<boolean> {
  if (!isCloudConfigured || !db || !auth?.currentUser) return false;
  try {
    await addDoc(collection(db, 'publicRanches', targetUid, 'inbox'), {
      fromUid,
      fromName: fromName.slice(0, 40),
      kind,
      ...(payload ?? {}),
      createdAt: Date.now(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function claimCloudInboxGifts(uid: string): Promise<GiftItem[]> {
  if (!isCloudConfigured || !db || !auth?.currentUser || auth.currentUser.uid !== uid) return [];
  try {
    const colRef = collection(db, 'publicRanches', uid, 'inbox');
    const snap = await getDocs(colRef);
    const gifts: GiftItem[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      if (data.kind === 'gift') {
        gifts.push({
          id: d.id,
          fromUid: data.fromUid,
          fromName: data.fromName ?? 'Сосед',
          itemKind: data.itemKind ?? 'food',
          itemId: data.itemId,
          amount: data.amount ?? 5,
          label: data.label ?? 'Подарок от соседа',
          createdAt: data.createdAt ?? Date.now(),
        });
      }
      await deleteDoc(doc(db, 'publicRanches', uid, 'inbox', d.id));
    }
    return gifts;
  } catch {
    return [];
  }
}
