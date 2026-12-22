export type SpeedMode = 'classic' | 'accelerated' | 'relax';
export type Season = 'summer' | 'winter';
export type ToolMode = 'cursor' | 'move' | 'rotate' | 'store' | 'sell';
export type AvatarGender = 'cowboy' | 'cowgirl';

export type EntityType =
  | 'obstacle'
  | 'plot'
  | 'tree'
  | 'animal'
  | 'building'
  | 'decoration'
  | 'predator'
  | 'butterfly';

export interface Resources {
  coins: number;
  bucks: number;
  wood: number;
  food: number;
  energy: number;
  maxEnergy: number;
  xp: number;
  level: number;
  reputation: number;
  lastEnergyTick: number;
}

export interface WorldEntity {
  id: string;
  type: EntityType;
  kind: string;
  x: number;
  y: number;
  sizeW: number;
  sizeH: number;
  flipped?: boolean;

  // Obstacle
  hp?: number;
  maxHp?: number;

  // Plot
  cropId?: string | null;
  plantedAt?: number;
  withered?: boolean;
  wateredBoost?: number;

  // Fruit Tree
  treeId?: string;
  harvestCount?: number;

  // Animal
  stage?: 'baby' | 'adult';
  fedCount?: number;
  lastFedAt?: number;
  readyAt?: number;
  needsFeed?: boolean;

  // Building
  constructed?: boolean;
  hitsDone?: number;
  hitsRequired?: number;
  materialsAdded?: Record<string, number>;
  lastCollectedAt?: number;
  skinId?: string;

  // Predator
  spawnedAt?: number;

  // Decoration / Statue
  statueTier?: 'bronze' | 'silver' | 'gold';
}

export type LocationId = 'main' | 'butterflies' | 'cellar' | 'forest' | 'suburb' | 'north';

export interface AvatarAppearance {
  gender: AvatarGender;
  skinTone: string;
  faceShape: 'round' | 'oval' | 'square';
  hairStyle:
    | 'short_parted'
    | 'spiky'
    | 'tousled'
    | 'bangs'
    | 'braid'
    | 'pigtails'
    | 'bob'
    | 'ponytail'
    | 'slick'
    | 'wavy';
  hairColor: string;
  hat:
    | 'none'
    | 'cowboy'
    | 'sheriff'
    | 'masha_blue'
    | 'straw'
    | 'safari'
    | 'ushanka'
    | 'bandana'
    | 'aviator';
  eyes: 'classic' | 'big' | 'happy' | 'sharp' | 'wink' | 'sleepy';
  eyeColor: string;
  brows: 'classic' | 'thick' | 'arched' | 'cheerful' | 'serious';
  nose: 'button' | 'classic' | 'rounded' | 'sharp';
  mouth: 'grin' | 'smile' | 'smirk' | 'laugh' | 'calm' | 'surprised';
  ears: 'classic' | 'small' | 'earrings';
  facialHair: 'none' | 'mustache' | 'handlebar' | 'goatee' | 'beard' | 'stubble';
  top: 'plaid' | 'cowboy_vest' | 'pink_bodice' | 'overalls' | 'safari' | 'sheriff_coat' | 'winter_fur';
  topColor: string;
  bottom: 'jeans' | 'chaps' | 'skirt' | 'overalls_pants' | 'khaki' | 'winter_pants';
  bottomColor: string;
  shoes: 'cowboy_boots' | 'black_boots' | 'clogs' | 'laced' | 'fur_boots';
}

export interface SavedLocation {
  mapSize: number;
  season: Season;
  entities: WorldEntity[];
}

export interface ActionQueueItem {
  id: string;
  entityId: string;
  tx: number;
  ty: number;
  kind: 'interact' | 'hammer' | 'plow' | 'plant';
  cropId?: string;
}

export type LootKind =
  | 'coin'
  | 'xp'
  | 'wood'
  | 'food'
  | 'energy'
  | 'collection'
  | 'material'
  | 'buck';

export interface LootDrop {
  id: string;
  wx: number;
  wy: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  kind: LootKind;
  amount: number;
  itemId?: string;
  label?: string;
  spawnedAt: number;
}

export interface WeatherState {
  id: string;
  name: string;
  icon: string;
  bonusText: string;
  energyDiscount?: number;
  cropSpeedMult?: number;
  coinMult?: number;
  woodBonus?: number;
  date: string;
}

export interface TrainCrate {
  id: string;
  itemId: string;
  name: string;
  required: number;
  filled: boolean;
  coinReward: number;
  xpReward: number;
}

export interface TrainState {
  status: 'at_station' | 'departed';
  crates: TrainCrate[];
  returnsAt: number;
  tripsCompleted: number;
  lastDepartedAt: number;
}

export interface MerchantOrder {
  id: string;
  title: string;
  itemId: string;
  itemName: string;
  qty: number;
  coinReward: number;
  xpReward: number;
  materialReward?: string;
  completed: boolean;
}

export interface TradingState {
  date: string;
  orders: MerchantOrder[];
  priceMultipliers: Record<string, number>;
}

export interface QuestProgress {
  completed: boolean;
  claimed: boolean;
  progress: Record<string, number>;
}

export interface NeighborHelpRecord {
  date: string;
  actionsLeft: number;
  gifted: boolean;
}

export interface GiftItem {
  id: string;
  fromName: string;
  fromUid: string;
  itemKind: 'material' | 'food' | 'wood' | 'energy' | 'collection' | 'coin';
  itemId?: string;
  amount: number;
  label: string;
  createdAt: number;
}

export interface BoostState {
  luckUntil?: number;      // Зелье удачи: 2x коллекции 1 час
  honeyCharges?: number;   // Медовый узвар: 2x опыт
  bearCharges?: number;    // Медвежья сила: дерево за 1 удар
  fireCharges?: number;    // Огненная вода: 0 энергии
  bullCharges?: number;    // Бешеный бык: хищник за 1 удар
  lightCharges?: number;   // Зеленая молния: быстрое действие
}

export interface RanchState {
  uid: string;
  rancherName: string;
  avatarGender: AvatarGender;
  hatColor: string;
  mapSize: number;
  unlockedTier: number;
  season: Season;
  speedMode: SpeedMode;
  resources: Resources;
  entities: WorldEntity[];
  inventory: Record<string, number>;
  materials: Record<string, number>;
  collections: Record<string, number>;
  collectionsTurnedIn: Record<string, number>;
  quests: Record<string, QuestProgress>;
  activeFarmerChapter: number;
  completedChapters: number[];
  mastery: Record<string, number>;
  claimedStatues: string[];
  weather: WeatherState;
  dailyStreak: { day: number; lastClaimDate: string };
  train: TrainState;
  tradingQuarter: TradingState;
  neighborHelpToday: Record<string, NeighborHelpRecord>;
  friendUids: string[];
  pendingGifts: GiftItem[];
  boosts: Record<string, number>;
  activeBoosts: BoostState;
  dailyCollectionsCount: { date: string; count: number; nextBonusAt: number };
  hiredToday: { date: string; count: number };
  stats: Record<string, number>;
  sound: { musicVol: number; sfxVol: number; muted: boolean };
  animationsEnabled?: boolean;
  // v4 Deep 2010 Social Quantum State
  activeLocation?: LocationId;
  locations?: Partial<Record<LocationId, SavedLocation>>;
  equippedOutfit?: string;
  unlockedOutfits?: string[];
  craftedItems?: Record<string, number>;
  meals?: Record<string, number>;
  academyLessons?: Record<string, number>;
  atelierStaff?: Record<string, string>;
  buildingSkins?: Record<string, string>;
  manualMasteryBoost?: { mult: number; until: number };
  seederOwned?: boolean;
  seederActive?: boolean;
  wishlist?: string[];
  // v5 Character Customizer, Building Interiors & 6-Location World
  avatar?: AvatarAppearance;
  stamps?: number;
  shedLevel?: number;
  sheepFarmLevel?: number;
  greenhouseLevel?: number;
  greenhouseSlots?: Array<{ cropId: string | null; plantedAt: number }>;
  sheriffLevel?: number;
  claimedBounties?: string[];
  trapActive?: { animalId: string; readyAt: number } | null;
  trapTamedCount?: number;
  santaStockings?: number;
  butterfliesCaught?: number;
  banditsDefeated?: number;
  updatedAt: number;
}

export interface NeighborProfile {
  uid: string;
  name: string;
  level: number;
  reputation: number;
  avatarGender: AvatarGender;
  portrait?: string;
  season: Season;
  isNpc: boolean;
  bio: string;
  mapSize: number;
  entities: WorldEntity[];
}

export interface FloatingText {
  id: string;
  wx: number;
  wy: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface PlacementMode {
  kind: 'entity' | 'crop' | 'tree' | 'plow' | 'move';
  entityType?: EntityType;
  itemId: string;
  sizeW: number;
  sizeH: number;
  source?: 'shop' | 'storage' | 'world';
  movingEntityId?: string;
  flipped?: boolean;
}

export interface CropDef {
  id: string;
  name: string;
  levelReq: number;
  seedCost: number;
  growSecClassic: number;
  foodYield: number;
  coinYield: number;
  xpYield: number;
  color: string;
  accent: string;
  collectionId: string;
  icon?: string;
  stages?: string[];
}

export interface TreeDef {
  id: string;
  name: string;
  levelReq: number;
  coinCost: number;
  growSecClassic: number;
  harvestSecClassic: number;
  foodYield: number;
  coinYield: number;
  xpYield: number;
  collectionId: string;
  icon: string;
  stages: string[];
}

export interface AnimalDef {
  id: string;
  name: string;
  levelReq: number;
  coinCost: number;
  buckCost?: number;
  feedSecClassic: number;
  foodYield: number;
  coinYield: number;
  xpYield: number;
  feedsToAdult: number;
  productName: string;
  productId: string;
  sprite: string;
  collectionId: string;
  icon?: string;
  stages?: string[];
}

export interface BuildingDef {
  id: string;
  name: string;
  shortDesc: string;
  levelReq: number;
  coinCost: number;
  woodCost: number;
  sizeW: number;
  sizeH: number;
  hitsRequired: number;
  materialsRequired: Record<string, number>;
  dailyIncome: { coins: number; xp: number; wood?: number; food?: number };
  incomeSecClassic: number;
  sprite: string;
  perkText: string;
  icon?: string;
  opensModal?:
    | 'shooting'
    | 'fishing'
    | 'poker'
    | 'trading'
    | 'neighbors'
    | 'storage'
    | 'ranch'
    | 'atelier'
    | 'academy'
    | 'workshop'
    | 'santa'
    | 'land'
    | 'sheriff'
    | 'zoo'
    | 'sheepfarm'
    | 'greenhouse'
    | 'shed'
    | 'ranger'
    | 'train';
}

export interface DecorationDef {
  id: string;
  name: string;
  levelReq: number;
  coinCost: number;
  buckCost?: number;
  sizeW: number;
  sizeH: number;
  xpBonus: number;
  category: 'fence' | 'path' | 'farm' | 'winter' | 'statue';
  sprite?: string;
  seasonTag?: 'winter';
  isFence?: boolean;
  isPath?: boolean;
}

export interface PredatorDef {
  id: string;
  name: string;
  hp: number;
  dangerRadius: number;
  extraEnergy: number;
  coinReward: number;
  xpReward: number;
  foodReward: number;
  sprite: string;
  trigger: string;
  collectionId: string;
}

export interface MaterialDef {
  id: string;
  name: string;
  icon: string;
  img?: string;
  coinPrice: number;
  sourceHint: string;
}

export interface MealDef {
  id: string;
  name: string;
  energy: number;
  icon: string;
  coinSell: number;
  desc: string;
}

export interface CraftIngredient {
  kind: 'resource' | 'material' | 'crafted' | 'inventory';
  id: string;
  name: string;
  qty: number;
  icon?: string;
  buckBuy?: number;
}

export interface CraftRecipeDef {
  id: string;
  buildingId: string;
  outputKind: 'crafted' | 'material' | 'meal' | 'potion' | 'seeder';
  outputId: string;
  outputName: string;
  outputQty: number;
  outputIcon: string;
  ing1: CraftIngredient;
  ing2: CraftIngredient;
  xpReward: number;
  coinBonus?: number;
}

export interface AcademyLessonDef {
  id: string;
  name: string;
  icon: string;
  maxLevel: number;
  baseCoinCost: number;
  bonusText: string;
}

export interface AtelierRoleDef {
  id: string;
  title: string;
  icon: string;
  perk: string;
  hireCoins: number;
}

export interface AvatarOutfitDef {
  id: string;
  name: string;
  gender: AvatarGender;
  sprite: string;
  coinCost: number;
  filter?: string;
  desc: string;
}

export interface BuildingSkinDef {
  id: string;
  buildingId: string;
  name: string;
  sprite: string;
  coinCost: number;
}

export interface CollectionItemDef {
  id: string;
  name: string;
  icon: string;
}

export interface CollectionDef {
  id: string;
  name: string;
  icon: string;
  sourceHint: string;
  items: CollectionItemDef[];
  reward: {
    coins: number;
    xp: number;
    energy?: number;
    food?: number;
    wood?: number;
    bucks?: number;
    materialId?: string;
    materialQty?: number;
  };
}

export interface QuestGoalDef {
  id: string;
  label: string;
  statKey: string;
  target: number;
  hint?: string;
}

export interface QuestDef {
  id: string;
  title: string;
  giver: 'masha' | 'sheriff' | 'trader' | 'hunter';
  icon: string;
  intro: string;
  outro: string;
  goals: QuestGoalDef[];
  reward: {
    coins: number;
    xp: number;
    food?: number;
    wood?: number;
    bucks?: number;
    energy?: number;
    materialId?: string;
    materialQty?: number;
  };
  unlockAfter?: string;
  onStartSpawnPredator?: string;
}

export interface FarmerChapterDef {
  chapter: number;
  title: string;
  desc: string;
  goalLabel: string;
  statKey: string;
  target: number;
  rewardLabel: string;
  rewardIcon: string;
  reward: {
    coins: number;
    xp: number;
    bucks?: number;
    food?: number;
    wood?: number;
    materialId?: string;
    materialQty?: number;
    grantAnimal?: string;
    grantDeco?: string;
  };
}

export interface MasteryDef {
  id: string;
  title: string;
  statKey: string;
  bronze: number;
  silver: number;
  gold: number;
  statueDecoId: string;
  icon: string;
}
