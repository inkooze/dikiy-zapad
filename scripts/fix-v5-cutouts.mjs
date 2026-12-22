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

const cache = new Map();
function loadImg(rel) {
  if (cache.has(rel)) return cache.get(rel);
  const b = fs.readFileSync(path.join(ROOT, rel));
  const d = b[0] === 0x89 ? PNG.sync.read(b) : jpeg.decode(b, { useTArray: true, tolerantDecoding: true });
  cache.set(rel, d);
  return d;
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

function floodRemove(png, matchFn, feather = true, defringeGreen = false) {
  const w = png.width, h = png.height;
  const vis = new Uint8Array(w * h);
  const st = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (vis[i]) return;
    const p = i * 4;
    if (matchFn(png.data[p], png.data[p + 1], png.data[p + 2], x, y)) {
      vis[i] = 1;
      st.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (st.length) {
    const i = st.pop();
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  for (let i = 0; i < w * h; i++) if (vis[i]) png.data[i * 4 + 3] = 0;
  if (feather) {
    const a0 = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) a0[i] = png.data[i * 4 + 3];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (a0[i] === 0) continue;
        let bg = 0;
        if (a0[i - 1] === 0) bg++;
        if (a0[i + 1] === 0) bg++;
        if (a0[i - w] === 0) bg++;
        if (a0[i + w] === 0) bg++;
        if (bg > 0) {
          const p = i * 4;
          const r = png.data[p], g = png.data[p + 1], b = png.data[p + 2];
          if (defringeGreen && g > r + 14 && g > b + 14) {
            png.data[p + 3] = bg >= 2 ? 0 : Math.min(a0[i], 85);
            png.data[p + 1] = Math.round((r + b) / 2);
          } else if (bg >= 3) {
            png.data[p + 3] = Math.min(a0[i], 130);
          }
        }
      }
    }
  }
  return png;
}

function keepLargest(png, ratio = 0.08) {
  const w = png.width, h = png.height;
  const lbl = new Int32Array(w * h);
  const sz = [0];
  let cur = 0;
  for (let i = 0; i < w * h; i++) {
    if (lbl[i] || png.data[i * 4 + 3] < 20) continue;
    cur++;
    let c = 0;
    const st = [i];
    lbl[i] = cur;
    while (st.length) {
      const k = st.pop();
      c++;
      const x = k % w, y = (k / w) | 0;
      const go = (n) => { if (!lbl[n] && png.data[n * 4 + 3] >= 20) { lbl[n] = cur; st.push(n); } };
      if (x > 0) go(k - 1);
      if (x < w - 1) go(k + 1);
      if (y > 0) go(k - w);
      if (y < h - 1) go(k + w);
    }
    sz.push(c);
  }
  let best = 0, bs = 0;
  for (let i = 1; i < sz.length; i++) if (sz[i] > bs) { bs = sz[i]; best = i; }
  for (let i = 0; i < w * h; i++) {
    const l = lbl[i];
    if (l && l !== best && sz[l] < bs * ratio) png.data[i * 4 + 3] = 0;
  }
  return png;
}

function isCream(r, g, b) {
  return r > 214 && g > 205 && b > 175 && Math.abs(r - g) < 28 && (r - b) < 52;
}
function isGrass(r, g, b) {
  return g > r + 26 && g > b + 36 && g > 90 && r < 145 && b < 78;
}
function isYellow(r, g, b) {
  return r > 205 && g > 170 && b < 85 && (r - b) > 130;
}

function save(png, dest) {
  fs.writeFileSync(dest, PNG.sync.write(png));
  console.log(`SAVED ${path.relative(ROOT, dest)} (${png.width}x${png.height})`);
  return png;
}

// Auto-fit strictly INSIDE the cream interior of SQ 4x2 shop grid (755x585)
function extractCardClean(src, col, row, outName) {
  const img = loadImg(src);
  const sx = img.width / 755;
  const sy = img.height / 585;
  // Exact card interior centers (measured visually from xmas_decor/031.jpg):
  // col 0..3 centers ~ 122, 297, 472, 646; width inside borders ~ 124
  // row 0: y 116..226; row 1: y 330..442
  const cx = [125, 298, 472, 644][col];
  const cy = row === 0 ? [120, 224] : [332, 438];
  const x0 = Math.round((cx - 60) * sx);
  const y0 = Math.round(cy[0] * sy);
  const w = Math.round(120 * sx);
  const h = Math.round((cy[1] - cy[0]) * sy);
  const c = crop(img, x0, y0, w, h);
  // First wipe ANY non-cream pixels on outer 3px frame margin just in case of corner pin/ribbon
  floodRemove(c, (r, g, b, x, y) => isCream(r, g, b) || (x <= 1 || y <= 1 || x >= c.width - 2 || y >= c.height - 2), true, false);
  keepLargest(c, 0.05);
  return [outName, save(trimAlpha(c, 2), path.join(OUT_VK, `${outName}.png`))];
}

const spAudit = [];
const uiAudit = [];

console.log('=== RE-CUTTING SHOP CARD SPRITES (ZERO FRAME LINES!) ===');
const x13 = 'art-vk-archive/wave4/xmas_decor/013.jpg';
const x29 = 'art-vk-archive/wave4/xmas_decor/029.jpg';
const x30 = 'art-vk-archive/wave4/xmas_decor/030.jpg';
const x31 = 'art-vk-archive/wave4/xmas_decor/031.jpg';
const x32 = 'art-vk-archive/wave4/xmas_decor/032.jpg';
const x35 = 'art-vk-archive/wave4/xmas_decor/035.jpg';

spAudit.push(extractCardClean(x31, 0, 1, 'obs_wild_pine'));
spAudit.push(extractCardClean(x31, 2, 1, 'obs_wild_pine_alt'));
spAudit.push(extractCardClean(x31, 3, 0, 'ice_heart'));
spAudit.push(extractCardClean(x31, 1, 1, 'ice_fountain'));
spAudit.push(extractCardClean(x32, 3, 0, 'ice_cat'));
spAudit.push(extractCardClean(x13, 3, 0, 'ice_penguin'));
spAudit.push(extractCardClean(x29, 2, 0, 'ice_castle'));
spAudit.push(extractCardClean(x29, 0, 1, 'ice_snowflake'));
spAudit.push(extractCardClean(x29, 2, 1, 'ice_snowman'));
spAudit.push(extractCardClean(x30, 3, 1, 'ice_igloo'));
spAudit.push(extractCardClean(x30, 0, 0, 'ice_fortress'));
spAudit.push(extractCardClean(x35, 2, 1, 'ice_bear_cub'));
spAudit.push(extractCardClean(x31, 0, 0, 'deco_snow_lamp'));

// Also clean obs_wild_oak (trees/010.jpg — exclude neighboring right tree tip!)
{
  const img = loadImg('art-vk-archive/trees/010.jpg');
  const c = crop(img, 148, 108, 114, 178);
  floodRemove(c, (r, g, b, x, y) => {
    if (isGrass(r, g, b)) return true;
    if (y > 142 && g > r + 18 && g < 115) return true;
    return false;
  }, true, true);
  keepLargest(c, 0.25);
  spAudit.push(['obs_wild_oak', save(trimAlpha(c, 2), path.join(OUT_VK, 'obs_wild_oak.png'))]);
}

// Clean frosty snow tree (xmas_decor/044.jpg — exclude left neighboring snow bush!)
{
  const img = loadImg('art-vk-archive/wave4/xmas_decor/044.jpg');
  const c = crop(img, 152, 92, 122, 168);
  floodRemove(c, (r, g, b, x, y) => {
    if (isGrass(r, g, b)) return true;
    // Also remove left small snow tuft and bottom shadow ellipse
    if (x < 28 && y > 96) return true;
    if (y > 140 && g > r + 12 && g < 140) return true;
    return false;
  }, true, true);
  keepLargest(c, 0.25);
  spAudit.push(['obs_wild_pine_snow', save(trimAlpha(c, 2), path.join(OUT_VK, 'obs_wild_pine_snow.png'))]);
}

// Spotless bldg_mine.png (NO blue tooltip!)
{
  const img = loadImg('art-vk-archive/wave4/railway/005.jpg');
  const c = crop(img, 322, 94, 116, 98);
  floodRemove(c, (r, g, b) => isGrass(r, g, b) || isYellow(r, g, b), true, true);
  keepLargest(c, 0.15);
  spAudit.push(['bldg_mine', save(trimAlpha(c, 2), path.join(OUT_VK, 'bldg_mine.png'))]);
}

// Spotless bandit_1 (keep dark hat & hair 100% intact!)
{
  const img = loadImg('art-vk-archive/wave4/cellar/011.jpg');
  const c = crop(img, 384, 134, 86, 156);
  floodRemove(c, (r, g, b, x, y) => {
    // Only flood from dark textured stone floor (avoid removing very dark black outlines/hat inside body)
    if (y > 10 && y < 140 && x > 14 && x < 72) return false;
    const lum = (r + g + b) / 3;
    return lum < 58 && Math.max(r, g, b) - Math.min(r, g, b) < 20;
  }, false, false);
  // Secondary strict corner wipe for grey stone floor around boots
  floodRemove(c, (r, g, b, x, y) => {
    if (y < 92) return false;
    const lum = (r + g + b) / 3;
    return lum < 54 && Math.max(r, g, b) - Math.min(r, g, b) < 22;
  }, false, false);
  keepLargest(c, 0.15);
  spAudit.push(['bandit_1', save(trimAlpha(c, 2), path.join(OUT_VK, 'bandit_1.png'))]);
}

// Spotless bandit_2 (grey boss, protect full body & hat!)
{
  const img = loadImg('art-vk-archive/wave4/cellar/019.jpg');
  const c = crop(img, 146, 244, 84, 138);
  floodRemove(c, (r, g, b) => {
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return lum < 44 && sat < 16;
  }, false, false);
  keepLargest(c, 0.15);
  spAudit.push(['bandit_2', save(trimAlpha(c, 2), path.join(OUT_VK, 'bandit_2.png'))]);
}

// Clean chest_silver (protect metal lid!)
{
  const img = loadImg('art-vk-archive/wave4/cellar/019.jpg');
  const c = crop(img, 26, 286, 94, 108);
  floodRemove(c, (r, g, b) => {
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return lum < 50 && sat < 16;
  }, false, false);
  keepLargest(c, 0.15);
  spAudit.push(['chest_silver', save(trimAlpha(c, 2), path.join(OUT_VK, 'chest_silver.png'))]);
}

// === CLEAN BUTTERFLY FROM orig/butterfly_pink.png + orig/butterfly_red.png ===
for (const bf of ['butterfly_pink', 'butterfly_red']) {
  const fp = path.join(ROOT, 'public', 'assets', 'orig', `${bf}.png`);
  if (fs.existsSync(fp)) spAudit.push([bf, PNG.sync.read(fs.readFileSync(fp))]);
}

console.log('=== RE-CUTTING SPOTLESS UI ICONS (ZERO "85", ZERO STRAY PIXELS!) ===');
// Tool pad 2x2 from art-vk-archive/ui_help_full/040.jpg (167x294)
{
  const pad = loadImg('art-vk-archive/ui_help_full/040.jpg');
  // Gear button centered inside dark bezel (exact pixel bounds)
  const gear = crop(pad, 99, 110, 38, 38);
  uiAudit.push(['set_gear', save(gear, path.join(OUT_SQ, 'set_gear.png'))]);

  const cutPad = (x, y, w, h, name, killRedEdge = false) => {
    const ic = crop(pad, x, y, w, h);
    floodRemove(ic, (r, g, b, px, py) => {
      if (killRedEdge && py > h - 6 && r > 170 && g < 70 && b < 70) return true;
      // Pale parchment cream inside button
      if (r > 195 && g > 175 && b > 118 && (r - b) < 98 && Math.abs(r - g) < 34) return true;
      // Button outer bevel border
      if (px <= 1 || py <= 1 || px >= w - 2 || py >= h - 2) {
        if (r > 130 && g > 105 && b > 60) return true;
      }
      return false;
    }, true, false);
    keepLargest(ic, 0.08);
    uiAudit.push([name, save(trimAlpha(ic, 1), path.join(OUT_UI, `${name}.png`))]);
  };
  // Tighter bounds inside the 4 parchment buttons (zero border lines, zero red box!)
  cutPad(32, 180, 42, 42, 'ui_cursor');
  cutPad(95, 180, 42, 42, 'ui_cross', true);
  cutPad(32, 238, 46, 44, 'ui_shop');
  cutPad(95, 238, 46, 44, 'ui_storage');
}

// Top HUD icons from art-vk-archive/ui_help/008.jpg (604x467)
{
  const hud = loadImg('art-vk-archive/ui_help/008.jpg');
  const cutHud = (x, y, w, h, dest, name, killExtraFn = null) => {
    const c = crop(hud, x, y, w, h);
    floodRemove(c, (r, g, b, px, py) => {
      if (killExtraFn && killExtraFn(r, g, b, px, py)) return true;
      if (isGrass(r, g, b)) return true;
      if (r < 96 && g < 68 && b < 46 && Math.abs(r - g) < 42) return true;
      return false;
    }, true, true);
    keepLargest(c, 0.14);
    uiAudit.push([name, save(trimAlpha(c, 1), dest)]);
  };
  cutHud(8, 6, 36, 30, path.join(OUT_UI, 'hud_bucks.png'), 'hud_bucks');
  cutHud(14, 42, 28, 30, path.join(OUT_UI, 'hud_coins.png'), 'hud_coins');
  cutHud(129, 7, 34, 30, path.join(OUT_UI, 'hud_wood.png'), 'hud_wood');
  // Tight right edge so the "2" from "234K" is NEVER included!
  cutHud(239, 6, 29, 32, path.join(OUT_UI, 'hud_food.png'), 'hud_food');
  // Tight right edge so the blue energy bar pixel is NEVER included!
  cutHud(343, 6, 17, 32, path.join(OUT_UI, 'hud_energy.png'), 'hud_energy');
  cutHud(571, 46, 24, 24, path.join(OUT_SQ, 'hud_floppy.png'), 'hud_floppy');
  cutHud(547, 81, 48, 48, path.join(OUT_SQ, 'hud_cup_framed.png'), 'hud_cup_framed');
  cutHud(24, 437, 25, 22, path.join(OUT_SQ, 'weather_icon.png'), 'weather_icon');

  // hud_star: erase the baked "85" in the middle cleanly with smooth gold fill!
  const star = crop(hud, 565, 5, 36, 35);
  floodRemove(star, isGrass, true, true);
  keepLargest(star, 0.25);
  const stTrim = trimAlpha(star, 1);
  // Smooth warm gold fill over inner digit box (dark pixels in center region)
  for (let y = 7; y < stTrim.height - 8; y++) {
    for (let x = 9; x < stTrim.width - 9; x++) {
      const p = (y * stTrim.width + x) * 4;
      const r = stTrim.data[p], g = stTrim.data[p + 1], b = stTrim.data[p + 2];
      // Replace dark ink digits ("85") and AA fringe with bright warm star gold gradient
      if (r < 215 || g < 185 || b > 140) {
        const t = y / stTrim.height;
        stTrim.data[p] = 255;
        stTrim.data[p + 1] = Math.round(234 - t * 34);
        stTrim.data[p + 2] = Math.round(112 - t * 38);
      }
    }
  }
  uiAudit.push(['hud_star', save(stTrim, path.join(OUT_UI, 'hud_star.png'))]);
}

// Clean blue plus icon directly from wave4/xmas_decor/031.jpg (tight inside border, zero wood lines!)
{
  const sh = loadImg('art-vk-archive/wave4/xmas_decor/031.jpg');
  const plus = crop(sh, 166, 22, 17, 17);
  floodRemove(plus, (r, g, b) => r < 110 && g < 85 && b < 70, true, false);
  keepLargest(plus, 0.3);
  uiAudit.push(['hud_plus', save(trimAlpha(plus, 1), path.join(OUT_SQ, 'hud_plus.png'))]);
}

// Uniform crisp square Settings Drawer buttons (centered inside exact bezel!)
{
  const hud = loadImg('art-vk-archive/ui_help/008.jpg');
  const cells = [
    ['set_music', 515, 214, 28, 28],
    ['set_sfx', 547, 214, 28, 28],
    ['set_zoom_in', 515, 246, 28, 28],
    ['set_zoom_out', 547, 246, 28, 28],
    ['set_fullscreen', 515, 279, 28, 28],
    ['set_quality', 547, 279, 28, 28],
  ];
  for (const [name, x, y, w, h] of cells) {
    const c = crop(hud, x, y, w, h);
    uiAudit.push([name, save(c, path.join(OUT_SQ, `${name}.png`))]);
  }
  // Clean camera & anim icons from existing set_camera/set_anim cropped to 28x28 uniform square
  for (const name of ['set_camera', 'set_anim']) {
    const fp = path.join(OUT_SQ, `${name}.png`);
    if (!fs.existsSync(fp)) continue;
    const p = PNG.sync.read(fs.readFileSync(fp));
    const cx = Math.max(0, Math.floor((p.width - 28) / 2));
    const cy = Math.max(0, Math.floor((p.height - 28) / 2));
    uiAudit.push([name, save(crop(p, cx, cy, Math.min(28, p.width), Math.min(28, p.height)), fp)]);
  }
}

// Re-save clean dual audit sheets
function writeSheet(list, bg, outPng, cols = 6, cw = 136, ch = 114) {
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const sh = new PNG({ width: cols * cw, height: rows * ch });
  for (let i = 0; i < sh.data.length; i += 4) { sh.data[i] = bg[0]; sh.data[i + 1] = bg[1]; sh.data[i + 2] = bg[2]; sh.data[i + 3] = 255; }
  list.forEach(([, png], idx) => {
    const ox = (idx % cols) * cw, oy = Math.floor(idx / cols) * ch;
    const sc = Math.min((cw - 10) / png.width, (ch - 10) / png.height, 2.5);
    const dw = Math.max(1, Math.floor(png.width * sc)), dh = Math.max(1, Math.floor(png.height * sc));
    const dx0 = ox + Math.floor((cw - dw) / 2), dy0 = oy + Math.floor((ch - dh) / 2);
    for (let y = 0; y < dh; y++) {
      const sy = Math.min(png.height - 1, Math.floor(y / sc));
      for (let x = 0; x < dw; x++) {
        const sx = Math.min(png.width - 1, Math.floor(x / sc));
        const si = (sy * png.width + sx) * 4;
        const a = png.data[si + 3] / 255;
        if (a <= 0.01) continue;
        const di = ((dy0 + y) * sh.width + (dx0 + x)) * 4;
        sh.data[di] = Math.round(png.data[si] * a + sh.data[di] * (1 - a));
        sh.data[di + 1] = Math.round(png.data[si + 1] * a + sh.data[di + 1] * (1 - a));
        sh.data[di + 2] = Math.round(png.data[si + 2] * a + sh.data[di + 2] * (1 - a));
      }
    }
  });
  fs.writeFileSync(outPng, PNG.sync.write(sh));
}

writeSheet(spAudit, [255, 0, 255], path.join(AUDIT_DIR, 'audit_v2_sprites_magenta.png'));
writeSheet(spAudit, [255, 255, 255], path.join(AUDIT_DIR, 'audit_v2_sprites_white.png'));
writeSheet(uiAudit, [255, 0, 255], path.join(AUDIT_DIR, 'audit_v2_ui_magenta.png'), 6, 110, 96);
writeSheet(uiAudit, [68, 42, 22], path.join(AUDIT_DIR, 'audit_v2_ui_wood.png'), 6, 110, 96);
console.log('V2 CLEANUP DONE!');
