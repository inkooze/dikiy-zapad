// Calibrated isometric display sizes for Social Quantum's 2010 «Дикий Запад» (TILE_W = 86, TILE_H = 43)

export interface SpriteDrawSpec {
  width?: number;
  height?: number;
  footY: number; // px below iso center where bottom of sprite rests
}

export const BUILDING_DRAW_SPECS: Record<string, SpriteDrawSpec> = {
  ambar: { width: 232, footY: 64 },
  lachuga: { width: 158, footY: 46 },
  house: { width: 232, footY: 62 },
  magazin: { width: 172, footY: 48 },
  pochta: { width: 168, footY: 46 },
  market: { width: 178, footY: 48 },
  pond: { width: 244, footY: 54 },
  sheriff: { width: 178, footY: 48 },
  zooshop: { width: 174, footY: 48 },
  tir: { width: 184, footY: 50 },
  taverna: { width: 224, footY: 54 },
  sheepfarm: { width: 168, footY: 46 },
  pekarnya: { width: 176, footY: 48 },
  saray: { width: 152, footY: 46 },
  povozka: { width: 152, footY: 44 },
  greenhouse: { width: 224, footY: 54 },
  beekeeper: { width: 178, footY: 48 },
  kuznitsa: { width: 176, footY: 48 },
  plotnik: { width: 220, footY: 54 },
  academy: { width: 226, footY: 54 },
  atelier: { width: 174, footY: 48 },
  workshop: { width: 176, footY: 48 },
  ranger: { width: 184, footY: 50 },
  zemlya: { width: 172, footY: 48 },
  ranch: { width: 235, footY: 62 },
  witch: { width: 228, footY: 60 },
  santahouse: { width: 235, footY: 62 },
  station: { width: 230, footY: 56 },
  depot: { width: 224, footY: 54 },
  trap: { width: 146, footY: 44 },
  mine: { width: 162, footY: 48 },
};

export const ANIMAL_HEIGHTS: Record<string, number> = {
  chicken: 42,
  turkey: 46,
  peacock: 50,
  duck: 42,
  goose: 48,
  rabbit: 38,
  goat: 54,
  sheep: 54,
  pig: 52,
  alpaca: 66,
  cow: 66,
  bull: 72,
  horse: 76,
};

export const TREE_HEIGHTS: Record<string, number> = {
  cherry: 108,
  apple: 112,
  pear: 112,
  peach: 108,
  apricot: 110,
  orange: 114,
  walnut: 118,
  plum: 110,
  lemon: 110,
};

export const PREDATOR_HEIGHTS: Record<string, number> = {
  mole: 46,
  snake: 48,
  boar: 60,
  wolf: 66,
  bear: 80,
  bandit_scout: 78,
  bandit_boss: 88,
};
