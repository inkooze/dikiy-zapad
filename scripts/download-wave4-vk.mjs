import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const jpeg = require('jpeg-js');
const { PNG } = require('pngjs');

const ROOT = process.cwd();
const SRC_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\0d6acb0a-6cc3-4cab-baa0-a81ddab1860f\\browser_sandbox\\outputs';
const OUT_BASE = path.join(ROOT, 'art-vk-archive', 'wave4');

const GROUPS = [
  { name: 'cellar', files: ['step_235.json', 'step_238.json'] },
  { name: 'railway', files: ['step_83.json', 'step_241.json'] },
  { name: 'butterflies', files: ['step_244.json', 'step_247.json'] },
  { name: 'expansions', files: ['step_252.json', 'step_279.json'] },
  { name: 'lapland', files: ['step_265.json'] },
  { name: 'xmas_decor', files: ['step_261.json', 'step_271.json', 'step_276.json', 'step_282.json'] },
];

function collectUrls(jsonPath) {
  if (!fs.existsSync(jsonPath)) return [];
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const val = raw.value || raw;
  const items = [];
  const pushItem = (n, url) => {
    if (!url || typeof url !== 'string') return;
    if (!url.includes('vkuserphoto.ru') || url.includes('c5333')) return;
    items.push({ n, url });
  };
  if (Array.isArray(val.viewer)) {
    for (const it of val.viewer) pushItem(it.n ?? items.length + 1, it.bestSrc || it.img);
  }
  if (Array.isArray(val.viewerItems)) {
    for (const it of val.viewerItems) pushItem(it.n ?? items.length + 1, it.img || it.bestSrc);
  }
  return items;
}

async function downloadFile(url, dest, retries = 3) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 2000) return true;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Referer: 'https://vk.ru/',
        },
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1500) throw new Error(`too small: ${buf.length}`);
      fs.writeFileSync(dest, buf);
      return true;
    } catch (err) {
      if (attempt === retries) {
        console.warn(`FAIL ${path.basename(dest)}: ${err.message}`);
        return false;
      }
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
  return false;
}

function buildContactSheet(dir, outPng, cols = 6, cellW = 180, cellH = 135) {
  const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
  if (files.length === 0) return;
  const rows = Math.ceil(files.length / cols);
  const sheet = new PNG({ width: cols * cellW, height: rows * cellH });
  // dark background
  for (let i = 0; i < sheet.data.length; i += 4) {
    sheet.data[i] = 28;
    sheet.data[i + 1] = 28;
    sheet.data[i + 2] = 32;
    sheet.data[i + 3] = 255;
  }

  // tiny 3x5 bitmap digits for labels
  const DIGITS = {
    '0': [0b111, 0b101, 0b101, 0b101, 0b111],
    '1': [0b010, 0b110, 0b010, 0b010, 0b111],
    '2': [0b111, 0b001, 0b111, 0b100, 0b111],
    '3': [0b111, 0b001, 0b111, 0b001, 0b111],
    '4': [0b101, 0b101, 0b111, 0b001, 0b001],
    '5': [0b111, 0b100, 0b111, 0b001, 0b111],
    '6': [0b111, 0b100, 0b111, 0b101, 0b111],
    '7': [0b111, 0b001, 0b010, 0b010, 0b010],
    '8': [0b111, 0b101, 0b111, 0b101, 0b111],
    '9': [0b111, 0b101, 0b111, 0b001, 0b111],
  };

  files.forEach((f, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ox = col * cellW;
    const oy = row * cellH;
    try {
      const buf = fs.readFileSync(path.join(dir, f));
      const dec = buf[0] === 0x89 ? PNG.sync.read(buf) : jpeg.decode(buf, { useTArray: true, tolerantDecoding: true });
      const sw = dec.width;
      const sh = dec.height;
      const pad = 4;
      const maxW = cellW - pad * 2;
      const maxH = cellH - pad * 2 - 14;
      const sc = Math.min(maxW / sw, maxH / sh);
      const dw = Math.max(1, Math.floor(sw * sc));
      const dh = Math.max(1, Math.floor(sh * sc));
      const dx0 = ox + Math.floor((cellW - dw) / 2);
      const dy0 = oy + 14 + Math.floor((maxH - dh) / 2);
      for (let y = 0; y < dh; y++) {
        const sy = Math.min(sh - 1, Math.floor(y / sc));
        for (let x = 0; x < dw; x++) {
          const sx = Math.min(sw - 1, Math.floor(x / sc));
          const si = (sy * sw + sx) * 4;
          const di = ((dy0 + y) * sheet.width + (dx0 + x)) * 4;
          sheet.data[di] = dec.data[si];
          sheet.data[di + 1] = dec.data[si + 1];
          sheet.data[di + 2] = dec.data[si + 2];
          sheet.data[di + 3] = 255;
        }
      }
    } catch {
      // skip corrupt
    }
    // draw index label in top-left of cell
    const numStr = f.replace(/\D+/g, '').slice(-3) || String(idx + 1);
    for (let ci = 0; ci < numStr.length; ci++) {
      const pat = DIGITS[numStr[ci]];
      if (!pat) continue;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (!((pat[r] >> (2 - c)) & 1)) continue;
          for (let sy = 0; sy < 2; sy++) {
            for (let sx = 0; sx < 2; sx++) {
              const px = ox + 4 + ci * 8 + c * 2 + sx;
              const py = oy + 2 + r * 2 + sy;
              const di = (py * sheet.width + px) * 4;
              sheet.data[di] = 255;
              sheet.data[di + 1] = 230;
              sheet.data[di + 2] = 90;
              sheet.data[di + 3] = 255;
            }
          }
        }
      }
    }
  });

  fs.mkdirSync(path.dirname(outPng), { recursive: true });
  fs.writeFileSync(outPng, PNG.sync.write(sheet));
  console.log(`SHEET: ${outPng} (${files.length} items)`);
}

async function runPool(tasks, limit = 8) {
  let i = 0;
  let ok = 0;
  const workers = Array.from({ length: limit }, async () => {
    while (i < tasks.length) {
      const cur = i++;
      if (await tasks[cur]()) ok++;
    }
  });
  await Promise.all(workers);
  return ok;
}

const SCRATCH = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\a7db8112-9bf9-4c94-b69e-9f5ff82e950a\\scratch\\wave4_sheets';
fs.mkdirSync(SCRATCH, { recursive: true });

for (const g of GROUPS) {
  const dir = path.join(OUT_BASE, g.name);
  fs.mkdirSync(dir, { recursive: true });
  const seenUrl = new Set();
  const list = [];
  for (const fn of g.files) {
    for (const it of collectUrls(path.join(SRC_DIR, fn))) {
      const baseKey = it.url.split('?')[0];
      if (seenUrl.has(baseKey)) continue;
      seenUrl.add(baseKey);
      list.push(it);
    }
  }
  const tasks = list.map((it, idx) => {
    const num = String(it.n || idx + 1).padStart(3, '0');
    const dest = path.join(dir, `${num}.jpg`);
    return () => downloadFile(it.url, dest);
  });
  const ok = await runPool(tasks, 8);
  console.log(`GROUP ${g.name}: downloaded ${ok}/${list.length}`);
  buildContactSheet(dir, path.join(SCRATCH, `${g.name}.png`), 6, 170, 128);
}
console.log('WAVE 4 DOWNLOAD DONE!');
