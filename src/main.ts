import './style.css';
import { BREEDS, TANK, drawTank, glow, type Breed } from './dog';
import { BPM, Music } from './music';

// A day, in order, small things first: everything in it takes personal energy. W stands for woofs.
interface Load {
  id: string;
  emoji: string;
  label: string;
  watts: number;
}

const LOADS: readonly Load[] = [
  { id: 'bed', emoji: '🛏️', label: 'Getting out of bed', watts: 60 },
  { id: 'shower', emoji: '🚿', label: 'Taking a shower', watts: 70 },
  { id: 'breakfast', emoji: '🍳', label: 'Making breakfast', watts: 80 },
  { id: 'walk', emoji: '🦮', label: 'Walking the dog', watts: 90 },
  { id: 'commute', emoji: '🚌', label: 'Commuting', watts: 110 },
  { id: 'standup', emoji: '📅', label: 'Monday stand-up', watts: 120 },
  { id: 'inbox', emoji: '📧', label: 'Inbox zero', watts: 130 },
  { id: 'talk', emoji: '💬', label: 'Small talk', watts: 100 },
  { id: 'focus', emoji: '🧠', label: 'Deep focus', watts: 160 },
  { id: 'call', emoji: '📞', label: 'Calling the dentist', watts: 120 },
  { id: 'gym', emoji: '🏋️', label: 'Going to the gym', watts: 200 },
  { id: 'dinner', emoji: '🍲', label: 'Cooking dinner', watts: 140 },
  { id: 'laundry', emoji: '🧺', label: 'Laundry', watts: 120 },
  { id: 'vacuum', emoji: '🧹', label: 'Vacuuming', watts: 130 },
  { id: 'taxes', emoji: '🧾', label: 'Doing taxes', watts: 260 },
  { id: 'gifts', emoji: '🎁', label: 'Christmas shopping', watts: 240 },
  { id: 'tree', emoji: '🎄', label: 'Decorating the tree', watts: 150 },
  { id: 'party', emoji: '🎉', label: 'Office party', watts: 170 },
  { id: 'toddler', emoji: '👶', label: 'Toddler bedtime', watts: 300 },
  { id: 'calm', emoji: '🧘', label: 'Staying calm', watts: 200 },
];

interface Plug {
  load: Load;
  x: number;
  y: number;
  s: number;
  appear: number;
  leaving: boolean;
  power: number;
  placed: boolean;
}

interface Pup {
  breed: Breed;
  seed: number;
  x: number;
  y: number;
  s: number;
  appear: number;
  leaving: boolean;
  placed: boolean;
}

const PINK = '#ff2e88';
const CYAN = '#3df2ff';
const YELLOW = '#ffe66d';
const TAU = Math.PI * 2;
// A tank, the cable beside it and a gap.
const TANK_BOX = TANK.halfWidth * 2 + 50;
const CABLE = TANK.halfWidth + 13;

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <header>
    <h1>Dachshund Power</h1>
    <p id="hud" aria-live="polite"></p>
  </header>
  <div id="stage"><canvas role="img" aria-label="Dachshunds walking on water treadmills, generating the energy for everything in your day."></canvas></div>
  <section id="panel" aria-label="Your day">
    <button type="button" id="add" class="primary"></button>
    <button type="button" id="remove">− Take one away</button>
    <button type="button" id="sound" aria-label="Mute the song" aria-pressed="false">🔊</button>
  </section>`;

const canvas = app.querySelector('canvas');
const hud = app.querySelector<HTMLElement>('#hud');
const addButton = app.querySelector<HTMLButtonElement>('#add');
const removeButton = app.querySelector<HTMLButtonElement>('#remove');
const soundButton = app.querySelector<HTMLButtonElement>('#sound');
const context = canvas?.getContext('2d') ?? null;
if (canvas === null || hud === null || addButton === null || removeButton === null || soundButton === null || context === null) {
  throw new Error('Could not set up the page');
}
const c: CanvasRenderingContext2D = context;

const music = new Music();
const plugs: Plug[] = [];
const pups: Pup[] = [];
let width = 0;
let height = 0;
let horizon = 0;
let spawnIn = 0;
let muted = false;
// 1 is full sharpness. It is lowered when the browser cannot keep up, so the walk stays smooth.
let quality = 1;
let slowFrames = 0;

// ---- the day: things are added in order, and taken away from the end ----

const active = (): Plug[] => plugs.filter((p) => !p.leaving);

function addNext(): void {
  const load = LOADS[active().length];
  if (load === undefined) return;
  const existing = plugs.find((p) => p.load.id === load.id);
  if (existing !== undefined) existing.leaving = false;
  else plugs.push({ load, x: 0, y: 0, s: 1, appear: 0, leaving: false, power: 0, placed: false });
  syncButtons();
}

function removeLast(): void {
  const last = active().at(-1);
  if (last !== undefined) last.leaving = true;
  syncButtons();
}

function syncButtons(): void {
  const count = active().length;
  const next = LOADS[count];
  if (addButton !== null) {
    addButton.disabled = next === undefined;
    addButton.textContent = next === undefined ? 'That is the whole day' : `+ ${next.emoji} ${next.label}`;
  }
  if (removeButton !== null) removeButton.disabled = count === 0;
  if (soundButton !== null) {
    soundButton.textContent = muted ? '🔇' : '🔊';
    soundButton.setAttribute('aria-pressed', String(muted));
  }
}

// The song plays whenever a dachshund is walking. A browser lets it start only from a click, so every click starts it.
app.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (button === null) return;
  music.start();
  if (button.id === 'add') addNext();
  else if (button.id === 'remove') removeLast();
  else if (button.id === 'sound') {
    muted = !muted;
    music.setMuted(muted);
    syncButtons();
  }
});

// ---- layout ----

interface Slot {
  x: number;
  y: number;
  s: number;
}

/** Places n boxes of uw by uh in the area, in centred rows, as large as they fit. */
function fit(n: number, x0: number, y0: number, w: number, h: number, uw: number, uh: number, maxScale: number): Slot[] {
  let scale = 0;
  let cols = 1;
  for (let k = 1; k <= n; k++) {
    const rows = Math.ceil(n / k);
    const s = Math.min(w / (k * uw), h / (rows * uh), maxScale);
    if (s > scale + 1e-6) {
      scale = s;
      cols = k;
    }
  }
  const rows = Math.ceil(n / cols);
  const slots: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const inRow = row < rows - 1 ? cols : n - cols * (rows - 1);
    slots.push({
      x: x0 + w / 2 + ((i % cols) - (inRow - 1) / 2) * uw * scale,
      y: y0 + h / 2 + (row - (rows - 1) / 2) * uh * scale,
      s: scale,
    });
  }
  return slots;
}

function resize(): void {
  if (canvas === null) return;
  const box = (canvas.parentElement ?? canvas).getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2) * quality;
  width = box.width;
  height = box.height;
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  horizon = height * 0.4;
  renderScenery(ratio);
  // Snap to the new layout instead of gliding there, and repaint now: resizing a canvas clears it.
  for (const item of [...plugs, ...pups]) item.placed = false;
  update(0);
  paint(music.beat(performance.now()));
}

// ---- simulation ----

let demand = 0;
let supply = 0;

function update(dt: number): void {
  demand = 0;
  for (const plug of plugs) if (!plug.leaving) demand += plug.load.watts;

  let needed = demand === 0 ? 0 : BREEDS.length;
  let total = 0;
  for (let i = 0; i < BREEDS.length && demand > 0; i++) {
    total += BREEDS[i]?.watts ?? 0;
    if (total >= demand) {
      needed = i + 1;
      break;
    }
  }

  const working = pups.filter((p) => !p.leaving);
  spawnIn -= dt;
  if (working.length < needed && spawnIn <= 0) {
    const returning = pups[working.length];
    const breed = BREEDS[working.length];
    if (returning !== undefined) returning.leaving = false;
    else if (breed !== undefined) {
      pups.push({ breed, seed: working.length, x: 0, y: 0, s: 1, appear: 0, leaving: false, placed: false });
    }
    spawnIn = 0.4;
  } else if (working.length > needed) {
    const last = working[working.length - 1];
    if (last !== undefined) last.leaving = true;
  }

  const ease = Math.min(1, dt * 7);
  for (const list of [plugs, pups]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      if (item === undefined) continue;
      item.appear = Math.max(0, Math.min(1, item.appear + (item.leaving ? -dt * 2.5 : dt * 1.6)));
      if (item.leaving && item.appear <= 0) list.splice(i, 1);
    }
  }

  const plugSlots = fit(plugs.length, 10, 6, width - 20, horizon - 26, 128, 106, 1.05);
  plugs.forEach((plug, i) => settle(plug, plugSlots[i], ease));
  const pupSlots = fit(pups.length, 6, horizon + 16, width - 12, height - horizon - 20, TANK_BOX, 186, 1.5);
  pups.forEach((pup, i) => {
    const slot = pupSlots[i];
    // The slot is the middle of the box; the tank's origin is its belt.
    settle(pup, slot === undefined ? undefined : { x: slot.x, y: slot.y + 11 * slot.s, s: slot.s }, ease);
  });

  supply = 0;
  for (const pup of pups) if (!pup.leaving && pup.appear > 0.85) supply += pup.breed.watts;
  let used = 0;
  for (const plug of plugs) {
    if (!plug.leaving) used += plug.load.watts;
    const target = !plug.leaving && used <= supply ? 1 : 0;
    plug.power += (target - plug.power) * Math.min(1, dt * 6);
  }

  music.level = Math.min(BREEDS.length, pups.filter((p) => !p.leaving).length);
}

function settle(item: Plug | Pup, slot: Slot | undefined, ease: number): void {
  if (slot === undefined) return;
  if (!item.placed) {
    item.x = slot.x;
    item.y = slot.y;
    item.s = slot.s;
    item.placed = true;
    return;
  }
  item.x += (slot.x - item.x) * ease;
  item.y += (slot.y - item.y) * ease;
  item.s += (slot.s - item.s) * ease;
}

// ---- drawing ----

const stars = Array.from({ length: 70 }, (_, i) => ({
  x: Math.abs((Math.sin(i * 127.1) * 43758.5453) % 1),
  y: Math.abs((Math.sin(i * 311.7) * 24634.6345) % 1),
  r: 0.5 + (i % 3) * 0.4,
}));

// Everything that does not move, the sky, the stars, the sun and the floor, is painted once per size.
const scenery = document.createElement('canvas');
function renderScenery(ratio: number): void {
  scenery.width = Math.max(1, Math.round(width * ratio));
  scenery.height = Math.max(1, Math.round(height * ratio));
  const g = scenery.getContext('2d');
  if (g === null) return;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);

  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#0b0221');
  sky.addColorStop(0.6, '#2a0845');
  sky.addColorStop(1, '#7a1f6e');
  g.fillStyle = sky;
  g.fillRect(0, 0, width, horizon);

  g.fillStyle = '#fff';
  for (const [i, star] of stars.entries()) {
    g.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(i));
    g.beginPath();
    g.arc(star.x * width, star.y * horizon * 0.85, star.r, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;

  const radius = Math.min(width * 0.24, horizon * 0.82);
  g.save();
  g.beginPath();
  g.rect(0, horizon - radius - 40, width, radius * 0.5 + 40);
  const step = (radius * 0.5) / 6;
  for (let i = 0; i < 6; i++) g.rect(0, horizon - radius * 0.5 + i * step, width, step * (0.78 - i * 0.1));
  g.clip();
  const sun = g.createLinearGradient(0, horizon - radius, 0, horizon);
  sun.addColorStop(0, YELLOW);
  sun.addColorStop(0.55, '#ff8a5c');
  sun.addColorStop(1, PINK);
  g.fillStyle = sun;
  g.shadowColor = PINK;
  g.shadowBlur = 30;
  g.beginPath();
  g.arc(width / 2, horizon, radius, Math.PI, TAU);
  g.fill();
  g.restore();

  const floor = g.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, '#240742');
  floor.addColorStop(1, '#08010f');
  g.fillStyle = floor;
  g.fillRect(0, horizon, width, height - horizon);
  g.strokeStyle = 'rgba(255,46,200,0.3)';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = -14; i <= 14; i++) {
    g.moveTo(width / 2 + i * width * 0.035, horizon);
    g.lineTo(width / 2 + i * width * 0.22, height);
  }
  g.stroke();
}

function drawBackdrop(beat: number): void {
  c.drawImage(scenery, 0, 0, width, height);
  // The floor rolls towards you, one line a beat.
  const frac = beat - Math.floor(beat);
  c.strokeStyle = 'rgba(255,46,200,0.3)';
  c.lineWidth = 1;
  c.beginPath();
  for (let k = 0; k < 9; k++) {
    const y = horizon + (height - horizon) * ((k + frac) / 9) ** 2;
    c.moveTo(0, y);
    c.lineTo(width, y);
  }
  c.stroke();
}

function drawWires(beat: number): void {
  let left = width / 2;
  let right = width / 2;
  c.save();
  c.lineJoin = 'round';
  c.setLineDash([10, 8]);
  c.lineDashOffset = beat * 18;

  // From every treadmill up to the bus.
  for (const pup of pups) {
    const x = pup.x + CABLE * pup.s;
    left = Math.min(left, x);
    right = Math.max(right, x);
    c.globalAlpha = pup.appear;
    c.beginPath();
    c.moveTo(pup.x + (TANK.halfWidth - 15) * pup.s, pup.y + 7 * pup.s);
    c.lineTo(x, pup.y + 7 * pup.s);
    c.lineTo(x, horizon);
    glow(c, CYAN, 2.5);
  }

  // From the bus up to everything in the day.
  for (const plug of plugs) {
    left = Math.min(left, plug.x);
    right = Math.max(right, plug.x);
    c.globalAlpha = plug.appear * (0.25 + 0.75 * plug.power);
    c.beginPath();
    c.moveTo(plug.x, horizon);
    c.lineTo(plug.x, plug.y + 46 * plug.s);
    glow(c, PINK, 2.5);
  }

  c.globalAlpha = 1;
  c.setLineDash([]);
  if (right - left >= 1) {
    c.beginPath();
    c.moveTo(left, horizon);
    c.lineTo(right, horizon);
    glow(c, CYAN, 3);
  }
  c.restore();
}

function wrap(label: string): string[] {
  if (label.length <= 13 || !label.includes(' ')) return [label];
  let best = label.indexOf(' ');
  for (let i = 0; i < label.length; i++) {
    if (label[i] === ' ' && Math.abs(i - label.length / 2) < Math.abs(best - label.length / 2)) best = i;
  }
  return [label.slice(0, best), label.slice(best + 1)];
}

// A tile, 116 by 94 around its middle. Text and emoji are slow to draw, so a powered tile is drawn once into a picture.
const TILE = { width: 136, height: 114, detail: 2 } as const;
function renderTile(g: CanvasRenderingContext2D, load: Load, power: number, flicker: number): void {
  const alpha = g.globalAlpha;
  const waiting = power < 0.5;
  g.beginPath();
  g.roundRect(-58, -48, 116, 94, 14);
  g.fillStyle = 'rgba(12,3,34,0.86)';
  g.fill();
  g.globalAlpha = alpha * (0.3 + 0.7 * power);
  glow(g, PINK, 2);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.globalAlpha = alpha * (waiting ? 0.3 + 0.15 * flicker : 1);
  g.font = '32px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  g.fillText(load.emoji, 0, -20);

  g.globalAlpha = alpha * (waiting ? 0.55 : 1);
  g.fillStyle = '#fff';
  g.font = '600 12px system-ui, sans-serif';
  const lines = wrap(load.label);
  lines.forEach((text, i) => g.fillText(text, 0, (lines.length === 1 ? 14 : 8) + i * 13));
  g.fillStyle = PINK;
  g.font = '11px system-ui, sans-serif';
  g.fillText(waiting ? 'waiting for a dog…' : `${load.watts} W`, 0, 36);
  g.globalAlpha = alpha;
}

const tiles = new Map<string, HTMLCanvasElement>();
function tile(load: Load): HTMLCanvasElement {
  let picture = tiles.get(load.id);
  if (picture === undefined) {
    picture = document.createElement('canvas');
    picture.width = TILE.width * TILE.detail;
    picture.height = TILE.height * TILE.detail;
    const g = picture.getContext('2d');
    if (g !== null) {
      g.scale(TILE.detail, TILE.detail);
      g.translate(TILE.width / 2, TILE.height / 2 + 1);
      renderTile(g, load, 1, 0);
    }
    tiles.set(load.id, picture);
  }
  return picture;
}

function drawPlug(plug: Plug, beat: number, index: number): void {
  const frac = beat - Math.floor(beat);
  const grow = plug.s * (0.7 + 0.3 * plug.appear);
  c.save();
  c.translate(plug.x, plug.y);
  c.scale(grow, grow);
  c.globalAlpha = plug.appear;
  if (plug.power > 0.97) {
    // Powered things bounce on the beat.
    const bounce = -3 * (1 - frac) ** 2 * (index % 2 === Math.floor(beat) % 2 ? 1 : 0.3);
    c.drawImage(tile(plug.load), -TILE.width / 2, -TILE.height / 2 - 1 + bounce, TILE.width, TILE.height);
  } else {
    // Unpowered ones flicker and wait for a dachshund.
    renderTile(c, plug.load, plug.power, Math.sin(beat * 12));
  }
  c.restore();
}

function drawPup(pup: Pup, beat: number): void {
  // The first treadmill is always there: Lola walks on and off it. The others arrive with their dog.
  const first = pup.seed === 0;
  c.save();
  c.translate(pup.x, pup.y + (first ? 0 : (1 - pup.appear) * 30 * pup.s));
  c.scale(pup.s, pup.s);
  c.globalAlpha = first ? 1 : pup.appear;
  drawTank(c, pup.breed, beat, pup.seed, music.playing, first ? pup.appear : 1);
  c.restore();
}

function drawEmptyTreadmill(beat: number): void {
  const lola = BREEDS[0];
  const slot = fit(1, 6, horizon + 16, width - 12, height - horizon - 20, TANK_BOX, 186, 1.5)[0];
  if (lola === undefined || slot === undefined) return;
  c.save();
  c.translate(slot.x, slot.y + 11 * slot.s);
  c.scale(slot.s, slot.s);
  drawTank(c, lola, beat, 0, false, 0);
  c.restore();
}

let hudText = '';
function drawHud(): void {
  const working = pups.filter((p) => !p.leaving).length;
  const short = supply < demand;
  const text =
    `<span>Your day takes <b>${demand.toLocaleString('en')} W</b></span>` +
    `<span class="${short ? 'short' : ''}">${working} ${working === 1 ? 'dachshund makes' : 'dachshunds make'} <b>${supply.toLocaleString('en')} W</b></span>` +
    `<span>W = woofs</span>`;
  if (text !== hudText && hud !== null) {
    hud.innerHTML = text;
    hudText = text;
  }
}

let last = performance.now();
function frame(now: number): void {
  const elapsed = now - last;
  const dt = Math.min(0.05, elapsed / 1000);
  last = now;
  // Half a second of frames slower than 30 a second: draw fewer pixels.
  slowFrames = elapsed > 34 && elapsed < 500 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
  if (slowFrames > 15 && quality > 0.5) {
    quality = Math.max(0.5, quality - 0.25);
    slowFrames = 0;
    resize();
  }
  update(dt);
  paint(music.beat(now));
  requestAnimationFrame(frame);
}

function paint(beat: number): void {
  c.clearRect(0, 0, width, height);
  drawBackdrop(beat);
  drawWires(beat);
  plugs.forEach((plug, i) => drawPlug(plug, beat, i));
  if (pups.length === 0) drawEmptyTreadmill(beat);
  for (const pup of pups) drawPup(pup, beat);
  drawHud();
}

new ResizeObserver(resize).observe(canvas.parentElement ?? canvas);
resize();

// The day starts empty and silent. ?demo=N adds the first N things, for screenshots.
const demo = Number(new URLSearchParams(location.search).get('demo') ?? 0);
if (demo > 0) {
  for (let i = 0; i < demo; i++) addNext();
  // Skip the entrances, so a screenshot shows everyone at work.
  for (let i = 0; i < 300; i++) update(0.05);
  // ?bench=1 puts the time one frame takes to paint, in milliseconds, in the title of the page.
  if (new URLSearchParams(location.search).get('bench') === '1') {
    const started = performance.now();
    for (let i = 0; i < 200; i++) {
      paint(i / 20);
      c.getImageData(0, 0, 1, 1);
    }
    document.title = `${((performance.now() - started) / 200).toFixed(2)} ms a frame`;
  }
  // ?song=1 also tries to start the song; a browser only allows that where autoplay is allowed.
  if (new URLSearchParams(location.search).get('song') === '1') music.start();
}
syncButtons();
requestAnimationFrame(frame);
