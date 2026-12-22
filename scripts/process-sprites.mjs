import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW_DIR = path.join(ROOT, 'art-raw');
const SPRITES_DIR = path.join(ROOT, 'public', 'assets', 'sprites');
const PORTRAITS_DIR = path.join(ROOT, 'public', 'assets', 'portraits');

fs.mkdirSync(SPRITES_DIR, { recursive: true });
fs.mkdirSync(PORTRAITS_DIR, { recursive: true });

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function getPixel(png, x, y) {
  const idx = (png.width * y + x) << 2;
  return [png.data[idx], png.data[idx + 1], png.data[idx + 2], png.data[idx + 3]];
}

function detectBgColor(png) {
  const w = png.width;
  const h = png.height;
  const samples = [
    getPixel(png, 2, 2),
    getPixel(png, w - 3, 2),
    getPixel(png, 2, h - 3),
    getPixel(png, w - 3, h - 3),
    getPixel(png, Math.floor(w / 2), 2),
    getPixel(png, 2, Math.floor(h / 2)),
  ];
  let r = 0, g = 0, b = 0;
  for (const s of samples) {
    r += s[0];
    g += s[1];
    b += s[2];
  }
  r = Math.round(r / samples.length);
  g = Math.round(g / samples.length);
  b = Math.round(b / samples.length);
  const isMagenta = r > 180 && b > 180 && g < 110;
  return { r, g, b, isMagenta };
}

function bilinearResize(src, targetW, targetH) {
  const dst = new PNG({ width: targetW, height: targetH });
  const sw = src.width;
  const sh = src.height;
  for (let y = 0; y < targetH; y++) {
    const sy = ((y + 0.5) * sh) / targetH - 0.5;
    const y0 = Math.max(0, Math.floor(sy));
    const y1 = Math.min(sh - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));

    for (let x = 0; x < targetW; x++) {
      const sx = ((x + 0.5) * sw) / targetW - 0.5;
      const x0 = Math.max(0, Math.floor(sx));
      const x1 = Math.min(sw - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));

      const i00 = (y0 * sw + x0) << 2;
      const i10 = (y0 * sw + x1) << 2;
      const i01 = (y1 * sw + x0) << 2;
      const i11 = (y1 * sw + x1) << 2;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const a00 = src.data[i00 + 3];
      const a10 = src.data[i10 + 3];
      const a01 = src.data[i01 + 3];
      const a11 = src.data[i11 + 3];

      const outA = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      const di = (y * targetW + x) << 2;

      if (outA <= 0.5) {
        dst.data[di] = 0;
        dst.data[di + 1] = 0;
        dst.data[di + 2] = 0;
        dst.data[di + 3] = 0;
      } else {
        const wa00 = w00 * a00;
        const wa10 = w10 * a10;
        const wa01 = w01 * a01;
        const wa11 = w11 * a11;
        const wSum = wa00 + wa10 + wa01 + wa11;
        dst.data[di] = Math.round((src.data[i00] * wa00 + src.data[i10] * wa10 + src.data[i01] * wa01 + src.data[i11] * wa11) / wSum);
        dst.data[di + 1] = Math.round((src.data[i00 + 1] * wa00 + src.data[i10 + 1] * wa10 + src.data[i01 + 1] * wa01 + src.data[i11 + 1] * wa11) / wSum);
        dst.data[di + 2] = Math.round((src.data[i00 + 2] * wa00 + src.data[i10 + 2] * wa10 + src.data[i01 + 2] * wa01 + src.data[i11 + 2] * wa11) / wSum);
        dst.data[di + 3] = Math.round(outA);
      }
    }
  }
  return dst;
}

function cropAndResize(png, maxDim) {
  let minX = png.width, minY = png.height, maxX = 0, maxY = 0;
  let opaque = 0;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const a = png.data[((y * png.width + x) << 2) + 3];
      if (a > 12) {
        opaque++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (opaque === 0 || maxX <= minX || maxY <= minY) {
    return { png, ratio: 0 };
  }
  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(png.width - 1, maxX + pad);
  maxY = Math.min(png.height - 1, maxY + pad);

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = new PNG({ width: cw, height: ch });
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((y + minY) * png.width + (x + minX)) << 2;
      const di = (y * cw + x) << 2;
      cropped.data[di] = png.data[si];
      cropped.data[di + 1] = png.data[si + 1];
      cropped.data[di + 2] = png.data[si + 2];
      cropped.data[di + 3] = png.data[si + 3];
    }
  }
  const scale = Math.min(1, maxDim / Math.max(cw, ch));
  const tw = Math.max(1, Math.round(cw * scale));
  const th = Math.max(1, Math.round(ch * scale));
  const finalPng = scale < 1 ? bilinearResize(cropped, tw, th) : cropped;
  return { png: finalPng, ratio: opaque / (png.width * png.height) };
}

function removeBackground(png) {
  const w = png.width;
  const h = png.height;
  const bg = detectBgColor(png);
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);

  const hardThresh = bg.isMagenta ? 95 : 46;
  const softThresh = bg.isMagenta ? 155 : 78;

  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  function enqueue(x, y) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    const i = p << 2;
    const r = png.data[i], g = png.data[i + 1], b = png.data[i + 2];
    const dist = colorDist(r, g, b, bg.r, bg.g, bg.b);
    const magentaLike = bg.isMagenta && r > 140 && b > 140 && g < Math.min(r, b) - 35;
    if (dist <= hardThresh || magentaLike) {
      visited[p] = 1;
      isBg[p] = 1;
      queue[tail++] = p;
    }
  }

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Zero out flood-filled background pixels
  for (let p = 0; p < w * h; p++) {
    if (isBg[p]) {
      const i = p << 2;
      png.data[i + 3] = 0;
    }
  }

  // Also strip isolated magenta holes inside magenta-backed sprites (like sheep legs / ice gaps)
  if (bg.isMagenta) {
    for (let p = 0; p < w * h; p++) {
      if (isBg[p]) continue;
      const i = p << 2;
      const r = png.data[i], g = png.data[i + 1], b = png.data[i + 2];
      const dist = colorDist(r, g, b, bg.r, bg.g, bg.b);
      if (dist <= 95 || (r > 165 && b > 165 && g < Math.min(r, b) - 55)) {
        png.data[i + 3] = 0;
        isBg[p] = 1;
      }
    }
  }

  // Feather edges adjacent to transparent pixels and despill magenta/white fringe
  const toFeather = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (isBg[p]) continue;
      const adjBg = isBg[p - 1] || isBg[p + 1] || isBg[p - w] || isBg[p + w];
      if (!adjBg) continue;
      const i = p << 2;
      const r = png.data[i], g = png.data[i + 1], b = png.data[i + 2];
      const dist = colorDist(r, g, b, bg.r, bg.g, bg.b);
      if (dist < softThresh) {
        const t = Math.max(0, Math.min(1, (dist - hardThresh * 0.65) / (softThresh - hardThresh * 0.65)));
        toFeather.push([i, t]);
      } else if (bg.isMagenta && r > g + 15 && b > g + 15) {
        // Despill magenta fringe
        const avg = Math.round((r + b) / 2);
        png.data[i] = Math.min(r, Math.round(r * 0.4 + g * 0.6));
        png.data[i + 2] = Math.min(b, Math.round(b * 0.4 + g * 0.6));
        if (avg - g > 60) png.data[i + 3] = Math.min(png.data[i + 3], 180);
      }
    }
  }
  for (const [i, t] of toFeather) {
    png.data[i + 3] = Math.round(png.data[i + 3] * t);
    if (bg.isMagenta) {
      png.data[i] = Math.min(png.data[i], png.data[i + 1] + 25);
      png.data[i + 2] = Math.min(png.data[i + 2], png.data[i + 1] + 25);
    }
  }

  return bg;
}

function getTargetMaxDim(name) {
  if (name.startsWith('bldg_')) return 290;
  if (name === 'train_locomotive') return 260;
  if (name.startsWith('env_')) return 180;
  if (name.startsWith('avatar_')) return 140;
  if (name.startsWith('deco_')) return 160;
  if (name.startsWith('animal_')) return 130;
  if (name.startsWith('pred_')) return 130;
  return 180;
}

const files = fs.existsSync(RAW_DIR)
  ? fs.readdirSync(RAW_DIR).filter((f) => f.toLowerCase().endsWith('.png'))
  : [];

if (files.length === 0) {
  console.log('No PNG files found in art-raw/.');
  process.exit(0);
}

for (const file of files) {
  const base = path.basename(file, path.extname(file));
  const rawPath = path.join(RAW_DIR, file);
  const data = fs.readFileSync(rawPath);
  const png = PNG.sync.read(data);

  if (base === 'splash_bg') {
    const scale = Math.min(1, 1280 / png.width);
    const out = scale < 1
      ? bilinearResize(png, Math.round(png.width * scale), Math.round(png.height * scale))
      : png;
    const outPath = path.join(PORTRAITS_DIR, `${base}.png`);
    fs.writeFileSync(outPath, PNG.sync.write(out));
    console.log(`[PORTRAIT] ${base}.png -> ${out.width}x${out.height}`);
    continue;
  }

  if (base.startsWith('portrait_')) {
    const out = bilinearResize(png, 256, 256);
    const outPath = path.join(PORTRAITS_DIR, `${base}.png`);
    fs.writeFileSync(outPath, PNG.sync.write(out));
    console.log(`[PORTRAIT] ${base}.png -> ${out.width}x${out.height}`);
    continue;
  }

  const bg = removeBackground(png);
  const maxDim = getTargetMaxDim(base);
  const { png: out, ratio } = cropAndResize(png, maxDim);
  const outPath = path.join(SPRITES_DIR, `${base}.png`);
  fs.writeFileSync(outPath, PNG.sync.write(out));
  console.log(
    `[SPRITE] ${base}.png (bg=${bg.isMagenta ? 'MAGENTA' : `rgb(${bg.r},${bg.g},${bg.b})`}) -> ${out.width}x${out.height}, opaque=${(ratio * 100).toFixed(1)}%`
  );
}
