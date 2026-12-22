import fs from 'node:fs';
import path from 'node:path';

const JSON_DIR = 'C:\\Users\\Роман\\.gemini\\antigravity\\brain\\0d6acb0a-6cc3-4cab-baa0-a81ddab1860f\\browser_sandbox\\outputs';
const OUT_ROOT = path.resolve('art-vk-archive');

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(JSON_DIR, name), 'utf8')).value;
}

function cleanUrl(u) {
  if (!u || typeof u !== 'string') return null;
  const s = u.replace(/\\u0026/g, '&').trim();
  return s.startsWith('http') ? s : null;
}

function normEntry(x) {
  if (!x) return null;
  const url = cleanUrl(x.bestSrc || x.imgUrl || x.img || x.thumb);
  if (!url) return null;
  const pid = String(x.pid || x.n || x.i || url.slice(-24));
  const caption = String(x.text || x.cap || '').replace(/\s+/g, ' ').trim();
  // Filter out tiny author avatars on .png
  if (/\.png(\?|$)/i.test(url) && !/wiki/i.test(url) && url.includes('sun1-89')) return null;
  return { pid, url, caption };
}

function mergeDedup(lists) {
  const seen = new Set();
  const seenUrl = new Set();
  const out = [];
  for (const list of lists) {
    for (const raw of list || []) {
      const it = normEntry(raw);
      if (!it) continue;
      if (seen.has(it.pid) || seenUrl.has(it.url)) continue;
      seen.add(it.pid);
      seenUrl.add(it.url);
      out.push(it);
    }
  }
  return out;
}

const s171 = readJson('step_171.json');
const s173 = readJson('step_173.json');
const s176 = readJson('step_176.json');
const s178 = readJson('step_178.json');
const s181 = readJson('step_181.json');
const s184 = readJson('step_184.json');
const s195 = readJson('step_195.json');
const s198 = readJson('step_198.json');
const s210 = readJson('step_210.json');
const s213 = readJson('step_213.json');
const s216 = readJson('step_216.json');
const s220 = readJson('step_220.json');
let s34 = null;
try { s34 = readJson('step_34.json'); } catch {}

const categories = {
  salon: mergeDedup([s171.urls, s173.urls]),
  forest: mergeDedup([s176.urls, s178.urls]),
  building_skins: mergeDedup([s181.urls]),
  workshop: mergeDedup([s184.urls]),
  flowers: mergeDedup([s195.viewer, s216.viewer, s220.viewer]),
  north: mergeDedup([s198.viewer]),
  ui_help_full: mergeDedup([s210.viewer, s34?.items || s34?.viewer || s34?.urls || [], s213.viewer]),
};

const manifest = [];
const meta = {};
for (const [cat, items] of Object.entries(categories)) {
  const dir = path.join(OUT_ROOT, cat);
  fs.mkdirSync(dir, { recursive: true });
  meta[cat] = [];
  items.forEach((it, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const file = path.join(dir, `${num}.jpg`);
    manifest.push({ cat, num, url: it.url, file, caption: it.caption });
    meta[cat].push({ num, pid: it.pid, file: `${cat}/${num}.jpg`, caption: it.caption });
  });
  console.log(`${cat}: ${items.length} URLs queued`);
}

fs.writeFileSync(path.join(OUT_ROOT, 'wave3_meta.json'), JSON.stringify(meta, null, 2));

async function downloadOne(item) {
  if (fs.existsSync(item.file) && fs.statSync(item.file).size > 4000) {
    return { ok: true, skipped: true };
  }
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    'Referer': 'https://vk.ru/',
    'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(item.url, { headers, signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2000) throw new Error(`Too small: ${buf.length}`);
      fs.writeFileSync(item.file, buf);
      return { ok: true, size: buf.length };
    } catch (err) {
      if (attempt === 1) return { ok: false, err: err.message, url: item.url };
    }
  }
}

let okCount = 0;
let failCount = 0;
const failures = [];
const CONCURRENCY = 8;
let cursor = 0;
async function worker() {
  while (cursor < manifest.length) {
    const idx = cursor++;
    const item = manifest[idx];
    const r = await downloadOne(item);
    if (r.ok) okCount++;
    else {
      failCount++;
      failures.push({ cat: item.cat, num: item.num, err: r.err, url: r.url });
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log(`DONE: ${okCount} downloaded/cached, ${failCount} failed`);
if (failures.length) {
  console.log('Sample failures:', failures.slice(0, 8));
}
