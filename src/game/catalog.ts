import type {
  AcademyLessonDef,
  AnimalDef,
  AtelierRoleDef,
  AvatarOutfitDef,
  BuildingDef,
  BuildingSkinDef,
  CraftRecipeDef,
  CropDef,
  DecorationDef,
  MasteryDef,
  MaterialDef,
  MealDef,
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
  { id: 'nails', name: 'Гвозди', icon: '🔩', img: '/assets/ui/sq/mat_nails.png', coinPrice: 95, sourceHint: 'Коллекции, Поезд, Почта, Кузница' },
  { id: 'planks', name: 'Доски', icon: '🪵', img: '/assets/ui/sq/mat_plane.png', coinPrice: 110, sourceHint: 'Повозка, Рубка леса, Квартал' },
  { id: 'bricks', name: 'Кирпичи', icon: '🧱', img: '/assets/ui/sq/mat_bricks.png', coinPrice: 135, sourceHint: 'Камни, Хищники, Поезд, Квартал' },
  { id: 'glass', name: 'Стекло', icon: '🪟', img: '/assets/ui/sq/mat_mirror.png', coinPrice: 150, sourceHint: 'Тир, Почта, Подарки, Квартал' },
  { id: 'shingles', name: 'Черепица', icon: '🏠', img: '/assets/ui/sq/mat_shingles.png', coinPrice: 160, sourceHint: 'Рыбалка, Поезд, Квартал' },
  { id: 'rope', name: 'Верёвка', icon: '🪢', img: '/assets/ui/sq/mat_rope.png', coinPrice: 120, sourceHint: 'Лачуга, Животные, Квартал' },
  { id: 'cement', name: 'Цемент', icon: '🪨', img: '/assets/ui/sq/mat_cement.png', coinPrice: 130, sourceHint: 'Квартал, Подарки, Стройка' },
  { id: 'hammer', name: 'Молоток', icon: '🔨', img: '/assets/ui/sq/mat_hammer.png', coinPrice: 140, sourceHint: 'Мастерская, Почта, Подарки' },
  { id: 'clay', name: 'Глина', icon: '🟤', img: '/assets/ui/sq/mat_clay.png', coinPrice: 90, sourceHint: 'Рыбный пруд, Уборка' },
  { id: 'paint', name: 'Краска', icon: '🪣', img: '/assets/ui/sq/mat_paint.png', coinPrice: 145, sourceHint: 'Подарки, Квартал' },
];

export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));

export const MEAL_ITEMS: MealDef[] = [
  { id: 'breakfast', name: 'Завтрак', energy: 3, icon: '/assets/ui/sq/food_breakfast.png', coinSell: 60, desc: '+3 энергии мгновенно!' },
  { id: 'lunch', name: 'Ланч', energy: 8, icon: '/assets/ui/sq/food_lunch.png', coinSell: 140, desc: '+8 энергии мгновенно!' },
  { id: 'dinner', name: 'Обед', energy: 15, icon: '/assets/ui/sq/food_dinner.png', coinSell: 250, desc: '+15 энергии мгновенно!' },
  { id: 'snack', name: 'Острая закуска', energy: 10, icon: '/assets/ui/sq/craft_soup.png', coinSell: 180, desc: '+10 энергии из Таверны!' },
  { id: 'cake', name: 'Праздничный торт', energy: 25, icon: '/assets/ui/hud_food.png', coinSell: 420, desc: '+25 энергии из Пекарни!' },
];
export const MEAL_BY_ID = Object.fromEntries(MEAL_ITEMS.map((m) => [m.id, m]));

export const CRAFTED_META: Record<string, { name: string; icon: string; coinSell: number }> = {
  fire: { name: 'Огонь', icon: '/assets/ui/sq/craft_fire.png', coinSell: 75 },
  pin: { name: 'Штифт', icon: '/assets/ui/sq/mat_hook.png', coinSell: 90 },
  toy: { name: 'Игрушка', icon: '/assets/ui/sq/craft_lollipop.png', coinSell: 150 },
  gift: { name: 'Подарок', icon: '/assets/ui/sq/tab_extra.png', coinSell: 180 },
  dress: { name: 'Платье', icon: '/assets/ui/sq/tab_clothes.png', coinSell: 260 },
  bouquet: { name: 'Букет цветов', icon: '/assets/ui/sq/tab_decor.png', coinSell: 140 },
  jewelry: { name: 'Украшение', icon: '/assets/ui/sq/mat_mirror.png', coinSell: 320 },
  horseshoe: { name: 'Подкова', icon: '/assets/ui/sq/mat_hook.png', coinSell: 210 },
  dough: { name: 'Тесто', icon: '/assets/ui/sq/craft_bones.png', coinSell: 65 },
  bait: { name: 'Приманка', icon: '/assets/ui/sq/craft_candy.png', coinSell: 110 },
};

export const CRAFT_RECIPES: CraftRecipeDef[] = [
  // Повозка (ui_help/003.jpg exact recipes!)
  {
    id: 'pov_fire', buildingId: 'povozka', outputKind: 'crafted', outputId: 'fire', outputName: 'Огонь', outputQty: 2, outputIcon: '/assets/ui/sq/craft_fire.png', xpReward: 12,
    ing1: { kind: 'resource', id: 'wood', name: 'Дрова', qty: 6, icon: '/assets/ui/hud_wood.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 80, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'pov_planks', buildingId: 'povozka', outputKind: 'material', outputId: 'planks', outputName: 'Доски', outputQty: 2, outputIcon: '/assets/ui/sq/mat_plane.png', xpReward: 14,
    ing1: { kind: 'resource', id: 'wood', name: 'Дрова', qty: 8, icon: '/assets/ui/hud_wood.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 120, icon: '/assets/ui/hud_coins.png' },
  },
  // Амбар
  {
    id: 'amb_pin', buildingId: 'ambar', outputKind: 'crafted', outputId: 'pin', outputName: 'Штифт', outputQty: 2, outputIcon: '/assets/ui/sq/mat_hook.png', xpReward: 14,
    ing1: { kind: 'resource', id: 'wood', name: 'Дрова', qty: 5, icon: '/assets/ui/hud_wood.png' },
    ing2: { kind: 'material', id: 'nails', name: 'Гвозди', qty: 1, icon: '/assets/ui/sq/mat_nails.png' },
  },
  {
    id: 'amb_toy', buildingId: 'ambar', outputKind: 'crafted', outputId: 'toy', outputName: 'Игрушка', outputQty: 1, outputIcon: '/assets/ui/sq/craft_lollipop.png', xpReward: 18,
    ing1: { kind: 'material', id: 'planks', name: 'Доски', qty: 1, icon: '/assets/ui/sq/mat_plane.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 140, icon: '/assets/ui/hud_coins.png' },
  },
  // Пекарня
  {
    id: 'pek_breakfast', buildingId: 'pekarnya', outputKind: 'meal', outputId: 'breakfast', outputName: 'Завтрак (+3⚡)', outputQty: 1, outputIcon: '/assets/ui/sq/food_breakfast.png', xpReward: 10,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 10, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 45, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'pek_lunch', buildingId: 'pekarnya', outputKind: 'meal', outputId: 'lunch', outputName: 'Ланч (+8⚡)', outputQty: 1, outputIcon: '/assets/ui/sq/food_lunch.png', xpReward: 18,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 24, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 110, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'pek_dinner', buildingId: 'pekarnya', outputKind: 'meal', outputId: 'dinner', outputName: 'Обед (+15⚡)', outputQty: 1, outputIcon: '/assets/ui/sq/food_dinner.png', xpReward: 26,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 42, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'crafted', id: 'fire', name: 'Огонь', qty: 1, icon: '/assets/ui/sq/craft_fire.png' },
  },
  {
    id: 'pek_cake', buildingId: 'pekarnya', outputKind: 'meal', outputId: 'cake', outputName: 'Торт (+25⚡)', outputQty: 1, outputIcon: '/assets/ui/hud_food.png', xpReward: 38,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 65, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'crafted', id: 'dough', name: 'Тесто', qty: 1, icon: '/assets/ui/sq/craft_bones.png' },
  },
  {
    id: 'pek_dough', buildingId: 'pekarnya', outputKind: 'crafted', outputId: 'dough', outputName: 'Тесто', outputQty: 2, outputIcon: '/assets/ui/sq/craft_bones.png', xpReward: 12,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 12, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 55, icon: '/assets/ui/hud_coins.png' },
  },
  // Таверна
  {
    id: 'tav_snack', buildingId: 'taverna', outputKind: 'meal', outputId: 'snack', outputName: 'Острая закуска (+10⚡)', outputQty: 1, outputIcon: '/assets/ui/sq/craft_soup.png', xpReward: 22,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 28, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'crafted', id: 'fire', name: 'Огонь', qty: 1, icon: '/assets/ui/sq/craft_fire.png' },
  },
  // Магазин
  {
    id: 'mag_gift', buildingId: 'magazin', outputKind: 'crafted', outputId: 'gift', outputName: 'Подарок', outputQty: 1, outputIcon: '/assets/ui/sq/tab_extra.png', xpReward: 18,
    ing1: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 130, icon: '/assets/ui/hud_coins.png' },
    ing2: { kind: 'resource', id: 'food', name: 'Еда', qty: 8, icon: '/assets/ui/hud_food.png' },
  },
  {
    id: 'mag_dress', buildingId: 'magazin', outputKind: 'crafted', outputId: 'dress', outputName: 'Платье', outputQty: 1, outputIcon: '/assets/ui/sq/tab_clothes.png', xpReward: 24,
    ing1: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 180, icon: '/assets/ui/hud_coins.png' },
    ing2: { kind: 'material', id: 'rope', name: 'Верёвка', qty: 1, icon: '/assets/ui/sq/mat_rope.png' },
  },
  // Лачуга
  {
    id: 'lac_rope', buildingId: 'lachuga', outputKind: 'material', outputId: 'rope', outputName: 'Верёвка', outputQty: 2, outputIcon: '/assets/ui/sq/mat_rope.png', xpReward: 12,
    ing1: { kind: 'resource', id: 'wood', name: 'Дрова', qty: 4, icon: '/assets/ui/hud_wood.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 90, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'lac_bouquet', buildingId: 'lachuga', outputKind: 'crafted', outputId: 'bouquet', outputName: 'Букет цветов', outputQty: 1, outputIcon: '/assets/ui/sq/tab_decor.png', xpReward: 16,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 6, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 95, icon: '/assets/ui/hud_coins.png' },
  },
  // Кузница
  {
    id: 'kuz_nails', buildingId: 'kuznitsa', outputKind: 'material', outputId: 'nails', outputName: 'Гвозди', outputQty: 2, outputIcon: '/assets/ui/sq/mat_nails.png', xpReward: 16,
    ing1: { kind: 'crafted', id: 'fire', name: 'Огонь', qty: 1, icon: '/assets/ui/sq/craft_fire.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 100, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'kuz_jewelry', buildingId: 'kuznitsa', outputKind: 'crafted', outputId: 'jewelry', outputName: 'Украшение', outputQty: 1, outputIcon: '/assets/ui/sq/mat_mirror.png', xpReward: 28,
    ing1: { kind: 'crafted', id: 'fire', name: 'Огонь', qty: 1, icon: '/assets/ui/sq/craft_fire.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 210, icon: '/assets/ui/hud_coins.png' },
  },
  // Дом пчеловода (все 6 зелий!)
  {
    id: 'bee_luck', buildingId: 'beekeeper', outputKind: 'potion', outputId: 'luck', outputName: 'Зелье удачи', outputQty: 1, outputIcon: '/assets/ui/potion_luck.png', xpReward: 25,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 18, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 180, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'bee_honey', buildingId: 'beekeeper', outputKind: 'potion', outputId: 'honey', outputName: 'Медовый узвар', outputQty: 1, outputIcon: '/assets/ui/potion_honey.png', xpReward: 24,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 15, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 150, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'bee_bear', buildingId: 'beekeeper', outputKind: 'potion', outputId: 'bear', outputName: 'Медвежья сила', outputQty: 1, outputIcon: '/assets/ui/potion_bear.png', xpReward: 22,
    ing1: { kind: 'resource', id: 'wood', name: 'Дрова', qty: 10, icon: '/assets/ui/hud_wood.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 140, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'bee_firewater', buildingId: 'beekeeper', outputKind: 'potion', outputId: 'firewater', outputName: 'Огненная вода', outputQty: 1, outputIcon: '/assets/ui/potion_firewater.png', xpReward: 26,
    ing1: { kind: 'crafted', id: 'fire', name: 'Огонь', qty: 1, icon: '/assets/ui/sq/craft_fire.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 160, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'bee_bull', buildingId: 'beekeeper', outputKind: 'potion', outputId: 'bull', outputName: 'Бешеный бык', outputQty: 1, outputIcon: '/assets/ui/potion_bull.png', xpReward: 28,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 20, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 190, icon: '/assets/ui/hud_coins.png' },
  },
  {
    id: 'bee_lightning', buildingId: 'beekeeper', outputKind: 'potion', outputId: 'lightning', outputName: 'Зелёная молния', outputQty: 1, outputIcon: '/assets/ui/potion_lightning.png', xpReward: 20,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 10, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 120, icon: '/assets/ui/hud_coins.png' },
  },
  // Мастерская / Сеялка
  {
    id: 'ws_seeder', buildingId: 'workshop', outputKind: 'seeder', outputId: 'seeder_2x2', outputName: 'Сеялка 2×2', outputQty: 1, outputIcon: '/assets/ui/sq/mat_hammer.png', xpReward: 60,
    ing1: { kind: 'material', id: 'planks', name: 'Доски', qty: 3, icon: '/assets/ui/sq/mat_plane.png' },
    ing2: { kind: 'material', id: 'nails', name: 'Гвозди', qty: 3, icon: '/assets/ui/sq/mat_nails.png' },
  },
  {
    id: 'ws_bait', buildingId: 'workshop', outputKind: 'crafted', outputId: 'bait', outputName: 'Приманка', outputQty: 1, outputIcon: '/assets/ui/sq/craft_candy.png', xpReward: 18,
    ing1: { kind: 'resource', id: 'food', name: 'Еда', qty: 14, icon: '/assets/ui/hud_food.png' },
    ing2: { kind: 'resource', id: 'coins', name: 'Монеты', qty: 80, icon: '/assets/ui/hud_coins.png' },
  },
];

export const ACADEMY_LESSONS: AcademyLessonDef[] = [
  { id: 'farmer', name: 'Фермер', icon: '/assets/ui/sq/tab_crops.png', maxLevel: 5, baseCoinCost: 240, bonusText: '+6% монет с урожая за урок' },
  { id: 'hunter', name: 'Охотник', icon: '/assets/ui/sq/mat_hook.png', maxLevel: 5, baseCoinCost: 260, bonusText: '+10% наград за хищников' },
  { id: 'supplier', name: 'Снабженец', icon: '/assets/ui/sq/mat_nails.png', maxLevel: 5, baseCoinCost: 280, bonusText: '+5% шанс дропа материалов' },
  { id: 'lumberjack', name: 'Дровосек', icon: '/assets/ui/hud_wood.png', maxLevel: 5, baseCoinCost: 220, bonusText: '+1 дрова с деревьев за 2 урока' },
  { id: 'athlete', name: 'Атлет', icon: '/assets/ui/hud_energy.png', maxLevel: 5, baseCoinCost: 340, bonusText: '+1 макс. энергия за урок' },
  { id: 'trader', name: 'Торговец', icon: '/assets/ui/hud_coins.png', maxLevel: 5, baseCoinCost: 300, bonusText: '+6% к продаже товаров' },
  { id: 'gardener', name: 'Садовник', icon: '/assets/ui/sq/tab_trees.png', maxLevel: 5, baseCoinCost: 260, bonusText: '+10% еды с фруктовых деревьев' },
  { id: 'agronomist', name: 'Земледелец', icon: '/assets/ui/sq/mat_plane.png', maxLevel: 5, baseCoinCost: 240, bonusText: '+8% опыта со сбора урожая' },
  { id: 'helper', name: 'Подсобник', icon: '/assets/ui/sq/mat_hammer.png', maxLevel: 5, baseCoinCost: 250, bonusText: '+10% монет с дохода построек' },
];

export const ATELIER_ROLES: AtelierRoleDef[] = [
  { id: 'cutter', title: 'Закройщик', icon: '/assets/ui/sq/tab_clothes.png', perk: '+5% доход построек', hireCoins: 220 },
  { id: 'manager', title: 'Управляющий', icon: '/assets/ui/hud_coins.png', perk: '+5% монет с рынка', hireCoins: 260 },
  { id: 'tailor', title: 'Портной', icon: '/assets/ui/sq/mat_rope.png', perk: '+5% шанс коллекций', hireCoins: 240 },
  { id: 'seamstress', title: 'Швея', icon: '/assets/ui/sq/tab_decor.png', perk: '+10% еды со скота', hireCoins: 220 },
  { id: 'cobbler', title: 'Сапожник', icon: '/assets/ui/sq/mat_hammer.png', perk: '+10% опыта за уборку', hireCoins: 240 },
];

export const AVATAR_OUTFITS: AvatarOutfitDef[] = [
  { id: 'cowboy_classic', name: 'Ковбой', gender: 'cowboy', sprite: 'vk/avatar_cowboy_clean', coinCost: 0, desc: 'Классический наряд переселенца!' },
  { id: 'cowboy_sheriff', name: 'Шериф', gender: 'cowboy', sprite: 'vk/avatar_cowboy_clean', coinCost: 380, filter: 'contrast(1.08) saturate(1.22)', desc: 'Парадный мундир шерифа!' },
  { id: 'cowboy_trapper', name: 'Охотник', gender: 'cowboy', sprite: 'vk/avatar_cowboy_clean', coinCost: 420, filter: 'sepia(0.28) brightness(0.95) contrast(1.05)', desc: 'Кожаный костюм Дремучего леса!' },
  { id: 'cowgirl_classic', name: 'Ковгёрл', gender: 'cowgirl', sprite: 'vk/avatar_cowgirl_vk', coinCost: 0, desc: 'Оригинальный образ из «Дикого Запада»!' },
  { id: 'cowgirl_lady', name: 'Леди Запада', gender: 'cowgirl', sprite: 'vk/avatar_cowgirl_vk', coinCost: 420, filter: 'brightness(1.06) saturate(1.2)', desc: 'Праздничный наряд!' },
  { id: 'cowgirl_royal', name: 'Аристократка', gender: 'cowgirl', sprite: 'vk/avatar_cowgirl_vk', coinCost: 520, filter: 'sepia(0.18) contrast(1.08) saturate(1.15)', desc: 'Бархатный вечерний костюм!' },
];

export const BUILDING_SKINS: BuildingSkinDef[] = [
  { id: 'ambar_default', buildingId: 'ambar', name: 'Красный (классика)', sprite: 'vk/bldg_ambar', coinCost: 0 },
  { id: 'ambar_yellow', buildingId: 'ambar', name: 'Солнечный', sprite: 'vk/skins/ambar_yellow', coinCost: 450 },
  { id: 'ambar_log', buildingId: 'ambar', name: 'Сруб с красной крышей', sprite: 'vk/skins/ambar_log', coinCost: 600 },
  { id: 'lachuga_default', buildingId: 'lachuga', name: 'Бревенчатая', sprite: 'vk/bldg_lachuga', coinCost: 0 },
  { id: 'lachuga_wood', buildingId: 'lachuga', name: 'Деревянная', sprite: 'vk/skins/lachuga_wood', coinCost: 300 },
  { id: 'lachuga_modern', buildingId: 'lachuga', name: 'Светлая обшивка', sprite: 'vk/skins/lachuga_modern', coinCost: 420 },
  { id: 'lachuga_brick', buildingId: 'lachuga', name: 'Кирпичная', sprite: 'vk/skins/lachuga_brick', coinCost: 520 },
  { id: 'magazin_default', buildingId: 'magazin', name: 'Классика', sprite: 'vk/bldg_magazin', coinCost: 0 },
  { id: 'magazin_green', buildingId: 'magazin', name: 'Зелёная крыша', sprite: 'vk/skins/magazin_green', coinCost: 480 },
  { id: 'magazin_red', buildingId: 'magazin', name: 'Терракота', sprite: 'vk/skins/magazin_red', coinCost: 560 },
  { id: 'povozka_default', buildingId: 'povozka', name: 'Белый тент', sprite: 'vk/bldg_povozka', coinCost: 0 },
  { id: 'povozka_mint', buildingId: 'povozka', name: 'Мятный фургон', sprite: 'vk/skins/povozka_mint', coinCost: 340 },
  { id: 'povozka_old', buildingId: 'povozka', name: 'Винтажный', sprite: 'vk/skins/povozka_old', coinCost: 410 },
];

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
  // Underground Cellar Mushrooms (Подвал / Подземелье!)
  { id: 'mush_champignon', name: 'Шампиньон', levelReq: 1, seedCost: 45, growSecClassic: 600, foodYield: 5, coinYield: 85, xpYield: 6, color: '#e6dfd5', accent: '#8f7d68', collectionId: 'harvest', icon: '/assets/vk/obs_wild_mushroom.png', stages: ['vk/obs_wild_mushroom', 'vk/obs_wild_mushroom', 'vk/obs_wild_mushroom', 'vk/obs_wild_mushroom'] },
  { id: 'mush_chanterelle', name: 'Лисичка', levelReq: 2, seedCost: 90, growSecClassic: 1500, foodYield: 8, coinYield: 165, xpYield: 10, color: '#f29f24', accent: '#b86812', collectionId: 'harvest', icon: '/assets/vk/obs_wild_mushroom.png', stages: ['vk/obs_wild_mushroom', 'vk/obs_wild_mushroom', 'vk/obs_wild_mushroom', 'vk/obs_wild_mushroom'] },
  { id: 'mush_porcini', name: 'Белый гриб', levelReq: 3, seedCost: 160, growSecClassic: 3600, foodYield: 12, coinYield: 290, xpYield: 15, color: '#9c683a', accent: '#f0e2ca', collectionId: 'harvest', icon: '/assets/vk/obs_wild_mushroom.png', stages: ['vk/obs_wild_mushroom', 'vk/obs_wild_mushroom', 'vk/obs_wild_mushroom', 'vk/obs_wild_mushroom'] },
  { id: 'mush_glow', name: 'Светящийся гриб', levelReq: 2, seedCost: 240, growSecClassic: 4800, foodYield: 14, coinYield: 440, xpYield: 22, color: '#45e6b8', accent: '#1d7a64', collectionId: 'harvest', icon: '/assets/vk/mush_glow.png', stages: ['vk/mush_glow', 'vk/mush_glow', 'vk/mush_glow', 'vk/mush_glow'] },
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
  { id: 'ambar', name: 'Амбар', shortDesc: 'Главный красный амбар. Создаёт штифты и игрушки!', levelReq: 1, coinCost: 220, woodCost: 10, sizeW: 3, sizeH: 3, hitsRequired: 4, materialsRequired: { nails: 2, planks: 2 }, dailyIncome: { coins: 120, xp: 20, food: 10 }, incomeSecClassic: 1800, sprite: 'vk/bldg_ambar', icon: '/assets/icons/bldg_ambar.png', perkText: 'Крафт штифтов/игрушек и склад', opensModal: 'workshop' },
  { id: 'lachuga', name: 'Лачуга', shortDesc: 'Уютная изба переселенца. Верёвки и букеты!', levelReq: 1, coinCost: 180, woodCost: 8, sizeW: 2, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 1, nails: 1 }, dailyIncome: { coins: 90, xp: 14, food: 6 }, incomeSecClassic: 1800, sprite: 'vk/bldg_lachuga', icon: '/assets/icons/bldg_lachuga.png', perkText: 'Крафт верёвки и букетов', opensModal: 'workshop' },
  { id: 'house', name: 'Семейный дом', shortDesc: 'Просторный дом из детства. +15 к макс. энергии.', levelReq: 1, coinCost: 320, woodCost: 15, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { planks: 2, glass: 1, shingles: 1 }, dailyIncome: { coins: 180, xp: 25, food: 15 }, incomeSecClassic: 2400, sprite: 'bldg_house', icon: '/assets/orig/bldg_house.png', perkText: '+15 макс. энергии' },
  { id: 'magazin', name: 'Магазин', shortDesc: 'Создаёт подарки и платья на продажу!', levelReq: 1, coinCost: 360, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 1 }, dailyIncome: { coins: 180, xp: 24 }, incomeSecClassic: 1800, sprite: 'vk/bldg_magazin', icon: '/assets/icons/bldg_magazin.png', perkText: 'Крафт подарков и платьев', opensModal: 'workshop' },
  { id: 'pochta', name: 'Почта', shortDesc: 'Подарки от соседей и посылки!', levelReq: 1, coinCost: 340, woodCost: 12, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { nails: 2, rope: 1 }, dailyIncome: { coins: 150, xp: 22 }, incomeSecClassic: 2100, sprite: 'vk/bldg_pochta', icon: '/assets/icons/bldg_pochta.png', perkText: 'Почта и подарки соседей', opensModal: 'neighbors' },
  { id: 'market', name: 'Рынок', shortDesc: 'Открывает Торговый квартал (+15% к продажам).', levelReq: 2, coinCost: 420, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, rope: 2 }, dailyIncome: { coins: 240, xp: 28, food: 12 }, incomeSecClassic: 1800, sprite: 'vk/bldg_rynok', icon: '/assets/icons/bldg_rynok.png', perkText: '+15% цена продажи товаров', opensModal: 'trading' },
  { id: 'pond', name: 'Рыбный пруд', shortDesc: 'Пруд с мостиком и кувшинками. Рыбалка!', levelReq: 2, coinCost: 460, woodCost: 12, sizeW: 3, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 2, rope: 1 }, dailyIncome: { coins: 140, xp: 24, food: 20 }, incomeSecClassic: 1800, sprite: 'vk/bldg_fishpond', icon: '/assets/icons/bldg_fishpond.png', perkText: 'Клик — мини-игра «Рыбалка»', opensModal: 'fishing' },
  { id: 'sheriff', name: 'Дом шерифа', shortDesc: 'Защита от волков и медведей!', levelReq: 3, coinCost: 520, woodCost: 16, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, nails: 2, glass: 1 }, dailyIncome: { coins: 220, xp: 30 }, incomeSecClassic: 2400, sprite: 'vk/bldg_sheriff', icon: '/assets/icons/bldg_sheriff.png', perkText: 'Радар врагов, патруль и награды', opensModal: 'sheriff' },
  { id: 'zooshop', name: 'Зоомагазин', shortDesc: 'Помогает растить скот и питомцев!', levelReq: 3, coinCost: 620, woodCost: 18, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 2, glass: 2, nails: 1 }, dailyIncome: { coins: 260, xp: 34 }, incomeSecClassic: 2400, sprite: 'vk/bldg_zooshop', icon: '/assets/icons/bldg_zooshop.png', perkText: '+20% монет и кормление всех', opensModal: 'zoo' },
  { id: 'tir', name: 'Тир', shortDesc: 'Открывает мини-игру «Тир» на меткость!', levelReq: 3, coinCost: 560, woodCost: 16, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 2, rope: 1 }, dailyIncome: { coins: 190, xp: 25 }, incomeSecClassic: 2400, sprite: 'vk/bldg_tir', icon: '/assets/icons/bldg_tir.png', perkText: 'Клик — мини-игра «Тир»', opensModal: 'shooting' },
  { id: 'taverna', name: 'Таверна', shortDesc: 'Оживлённый салун! Закуски, +1⚡ и Покер.', levelReq: 3, coinCost: 780, woodCost: 22, sizeW: 3, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, planks: 2, glass: 1 }, dailyIncome: { coins: 340, xp: 40, food: 12 }, incomeSecClassic: 2400, sprite: 'vk/bldg_taverna', icon: '/assets/icons/bldg_taverna.png', perkText: 'Острая закуска и Дикий Покер', opensModal: 'workshop' },
  { id: 'sheepfarm', name: 'Овцеферма', shortDesc: 'Доходная овчарня и стрижка шерсти.', levelReq: 4, coinCost: 680, woodCost: 18, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 2 }, dailyIncome: { coins: 250, xp: 32, food: 14 }, incomeSecClassic: 2100, sprite: 'vk/bldg_sheepfarm', icon: '/assets/icons/bldg_sheepfarm.png', perkText: 'Овчарня 3→7→12 и стрижка шерсти', opensModal: 'sheepfarm' },
  { id: 'pekarnya', name: 'Пекарня', shortDesc: 'Печёт завтраки, ланчи, обеды и торты!', levelReq: 4, coinCost: 840, woodCost: 20, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, planks: 2 }, dailyIncome: { coins: 280, xp: 38, food: 26 }, incomeSecClassic: 2100, sprite: 'vk/bldg_pekarnya', icon: '/assets/icons/bldg_pekarnya.png', perkText: 'Готовка еды для энергии', opensModal: 'workshop' },
  { id: 'saray', name: 'Сарай', shortDesc: 'Хранит инструменты, материалы и запасы!', levelReq: 2, coinCost: 440, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 1 }, dailyIncome: { coins: 160, xp: 24 }, incomeSecClassic: 2100, sprite: 'vk/bldg_saray', icon: '/assets/icons/bldg_saray.png', perkText: 'Верстак стройматериалов и склад', opensModal: 'shed' },
  { id: 'povozka', name: 'Повозка', shortDesc: 'Переселенческий фургон — крафтит доски и огонь!', levelReq: 2, coinCost: 480, woodCost: 12, sizeW: 2, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 2, rope: 1 }, dailyIncome: { coins: 170, xp: 20, wood: 6 }, incomeSecClassic: 2100, sprite: 'vk/bldg_povozka', icon: '/assets/icons/bldg_povozka.png', perkText: 'Крафт досок и огня', opensModal: 'workshop' },
  { id: 'workshop', name: 'Мастерская', shortDesc: 'Создаёт сеялку 2×2 и приманки для зверей!', levelReq: 3, coinCost: 750, woodCost: 18, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 2, rope: 1 }, dailyIncome: { coins: 230, xp: 32 }, incomeSecClassic: 2100, sprite: 'vk/bldg_workshop', icon: '/assets/vk/bldg_workshop.png', perkText: 'Крафт Сеялки 2×2 и приманки', opensModal: 'workshop' },
  { id: 'ranger', name: 'Дом лесничего', shortDesc: 'Охотничья база Дремучего леса!', levelReq: 4, coinCost: 890, woodCost: 22, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 3, bricks: 2 }, dailyIncome: { coins: 300, xp: 40, wood: 8 }, incomeSecClassic: 2400, sprite: 'vk/bldg_ranger', icon: '/assets/vk/bldg_ranger.png', perkText: 'Ловушка и приманка для зверей', opensModal: 'ranger' },
  { id: 'greenhouse', name: 'Теплица', shortDesc: 'Ускоряет созревание культур и бережёт от увядания!', levelReq: 4, coinCost: 920, woodCost: 20, sizeW: 3, sizeH: 2, hitsRequired: 4, materialsRequired: { glass: 3, planks: 2 }, dailyIncome: { coins: 290, xp: 40, food: 18 }, incomeSecClassic: 2400, sprite: 'vk/bldg_greenhouse', icon: '/assets/icons/bldg_greenhouse.png', perkText: '4 защищённые грядки и ускорение', opensModal: 'greenhouse' },
  { id: 'beekeeper', name: 'Дом пчеловода', shortDesc: 'Создаёт 6 легендарных зелий-усилителей!', levelReq: 4, coinCost: 960, woodCost: 22, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 2, glass: 1, rope: 1 }, dailyIncome: { coins: 310, xp: 44, food: 16 }, incomeSecClassic: 2400, sprite: 'vk/bldg_beekeeper', icon: '/assets/icons/bldg_beekeeper.png', perkText: 'Варка 6 зелий-усилителей', opensModal: 'workshop' },
  { id: 'kuznitsa', name: 'Кузница', shortDesc: 'Куёт украшения, гвозди и инструменты!', levelReq: 5, coinCost: 1050, woodCost: 24, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 3, nails: 2 }, dailyIncome: { coins: 360, xp: 48 }, incomeSecClassic: 2400, sprite: 'vk/bldg_kuznitsa', icon: '/assets/icons/bldg_kuznitsa.png', perkText: 'Крафт гвоздей и украшений', opensModal: 'workshop' },
  { id: 'plotnik', name: 'Дом плотника', shortDesc: 'Особняк мастера по дереву! Дрова с деревьев.', levelReq: 5, coinCost: 1180, woodCost: 26, sizeW: 3, sizeH: 2, hitsRequired: 5, materialsRequired: { planks: 3, shingles: 2 }, dailyIncome: { coins: 380, xp: 52, wood: 10 }, incomeSecClassic: 2400, sprite: 'vk/bldg_plotnik', icon: '/assets/icons/bldg_plotnik.png', perkText: 'Ежедневный запас дров' },
  { id: 'academy', name: 'Академия', shortDesc: '9 уроков мастерства и +25% опыта!', levelReq: 6, coinCost: 1450, woodCost: 28, sizeW: 3, sizeH: 2, hitsRequired: 6, materialsRequired: { bricks: 3, glass: 2, shingles: 2 }, dailyIncome: { coins: 420, xp: 75 }, incomeSecClassic: 2700, sprite: 'vk/bldg_academy', icon: '/assets/icons/bldg_academy.png', perkText: '9 уроков мастерства (+25% XP)', opensModal: 'academy' },
  { id: 'atelier', name: 'Ателье', shortDesc: 'Найм штата и гардероб костюмов!', levelReq: 5, coinCost: 980, woodCost: 20, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, glass: 2 }, dailyIncome: { coins: 340, xp: 42 }, incomeSecClassic: 2400, sprite: 'vk/bldg_atelier', icon: '/assets/vk/bldg_atelier.png', perkText: '5 специалистов и костюмы', opensModal: 'atelier' },
  { id: 'zemlya', name: 'Земельное управление', shortDesc: 'Помогает расширять границы ранчо!', levelReq: 5, coinCost: 1100, woodCost: 22, sizeW: 2, sizeH: 2, hitsRequired: 5, materialsRequired: { bricks: 2, planks: 2, nails: 2 }, dailyIncome: { coins: 350, xp: 46 }, incomeSecClassic: 2400, sprite: 'vk/bldg_zemlya', icon: '/assets/icons/bldg_zemlya.png', perkText: 'Расширение до 37×37 и 6 локаций', opensModal: 'land' },
  { id: 'ranch', name: 'Ранчо', shortDesc: 'Достижения, справочники ×2/×3 и задания!', levelReq: 6, coinCost: 1250, woodCost: 26, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { planks: 3, bricks: 2, glass: 2 }, dailyIncome: { coins: 430, xp: 52, food: 18 }, incomeSecClassic: 2400, sprite: 'bldg_ranch', icon: '/assets/orig/bldg_ranch.png', perkText: 'Хаб ранчо и справочники ×2/×3', opensModal: 'ranch' },
  { id: 'witch', name: 'Дом Ведьмы', shortDesc: 'Зелья, костюмы и мистика!', levelReq: 6, coinCost: 1400, woodCost: 30, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { bricks: 2, glass: 2, shingles: 2 }, dailyIncome: { coins: 480, xp: 60 }, incomeSecClassic: 2400, sprite: 'bldg_witch', icon: '/assets/orig/bldg_witch.png', perkText: 'Приносит редкие зелья и опыт' },
  { id: 'santahouse', name: 'Дом Деда Мороза', shortDesc: 'Волшебная Лапландия с подарками!', levelReq: 4, coinCost: 1100, woodCost: 26, sizeW: 3, sizeH: 3, hitsRequired: 5, materialsRequired: { planks: 3, glass: 2, shingles: 2 }, dailyIncome: { coins: 450, xp: 65, food: 20 }, incomeSecClassic: 2400, sprite: 'vk/bldg_santahouse', icon: '/assets/vk/bldg_santahouse.png', perkText: 'Новогодние носочки и подарки!', opensModal: 'santa' },
  { id: 'station', name: 'Вокзал', shortDesc: 'Пассажирская станция для путешествий по всем 6 локациям!', levelReq: 1, coinCost: 850, woodCost: 20, sizeW: 3, sizeH: 2, hitsRequired: 4, materialsRequired: { bricks: 2, planks: 2, glass: 1 }, dailyIncome: { coins: 220, xp: 35 }, incomeSecClassic: 2400, sprite: 'vk/bldg_station', icon: '/assets/vk/bldg_station.png', perkText: 'Экспресс во все 6 локаций', opensModal: 'train' },
  { id: 'depot', name: 'Депо', shortDesc: 'Товарное депо для отправки составов в столицу!', levelReq: 1, coinCost: 920, woodCost: 22, sizeW: 3, sizeH: 2, hitsRequired: 4, materialsRequired: { bricks: 2, planks: 2, nails: 2 }, dailyIncome: { coins: 260, xp: 38 }, incomeSecClassic: 2400, sprite: 'vk/bldg_depot', icon: '/assets/vk/bldg_depot.png', perkText: 'Загрузка и отправка поездов', opensModal: 'train' },
  { id: 'trap', name: 'Ловушка', shortDesc: 'Приманивает диких зверей Дремучего леса!', levelReq: 2, coinCost: 540, woodCost: 14, sizeW: 2, sizeH: 2, hitsRequired: 3, materialsRequired: { planks: 2, rope: 2 }, dailyIncome: { coins: 150, xp: 24 }, incomeSecClassic: 2100, sprite: 'vk/bldg_trap', icon: '/assets/vk/bldg_trap.png', perkText: 'Сертификаты стройматериалов', opensModal: 'ranger' },
  { id: 'mine', name: 'Шахта', shortDesc: 'Вход в подземелье с грибами и сокровищами!', levelReq: 2, coinCost: 780, woodCost: 20, sizeW: 2, sizeH: 2, hitsRequired: 4, materialsRequired: { planks: 2, nails: 2, rope: 1 }, dailyIncome: { coins: 240, xp: 36 }, incomeSecClassic: 2400, sprite: 'vk/bldg_mine', icon: '/assets/vk/bldg_mine.png', perkText: 'Верстак и спуск в подвал', opensModal: 'shed' },
];

export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

// Exact authentic Predator HPs from vk.ru/topic-21471361_30437162 FAQ!
export const PREDATORS: PredatorDef[] = [
  { id: 'snake', name: 'Змея', hp: 3, dangerRadius: 3.2, extraEnergy: 2, coinReward: 70, xpReward: 18, foodReward: 4, sprite: 'vk/pred_mole', trigger: 'уборка территории', collectionId: 'hunter' },
  { id: 'mole', name: 'Крот', hp: 4, dangerRadius: 3.2, extraEnergy: 2, coinReward: 85, xpReward: 20, foodReward: 5, sprite: 'vk/pred_mole', trigger: 'сбор урожая', collectionId: 'hunter' },
  { id: 'boar', name: 'Кабан', hp: 5, dangerRadius: 3.4, extraEnergy: 2, coinReward: 120, xpReward: 28, foodReward: 8, sprite: 'vk/pred_boar', trigger: 'рубка дубов', collectionId: 'hunter' },
  { id: 'wolf', name: 'Волк', hp: 5, dangerRadius: 3.5, extraEnergy: 2, coinReward: 150, xpReward: 34, foodReward: 10, sprite: 'vk/pred_boar', trigger: 'кормление скота', collectionId: 'hunter' },
  { id: 'bear', name: 'Медведь', hp: 6, dangerRadius: 3.8, extraEnergy: 3, coinReward: 240, xpReward: 50, foodReward: 15, sprite: 'vk/pred_bison', trigger: 'рубка сосен и елей', collectionId: 'hunter' },
  { id: 'bandit_scout', name: 'Разбойник', hp: 5, dangerRadius: 3.4, extraEnergy: 2, coinReward: 220, xpReward: 48, foodReward: 6, sprite: 'vk/bandit_1', trigger: 'подземелье', collectionId: 'hunter' },
  { id: 'bandit_boss', name: 'Главарь банды', hp: 7, dangerRadius: 4.0, extraEnergy: 3, coinReward: 420, xpReward: 85, foodReward: 12, sprite: 'vk/bandit_2', trigger: 'подземелье', collectionId: 'hunter' },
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
  { id: 'xmas_lamp', name: 'Новогодний фонарь', levelReq: 1, coinCost: 140, sizeW: 1, sizeH: 1, xpBonus: 22, category: 'winter', seasonTag: 'winter', sprite: 'vk/deco_snow_lamp' },
  { id: 'ice_heart', name: 'Ледяное сердце', levelReq: 1, coinCost: 280, sizeW: 1, sizeH: 1, xpBonus: 40, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_heart' },
  { id: 'ice_fountain', name: 'Ледяная арка', levelReq: 2, coinCost: 360, sizeW: 2, sizeH: 1, xpBonus: 55, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_fountain' },
  { id: 'ice_penguin', name: 'Пингвин на льдине', levelReq: 1, coinCost: 210, sizeW: 1, sizeH: 1, xpBonus: 30, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_penguin' },
  { id: 'ice_seal', name: 'Тюлень на льдине', levelReq: 2, coinCost: 240, sizeW: 1, sizeH: 1, xpBonus: 32, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_snowflake' },
  { id: 'ice_cat', name: 'Ледяной кот', levelReq: 2, coinCost: 290, sizeW: 1, sizeH: 1, xpBonus: 42, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_cat' },
  { id: 'ice_bear', name: 'Полярный мишка', levelReq: 2, coinCost: 390, sizeW: 1, sizeH: 1, xpBonus: 55, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_bear_cub' },
  { id: 'ice_castle', name: 'Ледяной замок', levelReq: 2, coinCost: 480, sizeW: 2, sizeH: 2, xpBonus: 65, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_castle' },
  { id: 'ice_snowman', name: 'Снеговик', levelReq: 1, coinCost: 190, sizeW: 1, sizeH: 1, xpBonus: 28, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_snowman' },
  { id: 'ice_igloo', name: 'Иглу', levelReq: 2, coinCost: 320, sizeW: 1, sizeH: 1, xpBonus: 38, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_igloo' },
  { id: 'ice_arch', name: 'Новогодняя арка', levelReq: 1, coinCost: 260, sizeW: 2, sizeH: 1, xpBonus: 42, category: 'winter', seasonTag: 'winter', sprite: 'vk/ice_arch' },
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
  pine: { name: 'Дикая сосна', hp: 3, wood: 4, coin: 12, xp: 6, predator: 'bear', sprite: 'vk/obs_wild_pine' },
  oak: { name: 'Старый лес', hp: 4, wood: 6, coin: 18, xp: 9, predator: 'boar', sprite: 'vk/obs_wild_oak' },
  rock: { name: 'Валун', hp: 3, wood: 0, coin: 22, xp: 8, predator: 'snake', sprite: 'vk/obs_rock_clean' },
  stump: { name: 'Пень', hp: 2, wood: 3, coin: 8, xp: 5, predator: 'boar', sprite: 'vk/obs_rock_clean' },
  grass: { name: 'Трава', hp: 1, wood: 0, coin: 5, xp: 3, predator: 'snake', sprite: 'vk/crop_flax_s4' },
  flowers: { name: 'Полевые цветы', hp: 1, wood: 0, coin: 6, xp: 3, sprite: 'vk/crop_flowers_s4' },
  mushroom: { name: 'Мухомор', hp: 1, wood: 0, coin: 9, xp: 4, sprite: 'vk/obs_wild_mushroom' },
  cactus: { name: 'Кактус', hp: 2, wood: 0, coin: 14, xp: 5, predator: 'snake', sprite: 'vk/obs_cactus_clean' },
  berry: { name: 'Куст морошки', hp: 2, wood: 1, coin: 10, xp: 5, sprite: 'vk/obs_wild_berry' },
};

export const EXPANSIONS = [
  { tier: 1, size: 22, name: 'Восточный луг (22×22)', coinCost: 950, woodCost: 25, levelReq: 2, buckCost: 0 },
  { tier: 2, size: 25, name: 'Сосновый бор (25×25)', coinCost: 2200, woodCost: 50, levelReq: 4, buckCost: 0 },
  { tier: 3, size: 29, name: 'Речная долина (29×29)', coinCost: 4200, woodCost: 85, levelReq: 7, buckCost: 0 },
  { tier: 4, size: 33, name: 'Золотые поля (33×33)', coinCost: 7500, woodCost: 130, levelReq: 10, buckCost: 0 },
  { tier: 5, size: 37, name: 'Дикие прерии (37×37)', coinCost: 12000, woodCost: 190, levelReq: 14, buckCost: 0 },
];

export const WORLD_LOCATIONS: Array<{
  id: 'main' | 'butterflies' | 'cellar' | 'forest' | 'suburb' | 'north';
  name: string;
  desc: string;
  preview: string;
  bgColor: string;
}> = [
  { id: 'main', name: 'Основное ранчо', desc: 'Главный двор, железная дорога, Вокзал, Депо, Рынок и сад.', preview: '/assets/vk/bldg_ambar.png', bgColor: '#dff2bf' },
  { id: 'butterflies', name: 'Долина бабочек', desc: 'Цветущий луг с редкими бабочками для ловли и коллекций!', preview: '/assets/orig/butterfly_pink.png', bgColor: '#eaf8c8' },
  { id: 'cellar', name: 'Подвал (Подземелье)', desc: 'Разбойники, сундук с серебром и выращивание светящихся грибов!', preview: '/assets/vk/mush_glow.png', bgColor: '#403833' },
  { id: 'forest', name: 'Дремучий лес', desc: 'Дом лесничего, Ловушка для зверей, густые ели, кабаны и волки.', preview: '/assets/vk/bldg_ranger.png', bgColor: '#bdd9ad' },
  { id: 'suburb', name: 'Пригород', desc: 'Уютная аллея: Семейный дом, Ателье и Земельное управление.', preview: '/assets/vk/bldg_atelier.png', bgColor: '#e9e4cd' },
  { id: 'north', name: 'Северные Земли', desc: 'Лапландия, Дом Деда Мороза, ледяные скульптуры и альпака.', preview: '/assets/vk/bldg_santahouse.png', bgColor: '#dff0fa' },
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

// EXACT Official Cumulative XP Table from vk.ru/topic-21471361_30722589!
const EXACT_CUM_XP: number[] = [
  0, 0, 50, 80, 160, 320, 800, 1400, 2200, 3000, 3800,
  4800, 5800, 7000, 8400, 10000, 12000, 15000, 18000, 22000, 26000,
  32000, 40000, 48000, 56200, 64400, 72600, 80800, 89000, 97200, 105400,
  113600, 122000, 132000, 142000, 152000, 162000, 172000, 182000, 192000, 204000,
  217000, 230000, 244000, 259000, 275000, 292000, 310000, 329000, 350000, 372000,
  396000, 422000, 450000, 480000, 510000, 540000, 570000, 600000, 630000, 660000,
  690000, 720000, 750000, 780000, 810000, 840000, 870000, 900000, 930000, 960000,
  990000, 1020000, 1050000, 1080000, 1110000, 1140000, 1170000, 1200000, 1230000, 1260000,
  1290000, 1320000, 1360000, 1400000, 1450000, 1500000, 1550000, 1600000, 1650000, 1700000,
  1800000, 1900000, 2000000, 2100000, 2200000, 2400000, 2600000, 2800000, 3000000, 3200000,
];

export function xpForNextLevel(level: number): number {
  const L = Math.max(1, Math.floor(level));
  if (L < 100) return Math.max(30, EXACT_CUM_XP[L + 1] - EXACT_CUM_XP[L]);
  return 200042 + (L - 100) * 42;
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
