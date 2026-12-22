import { createDefaultAvatar } from './avatarCatalog';
import {
  BUILDING_BY_ID,
  MATERIALS,
  OBSTACLE_INFO,
  getEffectiveGrowSec,
  getTodayStr,
  rollDailyWeather,
} from './catalog';
import type {
  AvatarGender,
  MerchantOrder,
  RanchState,
  TradingState,
  TrainCrate,
  TrainState,
  WorldEntity,
} from './types';

let _idCounter = 1;
export function genId(prefix = 'e'): string {
  _idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${_idCounter}`;
}

export function isTileOccupied(
  entities: WorldEntity[],
  x: number,
  y: number,
  sizeW: number,
  sizeH: number,
  mapSize: number,
  ignoreId?: string,
  allowOnPath = false
): boolean {
  if (x < 0 || y < 0 || x + sizeW > mapSize || y + sizeH > mapSize) return true;
  for (const e of entities) {
    if (e.id === ignoreId) continue;
    if (allowOnPath && e.type === 'decoration' && e.kind === 'path_cobble') continue;
    const overlap =
      x < e.x + e.sizeW &&
      x + sizeW > e.x &&
      y < e.y + e.sizeH &&
      y + sizeH > e.y;
    if (overlap) return true;
  }
  return false;
}

export function findFreeTileNear(
  entities: WorldEntity[],
  cx: number,
  cy: number,
  sizeW: number,
  sizeH: number,
  mapSize: number
): { x: number; y: number } | null {
  for (let r = 0; r < mapSize; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const tx = Math.round(cx + dx);
        const ty = Math.round(cy + dy);
        if (!isTileOccupied(entities, tx, ty, sizeW, sizeH, mapSize)) {
          return { x: tx, y: ty };
        }
      }
    }
  }
  return null;
}

export function generateTrainCrates(): TrainCrate[] {
  const pool = [
    { itemId: 'wood', name: 'Дрова', min: 6, max: 12, coin: 160, xp: 28 },
    { itemId: 'food', name: 'Провизия', min: 8, max: 16, coin: 180, xp: 32 },
    { itemId: 'crop_clover', name: 'Клевер', min: 2, max: 4, coin: 140, xp: 25 },
    { itemId: 'crop_carrot', name: 'Морковь', min: 2, max: 3, coin: 170, xp: 30 },
    { itemId: 'crop_wheat', name: 'Пшеница', min: 2, max: 3, coin: 200, xp: 36 },
    { itemId: 'crop_sunflower', name: 'Подсолнух', min: 1, max: 2, coin: 220, xp: 40 },
    { itemId: 'prod_egg', name: 'Яйца', min: 1, max: 3, coin: 190, xp: 35 },
  ];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3).map((p, idx) => {
    const required = p.min + Math.floor(Math.random() * (p.max - p.min + 1));
    return {
      id: `crate_${Date.now()}_${idx}`,
      itemId: p.itemId,
      name: p.name,
      required,
      filled: false,
      coinReward: p.coin + required * 12,
      xpReward: p.xp,
    };
  });
}

export function createInitialTrain(): TrainState {
  return {
    status: 'at_station',
    crates: generateTrainCrates(),
    returnsAt: 0,
    tripsCompleted: 0,
    lastDepartedAt: 0,
  };
}

export function createDailyTrading(): TradingState {
  const date = getTodayStr();
  const matPool = MATERIALS.map((m) => m.id);
  const pickMat = () => matPool[Math.floor(Math.random() * matPool.length)];
  const orders: MerchantOrder[] = [
    {
      id: `ord_${date}_1`,
      title: 'Обоз в Техас',
      itemId: 'wood',
      itemName: 'Дрова',
      qty: 10,
      coinReward: 260,
      xpReward: 40,
      materialReward: pickMat(),
      completed: false,
    },
    {
      id: `ord_${date}_2`,
      title: 'Провизия для шерифа',
      itemId: 'food',
      itemName: 'Еда',
      qty: 12,
      coinReward: 290,
      xpReward: 45,
      materialReward: pickMat(),
      completed: false,
    },
    {
      id: `ord_${date}_3`,
      title: 'Ярмарочный заказ',
      itemId: 'crop_wheat',
      itemName: 'Пшеница',
      qty: 2,
      coinReward: 340,
      xpReward: 55,
      materialReward: pickMat(),
      completed: false,
    },
  ];
  return {
    date,
    orders,
    priceMultipliers: {
      crop_clover: 1.0,
      crop_carrot: 1.15,
      crop_wheat: 1.25,
      crop_sunflower: 1.1,
      crop_corn: 1.2,
      crop_tomato: 1.15,
      crop_potato: 1.3,
      crop_strawberry: 1.25,
      crop_pumpkin: 1.35,
      crop_watermelon: 1.3,
      crop_cotton: 1.4,
    },
  };
}

export function spawnFrontierObstacles(
  entities: WorldEntity[],
  mapSize: number,
  minRing = 0
): WorldEntity[] {
  const added: WorldEntity[] = [];
  const kinds = ['pine', 'pine', 'oak', 'rock', 'stump', 'grass', 'grass', 'flowers', 'mushroom', 'cactus', 'berry'];
  const all = [...entities];

  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      if (minRing > 0 && x < minRing && y < minRing) continue;
      if (isTileOccupied(all, x, y, 1, 1, mapSize)) continue;

      const edgeDist = Math.min(x, y, mapSize - 1 - x, mapSize - 1 - y);
      const density = minRing > 0 ? 0.38 : edgeDist <= 2 ? 0.44 : 0.16;
      if (Math.random() > density) continue;

      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const info = OBSTACLE_INFO[kind];
      const ent: WorldEntity = {
        id: genId('obs'),
        type: 'obstacle',
        kind,
        x,
        y,
        sizeW: 1,
        sizeH: 1,
        hp: info.hp,
        maxHp: info.hp,
      };
      added.push(ent);
      all.push(ent);
    }
  }
  return added;
}

export function createStarterRanch(
  uid: string,
  rancherName: string,
  avatarGender: AvatarGender
): RanchState {
  const mapSize = 18;
  const now = Date.now();
  const entities: WorldEntity[] = [];

  // Place iconic original VK buildings so frame 1 looks 100% like the real 2010 game!
  const stationDef = BUILDING_BY_ID.station;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'station', x: 0, y: 1,
    sizeW: stationDef.sizeW, sizeH: stationDef.sizeH, constructed: true,
    hitsDone: stationDef.hitsRequired, hitsRequired: stationDef.hitsRequired,
    materialsAdded: { ...stationDef.materialsRequired }, lastCollectedAt: now,
  });

  const depotDef = BUILDING_BY_ID.depot;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'depot', x: 0, y: 5,
    sizeW: depotDef.sizeW, sizeH: depotDef.sizeH, constructed: true,
    hitsDone: depotDef.hitsRequired, hitsRequired: depotDef.hitsRequired,
    materialsAdded: { ...depotDef.materialsRequired }, lastCollectedAt: now,
  });

  const houseDef = BUILDING_BY_ID.lachuga;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'lachuga', x: 6, y: 2,
    sizeW: houseDef.sizeW, sizeH: houseDef.sizeH, constructed: true,
    hitsDone: houseDef.hitsRequired, hitsRequired: houseDef.hitsRequired,
    materialsAdded: { ...houseDef.materialsRequired }, lastCollectedAt: now - 3600_000,
  });

  const barnDef = BUILDING_BY_ID.ambar;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'ambar', x: 10, y: 2,
    sizeW: barnDef.sizeW, sizeH: barnDef.sizeH, constructed: true,
    hitsDone: barnDef.hitsRequired, hitsRequired: barnDef.hitsRequired,
    materialsAdded: { ...barnDef.materialsRequired }, lastCollectedAt: now - 3600_000,
  });

  const marketDef = BUILDING_BY_ID.market;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'market', x: 7, y: 6,
    sizeW: marketDef.sizeW, sizeH: marketDef.sizeH, constructed: true,
    hitsDone: marketDef.hitsRequired, hitsRequired: marketDef.hitsRequired,
    materialsAdded: { ...marketDef.materialsRequired }, lastCollectedAt: now,
  });

  const pondDef = BUILDING_BY_ID.pond;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'pond', x: 10, y: 7,
    sizeW: pondDef.sizeW, sizeH: pondDef.sizeH, constructed: true,
    hitsDone: pondDef.hitsRequired, hitsRequired: pondDef.hitsRequired,
    materialsAdded: { ...pondDef.materialsRequired }, lastCollectedAt: now,
  });

  // Unfinished Post Office showing real VK wooden scaffolding!
  const postDef = BUILDING_BY_ID.pochta;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'pochta', x: 3, y: 4,
    sizeW: postDef.sizeW, sizeH: postDef.sizeH, constructed: false,
    hitsDone: 2, hitsRequired: postDef.hitsRequired,
    materialsAdded: { nails: 1 }, lastCollectedAt: now,
  });

  // Brick fence corner + cobblestone path + flowerbed + haybale + well
  const fenceCoords: [number, number][] = [
    [2, 8], [2, 9], [2, 10], [2, 11], [3, 11], [4, 11], [5, 11],
  ];
  for (const [fx, fy] of fenceCoords) {
    entities.push({ id: genId('deco'), type: 'decoration', kind: 'fence_brick', x: fx, y: fy, sizeW: 1, sizeH: 1 });
  }
  for (let cx = 6; cx <= 9; cx++) {
    entities.push({ id: genId('deco'), type: 'decoration', kind: 'path_cobble', x: cx, y: 5, sizeW: 1, sizeH: 1 });
  }
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'well', x: 9, y: 6, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'flower_bed', x: 6, y: 7, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'hay_bale', x: 13, y: 5, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'scarecrow', x: 3, y: 7, sizeW: 1, sizeH: 1 });

  // 4 starter plowed plots with REAL lush 4-stage VK crops (just ripe, never withered!)
  const ripeAt = (id: string) => now - getEffectiveGrowSec(id, 'accelerated') * 1000 - 15_000;
  entities.push({ id: genId('plot'), type: 'plot', kind: 'plot', x: 4, y: 8, sizeW: 1, sizeH: 1, cropId: 'clover', plantedAt: ripeAt('clover'), withered: false });
  entities.push({ id: genId('plot'), type: 'plot', kind: 'plot', x: 5, y: 8, sizeW: 1, sizeH: 1, cropId: 'wheat', plantedAt: ripeAt('wheat'), withered: false });
  entities.push({ id: genId('plot'), type: 'plot', kind: 'plot', x: 4, y: 9, sizeW: 1, sizeH: 1, cropId: 'corn', plantedAt: ripeAt('corn'), withered: false });
  entities.push({ id: genId('plot'), type: 'plot', kind: 'plot', x: 5, y: 9, sizeW: 1, sizeH: 1, cropId: 'pumpkin', plantedAt: ripeAt('pumpkin'), withered: false });

  // Authentic Starter Fruit Orchard (clear open space away from barn so clicking always harvests!)
  entities.push({ id: genId('tree'), type: 'tree', kind: 'apple', treeId: 'apple', x: 9, y: 9, sizeW: 1, sizeH: 1, plantedAt: now - 3600_000, readyAt: now - 1000, harvestCount: 0 });
  entities.push({ id: genId('tree'), type: 'tree', kind: 'cherry', treeId: 'cherry', x: 10, y: 9, sizeW: 1, sizeH: 1, plantedAt: now - 3600_000, readyAt: now - 1000, harvestCount: 0 });

  // Original VK animals (Chicken, Sheep, Cow!) & prowling Wolf + Mole showing exact danger aura!
  entities.push({ id: genId('ani'), type: 'animal', kind: 'chicken', x: 6, y: 9, sizeW: 1, sizeH: 1, stage: 'adult', fedCount: 11, lastFedAt: now - 600_000, readyAt: now - 1000, needsFeed: true });
  entities.push({ id: genId('ani'), type: 'animal', kind: 'sheep', x: 7, y: 9, sizeW: 1, sizeH: 1, stage: 'adult', fedCount: 10, lastFedAt: now - 600_000, readyAt: now - 1000, needsFeed: true });
  entities.push({ id: genId('ani'), type: 'animal', kind: 'cow', x: 8, y: 9, sizeW: 1, sizeH: 1, stage: 'adult', fedCount: 8, lastFedAt: now - 600_000, readyAt: now - 1000, needsFeed: true });
  entities.push({ id: genId('pred'), type: 'predator', kind: 'boar', x: 11, y: 11, sizeW: 1, sizeH: 1, hp: 5, maxHp: 5, spawnedAt: now });
  entities.push({ id: genId('pred'), type: 'predator', kind: 'mole', x: 2, y: 12, sizeW: 1, sizeH: 1, hp: 4, maxHp: 4, spawnedAt: now });

  // Reserve a clean meadow around the center & starter orchard, then scatter woods, rocks, mushrooms & cacti
  const reserved: WorldEntity[] = [
    ...entities,
    { id: '_res_center', type: 'decoration', kind: 'hay_bale', x: 4, y: 7, sizeW: 8, sizeH: 4 },
  ];
  const generated = spawnFrontierObstacles(reserved, mapSize);
  // Make sure there are a couple of guaranteed nearby clearables right in view
  const guaranteed: Array<[string, number, number]> = [
    ['grass', 12, 10],
    ['flowers', 12, 9],
    ['mushroom', 11, 11],
    ['pine', 14, 6],
    ['oak', 14, 4],
    ['rock', 3, 5],
    ['cactus', 13, 12],
  ];
  for (const [kind, gx, gy] of guaranteed) {
    if (!isTileOccupied(entities, gx, gy, 1, 1, mapSize)) {
      const info = OBSTACLE_INFO[kind];
      entities.push({
        id: genId('obs'),
        type: 'obstacle',
        kind,
        x: gx,
        y: gy,
        sizeW: 1,
        sizeH: 1,
        hp: info.hp,
        maxHp: info.hp,
      });
    }
  }
  for (const g of generated) {
    if (!isTileOccupied(entities, g.x, g.y, 1, 1, mapSize)) {
      entities.push(g);
    }
  }

  return {
    uid,
    rancherName: rancherName.trim() || 'Ковбой',
    avatarGender,
    hatColor: '#8d5524',
    mapSize,
    unlockedTier: 0,
    season: 'summer',
    speedMode: 'accelerated',
    resources: {
      coins: 950,
      bucks: 5,
      wood: 24,
      food: 25,
      energy: 28,
      maxEnergy: 30,
      xp: 0,
      level: 1,
      reputation: 5,
      lastEnergyTick: now,
    },
    entities,
    inventory: {
      crop_clover: 2,
      crop_wheat: 1,
    },
    materials: {
      nails: 3,
      planks: 3,
      bricks: 1,
      glass: 1,
      shingles: 1,
      rope: 2,
    },
    collections: {
      col_axe: 1,
      col_sickle: 1,
      col_bell: 1,
    },
    collectionsTurnedIn: {},
    quests: {
      q_welcome: { completed: false, claimed: false, progress: {} },
    },
    activeFarmerChapter: 1,
    completedChapters: [],
    mastery: {},
    claimedStatues: [],
    weather: rollDailyWeather(),
    dailyStreak: { day: 1, lastClaimDate: '' },
    train: createInitialTrain(),
    tradingQuarter: createDailyTrading(),
    neighborHelpToday: {},
    friendUids: [],
    boosts: { luck: 1, honey: 1, bear: 1, firewater: 1, bull: 1, lightning: 1 },
    activeBoosts: {},
    dailyCollectionsCount: { date: getTodayStr(), count: 0, nextBonusAt: 15 },
    hiredToday: { date: getTodayStr(), count: 0 },
    pendingGifts: [
      {
        id: genId('gift'),
        fromName: 'Маша',
        fromUid: 'npc_masha',
        itemKind: 'material',
        itemId: 'nails',
        amount: 2,
        label: 'Гвозди ×2 (на новоселье!)',
        createdAt: now,
      },
      {
        id: genId('gift'),
        fromName: 'Шериф Джек',
        fromUid: 'npc_sheriff',
        itemKind: 'food',
        amount: 10,
        label: 'Яблочный пирог ×10',
        createdAt: now,
      },
    ],
    stats: {
      level: 1,
      harvests: 0,
      clearedAny: 0,
      treesCleared: 0,
      plotsPlowed: 0,
      cropsPlanted: 0,
      foodEaten: 0,
      buildingsBuilt: 0,
      predatorsChased: 0,
      animalsBought: 0,
      animalsFed: 0,
      neighborHelps: 0,
      collectionsTurnedIn: 0,
      ordersCompleted: 0,
      trainsSent: 0,
      shootingGames: 0,
      fishCaught: 0,
      pokerWins: 0,
      minigamesPlayed: 0,
      winterToggled: 0,
      winterDecoPlaced: 0,
      expansionsBought: 0,
      statuesClaimed: 0,
      coinsEarned: 0,
    },
    sound: { musicVol: 0.25, sfxVol: 0.65, muted: false },
    animationsEnabled: true,
    activeLocation: 'main',
    locations: {},
    equippedOutfit: avatarGender === 'cowgirl' ? 'cowgirl_classic' : 'cowboy_classic',
    unlockedOutfits: ['cowboy_classic', 'cowgirl_classic'],
    craftedItems: { fire: 2, pin: 1 },
    meals: { breakfast: 3, lunch: 2, dinner: 1 },
    academyLessons: {},
    atelierStaff: {},
    buildingSkins: {},
    seederOwned: false,
    seederActive: false,
    wishlist: [],
    avatar: createDefaultAvatar(avatarGender),
    stamps: 5,
    shedLevel: 1,
    sheepFarmLevel: 1,
    greenhouseLevel: 1,
    greenhouseSlots: [
      { cropId: null, plantedAt: 0 },
      { cropId: null, plantedAt: 0 },
      { cropId: null, plantedAt: 0 },
      { cropId: null, plantedAt: 0 },
    ],
    sheriffLevel: 1,
    claimedBounties: [],
    trapActive: null,
    trapTamedCount: 0,
    santaStockings: 0,
    butterfliesCaught: 0,
    banditsDefeated: 0,
    updatedAt: now,
  };
}

export function createNorthLocationEntities(): { mapSize: number; season: 'winter'; entities: WorldEntity[] } {
  const mapSize = 18;
  const now = Date.now();
  const entities: WorldEntity[] = [];

  // Winter outpost centered around Santa's house + Ranger cabin + Pond + Pine woods!
  const santaDef = BUILDING_BY_ID.santahouse;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'santahouse', x: 7, y: 3,
    sizeW: santaDef.sizeW, sizeH: santaDef.sizeH, constructed: true,
    hitsDone: santaDef.hitsRequired, hitsRequired: santaDef.hitsRequired,
    materialsAdded: { ...santaDef.materialsRequired }, lastCollectedAt: now - 3600_000,
  });

  const rangerDef = BUILDING_BY_ID.ranger;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'ranger', x: 4, y: 5,
    sizeW: rangerDef.sizeW, sizeH: rangerDef.sizeH, constructed: true,
    hitsDone: rangerDef.hitsRequired, hitsRequired: rangerDef.hitsRequired,
    materialsAdded: { ...rangerDef.materialsRequired }, lastCollectedAt: now - 3600_000,
  });

  // Ice sculptures matching original Northern Lands / Lapland!
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'ice_fountain', x: 7, y: 8, sizeW: 2, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'ice_heart', x: 11, y: 6, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'ice_bear', x: 10, y: 9, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'ice_penguin', x: 5, y: 9, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'xmas_lamp', x: 6, y: 6, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'xmas_lamp', x: 11, y: 4, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('ani'), type: 'animal', kind: 'alpaca', x: 7, y: 10, sizeW: 1, sizeH: 1, stage: 'adult', fedCount: 11, readyAt: now - 1000, needsFeed: true });
  entities.push({ id: genId('pred'), type: 'predator', kind: 'bear', x: 12, y: 11, sizeW: 1, sizeH: 1, hp: 6, maxHp: 6, spawnedAt: now });

  const reserved: WorldEntity[] = [
    ...entities,
    { id: '_res_north', type: 'decoration', kind: 'hay_bale', x: 4, y: 3, sizeW: 9, sizeH: 9 },
  ];
  const generated = spawnFrontierObstacles(reserved, mapSize).map((g) => ({
    ...g,
    kind: g.kind === 'cactus' || g.kind === 'flowers' || g.kind === 'grass' ? 'pine' : g.kind,
  }));
  for (const g of generated) {
    if (!isTileOccupied(entities, g.x, g.y, 1, 1, mapSize)) entities.push(g);
  }
  return { mapSize, season: 'winter', entities };
}

export function createButterfliesLocationEntities(): { mapSize: number; season: 'summer'; entities: WorldEntity[] } {
  const mapSize = 18;
  const now = Date.now();
  const entities: WorldEntity[] = [];

  const greenhouse = BUILDING_BY_ID.greenhouse;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'greenhouse', x: 7, y: 3,
    sizeW: greenhouse.sizeW, sizeH: greenhouse.sizeH, constructed: true,
    hitsDone: greenhouse.hitsRequired, hitsRequired: greenhouse.hitsRequired,
    materialsAdded: { ...greenhouse.materialsRequired }, lastCollectedAt: now,
  });

  const flowerCoords: [number, number][] = [
    [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7],
    [4, 8], [5, 8], [8, 8], [9, 8], [11, 6], [12, 6], [11, 7], [12, 7],
  ];
  const flowerKinds = ['tulip', 'rose', 'flowers'];
  flowerCoords.forEach(([fx, fy], idx) => {
    const cid = flowerKinds[idx % flowerKinds.length];
    entities.push({
      id: genId('plot'), type: 'plot', kind: 'plot', x: fx, y: fy, sizeW: 1, sizeH: 1,
      cropId: cid, plantedAt: now - getEffectiveGrowSec(cid, 'accelerated') * 1000 - 10_000, withered: false,
    });
  });

  // Fluttering collectible butterflies!
  const bfSpots: [number, number, string][] = [
    [5, 6, 'butterfly_pink'], [7, 6, 'butterfly_red'], [9, 6, 'butterfly_pink'],
    [11, 5, 'butterfly_red'], [6, 9, 'butterfly_pink'], [10, 9, 'butterfly_red'],
    [13, 8, 'butterfly_pink'], [4, 10, 'butterfly_red'],
  ];
  for (const [bx, by, bk] of bfSpots) {
    entities.push({ id: genId('bf'), type: 'butterfly', kind: bk, x: bx, y: by, sizeW: 1, sizeH: 1 });
  }

  entities.push({ id: genId('deco'), type: 'decoration', kind: 'stone_arch', x: 6, y: 11, sizeW: 2, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'bench', x: 9, y: 11, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'flower_bed', x: 4, y: 11, sizeW: 1, sizeH: 1 });

  const reserved: WorldEntity[] = [...entities, { id: '_res_bf', type: 'decoration', kind: 'hay_bale', x: 3, y: 3, sizeW: 11, sizeH: 9 }];
  const obs = spawnFrontierObstacles(reserved, mapSize).map((g) => ({
    ...g, kind: g.kind === 'cactus' || g.kind === 'rock' ? 'flowers' : g.kind,
  }));
  for (const g of obs) {
    if (!isTileOccupied(entities, g.x, g.y, 1, 1, mapSize)) entities.push(g);
  }
  return { mapSize, season: 'summer', entities };
}

export function createCellarLocationEntities(): { mapSize: number; season: 'summer'; entities: WorldEntity[] } {
  const mapSize = 18;
  const now = Date.now();
  const entities: WorldEntity[] = [];

  const mineDef = BUILDING_BY_ID.mine;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'mine', x: 2, y: 2,
    sizeW: mineDef.sizeW, sizeH: mineDef.sizeH, constructed: true,
    hitsDone: mineDef.hitsRequired, hitsRequired: mineDef.hitsRequired,
    materialsAdded: { ...mineDef.materialsRequired }, lastCollectedAt: now,
  });

  // Glowing mushroom cultivation beds inside the cellar!
  const mushBeds: [number, number, string][] = [
    [6, 5, 'mush_champignon'], [7, 5, 'mush_chanterelle'], [8, 5, 'mush_porcini'], [9, 5, 'mush_glow'],
    [6, 6, 'mush_glow'], [7, 6, 'mush_porcini'], [8, 6, 'mush_chanterelle'], [9, 6, 'mush_champignon'],
  ];
  for (const [mx, my, mid] of mushBeds) {
    entities.push({
      id: genId('plot'), type: 'plot', kind: 'plot', x: mx, y: my, sizeW: 1, sizeH: 1,
      cropId: mid, plantedAt: now - getEffectiveGrowSec(mid, 'accelerated') * 1000 - 15_000, withered: false,
    });
  }

  // Silver treasure chest & boulders
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'well', x: 11, y: 3, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('obs'), type: 'obstacle', kind: 'rock', x: 4, y: 10, sizeW: 1, sizeH: 1, hp: 3, maxHp: 3 });
  entities.push({ id: genId('obs'), type: 'obstacle', kind: 'rock', x: 12, y: 9, sizeW: 1, sizeH: 1, hp: 3, maxHp: 3 });
  entities.push({ id: genId('obs'), type: 'obstacle', kind: 'rock', x: 13, y: 5, sizeW: 1, sizeH: 1, hp: 3, maxHp: 3 });
  entities.push({ id: genId('obs'), type: 'obstacle', kind: 'mushroom', x: 5, y: 9, sizeW: 1, sizeH: 1, hp: 1, maxHp: 1 });
  entities.push({ id: genId('obs'), type: 'obstacle', kind: 'mushroom', x: 10, y: 10, sizeW: 1, sizeH: 1, hp: 1, maxHp: 1 });

  // Cellar Bandits rendered as layered avatars matching original bandits!
  entities.push({ id: genId('pred'), type: 'predator', kind: 'bandit_scout', x: 11, y: 7, sizeW: 1, sizeH: 1, hp: 5, maxHp: 5, spawnedAt: now });
  entities.push({ id: genId('pred'), type: 'predator', kind: 'bandit_boss', x: 7, y: 10, sizeW: 1, sizeH: 1, hp: 7, maxHp: 7, spawnedAt: now });

  return { mapSize, season: 'summer', entities };
}

export function createForestLocationEntities(): { mapSize: number; season: 'summer'; entities: WorldEntity[] } {
  const mapSize = 18;
  const now = Date.now();
  const entities: WorldEntity[] = [];

  const rangerDef = BUILDING_BY_ID.ranger;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'ranger', x: 6, y: 4,
    sizeW: rangerDef.sizeW, sizeH: rangerDef.sizeH, constructed: true,
    hitsDone: rangerDef.hitsRequired, hitsRequired: rangerDef.hitsRequired,
    materialsAdded: { ...rangerDef.materialsRequired }, lastCollectedAt: now,
  });

  const trapDef = BUILDING_BY_ID.trap;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'trap', x: 10, y: 5,
    sizeW: trapDef.sizeW, sizeH: trapDef.sizeH, constructed: true,
    hitsDone: trapDef.hitsRequired, hitsRequired: trapDef.hitsRequired,
    materialsAdded: { ...trapDef.materialsRequired }, lastCollectedAt: now,
  });

  entities.push({ id: genId('pred'), type: 'predator', kind: 'boar', x: 4, y: 9, sizeW: 1, sizeH: 1, hp: 5, maxHp: 5, spawnedAt: now });
  entities.push({ id: genId('pred'), type: 'predator', kind: 'wolf', x: 12, y: 10, sizeW: 1, sizeH: 1, hp: 5, maxHp: 5, spawnedAt: now });
  entities.push({ id: genId('pred'), type: 'predator', kind: 'bear', x: 8, y: 12, sizeW: 1, sizeH: 1, hp: 6, maxHp: 6, spawnedAt: now });

  const reserved: WorldEntity[] = [...entities, { id: '_res_forest', type: 'decoration', kind: 'hay_bale', x: 5, y: 4, sizeW: 8, sizeH: 5 }];
  const generated = spawnFrontierObstacles(reserved, mapSize).map((g) => ({
    ...g, kind: g.kind === 'cactus' ? 'pine' : g.kind === 'flowers' ? 'berry' : g.kind,
  }));
  for (const g of generated) {
    if (!isTileOccupied(entities, g.x, g.y, 1, 1, mapSize)) entities.push(g);
  }
  return { mapSize, season: 'summer', entities };
}

export function createSuburbLocationEntities(): { mapSize: number; season: 'summer'; entities: WorldEntity[] } {
  const mapSize = 18;
  const now = Date.now();
  const entities: WorldEntity[] = [];

  for (let cx = 3; cx <= 14; cx++) {
    entities.push({ id: genId('deco'), type: 'decoration', kind: 'path_cobble', x: cx, y: 7, sizeW: 1, sizeH: 1 });
    entities.push({ id: genId('deco'), type: 'decoration', kind: 'path_cobble', x: cx, y: 8, sizeW: 1, sizeH: 1 });
  }

  const houseDef = BUILDING_BY_ID.house;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'house', x: 3, y: 3,
    sizeW: houseDef.sizeW, sizeH: houseDef.sizeH, constructed: true,
    hitsDone: houseDef.hitsRequired, hitsRequired: houseDef.hitsRequired,
    materialsAdded: { ...houseDef.materialsRequired }, lastCollectedAt: now,
  });

  const atelierDef = BUILDING_BY_ID.atelier;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'atelier', x: 8, y: 4,
    sizeW: atelierDef.sizeW, sizeH: atelierDef.sizeH, constructed: true,
    hitsDone: atelierDef.hitsRequired, hitsRequired: atelierDef.hitsRequired,
    materialsAdded: { ...atelierDef.materialsRequired }, lastCollectedAt: now,
  });

  const zemlyaDef = BUILDING_BY_ID.zemlya;
  entities.push({
    id: genId('bldg'), type: 'building', kind: 'zemlya', x: 12, y: 4,
    sizeW: zemlyaDef.sizeW, sizeH: zemlyaDef.sizeH, constructed: true,
    hitsDone: zemlyaDef.hitsRequired, hitsRequired: zemlyaDef.hitsRequired,
    materialsAdded: { ...zemlyaDef.materialsRequired }, lastCollectedAt: now,
  });

  entities.push({ id: genId('deco'), type: 'decoration', kind: 'streetlamp', x: 5, y: 9, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'bench', x: 7, y: 9, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'streetlamp', x: 10, y: 9, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'flower_bed', x: 6, y: 10, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'flower_bed', x: 9, y: 10, sizeW: 1, sizeH: 1 });
  entities.push({ id: genId('deco'), type: 'decoration', kind: 'stone_arch', x: 12, y: 9, sizeW: 2, sizeH: 1 });

  return { mapSize, season: 'summer', entities };
}

export function createLocationEntities(loc: 'butterflies' | 'cellar' | 'forest' | 'suburb' | 'north') {
  if (loc === 'butterflies') return createButterfliesLocationEntities();
  if (loc === 'cellar') return createCellarLocationEntities();
  if (loc === 'forest') return createForestLocationEntities();
  if (loc === 'suburb') return createSuburbLocationEntities();
  return createNorthLocationEntities();
}
