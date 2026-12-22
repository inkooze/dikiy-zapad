import {
  ANIMAL_BY_ID,
  BUILDING_BY_ID,
  CRAFT_RECIPES,
  CROP_BY_ID,
  DECORATION_BY_ID,
  EXPANSIONS,
  MATERIAL_BY_ID,
  OBSTACLE_INFO,
  PREDATOR_BY_ID,
  SPEED_CONFIG,
  TREE_BY_ID,
  getBaseMaxEnergyForLevel,
  getEffectiveAnimalSec,
  getEffectiveBuildingIncomeSec,
  getEffectiveGrowSec,
  getEffectiveTreeHarvestSec,
  getTodayStr,
  xpForNextLevel,
} from './catalog';
import { COLLECTIONS, getCollectionById } from './collections';
import { FARMER_CHAPTERS, QUESTS, QUEST_BY_ID } from './quests';
import type {
  FloatingText,
  LootDrop,
  LootKind,
  RanchState,
  WorldEntity,
} from './types';
import {
  findFreeTileNear,
  genId,
  isTileOccupied,
  spawnFrontierObstacles,
} from './worldGen';

export interface SimEventBus {
  onLoot: (drops: LootDrop[]) => void;
  onFloat: (text: FloatingText) => void;
  onSound: (sound: string) => void;
  onToast: (msg: string, tone?: 'info' | 'gold' | 'danger' | 'green') => void;
  onLevelUp: (level: number) => void;
  onQuestUnlocked?: (questId: string) => void;
}

export function cloneState(state: RanchState): RanchState {
  return {
    ...state,
    resources: { ...state.resources },
    entities: state.entities.map((e) => ({
      ...e,
      materialsAdded: e.materialsAdded ? { ...e.materialsAdded } : undefined,
    })),
    inventory: { ...state.inventory },
    materials: { ...state.materials },
    collections: { ...state.collections },
    collectionsTurnedIn: { ...state.collectionsTurnedIn },
    quests: Object.fromEntries(
      Object.entries(state.quests).map(([k, v]) => [k, { ...v, progress: { ...v.progress } }])
    ),
    completedChapters: [...state.completedChapters],
    mastery: { ...state.mastery },
    claimedStatues: [...state.claimedStatues],
    dailyStreak: { ...state.dailyStreak },
    train: {
      ...state.train,
      crates: state.train.crates.map((c) => ({ ...c })),
    },
    tradingQuarter: {
      ...state.tradingQuarter,
      orders: state.tradingQuarter.orders.map((o) => ({ ...o })),
      priceMultipliers: { ...state.tradingQuarter.priceMultipliers },
    },
    neighborHelpToday: Object.fromEntries(
      Object.entries(state.neighborHelpToday).map(([k, v]) => [k, { ...v }])
    ),
    friendUids: [...state.friendUids],
    pendingGifts: [...state.pendingGifts],
    boosts: { ...(state.boosts ?? {}) },
    activeBoosts: { ...(state.activeBoosts ?? {}) },
    dailyCollectionsCount: { ...(state.dailyCollectionsCount ?? { date: getTodayStr(), count: 0, nextBonusAt: 15 }) },
    hiredToday: { ...(state.hiredToday ?? { date: getTodayStr(), count: 0 }) },
    stats: { ...state.stats },
    sound: { ...state.sound },
    locations: state.locations
      ? Object.fromEntries(
          Object.entries(state.locations).map(([k, loc]) => [
            k,
            loc ? { ...loc, entities: loc.entities.map((e) => ({ ...e, materialsAdded: e.materialsAdded ? { ...e.materialsAdded } : undefined })) } : loc,
          ])
        )
      : {},
    unlockedOutfits: [...(state.unlockedOutfits ?? ['cowboy_classic', 'cowgirl_classic'])],
    craftedItems: { ...(state.craftedItems ?? {}) },
    meals: { ...(state.meals ?? {}) },
    academyLessons: { ...(state.academyLessons ?? {}) },
    atelierStaff: { ...(state.atelierStaff ?? {}) },
    buildingSkins: { ...(state.buildingSkins ?? {}) },
    manualMasteryBoost: state.manualMasteryBoost ? { ...state.manualMasteryBoost } : undefined,
    wishlist: [...(state.wishlist ?? [])],
    avatar: state.avatar ? { ...state.avatar } : undefined,
    greenhouseSlots: state.greenhouseSlots ? state.greenhouseSlots.map((sl) => ({ ...sl })) : undefined,
    claimedBounties: state.claimedBounties ? [...state.claimedBounties] : [],
    trapActive: state.trapActive ? { ...state.trapActive } : null,
  };
}

export function hasConstructedBuilding(state: RanchState, kind: string): boolean {
  return state.entities.some((e) => e.type === 'building' && e.kind === kind && e.constructed);
}

export function getXpMultiplier(state: RanchState): number {
  let m = hasConstructedBuilding(state, 'academy') || hasConstructedBuilding(state, 'clockhall') ? 1.25 : 1.0;
  m *= 1 + (state.academyLessons?.agronomist ?? 0) * 0.08;
  if (state.manualMasteryBoost && state.manualMasteryBoost.until > Date.now()) m *= state.manualMasteryBoost.mult;
  if ((state.activeBoosts?.honeyCharges ?? 0) > 0) m *= 2.0;
  return m;
}

export function getCropCoinMultiplier(state: RanchState): number {
  let m = state.weather?.coinMult ?? 1.0;
  if (hasConstructedBuilding(state, 'greenhouse') || hasConstructedBuilding(state, 'pekarnya')) m *= 1.15;
  m *= 1 + (state.academyLessons?.farmer ?? 0) * 0.06;
  if (state.atelierStaff?.manager) m *= 1.05;
  return m;
}

export function getAnimalCoinMultiplier(state: RanchState): number {
  let m = state.weather?.coinMult ?? 1.0;
  if (hasConstructedBuilding(state, 'zooshop')) m *= 1.2;
  if (state.atelierStaff?.seamstress) m *= 1.05;
  return m;
}

export function getPredatorCovering(state: RanchState, entity: WorldEntity): WorldEntity | null {
  if (entity.type === 'predator') return null;
  const cx = entity.x + entity.sizeW / 2;
  const cy = entity.y + entity.sizeH / 2;
  for (const e of state.entities) {
    if (e.type !== 'predator') continue;
    const def = PREDATOR_BY_ID[e.kind];
    if (!def) continue;
    const px = e.x + 0.5;
    const py = e.y + 0.5;
    const dist = Math.hypot(cx - px, cy - py);
    if (dist <= def.dangerRadius) {
      return e;
    }
  }
  return null;
}

export function getPredatorExtraEnergy(state: RanchState, predator: WorldEntity): number {
  const def = PREDATOR_BY_ID[predator.kind];
  if (!def) return 2;
  const hasSheriff = hasConstructedBuilding(state, 'sheriff');
  const discount = (state.sheriffLevel ?? (hasSheriff ? 1 : 0)) + (hasSheriff ? 0 : 0);
  return Math.max(1, def.extraEnergy - discount);
}

export function makeDrop(
  wx: number,
  wy: number,
  kind: LootKind,
  amount: number,
  itemId?: string,
  label?: string
): LootDrop {
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.55 + Math.random() * 0.65;
  return {
    id: genId('drop'),
    wx: wx + (Math.random() - 0.5) * 0.3,
    wy: wy + (Math.random() - 0.5) * 0.3,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    z: 0.4,
    vz: 3.1 + Math.random() * 1.4,
    kind,
    amount,
    itemId,
    label,
    spawnedAt: Date.now(),
  };
}

export function maybeDropCollection(
  state: RanchState,
  wx: number,
  wy: number,
  preferredColId: string,
  chance: number
): LootDrop | null {
  if ((state.activeBoosts?.luckUntil ?? 0) > Date.now()) chance = Math.min(1, chance * 2);
  if ((state.activeBoosts?.luckUntil ?? 0) > Date.now()) chance = Math.min(1, chance * 2);
  if (Math.random() > chance) return null;
  let colId = preferredColId;
  if (state.season === 'winter' && Math.random() < 0.28) {
    colId = 'winter';
  }
  const col = getCollectionById(colId);
  if (!col) return null;
  const item = col.items[Math.floor(Math.random() * col.items.length)];
  return makeDrop(wx, wy, 'collection', 1, item.id, `${item.icon} ${item.name}`);
}

export function maybeDropMaterial(wx: number, wy: number, chance = 0.14, pool?: string[]): LootDrop | null {
  if (Math.random() > chance) return null;
  const ids = pool ?? ['nails', 'planks', 'bricks', 'glass', 'shingles', 'rope'];
  const id = ids[Math.floor(Math.random() * ids.length)];
  const mat = MATERIAL_BY_ID[id];
  if (!mat) return null;
  return makeDrop(wx, wy, 'material', 1, id, `${mat.icon} ${mat.name}`);
}

export function grantXp(state: RanchState, rawXp: number, bus?: SimEventBus): void {
  const amount = Math.max(1, Math.round(rawXp * getXpMultiplier(state)));
  state.resources.xp += amount;
  let needed = xpForNextLevel(state.resources.level);
  while (state.resources.xp >= needed) {
    const prevBase = getBaseMaxEnergyForLevel(state.resources.level);
    state.resources.xp -= needed;
    state.resources.level += 1;
    const newBase = getBaseMaxEnergyForLevel(state.resources.level);
    state.resources.maxEnergy = Math.min(140, state.resources.maxEnergy + Math.max(1, newBase - prevBase));
    state.resources.energy = state.resources.maxEnergy;
    state.resources.bucks += 1;
    state.resources.coins += state.resources.level * 120;
    state.stats.level = state.resources.level;
    bus?.onLevelUp(state.resources.level);
    bus?.onSound('levelUp');
    bus?.onToast(`Новый уровень ${state.resources.level}! +1 Агробакс, энергия полная!`, 'gold');
    needed = xpForNextLevel(state.resources.level);
  }
}

export function addStat(state: RanchState, key: string, delta = 1): void {
  state.stats[key] = (state.stats[key] ?? 0) + delta;
  state.stats.level = state.resources.level;
}

export function spawnPredatorEntity(state: RanchState, kind: string, nearX: number, nearY: number): WorldEntity | null {
  const existingPredators = state.entities.filter((e) => e.type === 'predator');
  if (existingPredators.length >= 2) return null;
  const def = PREDATOR_BY_ID[kind];
  if (!def) return null;
  const pos = findFreeTileNear(state.entities, nearX + 1, nearY + 1, 1, 1, state.mapSize);
  if (!pos) return null;
  const ent: WorldEntity = {
    id: genId('pred'),
    type: 'predator',
    kind,
    x: pos.x,
    y: pos.y,
    sizeW: 1,
    sizeH: 1,
    hp: def.hp,
    maxHp: def.hp,
    spawnedAt: Date.now(),
  };
  state.entities.push(ent);
  return ent;
}

export function evaluateQuests(state: RanchState, bus?: SimEventBus): void {
  state.stats.level = state.resources.level;
  // Unlock newly eligible quests
  for (const q of QUESTS) {
    if (state.quests[q.id]) continue;
    if (!q.unlockAfter || state.quests[q.unlockAfter]?.claimed) {
      state.quests[q.id] = { completed: false, claimed: false, progress: {} };
      if (q.onStartSpawnPredator && !state.entities.some((e) => e.type === 'predator')) {
        spawnPredatorEntity(state, q.onStartSpawnPredator, 9, 10);
        bus?.onSound('wolf');
        bus?.onToast('Из леса выбежал волк! Прогони его, пока он не напугал животных!', 'danger');
      }
      bus?.onQuestUnlocked?.(q.id);
    }
  }
  // Check completion of active quests
  for (const q of QUESTS) {
    const qp = state.quests[q.id];
    if (!qp || qp.claimed) continue;
    const allDone = q.goals.every((g) => (state.stats[g.statKey] ?? 0) >= g.target);
    if (allDone && !qp.completed) {
      qp.completed = true;
      bus?.onToast(`Задание «${q.title}» готово! Нажми на иконку слева!`, 'green');
    }
  }
}

export function claimQuestReward(state: RanchState, questId: string, bus?: SimEventBus): boolean {
  const q = QUEST_BY_ID[questId];
  const qp = state.quests[questId];
  if (!q || !qp || !qp.completed || qp.claimed) return false;
  qp.claimed = true;
  state.resources.coins += q.reward.coins;
  addStat(state, 'coinsEarned', q.reward.coins);
  if (q.reward.food) state.resources.food += q.reward.food;
  if (q.reward.wood) state.resources.wood += q.reward.wood;
  if (q.reward.bucks) state.resources.bucks += q.reward.bucks;
  if (q.reward.energy) state.resources.energy = Math.min(state.resources.maxEnergy + 20, state.resources.energy + q.reward.energy);
  if (q.reward.materialId && q.reward.materialQty) {
    state.materials[q.reward.materialId] = (state.materials[q.reward.materialId] ?? 0) + q.reward.materialQty;
  }
  grantXp(state, q.reward.xp, bus);
  bus?.onSound('levelUp');
  bus?.onToast(`Награда получена: +${q.reward.coins} монет, +${q.reward.xp} опыта!`, 'gold');
  evaluateQuests(state, bus);
  return true;
}

export function claimFarmerChapter(state: RanchState, chapterNum: number, bus?: SimEventBus): boolean {
  const def = FARMER_CHAPTERS.find((c) => c.chapter === chapterNum);
  if (!def || state.completedChapters.includes(chapterNum)) return false;
  if ((state.stats[def.statKey] ?? 0) < def.target) return false;
  state.completedChapters.push(chapterNum);
  if (state.activeFarmerChapter === chapterNum) {
    state.activeFarmerChapter = Math.min(FARMER_CHAPTERS.length, chapterNum + 1);
  }
  state.resources.coins += def.reward.coins;
  addStat(state, 'coinsEarned', def.reward.coins);
  if (def.reward.bucks) state.resources.bucks += def.reward.bucks;
  if (def.reward.food) state.resources.food += def.reward.food;
  if (def.reward.wood) state.resources.wood += def.reward.wood;
  if (def.reward.materialId && def.reward.materialQty) {
    state.materials[def.reward.materialId] = (state.materials[def.reward.materialId] ?? 0) + def.reward.materialQty;
  }
  if (def.reward.grantAnimal) {
    state.inventory[`ani_${def.reward.grantAnimal}`] = (state.inventory[`ani_${def.reward.grantAnimal}`] ?? 0) + 1;
  }
  if (def.reward.grantDeco) {
    state.inventory[`deco_${def.reward.grantDeco}`] = (state.inventory[`deco_${def.reward.grantDeco}`] ?? 0) + 1;
  }
  grantXp(state, def.reward.xp, bus);
  bus?.onSound('buildComplete');
  bus?.onToast(`Глава ${chapterNum} «${def.title}» пройдена!`, 'gold');
  evaluateQuests(state, bus);
  return true;
}

export function tickWorldTimers(state: RanchState, now = Date.now()): boolean {
  let changed = false;
  const speed = SPEED_CONFIG[state.speedMode];

  // Energy regen
  const regenMs = speed.energyRegenSec * 1000;
  if (state.resources.energy < state.resources.maxEnergy) {
    const elapsed = now - state.resources.lastEnergyTick;
    if (elapsed >= regenMs) {
      const gained = Math.floor(elapsed / regenMs);
      state.resources.energy = Math.min(state.resources.maxEnergy, state.resources.energy + gained);
      state.resources.lastEnergyTick += gained * regenMs;
      changed = true;
    }
  } else {
    state.resources.lastEnergyTick = now;
  }

  // Crop withering check (generous grace period: 8x grow time so fresh/starter crops stay happy!)
  if (speed.allowWither) {
    for (const e of state.entities) {
      if (e.type !== 'plot' || !e.cropId || e.withered) continue;
      const growMs = getEffectiveGrowSec(e.cropId, state.speedMode, state.weather) * 1000;
      const age = now - (e.plantedAt ?? now);
      if (age >= Math.max(600_000, growMs * 8.0)) {
        e.withered = true;
        changed = true;
      }
    }
  }

  // Animal readiness
  for (const e of state.entities) {
    if (e.type !== 'animal') continue;
    if (!e.needsFeed && now >= (e.readyAt ?? 0)) {
      e.needsFeed = true;
      changed = true;
    }
  }

  // Train return
  if (state.train.status === 'departed' && now >= state.train.returnsAt) {
    state.train.status = 'at_station';
    changed = true;
  }

  // Daily trading refresh
  if (state.tradingQuarter.date !== getTodayStr()) {
    state.tradingQuarter.date = getTodayStr();
    state.tradingQuarter.orders.forEach((o) => (o.completed = false));
    changed = true;
  }

  return changed;
}

export function getPlotStatus(
  entity: WorldEntity,
  state: RanchState,
  now = Date.now(),
  isNeighborView = false
): { stage: 'empty' | 'growing' | 'ripe' | 'withered'; progress: number; remainingSec: number } {
  if (!entity.cropId) return { stage: 'empty', progress: 0, remainingSec: 0 };
  if (isNeighborView) return { stage: 'ripe', progress: 1, remainingSec: 0 };
  if (entity.withered) return { stage: 'withered', progress: 1, remainingSec: 0 };
  const growMs = getEffectiveGrowSec(entity.cropId, state.speedMode, state.weather) * 1000;
  const elapsed = Math.max(0, now - (entity.plantedAt ?? now) + (entity.wateredBoost ?? 0));
  if (elapsed >= growMs) return { stage: 'ripe', progress: 1, remainingSec: 0 };
  return {
    stage: 'growing',
    progress: elapsed / growMs,
    remainingSec: Math.ceil((growMs - elapsed) / 1000),
  };
}

export function getBuildingIncomeReady(
  entity: WorldEntity,
  state: RanchState,
  now = Date.now()
): { ready: boolean; remainingSec: number } {
  if (!entity.constructed) return { ready: false, remainingSec: 0 };
  const sec = getEffectiveBuildingIncomeSec(entity.kind, state.speedMode);
  const elapsed = (now - (entity.lastCollectedAt ?? 0)) / 1000;
  if (elapsed >= sec) return { ready: true, remainingSec: 0 };
  return { ready: false, remainingSec: Math.ceil(sec - elapsed) };
}

export function applyLootDropToState(state: RanchState, drop: LootDrop, bus?: SimEventBus): void {
  switch (drop.kind) {
    case 'coin':
      state.resources.coins += drop.amount;
      addStat(state, 'coinsEarned', drop.amount);
      break;
    case 'xp':
      grantXp(state, drop.amount, bus);
      break;
    case 'wood':
      state.resources.wood += drop.amount;
      break;
    case 'food':
      state.resources.food += drop.amount;
      break;
    case 'energy':
      state.resources.energy = Math.min(state.resources.maxEnergy + 20, state.resources.energy + drop.amount);
      break;
    case 'buck':
      state.resources.bucks += drop.amount;
      break;
    case 'collection':
      if (drop.itemId) {
        state.collections[drop.itemId] = (state.collections[drop.itemId] ?? 0) + drop.amount;
        bus?.onToast(`Найдено: ${drop.label ?? drop.itemId}`, 'info');
      }
      break;
    case 'material':
      if (drop.itemId) {
        state.materials[drop.itemId] = (state.materials[drop.itemId] ?? 0) + drop.amount;
        bus?.onToast(`Стройматериал: ${drop.label ?? drop.itemId}`, 'gold');
      }
      break;
  }
}

export function interactWithEntity(
  state: RanchState,
  entityId: string,
  bus: SimEventBus,
  confirmedExtraEnergy = false
): { ok: boolean; needsWarning?: { predator: WorldEntity; extraEnergy: number }; openConstruction?: WorldEntity; openBuildingModal?: string } {
  const ent = state.entities.find((e) => e.id === entityId);
  if (!ent) return { ok: false };
  const now = Date.now();

  // Catching a fluttering butterfly in Butterfly Valley!
  if (ent.type === 'butterfly') {
    state.entities = state.entities.filter((e) => e.id !== ent.id);
    state.butterfliesCaught = (state.butterfliesCaught ?? 0) + 1;
    const drops: LootDrop[] = [
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'coin', 65),
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'xp', 18),
    ];
    const col = maybeDropCollection(state, ent.x + 0.5, ent.y + 0.5, 'harvest', 0.65);
    if (col) drops.push(col);
    bus.onLoot(drops);
    bus.onSound('xp');
    bus.onToast(`Бабочка поймана! Всего: ${state.butterfliesCaught} (+65 🪙, +18 XP)`, 'green');
    // Respawn a fresh butterfly elsewhere on the meadow
    const rx = Math.max(2, Math.min(state.mapSize - 3, Math.floor(Math.random() * (state.mapSize - 4)) + 2));
    const ry = Math.max(3, Math.min(state.mapSize - 3, Math.floor(Math.random() * (state.mapSize - 5)) + 3));
    state.entities.push({
      id: genId('bf'),
      type: 'butterfly',
      kind: Math.random() < 0.5 ? 'butterfly_pink' : 'butterfly_red',
      x: rx,
      y: ry,
      sizeW: 1,
      sizeH: 1,
    });
    return { ok: true };
  }

  // Clicking a Predator directly chases it!
  if (ent.type === 'predator') {
    const def = PREDATOR_BY_ID[ent.kind];
    if (!def) return { ok: false };
    const useBull = (state.activeBoosts?.bullCharges ?? 0) > 0;
    const useFire = (state.activeBoosts?.fireCharges ?? 0) > 0;
    if (!useFire && state.resources.energy < 1) {
      bus.onToast('Недостаточно энергии! Съешь пирог (клик по еде) или выпей «Огненную воду».', 'danger');
      return { ok: false };
    }
    if (!useFire) state.resources.energy -= 1;
    else state.activeBoosts.fireCharges = Math.max(0, (state.activeBoosts.fireCharges ?? 1) - 1);
    if (useBull) {
      ent.hp = 0;
      state.activeBoosts.bullCharges = Math.max(0, (state.activeBoosts.bullCharges ?? 1) - 1);
    } else {
      ent.hp = (ent.hp ?? def.hp) - 1;
    }
    bus.onSound(ent.kind === 'bear' ? 'bear' : ent.kind === 'snake' ? 'snake' : 'wolf');
    bus.onFloat({ id: genId('fl'), wx: ent.x + 0.5, wy: ent.y + 0.5, text: `-1 ❤️`, color: '#ff5252', createdAt: now });

    if (ent.hp <= 0) {
      state.entities = state.entities.filter((e) => e.id !== ent.id);
      if (ent.kind === 'bandit_scout' || ent.kind === 'bandit_boss') {
        state.banditsDefeated = (state.banditsDefeated ?? 0) + 1;
      }
      addStat(state, 'predatorsChased', 1);
      const drops: LootDrop[] = [
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'coin', def.coinReward),
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'xp', def.xpReward),
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'food', def.foodReward),
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'energy', 2),
      ];
      const col = maybeDropCollection(state, ent.x + 0.5, ent.y + 0.5, def.collectionId, 0.8);
      if (col) drops.push(col);
      const mat = maybeDropMaterial(ent.x + 0.5, ent.y + 0.5, 0.4, ['bricks', 'nails', 'rope']);
      if (mat) drops.push(mat);
      bus.onLoot(drops);
      bus.onToast(`${def.name} прогнан! Отличная работа!`, 'green');
      evaluateQuests(state, bus);
    }
    return { ok: true };
  }

  // Unfinished building opens construction window
  if (ent.type === 'building' && !ent.constructed) {
    return { ok: true, openConstruction: ent };
  }

  // Completed building: collect income if ready, or open its special modal
  if (ent.type === 'building' && ent.constructed) {
    const def = BUILDING_BY_ID[ent.kind];
    if (!def) return { ok: false };
    const inc = getBuildingIncomeReady(ent, state, now);
    if (inc.ready) {
      ent.lastCollectedAt = now;
      const drops: LootDrop[] = [
        makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'coin', def.dailyIncome.coins),
        makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'xp', def.dailyIncome.xp),
      ];
      if (def.dailyIncome.wood) drops.push(makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'wood', def.dailyIncome.wood));
      if (def.dailyIncome.food) drops.push(makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'food', def.dailyIncome.food));
      const col = maybeDropCollection(state, ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'mail', 0.45);
      if (col) drops.push(col);
      const mat = maybeDropMaterial(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 0.25);
      if (mat) drops.push(mat);
      bus.onLoot(drops);
      bus.onSound('coin');
      bus.onToast(`Прибыль собрана: ${def.name}!`, 'gold');
      return { ok: true };
    }
    if (def.opensModal) {
      return { ok: true, openBuildingModal: def.opensModal };
    }
    bus.onToast(`${def.name}: доход через ${inc.remainingSec} сек.`, 'info');
    return { ok: true };
  }

  // Check red predator zone warning!
  const pred = getPredatorCovering(state, ent);
  const extraEnergy = pred ? getPredatorExtraEnergy(state, pred) : 0;
  if (pred && !confirmedExtraEnergy && (ent.type === 'obstacle' || ent.type === 'plot' || ent.type === 'tree' || ent.type === 'animal')) {
    return { ok: false, needsWarning: { predator: pred, extraEnergy } };
  }

  const totalEnergyCost = (state.activeBoosts?.fireCharges ?? 0) > 0 ? 0 : (1 + extraEnergy);

  if (ent.type === 'obstacle') {
    const info = OBSTACLE_INFO[ent.kind];
    if (!info) return { ok: false };
    if (state.resources.energy < totalEnergyCost) {
      bus.onToast(`Нужно ${totalEnergyCost} ед. энергии! Нажми на пирог, чтобы перекусить.`, 'danger');
      return { ok: false };
    }
    if (totalEnergyCost === 0) state.activeBoosts.fireCharges = Math.max(0, (state.activeBoosts.fireCharges ?? 1) - 1);
    else state.resources.energy -= totalEnergyCost;
    const oneHit = (state.activeBoosts?.bearCharges ?? 0) > 0 && (ent.kind === 'pine' || ent.kind === 'oak');
    if (oneHit) {
      ent.hp = 0;
      state.activeBoosts.bearCharges = Math.max(0, (state.activeBoosts.bearCharges ?? 1) - 1);
    } else {
      ent.hp = (ent.hp ?? info.hp) - 1;
    }
    if ((state.activeBoosts?.honeyCharges ?? 0) > 0) state.activeBoosts.honeyCharges = Math.max(0, (state.activeBoosts.honeyCharges ?? 1) - 1);
    bus.onSound(ent.kind === 'rock' ? 'rock' : 'chop');
    bus.onFloat({ id: genId('fl'), wx: ent.x + 0.5, wy: ent.y + 0.5, text: `-${totalEnergyCost} ⚡`, color: '#ffe169', createdAt: now });

    if (ent.hp <= 0) {
      state.entities = state.entities.filter((e) => e.id !== ent.id);
      addStat(state, 'clearedAny', 1);
      if (ent.kind === 'pine' || ent.kind === 'oak' || ent.kind === 'stump') addStat(state, 'treesCleared', 1);
      const woodBonus = (info.wood > 0 ? (state.weather?.woodBonus ?? 0) : 0);
      const drops: LootDrop[] = [
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'coin', info.coin),
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'xp', info.xp),
      ];
      if (info.wood + woodBonus > 0) drops.push(makeDrop(ent.x + 0.5, ent.y + 0.5, 'wood', info.wood + woodBonus));
      const col = maybeDropCollection(state, ent.x + 0.5, ent.y + 0.5, 'lumberjack', 0.35);
      if (col) drops.push(col);
      const mat = maybeDropMaterial(ent.x + 0.5, ent.y + 0.5, 0.14, ent.kind === 'rock' ? ['bricks', 'glass'] : ['planks', 'nails']);
      if (mat) drops.push(mat);
      bus.onLoot(drops);

      // Chance to spawn predator from wild woods!
      if (info.predator && Math.random() < 0.09 && state.resources.level >= 2) {
        const spawned = spawnPredatorEntity(state, info.predator, ent.x, ent.y);
        if (spawned) {
          const pDef = PREDATOR_BY_ID[info.predator];
          bus.onSound(info.predator === 'bear' ? 'bear' : 'snake');
          bus.onToast(`Осторожно! Из чащи вышел ${pDef.name}!`, 'danger');
        }
      }
      evaluateQuests(state, bus);
    }
    return { ok: true };
  }

  if (ent.type === 'plot') {
    const status = getPlotStatus(ent, state, now);
    if (status.stage === 'empty') {
      bus.onToast('Грядка пустая! Выбери семена в Магазине → Семена.', 'info');
      return { ok: true };
    }
    if (status.stage === 'growing') {
      bus.onToast(`Созревает ещё ${status.remainingSec} сек.`, 'info');
      return { ok: true };
    }
    if (state.resources.energy < totalEnergyCost) {
      bus.onToast(`Нужно ${totalEnergyCost} ед. энергии!`, 'danger');
      return { ok: false };
    }
    state.resources.energy -= totalEnergyCost;
    const crop = CROP_BY_ID[ent.cropId ?? ''];
    ent.cropId = null;
    ent.plantedAt = 0;
    ent.wateredBoost = 0;
    const wasWithered = ent.withered;
    ent.withered = false;

    if (wasWithered) {
      bus.onSound('plow');
      bus.onFloat({ id: genId('fl'), wx: ent.x + 0.5, wy: ent.y + 0.5, text: 'Убрано', color: '#ffd166', createdAt: now });
      bus.onToast('Увядший урожай убран. Грядка снова готова к посадке!', 'info');
      return { ok: true };
    }

    if (crop) {
      addStat(state, 'harvests', 1);
      const coins = Math.round(crop.coinYield * getCropCoinMultiplier(state));
      state.inventory[`crop_${crop.id}`] = (state.inventory[`crop_${crop.id}`] ?? 0) + 1;
      const drops: LootDrop[] = [
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'coin', coins),
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'food', crop.foodYield),
        makeDrop(ent.x + 0.5, ent.y + 0.5, 'xp', crop.xpYield),
      ];
      const col = maybeDropCollection(state, ent.x + 0.5, ent.y + 0.5, crop.collectionId, 0.36);
      if (col) drops.push(col);
      bus.onLoot(drops);
      bus.onSound('harvest');

      if (Math.random() < 0.08 && state.resources.level >= 2) {
        const spawned = spawnPredatorEntity(state, 'mole', ent.x, ent.y);
        if (spawned) bus.onToast('В грядках завёлся Крот!', 'danger');
      }
      evaluateQuests(state, bus);
    }
    return { ok: true };
  }

  if (ent.type === 'tree') {
    const tDef = TREE_BY_ID[ent.treeId ?? ent.kind];
    if (!tDef) return { ok: false };
    const ready = now >= (ent.readyAt ?? 0);
    if (!ready) {
      const rem = Math.ceil(((ent.readyAt ?? 0) - now) / 1000);
      bus.onToast(`${tDef.name}: урожай через ${rem} сек.`, 'info');
      return { ok: true };
    }
    if (state.resources.energy < totalEnergyCost) {
      bus.onToast(`Нужно ${totalEnergyCost} ед. энергии!`, 'danger');
      return { ok: false };
    }
    if (totalEnergyCost === 0) state.activeBoosts.fireCharges = Math.max(0, (state.activeBoosts.fireCharges ?? 1) - 1);
    else state.resources.energy -= totalEnergyCost;
    ent.readyAt = now + getEffectiveTreeHarvestSec(tDef.id, state.speedMode) * 1000;
    ent.harvestCount = (ent.harvestCount ?? 0) + 1;
    addStat(state, 'harvests', 1);
    const coins = Math.round(tDef.coinYield * getCropCoinMultiplier(state));
    const drops: LootDrop[] = [
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'coin', coins),
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'food', tDef.foodYield),
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'xp', tDef.xpYield),
    ];
    const col = maybeDropCollection(state, ent.x + 0.5, ent.y + 0.5, tDef.collectionId, 0.35);
    if (col) drops.push(col);
    bus.onLoot(drops);
    bus.onSound('harvest');
    bus.onToast(`Собрано: ${tDef.name}! (+${tDef.foodYield} еды)`, 'green');
    evaluateQuests(state, bus);
    return { ok: true };
  }

  if (ent.type === 'animal') {
    const def = ANIMAL_BY_ID[ent.kind];
    if (!def) return { ok: false };
    if (!ent.needsFeed && now < (ent.readyAt ?? 0)) {
      const rem = Math.ceil(((ent.readyAt ?? 0) - now) / 1000);
      bus.onToast(`${def.name}: следующее кормление через ${rem} сек.`, 'info');
      return { ok: true };
    }
    if (state.resources.energy < totalEnergyCost) {
      bus.onToast(`Нужно ${totalEnergyCost} ед. энергии!`, 'danger');
      return { ok: false };
    }
    if (state.resources.food < 1) {
      bus.onToast('Нет еды для кормления! Собери урожай или порыбачь.', 'danger');
      return { ok: false };
    }
    state.resources.energy -= totalEnergyCost;
    state.resources.food -= 1;
    ent.lastFedAt = now;
    ent.needsFeed = false;
    ent.readyAt = now + getEffectiveAnimalSec(ent.kind, state.speedMode) * 1000;
    ent.fedCount = (ent.fedCount ?? 0) + 1;

    if (ent.stage !== 'adult' && ent.fedCount >= def.feedsToAdult) {
      ent.stage = 'adult';
      bus.onToast(`${def.name} вырос(ла) и теперь приносит ещё больше!`, 'gold');
    }

    addStat(state, 'animalsFed', 1);
    const mult = (ent.stage === 'adult' ? 1.35 : 1.0) * getAnimalCoinMultiplier(state);
    const coins = Math.round(def.coinYield * mult);
    state.inventory[def.productId] = (state.inventory[def.productId] ?? 0) + 1;

    const drops: LootDrop[] = [
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'coin', coins),
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'xp', def.xpYield),
      makeDrop(ent.x + 0.5, ent.y + 0.5, 'food', Math.round(def.foodYield * 0.5)),
    ];
    if (Math.random() < 0.28) {
      drops.push(makeDrop(ent.x + 0.5, ent.y + 0.5, 'energy', 1));
    }
    const col = maybeDropCollection(state, ent.x + 0.5, ent.y + 0.5, def.collectionId, 0.38);
    if (col) drops.push(col);
    const mat = maybeDropMaterial(ent.x + 0.5, ent.y + 0.5, 0.14, ['rope', 'nails']);
    if (mat) drops.push(mat);

    bus.onLoot(drops);
    bus.onSound(ent.kind);

    if (Math.random() < 0.08 && state.resources.level >= 2) {
      const spawned = spawnPredatorEntity(state, 'wolf', ent.x, ent.y);
      if (spawned) {
        bus.onSound('wolf');
        bus.onToast('К загону подкрался Волк! Прогони его!', 'danger');
      }
    }
    evaluateQuests(state, bus);
    return { ok: true };
  }

  return { ok: true };
}

export function buildHammerStep(state: RanchState, entityId: string, bus: SimEventBus): boolean {
  const ent = state.entities.find((e) => e.id === entityId && e.type === 'building');
  if (!ent || ent.constructed) return false;
  const def = BUILDING_BY_ID[ent.kind];
  if (!def) return false;
  if ((ent.hitsDone ?? 0) >= (ent.hitsRequired ?? def.hitsRequired)) {
    bus.onToast('Каркас готов! Добавь недостающие стройматериалы.', 'info');
    return false;
  }
  const free = (state.activeBoosts?.fireCharges ?? 0) > 0;
  if (!free && state.resources.energy < 1) {
    bus.onToast('Нужна 1 ед. энергии для удара молотком!', 'danger');
    return false;
  }
  if (state.resources.wood < 2) {
    bus.onToast('Нужно 2 дрова! Сруби дерево на ранчо.', 'danger');
    return false;
  }
  if (free) state.activeBoosts.fireCharges = (state.activeBoosts.fireCharges ?? 1) - 1;
  else state.resources.energy -= 1;
  state.resources.wood -= 2;
  ent.hitsDone = (ent.hitsDone ?? 0) + 1;
  grantXp(state, 4, bus);
  bus.onSound('hammer');
  bus.onFloat({ id: genId('fl'), wx: ent.x + ent.sizeW / 2, wy: ent.y + ent.sizeH / 2, text: `Тук! ${ent.hitsDone}/${def.hitsRequired}`, color: '#ffe169', createdAt: Date.now() });
  checkBuildingCompletion(state, ent, bus);
  return true;
}

export function addBuildingMaterial(
  state: RanchState,
  entityId: string,
  matId: string,
  buyWithCoins: boolean,
  bus: SimEventBus
): boolean {
  const ent = state.entities.find((e) => e.id === entityId && e.type === 'building');
  if (!ent || ent.constructed) return false;
  const def = BUILDING_BY_ID[ent.kind];
  const mat = MATERIAL_BY_ID[matId];
  if (!def || !mat) return false;
  const req = def.materialsRequired[matId] ?? 0;
  const cur = ent.materialsAdded?.[matId] ?? 0;
  if (cur >= req) return false;

  if (buyWithCoins) {
    if (state.resources.coins < mat.coinPrice) {
      bus.onToast(`Нужно ${mat.coinPrice} монет для покупки «${mat.name}»!`, 'danger');
      return false;
    }
    state.resources.coins -= mat.coinPrice;
  } else {
    if ((state.materials[matId] ?? 0) < 1) {
      bus.onToast(`Нет «${mat.name}» на складе! Купи за монеты или найди на ранчо.`, 'danger');
      return false;
    }
    state.materials[matId] -= 1;
  }

  ent.materialsAdded = { ...(ent.materialsAdded ?? {}), [matId]: cur + 1 };
  bus.onSound('hammer');
  checkBuildingCompletion(state, ent, bus);
  return true;
}

export function finishBuildingWithBucks(state: RanchState, entityId: string, bus: SimEventBus): boolean {
  const ent = state.entities.find((e) => e.id === entityId && e.type === 'building');
  if (!ent || ent.constructed) return false;
  const def = BUILDING_BY_ID[ent.kind];
  if (!def) return false;
  if (state.resources.bucks < 1) {
    bus.onToast('Не хватает Агробакса! Повышай уровень или собирай ежедневный бонус.', 'danger');
    return false;
  }
  state.resources.bucks -= 1;
  ent.hitsDone = def.hitsRequired;
  ent.materialsAdded = { ...def.materialsRequired };
  checkBuildingCompletion(state, ent, bus);
  return true;
}

function checkBuildingCompletion(state: RanchState, ent: WorldEntity, bus: SimEventBus): void {
  const def = BUILDING_BY_ID[ent.kind];
  if (!def) return;
  const hitsOk = (ent.hitsDone ?? 0) >= def.hitsRequired;
  const matsOk = Object.entries(def.materialsRequired).every(
    ([mId, req]) => (ent.materialsAdded?.[mId] ?? 0) >= req
  );
  if (hitsOk && matsOk && !ent.constructed) {
    ent.constructed = true;
    ent.lastCollectedAt = Date.now() - 86400_000; // Ready for first joyful bonus immediately!
    if (ent.kind === 'ambar' || ent.kind === 'lachuga') state.resources.maxEnergy = Math.min(140, state.resources.maxEnergy + 10);
    if (ent.kind === 'house') state.resources.maxEnergy = Math.min(140, state.resources.maxEnergy + 15);
    if (ent.kind === 'ranch') state.resources.maxEnergy = Math.min(140, state.resources.maxEnergy + 20);
    if (ent.kind === 'taverna') state.resources.maxEnergy = Math.min(140, state.resources.maxEnergy + 3);
    addStat(state, 'buildingsBuilt', 1);
    addStat(state, `built_${ent.kind}`, 1);
    grantXp(state, 55, bus);
    bus.onSound('buildComplete');
    bus.onToast(`Поздравляем! Постройка «${def.name}» завершена!`, 'gold');
    evaluateQuests(state, bus);
  }
}

export function turnInCollection(state: RanchState, colId: string, bus: SimEventBus): boolean {
  const col = COLLECTIONS.find((c) => c.id === colId);
  if (!col) return false;
  const hasAll = col.items.every((i) => (state.collections[i.id] ?? 0) >= 1);
  if (!hasAll) {
    bus.onToast('Нужно по 1 экземпляру каждого предмета коллекции!', 'danger');
    return false;
  }
  for (const i of col.items) {
    state.collections[i.id] = Math.max(0, (state.collections[i.id] ?? 0) - 1);
  }
  state.collectionsTurnedIn[colId] = (state.collectionsTurnedIn[colId] ?? 0) + 1;
  addStat(state, 'collectionsTurnedIn', 1);
  // Exact VK FAQ rule: 15 collections/day grants +1 bonus Agrobuck!
  const today = getTodayStr();
  if (!state.dailyCollectionsCount || state.dailyCollectionsCount.date !== today) {
    state.dailyCollectionsCount = { date: today, count: 0, nextBonusAt: 15 };
  }
  state.dailyCollectionsCount.count += 1;
  if (state.dailyCollectionsCount.count >= state.dailyCollectionsCount.nextBonusAt) {
    state.resources.bucks += 1;
    state.dailyCollectionsCount.nextBonusAt += 15;
    bus?.onToast('Бонус коллекционера! +1 Агробакс 💵!', 'gold');
  }
  state.resources.coins += col.reward.coins;
  addStat(state, 'coinsEarned', col.reward.coins);
  if (col.reward.energy) state.resources.energy = Math.min(state.resources.maxEnergy + 20, state.resources.energy + col.reward.energy);
  if (col.reward.food) state.resources.food += col.reward.food;
  if (col.reward.wood) state.resources.wood += col.reward.wood;
  if (col.reward.bucks) state.resources.bucks += col.reward.bucks;
  if (col.reward.materialId && col.reward.materialQty) {
    state.materials[col.reward.materialId] = (state.materials[col.reward.materialId] ?? 0) + col.reward.materialQty;
  }
  grantXp(state, col.reward.xp, bus);
  bus.onSound('levelUp');
  bus.onToast(`Коллекция «${col.name}» обменена! +${col.reward.coins} монет!`, 'gold');
  evaluateQuests(state, bus);
  return true;
}

export function expandTerritory(state: RanchState, bus: SimEventBus): boolean {
  const next = EXPANSIONS.find((e) => e.tier === state.unlockedTier + 1);
  if (!next) {
    bus.onToast('Территория уже полностью расширена!', 'info');
    return false;
  }
  if (state.resources.level < next.levelReq) {
    bus.onToast(`Нужен ${next.levelReq}-й уровень!`, 'danger');
    return false;
  }
  if (state.resources.coins < next.coinCost || state.resources.wood < next.woodCost) {
    bus.onToast(`Нужно ${next.coinCost} монет и ${next.woodCost} дров!`, 'danger');
    return false;
  }
  const isMain = (state.activeLocation ?? 'main') === 'main';
  const oldSize = isMain ? state.mapSize : (state.locations?.main?.mapSize ?? state.mapSize);
  state.resources.coins -= next.coinCost;
  state.resources.wood -= next.woodCost;
  state.unlockedTier = next.tier;
  addStat(state, 'expansionsBought', 1);
  if (isMain) {
    state.mapSize = next.size;
    const newObs = spawnFrontierObstacles(state.entities, state.mapSize, oldSize);
    state.entities.push(...newObs);
  } else if (state.locations?.main) {
    state.locations.main.mapSize = next.size;
    const newObs = spawnFrontierObstacles(state.locations.main.entities, next.size, oldSize);
    state.locations.main.entities.push(...newObs);
  }
  grantXp(state, 90, bus);
  bus.onSound('buildComplete');
  bus.onToast(`Открыта новая земля: ${next.name}!`, 'gold');
  evaluateQuests(state, bus);
  return true;
}

export function getPlaceableSize(type: string, kind: string): { w: number; h: number } {
  if (type === 'building') {
    const b = BUILDING_BY_ID[kind];
    return b ? { w: b.sizeW, h: b.sizeH } : { w: 2, h: 2 };
  }
  if (type === 'decoration') {
    const d = DECORATION_BY_ID[kind];
    return d ? { w: d.sizeW, h: d.sizeH } : { w: 1, h: 1 };
  }
  return { w: 1, h: 1 };
}

export function canPlaceAt(
  state: RanchState,
  x: number,
  y: number,
  w: number,
  h: number,
  ignoreId?: string,
  allowOnPath = false
): boolean {
  return !isTileOccupied(state.entities, x, y, w, h, state.mapSize, ignoreId, allowOnPath);
}

export function collectBuildingIncome(state: RanchState, entityId: string, bus: SimEventBus): boolean {
  const ent = state.entities.find((e) => e.id === entityId && e.type === 'building' && e.constructed);
  if (!ent) return false;
  const def = BUILDING_BY_ID[ent.kind];
  if (!def) return false;
  const now = Date.now();
  const inc = getBuildingIncomeReady(ent, state, now);
  if (!inc.ready) {
    bus.onToast(`${def.name}: бонус будет готов через ${inc.remainingSec} с.`, 'info');
    return false;
  }
  ent.lastCollectedAt = now;
  const helperBonus = 1 + (state.academyLessons?.helper ?? 0) * 0.1 + (state.atelierStaff?.cutter ? 0.05 : 0);
  const coins = Math.round(def.dailyIncome.coins * helperBonus);
  const drops: LootDrop[] = [
    makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'coin', coins),
    makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'xp', def.dailyIncome.xp),
  ];
  if (def.dailyIncome.wood) drops.push(makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'wood', def.dailyIncome.wood));
  if (def.dailyIncome.food) drops.push(makeDrop(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'food', def.dailyIncome.food));
  // Authentic Tavern bonus: +1 max energy on daily bonus collect!
  if (ent.kind === 'taverna' && state.resources.maxEnergy < 140) {
    state.resources.maxEnergy += 1;
    state.resources.energy += 1;
    bus.onToast('Таверна: +1 к максимальной энергии!', 'gold');
  }
  const col = maybeDropCollection(state, ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 'mail', 0.45);
  if (col) drops.push(col);
  const mat = maybeDropMaterial(ent.x + ent.sizeW / 2, ent.y + ent.sizeH / 2, 0.25);
  if (mat) drops.push(mat);
  bus.onLoot(drops);
  bus.onSound('coin');
  bus.onToast(`Бонус собран: ${def.name} (+${coins} монет)!`, 'gold');
  return true;
}

export function craftRecipeInState(state: RanchState, recipeId: string, bus: SimEventBus): boolean {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (recipe.outputKind === 'seeder' && state.seederOwned) {
    bus.onToast('Сеялка 2×2 уже собрана!', 'info');
    return false;
  }
  const hasIng = (ing: typeof recipe.ing1): boolean => {
    if (ing.kind === 'resource') {
      if (ing.id === 'wood') return state.resources.wood >= ing.qty;
      if (ing.id === 'food') return state.resources.food >= ing.qty;
      if (ing.id === 'coins') return state.resources.coins >= ing.qty;
      if (ing.id === 'energy') return state.resources.energy >= ing.qty;
    }
    if (ing.kind === 'material') return (state.materials[ing.id] ?? 0) >= ing.qty;
    if (ing.kind === 'crafted') return (state.craftedItems?.[ing.id] ?? 0) >= ing.qty;
    if (ing.kind === 'inventory') return (state.inventory[ing.id] ?? 0) >= ing.qty;
    return false;
  };
  const takeIng = (ing: typeof recipe.ing1) => {
    if (ing.kind === 'resource') {
      if (ing.id === 'wood') state.resources.wood -= ing.qty;
      if (ing.id === 'food') state.resources.food -= ing.qty;
      if (ing.id === 'coins') state.resources.coins -= ing.qty;
      if (ing.id === 'energy') state.resources.energy -= ing.qty;
    } else if (ing.kind === 'material') {
      state.materials[ing.id] = (state.materials[ing.id] ?? 0) - ing.qty;
    } else if (ing.kind === 'crafted') {
      if (!state.craftedItems) state.craftedItems = {};
      state.craftedItems[ing.id] = (state.craftedItems[ing.id] ?? 0) - ing.qty;
    } else if (ing.kind === 'inventory') {
      state.inventory[ing.id] = (state.inventory[ing.id] ?? 0) - ing.qty;
    }
  };
  if (!hasIng(recipe.ing1) || !hasIng(recipe.ing2)) {
    bus.onToast('Недостаточно ингредиентов для создания!', 'danger');
    return false;
  }
  takeIng(recipe.ing1);
  takeIng(recipe.ing2);

  if (recipe.outputKind === 'crafted') {
    if (!state.craftedItems) state.craftedItems = {};
    state.craftedItems[recipe.outputId] = (state.craftedItems[recipe.outputId] ?? 0) + recipe.outputQty;
  } else if (recipe.outputKind === 'material') {
    state.materials[recipe.outputId] = (state.materials[recipe.outputId] ?? 0) + recipe.outputQty;
  } else if (recipe.outputKind === 'meal') {
    if (!state.meals) state.meals = {};
    state.meals[recipe.outputId] = (state.meals[recipe.outputId] ?? 0) + recipe.outputQty;
  } else if (recipe.outputKind === 'potion') {
    state.boosts[recipe.outputId] = (state.boosts[recipe.outputId] ?? 0) + recipe.outputQty;
  } else if (recipe.outputKind === 'seeder') {
    state.seederOwned = true;
    state.seederActive = true;
  }
  grantXp(state, recipe.xpReward, bus);
  bus.onSound('buildComplete');
  bus.onToast(`Создано: ${recipe.outputName} ×${recipe.outputQty}! (+${recipe.xpReward} XP)`, 'green');
  evaluateQuests(state, bus);
  return true;
}
