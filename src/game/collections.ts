import type { CollectionDef } from './types';

export const COLLECTIONS: CollectionDef[] = [
  {
    id: 'lumberjack',
    name: 'Дровосек',
    icon: '🪓',
    sourceHint: 'Выпадает при рубке деревьев и пней',
    items: [
      { id: 'col_axe', name: 'Топорик', icon: '🪓' },
      { id: 'col_saw', name: 'Пила', icon: '🪚' },
      { id: 'col_resin', name: 'Смола', icon: '🍯' },
      { id: 'col_cone', name: 'Шишка', icon: '🌲' },
      { id: 'col_acorn', name: 'Жёлудь', icon: '🌰' },
    ],
    reward: { coins: 350, xp: 65, wood: 15, materialId: 'planks', materialQty: 2 },
  },
  {
    id: 'harvest',
    name: 'Богатый урожай',
    icon: '🧺',
    sourceHint: 'Выпадает при сборе овощей и злаков',
    items: [
      { id: 'col_sickle', name: 'Серп', icon: '🌙' },
      { id: 'col_basket', name: 'Корзина', icon: '🧺' },
      { id: 'col_seedbag', name: 'Мешок семян', icon: '🌾' },
      { id: 'col_ribbon', name: 'Лента ярмарки', icon: '🎗️' },
      { id: 'col_jam', name: 'Варенье', icon: '🫙' },
    ],
    reward: { coins: 400, xp: 80, food: 25, materialId: 'nails', materialQty: 2 },
  },
  {
    id: 'herdsman',
    name: 'Скотовод',
    icon: '🔔',
    sourceHint: 'Выпадает при кормлении животных',
    items: [
      { id: 'col_bell', name: 'Колокольчик', icon: '🔔' },
      { id: 'col_brush', name: 'Щётка', icon: '🧹' },
      { id: 'col_horseshoe', name: 'Подкова', icon: '🧲' },
      { id: 'col_yarn', name: 'Клубок шерсти', icon: '🧶' },
      { id: 'col_milkcan', name: 'Бидон', icon: '🥛' },
    ],
    reward: { coins: 500, xp: 95, energy: 15, materialId: 'rope', materialQty: 2 },
  },
  {
    id: 'hunter',
    name: 'Охотник',
    icon: '🐺',
    sourceHint: 'Выпадает при изгнании хищников',
    items: [
      { id: 'col_fang', name: 'Волчий клык', icon: '🦷' },
      { id: 'col_claw', name: 'Коготь', icon: '🐾' },
      { id: 'col_lantern', name: 'Фонарь горняка', icon: '🏮' },
      { id: 'col_feather', name: 'Перо орла', icon: '🪶' },
      { id: 'col_compass', name: 'Компас', icon: '🧭' },
    ],
    reward: { coins: 650, xp: 120, bucks: 1, materialId: 'bricks', materialQty: 2 },
  },
  {
    id: 'marksman',
    name: 'Меткий стрелок',
    icon: '🎯',
    sourceHint: 'Выпадает в мини-игре «Тир»',
    items: [
      { id: 'col_dart', name: 'Дартс', icon: '🎯' },
      { id: 'col_badge', name: 'Значок', icon: '⭐' },
      { id: 'col_boots', name: 'Ковбойские сапоги', icon: '👢' },
      { id: 'col_bandana', name: 'Бандана', icon: '🧣' },
      { id: 'col_seal', name: 'Сургучная печать', icon: '💮' },
    ],
    reward: { coins: 550, xp: 110, energy: 12, materialId: 'glass', materialQty: 2 },
  },
  {
    id: 'fisher',
    name: 'Речной улов',
    icon: '🎣',
    sourceHint: 'Выпадает на рыбалке у Пруда',
    items: [
      { id: 'col_hook', name: 'Крючок', icon: '🪝' },
      { id: 'col_float', name: 'Поплавок', icon: '🔴' },
      { id: 'col_shell', name: 'Ракушка', icon: '🐚' },
      { id: 'col_pearl', name: 'Жемчужина', icon: '🦪' },
      { id: 'col_lily', name: 'Кувшинка', icon: '🪷' },
    ],
    reward: { coins: 500, xp: 100, food: 35, materialId: 'shingles', materialQty: 2 },
  },
  {
    id: 'mail',
    name: 'Почтовая служба',
    icon: '✉️',
    sourceHint: 'Выпадает при сборе зданий и помощи соседям',
    items: [
      { id: 'col_stamp', name: 'Марка', icon: '📮' },
      { id: 'col_letter', name: 'Письмо', icon: '✉️' },
      { id: 'col_quill', name: 'Перо писаря', icon: '✒️' },
      { id: 'col_wax', name: 'Сургуч', icon: '🔴' },
      { id: 'col_bag', name: 'Сумка почтальона', icon: '👜' },
    ],
    reward: { coins: 600, xp: 110, bucks: 1, energy: 10 },
  },
  {
    id: 'winter',
    name: 'Зимние сказки',
    icon: '❄️',
    sourceHint: 'Выпадает зимой при расчистке и урожае',
    items: [
      { id: 'col_snowflake', name: 'Снежинка', icon: '❄️' },
      { id: 'col_mitten', name: 'Варежка', icon: '🧤' },
      { id: 'col_icicle', name: 'Сосулька', icon: '🧊' },
      { id: 'col_bell_w', name: 'Бубенчик', icon: '🎄' },
      { id: 'col_cookie', name: 'Пряник', icon: '🍪' },
    ],
    reward: { coins: 750, xp: 140, bucks: 1, food: 30 },
  },
];

export const ALL_COLLECTION_ITEMS = COLLECTIONS.flatMap((c) =>
  c.items.map((item) => ({ ...item, collectionId: c.id, collectionName: c.name }))
);

export function getCollectionItemById(id: string) {
  return ALL_COLLECTION_ITEMS.find((i) => i.id === id);
}

export function getCollectionById(id: string) {
  return COLLECTIONS.find((c) => c.id === id);
}
