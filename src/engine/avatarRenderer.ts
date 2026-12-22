// Crisp layered 2D paper-doll renderer matching Social Quantum's 2010 «Дикий Запад» (ui_help_full/017.jpg)
import type { AvatarAppearance } from '../game/types';

const INK = '#2a1c10';

export interface DrawAvatarOpts {
  walkPhase?: number;
  facingLeft?: boolean;
  swing?: number;
  isBandit?: boolean;
}

function darkenHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `rgb(${r},${g},${b})`;
}

export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  height: number,
  av: AvatarAppearance,
  opts: DrawAvatarOpts = {}
) {
  const walkPhase = opts.walkPhase ?? 0;
  const walking = walkPhase > 0;
  // Grounded when idle — ZERO levitation!
  const stepBounce = walking ? Math.abs(Math.sin(walkPhase)) * 3.5 : 0;
  const stride = walking ? Math.sin(walkPhase) * 6 : 0;
  const scale = height / 150;

  ctx.save();
  ctx.translate(cx, footY - stepBounce);
  ctx.scale(opts.facingLeft ? -scale : scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Hair BACK layer (braid / pigtails / wavy / ponytail)
  const hairCol = av.hairColor || '#e8c86a';
  const hairDark = darkenHex(hairCol, 0.72);
  ctx.fillStyle = hairCol;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  if (av.hairStyle === 'wavy') {
    ctx.beginPath();
    ctx.ellipse(0, -82, 34, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (av.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.roundRect(-31, -98, 62, 36, 16);
    ctx.fill();
    ctx.stroke();
  } else if (av.hairStyle === 'pigtails') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 32, -88, 12, 16, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d44c80';
      ctx.beginPath();
      ctx.arc(s * 26, -98, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hairCol;
    }
  } else if (av.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.ellipse(26, -96, 10, 20, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (av.hairStyle === 'braid') {
    ctx.beginPath();
    ctx.moveTo(16, -86);
    ctx.quadraticCurveTo(32, -68, 22, -48);
    ctx.quadraticCurveTo(14, -52, 14, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e04f78';
    ctx.beginPath();
    ctx.ellipse(22, -49, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // === LEGS & SHOES ===
  const shoeCol =
    av.shoes === 'black_boots' ? '#242220'
    : av.shoes === 'fur_boots' ? '#8c7258'
    : av.shoes === 'clogs' ? '#5e3c1f'
    : av.shoes === 'laced' ? '#4f351e'
    : '#6e3d1a';

  const drawLeg = (lx: number, lift: number) => {
    const ly = -28 - Math.max(0, lift * 0.35);
    // Pant leg
    ctx.fillStyle = av.bottom === 'skirt' ? av.skinTone : av.bottomColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(lx - 7, -36, 14, 30, 5);
    ctx.fill();
    ctx.stroke();
    // Chaps leather stripe
    if (av.bottom === 'chaps') {
      ctx.fillStyle = darkenHex(av.bottomColor, 0.78);
      ctx.fillRect(lx - 6, -34, 12, 18);
      ctx.strokeRect(lx - 6, -34, 12, 18);
    }
    // Boot
    ctx.fillStyle = shoeCol;
    ctx.beginPath();
    ctx.roundRect(lx - 8, ly + 17, 17, 11, 4);
    ctx.fill();
    ctx.stroke();
    if (av.shoes === 'fur_boots') {
      ctx.fillStyle = '#efeae0';
      ctx.fillRect(lx - 8, ly + 15, 16, 4);
      ctx.strokeRect(lx - 8, ly + 15, 16, 4);
    }
  };
  drawLeg(-9, stride);
  drawLeg(9, -stride);

  // === SKIRT (if worn) ===
  if (av.bottom === 'skirt') {
    ctx.fillStyle = av.bottomColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, -40);
    ctx.lineTo(14, -40);
    ctx.lineTo(25, -17);
    ctx.quadraticCurveTo(0, -11, -25, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ruffle hem
    ctx.fillStyle = darkenHex(av.bottomColor, 0.85);
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.quadraticCurveTo(0, -16, 24, -22);
    ctx.lineTo(25, -17);
    ctx.quadraticCurveTo(0, -11, -25, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // === ARMS ===
  const swingAng = walking ? Math.sin(walkPhase) * 0.28 : (opts.swing ?? 0) * -0.6;
  const sleeveCol = av.top === 'pink_bodice' ? '#f5eef2' : av.top === 'cowboy_vest' ? av.topColor : av.topColor;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 16, -60);
    ctx.rotate(s * swingAng * (s === 1 ? 1 : -1));
    ctx.fillStyle = sleeveCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(s === -1 ? -8 : -2, -2, 10, 24, 5);
    ctx.fill();
    ctx.stroke();
    // Hand
    ctx.fillStyle = av.skinTone;
    ctx.beginPath();
    ctx.arc(s === -1 ? -3 : 3, 24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // === TORSO ===
  ctx.fillStyle = av.topColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-16, -65, 32, 32, 8);
  ctx.fill();
  ctx.stroke();

  if (av.top === 'cowboy_vest') {
    // Brown leather vest + red neckerchief!
    ctx.fillStyle = '#5c3114';
    ctx.fillRect(-15, -62, 9, 27);
    ctx.fillRect(6, -62, 9, 27);
    ctx.strokeRect(-15, -62, 9, 27);
    ctx.strokeRect(6, -62, 9, 27);
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.moveTo(-11, -64);
    ctx.lineTo(11, -64);
    ctx.lineTo(0, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (av.top === 'plaid') {
    ctx.strokeStyle = darkenHex(av.topColor, 0.72);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -64); ctx.lineTo(-8, -34);
    ctx.moveTo(0, -64); ctx.lineTo(0, -34);
    ctx.moveTo(8, -64); ctx.lineTo(8, -34);
    ctx.moveTo(-15, -54); ctx.lineTo(15, -54);
    ctx.moveTo(-15, -44); ctx.lineTo(15, -44);
    ctx.stroke();
  } else if (av.top === 'overalls') {
    ctx.fillStyle = '#6f7332';
    ctx.fillRect(-13, -55, 26, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-13, -55, 26, 22);
    ctx.fillRect(-10, -64, 5, 11);
    ctx.fillRect(5, -64, 5, 11);
    ctx.strokeRect(-10, -64, 5, 11);
    ctx.strokeRect(5, -64, 5, 11);
  } else if (av.top === 'sheriff_coat') {
    // Gold sheriff star!
    ctx.fillStyle = '#f5c52b';
    ctx.strokeStyle = '#5c3c00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(7, -54, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (av.top === 'winter_fur') {
    ctx.fillStyle = '#d8dee6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -66, 36, 9, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-18, -40, 36, 9, 5);
    ctx.fill();
    ctx.stroke();
  } else if (av.top === 'safari') {
    ctx.fillStyle = '#4f3518';
    ctx.fillRect(-16, -42, 32, 5);
    ctx.strokeRect(-16, -42, 32, 5);
    ctx.fillStyle = '#f5d259';
    ctx.fillRect(-4, -43, 8, 7);
    ctx.strokeRect(-4, -43, 8, 7);
  }
  // Belt buckle
  ctx.fillStyle = '#4f2c12';
  ctx.fillRect(-16, -38, 32, 6);
  ctx.fillStyle = '#ffd24d';
  ctx.fillRect(-4, -39, 8, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-4, -39, 8, 8);

  // === EARS ===
  const earR = av.ears === 'small' ? 6 : 8.5;
  for (const s of [-1, 1]) {
    ctx.fillStyle = av.skinTone;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(s * 29, -98, earR * 0.72, earR, s * -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (av.ears === 'earrings') {
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#704900';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s * 29, -89, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // === HEAD ===
  ctx.fillStyle = av.skinTone;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (av.faceShape === 'square') {
    ctx.roundRect(-27, -126, 54, 62, 18);
  } else if (av.faceShape === 'oval') {
    ctx.ellipse(0, -96, 26, 33, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, -97, 29, 32, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Warm cheek blush
  if (!opts.isBandit) {
    ctx.fillStyle = 'rgba(235, 110, 100, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-16, -88, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(16, -88, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sideburns
  if (av.gender === 'cowboy' && av.facialHair !== 'none') {
    ctx.fillStyle = hairCol;
    ctx.fillRect(-26, -104, 4, 16);
    ctx.fillRect(22, -104, 4, 16);
  }

  // === EYES ===
  const eyeY = -98;
  const eyeRx = av.eyes === 'big' ? 8.2 : 7.0;
  const eyeRy = av.eyes === 'big' ? 7.6 : av.eyes === 'sleepy' ? 4.2 : 6.0;
  for (const s of [-1, 1]) {
    const ex = s * 11.5;
    if (av.eyes === 'wink' && s === 1) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 1, 6.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      continue;
    }
    if (av.eyes === 'happy') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 3, 6.8, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      continue;
    }
    // Sclera
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Iris
    ctx.fillStyle = av.eyeColor || '#3a9c46';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 0.5, eyeRy * 0.68, 0, Math.PI * 2);
    ctx.fill();
    // Pupil
    ctx.fillStyle = '#121212';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 0.5, eyeRy * 0.36, 0, Math.PI * 2);
    ctx.fill();
    // Catchlight
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex - 2, eyeY - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Eyelashes for cowgirl / big eyes
    if (av.gender === 'cowgirl' || av.eyes === 'big') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(ex + s * (eyeRx - 1), eyeY - 2);
      ctx.lineTo(ex + s * (eyeRx + 2.5), eyeY - 5);
      ctx.stroke();
    }
  }

  // === BROWS ===
  ctx.fillStyle = hairDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  const browY = -109;
  for (const s of [-1, 1]) {
    const bx = s * 11.5;
    if (av.brows === 'thick') {
      ctx.beginPath();
      ctx.roundRect(bx - 8.5, browY - 3, 17, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (av.brows === 'serious') {
      ctx.beginPath();
      ctx.moveTo(bx - s * 8, browY - 2);
      ctx.lineTo(bx + s * 8, browY + 3);
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = hairDark;
      ctx.stroke();
    } else if (av.brows === 'arched' || av.brows === 'cheerful') {
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(bx, browY + (av.brows === 'cheerful' ? 3 : 5), 8.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(bx - 7.5, browY);
      ctx.lineTo(bx + 7.5, browY - 1);
      ctx.stroke();
    }
  }

  // === NOSE ===
  ctx.strokeStyle = darkenHex(av.skinTone, 0.65);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  if (av.nose === 'button') {
    ctx.arc(0, -88, 3.2, 0, Math.PI);
  } else if (av.nose === 'rounded') {
    ctx.arc(0, -87, 4.8, Math.PI * 0.15, Math.PI * 0.85);
  } else if (av.nose === 'sharp') {
    ctx.moveTo(-2, -94);
    ctx.lineTo(3, -86);
    ctx.lineTo(-2, -85);
  } else {
    ctx.moveTo(-1, -93);
    ctx.quadraticCurveTo(3.5, -86, -2.5, -85);
  }
  ctx.stroke();

  // === FACIAL HAIR (under nose / chin) ===
  if (av.facialHair === 'stubble') {
    ctx.fillStyle = 'rgba(42,30,20,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -76, 17, 9, 0, 0, Math.PI);
    ctx.fill();
  } else if (av.facialHair === 'beard') {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-24, -84);
    ctx.quadraticCurveTo(-22, -62, 0, -58);
    ctx.quadraticCurveTo(22, -62, 24, -84);
    ctx.quadraticCurveTo(0, -76, -24, -84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (av.facialHair === 'goatee') {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-9, -73);
    ctx.quadraticCurveTo(0, -61, 9, -73);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // === MOUTH / EXPRESSION ===
  const my = -78;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  if (av.mouth === 'grin' || av.mouth === 'laugh') {
    const mw = av.mouth === 'laugh' ? 14 : 13;
    const mh = av.mouth === 'laugh' ? 12 : 9.5;
    ctx.fillStyle = '#d93d4a';
    ctx.beginPath();
    ctx.moveTo(-mw, my - 1);
    ctx.quadraticCurveTo(0, my + mh * 1.4, mw, my - 1);
    ctx.quadraticCurveTo(0, my + 1, -mw, my - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Teeth bar
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-mw + 2, my);
    ctx.quadraticCurveTo(0, my + 2.5, mw - 2, my);
    ctx.lineTo(mw - 3, my + 4);
    ctx.quadraticCurveTo(0, my + 6, -mw + 3, my + 4);
    ctx.closePath();
    ctx.fill();
  } else if (av.mouth === 'smile') {
    ctx.beginPath();
    ctx.arc(0, my - 4, 11, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  } else if (av.mouth === 'smirk') {
    ctx.beginPath();
    ctx.moveTo(-9, my + 1);
    ctx.quadraticCurveTo(3, my + 4, 11, my - 3);
    ctx.stroke();
  } else if (av.mouth === 'surprised') {
    ctx.fillStyle = '#a83640';
    ctx.beginPath();
    ctx.ellipse(0, my + 1, 5.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-9, my);
    ctx.lineTo(9, my);
    ctx.stroke();
  }

  // Mustache drawn above mouth
  if (av.facialHair === 'mustache' || av.facialHair === 'handlebar') {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    const tip = av.facialHair === 'handlebar' ? 6 : -1;
    ctx.beginPath();
    ctx.moveTo(0, -83);
    ctx.quadraticCurveTo(-11, -85, -16, -79 - tip * 0.5);
    ctx.quadraticCurveTo(-8, -77, 0, -80);
    ctx.quadraticCurveTo(8, -77, 16, -79 - tip * 0.5);
    ctx.quadraticCurveTo(11, -85, 0, -83);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // === HAIR FRONT CAP ===
  ctx.fillStyle = hairCol;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  if (av.hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-26, -110);
    ctx.lineTo(-18, -134);
    ctx.lineTo(-8, -124);
    ctx.lineTo(0, -142);
    ctx.lineTo(9, -124);
    ctx.lineTo(20, -135);
    ctx.lineTo(26, -110);
    ctx.quadraticCurveTo(0, -120, -26, -110);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (av.hat === 'none' || av.hat === 'bandana' || av.hat === 'aviator') {
    ctx.beginPath();
    ctx.moveTo(-29, -104);
    ctx.quadraticCurveTo(-29, -136, 0, -136);
    ctx.quadraticCurveTo(29, -136, 29, -104);
    ctx.quadraticCurveTo(10, -120, -6, -116);
    ctx.quadraticCurveTo(-18, -113, -29, -104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Visible bangs/fringe beneath hat brim
    ctx.beginPath();
    ctx.moveTo(-27, -106);
    ctx.quadraticCurveTo(-10, -121, 2, -115);
    ctx.quadraticCurveTo(14, -121, 27, -106);
    ctx.lineTo(27, -122);
    ctx.lineTo(-27, -122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // === HATS ===
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  if (av.hat === 'cowboy' || av.hat === 'sheriff') {
    const brimCol = av.hat === 'sheriff' ? '#3d332c' : '#9c632e';
    const bandCol = av.hat === 'sheriff' ? '#d4a63a' : '#4a2b12';
    // Crown
    ctx.fillStyle = brimCol;
    ctx.beginPath();
    ctx.moveTo(-25, -118);
    ctx.quadraticCurveTo(-24, -148, -6, -145);
    ctx.quadraticCurveTo(0, -141, 6, -145);
    ctx.quadraticCurveTo(24, -148, 25, -118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Band
    ctx.fillStyle = bandCol;
    ctx.fillRect(-24, -124, 48, 7);
    ctx.strokeRect(-24, -124, 48, 7);
    // Curved brim
    ctx.fillStyle = brimCol;
    ctx.beginPath();
    ctx.ellipse(0, -116, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Silver buckle
    ctx.fillStyle = '#e5ebf0';
    ctx.fillRect(-5, -125, 10, 9);
    ctx.strokeRect(-5, -125, 10, 9);
  } else if (av.hat === 'masha_blue') {
    ctx.fillStyle = '#3896bd';
    ctx.beginPath();
    ctx.ellipse(0, -118, 46, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#257091';
    ctx.beginPath();
    ctx.arc(0, -124, 24, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (av.hat === 'straw') {
    ctx.fillStyle = '#e8cf79';
    ctx.beginPath();
    ctx.ellipse(0, -117, 41, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-22, -140, 44, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b8422c';
    ctx.fillRect(-22, -124, 44, 6);
    ctx.strokeRect(-22, -124, 44, 6);
  } else if (av.hat === 'safari') {
    ctx.fillStyle = '#d4b878';
    ctx.beginPath();
    ctx.ellipse(0, -117, 38, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -119, 25, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6b4c26';
    ctx.fillRect(-25, -122, 50, 5);
  } else if (av.hat === 'ushanka') {
    ctx.fillStyle = '#736559';
    ctx.beginPath();
    ctx.roundRect(-28, -140, 56, 25, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e6e0d2';
    ctx.beginPath();
    ctx.roundRect(-30, -126, 60, 12, 6);
    ctx.fill();
    ctx.stroke();
    // Ear flaps
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#e6e0d2';
      ctx.beginPath();
      ctx.roundRect(s === -1 ? -34 : 24, -120, 10, 22, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else if (av.hat === 'bandana') {
    ctx.fillStyle = '#b82525';
    ctx.beginPath();
    ctx.roundRect(-28, -128, 56, 13, 5);
    ctx.fill();
    ctx.stroke();
  } else if (av.hat === 'aviator') {
    ctx.fillStyle = '#5c3c20';
    ctx.beginPath();
    ctx.arc(0, -116, 29, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#8ad4f5';
      ctx.strokeStyle = '#383028';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(s * 12, -124, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}
