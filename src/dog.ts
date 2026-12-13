// Draws a dachshund walking in a water treadmill, in step with the beat.

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export type Accessory = 'none' | 'shades' | 'headband' | 'santa' | 'scarf' | 'sweater' | 'bow' | 'crown';

export interface Breed {
  name: string;
  /** What this dog adds to the song. */
  plays: string;
  kind: string;
  coat: string;
  ear: string;
  /** Tan points: lower legs, muzzle, eyebrow. */
  tan?: string;
  /** Dapple or piebald patches. */
  spots?: string;
  hair: 'smooth' | 'long' | 'wire';
  size: number;
  watts: number;
  acc: Accessory;
  neon: string;
}

const PINK = '#ff2e88';
const CYAN = '#3df2ff';
const YELLOW = '#ffe66d';

export const BREEDS: readonly Breed[] = [
  { name: 'Lola', plays: 'kick & bass', kind: 'smooth red', coat: '#b5651d', ear: '#8a4513', hair: 'smooth', size: 1, watts: 150, acc: 'none', neon: CYAN },
  { name: 'Kluska', plays: 'hi-hats', kind: 'black & tan', coat: '#2a2430', ear: '#17131c', tan: '#c8843c', hair: 'smooth', size: 1, watts: 170, acc: 'shades', neon: CYAN },
  { name: 'Pączek', plays: 'snare', kind: 'long-haired cream', coat: '#f0d9a8', ear: '#d9b877', hair: 'long', size: 0.95, watts: 190, acc: 'headband', neon: CYAN },
  { name: 'Pyza', plays: 'arpeggio', kind: 'miniature chocolate', coat: '#6b3d25', ear: '#4a2512', tan: '#b97a45', hair: 'smooth', size: 0.76, watts: 210, acc: 'bow', neon: CYAN },
  { name: 'Bigos', plays: 'pads', kind: 'wire-haired', coat: '#8b7458', ear: '#6b5640', hair: 'wire', size: 1, watts: 230, acc: 'scarf', neon: CYAN },
  { name: 'Żurek', plays: 'lead synth', kind: 'silver dapple', coat: '#a3acb6', ear: '#4a4a55', spots: '#34343e', hair: 'smooth', size: 0.95, watts: 250, acc: 'shades', neon: CYAN },
  { name: 'Kabanos', plays: 'shaker', kind: 'long-haired red', coat: '#a9521a', ear: '#7c3a10', hair: 'long', size: 1.04, watts: 260, acc: 'santa', neon: CYAN },
  { name: 'Kopytko', plays: 'octave bass', kind: 'miniature isabella', coat: '#b79a86', ear: '#96796a', hair: 'smooth', size: 0.78, watts: 270, acc: 'sweater', neon: CYAN },
  { name: 'Pierogi', plays: 'bells', kind: 'piebald', coat: '#f7f3ea', ear: '#7a3e10', spots: '#7a3e10', hair: 'smooth', size: 0.97, watts: 290, acc: 'headband', neon: CYAN },
  { name: 'Sernik', plays: 'tom fills', kind: 'long-haired black', coat: '#2b2533', ear: '#1a1520', tan: '#d09a55', hair: 'long', size: 1, watts: 320, acc: 'crown', neon: CYAN },
  { name: 'Makowiec', plays: 'second synth', kind: 'wire chocolate dapple', coat: '#70452c', ear: '#472914', spots: '#3a2010', hair: 'wire', size: 0.9, watts: 340, acc: 'santa', neon: CYAN },
  { name: 'Ogórek', plays: 'cowbell', kind: 'miniature cream', coat: '#f3deb0', ear: '#d6b36c', hair: 'smooth', size: 0.74, watts: 380, acc: 'shades', neon: CYAN },
];

function shade(hex: string, f: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function line(c: Ctx, x1: number, y1: number, x2: number, y2: number): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

function leg(c: Ctx, hx: number, phi: number, col: string, tan: string | undefined, bob: number): void {
  // Stance: the paw rides the belt backwards. Swing: it lifts and comes forward.
  const fx = hx + 9 * Math.cos(phi);
  const fy = -3 - Math.max(0, -Math.sin(phi)) * 7;
  const hy = -22 + bob;
  c.strokeStyle = col;
  c.lineWidth = 10;
  line(c, hx, hy, fx, fy);
  const paw = tan ?? col;
  if (tan !== undefined) {
    c.strokeStyle = tan;
    line(c, (hx + fx) / 2, (hy + fy) / 2, fx, fy);
  }
  c.fillStyle = paw;
  c.beginPath();
  c.ellipse(fx + 3, fy + 0.5, 6, 3.5, 0, 0, TAU);
  c.fill();
}

/** Origin: the ground under the middle of the dog. It faces right. */
export function drawDog(c: Ctx, b: Breed, beat: number, seed: number): void {
  const phi = Math.PI * beat;
  const bob = -Math.abs(Math.sin(phi)) * 3;
  const far = shade(b.coat, 0.62);
  const farTan = b.tan === undefined ? undefined : shade(b.tan, 0.62);

  c.save();
  c.scale(b.size, b.size);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  leg(c, 46, phi + Math.PI, far, farTan, bob);
  leg(c, -44, phi, far, farTan, bob);

  // Tail: two wags a beat.
  c.save();
  c.translate(-56, -40 + bob);
  c.rotate(-0.45 + 0.45 * Math.sin(phi * 4));
  c.strokeStyle = b.coat;
  c.lineWidth = b.hair === 'long' ? 7 : 5;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(-16, -6, -26, -24);
  c.stroke();
  if (b.hair === 'long') {
    c.strokeStyle = b.ear;
    c.lineWidth = 3;
    for (let i = 1; i <= 4; i++) line(c, -6 * i, -5 * i, -6 * i - 5, -5 * i + 9);
  }
  c.restore();

  // Body: a long sausage with a chest and a rump.
  const body = new Path2D();
  body.roundRect(-58, -48 + bob, 116, 30, 15);
  body.ellipse(40, -32 + bob, 22, 18, 0, 0, TAU);
  body.ellipse(-44, -33 + bob, 17, 16, 0, 0, TAU);
  c.fillStyle = b.coat;
  c.fill(body);

  c.save();
  c.clip(body);
  if (b.spots !== undefined) {
    const r = rng(seed * 977 + 13);
    c.fillStyle = b.spots;
    const piebald = b.kind === 'piebald';
    for (let i = 0; i < (piebald ? 5 : 16); i++) {
      const size = piebald ? 12 + r() * 10 : 3 + r() * 6;
      c.beginPath();
      c.ellipse(-60 + r() * 120, -50 + bob + r() * 34, size, size * (0.6 + r() * 0.4), r() * 3, 0, TAU);
      c.fill();
    }
  }
  if (b.acc === 'sweater') {
    c.fillStyle = PINK;
    c.fillRect(-34, -60 + bob, 78, 60);
    c.fillStyle = CYAN;
    c.fillRect(-34, -40 + bob, 78, 4);
    c.fillStyle = YELLOW;
    c.fillRect(-34, -32 + bob, 78, 3);
  }
  const belly = c.createLinearGradient(0, -48 + bob, 0, -14 + bob);
  belly.addColorStop(0, 'rgba(255,170,230,0.16)');
  belly.addColorStop(0.45, 'rgba(0,0,0,0)');
  belly.addColorStop(1, 'rgba(0,0,0,0.3)');
  c.fillStyle = belly;
  c.fillRect(-70, -60 + bob, 140, 60);
  c.restore();

  if (b.hair === 'long') {
    c.strokeStyle = b.ear;
    c.lineWidth = 4;
    const sway = 2 * Math.sin(phi * 2);
    for (let x = -50; x <= 54; x += 7) line(c, x, -20 + bob, x - 3 + sway, -10 + bob);
  }
  if (b.hair === 'wire') {
    c.strokeStyle = b.ear;
    c.lineWidth = 2;
    for (let x = -50; x <= 40; x += 8) line(c, x, -47 + bob, x - 3, -52 + bob);
  }

  leg(c, 40, phi, b.coat, b.tan, bob);
  leg(c, -50, phi + Math.PI, b.coat, b.tan, bob);

  // Head: nods twice a beat, ear flaps on every step.
  c.save();
  c.translate(56, -44 + bob);
  c.rotate(Math.sin(phi * 2) * 0.05);
  c.strokeStyle = b.coat;
  c.lineWidth = 22;
  line(c, -6, 4, 10, -14);
  if (b.acc === 'scarf') {
    c.strokeStyle = PINK;
    c.lineWidth = 7;
    line(c, -7, -13, 11, 3);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-7, -13);
    c.quadraticCurveTo(-18, -16, -27, -9 + 5 * Math.sin(phi * 2));
    c.stroke();
  }

  // Open, happy mouth with the tongue out. Drawn first, so the muzzle covers its top.
  c.fillStyle = '#3a1420';
  c.beginPath();
  c.ellipse(36, -9, 11, 4, 0.15, 0, TAU);
  c.fill();
  c.fillStyle = '#ff7aa8';
  c.beginPath();
  c.roundRect(39, -10, 7, 10 + 2.5 * Math.sin(phi * 2), 3.5);
  c.fill();

  c.fillStyle = b.coat;
  c.beginPath();
  c.ellipse(16, -20, 16, 14, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(38, -16, 18, 8, 0.08, 0, TAU);
  c.fill();
  if (b.tan !== undefined) {
    c.fillStyle = b.tan;
    c.beginPath();
    c.ellipse(40, -13, 14, 4.5, 0.08, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(23, -30, 2.2, 0, TAU);
    c.fill();
  }
  if (b.hair === 'wire') {
    c.strokeStyle = shade(b.coat, 1.25);
    c.lineWidth = 3;
    for (let x = 34; x <= 50; x += 4) line(c, x, -10, x - 2, -1 + Math.sin(phi * 2 + x));
    line(c, 18, -30, 27, -29);
  }
  c.fillStyle = '#15101a';
  c.beginPath();
  c.arc(55, -17, 4, 0, TAU);
  c.fill();

  if (b.acc === 'shades') {
    c.fillStyle = '#0a0a12';
    c.beginPath();
    c.roundRect(14, -29, 16, 9, 3);
    c.fill();
    c.strokeStyle = '#0a0a12';
    c.lineWidth = 2;
    line(c, 15, -26, 5, -28);
    c.strokeStyle = CYAN;
    c.lineWidth = 1.5;
    line(c, 18, -23, 23, -27);
  } else {
    c.fillStyle = '#120c14';
    c.beginPath();
    c.arc(22, -24, 3.2, 0, TAU);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(23.2, -25.2, 1.1, 0, TAU);
    c.fill();
  }

  c.save();
  c.translate(9, -28);
  c.rotate(0.15 + 0.4 * Math.abs(Math.sin(phi)));
  const earLength = b.hair === 'long' ? 21 : 16;
  c.fillStyle = b.ear;
  c.beginPath();
  c.ellipse(0, earLength - 2, 9, earLength, 0, 0, TAU);
  c.fill();
  if (b.hair === 'long') {
    c.strokeStyle = b.ear;
    c.lineWidth = 3;
    for (let x = -6; x <= 6; x += 4) line(c, x, earLength * 2 - 6, x - 1, earLength * 2 + 3);
  }
  c.restore();

  if (b.acc === 'headband') {
    c.strokeStyle = PINK;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(16, -20, 14.5, Math.PI * 1.12, Math.PI * 1.78);
    c.stroke();
  } else if (b.acc === 'santa') {
    c.fillStyle = '#e3243b';
    c.beginPath();
    c.moveTo(3, -29);
    c.lineTo(29, -31);
    c.quadraticCurveTo(16, -52, -5, -50);
    c.closePath();
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    line(c, 3, -29, 29, -31);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(-6, -50, 4.5, 0, TAU);
    c.fill();
  } else if (b.acc === 'bow') {
    c.fillStyle = PINK;
    c.beginPath();
    c.moveTo(12, -35);
    c.lineTo(2, -42);
    c.lineTo(2, -28);
    c.closePath();
    c.moveTo(12, -35);
    c.lineTo(22, -42);
    c.lineTo(22, -28);
    c.closePath();
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(12, -35, 2.5, 0, TAU);
    c.fill();
  } else if (b.acc === 'crown') {
    c.fillStyle = '#ffd23f';
    c.beginPath();
    c.moveTo(6, -31);
    c.lineTo(5, -45);
    c.lineTo(11, -38);
    c.lineTo(16, -47);
    c.lineTo(21, -38);
    c.lineTo(27, -45);
    c.lineTo(26, -32);
    c.closePath();
    c.fill();
  }
  c.restore();
  c.restore();
}

/** Tank half width and the extent above and below the belt, in tank units. */
export const TANK = { halfWidth: 95, top: -95, bottom: 24 } as const;

/** Origin: the middle of the top of the belt, where the paws land. */
export function drawTank(c: Ctx, b: Breed, beat: number, seed: number, singing: boolean, dog: number): void {
  // dog: 0 for an empty treadmill, 1 with the dachshund fully there.
  const frac = beat - Math.floor(beat);
  const base = c.globalAlpha;
  const run = dog > 0 ? beat : 0;

  c.fillStyle = 'rgba(24,10,58,0.82)';
  c.beginPath();
  c.roundRect(-TANK.halfWidth, TANK.top, TANK.halfWidth * 2, TANK.bottom - TANK.top, 10);
  c.fill();

  // The belt runs at the speed of the paws on it.
  c.save();
  c.beginPath();
  c.roundRect(-86, 0, 172, 13, 6.5);
  c.fillStyle = '#2b2140';
  c.fill();
  c.clip();
  c.strokeStyle = '#6a58a0';
  c.lineWidth = 2;
  const offset = (run * 18 * b.size) % 12;
  for (let x = -98; x < 110; x += 12) line(c, x - offset + 4, 1, x - offset, 12);
  c.restore();
  for (const x of [-79.5, 79.5]) {
    c.fillStyle = '#8f7fd0';
    c.beginPath();
    c.arc(x, 6.5, 5, 0, TAU);
    c.fill();
    const a = (-run * 18 * b.size) / 5;
    c.strokeStyle = '#1b1230';
    c.lineWidth = 1.5;
    line(c, x - 4 * Math.cos(a), 6.5 - 4 * Math.sin(a), x + 4 * Math.cos(a), 6.5 + 4 * Math.sin(a));
  }

  if (dog > 0) {
    c.save();
    c.globalAlpha = base * dog;
    c.translate(-8, 0);
    drawDog(c, b, beat, seed);
    c.restore();
  }

  // Water up to the belly.
  c.save();
  c.beginPath();
  c.rect(-TANK.halfWidth + 2, TANK.top, TANK.halfWidth * 2 - 4, TANK.bottom - TANK.top - 2);
  c.clip();
  const level = -27 * Math.min(1, b.size + 0.1);
  const surface = (x: number): number => level + 2 * Math.sin(x * 0.09 + beat * Math.PI + seed) + Math.sin(x * 0.21 - beat * 2);
  c.beginPath();
  c.moveTo(-TANK.halfWidth, surface(-TANK.halfWidth));
  for (let x = -TANK.halfWidth + 6; x <= TANK.halfWidth; x += 6) c.lineTo(x, surface(x));
  c.lineTo(TANK.halfWidth, TANK.bottom);
  c.lineTo(-TANK.halfWidth, TANK.bottom);
  c.closePath();
  const water = c.createLinearGradient(0, level, 0, TANK.bottom);
  water.addColorStop(0, 'rgba(70,230,255,0.42)');
  water.addColorStop(1, 'rgba(40,110,255,0.3)');
  c.fillStyle = water;
  c.fill();
  c.strokeStyle = 'rgba(200,250,255,0.85)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-TANK.halfWidth, surface(-TANK.halfWidth));
  for (let x = -TANK.halfWidth + 6; x <= TANK.halfWidth; x += 6) c.lineTo(x, surface(x));
  c.stroke();

  c.fillStyle = 'rgba(220,250,255,0.6)';
  const r = rng(seed * 31 + 7);
  for (let i = 0; i < 6; i++) {
    const period = 2 + r() * 3;
    const rise = (beat / period + r()) % 1;
    c.beginPath();
    c.arc(-80 + r() * 160 + 3 * Math.sin(beat + i), 10 + (level - 10) * rise, 1 + r() * 1.8, 0, TAU);
    c.fill();
  }
  // A splash on every step.
  c.fillStyle = `rgba(220,250,255,${(1 - frac) * 0.9 * dog})`;
  for (const px of [44 * b.size - 8, -46 * b.size - 8]) {
    for (const side of [-1, 1]) {
      c.beginPath();
      c.arc(px + side * (7 + 12 * frac), level + 3 - 34 * frac * (1 - frac), 1.6, 0, TAU);
      c.fill();
    }
  }
  c.restore();

  // Glass, open at the top.
  c.save();
  c.strokeStyle = b.neon;
  c.shadowColor = b.neon;
  c.shadowBlur = 10;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-TANK.halfWidth, TANK.top);
  c.lineTo(-TANK.halfWidth, TANK.bottom - 12);
  c.quadraticCurveTo(-TANK.halfWidth, TANK.bottom, -TANK.halfWidth + 12, TANK.bottom);
  c.lineTo(TANK.halfWidth - 12, TANK.bottom);
  c.quadraticCurveTo(TANK.halfWidth, TANK.bottom, TANK.halfWidth, TANK.bottom - 12);
  c.lineTo(TANK.halfWidth, TANK.top);
  c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.16)';
  c.lineWidth = 3;
  line(c, -84, -84, -70, -70);
  line(c, -84, -72, -78, -66);

  if (singing && dog > 0.5) {
    const cycle = (beat / 2 + seed * 0.37) % 1;
    c.globalAlpha = base * (1 - cycle);
    c.fillStyle = b.neon;
    c.font = '700 18px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(seed % 2 === 0 ? '♪' : '♫', 66 + 6 * Math.sin(beat * 2 + seed), -100 - 26 * cycle);
    c.globalAlpha = base;
  }

  c.textAlign = 'center';
  if (dog < 0.05) {
    c.fillStyle = 'rgba(235,215,255,0.8)';
    c.font = '12px system-ui, sans-serif';
    c.fillText('An empty treadmill. Nothing to power yet.', 0, 46);
    return;
  }
  c.globalAlpha = base * dog;
  c.fillStyle = '#fff';
  c.font = '700 14px system-ui, sans-serif';
  c.fillText(b.name, 0, 43);
  c.fillStyle = 'rgba(235,215,255,0.8)';
  c.font = '11px system-ui, sans-serif';
  c.fillText(`${b.kind} · ${b.watts} W`, 0, 58);
  c.fillStyle = b.neon;
  c.font = '600 11px system-ui, sans-serif';
  c.fillText(`♪ ${b.plays}`, 0, 73);
  c.globalAlpha = base;
}
