import type { NeighborProfile, WorldEntity } from './types';

function b(id: string, kind: string, x: number, y: number, w: number, h: number): WorldEntity {
  return { id, type: 'building', kind, x, y, sizeW: w, sizeH: h, constructed: true, hitsDone: 5, hitsRequired: 5, materialsAdded: {} };
}
function d(id: string, kind: string, x: number, y: number, w = 1, h = 1): WorldEntity {
  return { id, type: 'decoration', kind, x, y, sizeW: w, sizeH: h };
}
function p(id: string, x: number, y: number, cropId: string, ripe = true): WorldEntity {
  return {
    id,
    type: 'plot',
    kind: 'plot',
    x,
    y,
    sizeW: 1,
    sizeH: 1,
    cropId,
    plantedAt: ripe ? Date.now() - 86400_000 : Date.now(),
    withered: false,
  };
}
function a(id: string, kind: string, x: number, y: number, ready = true): WorldEntity {
  return {
    id,
    type: 'animal',
    kind,
    x,
    y,
    sizeW: 1,
    sizeH: 1,
    stage: 'adult',
    fedCount: 5,
    lastFedAt: ready ? Date.now() - 86400_000 : Date.now(),
    readyAt: ready ? Date.now() - 1000 : Date.now() + 60_000,
    needsFeed: ready,
  };
}
function o(id: string, kind: string, x: number, y: number, hp = 3): WorldEntity {
  return { id, type: 'obstacle', kind, x, y, sizeW: 1, sizeH: 1, hp, maxHp: hp };
}

export function buildNpcNeighbors(): NeighborProfile[] {
  const mashaEntities: WorldEntity[] = [
    b('m_house', 'house', 3, 2, 3, 3),
    b('m_barn', 'ambar', 7, 2, 3, 3),
    b('m_market', 'market', 11, 3, 2, 2),
    b('m_pond', 'pond', 10, 8, 3, 2),
    b('m_post', 'pochta', 4, 6, 2, 2),
    { id: 'm_tr1', type: 'tree', kind: 'apple', treeId: 'apple', x: 13, y: 5, sizeW: 1, sizeH: 1, plantedAt: Date.now() - 86400_000, readyAt: Date.now() - 1000, harvestCount: 2 },
    { id: 'm_tr2', type: 'tree', kind: 'cherry', treeId: 'cherry', x: 13, y: 7, sizeW: 1, sizeH: 1, plantedAt: Date.now() - 86400_000, readyAt: Date.now() - 1000, harvestCount: 2 },
    // Flower beds & cobble path
    d('m_c1', 'path_cobble', 6, 5), d('m_c2', 'path_cobble', 6, 6), d('m_c3', 'path_cobble', 6, 7),
    d('m_c4', 'path_cobble', 7, 7), d('m_c5', 'path_cobble', 8, 7), d('m_c6', 'path_cobble', 9, 7),
    d('m_fl1', 'flower_bed', 2, 4), d('m_fl2', 'flower_bed', 2, 5), d('m_fl3', 'flower_bed', 3, 6),
    d('m_lamp1', 'streetlamp', 6, 8), d('m_well', 'well', 8, 6), d('m_bench', 'bench', 10, 7),
    // Crops
    p('m_p1', 3, 10, 'sunflower', true), p('m_p2', 4, 10, 'sunflower', true), p('m_p3', 5, 10, 'sunflower', true),
    p('m_p4', 3, 11, 'strawberry', true), p('m_p5', 4, 11, 'strawberry', false), p('m_p6', 5, 11, 'tomato', true),
    p('m_p7', 3, 12, 'wheat', true), p('m_p8', 4, 12, 'corn', true), p('m_p9', 5, 12, 'carrot', true),
    // Animals
    a('m_a1', 'chicken', 7, 10, true), a('m_a2', 'chicken', 8, 10, true),
    a('m_a3', 'sheep', 7, 12, true), a('m_a4', 'cow', 9, 12, true),
    // Fences
    d('m_f1', 'fence_wood', 6, 10), d('m_f2', 'fence_wood', 6, 11), d('m_f3', 'fence_wood', 6, 12),
    d('m_f4', 'fence_wood', 7, 13), d('m_f5', 'fence_wood', 8, 13), d('m_f6', 'fence_wood', 9, 13),
    // Woods
    o('m_t1', 'oak', 14, 2, 4), o('m_t2', 'pine', 15, 4, 3), o('m_t3', 'oak', 14, 12, 4),
    o('m_t4', 'pine', 2, 14, 3), o('m_t5', 'berry', 11, 13, 2),
  ];

  const sheriffEntities: WorldEntity[] = [
    b('s_office', 'sheriff', 4, 2, 2, 2),
    b('s_saloon', 'taverna', 8, 2, 3, 2),
    b('s_shoot', 'tir', 4, 6, 2, 2),
    b('s_school', 'academy', 12, 2, 3, 2),
    b('s_barn', 'ambar', 11, 7, 3, 3),
    b('s_wagon', 'povozka', 3, 9, 2, 2),
    // Town square cobble
    ...Array.from({ length: 6 }, (_, i) => d(`s_sq_${i}`, 'path_cobble', 5 + i, 5)),
    ...Array.from({ length: 5 }, (_, i) => d(`s_sqb_${i}`, 'path_cobble', 7, 5 + i)),
    d('s_lamp1', 'streetlamp', 6, 4), d('s_lamp2', 'streetlamp', 10, 4),
    d('s_arch', 'stone_arch', 6, 10, 2, 1),
    d('s_st1', 'statue_hunter', 6, 2),
    a('s_h1', 'horse', 9, 9, true), a('s_h2', 'horse', 10, 9, true),
    a('s_c1', 'cow', 11, 12, true),
    p('s_p1', 3, 12, 'corn', true), p('s_p2', 4, 12, 'corn', true), p('s_p3', 5, 12, 'pumpkin', true),
    p('s_p4', 3, 13, 'wheat', true), p('s_p5', 4, 13, 'wheat', true), p('s_p6', 5, 13, 'potato', true),
    { id: 's_wolf', type: 'predator', kind: 'wolf', x: 13, y: 12, sizeW: 1, sizeH: 1, hp: 4, maxHp: 4, spawnedAt: Date.now() },
    o('s_o1', 'cactus', 2, 3, 2), o('s_o2', 'cactus', 15, 6, 2), o('s_o3', 'rock', 14, 10, 3),
    o('s_o4', 'pine', 2, 15, 3),
  ];

  const traderEntities: WorldEntity[] = [
    b('t_mkt1', 'market', 3, 3, 2, 2),
    b('t_post', 'pochta', 6, 3, 2, 2),
    b('t_mill', 'ranch', 9, 2, 3, 3),
    b('t_saw', 'sheepfarm', 13, 2, 2, 2),
    b('t_barn', 'ambar', 12, 6, 3, 3),
    d('t_stat', 'statue_trader', 5, 6), d('t_hay1', 'hay_bale', 11, 6), d('t_hay2', 'hay_bale', 11, 7),
    // Big crop field
    ...Array.from({ length: 5 }, (_, x) =>
      Array.from({ length: 4 }, (_, y) =>
        p(`t_p_${x}_${y}`, 3 + x, 8 + y, ['sunflower', 'corn', 'pumpkin', 'watermelon'][y], true)
      )
    ).flat(),
    a('t_a1', 'pig', 10, 11, true), a('t_a2', 'goat', 11, 11, true), a('t_a3', 'cow', 12, 11, true),
    d('t_f1', 'fence_brick', 2, 7), d('t_f2', 'fence_brick', 3, 7), d('t_f3', 'fence_brick', 4, 7),
    o('t_o1', 'oak', 15, 2, 4), o('t_o2', 'oak', 15, 4, 4), o('t_o3', 'pine', 14, 13, 3),
  ];

  const hunterEntities: WorldEntity[] = [
    b('h_house', 'house', 4, 2, 3, 3),
    b('h_saw', 'santahouse', 8, 2, 3, 3),
    b('h_pond', 'pond', 11, 7, 3, 2),
    b('h_pet', 'witch', 2, 7, 3, 3),
    // Winter Ice Sculptures showcase from Screenshot 11!
    d('h_tree', 'ice_fountain', 8, 7, 2, 1), d('h_bear', 'ice_bear', 7, 9), d('h_heart', 'ice_heart', 9, 9),
    d('h_peng', 'ice_penguin', 8, 10), d('h_seal', 'ice_seal', 10, 10), d('h_cat', 'ice_cat', 6, 9),
    d('h_2011', 'sign_2011', 12, 10),
    d('h_st1', 'statue_hunter', 4, 11), d('h_st2', 'statue_bird', 5, 11), d('h_st3', 'statue_fish', 6, 11),
    d('h_f1', 'fence_brick', 5, 8), d('h_f2', 'fence_brick', 6, 8), d('h_f3', 'fence_brick', 7, 8),
    a('h_a1', 'sheep', 3, 12, true), a('h_a2', 'horse', 4, 13, true),
    p('h_p1', 8, 13, 'sunflower', true), p('h_p2', 9, 13, 'corn', true),
    o('h_o1', 'pine', 2, 2, 3), o('h_o2', 'pine', 12, 2, 3), o('h_o3', 'pine', 14, 3, 3),
    o('h_o4', 'pine', 15, 5, 3), o('h_o5', 'pine', 2, 10, 3), o('h_o6', 'rock', 13, 13, 3),
    { id: 'h_bear_p', type: 'predator', kind: 'bear', x: 13, y: 5, sizeW: 1, sizeH: 1, hp: 6, maxHp: 6, spawnedAt: Date.now() },
  ];

  return [
    {
      uid: 'npc_masha',
      name: 'Маша',
      level: 12,
      reputation: 48,
      avatarGender: 'cowgirl',
      portrait: '/assets/ui/portrait_masha_summer.png',
      season: 'summer',
      isNpc: true,
      bio: 'Внучка натуралиста с Аляски и твоя первая соседка!',
      mapSize: 18,
      entities: mashaEntities,
    },
    {
      uid: 'npc_sheriff',
      name: 'Мэр',
      level: 25,
      reputation: 84,
      avatarGender: 'cowboy',
      portrait: '/assets/ui/portrait_cowboy.png',
      season: 'summer',
      isNpc: true,
      bio: 'Старый друг дяди Генри. Следит за порядком на фронтире!',
      mapSize: 18,
      entities: sheriffEntities,
    },
    {
      uid: 'npc_trader',
      name: 'Боб',
      level: 38,
      reputation: 120,
      avatarGender: 'cowboy',
      portrait: '/assets/ui/portrait_cowboy.png',
      season: 'summer',
      isNpc: true,
      bio: 'Богатейший торговец с огромными полями кукурузы!',
      mapSize: 18,
      entities: traderEntities,
    },
    {
      uid: 'npc_hunter',
      name: 'Лапландия',
      level: 50,
      reputation: 195,
      avatarGender: 'cowgirl',
      portrait: '/assets/ui/portrait_masha_winter.png',
      season: 'winter',
      isNpc: true,
      bio: 'Зимняя Лапландия с ледяными скульптурами и Домом Деда Мороза!',
      mapSize: 18,
      entities: hunterEntities,
    },
  ];
}
