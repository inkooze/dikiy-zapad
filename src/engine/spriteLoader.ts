// Preloads ALL REAL extracted VK Album sprites + verified clean original UI/legacy sprites!

const VK_CROPS = [
  'clover', 'tomato', 'pumpkin', 'tulip', 'potato', 'cranberry', 'flax', 'rose',
  'pineapple', 'grape', 'corn', 'cabbage', 'sunflower', 'wheat', 'carrot',
  'strawberry', 'cotton', 'watermelon', 'flowers',
];

const VK_ANIMALS = [
  'chicken', 'turkey', 'peacock', 'goat', 'sheep', 'goose', 'rabbit', 'pig',
  'duck', 'cow', 'bull', 'alpaca', 'horse',
];

const VK_TREES = [
  'cherry', 'apple', 'pear', 'peach', 'apricot', 'orange', 'walnut', 'plum', 'lemon',
];

const VK_BUILDINGS = [
  'ambar', 'magazin', 'lachuga', 'pochta', 'rynok', 'fishpond', 'taverna',
  'sheriff', 'zooshop', 'tir', 'pekarnya', 'sheepfarm', 'saray', 'kuznitsa',
  'plotnik', 'povozka', 'greenhouse', 'beekeeper', 'academy', 'atelier', 'zemlya',
  'ranger', 'workshop',
];

const VK_SKINS = [
  'ambar_classic', 'ambar_yellow', 'ambar_log',
  'lachuga_wood', 'lachuga_modern', 'lachuga_brick',
  'magazin_classic', 'magazin_green', 'magazin_red',
  'povozka_mint', 'povozka_old',
];

const VK_MISC = [
  'bldg_scaffolding', 'pred_mole', 'pred_boar', 'pred_bison', 'grass_tile',
  'avatar_cowgirl_vk', 'avatar_cowboy_clean',
  'obs_wild_pine', 'obs_wild_pine_alt', 'obs_wild_pine_snow', 'obs_wild_oak', 'obs_wild_berry', 'obs_wild_mushroom',
  'obs_cactus_clean', 'obs_rock_clean',
  'bldg_santahouse', 'bldg_station', 'bldg_depot', 'bldg_mine', 'bldg_trap', 'train_loco',
  'ice_heart', 'ice_fountain', 'ice_cat', 'ice_penguin', 'ice_castle', 'ice_snowflake',
  'ice_snowman', 'ice_igloo', 'ice_fortress', 'ice_bear_cub', 'ice_arch', 'deco_snow_lamp',
  'bandit_1', 'bandit_2', 'chest_silver', 'mush_glow',
];

// Verified clean legacy sprites from public/assets/orig/
export const ORIGINAL_SPRITES = [
  'bldg_house', 'bldg_ranch', 'bldg_witch', 'bldg_santahouse',
  'deco_scales', 'deco_well', 'deco_lamp', 'deco_bluetree', 'deco_bench',
  'deco_flowerbed', 'deco_arch', 'deco_scarecrow', 'deco_2011', 'deco_haybale',
  'deco_xmas_lamp', 'deco_gingerbread', 'tile_cobble',
  'obs_fern', 'obs_mushroom', 'obs_cactus', 'obs_rock', 'obs_oak', 'obs_berry', 'obs_pine_winter',
  'statue_dog', 'statue_cat', 'statue_bird', 'statue_fish', 'statue_trader', 'statue_farmer', 'statue_hunter',
  'ice_heart', 'ice_fountain', 'ice_penguin', 'ice_seal', 'ice_bear', 'ice_cat',
  'pred_wolf', 'avatar_cowboy', 'drop_coins',
  'rail_segment', 'butterfly_pink', 'butterfly_red',
] as const;

export const ORIGINAL_UI = [
  'splash_hd.jpg', 'splash_official.jpg', 'roadmap_bg.png',
  'portrait_masha_summer.png', 'portrait_masha_winter.png', 'portrait_cowboy.png',
  'logo_summer.png', 'logo_winter.png',
  'hud_bucks.png', 'hud_coins.png', 'hud_wood.png', 'hud_food.png', 'hud_energy.png', 'hud_star.png',
  'ui_book.png', 'ui_kvartal.png', 'ui_cup.png', 'ui_poker.png', 'ui_gear.png',
  'ui_cursor.png', 'ui_cross.png', 'ui_shop.png', 'ui_storage.png',
  'ui_masha_card.png', 'ui_add_neighbor.png',
  'potion_luck.png', 'potion_honey.png', 'potion_bear.png',
  'potion_firewater.png', 'potion_bull.png', 'potion_lightning.png',
] as const;

const loadedImages = new Map<string, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

export function getLoadedSprite(key: string): HTMLImageElement | null {
  const img = loadedImages.get(key);
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}

function loadOne(key: string, src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      loadedImages.set(key, img);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = src;
  });
}

export function preloadGameAssets(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  preloadPromise = (async () => {
    const tasks: Promise<void>[] = [];

    // 1. VK extracted crops (all 4 stages)
    for (const id of VK_CROPS) {
      for (let s = 1; s <= 4; s++) {
        tasks.push(loadOne(`vk/crop_${id}_s${s}`, `/assets/vk/crop_${id}_s${s}.png`));
      }
    }
    // 2. VK extracted animals (all 4 stages)
    for (const id of VK_ANIMALS) {
      for (let s = 1; s <= 4; s++) {
        tasks.push(loadOne(`vk/ani_${id}_s${s}`, `/assets/vk/ani_${id}_s${s}.png`));
      }
    }
    // 3. VK extracted fruit trees (all 4 stages)
    for (const id of VK_TREES) {
      for (let s = 1; s <= 4; s++) {
        tasks.push(loadOne(`vk/tree_${id}_s${s}`, `/assets/vk/tree_${id}_s${s}.png`));
      }
    }
    // 4. VK extracted isolated buildings + scaffolding + mole + boar + grass + cowgirl
    for (const id of VK_BUILDINGS) {
      tasks.push(loadOne(`vk/bldg_${id}`, `/assets/vk/bldg_${id}.png`));
    }
    for (const name of VK_MISC) {
      tasks.push(loadOne(`vk/${name}`, `/assets/vk/${name}.png`));
    }
    for (const skin of VK_SKINS) {
      tasks.push(loadOne(`vk/skins/${skin}`, `/assets/vk/skins/${skin}.png`));
    }
    // 5. Verified clean legacy sprites
    for (const key of ORIGINAL_SPRITES) {
      tasks.push(loadOne(key, `/assets/orig/${key}.png`));
    }
    // 6. UI sprites
    for (const file of ORIGINAL_UI) {
      const key = `ui/${file.replace(/\.(png|jpg)$/i, '')}`;
      tasks.push(loadOne(key, `/assets/ui/${file}`));
    }

    await Promise.all(tasks);
  })();
  return preloadPromise;
}
