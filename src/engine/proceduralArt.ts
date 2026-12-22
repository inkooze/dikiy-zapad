// High-craft painterly 2.5D isometric procedural renderer (2010 Social Quantum / FrontierVille style)
import { CROP_BY_ID } from '../game/catalog';
import type { LootKind, Season } from '../game/types';

export const TILE_W = 86;
export const TILE_H = 43;
const OUTLINE = '#2a180c';

const spriteCache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [c, ctx];
}

function isoPt(ix: number, iy: number, iz = 0, ox = 0, oy = 0): [number, number] {
  return [
    ox + (ix - iy) * (TILE_W / 2),
    oy + (ix + iy) * (TILE_H / 2) - iz,
  ];
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | CanvasGradient,
  stroke?: string,
  lw = 1.4
) {
  ctx.beginPath();
  ctx.moveTo(x, y - h / 2);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x, y + h / 2);
  ctx.lineTo(x - w / 2, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  d: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  lw = 1.8
) {
  const p000 = isoPt(0, 0, 0, ox, oy);
  const p100 = isoPt(w, 0, 0, ox, oy);
  const p110 = isoPt(w, d, 0, ox, oy);
  const p010 = isoPt(0, d, 0, ox, oy);
  const p001 = isoPt(0, 0, h, ox, oy);
  const p101 = isoPt(w, 0, h, ox, oy);
  const p111 = isoPt(w, d, h, ox, oy);
  const p011 = isoPt(0, d, h, ox, oy);

  // Left face (front-left, sunlit)
  ctx.beginPath();
  ctx.moveTo(...p010);
  ctx.lineTo(...p110);
  ctx.lineTo(...p111);
  ctx.lineTo(...p011);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Right face (front-right, shaded)
  ctx.beginPath();
  ctx.moveTo(...p100);
  ctx.lineTo(...p110);
  ctx.lineTo(...p111);
  ctx.lineTo(...p101);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();
  ctx.stroke();

  // Top face
  ctx.beginPath();
  ctx.moveTo(...p001);
  ctx.lineTo(...p101);
  ctx.lineTo(...p111);
  ctx.lineTo(...p011);
  ctx.closePath();
  ctx.fillStyle = topCol;
  ctx.fill();
  ctx.stroke();

  void p000;
}

function drawContactShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, alpha = 0.24) {
  ctx.save();
  ctx.fillStyle = `rgba(24, 34, 14, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGrassTile(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  variant: number,
  season: Season
) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw + 0.5, cy);
  ctx.lineTo(cx, cy + hh + 0.5);
  ctx.lineTo(cx - hw - 0.5, cy);
  ctx.closePath();

  if (season === 'winter') {
    const palette = ['#edf6fb', '#e4f0f8', '#f2f9fd', '#dceaf4'];
    ctx.fillStyle = palette[variant % palette.length];
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,208,228,0.45)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    if (variant === 1 || variant === 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(cx + (variant - 2) * 10, cy + 2, 11, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const palette = ['#64b429', '#5da924', '#69ba2c', '#5eb026'];
    ctx.fillStyle = palette[variant % palette.length];
    ctx.fill();
    ctx.strokeStyle = 'rgba(65, 130, 18, 0.22)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    if (variant === 2) {
      // Subtle sunlit grass blades
      ctx.strokeStyle = '#7ed239';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 2); ctx.lineTo(cx - 10, cy - 3);
      ctx.moveTo(cx - 5, cy + 3); ctx.lineTo(cx - 4, cy - 2);
      ctx.moveTo(cx + 12, cy - 2); ctx.lineTo(cx + 14, cy - 6);
      ctx.stroke();
    }
  }
}

export function drawRailTrack(ctx: CanvasRenderingContext2D, cx: number, cy: number, season: Season) {
  // Diagonal NW->SE sleeper ties & steel rails along tile (-1, y)
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  // Gravel ballast bed
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.65, cy - hh * 0.65);
  ctx.lineTo(cx + hw * 0.05, cy - hh * 0.98);
  ctx.lineTo(cx + hw * 0.85, cy + hh * 0.35);
  ctx.lineTo(cx + hw * 0.15, cy + hh * 0.98);
  ctx.closePath();
  ctx.fillStyle = season === 'winter' ? '#b9c8d6' : '#9c8b76';
  ctx.fill();

  // Wooden sleepers
  for (let t = 0; t < 4; t++) {
    const f = t / 4 + 0.12;
    const sx = cx - hw * 0.5 + hw * f;
    const sy = cy - hh * 0.5 + hh * f;
    ctx.strokeStyle = '#5c3a1e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy + 7);
    ctx.lineTo(sx + 14, sy - 7);
    ctx.stroke();
  }

  // Two steel rails
  ctx.lineWidth = 2.6;
  for (const offset of [-7, 7]) {
    ctx.strokeStyle = '#4a4f55';
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.5 + offset, cy - hh * 0.5 - offset * 0.5);
    ctx.lineTo(cx + hw * 0.5 + offset, cy + hh * 0.5 - offset * 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#dce4eb';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.5 + offset - 0.5, cy - hh * 0.5 - offset * 0.5 - 1);
    ctx.lineTo(cx + hw * 0.5 + offset - 0.5, cy + hh * 0.5 - offset * 0.5 - 1);
    ctx.stroke();
    ctx.lineWidth = 2.6;
  }
}

export function drawCobbleTile(ctx: CanvasRenderingContext2D, cx: number, cy: number, season: Season) {
  const hw = TILE_W / 2 - 1;
  const hh = TILE_H / 2 - 0.5;
  drawDiamond(ctx, cx, cy, hw * 2, hh * 2, season === 'winter' ? '#b8c3ce' : '#9c968b', '#5d574e', 1.2);
  ctx.strokeStyle = season === 'winter' ? '#dfe8f0' : '#c6bfb2';
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + i * 11, cy + (i % 2) * 3, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy - 8, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx, cy + 8, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawPlowedPlot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cropId: string | null,
  stage: 'empty' | 'growing' | 'ripe' | 'withered',
  progress: number,
  season: Season,
  time: number
) {
  // Raised dark fertile soil bed
  drawDiamond(ctx, cx, cy + 2, TILE_W - 6, TILE_H - 3, '#4c2c16', OUTLINE, 1.3);
  drawDiamond(ctx, cx, cy, TILE_W - 8, TILE_H - 4, season === 'winter' ? '#6d4c37' : '#734424', '#3b210e', 1.1);

  // Soil furrows
  ctx.strokeStyle = '#4e2c15';
  ctx.lineWidth = 2.0;
  for (let i = -2; i <= 2; i++) {
    const ox = i * 7.5;
    const oy = i * 3.6;
    ctx.beginPath();
    ctx.moveTo(cx - 18 + ox * 0.5, cy + 8 + oy * 0.4);
    ctx.lineTo(cx + 12 + ox * 0.5, cy - 7 + oy * 0.4);
    ctx.stroke();
  }

  if (!cropId || stage === 'empty') return;
  const crop = CROP_BY_ID[cropId];
  if (!crop) return;

  const sway = stage === 'ripe' ? Math.sin(time * 2.5 + cx * 0.05) * 1.8 : 0;

  if (stage === 'withered') {
    for (let r = 0; r < 5; r++) {
      const px = cx + ((r % 3) - 1) * 13;
      const py = cy + (Math.floor(r / 3) - 0.5) * 8;
      ctx.strokeStyle = '#6c5231';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px - 6, py - 8, px + 5, py - 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#a07a47';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 7, 3, 0, Math.PI * 2);
    ctx.arc(cx + 8, cy - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const growthScale = stage === 'ripe' ? 1.0 : 0.35 + progress * 0.55;
  const spots: [number, number][] = [
    [cx, cy - 6],
    [cx - 14, cy + 1],
    [cx + 14, cy + 1],
    [cx, cy + 7],
    [cx - 8, cy - 1],
    [cx + 8, cy - 1],
  ];

  for (const [px, py] of spots) {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(growthScale, growthScale);

    if (stage === 'growing' && progress < 0.45) {
      // Cute green seedling sprout
      ctx.strokeStyle = '#2d7b1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -10);
      ctx.stroke();
      ctx.fillStyle = '#5ed134';
      ctx.beginPath();
      ctx.ellipse(-4, -9, 4.5, 2.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(4, -9, 4.5, 2.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'sunflower') {
      ctx.strokeStyle = '#2d7518';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway * 0.5, -12, sway, -21);
      ctx.stroke();
      ctx.fillStyle = '#58b42c';
      ctx.beginPath();
      ctx.ellipse(-6, -10, 6, 3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(6, -12, 6, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();
      // Petals
      ctx.fillStyle = '#ffd11a';
      ctx.strokeStyle = '#73440a';
      ctx.lineWidth = 0.8;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(sway + Math.cos(ang) * 7, -21 + Math.sin(ang) * 5.5, 4, 2.2, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#5a3110';
      ctx.beginPath();
      ctx.arc(sway, -21, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'wheat' || cropId === 'corn') {
      ctx.strokeStyle = cropId === 'wheat' ? '#c89b1e' : '#3d8b26';
      ctx.lineWidth = 2.6;
      for (const lx of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(lx * 0.6, 0);
        ctx.quadraticCurveTo(lx + sway, -14, lx * 1.4 + sway, cropId === 'corn' ? -24 : -19);
        ctx.stroke();
      }
      ctx.fillStyle = cropId === 'corn' ? '#ffdd3c' : '#ffe066';
      ctx.strokeStyle = '#7c5308';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(sway, cropId === 'corn' ? -15 : -17, cropId === 'corn' ? 4 : 3.2, cropId === 'corn' ? 8 : 6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (cropId === 'pumpkin' || cropId === 'watermelon') {
      ctx.fillStyle = cropId === 'pumpkin' ? '#ef7414' : '#2f8a36';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -6, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = cropId === 'pumpkin' ? '#b84b00' : '#18541e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-3, -12); ctx.quadraticCurveTo(-5, -6, -3, 0);
      ctx.moveTo(3, -12); ctx.quadraticCurveTo(5, -6, 3, 0);
      ctx.stroke();
      ctx.fillStyle = '#4f8f26';
      ctx.fillRect(-1.5, -16, 3, 5);
    } else if (cropId === 'tomato' || cropId === 'strawberry') {
      ctx.fillStyle = '#337d21';
      ctx.beginPath();
      ctx.arc(0, -9, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
      ctx.strokeStyle = '#6d1212';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(-4, -9, 3.6, 0, Math.PI * 2);
      ctx.arc(4, -7, 3.4, 0, Math.PI * 2);
      ctx.arc(1, -13, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (cropId === 'cotton') {
      ctx.strokeStyle = '#5e4328';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.stroke();
      ctx.fillStyle = '#fbfbf4';
      ctx.strokeStyle = '#8b8370';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(-3, -13, 4.5, 0, Math.PI * 2);
      ctx.arc(3, -12, 4.5, 0, Math.PI * 2);
      ctx.arc(0, -17, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (cropId === 'carrot') {
      ctx.fillStyle = '#f2781e';
      ctx.strokeStyle = '#8b3700';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, -3, 5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3b9b24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(-5 + sway, -16);
      ctx.moveTo(0, -6); ctx.lineTo(sway, -18);
      ctx.moveTo(0, -6); ctx.lineTo(5 + sway, -16);
      ctx.stroke();
    } else {
      // Clover / Potato lush rounded foliage
      ctx.fillStyle = crop.color;
      ctx.strokeStyle = '#1d4d14';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-4, -6, 5.5, 0, Math.PI * 2);
      ctx.arc(4, -6, 5.5, 0, Math.PI * 2);
      ctx.arc(0, -11, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = crop.accent;
      ctx.beginPath();
      ctx.arc(sway, -12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function getCachedBuildingSprite(kind: string, season: Season): HTMLCanvasElement {
  const key = `bldg_${kind}_${season}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(280, 260);
  const ox = 140;
  const oy = 110;
  const snow = season === 'winter';

  if (kind === 'barn') {
    // Classic Red Barn (matching screenshot 5!)
    drawContactShadow(ctx, 140, 178, 108, 48, 0.28);
    // Stone foundation + red walls (3x3 footprint scaled nicely)
    drawIsoBox(ctx, ox, oy - 8, 2.5, 2.5, 14, '#7d7a72', '#a8a399', '#7d7870', 2);
    drawIsoBox(ctx, ox, oy - 22, 2.5, 2.5, 58, '#c52820', '#ca2720', '#961c16', 2.2);

    // White X barn double door on front-right face
    const d1 = isoPt(2.5, 0.75, 0, ox, oy - 22);
    const d2 = isoPt(2.5, 1.85, 0, ox, oy - 22);
    const d3 = isoPt(2.5, 1.85, 42, ox, oy - 22);
    const d4 = isoPt(2.5, 0.75, 42, ox, oy - 22);
    ctx.beginPath();
    ctx.moveTo(...d1); ctx.lineTo(...d2); ctx.lineTo(...d3); ctx.lineTo(...d4); ctx.closePath();
    ctx.fillStyle = '#38160f'; ctx.fill();
    ctx.strokeStyle = '#fff9f0'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4; ctx.stroke();

    // Door wing slightly open
    ctx.fillStyle = '#b9261f';
    ctx.strokeStyle = '#fff9f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(d2[0], d2[1]); ctx.lineTo(d2[0] + 18, d2[1] + 5);
    ctx.lineTo(d3[0] + 18, d3[1] + 5); ctx.lineTo(d3[0], d3[1]); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d2[0], d2[1]); ctx.lineTo(d3[0] + 18, d3[1] + 5);
    ctx.moveTo(d3[0], d3[1]); ctx.lineTo(d2[0] + 18, d2[1] + 5);
    ctx.stroke();

    // Window on left wall
    const w1 = isoPt(0.9, 2.5, 22, ox, oy - 22);
    const w2 = isoPt(1.5, 2.5, 22, ox, oy - 22);
    const w3 = isoPt(1.5, 2.5, 44, ox, oy - 22);
    const w4 = isoPt(0.9, 2.5, 44, ox, oy - 22);
    ctx.beginPath(); ctx.moveTo(...w1); ctx.lineTo(...w2); ctx.lineTo(...w3); ctx.lineTo(...w4); ctx.closePath();
    ctx.fillStyle = '#9dd4f4'; ctx.fill();
    ctx.strokeStyle = '#fff9f0'; ctx.lineWidth = 3; ctx.stroke();

    // White corner trims
    for (const [cx, cy] of [[0, 2.5], [2.5, 2.5], [2.5, 0]] as [number, number][]) {
      const b = isoPt(cx, cy, 0, ox, oy - 22);
      const t = isoPt(cx, cy, 58, ox, oy - 22);
      ctx.strokeStyle = '#fff8ee'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(...t); ctx.stroke();
    }

    // Gambrel shingle roof
    const rfL0 = isoPt(0, 2.5, 58, ox, oy - 22);
    const rfL1 = isoPt(0, 0, 58, ox, oy - 22);
    const rfR0 = isoPt(2.5, 2.5, 58, ox, oy - 22);
    const rfR1 = isoPt(2.5, 0, 58, ox, oy - 22);
    const ridgeB = isoPt(1.25, 0, 106, ox, oy - 22);
    const ridgeF = isoPt(1.25, 2.5, 106, ox, oy - 22);

    // Gable triangles
    ctx.fillStyle = '#a3211a'; ctx.strokeStyle = '#fff9f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(...rfL0); ctx.lineTo(...rfR0); ctx.lineTo(...ridgeF); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Left roof slope (sunlit)
    ctx.fillStyle = snow ? '#eef6fb' : '#a8845a';
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rfL0[0] - 8, rfL0[1] + 5); ctx.lineTo(rfL1[0] - 8, rfL1[1] + 5);
    ctx.lineTo(ridgeB[0], ridgeB[1] - 2); ctx.lineTo(ridgeF[0], ridgeF[1] - 2); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Right roof slope (shaded)
    ctx.fillStyle = snow ? '#d3e4f0' : '#7f6241';
    ctx.beginPath(); ctx.moveTo(rfR0[0] + 8, rfR0[1] + 5); ctx.lineTo(rfR1[0] + 8, rfR1[1] + 5);
    ctx.lineTo(ridgeB[0], ridgeB[1] - 2); ctx.lineTo(ridgeF[0], ridgeF[1] - 2); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Shingle lines
    ctx.strokeStyle = snow ? 'rgba(140,175,205,0.45)' : 'rgba(55,30,12,0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(rfR0[0] + (ridgeF[0] - rfR0[0]) * t, rfR0[1] + (ridgeF[1] - rfR0[1]) * t);
      ctx.lineTo(rfR1[0] + (ridgeB[0] - rfR1[0]) * t, rfR1[1] + (ridgeB[1] - rfR1[1]) * t);
      ctx.stroke();
    }

    // Open hayloft arch with glowing golden hay
    const loftC = isoPt(1.25, 2.5, 76, ox, oy - 22);
    ctx.fillStyle = '#3a1a0d';
    ctx.strokeStyle = '#fff9f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(loftC[0], loftC[1], 16, Math.PI, 0);
    ctx.lineTo(loftC[0] + 16, loftC[1] + 14);
    ctx.lineTo(loftC[0] - 16, loftC[1] + 14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c142';
    ctx.beginPath();
    ctx.ellipse(loftC[0], loftC[1] + 9, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iconic leaning wooden ladder!
    ctx.strokeStyle = '#7e5225';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(loftC[0] - 18, loftC[1] + 84); ctx.lineTo(loftC[0] - 5, loftC[1] + 4);
    ctx.moveTo(loftC[0] - 4, loftC[1] + 88); ctx.lineTo(loftC[0] + 9, loftC[1] + 8);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    for (let r = 1; r <= 7; r++) {
      const t = r / 8;
      ctx.beginPath();
      ctx.moveTo(loftC[0] - 18 + 13 * t, loftC[1] + 84 - 80 * t);
      ctx.lineTo(loftC[0] - 4 + 13 * t, loftC[1] + 88 - 80 * t);
      ctx.stroke();
    }
  } else if (kind === 'construction') {
    // Timber scaffolding framework
    drawContactShadow(ctx, 140, 178, 95, 42, 0.22);
    drawIsoBox(ctx, ox, oy - 6, 2.2, 2.2, 8, '#c79759', '#b58448', '#8c6131', 1.8);
    // Corner scaffolding posts
    const corners: [number, number][] = [[0.1, 0.1], [2.1, 0.1], [2.1, 2.1], [0.1, 2.1]];
    for (const [cx, cy] of corners) {
      const b = isoPt(cx, cy, 8, ox, oy - 6);
      const t = isoPt(cx, cy, 68, ox, oy - 6);
      ctx.strokeStyle = '#7d5022'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(...t); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    // Cross beams
    for (const z of [32, 62]) {
      const a = isoPt(0.1, 2.1, z, ox, oy - 6);
      const b = isoPt(2.1, 2.1, z, ox, oy - 6);
      const d = isoPt(2.1, 0.1, z, ox, oy - 6);
      ctx.strokeStyle = '#c49152'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...d); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.3; ctx.stroke();
    }
    // Diagonal brace
    const b1 = isoPt(0.1, 2.1, 8, ox, oy - 6);
    const b2 = isoPt(2.1, 2.1, 62, ox, oy - 6);
    ctx.strokeStyle = '#b17e3e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(...b1); ctx.lineTo(...b2); ctx.stroke();
    // Stacked logs & hammer crate
    drawIsoBox(ctx, ox + 12, oy + 52, 0.65, 0.5, 18, '#a66d37', '#8f5a2a', '#6b411c', 1.5);
    ctx.font = 'bold 28px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔨', ox, oy + 26);
  } else if (kind === 'pond') {
    // Stone-rimmed pond with wooden dock, reeds & frog (matching screenshot 1!)
    const pcx = 140;
    const pcy = 152;
    // Outer stone rim shadow
    drawContactShadow(ctx, pcx, pcy + 6, 108, 52, 0.25);
    // Water oval
    const wg = ctx.createRadialGradient(pcx - 16, pcy - 10, 8, pcx, pcy, 96);
    if (snow) {
      wg.addColorStop(0, '#bfe8ff');
      wg.addColorStop(0.65, '#8ac7e8');
      wg.addColorStop(1, '#5d98bd');
    } else {
      wg.addColorStop(0, '#1e7fb8');
      wg.addColorStop(0.6, '#144c80');
      wg.addColorStop(1, '#0c2e52');
    }
    ctx.beginPath();
    ctx.ellipse(pcx, pcy, 92, 46, 0, 0, Math.PI * 2);
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = '#294863';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Stone pebbles ring around edge
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const rx = Math.cos(ang) * 93;
      const ry = Math.sin(ang) * 46;
      const sr = 8 + (i % 3) * 3.2;
      ctx.fillStyle = snow ? '#dce9f2' : i % 2 === 0 ? '#b7bcc2' : '#858d94';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(pcx + rx, pcy + ry, sr * 1.15, sr * 0.72, ang * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Wooden fishing pier/dock
    drawIsoBox(ctx, pcx - 16, pcy - 44, 0.85, 0.55, 10, '#a67441', '#85582e', '#63401f', 1.6);

    // Lily pads & lotus flower
    if (!snow) {
      for (const [lx, ly, r] of [[-42, 10, 11], [-28, 22, 9], [36, -6, 12], [50, 12, 8], [16, 20, 10]]) {
        ctx.fillStyle = '#5eb830';
        ctx.strokeStyle = '#224f0c';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(pcx + lx, pcy + ly, r, r * 0.55, 0, 0.25, Math.PI * 2 - 0.15);
        ctx.lineTo(pcx + lx, pcy + ly);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      // Purple lotus
      ctx.fillStyle = '#d16ae8';
      ctx.beginPath();
      ctx.ellipse(pcx + 16, pcy + 18, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Little frog on right stone!
      ctx.fillStyle = '#5bbf2f';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(pcx + 62, pcy - 34, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(pcx + 59, pcy - 38, 2.4, 0, Math.PI * 2); ctx.arc(pcx + 65, pcy - 38, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(pcx + 59, pcy - 38, 1.1, 0, Math.PI * 2); ctx.arc(pcx + 65, pcy - 38, 1.1, 0, Math.PI * 2); ctx.fill();
    }

    // Cattail reeds
    for (const [rx, ry, h] of [[-54, -18, 36], [-48, -14, 44], [-42, -16, 30]]) {
      ctx.strokeStyle = '#3f7322';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(pcx + rx, pcy + ry); ctx.lineTo(pcx + rx - 2, pcy + ry - h); ctx.stroke();
      ctx.fillStyle = '#633717';
      ctx.beginPath(); ctx.ellipse(pcx + rx - 2, pcy + ry - h + 6, 3.2, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'shooting') {
    // Open-air wooden Wild West Shooting Gallery (matching screenshot 1!)
    drawContactShadow(ctx, 140, 174, 86, 38, 0.24);
    drawIsoBox(ctx, ox, oy + 12, 1.8, 1.6, 10, '#c28848', '#996431', '#70461e', 1.8);
    // Back wooden wall
    drawIsoBox(ctx, ox - 4, oy - 30, 1.8, 0.2, 46, '#b87d3e', '#9c662e', '#75491e', 2);
    // Counter rack
    drawIsoBox(ctx, ox, oy + 2, 1.8, 0.35, 22, '#cf9452', '#a86e34', '#7e4f20', 1.8);
    // Red-and-white bullseye target!
    const tc = isoPt(1.0, 0.25, 26, ox - 4, oy - 30);
    for (const [r, col] of [[18, '#d92820'], [13, '#fff'], [8, '#d92820'], [3.5, '#fff']] as [number, string][]) {
      ctx.fillStyle = col;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(tc[0], tc[1], r * 0.78, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Rifles leaning on counter
    ctx.strokeStyle = '#5c3518'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(ox - 28, oy + 52); ctx.lineTo(ox - 12, oy + 14); ctx.stroke();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(ox - 12, oy + 14); ctx.lineTo(ox - 5, oy - 2); ctx.stroke();
    // Side sign badge
    ctx.fillStyle = '#fff5dc'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox + 56, oy - 26, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '18px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🎯', ox + 56, oy - 25);
  } else if (kind === 'saloon') {
    // 2-story Wild West Saloon!
    drawContactShadow(ctx, 140, 180, 106, 48, 0.28);
    drawIsoBox(ctx, ox, oy - 18, 2.3, 2.2, 82, '#7d4d26', '#ba7b3f', '#8c5827', 2.2);
    // Decorative false front parapet
    drawIsoBox(ctx, ox + 10, oy - 96, 1.9, 0.3, 24, '#8d5326', '#a82920', '#7c1a14', 2);
    // Balcony ledge
    drawIsoBox(ctx, ox, oy - 56, 2.3, 2.35, 6, '#e0a960', '#8c5928', '#68401b', 1.8);
    // Swinging saloon doors
    const sd1 = isoPt(0.9, 2.2, 0, ox, oy - 18);
    const sd2 = isoPt(1.5, 2.2, 0, ox, oy - 18);
    const sd3 = isoPt(1.5, 2.2, 34, ox, oy - 18);
    const sd4 = isoPt(0.9, 2.2, 34, ox, oy - 18);
    ctx.fillStyle = '#2d150b'; ctx.beginPath();
    ctx.moveTo(...sd1); ctx.lineTo(...sd2); ctx.lineTo(...sd3); ctx.lineTo(...sd4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d19248'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5;
    ctx.fillRect(sd1[0] + 2, sd1[1] - 24, 11, 18); ctx.strokeRect(sd1[0] + 2, sd1[1] - 24, 11, 18);
    ctx.fillRect(sd1[0] + 15, sd1[1] - 24, 11, 18); ctx.strokeRect(sd1[0] + 15, sd1[1] - 24, 11, 18);
    // Gold glowing windows
    for (const [wx, wz] of [[0.35, 16], [1.75, 16], [0.45, 50], [1.3, 50]]) {
      const p = isoPt(wx, 2.2, wz, ox, oy - 18);
      ctx.fillStyle = '#ffdf75'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5;
      ctx.fillRect(p[0] - 8, p[1] - 18, 16, 20); ctx.strokeRect(p[0] - 8, p[1] - 18, 16, 20);
    }
    // Red saloon sign
    ctx.fillStyle = '#ffe580'; ctx.strokeStyle = '#5c1810'; ctx.lineWidth = 2;
    ctx.fillRect(ox - 54, oy - 102, 74, 22); ctx.strokeRect(ox - 54, oy - 102, 74, 22);
    ctx.fillStyle = '#8b1610'; ctx.font = 'bold 13px Merriweather, serif'; ctx.textAlign = 'center';
    ctx.fillText('SALOON', ox - 17, oy - 87);
    if (snow) {
      ctx.fillStyle = '#eef6fc';
      ctx.beginPath(); ctx.ellipse(ox - 20, oy - 108, 42, 8, 0.25, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'school') {
    // Yellow-ochre Town Hall / Schoolhouse with clock medallion (matching screenshot 4!)
    drawContactShadow(ctx, 140, 178, 106, 48, 0.27);
    drawIsoBox(ctx, ox, oy - 18, 2.3, 2.2, 66, '#d9a452', '#e0ae56', '#b08239', 2.2);
    // Green pitched roof
    const l0 = isoPt(0, 2.2, 66, ox, oy - 18);
    const l1 = isoPt(0, 0, 66, ox, oy - 18);
    const r0 = isoPt(2.3, 2.2, 66, ox, oy - 18);
    const r1 = isoPt(2.3, 0, 66, ox, oy - 18);
    const rf = isoPt(1.15, 2.2, 106, ox, oy - 18);
    const rb = isoPt(1.15, 0, 106, ox, oy - 18);
    ctx.fillStyle = '#c8923e'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(...l0); ctx.lineTo(...r0); ctx.lineTo(...rf); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = snow ? '#eef6fb' : '#658554';
    ctx.beginPath(); ctx.moveTo(...l0); ctx.lineTo(...l1); ctx.lineTo(...rb); ctx.lineTo(...rf); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = snow ? '#d3e4f0' : '#4a663c';
    ctx.beginPath(); ctx.moveTo(...r0); ctx.lineTo(...r1); ctx.lineTo(...rb); ctx.lineTo(...rf); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Iconic clock medallion!
    const cc = isoPt(1.15, 2.2, 78, ox, oy - 18);
    ctx.fillStyle = '#eef5f8'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cc[0], cc[1], 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cc[0], cc[1]); ctx.lineTo(cc[0], cc[1] - 9);
    ctx.moveTo(cc[0], cc[1]); ctx.lineTo(cc[0] + 7, cc[1] + 2); ctx.stroke();
    // Arched door
    const dc = isoPt(1.15, 2.2, 14, ox, oy - 18);
    ctx.fillStyle = '#6e4520'; ctx.strokeStyle = '#f8f3e4'; ctx.lineWidth = 2.5;
    ctx.fillRect(dc[0] - 11, dc[1] - 18, 22, 34); ctx.strokeRect(dc[0] - 11, dc[1] - 18, 22, 34);
  } else if (kind === 'mill') {
    // Windmill tower base (rotating sails are animated live in IsoCanvas!)
    drawContactShadow(ctx, 140, 174, 68, 32, 0.25);
    ctx.fillStyle = '#999286'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ox - 42, oy + 62); ctx.lineTo(ox + 42, oy + 62);
    ctx.lineTo(ox + 26, oy - 48); ctx.lineTo(ox - 26, oy - 48); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Wood siding upper
    ctx.fillStyle = '#b98249';
    ctx.beginPath();
    ctx.moveTo(ox - 34, oy + 20); ctx.lineTo(ox + 34, oy + 20);
    ctx.lineTo(ox + 24, oy - 50); ctx.lineTo(ox - 24, oy - 50); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Conical dome cap
    ctx.fillStyle = snow ? '#edf6fc' : '#a83424';
    ctx.beginPath();
    ctx.moveTo(ox - 30, oy - 48); ctx.quadraticCurveTo(ox, oy - 96, ox + 30, oy - 48); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Door & sacks
    ctx.fillStyle = '#5c3618'; ctx.fillRect(ox - 12, oy + 32, 24, 30); ctx.strokeRect(ox - 12, oy + 32, 24, 30);
    ctx.fillStyle = '#e5d4a6';
    ctx.beginPath(); ctx.ellipse(ox + 28, oy + 58, 12, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // Sawmill workshop
    drawContactShadow(ctx, 140, 174, 80, 36, 0.24);
    drawIsoBox(ctx, ox, oy + 2, 1.8, 1.6, 44, '#c78c4a', '#9c6831', '#734b20', 2);
    drawIsoBox(ctx, ox, oy - 42, 1.9, 1.7, 10, snow ? '#edf6fc' : '#635344', '#7a624b', '#574332', 2);
    // Log pile
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#8b5728'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(ox - 40 + i * 11, oy + 62, 10, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9ae77';
      ctx.beginPath(); ctx.ellipse(ox - 40 + i * 11, oy + 62, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Saw blade emblem
    ctx.fillStyle = '#d6dde3'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ox + 24, oy + 26, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#444'; ctx.beginPath(); ctx.arc(ox + 24, oy + 26, 4, 0, Math.PI * 2); ctx.fill();
    // Chimney
    drawIsoBox(ctx, ox + 22, oy - 68, 0.35, 0.35, 28, '#555', '#686868', '#444', 1.6);
  }

  spriteCache.set(key, c);
  return c;
}

export function drawWindmillSails(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -58); ctx.stroke();
    ctx.strokeStyle = '#7c4c22';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(247, 236, 206, 0.92)';
    ctx.strokeStyle = '#6c421d';
    ctx.lineWidth = 1.4;
    ctx.fillRect(3, -55, 16, 42);
    ctx.strokeRect(3, -55, 16, 42);
    ctx.beginPath();
    ctx.moveTo(3, -41); ctx.lineTo(19, -41);
    ctx.moveTo(3, -27); ctx.lineTo(19, -27);
    ctx.stroke();
  }
  ctx.fillStyle = '#4c2c12';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function getCachedAnimalSprite(kind: string): HTMLCanvasElement {
  const cached = spriteCache.get(`ani_${kind}`);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(96, 96);
  const cx = 48;
  const cy = 62;
  drawContactShadow(ctx, cx, cy + 12, 22, 9, 0.22);

  if (kind === 'chicken') {
    ctx.fillStyle = '#d96b27'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 2, 16, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Head
    ctx.beginPath(); ctx.arc(cx + 10, cy - 16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Comb
    ctx.fillStyle = '#e52521';
    ctx.beginPath(); ctx.arc(cx + 10, cy - 25, 4, 0, Math.PI * 2); ctx.arc(cx + 14, cy - 23, 3.2, 0, Math.PI * 2); ctx.fill();
    // Beak
    ctx.fillStyle = '#f8c624';
    ctx.beginPath(); ctx.moveTo(cx + 18, cy - 17); ctx.lineTo(cx + 25, cy - 14); ctx.lineTo(cx + 18, cy - 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 13, cy - 17, 1.8, 0, Math.PI * 2); ctx.fill();
    // Legs
    ctx.strokeStyle = '#d89b1a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - 4, cy + 10); ctx.lineTo(cx - 4, cy + 16); ctx.moveTo(cx + 5, cy + 10); ctx.lineTo(cx + 5, cy + 16); ctx.stroke();
  } else if (kind === 'sheep') {
    // Legs
    ctx.strokeStyle = '#3b2e26'; ctx.lineWidth = 4;
    for (const lx of [-11, -3, 6, 13]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 4); ctx.lineTo(cx + lx, cy + 16); ctx.stroke(); }
    // Fluffy wool cloud — silhouette pass first so NO internal rings!
    const puffs: [number, number, number][] = [[-12, -5, 11], [0, -10, 13], [12, -5, 11], [-6, 3, 10], [6, 3, 10], [0, -2, 12]];
    ctx.fillStyle = OUTLINE;
    for (const [ox, oy, r] of puffs) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r + 2.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f8f6f0';
    for (const [ox, oy, r] of puffs) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath(); ctx.arc(cx - 4, cy - 11, 6, 0, Math.PI * 2); ctx.fill();
    // Face
    ctx.fillStyle = '#4a3d34'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx + 18, cy - 7, 9, 8, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 21, cy - 9, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 22, cy - 9, 1.1, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'pig') {
    ctx.strokeStyle = '#c9717a'; ctx.lineWidth = 4.5;
    for (const lx of [-12, -3, 7, 15]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 4); ctx.lineTo(cx + lx, cy + 15); ctx.stroke(); }
    ctx.fillStyle = '#f7a6ad'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 3, 21, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 15, cy - 11, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Snout
    ctx.fillStyle = '#ee8490';
    ctx.beginPath(); ctx.ellipse(cx + 24, cy - 9, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c2429';
    ctx.beginPath(); ctx.arc(cx + 23, cy - 9, 1.1, 0, Math.PI * 2); ctx.arc(cx + 26, cy - 9, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 18, cy - 14, 1.9, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'goat') {
    ctx.strokeStyle = '#5e4532'; ctx.lineWidth = 4;
    for (const lx of [-12, -3, 8, 15]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 4); ctx.lineTo(cx + lx, cy + 17); ctx.stroke(); }
    ctx.fillStyle = '#e8dfd1'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 20, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b5e3c'; ctx.beginPath(); ctx.ellipse(cx - 4, cy - 6, 9, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dfd1'; ctx.beginPath(); ctx.ellipse(cx + 18, cy - 16, 10, 8, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Horns
    ctx.strokeStyle = '#6c5a42'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 14, cy - 23); ctx.lineTo(cx + 7, cy - 30); ctx.moveTo(cx + 19, cy - 23); ctx.lineTo(cx + 14, cy - 31); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 21, cy - 17, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'cow') {
    // Classic brown-and-white spotted cow!
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5;
    for (const lx of [-14, -4, 9, 17]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 4); ctx.lineTo(cx + lx, cy + 18); ctx.stroke(); }
    ctx.fillStyle = '#fcfaf3'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 6, 25, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Brown spots
    ctx.fillStyle = '#995226';
    ctx.beginPath(); ctx.ellipse(cx - 8, cy - 8, 10, 8, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 8, cy - 12, 8, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    // Head
    ctx.fillStyle = '#fcfaf3'; ctx.beginPath(); ctx.ellipse(cx + 22, cy - 16, 12, 11, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2b8ad'; ctx.beginPath(); ctx.ellipse(cx + 26, cy - 11, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 22, cy - 19, 2.2, 0, Math.PI * 2); ctx.fill();
    // Golden bell
    ctx.fillStyle = '#ffd230'; ctx.beginPath(); ctx.arc(cx + 15, cy - 3, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // Chestnut frontier horse
    ctx.strokeStyle = '#5e3116'; ctx.lineWidth = 4.5;
    for (const lx of [-15, -6, 10, 18]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 2); ctx.lineTo(cx + lx, cy + 19); ctx.stroke(); }
    ctx.fillStyle = '#8b451f'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 7, 25, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Saddle blanket
    ctx.fillStyle = '#c83226'; ctx.fillRect(cx - 8, cy - 20, 16, 12); ctx.strokeRect(cx - 8, cy - 20, 16, 12);
    // Neck & head
    ctx.fillStyle = '#8b451f';
    ctx.beginPath(); ctx.moveTo(cx + 14, cy - 10); ctx.lineTo(cx + 22, cy - 32); ctx.lineTo(cx + 30, cy - 26); ctx.lineTo(cx + 22, cy - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 29, cy - 26, 9, 6, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Dark mane & tail
    ctx.strokeStyle = '#2e170a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - 24, cy - 10); ctx.quadraticCurveTo(cx - 33, cy + 2, cx - 28, cy + 14); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 27, cy - 29, 1.8, 0, Math.PI * 2); ctx.fill();
  }

  spriteCache.set(`ani_${kind}`, c);
  return c;
}

export function getCachedPredatorSprite(kind: string): HTMLCanvasElement {
  const cached = spriteCache.get(`pred_${kind}`);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(96, 96);
  const cx = 48;
  const cy = 62;
  drawContactShadow(ctx, cx, cy + 13, 24, 10, 0.28);

  if (kind === 'wolf') {
    ctx.strokeStyle = '#474c52'; ctx.lineWidth = 5;
    for (const lx of [-13, -4, 9, 17]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy + 3); ctx.lineTo(cx + lx, cy + 16); ctx.stroke(); }
    ctx.fillStyle = '#6c737b'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 5, 22, 12, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Bushy tail
    ctx.beginPath(); ctx.ellipse(cx - 24, cy - 10, 12, 6, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Snarling head
    ctx.beginPath(); ctx.ellipse(cx + 19, cy - 15, 11, 9, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Pointed ears
    ctx.beginPath(); ctx.moveTo(cx + 13, cy - 22); ctx.lineTo(cx + 15, cy - 33); ctx.lineTo(cx + 20, cy - 22); ctx.fill(); ctx.stroke();
    // Snout & yellow eye
    ctx.fillStyle = '#52575e';
    ctx.beginPath(); ctx.ellipse(cx + 28, cy - 12, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe033'; ctx.beginPath(); ctx.arc(cx + 22, cy - 17, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'bear') {
    ctx.fillStyle = '#5e381f'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(cx - 2, cy - 8, 28, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 20, cy - 18, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 14, cy - 30, 5.5, 0, Math.PI * 2); ctx.arc(cx + 26, cy - 29, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#996d48'; ctx.beginPath(); ctx.ellipse(cx + 26, cy - 14, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 23, cy - 20, 2.2, 0, Math.PI * 2); ctx.arc(cx + 31, cy - 15, 2.6, 0, Math.PI * 2); ctx.fill();
    for (const lx of [-16, 12]) {
      ctx.fillStyle = '#4e2e19'; ctx.beginPath(); ctx.ellipse(cx + lx, cy + 12, 9, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (kind === 'boar') {
    ctx.fillStyle = '#5e4332'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 22, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fcf8e8';
    ctx.beginPath(); ctx.moveTo(cx + 20, cy - 1); ctx.lineTo(cx + 28, cy - 12); ctx.lineTo(cx + 24, cy + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff6b4a'; ctx.beginPath(); ctx.arc(cx + 16, cy - 9, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'snake') {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 20, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#4ea632'; ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 12, cy + 2); ctx.quadraticCurveTo(cx + 22, cy - 14, cx + 10, cy - 22);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = '#6ec244'; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.fillStyle = '#e52521'; ctx.beginPath(); ctx.moveTo(cx + 4, cy - 22); ctx.lineTo(cx - 5, cy - 21); ctx.stroke();
    ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(cx + 8, cy - 24, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // Mole popping from dirt mound
    ctx.fillStyle = '#6c4220'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 22, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4c382d';
    ctx.beginPath(); ctx.arc(cx, cy - 6, 13, Math.PI, 0); ctx.lineTo(cx + 13, cy + 6); ctx.lineTo(cx - 13, cy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f28b99'; ctx.beginPath(); ctx.arc(cx, cy - 6, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - 5, cy - 12, 2.5, 0, Math.PI * 2); ctx.arc(cx + 5, cy - 12, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  spriteCache.set(`pred_${kind}`, c);
  return c;
}

export function getCachedObstacleSprite(kind: string, season: Season): HTMLCanvasElement {
  const key = `obs_${kind}_${season}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(110, 130);
  const cx = 55;
  const cy = 98;
  const snow = season === 'winter';

  if (kind === 'pine') {
    drawContactShadow(ctx, cx, cy + 6, 26, 12, 0.25);
    ctx.fillStyle = '#6c4322'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.fillRect(cx - 7, cy - 18, 14, 26); ctx.strokeRect(cx - 7, cy - 18, 14, 26);
    for (const [y, w, h] of [[cy - 12, 34, 34], [cy - 36, 28, 34], [cy - 58, 21, 32]]) {
      ctx.fillStyle = snow ? '#2a6f47' : '#2e7d2b';
      ctx.beginPath(); ctx.moveTo(cx, y - h); ctx.lineTo(cx + w, y); ctx.lineTo(cx - w, y); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (snow) {
        ctx.fillStyle = '#f2f9fd';
        ctx.beginPath(); ctx.moveTo(cx, y - h); ctx.lineTo(cx + w * 0.6, y - h * 0.42); ctx.lineTo(cx - w * 0.6, y - h * 0.42); ctx.closePath();
        ctx.fill();
      }
    }
  } else if (kind === 'oak') {
    drawContactShadow(ctx, cx, cy + 6, 32, 14, 0.26);
    const trunkG = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
    trunkG.addColorStop(0, '#8d5b32'); trunkG.addColorStop(1, '#5b3719');
    ctx.fillStyle = trunkG; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.fillRect(cx - 9, cy - 30, 18, 38); ctx.strokeRect(cx - 9, cy - 30, 18, 38);
    // Clean layered painterly canopy (NO internal wireframe rings!)
    const puffs: [number, number, number][] = [[-22, -42, 20], [22, -42, 20], [0, -61, 25], [-13, -55, 19], [14, -55, 19], [0, -37, 23]];
    ctx.fillStyle = OUTLINE;
    for (const [ox, oy, r] of puffs) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r + 2.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = snow ? '#b9d4e6' : '#327b1b';
    for (const [ox, oy, r] of puffs) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = snow ? '#e5f2fa' : '#4fa62b';
    for (const [ox, oy, r] of [[-12, -52, 17], [10, -50, 16], [0, -62, 20]] as [number, number, number][]) {
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = snow ? '#ffffff' : '#7ad147';
    ctx.beginPath(); ctx.arc(cx - 9, cy - 64, 12, 0, Math.PI * 2); ctx.arc(cx + 8, cy - 61, 9, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'rock') {
    drawContactShadow(ctx, cx, cy + 6, 26, 11, 0.24);
    ctx.fillStyle = '#7f868c'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 4); ctx.lineTo(cx - 18, cy - 22); ctx.lineTo(cx + 4, cy - 28);
    ctx.lineTo(cx + 24, cy - 12); ctx.lineTo(cx + 26, cy + 5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = snow ? '#eef6fb' : '#a8b0b8';
    ctx.beginPath(); ctx.moveTo(cx - 14, cy - 19); ctx.lineTo(cx + 4, cy - 25); ctx.lineTo(cx + 16, cy - 12); ctx.lineTo(cx - 4, cy - 9); ctx.closePath(); ctx.fill();
  } else if (kind === 'stump') {
    drawContactShadow(ctx, cx, cy + 6, 18, 9, 0.22);
    ctx.fillStyle = '#784c27'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 16, cy + 6); ctx.lineTo(cx - 12, cy - 14); ctx.lineTo(cx + 12, cy - 14); ctx.lineTo(cx + 16, cy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = snow ? '#edf5fa' : '#d6aa72';
    ctx.beginPath(); ctx.ellipse(cx, cy - 14, 12, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'cactus') {
    drawContactShadow(ctx, cx, cy + 6, 18, 8, 0.22);
    ctx.fillStyle = '#47942c'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx - 8, cy - 48, 16, 54, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx - 22, cy - 30, 14, 12, 5); ctx.roundRect(cx - 22, cy - 42, 10, 20, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx + 8, cy - 24, 14, 12, 5); ctx.roundRect(cx + 12, cy - 36, 10, 20, 5); ctx.fill(); ctx.stroke();
  } else if (kind === 'mushroom') {
    drawContactShadow(ctx, cx, cy + 6, 14, 6, 0.2);
    ctx.fillStyle = '#f5eedc'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 5, cy - 12, 10, 18); ctx.strokeRect(cx - 5, cy - 12, 10, 18);
    ctx.fillStyle = '#d92820';
    ctx.beginPath(); ctx.arc(cx, cy - 10, 15, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 6, cy - 16, 2.5, 0, Math.PI * 2); ctx.arc(cx + 5, cy - 19, 3, 0, Math.PI * 2); ctx.arc(cx + 9, cy - 13, 2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'berry') {
    drawContactShadow(ctx, cx, cy + 6, 22, 10, 0.22);
    const bpuffs: [number, number, number][] = [[-10, -8, 12], [10, -8, 12], [0, -16, 13]];
    ctx.fillStyle = OUTLINE;
    for (const [ox, oy, r] of bpuffs) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r + 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = snow ? '#347d4c' : '#388a22';
    for (const [ox, oy, r] of bpuffs) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill(); }
    if (snow) {
      ctx.fillStyle = '#f2f9fd';
      ctx.beginPath(); ctx.ellipse(cx, cy - 22, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e52538';
    for (const [bx, by] of [[-12, -8], [-4, -15], [8, -14], [12, -4], [0, -5]]) {
      ctx.beginPath(); ctx.arc(cx + bx, cy + by, 3.3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'flowers') {
    for (const [fx, fy, col] of [[-12, 0, '#9c4ce6'], [0, -8, '#ff77aa'], [12, -2, '#ffe14d'], [-4, 4, '#66bbff']] as [number, number, string][]) {
      ctx.strokeStyle = '#2e7d21'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + fx, cy + 6); ctx.lineTo(cx + fx, cy + fy - 6); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + fx, cy + fy - 8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff580'; ctx.beginPath(); ctx.arc(cx + fx, cy + fy - 8, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Wild grass tuft
    ctx.strokeStyle = snow ? '#8aa4ba' : '#3a8c1f'; ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 3, cy + 6); ctx.quadraticCurveTo(cx + i * 6, cy - 12, cx + i * 8, cy - 18 + Math.abs(i) * 2); ctx.stroke();
    }
  }

  spriteCache.set(key, c);
  return c;
}

export function getCachedDecorationSprite(kind: string, season: Season): HTMLCanvasElement {
  const key = `deco_${kind}_${season}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(140, 150);
  const cx = 70;
  const cy = 112;
  const snow = season === 'winter';

  if (kind.startsWith('statue_')) {
    drawContactShadow(ctx, cx, cy + 8, 24, 11, 0.28);
    // Stone pedestal
    drawIsoBox(ctx, cx, cy - 2, 0.85, 0.85, 22, '#aba499', '#8a837a', '#68625a', 1.8);
    // Gleaming golden statue cowboy!
    const gold = ctx.createLinearGradient(cx - 18, cy - 80, cx + 18, cy - 15);
    gold.addColorStop(0, '#fff299');
    gold.addColorStop(0.5, '#e8a81c');
    gold.addColorStop(1, '#9c6208');
    ctx.fillStyle = gold; ctx.strokeStyle = '#5c3400'; ctx.lineWidth = 1.8;
    // Legs + torso
    ctx.fillRect(cx - 9, cy - 48, 18, 28); ctx.strokeRect(cx - 9, cy - 48, 18, 28);
    // Head
    ctx.beginPath(); ctx.arc(cx, cy - 58, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Cowboy hat
    ctx.beginPath(); ctx.ellipse(cx, cy - 66, 17, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx - 9, cy - 78, 18, 12, 4); ctx.fill(); ctx.stroke();
    // Golden prop
    ctx.beginPath(); ctx.arc(cx + 15, cy - 40, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 72, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'hay_bale') {
    drawIsoBox(ctx, cx, cy, 0.9, 0.55, 22, '#f5c742', '#d9a426', '#ad7c14', 1.8);
    ctx.strokeStyle = '#855806'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 12, cy + 4); ctx.lineTo(cx - 12, cy - 18); ctx.stroke();
  } else if (kind === 'flower_bed') {
    drawDiamond(ctx, cx, cy + 4, 62, 31, '#5d381e', OUTLINE, 1.5);
    for (let i = 0; i < 9; i++) {
      const fx = cx + ((i % 3) - 1) * 14 + (i % 2) * 3;
      const fy = cy - 4 + (Math.floor(i / 3) - 1) * 7;
      ctx.fillStyle = i % 2 === 0 ? '#9c4ce6' : '#c080ff';
      ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'bench') {
    drawContactShadow(ctx, cx, cy + 6, 26, 10, 0.22);
    drawIsoBox(ctx, cx, cy, 1.1, 0.45, 10, '#c27b3c', '#995c29', '#70411a', 1.8);
    drawIsoBox(ctx, cx - 10, cy - 18, 1.1, 0.14, 16, '#c27b3c', '#8c5324', '#663a17', 1.8);
  } else if (kind === 'streetlamp') {
    drawContactShadow(ctx, cx, cy + 6, 12, 6, 0.22);
    ctx.fillStyle = '#2d4b4a'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 4, cy - 64, 8, 70); ctx.strokeRect(cx - 4, cy - 64, 8, 70);
    ctx.fillStyle = '#ffe97a';
    ctx.beginPath(); ctx.arc(cx, cy - 68, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,150,0.3)';
    ctx.beginPath(); ctx.arc(cx, cy - 68, 22, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'scarecrow') {
    drawContactShadow(ctx, cx, cy + 6, 14, 6, 0.22);
    ctx.strokeStyle = '#6c4322'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy - 52); ctx.moveTo(cx - 24, cy - 36); ctx.lineTo(cx + 24, cy - 36); ctx.stroke();
    ctx.fillStyle = '#d96b27'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 12, cy - 42, 24, 24); ctx.strokeRect(cx - 12, cy - 42, 24, 24);
    ctx.fillStyle = '#e5cfa0'; ctx.beginPath(); ctx.arc(cx, cy - 54, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c4128'; ctx.beginPath(); ctx.ellipse(cx, cy - 62, 16, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'well') {
    drawContactShadow(ctx, cx, cy + 8, 26, 12, 0.25);
    ctx.fillStyle = '#9aa1a8'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy - 2, 24, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2475a8';
    ctx.beginPath(); ctx.ellipse(cx, cy - 8, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 18, cy - 4); ctx.lineTo(cx - 18, cy - 44); ctx.moveTo(cx + 18, cy - 4); ctx.lineTo(cx + 18, cy - 44); ctx.stroke();
    ctx.fillStyle = snow ? '#edf6fc' : '#a33a24';
    ctx.beginPath(); ctx.moveTo(cx - 26, cy - 40); ctx.lineTo(cx, cy - 64); ctx.lineTo(cx + 26, cy - 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 'wagon') {
    drawContactShadow(ctx, cx, cy + 10, 44, 18, 0.26);
    drawIsoBox(ctx, cx, cy - 12, 1.5, 0.85, 16, '#9c6831', '#7d5022', '#5c3814', 2);
    ctx.fillStyle = '#f8f2e4'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx + 6, cy - 34, 34, 24, -0.25, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#633818'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx - 12, cy + 2, 14, 0, Math.PI * 2); ctx.arc(cx + 24, cy - 12, 12, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'stone_arch') {
    drawContactShadow(ctx, cx, cy + 8, 44, 16, 0.25);
    ctx.fillStyle = '#b4b8bc'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.fillRect(cx - 42, cy - 58, 18, 66); ctx.strokeRect(cx - 42, cy - 58, 18, 66);
    ctx.fillRect(cx + 24, cy - 58, 18, 66); ctx.strokeRect(cx + 24, cy - 58, 18, 66);
    ctx.beginPath(); ctx.arc(cx, cy - 58, 42, Math.PI, 0); ctx.lineTo(cx + 24, cy - 58); ctx.arc(cx, cy - 58, 24, 0, Math.PI, true); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f0be2e'; ctx.beginPath(); ctx.arc(cx, cy - 88, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'xmas_tree') {
    drawContactShadow(ctx, cx, cy + 8, 28, 12, 0.26);
    ctx.fillStyle = '#6c4322'; ctx.fillRect(cx - 6, cy - 10, 12, 18);
    for (const [y, w, h] of [[cy - 8, 34, 34], [cy - 32, 27, 32], [cy - 54, 20, 30]]) {
      ctx.fillStyle = '#1f7a38'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, y - h); ctx.lineTo(cx + w, y); ctx.lineTo(cx - w, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    for (const [bx, by, col] of [[-14, -22, '#ff3b30'], [12, -26, '#ffd60a'], [-6, -44, '#5ac8fa'], [10, -48, '#ff3b30'], [0, -64, '#ffd60a']] as [number, number, string][]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx + bx, cy + by, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffd700'; ctx.font = 'bold 22px serif'; ctx.textAlign = 'center'; ctx.fillText('★', cx, cy - 80);
  } else if (kind === 'sign_2011') {
    drawContactShadow(ctx, cx, cy + 6, 28, 10, 0.2);
    ctx.fillStyle = '#f5ecd4'; ctx.strokeStyle = '#6d4420'; ctx.lineWidth = 3;
    ctx.fillRect(cx - 32, cy - 32, 64, 30); ctx.strokeRect(cx - 32, cy - 32, 64, 30);
    ctx.fillStyle = '#9c521c'; ctx.font = '900 20px Merriweather, serif'; ctx.textAlign = 'center';
    ctx.fillText('2011', cx, cy - 10);
  } else if (kind.startsWith('ice_')) {
    // Ice floe base (matching screenshot 11!)
    ctx.fillStyle = '#bfe8ff'; ctx.strokeStyle = '#4c96bd'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 30, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (kind === 'ice_heart') {
      ctx.fillStyle = '#8ee0ff'; ctx.strokeStyle = '#2d7aa6'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 4);
      ctx.bezierCurveTo(cx - 36, cy - 34, cx - 28, cy - 68, cx, cy - 46);
      ctx.bezierCurveTo(cx + 28, cy - 68, cx + 36, cy - 34, cx, cy - 4);
      ctx.fill(); ctx.stroke();
    } else if (kind === 'ice_penguin') {
      ctx.fillStyle = '#1f2833'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy - 18, 13, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx + 2, cy - 14, 8, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9500'; ctx.beginPath(); ctx.moveTo(cx + 10, cy - 26); ctx.lineTo(cx + 20, cy - 22); ctx.lineTo(cx + 10, cy - 19); ctx.closePath(); ctx.fill();
    } else if (kind === 'ice_seal') {
      ctx.fillStyle = '#c8c3ba'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy - 8, 22, 11, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 14, cy - 18, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 17, cy - 20, 2, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'ice_cat') {
      ctx.fillStyle = '#9be0ff'; ctx.strokeStyle = '#367ba3'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy - 20, 14, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy - 44, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 52); ctx.lineTo(cx - 12, cy - 64); ctx.lineTo(cx - 2, cy - 54); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 10, cy - 52); ctx.lineTo(cx + 12, cy - 64); ctx.lineTo(cx + 2, cy - 54); ctx.fill(); ctx.stroke();
    } else {
      // Polar bear cub
      ctx.fillStyle = '#f8fbff'; ctx.strokeStyle = '#5a7890'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy - 14, 20, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 14, cy - 24, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 8, cy - 34, 4, 0, Math.PI * 2); ctx.arc(cx + 19, cy - 33, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx + 18, cy - 26, 2, 0, Math.PI * 2); ctx.arc(cx + 24, cy - 22, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  spriteCache.set(key, c);
  return c;
}

export function drawFence(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: string,
  connectN: boolean,
  connectE: boolean,
  connectS: boolean,
  connectW: boolean
) {
  const isBrick = kind === 'fence_brick';

  const dirs: Array<[boolean, number, number]> = [
    [connectN, cx + TILE_W * 0.25, cy - TILE_H * 0.25],
    [connectE, cx + TILE_W * 0.25, cy + TILE_H * 0.25],
    [connectS, cx - TILE_W * 0.25, cy + TILE_H * 0.25],
    [connectW, cx - TILE_W * 0.25, cy - TILE_H * 0.25],
  ];
  const any = connectN || connectE || connectS || connectW;

  // Ground contact shadow
  ctx.save();
  ctx.fillStyle = 'rgba(20, 32, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, isBrick ? 12 : 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const [on, tx, ty] of dirs) {
    if (!on && any) continue;
    if (!any && !(tx > cx && ty > cy)) continue;

    // Shadow on ground along rail
    ctx.strokeStyle = 'rgba(20, 32, 10, 0.2)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 2);
    ctx.lineTo(tx, ty + 2);
    ctx.stroke();

    if (isBrick) {
      // Rich arched wrought-wood & brick estate fence (matches original Screenshot 5!)
      const mx = (cx + tx) / 2;
      const my = (cy + ty) / 2;
      // Bottom horizontal beam
      ctx.strokeStyle = '#3b210e';
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(cx, cy - 5); ctx.lineTo(tx, ty - 5); ctx.stroke();
      ctx.strokeStyle = '#9c6633';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Arched top rail
      ctx.strokeStyle = '#3b210e';
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.quadraticCurveTo(mx, my - 30, tx, ty - 22); ctx.stroke();
      ctx.strokeStyle = '#b97e42';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Vertical slats
      for (const f of [0.25, 0.5, 0.75]) {
        const sx = cx + (tx - cx) * f;
        const sy = cy + (ty - cy) * f;
        const topOff = 22 + Math.sin(f * Math.PI) * 5;
        ctx.strokeStyle = '#3b210e';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy - topOff); ctx.stroke();
        ctx.strokeStyle = '#a87039';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else {
      // Shaded 3D wooden split-rail ranch fence (matches original Screenshot 4!)
      for (const off of [9, 20]) {
        ctx.strokeStyle = '#2d1709';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(cx, cy - off); ctx.lineTo(tx, ty - off); ctx.stroke();
        ctx.strokeStyle = '#9e622d';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = '#cc9252';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx, cy - off - 1); ctx.lineTo(tx, ty - off - 1); ctx.stroke();
      }
    }
  }

  // 3D Center Post
  if (isBrick) {
    // Brick pillar with left/right shading + stone cap
    ctx.fillStyle = '#9c523c';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - 7, cy - 2); ctx.lineTo(cx, cy + 2); ctx.lineTo(cx, cy - 28); ctx.lineTo(cx - 7, cy - 32); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#753928';
    ctx.beginPath(); ctx.moveTo(cx + 7, cy - 2); ctx.lineTo(cx, cy + 2); ctx.lineTo(cx, cy - 28); ctx.lineTo(cx + 7, cy - 32); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Horizontal mortar lines
    ctx.strokeStyle = '#ccb69f';
    ctx.lineWidth = 1;
    for (let y = 7; y <= 25; y += 6) {
      ctx.beginPath(); ctx.moveTo(cx - 6, cy - y - 2); ctx.lineTo(cx, cy - y + 1); ctx.lineTo(cx + 6, cy - y - 2); ctx.stroke();
    }
    // Stone pillar cap
    drawDiamond(ctx, cx, cy - 32, 18, 9, '#d1b58e', OUTLINE, 1.4);
  } else {
    // Rounded 3D timber post
    ctx.fillStyle = '#8b5224';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.fillRect(cx - 4.5, cy - 28, 9, 30);
    ctx.fillStyle = '#b97e42';
    ctx.fillRect(cx - 3.5, cy - 27, 4, 28);
    ctx.strokeRect(cx - 4.5, cy - 28, 9, 30);
    ctx.fillStyle = '#d49d61';
    ctx.beginPath(); ctx.ellipse(cx, cy - 28, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  gender: 'cowboy' | 'cowgirl',
  hatColor: string,
  bob: number,
  swing: number
) {
  drawContactShadow(ctx, cx, cy + 4, 15, 7, 0.28);
  ctx.save();
  ctx.translate(cx, cy - bob);

  // Body / outfit
  ctx.fillStyle = gender === 'cowboy' ? '#b83226' : '#e05288';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-10, -24, 20, 22, 6);
  ctx.fill(); ctx.stroke();

  // Legs
  ctx.fillStyle = gender === 'cowboy' ? '#2c5b9e' : '#f8d9c4';
  ctx.fillRect(-7, -5, 5, 9);
  ctx.fillRect(2, -5, 5, 9);

  // Big charming 2010 chibi head!
  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath();
  ctx.arc(0, -38, 15, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Blonde braid for cowgirl
  if (gender === 'cowgirl') {
    ctx.fillStyle = '#f2c142';
    ctx.beginPath(); ctx.ellipse(-13, -24, 5, 11, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Expressive eyes & smile
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-5, -39, 3.8, 0, Math.PI * 2); ctx.arc(5, -39, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = gender === 'cowgirl' ? '#2a9d4a' : '#3a220c';
  ctx.beginPath(); ctx.arc(-4.5, -39, 2.2, 0, Math.PI * 2); ctx.arc(5.5, -39, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a3520'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -34, 4.5, 0.2, Math.PI - 0.2); ctx.stroke();

  // Cowboy/Pioneer hat
  ctx.fillStyle = gender === 'cowboy' ? hatColor : '#3ca0d0';
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -49, 23, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-11, -63, 22, 16, 6); ctx.fill(); ctx.stroke();

  // Work swing tool (axe/hammer)
  if (swing > 0) {
    ctx.save();
    ctx.translate(12, -20);
    ctx.rotate(-0.8 + Math.sin(swing * Math.PI) * 1.6);
    ctx.strokeStyle = '#6c4322'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -18); ctx.stroke();
    ctx.fillStyle = '#9aa5b1'; ctx.fillRect(10, -24, 10, 7); ctx.strokeRect(10, -24, 10, 7);
    ctx.restore();
  }

  ctx.restore();
}

export function drawTrainLocomotive(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // Shadow
  drawContactShadow(ctx, 0, 12, 68, 22, 0.3);
  // Cargo car behind
  drawIsoBox(ctx, -40, -30, 1.3, 0.72, 22, '#9c622e', '#7c4c22', '#5c3614', 2);
  // Engine cab
  drawIsoBox(ctx, 6, -8, 0.9, 0.78, 38, '#b82520', '#ca2d24', '#8e1b16', 2);
  // Boiler
  drawIsoBox(ctx, 30, 10, 0.95, 0.65, 24, '#3a4046', '#2b3036', '#1e2226', 2);
  // Smokestack
  ctx.fillStyle = '#24292e'; ctx.strokeStyle = '#e6b83e'; ctx.lineWidth = 1.6;
  ctx.fillRect(46, -24, 11, 22); ctx.strokeRect(46, -24, 11, 22);
  // Brass cowcatcher & wheels
  ctx.fillStyle = '#e0aa26';
  ctx.beginPath(); ctx.moveTo(64, 14); ctx.lineTo(78, 22); ctx.lineTo(60, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const [wx, wy] of [[-26, 2], [-6, 12], [18, 22], [44, 34]]) {
    ctx.fillStyle = '#c82820'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wx, wy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(wx, wy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawLootOrb(ctx: CanvasRenderingContext2D, x: number, y: number, kind: LootKind, time: number) {
  const pulse = 1 + Math.sin(time * 5 + x * 0.1) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);

  const glowColor: Record<LootKind, string> = {
    coin: '#ffd43b',
    xp: '#ffe066',
    wood: '#c27b3c',
    food: '#ff922b',
    energy: '#38b6ff',
    collection: '#4dabf7',
    material: '#e8a838',
    buck: '#40c057',
  };
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = glowColor[kind];
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const icon: Record<LootKind, string> = {
    coin: '🪙',
    xp: '⭐',
    wood: '🪵',
    food: '🥧',
    energy: '⚡',
    collection: '💎',
    material: '📦',
    buck: '💵',
  };
  ctx.font = '13px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon[kind], 0, 1);
  ctx.restore();
}
