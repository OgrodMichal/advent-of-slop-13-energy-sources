import './style.css';
import { BREEDS, TANK, drawTank, type Breed } from './dog';
import { BPM, Music } from './music';

// Everything on this page that needs power, mains or personal. W stands for woofs.
interface Load {
  id: string;
  emoji: string;
  label: string;
  watts: number;
  kind: 'grid' | 'self';
}

const LOADS: readonly Load[] = [
  { id: 'bulb', emoji: '💡', label: 'Light bulb', watts: 60, kind: 'grid' },
  { id: 'tree', emoji: '🎄', label: 'Christmas tree', watts: 80, kind: 'grid' },
  { id: 'laptop', emoji: '💻', label: 'Laptop', watts: 90, kind: 'grid' },
  { id: 'synth', emoji: '🎹', label: 'Synthesizer', watts: 90, kind: 'grid' },
  { id: 'disco', emoji: '🪩', label: 'Disco ball', watts: 100, kind: 'grid' },
  { id: 'tv', emoji: '📺', label: 'Television', watts: 110, kind: 'grid' },
  { id: 'coffee', emoji: '☕', label: 'Coffee machine', watts: 120, kind: 'grid' },
  { id: 'arcade', emoji: '🕹️', label: 'Arcade cabinet', watts: 130, kind: 'grid' },
  { id: 'fridge', emoji: '🧊', label: 'Fridge', watts: 150, kind: 'grid' },
  { id: 'kettle', emoji: '🫖', label: 'Kettle', watts: 200, kind: 'grid' },
  { id: 'car', emoji: '🚗', label: 'Electric car', watts: 400, kind: 'grid' },
  { id: 'gpu', emoji: '🤖', label: 'AI slop GPU', watts: 500, kind: 'grid' },
  { id: 'talk', emoji: '💬', label: 'Small talk', watts: 90, kind: 'self' },
  { id: 'walk', emoji: '🦮', label: 'Walking the dog', watts: 100, kind: 'self' },
  { id: 'laundry', emoji: '🧺', label: 'Laundry', watts: 110, kind: 'self' },
  { id: 'standup', emoji: '📅', label: 'Monday stand-up', watts: 120, kind: 'self' },
  { id: 'party', emoji: '🎉', label: 'Office party', watts: 140, kind: 'self' },
  { id: 'bed', emoji: '🛏️', label: 'Getting out of bed', watts: 150, kind: 'self' },
  { id: 'focus', emoji: '🧠', label: 'Deep focus', watts: 160, kind: 'self' },
  { id: 'inbox', emoji: '📧', label: 'Inbox zero', watts: 180, kind: 'self' },
  { id: 'gym', emoji: '🏋️', label: 'Going to the gym', watts: 220, kind: 'self' },
  { id: 'gifts', emoji: '🎁', label: 'Christmas shopping', watts: 250, kind: 'self' },
  { id: 'taxes', emoji: '🧾', label: 'Doing taxes', watts: 280, kind: 'self' },
  { id: 'toddler', emoji: '👶', label: 'Toddler bedtime', watts: 300, kind: 'self' },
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

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const chips = (kind: Load['kind']): string =>
  LOADS.filter((l) => l.kind === kind)
    .map((l) => `<button type="button" data-id="${l.id}" aria-pressed="false">${l.emoji} ${l.label}<small>${l.watts} W</small></button>`)
    .join('');

app.innerHTML = `
  <header>
    <h1>Dachshund Power</h1>
    <p id="hud" aria-live="polite"></p>
  </header>
  <div id="stage"><canvas role="img" aria-label="Dachshunds walking on water treadmills, generating power for everything plugged in."></canvas></div>
  <section id="panel" aria-label="Things that need power">
    <div class="row actions">
      <button type="button" id="sound" aria-pressed="false">▶ Play the song</button>
      <button type="button" id="random">🎲 Plug in something</button>
      <button type="button" id="all">⚡ Everything at once</button>
      <button type="button" id="none">🔌 Unplug all</button>
    </div>
    <div class="row grid"><h2>Electricity</h2>${chips('grid')}</div>
    <div class="row self"><h2>Personal energy</h2>${chips('self')}</div>
  </section>`;

const canvas = app.querySelector('canvas');
const hud = app.querySelector<HTMLElement>('#hud');
const soundButton = app.querySelector<HTMLButtonElement>('#sound');
const context = canvas?.getContext('2d') ?? null;
if (canvas === null || hud === null || soundButton === null || context === null) throw new Error('Could not set up the page');
const c: CanvasRenderingContext2D = context;

const music = new Music();
const plugs: Plug[] = [];
const pups: Pup[] = [];
let width = 0;
let height = 0;
let horizon = 0;
let spawnIn = 0;
let userMuted = false;
let soundStarted = false;

// ---- what is plugged in ----

function plugIn(load: Load): void {
  const existing = plugs.find((p) => p.load.id === load.id);
  if (existing !== undefined) existing.leaving = false;
  else plugs.push({ load, x: 0, y: 0, s: 1, appear: 0, leaving: false, power: 0, placed: false });
  syncChips();
}

function unplug(id: string): void {
  const plug = plugs.find((p) => p.load.id === id);
  if (plug !== undefined) plug.leaving = true;
  syncChips();
}

function isOn(id: string): boolean {
  return plugs.some((p) => p.load.id === id && !p.leaving);
}

function syncChips(): void {
  for (const button of app?.querySelectorAll<HTMLButtonElement>('button[data-id]') ?? []) {
    button.setAttribute('aria-pressed', String(isOn(button.dataset['id'] ?? '')));
  }
}

function startMusic(): void {
  if (userMuted) return;
  music.start();
  music.setMuted(false);
  syncSound();
}

function syncSound(): void {
  const on = soundStarted && !userMuted;
  soundButton?.setAttribute('aria-pressed', String(on));
  if (soundButton !== null) soundButton.textContent = on ? '🔊 Song on' : '▶ Play the song';
}

app.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (button === null) return;
  if (button.id === 'sound') {
    if (soundStarted && !userMuted) {
      userMuted = true;
      music.setMuted(true);
    } else {
      userMuted = false;
      soundStarted = true;
      startMusic();
    }
    syncSound();
    return;
  }
  // Any other button is a click too, so the song may start with it.
  if (!soundStarted && !userMuted) {
    soundStarted = true;
    startMusic();
  }
  const id = button.dataset['id'];
  if (id !== undefined) {
    const load = LOADS.find((l) => l.id === id);
    if (load === undefined) return;
    if (isOn(id)) unplug(id);
    else plugIn(load);
  } else if (button.id === 'random') {
    const off = LOADS.filter((l) => !isOn(l.id));
    const pick = off[Math.floor(Math.random() * off.length)];
    if (pick !== undefined) plugIn(pick);
  } else if (button.id === 'all') {
    for (const load of LOADS) plugIn(load);
  } else if (button.id === 'none') {
    for (const plug of plugs) plug.leaving = true;
    syncChips();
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
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = box.width;
  height = box.height;
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  horizon = height * 0.4;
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

  let needed = BREEDS.length;
  let total = 0;
  for (let i = 0; i < BREEDS.length; i++) {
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
  const pupSlots = fit(pups.length, 6, horizon + 16, width - 12, height - horizon - 20, 244, 172, 1.5);
  pups.forEach((pup, i) => {
    const slot = pupSlots[i];
    // The slot is the middle of the box; the tank's origin is its belt.
    settle(pup, slot === undefined ? undefined : { x: slot.x, y: slot.y + 18 * slot.s, s: slot.s }, ease);
  });

  supply = 0;
  for (const pup of pups) if (!pup.leaving && pup.appear > 0.85) supply += pup.breed.watts;
  let used = 0;
  for (const plug of plugs) {
    if (!plug.leaving) used += plug.load.watts;
    const target = !plug.leaving && used <= supply ? 1 : 0;
    plug.power += (target - plug.power) * Math.min(1, dt * 6);
  }

  music.level = Math.min(5, Math.max(1, pups.filter((p) => !p.leaving).length));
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
  x: (Math.sin(i * 127.1) * 43758.5453) % 1,
  y: (Math.sin(i * 311.7) * 24634.6345) % 1,
  r: 0.5 + (i % 3) * 0.4,
}));

function drawBackdrop(beat: number): void {
  const frac = beat - Math.floor(beat);
  const pulse = (1 - frac) ** 3;

  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#0b0221');
  sky.addColorStop(0.6, '#2a0845');
  sky.addColorStop(1, '#7a1f6e');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, horizon);

  for (const [i, star] of stars.entries()) {
    c.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(beat * 0.5 + i));
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(Math.abs(star.x) * width, Math.abs(star.y) * horizon * 0.85, star.r, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;

  // The sun, striped, a little bigger on every beat.
  const radius = Math.min(width * 0.24, horizon * 0.82) * (1 + 0.025 * pulse);
  c.save();
  c.beginPath();
  c.rect(0, horizon - radius, width, radius * 0.5);
  const step = (radius * 0.5) / 6;
  for (let i = 0; i < 6; i++) c.rect(0, horizon - radius * 0.5 + i * step, width, step * (0.78 - i * 0.1));
  c.clip();
  const sun = c.createLinearGradient(0, horizon - radius, 0, horizon);
  sun.addColorStop(0, YELLOW);
  sun.addColorStop(0.55, '#ff8a5c');
  sun.addColorStop(1, PINK);
  c.fillStyle = sun;
  c.shadowColor = PINK;
  c.shadowBlur = 30;
  c.beginPath();
  c.arc(width / 2, horizon, radius, Math.PI, TAU);
  c.fill();
  c.restore();

  // The floor: a grid that rolls towards you, one line a beat.
  const floor = c.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, '#240742');
  floor.addColorStop(1, '#08010f');
  c.fillStyle = floor;
  c.fillRect(0, horizon, width, height - horizon);
  c.strokeStyle = 'rgba(255,46,200,0.3)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -14; i <= 14; i++) {
    c.moveTo(width / 2 + i * width * 0.035, horizon);
    c.lineTo(width / 2 + i * width * 0.22, height);
  }
  for (let k = 0; k < 9; k++) {
    const y = horizon + (height - horizon) * ((k + frac) / 9) ** 2;
    c.moveTo(0, y);
    c.lineTo(width, y);
  }
  c.stroke();
}

function drawWires(beat: number): void {
  if (pups.length === 0) return;
  let left = width / 2;
  let right = width / 2;
  c.save();
  c.lineWidth = 2.5;
  c.lineJoin = 'round';
  c.setLineDash([10, 8]);

  // From every treadmill up to the bus.
  c.strokeStyle = CYAN;
  c.shadowColor = CYAN;
  c.shadowBlur = 8;
  c.lineDashOffset = beat * 18;
  for (const pup of pups) {
    const x = pup.x + 108 * pup.s;
    left = Math.min(left, x);
    right = Math.max(right, x);
    c.globalAlpha = pup.appear;
    c.beginPath();
    c.moveTo(pup.x + 80 * pup.s, pup.y + 7 * pup.s);
    c.lineTo(x, pup.y + 7 * pup.s);
    c.lineTo(x, horizon);
    c.stroke();
  }

  // From the bus up to everything plugged in.
  for (const plug of plugs) {
    left = Math.min(left, plug.x);
    right = Math.max(right, plug.x);
    const colour = plug.load.kind === 'grid' ? CYAN : PINK;
    c.strokeStyle = colour;
    c.shadowColor = colour;
    c.globalAlpha = plug.appear * (0.25 + 0.75 * plug.power);
    c.beginPath();
    c.moveTo(plug.x, horizon);
    c.lineTo(plug.x, plug.y + 46 * plug.s);
    c.stroke();
  }

  c.globalAlpha = 1;
  c.setLineDash([]);
  c.strokeStyle = YELLOW;
  c.shadowColor = YELLOW;
  c.shadowBlur = 14;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(left, horizon);
  c.lineTo(right, horizon);
  c.stroke();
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

function drawPlug(plug: Plug, beat: number, index: number): void {
  const colour = plug.load.kind === 'grid' ? CYAN : PINK;
  const frac = beat - Math.floor(beat);
  const waiting = plug.power < 0.5;
  c.save();
  c.translate(plug.x, plug.y);
  c.scale(plug.s * (0.7 + 0.3 * plug.appear), plug.s * (0.7 + 0.3 * plug.appear));
  c.globalAlpha = plug.appear;

  c.beginPath();
  c.roundRect(-58, -48, 116, 94, 14);
  c.fillStyle = 'rgba(12,3,34,0.86)';
  c.fill();
  c.save();
  c.strokeStyle = colour;
  c.lineWidth = 2;
  c.globalAlpha = plug.appear * (0.3 + 0.7 * plug.power);
  c.shadowColor = colour;
  c.shadowBlur = 14 * plug.power;
  c.stroke();
  c.restore();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // Powered things bounce on the beat. Unpowered ones flicker and wait for a dachshund.
  const bounce = waiting ? 0 : -4 * (1 - frac) ** 2 * (index % 2 === Math.floor(beat) % 2 ? 1 : 0.4);
  c.globalAlpha = plug.appear * (waiting ? 0.3 + 0.15 * Math.sin(beat * 12) : 1);
  c.font = '32px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  c.fillText(plug.load.emoji, 0, -20 + bounce);

  c.globalAlpha = plug.appear * (waiting ? 0.55 : 1);
  c.fillStyle = '#fff';
  c.font = '600 12px system-ui, sans-serif';
  const lines = wrap(plug.load.label);
  lines.forEach((text, i) => c.fillText(text, 0, (lines.length === 1 ? 14 : 8) + i * 13));
  c.fillStyle = colour;
  c.font = '11px system-ui, sans-serif';
  c.fillText(waiting ? 'waiting for a dog…' : `${plug.load.watts} W`, 0, 36);
  c.restore();
}

function drawPup(pup: Pup, beat: number): void {
  c.save();
  c.translate(pup.x, pup.y + (1 - pup.appear) * 30 * pup.s);
  c.scale(pup.s, pup.s);
  c.globalAlpha = pup.appear;
  drawTank(c, pup.breed, beat, pup.seed, music.playing);
  // The dynamo on the right roller.
  c.fillStyle = YELLOW;
  c.font = '14px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('⚡', 108, -TANK.bottom + 14);
  c.restore();
}

let hudText = '';
function drawHud(): void {
  const working = pups.filter((p) => !p.leaving).length;
  const short = supply < demand;
  const text =
    `<span>Demand <b>${demand.toLocaleString('en')} W</b></span>` +
    `<span class="${short ? 'short' : ''}">Supply <b>${supply.toLocaleString('en')} W</b></span>` +
    `<span><b>${working}</b> ${working === 1 ? 'dachshund' : 'dachshunds'} at ${BPM} BPM</span>` +
    `<span>W = woofs</span>`;
  if (text !== hudText && hud !== null) {
    hud.innerHTML = text;
    hudText = text;
  }
}

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  paint(music.beat(now));
  requestAnimationFrame(frame);
}

function paint(beat: number): void {
  c.clearRect(0, 0, width, height);
  drawBackdrop(beat);
  drawWires(beat);
  plugs.forEach((plug, i) => drawPlug(plug, beat, i));
  if (plugs.length === 0) {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.font = '600 15px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('Nothing is plugged in. Frytka walks for the joy of it.', width / 2, horizon * 0.3);
  }
  for (const pup of pups) drawPup(pup, beat);
  drawHud();
}

new ResizeObserver(resize).observe(canvas.parentElement ?? canvas);
resize();

// One light bulb to start with. ?demo=N plugs in the first N things, for screenshots.
const demo = Number(new URLSearchParams(location.search).get('demo') ?? 0);
if (demo > 0) {
  const half = LOADS.length / 2;
  for (let i = 0; i < Math.min(demo, LOADS.length); i++) {
    const load = LOADS[i % 2 === 0 ? i / 2 : half + (i - 1) / 2];
    if (load !== undefined) plugIn(load);
  }
  // Skip the entrances, so a screenshot shows everyone at work.
  for (let i = 0; i < 300; i++) update(0.05);
  // ?song=1 also tries to start the song; a browser only allows that where autoplay is allowed.
  if (new URLSearchParams(location.search).get('song') === '1') {
    soundStarted = true;
    startMusic();
  }
} else {
  const bulb = LOADS[0];
  if (bulb !== undefined) plugIn(bulb);
}
requestAnimationFrame(frame);
