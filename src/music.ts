// A small synthwave loop, synthesised in the browser. It is also the clock the dachshunds walk to.

export const BPM = 104;
const SPB = 60 / BPM; // seconds per beat
const S16 = SPB / 4; // seconds per sixteenth note

const mtof = (m: number): number => 440 * 2 ** ((m - 69) / 12);

// Am, F, C, G.
const CHORDS: readonly (readonly number[])[] = [
  [57, 60, 64],
  [53, 57, 60],
  [55, 60, 64],
  [55, 59, 62],
];
const ROOTS: readonly number[] = [33, 29, 36, 31];
const ARP: readonly number[] = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 1, 3];

// Lead melody, eight bars: [step in bar, MIDI note, length in sixteenths].
const LEAD: readonly (readonly (readonly [number, number, number])[])[] = [
  [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 69, 4]],
  [[0, 72, 6], [6, 69, 2], [8, 65, 8]],
  [[0, 76, 4], [4, 79, 4], [8, 76, 4], [12, 72, 4]],
  [[0, 74, 8], [8, 71, 4], [12, 74, 4]],
  [[0, 81, 6], [6, 79, 2], [8, 76, 8]],
  [[0, 77, 4], [4, 76, 4], [8, 72, 8]],
  [[0, 79, 6], [6, 76, 2], [8, 72, 4], [12, 76, 4]],
  [[0, 74, 12], [12, 76, 2], [14, 74, 2]],
];

export class Music {
  /** 0 to 12: how many instruments play. Every dachshund brings one; with none, it is silent. */
  level = 1;

  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private echo: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private t0 = 0;
  private step = 0;
  private isMuted = false;

  get playing(): boolean {
    return this.ctx !== null && this.ctx.state === 'running' && !this.isMuted && this.level > 0;
  }

  get muted(): boolean {
    return this.isMuted;
  }

  /** The position in the song, in beats. Before the music starts, a silent clock at the same tempo. */
  beat(nowMs: number): number {
    if (this.ctx !== null && this.ctx.state === 'running') {
      return Math.max(0, (this.ctx.currentTime - this.t0) / SPB);
    }
    return nowMs / 1000 / SPB;
  }

  /** Must be called from a click or a key press: browsers do not let a page start sound by itself. */
  start(): void {
    if (this.ctx !== null) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;

    const out = ctx.createGain();
    out.gain.value = this.isMuted ? 0 : 0.5;
    const squeeze = ctx.createDynamicsCompressor();
    out.connect(squeeze).connect(ctx.destination);
    this.out = out;

    const echo = ctx.createGain();
    const delay = ctx.createDelay(1);
    delay.delayTime.value = SPB * 0.75;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.35;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    echo.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(out);
    this.echo = echo;

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = noise;

    this.t0 = ctx.currentTime + 0.1;
    this.step = 0;
    window.setInterval(() => this.tick(), 25);
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx !== null && this.out !== null) {
      this.out.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.03);
    }
  }

  private tick(): void {
    const ctx = this.ctx;
    if (ctx === null || ctx.state !== 'running') return;
    for (;;) {
      const t = this.t0 + this.step * S16;
      if (t > ctx.currentTime + 0.15) break;
      // After a pause (a hidden tab), skip what is already in the past.
      if (t >= ctx.currentTime - 0.03) this.schedule(this.step, t);
      this.step++;
    }
  }

  private schedule(step: number, t: number): void {
    // No dachshund, no song.
    if (this.level < 1) return;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 8;
    const chord = CHORDS[bar % 4] ?? [57, 60, 64];
    const root = ROOTS[bar % 4] ?? 33;

    if (s % 4 === 0) this.kick(t);
    if (s % 2 === 0) {
      const note = root + (s % 8 === 6 ? 12 : 0);
      this.voice('sawtooth', mtof(note), t, S16 * 1.7, s % 4 === 0 ? 0.2 : 0.3, 520, false);
    }
    // One more instrument with every dachshund.
    if (this.level >= 2 && s % 4 === 2) this.hat(t, 0.13, 0.08);
    if (this.level >= 3 && (s === 4 || s === 12)) this.snare(t);
    if (this.level >= 4) {
      const i = ARP[s] ?? 0;
      const note = (i === 3 ? (chord[0] ?? 57) + 12 : (chord[i] ?? 57)) + 12;
      this.voice('square', mtof(note), t, S16 * 0.9, 0.05, 2600, true);
    }
    if (this.level >= 5 && s === 0) {
      for (const note of chord) this.pad(mtof(note), t, S16 * 16);
    }
    const lead = LEAD[bar] ?? [];
    if (this.level >= 6) {
      for (const [at, note, length] of lead) {
        if (at === s) this.voice('sawtooth', mtof(note), t, S16 * length * 0.95, 0.09, 3200, true, true);
      }
    }
    if (this.level >= 7 && s % 2 === 1) this.hat(t, 0.045, 0.03);
    if (this.level >= 8 && s % 4 === 3) this.voice('sawtooth', mtof(root + 24), t, S16 * 0.8, 0.07, 1500, false);
    if (this.level >= 9 && (s === 0 || s === 6 || s === 11)) {
      const note = (chord[(s + bar) % 3] ?? 57) + 24;
      this.voice('sine', mtof(note), t, S16 * 4, 0.06, 8000, true);
    }
    if (this.level >= 10 && bar % 4 === 3 && s >= 12) this.tom(t, 190 - (s - 12) * 28);
    if (this.level >= 11) {
      for (const [at, note, length] of lead) {
        if (at === s) this.voice('square', mtof(note - 12), t, S16 * length * 0.9, 0.035, 1800, false);
      }
    }
    if (this.level >= 12 && (s === 0 || s === 3 || s === 6 || s === 10 || s === 12)) this.cowbell(t);
  }

  private voice(
    type: OscillatorType,
    freq: number,
    t: number,
    dur: number,
    vol: number,
    cutoff: number,
    echoed: boolean,
    vibrato = false,
  ): void {
    const ctx = this.ctx;
    if (ctx === null || this.out === null) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 1.8, t);
    filter.frequency.exponentialRampToValueAtTime(cutoff, t + Math.min(0.12, dur));
    filter.Q.value = 3;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    gain.gain.setValueAtTime(vol, t + dur * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filter).connect(gain).connect(this.out);
    if (echoed && this.echo !== null) gain.connect(this.echo);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 5.5;
      const depth = ctx.createGain();
      depth.gain.value = freq * 0.006;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
    }
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private pad(freq: number, t: number, dur: number): void {
    const ctx = this.ctx;
    if (ctx === null || this.out === null) return;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1300;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.035, t + 0.35);
    gain.gain.setValueAtTime(0.035, t + dur - 0.3);
    gain.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
    filter.connect(gain).connect(this.out);
    for (const detune of [-9, 9]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.25);
    }
  }

  private kick(t: number): void {
    const ctx = this.ctx;
    if (ctx === null || this.out === null) return;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  private tom(t: number, freq: number): void {
    const ctx = this.ctx;
    if (ctx === null || this.out === null) return;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  private cowbell(t: number): void {
    this.voice('square', 540, t, 0.09, 0.035, 2400, false);
    this.voice('square', 800, t, 0.09, 0.035, 2400, false);
  }

  private burst(t: number, dur: number, vol: number, type: BiquadFilterType, freq: number): void {
    const ctx = this.ctx;
    if (ctx === null || this.out === null || this.noise === null) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private snare(t: number): void {
    this.burst(t, 0.24, 0.32, 'bandpass', 1900);
    this.voice('triangle', 190, t, 0.1, 0.25, 900, false);
  }

  private hat(t: number, vol: number, dur: number): void {
    this.burst(t, dur, vol, 'highpass', 8000);
  }
}
