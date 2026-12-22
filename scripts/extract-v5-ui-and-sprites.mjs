import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const jpeg = require('jpeg-js');
const { PNG } = require('pngjs');

const ROOT = process.cwd();
const OUT_VK = path.join(ROOT, 'public', 'assets', 'vk');
const OUT_UI = path.join(ROOT, 'public', 'assets', 'ui');
const OUT_SQ = path.join(ROOT, 'public', 'assets', 'ui', 'sq');
const AUDIT_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\a7db8112-9bf9-4c94-b69e-9f5ff82e950a\\scratch\\v5_audit';

fs.mkdirSync(OUT_VK, { recursive: true });
fs.mkdirSync(OUT_UI, { recursive: true });
fs.mkdirSync(OUT_SQ, { recursive: true });
fs.mkdirSync(AUDIT_DIR, { recursive: true });

const imgCache = new Map();
function loadImg(relPath) {
  if (imgCache.has(relPath)) return imgCache.get(relPath);
  const full = path.join(ROOT, relPath);
  const buf = fs.readFileSync(full);
  const dec = buf[0] === 0x89 ? PNG.sync.read(buf) : jpeg.decode(buf, { useTArray: true, tolerantDecoding: true });
  imgCache.set(relPath, dec);
  return dec;
}

function crop(img, x0, y0, w, h) {
  x0 = Math.max(0, Math.round(x0));
  y0 = Math.max(0, Math.round(y0));
  w = Math.min(img.width - x0, Math.round(w));
  h = Math.min(img.height - y0, Math.round(h));
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * img.width + (x0 + x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = img.data[si];
      out.data[di + 1] = img.data[si + 1];
      out.data[di + 2] = img.data[si + 2];
      out.data[di + 3] = img.data[si + 3] ?? 255;
    }
  }
  return out;
}

function trimAlpha(png, pad = 2) {
  let minX = png.width, minY = png.height, maxX = -1, maxY = -1;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      if (png.data[(y * png.width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return png;
  return crop(png, Math.max(0, minX - pad), Math.max(0, minY - pad), maxX - minX + 1 + pad * 2, maxY - minY + 1 + pad * 2);
}

// Flood-fill removal from all border pixels using color-distance + custom predicate
function floodRemove(png, matchFn, feather = true, defringeGreen = false) {
  const w = png.width, h = png.height;
  const visited = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (visited[i]) return;
    const p = i * 4;
    if (matchFn(png.data[p], png.data[p + 1], png.data[p + 2], x, y)) {
      visited[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }

  while (stack.length) {
    const i = stack.pop();
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  for (let i = 0; i < w * h; i++) {
    if (visited[i]) png.data[i * 4 + 3] = 0;
  }

  if (feather) {
    // Soften 1px jagged edge touching removed background & optionally kill green spill
    const alphaCopy = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) alphaCopy[i] = png.data[i * 4 + 3];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (alphaCopy[i] === 0) continue;
        let bgN = 0;
        if (alphaCopy[i - 1] === 0) bgN++;
        if (alphaCopy[i + 1] === 0) bgN++;
        if (alphaCopy[i - w] === 0) bgN++;
        if (alphaCopy[i + w] === 0) bgN++;
        if (bgN > 0) {
          const p = i * 4;
          const r = png.data[p], g = png.data[p + 1], b = png.data[p + 2];
          if (defringeGreen && g > r + 14 && g > b + 14) {
            png.data[p + 3] = bgN >= 2 ? 0 : Math.min(alphaCopy[i], 90);
            png.data[p + 1] = Math.round((r + b) / 2);
          } else if (bgN >= 3) {
            png.data[p + 3] = Math.min(alphaCopy[i], 140);
          }
        }
      }
    }
  }
  return png;
}

// Keep ONLY largest connected non-transparent component (removes floating debris/shadow specks/UI arrows)
function keepLargestBlob(png, minAreaRatio = 0.08) {
  const w = png.width, h = png.height;
  const label = new Int32Array(w * h);
  let cur = 0;
  const sizes = [0];
  for (let i = 0; i < w * h; i++) {
    if (label[i] || png.data[i * 4 + 3] < 20) continue;
    cur++;
    let cnt = 0;
    const st = [i];
    label[i] = cur;
    while (st.length) {
      const idx = st.pop();
      cnt++;
      const x = idx % w, y = (idx / w) | 0;
      const tryPush = (ni) => {
        if (!label[ni] && png.data[ni * 4 + 3] >= 20) { label[ni] = cur; st.push(ni); }
      };
      if (x > 0) tryPush(idx - 1);
      if (x < w - 1) tryPush(idx + 1);
      if (y > 0) tryPush(idx - w);
      if (y < h - 1) tryPush(idx + w);
    }
    sizes.push(cnt);
  }
  let best = 0, bestSz = 0;
  for (let l = 1; l < sizes.length; l++) if (sizes[l] > bestSz) { bestSz = sizes[l]; best = l; }
  for (let i = 0; i < w * h; i++) {
    const l = label[i];
    if (l !== 0 && l !== best && sizes[l] < bestSz * minAreaRatio) png.data[i * 4 + 3] = 0;
  }
  return png;
}

function isCreamBg(r, g, b) {
  // Match SQ shop card cream background (#f6f1dc .. #f2ebd2) and subtle drop shadows
  return r > 214 && g > 206 && b > 176 && Math.abs(r - g) < 26 && (r - b) < 52;
}

function isGrassBg(r, g, b) {
  // Match SQ vibrant meadow grass (#3c8a0e .. #7cd12b)
  return g > r + 26 && g > b + 36 && g > 90 && r < 145 && b < 78;
}

function isSnowyGrassBg(r, g, b) {
  // Match SQ winter-sparkle grass background (xmas_decor/044, 054, 055, 058, 063)
  return (g > r + 18 && g > b + 16 && g > 70) || (r > 180 && g > 200 && b > 175 && Math.abs(g - r) < 30);
}

function isDarkFloorBg(r, g, b) {
  // Match cellar dark charcoal/slate stone background
  const lum = (r + g + b) / 3;
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  return lum < 92 && sat < 24;
}

function isYellowOutlineOrBg(r, g, b) {
  return (r > 205 && g > 170 && b < 85 && (r - b) > 130);
}

function savePng(png, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, PNG.sync.write(png));
  console.log(`  SAVED ${path.relative(ROOT, dest)} (${png.width}x${png.height})`);
}

function extractShopCard(src, col, row, outPath, extraMaskFn = null) {
  // SQ 4x2 shop grid coordinates inside 755x585 (scale relative to actual image size!)
  const img = loadImg(src);
  const sx = img.width / 755;
  const sy = img.height / 585;
  // Inner safe artwork zone excluding title ribbon, pin icon, XP/price & buy button
  const x0 = Math.round((28 + col * 179) * sx);
  const y0 = Math.round((112 + row * 224) * sy);
  const w = Math.round(148 * sx);
  const h = Math.round(118 * sy);
  const c = crop(img, x0, y0, w, h);
  floodRemove(c, (r, g, b, x, y) => isCreamBg(r, g, b) || (extraMaskFn ? extraMaskFn(r, g, b, x, y) : false), true, false);
  // Also kill faint uniform grey-beige contact shadow pixels beneath shop card art if disconnected
  keepLargestBlob(c, 0.04);
  const t = trimAlpha(c, 3);
  savePng(t, outPath);
  return t;
}

function extractFromGrass(src, box, outPath, customBgFn = isGrassBg, keepAll = false, defringe = true) {
  const img = loadImg(src);
  const c = crop(img, box[0], box[1], box[2], box[3]);
  floodRemove(c, customBgFn, true, defringe);
  if (!keepAll) keepLargestBlob(c, 0.04);
  const t = trimAlpha(c, 2);
  savePng(t, outPath);
  return t;
}

const auditedSprites = [];
const auditedUi = [];

console.log('=== 1. EXTRACTING SPOTLESS SHOP-CARD WINTER & WILD SPRITES (ZERO BOXES!) ===');
const x13 = 'art-vk-archive/wave4/xmas_decor/013.jpg';
const x29 = 'art-vk-archive/wave4/xmas_decor/029.jpg';
const x30 = 'art-vk-archive/wave4/xmas_decor/030.jpg';
const x31 = 'art-vk-archive/wave4/xmas_decor/031.jpg';
const x32 = 'art-vk-archive/wave4/xmas_decor/032.jpg';
const x35 = 'art-vk-archive/wave4/xmas_decor/035.jpg';

// Real original green spruce/pine from SQ Shop Card (replaces cartoon drawSpruce!)
auditedSprites.push(['obs_wild_pine', extractShopCard(x31, 0, 1, path.join(OUT_VK, 'obs_wild_pine.png'))]);
// Real decorated spruce from SQ Shop Card (alternate wild/winter spruce!)
auditedSprites.push(['obs_wild_pine_alt', extractShopCard(x31, 2, 1, path.join(OUT_VK, 'obs_wild_pine_alt.png'))]);
// Spotless Ice sculptures & Winter props (ZERO white/blue rectangular boxes!)
auditedSprites.push(['ice_heart', extractShopCard(x31, 3, 0, path.join(OUT_VK, 'ice_heart.png'))]);
auditedSprites.push(['ice_fountain', extractShopCard(x31, 1, 1, path.join(OUT_VK, 'ice_fountain.png'))]);
auditedSprites.push(['ice_cat', extractShopCard(x32, 3, 0, path.join(OUT_VK, 'ice_cat.png'))]);
auditedSprites.push(['ice_penguin', extractShopCard(x13, 3, 0, path.join(OUT_VK, 'ice_penguin.png'))]);
auditedSprites.push(['ice_castle', extractShopCard(x29, 2, 0, path.join(OUT_VK, 'ice_castle.png'))]);
auditedSprites.push(['ice_snowflake', extractShopCard(x29, 0, 1, path.join(OUT_VK, 'ice_snowflake.png'))]);
auditedSprites.push(['ice_snowman', extractShopCard(x29, 2, 1, path.join(OUT_VK, 'ice_snowman.png'))]);
auditedSprites.push(['ice_igloo', extractShopCard(x30, 3, 1, path.join(OUT_VK, 'ice_igloo.png'))]);
auditedSprites.push(['ice_fortress', extractShopCard(x30, 0, 0, path.join(OUT_VK, 'ice_fortress.png'))]);
auditedSprites.push(['ice_bear_cub', extractShopCard(x35, 2, 1, path.join(OUT_VK, 'ice_bear_cub.png'))]);
auditedSprites.push(['ice_lamp_clean', extractShopCard(x31, 0, 0, path.join(OUT_VK, 'deco_snow_lamp.png'))]);
auditedSprites.push(['ice_arch', extractFromGrass('art-vk-archive/wave4/xmas_decor/015.jpg', [80, 60, 240, 270], path.join(OUT_VK, 'ice_arch.png'))]);

// Pure NON-FRUIT green broadleaf tree (Stage 3 of Pear in trees/010.jpg -> zero fruit!)
auditedSprites.push([
  'obs_wild_oak',
  extractFromGrass('art-vk-archive/trees/010.jpg', [150, 95, 130, 195], path.join(OUT_VK, 'obs_wild_oak.png'), (r, g, b, x, y) => {
    // Only remove grass/dark-oval shadow, keep lush leafy canopy & trunk
    if (isGrassBg(r, g, b)) return true;
    // Remove darker grass shadow ellipse at bottom
    if (y > 158 && g > r + 20 && g > b + 20 && g < 110) return true;
    return false;
  }, false, true),
]);

// Pure frosty snow tree (Stage 3 of Frozen Apple in xmas_decor/044.jpg -> zero fruit!)
auditedSprites.push([
  'obs_wild_pine_snow',
  extractFromGrass('art-vk-archive/wave4/xmas_decor/044.jpg', [145, 92, 132, 185], path.join(OUT_VK, 'obs_wild_pine_snow.png'), (r, g, b, x, y) => {
    if (isGrassBg(r, g, b)) return true;
    if (y > 150 && g > r + 15 && g < 130) return true;
    return false;
  }, false, true),
]);

// Spotless Santa House (from santa/005.jpg — ZERO "Войти" button!)
auditedSprites.push([
  'bldg_santahouse',
  extractFromGrass('art-vk-archive/buildings/santa/005.jpg', [80, 60, 320, 280], path.join(OUT_VK, 'bldg_santahouse.png'), isGrassBg, false, true),
]);

// Clean Ranger Cabin (forest/027.jpg — remove the green tree baked behind the roof!)
auditedSprites.push([
  'bldg_ranger',
  extractFromGrass('art-vk-archive/forest/027.jpg', [38, 76, 325, 260], path.join(OUT_VK, 'bldg_ranger.png'), (r, g, b, x, y) => {
    if (isGrassBg(r, g, b)) return true;
    // Also remove the dark green leafy pine boughs above/behind the blue roof ridge
    if (y < 145 && g > r + 8 && g > b + 12 && b < 78) return true;
    return false;
  }, false, true),
]);

// Clean Bison predator (animals/033.jpg right shop card on pure cream!)
{
  const img = loadImg('art-vk-archive/animals/033.jpg');
  const c = crop(img, 455, 76, 132, 92);
  floodRemove(c, (r, g, b) => isCreamBg(r, g, b), true, false);
  keepLargestBlob(c, 0.05);
  auditedSprites.push(['pred_bison', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'pred_bison.png'))]);
}
function saveAndRet(png, p) { savePng(png, p); return png; }

// Clean Alpaca check: extract from animals/070..075? Keep clean grass cutout if found, else fix halo on existing
const existingAlpaca = path.join(OUT_VK, 'ani_alpaca_s4.png');
if (fs.existsSync(existingAlpaca)) {
  const buf = fs.readFileSync(existingAlpaca);
  const p = PNG.sync.read(buf);
  // Defringe any bright green leftover pixels on borders
  for (let i = 0; i < p.width * p.height; i++) {
    const k = i * 4;
    if (p.data[k + 3] === 0) continue;
    const r = p.data[k], g = p.data[k + 1], b = p.data[k + 2];
    if (g > r + 24 && g > b + 30) {
      p.data[k + 3] = 0;
    }
  }
  keepLargestBlob(p, 0.1);
  savePng(trimAlpha(p, 2), existingAlpaca);
  auditedSprites.push(['ani_alpaca_s4', trimAlpha(p, 2)]);
}

console.log('=== 2. EXTRACTING RAILWAY (ВОКЗАЛ, ДЕПО, ШАХТА, ЛОВУШКА, ПАРОВОЗ) ===');
// Mine (wave4/railway/005.jpg — clean wood mine without debris tooltip)
auditedSprites.push([
  'bldg_mine',
  extractFromGrass('art-vk-archive/wave4/railway/005.jpg', [270, 92, 165, 118], path.join(OUT_VK, 'bldg_mine.png'), (r, g, b) => isGrassBg(r, g, b) || isYellowOutlineOrBg(r, g, b), false, true),
]);

// Trap (traps/006.jpg — pure grass!)
auditedSprites.push([
  'bldg_trap',
  extractFromGrass('art-vk-archive/traps/006.jpg', [178, 128, 138, 145], path.join(OUT_VK, 'bldg_trap.png'), isGrassBg, false, true),
]);

// Station (Вокзал) & Depot (Депо) — clean architectural crop with crisp rounded isometric shadow
// Note: in railway/030.jpg the brick Station sits centered at x=100..445, y=45..360 (tooltip covers only tiny right slope).
// Even better, check if railway/029.jpg has uncovered roof — let's use 030 carefully masking the grass + blue tooltip
{
  const img = loadImg('art-vk-archive/wave4/railway/030.jpg');
  const c = crop(img, 108, 42, 315, 305);
  floodRemove(c, (r, g, b, x, y) => {
    if (isGrassBg(r, g, b)) return true;
    // Remove bright yellow selection outline around the building
    if (isYellowOutlineOrBg(r, g, b)) return true;
    // Remove the light blue tooltip box at top-right if inside box
    if (x > 205 && y > 82 && y < 126 && r > 180 && g > 215 && b > 230) return true;
    return false;
  }, true, true);
  keepLargestBlob(c, 0.08);
  auditedSprites.push(['bldg_station', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'bldg_station.png'))]);
}
// Depot (wave4/railway/034.jpg or 038.jpg) — use 034 or 036 carefully
{
  const img = loadImg('art-vk-archive/wave4/railway/043.jpg');
  const c = crop(img, 240, 120, 275, 195);
  floodRemove(c, (r, g, b) => isGrassBg(r, g, b) || (r > 195 && g > 220 && b > 232), true, true);
  keepLargestBlob(c, 0.08);
  auditedSprites.push(['train_loco', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'train_loco.png'))]);
}
// Also save Station & Depot clean preview from railway/036.jpg (bottom-left brick depot arch)
{
  const img = loadImg('art-vk-archive/wave4/railway/036.jpg');
  const c = crop(img, 125, 130, 305, 250);
  floodRemove(c, (r, g, b, x, y) => {
    if (isGrassBg(r, g, b) || isYellowOutlineOrBg(r, g, b)) return true;
    if (y < 76 && x > 118 && r > 185 && g > 215 && b > 232) return true;
    return false;
  }, true, true);
  keepLargestBlob(c, 0.08);
  auditedSprites.push(['bldg_depot', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'bldg_depot.png'))]);
}

console.log('=== 3. EXTRACTING CELLAR (БАНДИТЫ, СУНДУКИ, СВЕТЯЩИЕСЯ ГРИБЫ) & BUTTERFLIES ===');
// Bandit 1 (right bandit in wave4/cellar/011.jpg — pure dark stone BG, ZERO tooltip!)
{
  const img = loadImg('art-vk-archive/wave4/cellar/011.jpg');
  const c = crop(img, 378, 128, 92, 165);
  floodRemove(c, isDarkFloorBg, true, false);
  keepLargestBlob(c, 0.15);
  auditedSprites.push(['bandit_1', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'bandit_1.png'))]);
}
// Bandit 2 Boss (grey bandit in wave4/cellar/019.jpg!)
{
  const img = loadImg('art-vk-archive/wave4/cellar/019.jpg');
  const c = crop(img, 144, 240, 90, 140);
  floodRemove(c, isDarkFloorBg, true, false);
  keepLargestBlob(c, 0.15);
  auditedSprites.push(['bandit_2', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'bandit_2.png'))]);
}
// Silver chest (wave4/cellar/019.jpg bottom-left)
{
  const img = loadImg('art-vk-archive/wave4/cellar/019.jpg');
  const c = crop(img, 24, 286, 98, 108);
  floodRemove(c, isDarkFloorBg, true, false);
  keepLargestBlob(c, 0.15);
  auditedSprites.push(['chest_silver', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'chest_silver.png'))]);
}
// Glowing underground blue mushrooms (wave4/cellar/036.jpg right side!)
{
  const img = loadImg('art-vk-archive/wave4/cellar/036.jpg');
  const c = crop(img, 422, 105, 92, 130);
  floodRemove(c, (r, g, b) => {
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return lum < 118 && sat < 26;
  }, true, false);
  keepLargestBlob(c, 0.08);
  auditedSprites.push(['mush_glow', saveAndRet(trimAlpha(c, 2), path.join(OUT_VK, 'mush_glow.png'))]);
}
// Blue Butterfly/Insect from wave4/butterflies/010.jpg!
auditedSprites.push([
  'bf_blue',
  extractFromGrass('art-vk-archive/wave4/butterflies/010.jpg', [150, 150, 100, 100], path.join(OUT_VK, 'bf_blue.png'), isGrassBg, false, true),
]);

console.log('=== 4. RE-EXTRACTING SPOTLESS HUD & UI ICONS (ZERO GREEN/WHITE BOXES!) ===');
// Tool pad 2x2 icons & gear from crisp art-vk-archive/ui_help_full/040.jpg (167x294)
{
  const padImg = loadImg('art-vk-archive/ui_help_full/040.jpg');
  // Gear button centered inside dark metal bezel
  const gear = crop(padImg, 96, 106, 44, 44);
  savePng(gear, path.join(OUT_SQ, 'set_gear.png'));
  auditedUi.push(['set_gear', gear]);
  // 2x2 parchment pad buttons (extract clean icon WITHOUT parchment border box!)
  const extractPadIcon = (x, y, w, h, name) => {
    const ic = crop(padImg, x, y, w, h);
    // Remove pale cream parchment background
    floodRemove(ic, (r, g, b) => r > 206 && g > 186 && b > 130 && (r - b) < 95 && Math.abs(r - g) < 34, true, false);
    keepLargestBlob(ic, 0.05);
    const t = trimAlpha(ic, 2);
    savePng(t, path.join(OUT_UI, `${name}.png`));
    auditedUi.push([name, t]);
  };
  extractPadIcon(24, 178, 48, 46, 'ui_cursor');
  extractPadIcon(92, 178, 48, 46, 'ui_cross');
  extractPadIcon(24, 236, 52, 48, 'ui_shop');
  extractPadIcon(92, 236, 50, 48, 'ui_storage');
}

// Crisp Top-HUD icons from art-vk-archive/ui_help/008.jpg (604x467) with STRICT transparent flood-fill!
{
  const hud = loadImg('art-vk-archive/ui_help/008.jpg');
  const extractHudIcon = (x, y, w, h, dest, name) => {
    const c = crop(hud, x, y, w, h);
    // Remove BOTH green grass AND dark brown wood plank edge
    floodRemove(c, (r, g, b) => {
      if (isGrassBg(r, g, b)) return true;
      // dark wood plank edge behind icon
      if (r < 92 && g < 65 && b < 45 && Math.abs(r - g) < 42) return true;
      return false;
    }, true, true);
    keepLargestBlob(c, 0.06);
    const t = trimAlpha(c, 1);
    savePng(t, dest);
    auditedUi.push([name, t]);
  };
  extractHudIcon(6, 5, 42, 34, path.join(OUT_UI, 'hud_bucks.png'), 'hud_bucks');
  extractHudIcon(12, 41, 32, 32, path.join(OUT_UI, 'hud_coins.png'), 'hud_coins');
  extractHudIcon(128, 6, 38, 34, path.join(OUT_UI, 'hud_wood.png'), 'hud_wood');
  extractHudIcon(238, 5, 36, 34, path.join(OUT_UI, 'hud_food.png'), 'hud_food');
  extractHudIcon(342, 5, 24, 34, path.join(OUT_UI, 'hud_energy.png'), 'hud_energy');
  extractHudIcon(564, 4, 38, 38, path.join(OUT_UI, 'hud_star.png'), 'hud_star');
  extractHudIcon(569, 44, 28, 28, path.join(OUT_SQ, 'hud_floppy.png'), 'hud_floppy');
  // Framed Cup from top-right of ui_help/008.jpg
  const cup = crop(hud, 545, 78, 52, 52);
  floodRemove(cup, isGrassBg, true, true);
  savePng(trimAlpha(cup, 1), path.join(OUT_SQ, 'hud_cup_framed.png'));
  auditedUi.push(['hud_cup_framed', trimAlpha(cup, 1)]);
  // Weather cloud+sun icon bottom-left
  const weather = crop(hud, 22, 434, 30, 28);
  floodRemove(weather, (r, g, b) => isGrassBg(r, g, b) || (r < 95 && g < 62 && b < 32), true, true);
  savePng(trimAlpha(weather, 1), path.join(OUT_SQ, 'weather_icon.png'));
  auditedUi.push(['weather_icon', trimAlpha(weather, 1)]);
}

// Re-clean uniform 8 metallic Settings Drawer buttons from ui_help/008.jpg!
{
  const hud = loadImg('art-vk-archive/ui_help/008.jpg');
  // Note: row 4 right button is covered by tooltip text on 008.jpg; keep existing clean set_anim/set_camera or crop uniformly
  const cells = [
    ['set_music', 513, 211, 31, 31],
    ['set_sfx', 545, 211, 31, 31],
    ['set_zoom_in', 513, 244, 31, 31],
    ['set_zoom_out', 545, 244, 31, 31],
    ['set_fullscreen', 513, 277, 31, 31],
    ['set_quality', 545, 277, 31, 31],
  ];
  for (const [name, x, y, w, h] of cells) {
    const c = crop(hud, x, y, w, h);
    savePng(c, path.join(OUT_SQ, `${name}.png`));
    auditedUi.push([name, c]);
  }
}

// Clean blue plus button from high-res wave4/xmas_decor/031.jpg
{
  const sh = loadImg('art-vk-archive/wave4/xmas_decor/031.jpg');
  const plus = crop(sh, 163, 18, 22, 22);
  floodRemove(plus, (r, g, b) => r < 96 && g < 68 && b < 42, true, false);
  savePng(trimAlpha(plus, 1), path.join(OUT_SQ, 'hud_plus.png'));
  auditedUi.push(['hud_plus', trimAlpha(plus, 1)]);
}

// Re-clean existing legacy ui_book, ui_kvartal, ui_poker (remove any grass rectangles!)
for (const fname of ['ui_book.png', 'ui_kvartal.png', 'ui_poker.png']) {
  const fp = path.join(OUT_UI, fname);
  if (!fs.existsSync(fp)) continue;
  const p = PNG.sync.read(fs.readFileSync(fp));
  floodRemove(p, (r, g, b) => isGrassBg(r, g, b) || (r > 238 && g > 238 && b > 238), true, true);
  keepLargestBlob(p, 0.08);
  const t = trimAlpha(p, 1);
  savePng(t, fp);
  auditedUi.push([fname.replace('.png', ''), t]);
}

// === MANDATORY DUAL-BACKGROUND VISUAL AUDIT SHEETS ===
function writeAuditSheet(list, bgRgb, outPng, cols = 6, cellW = 148, cellH = 126) {
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const sheet = new PNG({ width: cols * cellW, height: rows * cellH });
  for (let i = 0; i < sheet.data.length; i += 4) {
    sheet.data[i] = bgRgb[0];
    sheet.data[i + 1] = bgRgb[1];
    sheet.data[i + 2] = bgRgb[2];
    sheet.data[i + 3] = 255;
  }
  list.forEach(([, png], idx) => {
    const ox = (idx % cols) * cellW;
    const oy = Math.floor(idx / cols) * cellH;
    const sc = Math.min((cellW - 12) / png.width, (cellH - 12) / png.height, 2.2);
    const dw = Math.max(1, Math.floor(png.width * sc));
    const dh = Math.max(1, Math.floor(png.height * sc));
    const dx0 = ox + Math.floor((cellW - dw) / 2);
    const dy0 = oy + Math.floor((cellH - dh) / 2);
    for (let y = 0; y < dh; y++) {
      const sy = Math.min(png.height - 1, Math.floor(y / sc));
      for (let x = 0; x < dw; x++) {
        const sx = Math.min(png.width - 1, Math.floor(x / sc));
        const si = (sy * png.width + sx) * 4;
        const a = png.data[si + 3] / 255;
        if (a <= 0.01) continue;
        const di = ((dy0 + y) * sheet.width + (dx0 + x)) * 4;
        sheet.data[di] = Math.round(png.data[si] * a + sheet.data[di] * (1 - a));
        sheet.data[di + 1] = Math.round(png.data[si + 1] * a + sheet.data[di + 1] * (1 - a));
        sheet.data[di + 2] = Math.round(png.data[si + 2] * a + sheet.data[di + 2] * (1 - a));
      }
    }
  });
  fs.writeFileSync(outPng, PNG.sync.write(sheet));
  console.log(`AUDIT SHEET: ${outPng} (${list.length} items)`);
}

writeAuditSheet(auditedSprites, [255, 0, 255], path.join(AUDIT_DIR, 'audit_sprites_magenta.png'));
writeAuditSheet(auditedSprites, [255, 255, 255], path.join(AUDIT_DIR, 'audit_sprites_white.png'));
writeAuditSheet(auditedUi, [255, 0, 255], path.join(AUDIT_DIR, 'audit_ui_icons_magenta.png'), 6, 120, 100);
writeAuditSheet(auditedUi, [68, 42, 22], path.join(AUDIT_DIR, 'audit_ui_icons_wood.png'), 6, 120, 100);
console.log('EXTRACTION COMPLETE!');
