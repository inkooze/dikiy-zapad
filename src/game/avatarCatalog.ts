import type { AvatarAppearance, AvatarGender } from './types';

export const SKIN_TONES = [
  { id: 'fair', name: 'Светлая', color: '#f9dcc4' },
  { id: 'peach', name: 'Персик', color: '#f3caa2' },
  { id: 'warm', name: 'Тёплая', color: '#e6b280' },
  { id: 'tan', name: 'Загар', color: '#cf935c' },
  { id: 'dark', name: 'Смуглая', color: '#9f643c' },
] as const;

export const HAIR_COLORS = [
  { id: 'blonde', name: 'Блонд', color: '#e8c86a' },
  { id: 'platinum', name: 'Платина', color: '#f0e5c8' },
  { id: 'ginger', name: 'Рыжий', color: '#c85c28' },
  { id: 'auburn', name: 'Каштан', color: '#8f4722' },
  { id: 'chestnut', name: 'Русый', color: '#6b4226' },
  { id: 'dark', name: 'Тёмный', color: '#3b2416' },
  { id: 'black', name: 'Чёрный', color: '#1f1a18' },
  { id: 'silver', name: 'Седой', color: '#a8adb5' },
] as const;

export const EYE_COLORS = [
  { id: 'green', name: 'Зелёные', color: '#3a9c46' },
  { id: 'blue', name: 'Голубые', color: '#3886c9' },
  { id: 'hazel', name: 'Ореховые', color: '#8c6930' },
  { id: 'brown', name: 'Карие', color: '#5c381c' },
  { id: 'grey', name: 'Серые', color: '#6f7b87' },
  { id: 'amber', name: 'Янтарные', color: '#c48622' },
] as const;

export const CLOTH_COLORS = [
  { id: 'navy', name: 'Синий', color: '#2b4d82' },
  { id: 'crimson', name: 'Бордо', color: '#a32828' },
  { id: 'pink', name: 'Розовый', color: '#d44c80' },
  { id: 'olive', name: 'Олива', color: '#5c6e3b' },
  { id: 'tan', name: 'Песок', color: '#c9a66b' },
  { id: 'brown', name: 'Кожа', color: '#7a4522' },
  { id: 'white', name: 'Белый', color: '#e6e0d2' },
  { id: 'charcoal', name: 'Графит', color: '#383b40' },
] as const;

export interface CostumePreset {
  id: string;
  name: string;
  gender: AvatarGender;
  patch: Partial<AvatarAppearance>;
}

export const COSTUME_PRESETS: CostumePreset[] = [
  {
    id: 'farmer',
    name: 'Фермер',
    gender: 'cowboy',
    patch: { hat: 'straw', top: 'plaid', topColor: '#6f92c9', bottom: 'jeans', bottomColor: '#2d4d82', shoes: 'cowboy_boots' },
  },
  {
    id: 'cowboy',
    name: 'Ковбой',
    gender: 'cowboy',
    patch: { hat: 'cowboy', top: 'cowboy_vest', topColor: '#2b4d82', bottom: 'chaps', bottomColor: '#8c4c24', shoes: 'cowboy_boots' },
  },
  {
    id: 'safari',
    name: 'Сафари',
    gender: 'cowboy',
    patch: { hat: 'safari', top: 'safari', topColor: '#d4a64a', bottom: 'khaki', bottomColor: '#b58d3d', shoes: 'laced' },
  },
  {
    id: 'military',
    name: 'Военный',
    gender: 'cowboy',
    patch: { hat: 'bandana', top: 'sheriff_coat', topColor: '#3d5232', bottom: 'khaki', bottomColor: '#304028', shoes: 'black_boots' },
  },
  {
    id: 'landowner',
    name: 'Землевладелец',
    gender: 'cowboy',
    patch: { hat: 'none', top: 'overalls', topColor: '#7eb2c9', bottom: 'overalls_pants', bottomColor: '#8a8540', shoes: 'clogs' },
  },
  {
    id: 'scot',
    name: 'Шотландец',
    gender: 'cowboy',
    patch: { hat: 'none', top: 'plaid', topColor: '#e6e0d2', bottom: 'chaps', bottomColor: '#5c3c24', shoes: 'laced' },
  },
  {
    id: 'masha',
    name: 'Леди Запада',
    gender: 'cowgirl',
    patch: { hat: 'masha_blue', hairStyle: 'braid', hairColor: '#e8c86a', top: 'pink_bodice', topColor: '#d44c80', bottom: 'skirt', bottomColor: '#d44c80', shoes: 'black_boots' },
  },
  {
    id: 'northern',
    name: 'Северянин',
    gender: 'cowgirl',
    patch: { hat: 'ushanka', top: 'winter_fur', topColor: '#e6e0d2', bottom: 'winter_pants', bottomColor: '#5a6875', shoes: 'fur_boots' },
  },
];

export const HAIR_OPTIONS: Array<{ id: AvatarAppearance['hairStyle']; name: string }> = [
  { id: 'short_parted', name: 'Классика' },
  { id: 'spiky', name: 'Ирокез' },
  { id: 'tousled', name: 'Вихор' },
  { id: 'bangs', name: 'С чёлкой' },
  { id: 'braid', name: 'Коса' },
  { id: 'pigtails', name: 'Хвостики' },
  { id: 'bob', name: 'Каре' },
  { id: 'ponytail', name: 'Конский хвост' },
  { id: 'slick', name: 'Зачёс' },
  { id: 'wavy', name: 'Волнистые' },
];

export const HAT_OPTIONS: Array<{ id: AvatarAppearance['hat']; name: string }> = [
  { id: 'none', name: 'Без шляпы' },
  { id: 'cowboy', name: 'Ковбойка' },
  { id: 'sheriff', name: 'Шериф' },
  { id: 'masha_blue', name: 'Широкополая' },
  { id: 'straw', name: 'Соломенная' },
  { id: 'safari', name: 'Сафари' },
  { id: 'ushanka', name: 'Ушанка' },
  { id: 'bandana', name: 'Бандана' },
  { id: 'aviator', name: 'Авиатор' },
];

export const EYE_OPTIONS: Array<{ id: AvatarAppearance['eyes']; name: string }> = [
  { id: 'classic', name: 'Обычные' },
  { id: 'big', name: 'Большие' },
  { id: 'happy', name: 'Весёлые' },
  { id: 'sharp', name: 'Строгие' },
  { id: 'wink', name: 'Подмиг' },
  { id: 'sleepy', name: 'Спокойные' },
];

export const BROW_OPTIONS: Array<{ id: AvatarAppearance['brows']; name: string }> = [
  { id: 'classic', name: 'Обычные' },
  { id: 'thick', name: 'Густые' },
  { id: 'arched', name: 'Дугой' },
  { id: 'cheerful', name: 'Весёлые' },
  { id: 'serious', name: 'Хмурые' },
];

export const NOSE_OPTIONS: Array<{ id: AvatarAppearance['nose']; name: string }> = [
  { id: 'classic', name: 'Классика' },
  { id: 'button', name: 'Кнопкой' },
  { id: 'rounded', name: 'Круглый' },
  { id: 'sharp', name: 'Острый' },
];

export const MOUTH_OPTIONS: Array<{ id: AvatarAppearance['mouth']; name: string }> = [
  { id: 'grin', name: 'Широкая улыбка' },
  { id: 'smile', name: 'Тёплая улыбка' },
  { id: 'smirk', name: 'Ухмылка' },
  { id: 'laugh', name: 'Смех' },
  { id: 'calm', name: 'Спокойный' },
  { id: 'surprised', name: 'Удивлённый' },
];

export const EAR_OPTIONS: Array<{ id: AvatarAppearance['ears']; name: string }> = [
  { id: 'classic', name: 'Обычные' },
  { id: 'small', name: 'Маленькие' },
  { id: 'earrings', name: 'С серьгами' },
];

export const FACIAL_HAIR_OPTIONS: Array<{ id: AvatarAppearance['facialHair']; name: string }> = [
  { id: 'none', name: 'Нет' },
  { id: 'mustache', name: 'Усы' },
  { id: 'handlebar', name: 'Пышные усы' },
  { id: 'goatee', name: 'Эспаньолка' },
  { id: 'beard', name: 'Борода' },
  { id: 'stubble', name: 'Щетина' },
];

export const TOP_OPTIONS: Array<{ id: AvatarAppearance['top']; name: string }> = [
  { id: 'cowboy_vest', name: 'Жилет и платок' },
  { id: 'plaid', name: 'Клетчатая рубашка' },
  { id: 'pink_bodice', name: 'Корсаж' },
  { id: 'overalls', name: 'Комбинезон' },
  { id: 'safari', name: 'Сафари-туника' },
  { id: 'sheriff_coat', name: 'Мундир шерифа' },
  { id: 'winter_fur', name: 'Шуба' },
];

export const BOTTOM_OPTIONS: Array<{ id: AvatarAppearance['bottom']; name: string }> = [
  { id: 'jeans', name: 'Джинсы' },
  { id: 'chaps', name: 'Чапы' },
  { id: 'skirt', name: 'Юбка с оборкой' },
  { id: 'overalls_pants', name: 'Брюки' },
  { id: 'khaki', name: 'Хаки' },
  { id: 'winter_pants', name: 'Тёплые штаны' },
];

export const SHOE_OPTIONS: Array<{ id: AvatarAppearance['shoes']; name: string }> = [
  { id: 'cowboy_boots', name: 'Сапоги ковбоя' },
  { id: 'black_boots', name: 'Чёрные сапоги' },
  { id: 'clogs', name: 'Фермерские' },
  { id: 'laced', name: 'Ботинки' },
  { id: 'fur_boots', name: 'Унты' },
];

export function createDefaultAvatar(gender: AvatarGender = 'cowboy'): AvatarAppearance {
  if (gender === 'cowgirl') {
    return {
      gender: 'cowgirl',
      skinTone: '#f9dcc4',
      faceShape: 'round',
      hairStyle: 'braid',
      hairColor: '#e8c86a',
      hat: 'masha_blue',
      eyes: 'big',
      eyeColor: '#3a9c46',
      brows: 'arched',
      nose: 'button',
      mouth: 'grin',
      ears: 'earrings',
      facialHair: 'none',
      top: 'pink_bodice',
      topColor: '#d44c80',
      bottom: 'skirt',
      bottomColor: '#d44c80',
      shoes: 'black_boots',
    };
  }
  return {
    gender: 'cowboy',
    skinTone: '#f3caa2',
    faceShape: 'round',
    hairStyle: 'short_parted',
    hairColor: '#e8c86a',
    hat: 'cowboy',
    eyes: 'classic',
    eyeColor: '#3a9c46',
    brows: 'thick',
    nose: 'classic',
    mouth: 'grin',
    ears: 'classic',
    facialHair: 'none',
    top: 'cowboy_vest',
    topColor: '#2b4d82',
    bottom: 'chaps',
    bottomColor: '#8c4c24',
    shoes: 'cowboy_boots',
  };
}

export function randomizeAvatar(gender: AvatarGender): AvatarAppearance {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const base = createDefaultAvatar(gender);
  return {
    ...base,
    gender,
    skinTone: pick(SKIN_TONES).color,
    faceShape: pick(['round', 'oval', 'square'] as const),
    hairStyle: pick(
      gender === 'cowgirl'
        ? (['braid', 'pigtails', 'bob', 'ponytail', 'wavy', 'bangs'] as const)
        : (['short_parted', 'spiky', 'tousled', 'slick', 'wavy', 'bangs'] as const)
    ),
    hairColor: pick(HAIR_COLORS).color,
    hat: pick(HAT_OPTIONS).id,
    eyes: pick(EYE_OPTIONS).id,
    eyeColor: pick(EYE_COLORS).color,
    brows: pick(BROW_OPTIONS).id,
    nose: pick(NOSE_OPTIONS).id,
    mouth: pick(MOUTH_OPTIONS).id,
    ears: pick(EAR_OPTIONS).id,
    facialHair: gender === 'cowgirl' ? 'none' : pick(FACIAL_HAIR_OPTIONS).id,
    top: pick(TOP_OPTIONS).id,
    topColor: pick(CLOTH_COLORS).color,
    bottom: pick(BOTTOM_OPTIONS).id,
    bottomColor: pick(CLOTH_COLORS).color,
    shoes: pick(SHOE_OPTIONS).id,
  };
}

export const BANDIT_SCOUT_AVATAR: AvatarAppearance = {
  gender: 'cowboy',
  skinTone: '#e6be98',
  faceShape: 'square',
  hairStyle: 'short_parted',
  hairColor: '#3a2618',
  hat: 'sheriff',
  eyes: 'sharp',
  eyeColor: '#2e2218',
  brows: 'serious',
  nose: 'classic',
  mouth: 'smirk',
  ears: 'classic',
  facialHair: 'goatee',
  top: 'cowboy_vest',
  topColor: '#264463',
  bottom: 'jeans',
  bottomColor: '#28303b',
  shoes: 'black_boots',
};

export const BANDIT_BOSS_AVATAR: AvatarAppearance = {
  gender: 'cowboy',
  skinTone: '#d4d8de',
  faceShape: 'square',
  hairStyle: 'slick',
  hairColor: '#2a2d33',
  hat: 'sheriff',
  eyes: 'sharp',
  eyeColor: '#1f2329',
  brows: 'serious',
  nose: 'sharp',
  mouth: 'calm',
  ears: 'classic',
  facialHair: 'beard',
  top: 'sheriff_coat',
  topColor: '#30343b',
  bottom: 'chaps',
  bottomColor: '#26292e',
  shoes: 'black_boots',
};
