import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const USER_DIR = path.join(ROOT, 'art-originals', 'user');
const VK_DIR = path.join(ROOT, 'art-originals', 'vk');
const OUT_ORIG = path.join(ROOT, 'public', 'assets', 'orig');
const OUT_UI = path.join(ROOT, 'public', 'assets', 'ui');
const SHEET_PATH = path.join(ROOT, 'art-originals', 'contact_sheet.png');

fs.mkdirSync(OUT_ORIG, { recursive: true });
fs.mkdirSync(OUT_UI, { recursive: true });

const srcCache = new Map();
function loadPng(dir, file) {
  const key = `${dir}/${file}`;
  if (srcCache.has(key)) return srcCache.get(key);
  const p = path.join(dir === 'user' ? USER_DIR : VK_DIR, file);
  const png = PNG.sync.read(fs.readFileSync(p));
  srcCache.set(key, png);
  return png;
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isMeadowGrass(r, g, b) {
  // Social Quantum vibrant daylight meadow green (#5ab015..#85d22e)
  return g > 110 && g > r + 24 && g > b + 52 && r < 165 && b < 95;
}

function isParchment(r, g, b) {
  return r > 228 && g > 218 && b > 195 && Math.abs(r - g) < 28 && r - b < 56;
}

function isBrightCyanSnowBg(r, g, b) {
  return b > 185 && g > 185 && r > 170;
}

function isWhiteBg(r, g, b) {
  return r > 220 && g > 220 && b > 220;
}

function isGrassStrict(r, g, b) {
  // Very strict meadow green for objects containing green leaves/frogs/cacti
  return g > 138 && g > r + 42 && g > b + 75 && r < 138 && b < 68;
}

function isVkSpeckledGrass(r, g, b) {
  // vk_ranch.png has mottled green+mint grass speckles around the barn
  return (g > r + 14 && g > b + 12 && r < 185) || (g > 180 && r > 120 && b > 120 && g >= r && g >= b);
}

function extractCrop(spec) {
  const src = loadPng(spec.srcDir, spec.srcFile);
  let x0, y0, x1, y1;
  if (spec.poly) {
    x0 = Math.max(0, Math.floor(Math.min(...spec.poly.map((p) => p[0]))));
    y0 = Math.max(0, Math.floor(Math.min(...spec.poly.map((p) => p[1]))));
    x1 = Math.min(src.width - 1, Math.ceil(Math.max(...spec.poly.map((p) => p[0]))));
    y1 = Math.min(src.height - 1, Math.ceil(Math.max(...spec.poly.map((p) => p[1]))));
  } else {
    [x0, y0, x1, y1] = spec.rect;
    x0 = Math.max(0, x0);
    y0 = Math.max(0, y0);
    x1 = Math.min(src.width - 1, x1);
    y1 = Math.min(src.height - 1, y1);
  }
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const out = new PNG({ width: w, height: h });

  // Copy pixels clipped by optional polygon mask
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = x0 + x;
      const sy = y0 + y;
      const idx = y * w + x;
      if (spec.circle) {
        const dx = sx - spec.circle.cx;
        const dy = sy - spec.circle.cy;
        if (dx * dx + dy * dy > spec.circle.r * spec.circle.r) {
          out.data[(idx << 2) + 3] = 0;
          continue;
        }
      }
      if (spec.poly && !pointInPoly(sx, sy, spec.poly)) {
        out.data[(idx << 2) + 3] = 0;
        continue;
      }
      const si = (sy * src.width + sx) << 2;
      const di = idx << 2;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = 255;
      mask[idx] = 1;
    }
  }

  // Optional BFS background removal from border / mask edge
  if (spec.key && spec.key !== 'none') {
    const matcher =
      spec.key === 'grass'
        ? isMeadowGrass
        : spec.key === 'grassStrict'
        ? isGrassStrict
        : spec.key === 'vkGrass'
        ? isVkSpeckledGrass
        : spec.key === 'parchment'
        ? isParchment
        : spec.key === 'white'
        ? isWhiteBg
        : spec.key === 'sky'
        ? isBrightCyanSnowBg
        : isMeadowGrass;

    const visited = new Uint8Array(w * h);
    const removed = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;

    function trySeed(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const p = y * w + x;
      if (visited[p] || !mask[p]) return;
      const i = p << 2;
      if (matcher(out.data[i], out.data[i + 1], out.data[i + 2])) {
        visited[p] = 1;
        removed[p] = 1;
        queue[tail++] = p;
      }
    }

    // Seed from image borders AND pixels adjacent to polygon boundary
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (!mask[p]) continue;
        const onEdge =
          x === 0 ||
          y === 0 ||
          x === w - 1 ||
          y === h - 1 ||
          !mask[p - 1] ||
          !mask[p + 1] ||
          !mask[p - w] ||
          !mask[p + w];
        if (onEdge) trySeed(x, y);
      }
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;
      trySeed(x + 1, y);
      trySeed(x - 1, y);
      trySeed(x, y + 1);
      trySeed(x, y - 1);
    }

    // Optional interior grass pocket stripping (great for fences, wheel spokes, ladder rungs, cactus arms)
    if (spec.stripInterior) {
      for (let p = 0; p < w * h; p++) {
        if (!mask[p] || removed[p]) continue;
        const i = p << 2;
        if (matcher(out.data[i], out.data[i + 1], out.data[i + 2])) {
          removed[p] = 1;
        }
      }
    }

    for (let p = 0; p < w * h; p++) {
      if (removed[p]) {
        out.data[(p << 2) + 3] = 0;
      }
    }

    // Feather & green-fringe despill around removed background pixels
    if (spec.key === 'grass' || spec.key === 'grassStrict') {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (!mask[p] || removed[p]) continue;
          const adj = removed[p - 1] || removed[p + 1] || removed[p - w] || removed[p + w];
          if (!adj) continue;
          const i = p << 2;
          const r = out.data[i], g = out.data[i + 1], b = out.data[i + 2];
          if (g > r + 10 && g > b + 30) {
            out.data[i + 1] = Math.round((r + b) * 0.55 + g * 0.2);
            out.data[i + 3] = 140;
          }
        }
      }
    }
  }

  // Tight alpha crop
  let minX = w, minY = h, maxX = 0, maxY = 0, count = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (out.data[((y * w + x) << 2) + 3] > 20) {
        count++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (count === 0) {
    console.warn(`EMPTY cutout: ${spec.out}`);
    return null;
  }
  const pad = spec.pad ?? 2;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = new PNG({ width: cw, height: ch });
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((y + minY) * w + (x + minX)) << 2;
      const di = (y * cw + x) << 2;
      cropped.data[di] = out.data[si];
      cropped.data[di + 1] = out.data[si + 1];
      cropped.data[di + 2] = out.data[si + 2];
      cropped.data[di + 3] = out.data[si + 3];
    }
  }

  const outDir = spec.dir === 'ui' ? OUT_UI : OUT_ORIG;
  fs.writeFileSync(path.join(outDir, `${spec.out}.png`), PNG.sync.write(cropped));
  console.log(`[${spec.dir || 'orig'}] ${spec.out}.png -> ${cw}x${ch}`);
  return { name: spec.out, png: cropped };
}

// =====================================================================
// EXACT COORDINATE SPECIFICATIONS (Measured from 50px Gridded Sheets!)
// =====================================================================
const SPECS = [
  // ---------- BUILDINGS (from s01_town.png) ----------
  {
    out: 'bldg_pond', srcDir: 'user', srcFile: 's01_town.png', key: 'grassStrict',
    poly: [[322, 480], [385, 420], [500, 405], [568, 455], [562, 520], [492, 558], [395, 558], [322, 515]],
  },
  {
    out: 'bldg_market', srcDir: 'user', srcFile: 's01_town.png', key: 'grass', stripInterior: true,
    poly: [[260, 290], [344, 244], [420, 286], [424, 342], [446, 355], [390, 405], [300, 426], [238, 388], [166, 358], [168, 316], [218, 288]],
  },
  {
    out: 'bldg_post', srcDir: 'user', srcFile: 's01_town.png', key: 'grass',
    poly: [[44, 180], [220, 112], [298, 156], [298, 272], [220, 326], [148, 350], [46, 282]],
  },
  {
    out: 'bldg_petshop', srcDir: 'user', srcFile: 's01_town.png', key: 'grass',
    poly: [[224, 0], [390, 0], [452, 42], [448, 128], [412, 165], [356, 200], [302, 185], [224, 118]],
  },
  {
    out: 'bldg_sheepbarn', srcDir: 'user', srcFile: 's01_town.png', key: 'grass',
    poly: [[396, 98], [494, 52], [583, 98], [583, 212], [516, 260], [430, 270], [350, 232], [352, 198], [396, 150]],
  },
  {
    out: 'bldg_shooting', srcDir: 'user', srcFile: 's01_town.png', key: 'grass',
    poly: [[420, 265], [534, 210], [583, 198], [583, 308], [514, 354], [420, 306]],
  },
  {
    out: 'bldg_bungalow', srcDir: 'user', srcFile: 's01_town.png', key: 'grass',
    poly: [[0, 36], [116, 8], [166, 62], [168, 128], [52, 196], [0, 185]],
  },
  {
    out: 'deco_scales', srcDir: 'user', srcFile: 's01_town.png', key: 'grass', stripInterior: true,
    rect: [452, 326, 514, 386],
  },
  {
    out: 'obs_fern', srcDir: 'user', srcFile: 's01_town.png', key: 'grassStrict', stripInterior: false,
    rect: [14, 470, 132, 574],
  },
  {
    out: 'obs_mushroom', srcDir: 'user', srcFile: 's01_town.png', key: 'grass',
    rect: [232, 524, 264, 558],
  },

  // ---------- BUILDINGS & DECO (from s05_homestead.png) ----------
  {
    out: 'bldg_barn', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grass', stripInterior: false,
    poly: [[224, 162], [312, 102], [362, 102], [392, 155], [385, 224], [340, 265], [286, 266], [218, 226]],
  },
  {
    out: 'bldg_house', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grass', stripInterior: false,
    poly: [[28, 100], [78, 44], [166, 58], [202, 132], [176, 174], [110, 214], [36, 162]],
  },
  {
    out: 'bldg_sheriff', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grass', stripInterior: false,
    poly: [[364, 0], [492, 0], [504, 48], [456, 102], [404, 98], [364, 58]],
  },
  {
    out: 'deco_well', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grass', stripInterior: true,
    rect: [204, 86, 272, 146],
  },
  {
    out: 'deco_lamp', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grass',
    rect: [414, 54, 456, 162],
  },
  {
    out: 'deco_bluetree', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grassStrict', stripInterior: true,
    rect: [272, 290, 322, 354],
  },
  {
    out: 'deco_bench', srcDir: 'user', srcFile: 's05_homestead.png', key: 'none',
    poly: [[358, 92], [398, 90], [430, 120], [422, 152], [392, 152], [358, 122]],
  },
  {
    out: 'deco_flowerbed', srcDir: 'user', srcFile: 's05_homestead.png', key: 'grassStrict', stripInterior: true,
    poly: [[375, 315], [448, 286], [478, 308], [418, 358], [374, 336]],
  },
  {
    out: 'tile_cobble', srcDir: 'user', srcFile: 's05_homestead.png', key: 'none',
    poly: [[322, 260], [344, 248], [364, 260], [344, 272]],
  },

  // ---------- STATUES, ICE, DECO (from s11_statues_ice.png) ----------
  { out: 'statue_dog', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [56, 350, 148, 502] },
  { out: 'statue_cat', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [152, 366, 224, 504] },
  { out: 'statue_bird', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [220, 372, 322, 506] },
  { out: 'statue_fish', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [342, 380, 444, 504] },
  { out: 'statue_trader', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [446, 376, 526, 504] },
  {
    out: 'statue_farmer', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true,
    poly: [[552, 360], [626, 360], [626, 484], [552, 484]],
  },
  {
    out: 'statue_hunter', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true,
    poly: [[624, 375], [718, 375], [724, 482], [624, 482]],
  },

  // All 6 Original Winter Ice Sculptures
  { out: 'ice_heart', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, poly: [[204, 240], [238, 152], [326, 146], [362, 232], [312, 286], [240, 276]] },
  { out: 'ice_fountain', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, poly: [[352, 102], [440, 76], [492, 130], [490, 224], [386, 250], [344, 200]] },
  { out: 'ice_penguin', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [396, 220, 466, 312] },
  { out: 'ice_seal', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [306, 294, 408, 368] },
  { out: 'ice_bear', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [436, 274, 534, 364] },
  { out: 'ice_cat', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, poly: [[528, 224], [560, 180], [610, 182], [618, 294], [568, 304], [526, 286]] },

  { out: 'deco_arch', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, poly: [[42, 90], [92, 76], [154, 128], [150, 224], [46, 198]] },
  { out: 'deco_scarecrow', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [510, 96, 610, 198] },
  { out: 'deco_2011', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [604, 168, 668, 220] },
  { out: 'obs_cactus', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grassStrict', stripInterior: false, rect: [130, 502, 224, 583] },
  { out: 'obs_rock', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grass', stripInterior: true, rect: [544, 520, 614, 578] },
  { out: 'obs_oak', srcDir: 'user', srcFile: 's11_statues_ice.png', key: 'grassStrict', stripInterior: false, poly: [[644, 54], [740, 24], [757, 174], [678, 200], [642, 146]] },

  // ---------- WOLF, CROPS, AVATAR, DROPS (from s06_wolf_lvl1.png) ----------
  { out: 'pred_wolf', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', stripInterior: true, rect: [314, 212, 386, 256] },
  { out: 'avatar_cowboy', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', stripInterior: true, rect: [282, 134, 340, 226] },
  { out: 'drop_coins', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [250, 196, 294, 232] },
  { out: 'crop_sunflower', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grassStrict', stripInterior: true, rect: [204, 46, 286, 118] },
  { out: 'crop_wheat', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grassStrict', stripInterior: true, rect: [314, 62, 408, 146] },
  { out: 'crop_pumpkin', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grassStrict', rect: [374, 108, 456, 176] },
  { out: 'crop_watermelon', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grassStrict', rect: [338, 128, 396, 180] },
  { out: 'obs_berry', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grassStrict', stripInterior: true, rect: [242, 260, 298, 310] },
  { out: 'rail_segment', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', stripInterior: true, poly: [[0, 234], [148, 304], [122, 318], [0, 266]] },

  // ---------- ANIMALS, CROPS, CLOCK HALL, STORE (from s04_ranch_lvl63.png) ----------
  { out: 'animal_horse', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', stripInterior: true, rect: [28, 148, 96, 206] },
  { out: 'animal_pig', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', rect: [56, 276, 118, 336] },
  { out: 'animal_sheep', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', rect: [16, 266, 68, 316] },
  { out: 'deco_haybale', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', rect: [64, 326, 148, 396] },
  { out: 'bldg_clockhall', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', poly: [[456, 52], [534, 24], [582, 62], [532, 138], [464, 118]] },
  { out: 'bldg_store', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', poly: [[536, 98], [596, 64], [642, 92], [628, 152], [596, 166], [536, 128]] },
  { out: 'crop_corn', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grassStrict', stripInterior: false, rect: [452, 224, 536, 304] },
  { out: 'avatar_cowgirl', srcDir: 'user', srcFile: 's04_ranch_lvl63.png', key: 'grass', rect: [94, 28, 142, 102] },

  // ---------- OFFICIAL VK BUILDINGS & SPRITES ----------
  { out: 'bldg_ranch', srcDir: 'vk', srcFile: 'vk_ranch.png', key: 'vkGrass', stripInterior: false, poly: [[64, 190], [216, 48], [326, 102], [326, 240], [216, 326], [70, 266]] },
  { out: 'bldg_witch', srcDir: 'vk', srcFile: 'vk_witch.png', key: 'grass', stripInterior: false, rect: [80, 44, 330, 326] },
  { out: 'bldg_cowshed', srcDir: 'vk', srcFile: 'vk_cowshed.png', key: 'parchment', stripInterior: false, rect: [60, 46, 174, 146] },
  { out: 'bldg_doghouse', srcDir: 'vk', srcFile: 'vk_doghouse.png', key: 'parchment', rect: [80, 134, 184, 226] },
  { out: 'bldg_rodenthouse', srcDir: 'vk', srcFile: 'vk_rodent.png', key: 'parchment', rect: [78, 132, 186, 228] },
  { out: 'animal_dog', srcDir: 'vk', srcFile: 'vk_dog_avatar.png', key: 'grass', stripInterior: true, rect: [50, 180, 128, 256] },
  {
    out: 'bldg_santahouse', srcDir: 'vk', srcFile: 'vk_lapland.png', key: 'grass', stripInterior: true,
    poly: [[148, 240], [218, 60], [450, 50], [620, 160], [620, 290], [500, 360], [280, 396], [190, 328]],
  },
  { out: 'obs_pine_winter', srcDir: 'vk', srcFile: 'vk_lapland.png', key: 'grass', stripInterior: true, rect: [72, 304, 142, 404] },
  { out: 'deco_xmas_lamp', srcDir: 'vk', srcFile: 'vk_lapland.png', key: 'grass', stripInterior: true, rect: [184, 364, 230, 522] },
  { out: 'deco_gingerbread', srcDir: 'vk', srcFile: 'vk_lapland.png', key: 'grass', stripInterior: true, rect: [118, 368, 180, 466] },
  { out: 'butterfly_pink', srcDir: 'vk', srcFile: 'vk_flowers.png', key: 'grass', stripInterior: true, rect: [392, 300, 434, 344] },
  { out: 'butterfly_red', srcDir: 'vk', srcFile: 'vk_flowers.png', key: 'grass', stripInterior: true, rect: [256, 434, 324, 474] },
  { out: 'crop_flowers', srcDir: 'vk', srcFile: 'vk_flowers.png', key: 'grassStrict', rect: [340, 20, 480, 130] },

  // Cow & Chicken from official VK banner (vk_masha_cowboy.png)
  { out: 'animal_cow', srcDir: 'vk', srcFile: 'vk_masha_cowboy.png', key: 'none', poly: [[6, 108], [64, 106], [76, 146], [62, 224], [18, 224], [6, 168]] },

  // ---------- ORIGINAL 6 BOOST POTIONS (from vk_potions.png) ----------
  { out: 'potion_luck', dir: 'ui', srcDir: 'vk', srcFile: 'vk_potions.png', key: 'parchment', rect: [84, 26, 152, 128] },
  { out: 'potion_honey', dir: 'ui', srcDir: 'vk', srcFile: 'vk_potions.png', key: 'parchment', rect: [340, 132, 408, 228] },
  { out: 'potion_bear', dir: 'ui', srcDir: 'vk', srcFile: 'vk_potions.png', key: 'parchment', rect: [586, 32, 658, 132] },
  { out: 'potion_firewater', dir: 'ui', srcDir: 'vk', srcFile: 'vk_potions.png', key: 'parchment', rect: [84, 422, 156, 518] },
  { out: 'potion_bull', dir: 'ui', srcDir: 'vk', srcFile: 'vk_potions.png', key: 'parchment', rect: [340, 320, 410, 416] },
  { out: 'potion_lightning', dir: 'ui', srcDir: 'vk', srcFile: 'vk_potions.png', key: 'parchment', rect: [590, 426, 666, 524] },

  // ---------- ORIGINAL PORTRAITS & LOGOS ----------
  { out: 'portrait_masha_winter', dir: 'ui', srcDir: 'user', srcFile: 's08_masha_dialog.png', key: 'none', circle: { cx: 164, cy: 204, r: 66 }, rect: [98, 138, 230, 270] },
  { out: 'portrait_masha_summer', dir: 'ui', srcDir: 'vk', srcFile: 'vk_masha_cowboy.png', key: 'none', rect: [414, 72, 558, 218] },
  { out: 'portrait_cowboy', dir: 'ui', srcDir: 'vk', srcFile: 'vk_masha_cowboy.png', key: 'none', rect: [62, 92, 206, 236] },
  { out: 'logo_summer', dir: 'ui', srcDir: 'vk', srcFile: 'vk_masha_cowboy.png', key: 'sky', stripInterior: false, rect: [188, 0, 388, 114] },
  { out: 'logo_winter', dir: 'ui', srcDir: 'user', srcFile: 's09_winter_banner.png', key: 'sky', stripInterior: false, rect: [66, 4, 344, 126] },

  // ---------- ORIGINAL HUD & CONTROL PAD ICONS (from s06_wolf_lvl1.png) ----------
  { out: 'hud_bucks', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [6, 2, 38, 34] },
  { out: 'hud_coins', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [6, 36, 34, 64] },
  { out: 'hud_wood', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [104, 2, 136, 32] },
  { out: 'hud_food', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [194, 4, 224, 34] },
  { out: 'hud_energy', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [280, 0, 304, 32] },
  { out: 'hud_star', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [472, 2, 504, 34] },
  { out: 'ui_book', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [6, 66, 52, 108] },
  { out: 'ui_kvartal', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [458, 86, 506, 134] },
  { out: 'ui_cup', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [458, 136, 506, 178] },
  { out: 'ui_poker', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'grass', rect: [456, 180, 506, 218] },
  { out: 'ui_gear', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [456, 260, 488, 290] },
  { out: 'ui_cursor', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [414, 302, 452, 340] },
  { out: 'ui_cross', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [456, 302, 494, 340] },
  { out: 'ui_shop', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [414, 346, 452, 386] },
  { out: 'ui_storage', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [456, 346, 494, 386] },
  { out: 'ui_masha_card', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [88, 326, 128, 390] },
  { out: 'ui_add_neighbor', dir: 'ui', srcDir: 'user', srcFile: 's06_wolf_lvl1.png', key: 'none', rect: [130, 326, 168, 390] },
];

const results = [];
for (const spec of SPECS) {
  const res = extractCrop(spec);
  if (res) results.push(res);
}

// =====================================================================
// Generate Visual Contact Sheet (half-green / half-snow!) for QA
// =====================================================================
const COLS = 8;
const CELL = 136;
const ROWS = Math.ceil(results.length / COLS);
const sheet = new PNG({ width: COLS * CELL, height: ROWS * CELL });

for (let y = 0; y < sheet.height; y++) {
  for (let x = 0; x < sheet.width; x++) {
    const cx = x % CELL;
    const cy = y % CELL;
    const i = (y * sheet.width + x) << 2;
    if (cx === 0 || cy === 0) {
      sheet.data[i] = 40; sheet.data[i + 1] = 28; sheet.data[i + 2] = 16; sheet.data[i + 3] = 255;
    } else if (cx < CELL / 2) {
      // Exact Social Quantum meadow green
      sheet.data[i] = 103; sheet.data[i + 1] = 184; sheet.data[i + 2] = 25; sheet.data[i + 3] = 255;
    } else {
      // Winter snow
      sheet.data[i] = 235; sheet.data[i + 1] = 244; sheet.data[i + 2] = 250; sheet.data[i + 3] = 255;
    }
  }
}

results.forEach((item, idx) => {
  const col = idx % COLS;
  const row = Math.floor(idx / COLS);
  const s = item.png;
  const scale = Math.min(1, (CELL - 12) / Math.max(s.width, s.height));
  const dw = Math.max(1, Math.round(s.width * scale));
  const dh = Math.max(1, Math.round(s.height * scale));
  const ox = col * CELL + Math.floor((CELL - dw) / 2);
  const oy = row * CELL + Math.floor((CELL - dh) / 2);

  for (let dy = 0; dy < dh; dy++) {
    const sy = Math.min(s.height - 1, Math.floor(dy / scale));
    for (let dx = 0; dx < dw; dx++) {
      const sx = Math.min(s.width - 1, Math.floor(dx / scale));
      const si = (sy * s.width + sx) << 2;
      const sa = s.data[si + 3] / 255;
      if (sa <= 0.01) continue;
      const di = ((oy + dy) * sheet.width + (ox + dx)) << 2;
      sheet.data[di] = Math.round(s.data[si] * sa + sheet.data[di] * (1 - sa));
      sheet.data[di + 1] = Math.round(s.data[si + 1] * sa + sheet.data[di + 1] * (1 - sa));
      sheet.data[di + 2] = Math.round(s.data[si + 2] * sa + sheet.data[di + 2] * (1 - sa));
      sheet.data[di + 3] = 255;
    }
  }
});

fs.writeFileSync(SHEET_PATH, PNG.sync.write(sheet));
console.log(`\nDONE! Extracted ${results.length} original sprites -> contact_sheet.png (${sheet.width}x${sheet.height})`);
