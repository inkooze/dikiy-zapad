import type {
  AnimalDef,
  BuildingDef,
  CropDef,
  DecorationDef,
  MasteryDef,
  MaterialDef,
  PredatorDef,
  SpeedMode,
  TreeDef,
  WeatherState,
} from './types';

export const SPEED_CONFIG: Record<
  SpeedMode,
  {
    label: string;
    desc: string;
    timeMult: number;
    energyRegenSec: number;
    allowWither: boolean;
  }
> = {
  accelerated: {
    label: 'Ускоренный',
    desc: 'Комфортный темп: урожай 20 сек – 6 мин, энергия каждые 40 сек',
    timeMult: 0.08,
    energyRegenSec: 40,
    allowWither: true,
  },
  classic: {
    label: 'Классический 2010',
    desc: 'Настоящие таймеры из «Моего Мира» и ВК: 1 энергия / 5 мин',
    timeMult: 1.0,
    energyRegenSec: 300,
    allowWither: true,
  },
  relax: {
    label: 'Релакс',
    desc: 'Без увядания, энергия каждые 10 сек, быстрый рост всего ранчо',
    timeMult: 0.03,
    energyRegenSec: 10,
    allowWither: false,
  },
};

export const POTIONS = [
  { id: 'luck', name: 'Зелье удачи', icon: '/assets/ui/potion_luck.png', coinPrice: 280, desc: '2× шанс предметов коллекций на 1 час' },
  { id: 'honey', name: 'Медовый узвар', icon: '/assets/ui/potion_honey.png', coinPrice: 240, desc: '2× опыт на следующие 50 действий' },
  { id: 'bear', name: 'Медвежья сила', icon: '/assets/ui/potion_bear.png', coinPrice: 220, desc: 'Рубит любое дерево с 1 удара (×5)' },
  { id: 'firewater', name: 'Огненная вода', icon: '/assets/ui/potion_firewater.png', coinPrice: 260, desc: '0 энергии на следующие 5 действий' },
  { id: 'bull', name: 'Бешеный бык', icon: '/assets/ui/potion_bull.png', coinPrice: 300, desc: 'Прогоняет любого хищника с 1 удара (×2)' },
  { id: 'lightning', name: 'Зелёная молния', icon: '/assets/ui/potion_lightning.png', coinPrice: 200, desc: 'Ускоряет действия фермера (×50)' },
] as const;

export const SHOP_EXTRAS = [
  { id: 'ham', name: 'Вкусный окорок', icon: '🍖', coinPrice: 450, desc: 'Навсегда увеличивает максимум энергии на +1!' },
  { id: 'revive', name: 'Оживить культуры', icon: '💧', coinPrice: 160, desc: 'Мгновенно оживляет все завядшие грядки!' },
  { id: 'feed_all', name: 'Комбикорм', icon: '🥣', coinPrice: 180, desc: 'Все животные сразу готовы к кормлению!' },
  { id: 'energy_pack', name: 'Полный обед', icon: '🥧', coinPrice: 220, desc: 'Мгновенно даёт +12 энергии!' },
] as const;

export const MATERIALS: MaterialDef[] = [
  { id: 'nails', name: 'Гвозди', icon: '🔩', coinPrice: 95, sourceHint: 'Коллекции, Поезд, Почта, Квартал' },
  { id: 'planks', name: 'Доски', icon: '🪵', coinPrice: 110, sourceHint: 'Рубка леса, Дровосек, Квартал' },
  { id: 'bricks', name: 'Кирпичи', icon: '🧱', coinPrice: 135, sourceHint: 'Камни, Хищники, Поезд, Квартал' },
  { id: 'glass', name: 'Стекло', icon: '🪟', coinPrice: 150, sourceHint: 'Тир, Почта, Подарки, Квартал' },
  { id: 'shingles', name: 'Черепица', icon: '🏠', coinPrice: 160, sourceHint: 'Рыбалка, Поезд, Квартал' },
  { id: 'rope', name: 'Верёвка', icon: '🪢', coinPrice: 120, sourceHint: 'Животные, Скотовод, Квартал' },
];

export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));

const cropStages = (id: string) => [`vk/crop_${id}_s1`, `vk/crop_${id}_s2`, `vk/crop_${id}_s3`, `vk/crop_${id}_s4`];
const aniStages = (id: string) => [`vk/ani_${id}_s1`, `vk/ani_${id}_s2`, `vk/ani_${id}_s3`, `vk/ani_${id}_s4`];
const treeStages = (id: string) => [`vk/tree_${id}_s1`, `vk/tree_${id}_s2`, `vk/tree_${id}_s3`, `vk/tree_${id}_s4`];

// 19 REAL Classic Crops from vk.ru/album-21471361_156127305 (exact shop card stats!)
export const CROPS: CropDef[] = [
  { id: 'clover', name: 'Клевер', levelReq: 1, seedCost: 20, growSecClassic: 300, foodYield: 4, coinYield: 26, xpYield: 2, color: '#4eb935', accent: '#ff4f90', collectionId: 'harvest', icon: '/assets/icons/crop_clover.png', stages: cropStages('clover') },
  { id: 'tomato', name: 'Помидор', levelReq: 1, seedCost: 50, growSecClassic: 900, foodYield: 3, coinYield: 60, xpYield: 4, color: '#e53935', accent: '#3d8e2e', collectionId: 'harvest', icon: '/assets/icons/crop_tomato.png', stages: cropStages('tomato') },
  { id: 'pumpkin', name: 'Тыква', levelReq: 1, seedCost: 100, growSecClassic: 3600, foodYield: 3, coinYield: 134, xpYield: 8, color: '#f07c19', accent: '#487f24', collectionId: 'harvest', icon: '/assets/icons/crop_pumpkin.png', stages: cropStages('pumpkin') },
  { id: 'tulip', name: 'Тюльпан', levelReq: 1, seedCost: 140, growSecClassic: 7200, foodYield: 4, coinYield: 180, xpYield: 6, color: '#e53935', accent: '#ffab40', collectionId: 'harvest', icon: '/assets/icons/crop_tulip.png', stages: cropStages('tulip') },
  { id: 'potato', name: 'Картошка', levelReq: 2, seedCost: 180, growSecClassic: 14400, foodYield: 6, coinYield: 282, xpYield: 12, color: '#c48f50', accent: '#5da636', collectionId: 'harvest', icon: '/assets/icons/crop_potato.png', stages: cropStages('potato') },
  { id: 'cranberry', name: 'Клюква', levelReq: 2, seedCost: 200, growSecClassic: 25200, foodYield: 4, coinYield: 268, xpYield: 9, color: '#c62828', accent: '#33691e', collectionId: 'harvest', icon: '/assets/icons/crop_cranberry.png', stages: cropStages('cranberry') },
  { id: 'flax', name: 'Лён', levelReq: 2, seedCost: 300, growSecClassic: 28800, foodYield: 6, coinYield: 488, xpYield: 14, color: '#42a5f5', accent: '#795548', collectionId: 'harvest', icon: '/assets/icons/crop_flax.png', stages: cropStages('flax') },
  { id: 'rose', name: 'Роза', levelReq: 2, seedCost: 300, growSecClassic: 900, foodYield: 5, coinYield: 360, xpYield: 10, color: '#d32f2f', accent: '#2e7d32', collectionId: 'harvest', icon: '/assets/icons/crop_rose.png', stages: cropStages('rose') },
  { id: 'pineapple', name: 'Ананас', levelReq: 3, seedCost: 400, growSecClassic: 1800, foodYield: 3, coinYield: 500, xpYield: 6, color: '#fbc02d', accent: '#388e3c', collectionId: 'harvest', icon: '/assets/icons/crop_pineapple.png', stages: cropStages('pineapple') },
  { id: 'grape', name: 'Виноград', levelReq: 3, seedCost: 400, growSecClassic: 28800, foodYield: 6, coinYield: 600, xpYield: 14, color: '#6a1b9a', accent: '#43a047', collectionId: 'harvest', icon: '/assets/icons/crop_grape.png', stages: cropStages('grape') },
  { id: 'corn', name: 'Кукуруза', levelReq: 3, seedCost: 450, growSecClassic: 43200, foodYield: 9, coinYield: 702, xpYield: 16, color: '#f4d03f', accent: '#4e9f2f', collectionId: 'harvest', icon: '/assets/icons/crop_corn.png', stages: cropStages('corn') },
  { id: 'cabbage', name: 'Капуста', levelReq: 3, seedCost: 530, growSecClassic: 64800, foodYield: 12, coinYield: 838, xpYield: 18, color: '#66bb6a', accent: '#2e7d32', collectionId: 'harvest', icon: '/assets/icons/crop_cabbage.png', stages: cropStages('cabbage') },
  { id: 'sunflower', name: 'Подсолнух', levelReq: 1, seedCost: 620, growSecClassic: 64800, foodYield: 3, coinYield: 1060, xpYield: 20, color: '#f7c519', accent: '#5c3413', collectionId: 'harvest', icon: '/assets/icons/crop_sunflower.png', stages: cropStages('sunflower') },
  { id: 'wheat', name: 'Пшеница', levelReq: 1, seedCost: 730, growSecClassic: 68400, foodYield: 12, coinYield: 1174, xpYield: 20, color: '#eab82e', accent: '#ffe67e', collectionId: 'harvest', icon: '/assets/icons/crop_wheat.png', stages: cropStages('wheat') },
  { id: 'carrot', name: 'Морковь', levelReq: 4, seedCost: 800, growSecClassic: 21600, foodYield: 3, coinYield: 1360, xpYield: 10, color: '#f2781e', accent: '#59b533', collectionId: 'harvest', icon: '/assets/icons/crop_carrot.png', stages: cropStages('carrot') },
  { id: 'strawberry', name: 'Клубника', levelReq: 5, seedCost: 868, growSecClassic: 86400, foodYield: 12, coinYield: 980, xpYield: 28, color: '#ec2c48', accent: '#fff3a0', collectionId: 'harvest', icon: '/assets/icons/crop_strawberry.png', stages: cropStages('strawberry') },
  { id: 'cotton', name: 'Хлопок', levelReq: 5, seedCost: 1200, growSecClassic: 86400, foodYield: 12, coinYield: 2400, xpYield: 24, color: '#cfd8dc', accent: '#5d4037', collectionId: 'harvest', icon: '/assets/icons/crop_cotton.png', stages: cropStages('cotton') },
  { id: 'flowers', name: 'Астра (бабочки!)', levelReq: 2, seedCost: 1800, growSecClassic: 43200, foodYield: 10, coinYield: 2800, xpYield: 18, color: '#ffd54f', accent: '#558b2f', collectionId: 'harvest', icon: '/assets/icons/crop_flowers.png', stages: cropStages('flowers') },
  { id: 'watermelon', name: 'Арбуз', levelReq: 6, seedCost: 2500, growSecClassic: 172800, foodYield: 14, coinYield: 3200, xpYield: 18, color: '#2e8b3a', accent: '#f14d5e', collectionId: 'harvest', icon: '/assets/icons/crop_watermelon.png', stages: cropStages('watermelon') },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// 9 REAL Classic Fruit Trees from vk.ru/album-21471361_157516055!
export const TREES: TreeDef[] = [
  { id: 'cherry', name: 'Вишня', levelReq: 1, coinCost: 420, growSecClassic: 1800, harvestSecClassic: 28800, foodYield: 6, coinYield: 45, xpYield: 4, collectionId: 'lumberjack', icon: '/assets/icons/tree_cherry.png', stages: treeStages('cherry') },
  { id: 'apple', name: 'Яблоня', levelReq: 1, coinCost: 520, growSecClassic: 1800, harvestSecClassic: 1800, foodYield: 6, coinYield: 55, xpYield: 4, collectionId: 'lumberjack', icon: '/assets/icons/tree_apple.png', stages: treeStages('apple') },
  { id: 'pear', name: 'Груша', levelReq: 2, coinCost: 780, growSecClassic: 5400, harvestSecClassic: 5400, foodYield: 9, coinYield: 75, xpYield: 6, collectionId: 'lumberjack', icon: '/assets/icons/tree_pear.png', stages: treeStages('pear') },
  { id: 'peach', name: 'Персик', levelReq: 2, coinCost: 920, growSecClassic: 10800, harvestSecClassic: 10800, foodYield: 12, coinYield: 90, xpYield: 6, collectionId: 'lumberjack', icon: '/assets/icons/tree_peach.png', stages: treeStages('peach') },
  { id: 'apricot', name: 'Абрикос', levelReq: 3, coinCost: 1200, growSecClassic: 28800, harvestSecClassic: 28800, foodYield: 8, coinYield: 120, xpYield: 12, collectionId: 'lumberjack', icon: '/assets/icons/tree_apricot.png', stages: treeStages('apricot') },
  { id: 'orange', name: 'Апельсин', levelReq: 4, coinCost: 1800, growSecClassic: 43200, harvestSecClassic: 43200, foodYield: 40, coinYield: 220, xpYield: 55, collectionId: 'lumberjack', icon: '/assets/icons/tree_orange.png', stages: treeStages('orange') },
  { id: 'walnut', name: 'Грецкий орех', levelReq: 4, coinCost: 1950, growSecClassic: 72000, harvestSecClassic: 72000, foodYield: 12, coinYield: 180, xpYield: 10, collectionId: 'lumberjack', icon: '/assets/icons/tree_walnut.png', stages: treeStages('walnut') },
  { id: 'plum', name: 'Слива', levelReq: 5, coinCost: 2400, growSecClassic: 86400, harvestSecClassic: 86400, foodYield: 14, coinYield: 240, xpYield: 15, collectionId: 'lumberjack', icon: '/assets/icons/tree_plum.png', stages: treeStages('plum') },
  { id: 'lemon', name: 'Лимон', levelReq: 6, coinCost: 3200, growSecClassic: 86400, harvestSecClassic: 86400, foodYield: 18, coinYield: 310, xpYield: 14, collectionId: 'lumberjack', icon: '/assets/icons/tree_lemon.png', stages: treeStages('lemon') },
];

export const TREE_BY_ID = Object.fromEntries(TREES.map((t) => [t.id, t]));

// 13 REAL Classic Animals from vk.ru/album-21471361_157439180 (ZERO dog-for-chicken!)
export const ANIMALS: AnimalDef[] = [
  { id: 'chicken', name: 'Курица', levelReq: 1, coinCost: 150, feedSecClassic: 1800, foodYield: 5, coinYield: 24, xpYield: 2, feedsToAdult: 11, productName: 'Яйца', productId: 'prod_egg', sprite: 'vk/ani_chicken_s4', icon: '/assets/icons/ani_chicken.png', stages: aniStages('chicken'), collectionId: 'herdsman' },
  { id: 'turkey', name: 'Индюк', levelReq: 1, coinCost: 210, feedSecClassic: 2520, foodYield: 6, coinYield: 34, xpYield: 2, feedsToAdult: 13, productName: 'Перья', productId: 'prod_feather', sprite: 'vk/ani_turkey_s4', icon: '/assets/icons/ani_turkey.png', stages: aniStages('turkey'), collectionId: 'herdsman' },
  { id: 'peacock', name: 'Павлин', levelReq: 2, coinCost: 270, feedSecClassic: 2520, foodYield: 5, coinYield: 42, xpYield: 2, feedsToAdult: 11, productName: 'Перо павлина', productId: 'prod_peacock', sprite: 'vk/ani_peacock_s4', icon: '/assets/icons/ani_peacock.png', stages: aniStages('peacock'), collectionId: 'herdsman' },
  { id: 'goat', name: 'Коза', levelReq: 2, coinCost: 390, feedSecClassic: 3600, foodYield: 7, coinYield: 30, xpYield: 2, feedsToAdult: 11, productName: 'Козий сыр', productId: 'prod_cheese', sprite: 'vk/ani_goat_s4', icon: '/assets/icons/ani_goat.png', stages: aniStages('goat'), collectionId: 'herdsman' },
  { id: 'sheep', name: 'Овца', levelReq: 1, coinCost: 560, feedSecClassic: 7200, foodYield: 8, coinYield: 50, xpYield: 2, feedsToAdult: 10, productName: 'Шерсть', productId: 'prod_wool', sprite: 'vk/ani_sheep_s4', icon: '/assets/icons/ani_sheep.png', stages: aniStages('sheep'), collectionId: 'herdsman' },
  { id: 'goose', name: 'Гусь', levelReq: 2, coinCost: 600, feedSecClassic: 3600, foodYield: 8, coinYield: 56, xpYield: 8, feedsToAdult: 11, productName: 'Пух', productId: 'prod_down', sprite: 'vk/ani_goose_s4', icon: '/assets/icons/ani_goose.png', stages: aniStages('goose'), collectionId: 'herdsman' },
  { id: 'rabbit', name: 'Кролик', levelReq: 2, coinCost: 644, feedSecClassic: 3600, foodYield: 7, coinYield: 50, xpYield: 2, feedsToAdult: 11, productName: 'Кроличий мех', productId: 'prod_fur', sprite: 'vk/ani_rabbit_s4', icon: '/assets/icons/ani_rabbit.png', stages: aniStages('rabbit'), collectionId: 'herdsman' },
  { id: 'pig', name: 'Свинья', levelReq: 2, coinCost: 730, feedSecClassic: 3600, foodYield: 10, coinYield: 62, xpYield: 4, feedsToAdult: 11, productName: 'Трюфели', productId: 'prod_truffle', sprite: 'vk/ani_pig_s4', icon: '/assets/icons/ani_pig.png', stages: aniStages('pig'), collectionId: 'herdsman' },
  { id: 'duck', name: 'Утка', levelReq: 3, coinCost: 900, feedSecClassic: 7200, foodYield: 9, coinYield: 60, xpYield: 2, feedsToAdult: 10, productName: 'Яйца утки', productId: 'prod_duckegg', sprite: 'vk/ani_duck_s4', icon: '/assets/icons/ani_duck.png', stages: aniStages('duck'), collectionId: 'herdsman' },
  { id: 'cow', name: 'Корова', levelReq: 1, coinCost: 1530, feedSecClassic: 36000, foodYield: 18, coinYield: 80, xpYield: 4, feedsToAdult: 8, productName: 'Молоко', productId: 'prod_milk', sprite: 'vk/ani_cow_s4', icon: '/assets/icons/ani_cow.png', stages: aniStages('cow'), collectionId: 'herdsman' },
  { id: 'bull', name: 'Бык', levelReq: 4, coinCost: 1980, feedSecClassic: 36000, foodYield: 20, coinYield: 88, xpYield: 6, feedsToAdult: 7, productName: 'Охрана стада', productId: 'prod_horn', sprite: 'vk/ani_bull_s4', icon: '/assets/icons/ani_bull.png', stages: aniStages('bull'), collectionId: 'hunter' },
  { id: 'alpaca', name: 'Альпака', levelReq: 5, coinCost: 3400, feedSecClassic: 3600, foodYield: 16, coinYield: 300, xpYield: 8, feedsToAdult: 11, productName: 'Элитная шерсть', productId: 'prod_alpaca', sprite: 'vk/ani_alpaca_s4', icon: '/assets/icons/ani_alpaca.png', stages: aniStages('alpaca'), collectionId: 'herdsman' },
  { id: 'horse', name: 'Лошадь', levelReq: 4, coinCost: 4800, feedSecClassic: 43200, foodYield: 22, coinYield: 280, xpYield: 12, feedsToAdult: 8, productName: 'Подкова удачи', productId: 'prod_horseshoe', sprite: 'vk/ani_horse_s4', icon: '/assets/icons/ani_horse.png', stages: aniStages('horse'), collectionId: 'herdsman' },
];

export const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

// 25 REAL Isolated Classic Buildings from VK albums!
export const BUILDINGS: BuildingDef[] = [
  { id: 'ambar', name: 'Амбар', shortDesc: 'Главный красный амбар. +10 к макс. энергии.', levelReq: 1, coinCost: 220, woodCost: 10, sizeW: 3, sizeH: 3, hitsRequired: 4, materialsRequired: { nails: 2, planks: 2 }, dailyIncome: { coins: 120, xp: 20, food: 10 }, incomeSecClassic: 1800, sprite: 'vk/bldg_ambar', icon: '/assets/icons/bldg_ambar.png', perkText: '+10 макс. энергии и доступ к складу', opensModal: 'storage' },
  { id: 'lachuga', name: 'Лачуга', shortDesc: 'Уютная изба переселенца. +10 к макс. энергии.', levelReq: 1, coinCost: 180, woodCost: 8, sizeW: 2, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 1, nails: 1 }, dailyIncome: { coins: 90, xp: 14, food: 6 }, incomeSecClassic: 1800, sprite: 'vk/bldg_lachuga', icon: '/assets/icons/bldg_lachuga.png', perkText: 'Уютный дом (+10 макс. энергии)' },
  { id: 'house', name: 'Семейный дом', shortDesc: 'Просторный дом из детства. +15 к макс. энергии.', levelReq: 1, coinCost: 320, woodCost: 15, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { planks: 2, glass: 1, shingles: 1 }, dailyIncome: { coins: 180, xp: 25, food: 15 }, incomeSecClassic: 2400, sprite: 'bldg_house', icon: '/assets/orig/bldg_house.png', perkText: '+15 макс. энергии' },
  { id: 'magazin', name: 'Магазин', shortDesc: 'Создаёт подарки и платья на продажу!', levelReq: 1, coinCost: 360, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 1 }, dailyIncome: { coins: 180, xp: 24 }, incomeSecClassic: 1800, sprite: 'vk/bldg_magazin', icon: '/assets/icons/bldg_magazin.png', perkText: 'Сельский магазин (+6 к рейтингу)' },
  { id: 'pochta', name: 'Почта', shortDesc: 'Подарки от соседей и посылки!', levelReq: 1, coinCost: 340, woodCost: 12, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { nails: 2, rope: 1 }, dailyIncome: { coins: 150, xp: 22 }, incomeSecClassic: 2100, sprite: 'vk/bldg_pochta', icon: '/assets/icons/bldg_pochta.png', perkText: 'Почта и подарки соседей', opensModal: 'neighbors' },
  { id: 'market', name: 'Рынок', shortDesc: 'Открывает Торговый квартал (+15% к продажам).', levelReq: 2, coinCost: 420, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, rope: 2 }, dailyIncome: { coins: 240, xp: 28, food: 12 }, incomeSecClassic: 1800, sprite: 'vk/bldg_rynok', icon: '/assets/icons/bldg_rynok.png', perkText: '+15% цена продажи товаров', opensModal: 'trading' },
  { id: 'pond', name: 'Рыбный пруд', shortDesc: 'Пруд с мостиком и кувшинками. Рыбалка!', levelReq: 2, coinCost: 460, woodCost: 12, sizeW: 3, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 2, rope: 1 }, dailyIncome: { coins: 140, xp: 24, food: 20 }, incomeSecClassic: 1800, sprite: 'vk/bldg_fishpond', icon: '/assets/icons/bldg_fishpond.png', perkText: 'Клик — мини-игра «Рыбалка»', opensModal: 'fishing' },
  { id: 'sheriff', name: 'Дом шерифа', shortDesc: 'Защита от волков и медведей!', levelReq: 3, coinCost: 520, woodCost: 16, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, nails: 2, glass: 1 }, dailyIncome: { coins: 220, xp: 30 }, incomeSecClassic: 2400, sprite: 'vk/bldg_sheriff', icon: '/assets/icons/bldg_sheriff.png', perkText: 'Снижает штраф от хищников на 1⚡' },
  { id: 'zooshop', name: 'Зоомагазин', shortDesc: 'Помогает растить скот и питомцев!', levelReq: 3, coinCost: 620, woodCost: 18, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 2, glass: 2, nails: 1 }, dailyIncome: { coins: 260, xp: 34 }, incomeSecClassic: 2400, sprite: 'vk/bldg_zooshop', icon: '/assets/icons/bldg_zooshop.png', perkText: '+20% монет с животных' },
  { id: 'tir', name: 'Тир', shortDesc: 'Открывает мини-игру «Тир» на меткость!', levelReq: 3, coinCost: 560, woodCost: 16, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 2, rope: 1 }, dailyIncome: { coins: 190, xp: 25 }, incomeSecClassic: 2400, sprite: 'vk/bldg_tir', icon: '/assets/icons/bldg_tir.png', perkText: 'Клик — мини-игра «Тир»', opensModal: 'shooting' },
  { id: 'taverna', name: 'Таверна', shortDesc: 'Оживлённый салун! +1 макс. энергии и Покер.', levelReq: 3, coinCost: 780, woodCost: 22, sizeW: 3, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, planks: 2, glass: 1 }, dailyIncome: { coins: 340, xp: 40, food: 12 }, incomeSecClassic: 2400, sprite: 'vk/bldg_taverna', icon: '/assets/icons/bldg_taverna.png', perkText: 'Клик — Дикий Покер', opensModal: 'poker' },
  { id: 'sheepfarm', name: 'Овцеферма', shortDesc: 'Доходная овчарня и стрижка шерсти.', levelReq: 4, coinCost: 680, woodCost: 18, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 2 }, dailyIncome: { coins: 250, xp: 32, food: 14 }, incomeSecClassic: 2100, sprite: 'vk/bldg_sheepfarm', icon: '/assets/icons/bldg_sheepfarm.png', perkText: 'Прибыль со стрижки шерсти' },
  { id: 'pekarnya', name: 'Пекарня', shortDesc: 'Ароматный хлеб и торты!', levelReq: 4, coinCost: 840, woodCost: 20, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, planks: 2 }, dailyIncome: { coins: 280, xp: 38, food: 26 }, incomeSecClassic: 2100, sprite: 'vk/bldg_pekarnya', icon: '/assets/icons/bldg_pekarnya.png', perkText: 'Стабильный доход едой и монетами' },
  { id: 'saray', name: 'Сарай', shortDesc: 'Хранит инструменты, материалы и запасы!', levelReq: 2, coinCost: 440, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 1 }, dailyIncome: { coins: 160, xp: 24 }, incomeSecClassic: 2100, sprite: 'vk/bldg_saray', icon: '/assets/icons/bldg_saray.png', perkText: 'Дополнительный склад', opensModal: 'storage' },
  { id: 'povozka', name: 'Повозка', shortDesc: 'Переселенческий фургон — крафтит доски и огонь!', levelReq: 2, coinCost: 480, woodCost: 12, sizeW: 2, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 2, rope: 1 }, dailyIncome: { coins: 170, xp: 20, wood: 6 }, incomeSecClassic: 2100, sprite: 'vk/bldg_povozka', icon: '/assets/icons/bldg_povozka.png', perkText: 'Приносит дрова и монеты' },
  { id: 'greenhouse', name: 'Теплица', shortDesc: 'Ускоряет созревание культур и бережёт от увядания!', levelReq: 4, coinCost: 920, woodCost: 20, sizeW: 3, sizeH: 2, hitsRequired: 4, materialsRequired: { glass: 3, planks: 2 }, dailyIncome: { coins: 290, xp: 40, food: 18 }, incomeSecClassic: 2400, sprite: 'vk/bldg_greenhouse', icon: '/assets/icons/bldg_greenhouse.png', perkText: 'Стеклянная оранжерея' },
  { id: 'beekeeper', name: 'Дом пчеловода', shortDesc: 'Создаёт 6 легендарных зелий-усилителей!', levelReq: 4, coinCost: 960, woodCost: 22, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 2, glass: 1, rope: 1 }, dailyIncome: { coins: 310, xp: 44, food: 16 }, incomeSecClassic: 2400, sprite: 'vk/bldg_beekeeper', icon: '/assets/icons/bldg_beekeeper.png', perkText: 'Варит мёд и эликсиры' },
  { id: 'kuznitsa', name: 'Кузница', shortDesc: 'Куёт украшения, гвозди и инструменты!', levelReq: 5, coinCost: 1050, woodCost: 24, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 3, nails: 2 }, dailyIncome: { coins: 360, xp: 48 }, incomeSecClassic: 2400, sprite: 'vk/bldg_kuznitsa', icon: '/assets/icons/bldg_kuznitsa.png', perkText: 'Высокий доход монетами' },
  { id: 'plotnik', name: 'Дом плотника', shortDesc: 'Особняк мастера по дереву! Дрова с деревьев.', levelReq: 5, coinCost: 1180, woodCost: 26, sizeW: 3, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 3, shingles: 2 }, dailyIncome: { coins: 380, xp: 52, wood: 10 }, incomeSecClassic: 2400, sprite: 'vk/bldg_plotnik', icon: '/assets/icons/bldg_plotnik.png', perkText: 'Ежедневный запас дров' },
  { id: 'academy', name: 'Академия', shortDesc: 'Ученье — свет! +25% опыта за все действия.', levelReq: 6, coinCost: 1450, woodCost: 28, sizeW: 3, sizeH: 2, hitsRequired: 6, materialsRequired: { bricks: 3, glass: 2, shingles: 2 }, dailyIncome: { coins: 420, xp: 75 }, incomeSecClassic: 2700, sprite: 'vk/bldg_academy', icon: '/assets/icons/bldg_academy.png', perkText: '+25% опыта за все действия' },
  { id: 'atelier', name: 'Ателье', shortDesc: 'Модная мастерская Дикого Запада!', levelReq: 5, coinCost: 980, woodCost: 20, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, glass: 2 }, dailyIncome: { coins: 340, xp: 42 }, incomeSecClassic: 2400, sprite: 'vk/bldg_atelier', icon: '/assets/icons/bldg_atelier.png', perkText: 'Высокая прибыль от ремесла' },
  { id: 'zemlya', name: 'Земельное управление', shortDesc: 'Помогает расширять границы ранчо!', levelReq: 5, coinCost: 1100, woodCost: 22, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, planks: 2, nails: 2 }, dailyIncome: { coins: 350, xp: 46 }, incomeSecClassic: 2400, sprite: 'vk/bldg_zemlya', icon: '/assets/icons/bldg_zemlya.png', perkText: 'Оформление новых земель' },
  { id: 'ranch', name: 'Ранчо', shortDesc: 'Легендарный дом скотовода! +20 энергии.', levelReq: 6, coinCost: 1250, woodCost: 26, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { planks: 3, bricks: 2, glass: 2 }, dailyIncome: { coins: 430, xp: 52, food: 18 }, incomeSecClassic: 2400, sprite: 'bldg_ranch', icon: '/assets/orig/bldg_ranch.png', perkText: '+20 макс. энергии' },
  { id: 'witch', name: 'Дом Ведьмы', shortDesc: 'Зелья, костюмы и мистика!', levelReq: 6, coinCost: 1400, woodCost: 30, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { bricks: 2, glass: 2, shingles: 2 }, dailyIncome: { coins: 480, xp: 60 }, incomeSecClassic: 2400, sprite: 'bldg_witch', icon: '/assets/orig/bldg_witch.png', perkText: 'Приносит редкие зелья и опыт' },
  { id: 'santahouse', name: 'Дом Деда Мороза', shortDesc: 'Волшебная Лапландия с подарками!', levelReq: 4, coinCost: 1100, woodCost: 26, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { planks: 3, glass: 2, shingles: 2 }, dailyIncome: { coins: 450, xp: 65, food: 20 }, incomeSecClassic: 2400, sprite: 'bldg_santahouse', icon: '/assets/orig/bldg_santahouse.png', perkText: 'Зимний праздник круглый год!' },
];

export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

// Exact authentic Predator HPs from vk.ru/topic-21471361_30437162 FAQ!
export const PREDATORS: PredatorDef[] = [
  { id: 'snake', name: 'Змея', hp: 3, dangerRadius: 3.2, extraEnergy: 2, coinReward: 70, xpReward: 18, foodReward: 4, sprite: 'vk/pred_mole', trigger: 'уборка территории', collectionId: 'hunter' },
  { id: 'mole', name: 'Крот', hp: 4, dangerRadius: 3.2, extraEnergy: 2, coinReward: 85, xpReward: 20, foodReward: 5, sprite: 'vk/pred_mole', trigger: 'сбор урожая', collectionId: 'hunter' },
  { id: 'boar', name: 'Кабан', hp: 5, dangerRadius: 3.4, extraEnergy: 2, coinReward: 120, xpReward: 28, foodReward: 8, sprite: 'vk/pred_boar', trigger: 'рубка дубов', collectionId: 'hunter' },
  { id: 'wolf', name: 'Волк', hp: 5, dangerRadius: 3.5, extraEnergy: 2, coinReward: 150, xpReward: 34, foodReward: 10, sprite: 'vk/pred_boar', trigger: 'кормление скота', collectionId: 'hunter' },
  { id: 'bear', name: 'Медведь', hp: 6, dangerRadius: 3.8, extraEnergy: 3, coinReward: 240, xpReward: 50, foodReward: 15, sprite: 'vk/pred_boar', trigger: 'рубка сосен и елей', collectionId: 'hunter' },
];

export const PREDATOR_BY_ID = Object.fromEntries(PREDATORS.map((p) => [p.id, p]));

export const DECORATIONS: DecorationDef[] = [
  { id: 'fence_wood', name: 'Деревянный забор', levelReq: 1, coinCost: 20, sizeW: 1, sizeH: 1, xpBonus: 2, category: 'fence', isFence: true },
  { id: 'fence_brick', name: 'Кирпичная ограда', levelReq: 3, coinCost: 55, sizeW: 1, sizeH: 1, xpBonus: 6, category: 'fence', isFence: true },
  { id: 'path_cobble', name: 'Брусчатка', levelReq: 1, coinCost: 15, sizeW: 1, sizeH: 1, xpBonus: 1, category: 'path', isPath: true },
  { id: 'hay_bale', name: 'Тюки сена', levelReq: 1, coinCost: 35, sizeW: 1, sizeH: 1, xpBonus: 4, category: 'farm', sprite: 'deco_haybale' },
  { id: 'flower_bed', name: 'Клумба ирисов', levelReq: 1, coinCost: 45, sizeW: 1, sizeH: 1, xpBonus: 6, category: 'farm', sprite: 'vk/crop_flowers_s4' },
  { id: 'bench', name: 'Садовая скамейка', levelReq: 2, coinCost: 85, sizeW: 1, sizeH: 1, xpBonus: 10, category: 'farm', sprite: 'deco_bench' },
  { id: 'streetlamp', name: 'Фонарь', levelReq: 2, coinCost: 110, sizeW: 1, sizeH: 1, xpBonus: 12, category: 'farm', sprite: 'deco_lamp' },
  { id: 'scarecrow', name: 'Пугало', levelReq: 2, coinCost: 95, sizeW: 1, sizeH: 1, xpBonus: 11, category: 'farm', sprite: 'deco_scarecrow' },
  { id: 'well', name: 'Каменный колодец', levelReq: 2, coinCost: 180, sizeW: 1, sizeH: 1, xpBonus: 18, category: 'farm', sprite: 'deco_well' },
  { id: 'scales', name: 'Весы торговца', levelReq: 2, coinCost: 140, sizeW: 1, sizeH: 1, xpBonus: 14, category: 'farm', sprite: 'deco_scales' },
  { id: 'stone_arch', name: 'Каменная арка', levelReq: 3, coinCost: 320, sizeW: 2, sizeH: 1, xpBonus: 35, category: 'farm', sprite: 'deco_arch' },
  { id: 'bluetree', name: 'Нарядное деревце', levelReq: 2, coinCost: 160, sizeW: 1, sizeH: 1, xpBonus: 18, category: 'farm', sprite: 'deco_bluetree' },
  { id: 'sign_2011', name: 'Табличка «2011»', levelReq: 1, coinCost: 110, sizeW: 1, sizeH: 1, xpBonus: 20, category: 'winter', seasonTag: 'winter', sprite: 'deco_2011' },
  { id: 'gingerbread', name: 'Пряничный человечек', levelReq: 1, coinCost: 150, sizeW: 1, sizeH: 1, xpBonus: 24, category: 'winter', seasonTag: 'winter', sprite: 'deco_gingerbread' },
  { id: 'xmas_lamp', name: 'Новогодний фонарь', levelReq: 1, coinCost: 140, sizeW: 1, sizeH: 1, xpBonus: 22, category: 'winter', seasonTag: 'winter', sprite: 'deco_xmas_lamp' },
  { id: 'ice_heart', name: 'Ледяное сердце', levelReq: 1, coinCost: 280, sizeW: 1, sizeH: 1, xpBonus: 40, category: 'winter', seasonTag: 'winter', sprite: 'ice_heart' },
  { id: 'ice_fountain', name: 'Ледяная арка', levelReq: 2, coinCost: 360, sizeW: 2, sizeH: 1, xpBonus: 55, category: 'winter', seasonTag: 'winter', sprite: 'ice_fountain' },
  { id: 'ice_penguin', name: 'Пингвин на льдине', levelReq: 1, coinCost: 210, sizeW: 1, sizeH: 1, xpBonus: 30, category: 'winter', seasonTag: 'winter', sprite: 'ice_penguin' },
  { id: 'ice_seal', name: 'Тюлень на льдине', levelReq: 2, coinCost: 240, sizeW: 1, sizeH: 1, xpBonus: 32, category: 'winter', seasonTag: 'winter', sprite: 'ice_seal' },
  { id: 'ice_cat', name: 'Ледяной кот', levelReq: 2, coinCost: 290, sizeW: 1, sizeH: 1, xpBonus: 42, category: 'winter', seasonTag: 'winter', sprite: 'ice_cat' },
  { id: 'ice_bear', name: 'Полярный мишка', levelReq: 2, coinCost: 390, sizeW: 1, sizeH: 1, xpBonus: 55, category: 'winter', seasonTag: 'winter', sprite: 'ice_bear' },
  { id: 'statue_farmer', name: 'Статуя Земледельца', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_farmer' },
  { id: 'statue_bird', name: 'Статуя Орнитолога', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_bird' },
  { id: 'statue_dog', name: 'Статуя Кинолога', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_dog' },
  { id: 'statue_hunter', name: 'Статуя Охотника', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_hunter' },
  { id: 'statue_cat', name: 'Статуя Зодчего', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_cat' },
  { id: 'statue_fish', name: 'Статуя Рыбака', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_fish' },
  { id: 'statue_trader', name: 'Статуя Торговца', levelReq: 99, coinCost: 0, sizeW: 1, sizeH: 1, xpBonus: 80, category: 'statue', sprite: 'statue_trader' },
];

export const DECORATION_BY_ID = Object.fromEntries(DECORATIONS.map((d) => [d.id, d]));

export const OBSTACLE_INFO: Record<
  string,
  { name: string; hp: number; wood: number; coin: number; xp: number; predator?: string; sprite?: string }
> = {
  pine: { name: 'Ель', hp: 3, wood: 4, coin: 12, xp: 6, predator: 'bear', sprite: 'vk/tree_pear_s4' },
  oak: { name: 'Дуб', hp: 4, wood: 6, coin: 18, xp: 9, predator: 'boar', sprite: 'vk/tree_walnut_s4' },
  rock: { name: 'Валун', hp: 3, wood: 0, coin: 22, xp: 8, predator: 'snake', sprite: 'obs_rock' },
  stump: { name: 'Пень', hp: 2, wood: 3, coin: 8, xp: 5, predator: 'boar', sprite: 'obs_rock' },
  grass: { name: 'Папоротник', hp: 1, wood: 0, coin: 5, xp: 3, predator: 'snake', sprite: 'vk/crop_flax_s4' },
  flowers: { name: 'Полевые цветы', hp: 1, wood: 0, coin: 6, xp: 3, sprite: 'vk/crop_flowers_s4' },
  mushroom: { name: 'Мухомор', hp: 1, wood: 0, coin: 9, xp: 4, sprite: 'obs_mushroom' },
  cactus: { name: 'Кактус', hp: 2, wood: 0, coin: 14, xp: 5, predator: 'snake', sprite: 'obs_cactus' },
  berry: { name: 'Куст земляники', hp: 2, wood: 1, coin: 10, xp: 5, sprite: 'vk/crop_cranberry_s4' },
};

export const EXPANSIONS = [
  { tier: 1, size: 22, name: 'Восточный луг (22×22)', coinCost: 950, woodCost: 25, levelReq: 3, buckCost: 0 },
  { tier: 2, size: 25, name: 'Долина бабочек (25×25)', coinCost: 2200, woodCost: 50, levelReq: 6, buckCost: 0 },
  { tier: 3, size: 28, name: 'Долина самоцветов (28×28)', coinCost: 4200, woodCost: 85, levelReq: 10, buckCost: 0 },
];

export const WEATHER_OPTIONS: Omit<WeatherState, 'date'>[] = [
  { id: 'sunny', name: 'Ясно', icon: '☀️', bonusText: 'Урожай растёт на 20% быстрее', cropSpeedMult: 0.8 },
  { id: 'breeze', name: 'Тёплый ветер', icon: '🌤️', bonusText: '+1 дрова с каждого дерева', woodBonus: 1 },
  { id: 'rain', name: 'Грибной дождь', icon: '🌦️', bonusText: 'Урожай растёт на 35% быстрее', cropSpeedMult: 0.65 },
  { id: 'market_sun', name: 'Ярмарка', icon: '💰', bonusText: '+20% монет с урожая и животных', coinMult: 1.2 },
];

export const MASTERIES: MasteryDef[] = [
  { id: 'farmer', title: 'Земледелец', statKey: 'harvests', bronze: 5, silver: 25, gold: 80, statueDecoId: 'statue_farmer', icon: '🌾' },
  { id: 'lumber', title: 'Орнитолог', statKey: 'treesCleared', bronze: 5, silver: 20, gold: 65, statueDecoId: 'statue_bird', icon: '🦜' },
  { id: 'herder', title: 'Кинолог', statKey: 'animalsFed', bronze: 5, silver: 20, gold: 60, statueDecoId: 'statue_dog', icon: '🐕' },
  { id: 'hunter', title: 'Охотник', statKey: 'predatorsChased', bronze: 2, silver: 8, gold: 25, statueDecoId: 'statue_hunter', icon: '🐺' },
  { id: 'builder', title: 'Зодчий', statKey: 'buildingsBuilt', bronze: 2, silver: 5, gold: 10, statueDecoId: 'statue_cat', icon: '🐱' },
  { id: 'fisher', title: 'Рыбак', statKey: 'fishCaught', bronze: 3, silver: 12, gold: 40, statueDecoId: 'statue_fish', icon: '🐟' },
  { id: 'trader', title: 'Торговец', statKey: 'coinsEarned', bronze: 1500, silver: 6000, gold: 15000, statueDecoId: 'statue_trader', icon: '⚖️' },
];

export const DAILY_REWARDS = [
  { day: 1, label: '150 монет', coins: 150, food: 5, bucks: 0 },
  { day: 2, label: '15 дров', coins: 100, wood: 15, bucks: 0 },
  { day: 3, label: '15 еды + энергия', coins: 150, food: 15, energy: 10, bucks: 0 },
  { day: 4, label: '2 гвоздя', coins: 200, materialId: 'nails', materialQty: 2, bucks: 0 },
  { day: 5, label: '1 Агробакс!', coins: 300, food: 10, bucks: 1 },
];

// Exact original XP table from vk.ru/topic-21471361_30722589!
const EXACT_XP_DELTAS: Record<number, number> = {
  1: 50, 2: 80, 3: 160, 4: 320, 5: 450, 6: 620, 7: 820, 8: 1050, 9: 1300, 10: 1600,
};

export function xpForNextLevel(level: number): number {
  if (EXACT_XP_DELTAS[level]) return EXACT_XP_DELTAS[level];
  return Math.round(1600 + (level - 10) * 650);
}

// EXACT official Max Energy table from Помощь по игре #6 (ui_help/006.jpg)!
const ENERGY_TABLE: Array<[number, number]> = [
  [1, 10], [2, 11], [4, 12], [6, 13], [8, 14], [10, 15],
  [15, 16], [20, 17], [25, 18], [30, 19], [35, 20], [40, 21],
  [45, 22], [50, 23], [60, 24], [70, 25], [80, 26], [90, 27], [100, 28],
];
export function getBaseMaxEnergyForLevel(level: number): number {
  let val = 10;
  for (const [lvl, e] of ENERGY_TABLE) {
    if (level >= lvl) val = e;
  }
  return val;
}

export function getEffectiveGrowSec(cropId: string, speedMode: SpeedMode, weather?: WeatherState): number {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return 30;
  const speed = SPEED_CONFIG[speedMode].timeMult;
  const wMult = weather?.cropSpeedMult ?? 1;
  return Math.max(8, Math.round(crop.growSecClassic * speed * wMult));
}

export function getEffectiveTreeHarvestSec(treeId: string, speedMode: SpeedMode): number {
  const tree = TREE_BY_ID[treeId];
  if (!tree) return 45;
  return Math.max(12, Math.round(tree.harvestSecClassic * SPEED_CONFIG[speedMode].timeMult));
}

export function getEffectiveAnimalSec(animalId: string, speedMode: SpeedMode): number {
  const animal = ANIMAL_BY_ID[animalId];
  if (!animal) return 30;
  return Math.max(10, Math.round(animal.feedSecClassic * SPEED_CONFIG[speedMode].timeMult));
}

export function getEffectiveBuildingIncomeSec(buildingId: string, speedMode: SpeedMode): number {
  const b = BUILDING_BY_ID[buildingId];
  if (!b) return 60;
  return Math.max(20, Math.round(b.incomeSecClassic * SPEED_CONFIG[speedMode].timeMult));
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  if (s < 60) return `${s} с`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem > 0 ? `${m} м ${rem} с` : `${m} м`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm > 0 ? `${h} ч ${rm} м` : `${h} ч`;
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function rollDailyWeather(): WeatherState {
  const date = getTodayStr();
  let hash = 0;
  for (let i = 0; i < date.length; i++) hash = (hash * 31 + date.charCodeAt(i)) | 0;
  const pick = WEATHER_OPTIONS[Math.abs(hash) % WEATHER_OPTIONS.length];
  return { ...pick, date };
}
