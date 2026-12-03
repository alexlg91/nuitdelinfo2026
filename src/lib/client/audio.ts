"use client";
/**
 * Bande-son générative de musée (Web Audio API, aucune dépendance) :
 *  - nappes d'accords lents (oscillateurs désaccordés + filtre passe-bas + réverbération) ;
 *  - notes de cloche pentatoniques aléatoires ;
 *  - humeur par étage (tonalité, brillance), drone inquiétant dans la Salle des Dérives ;
 *  - effets : ding d'ascenseur, pièces, saut de Pingu…
 * Volume et mute persistés dans localStorage.
 */

type Mood = { root: number; scale: number[]; cutoff: number; bells: boolean; dark?: boolean };

const MOODS: Record<string, Mood> = {
  "0": { root: 57, scale: [0, 4, 7, 11, 14], cutoff: 900, bells: true },
  "1": { root: 55, scale: [0, 4, 7, 9, 14], cutoff: 1000, bells: true },
  "2": { root: 52, scale: [0, 3, 7, 10, 14], cutoff: 1300, bells: true },
  "3": { root: 50, scale: [0, 5, 7, 10, 14], cutoff: 1700, bells: true },
  "4": { root: 49, scale: [0, 4, 7, 11, 18], cutoff: 2300, bells: true },
  "5": { root: 53, scale: [0, 7, 12, 16, 19], cutoff: 1800, bells: true },
  secret: { root: 38, scale: [0, 1, 6, 7, 13], cutoff: 500, bells: false, dark: true },
};

const PROGRESSION = [
  [0, 2, 4],
  [1, 3, 4],
  [0, 2, 3],
  [2, 4, 1],
];

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export interface AudioPrefs {
  volume: number;
  muted: boolean;
}

const PREFS_KEY = "musee-audio";

export function loadAudioPrefs(): AudioPrefs {
  if (typeof window === "undefined") return { volume: 0.5, muted: false };
  try {
    const p = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "{}");
    return { volume: typeof p.volume === "number" ? Math.min(1, Math.max(0, p.volume)) : 0.5, muted: Boolean(p.muted) };
  } catch {
    return { volume: 0.5, muted: false };
  }
}

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private padBus!: GainNode;
  private filter!: BiquadFilterNode;
  private reverb!: ConvolverNode;
  private fxBus!: GainNode;
  private mood: Mood = MOODS["0"];
  private chordIdx = 0;
  private timers: number[] = [];
  private prefs: AudioPrefs = loadAudioPrefs();
  private listeners = new Set<(p: AudioPrefs) => void>();

  get started() {
    return this.ctx !== null;
  }

  getPrefs() {
    return this.prefs;
  }

  subscribe(fn: (p: AudioPrefs) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** À appeler depuis un geste utilisateur (politique autoplay des navigateurs) */
  start() {
    if (this.ctx || typeof window === "undefined") {
      void this.ctx?.resume();
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    this.master.connect(comp).connect(ctx.destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(3.2, 2.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);

    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = this.mood.cutoff;
    this.filter.Q.value = 0.6;
    this.padBus = ctx.createGain();
    this.padBus.gain.value = 0.16;
    this.padBus.connect(this.filter);
    this.filter.connect(this.master);
    this.filter.connect(this.reverb);

    this.fxBus = ctx.createGain();
    this.fxBus.gain.value = 0.5;
    this.fxBus.connect(this.master);
    this.fxBus.connect(this.reverb);

    this.applyVolume();
    this.loopPad();
    this.loopBells();
  }

  private impulse(seconds: number, decay: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  private applyVolume() {
    if (!this.ctx) return;
    const target = this.prefs.muted ? 0 : this.prefs.volume * 0.9;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  setVolume(v: number) {
    this.prefs = { ...this.prefs, volume: Math.min(1, Math.max(0, v)) };
    this.persist();
  }

  setMuted(m: boolean) {
    this.prefs = { ...this.prefs, muted: m };
    this.persist();
  }

  private persist() {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
    } catch {
      /* stockage indisponible (navigation privée) */
    }
    this.applyVolume();
    this.listeners.forEach((fn) => fn(this.prefs));
  }

  setMood(key: string) {
    const m = MOODS[key] ?? MOODS["0"];
    if (m === this.mood) return;
    this.mood = m;
    if (this.ctx) this.filter.frequency.setTargetAtTime(m.cutoff, this.ctx.currentTime, 1.5);
  }

  private loopPad() {
    const play = () => {
      if (!this.ctx) return;
      const m = this.mood;
      const chord = PROGRESSION[this.chordIdx++ % PROGRESSION.length];
      const now = this.ctx.currentTime;
      const dur = m.dark ? 9 : 7.5;
      for (const degree of chord) {
        const note = m.root + m.scale[degree % m.scale.length];
        for (const detune of [-6, 5]) {
          const osc = this.ctx.createOscillator();
          osc.type = m.dark ? "sawtooth" : detune < 0 ? "sine" : "triangle";
          osc.frequency.value = midi(note);
          osc.detune.value = detune;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0, now);
          g.gain.linearRampToValueAtTime(m.dark ? 0.05 : 0.11, now + 2.8);
          g.gain.linearRampToValueAtTime(0, now + dur + 2.5);
          osc.connect(g).connect(this.padBus);
          osc.start(now);
          osc.stop(now + dur + 3);
        }
      }
      // Basse douce
      const bass = this.ctx.createOscillator();
      bass.type = "sine";
      bass.frequency.value = midi(m.root - 12 + m.scale[chord[0] % m.scale.length]);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0, now);
      bg.gain.linearRampToValueAtTime(0.12, now + 2);
      bg.gain.linearRampToValueAtTime(0, now + dur + 2);
      bass.connect(bg).connect(this.padBus);
      bass.start(now);
      bass.stop(now + dur + 2.5);
      this.timers.push(window.setTimeout(play, dur * 1000));
    };
    play();
  }

  private loopBells() {
    const ring = () => {
      if (!this.ctx) return;
      const m = this.mood;
      if (m.bells) this.bell(m.root + 24 + m.scale[Math.floor(Math.random() * m.scale.length)], 0.06);
      this.timers.push(window.setTimeout(ring, 2500 + Math.random() * 6000));
    };
    this.timers.push(window.setTimeout(ring, 3000));
  }

  private bell(note: number, vol: number, when = 0, type: OscillatorType = "sine") {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = midi(note);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    osc.connect(g).connect(this.fxBus);
    osc.start(t);
    osc.stop(t + 2.3);
  }

  // ───────── Effets sonores ─────────
  ding() {
    this.bell(84, 0.22);
    this.bell(79, 0.18, 0.28);
  }
  coin() {
    this.bell(88, 0.12, 0, "triangle");
    this.bell(95, 0.1, 0.07, "triangle");
  }
  win() {
    [72, 76, 79, 84].forEach((n, i) => this.bell(n, 0.14, i * 0.09, "triangle"));
  }
  lose() {
    [64, 61, 57].forEach((n, i) => this.bell(n, 0.1, i * 0.12, "sine"));
  }
  click() {
    this.bell(96, 0.05, 0, "square");
  }
  jump() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g).connect(this.fxBus);
    osc.start(t);
    osc.stop(t + 0.2);
  }
  whoosh() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.impulse(1.2, 1);
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + 1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    src.connect(f).connect(g).connect(this.fxBus);
    src.start(t);
  }
  hum(seconds: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(55, t);
    osc.frequency.linearRampToValueAtTime(70, t + seconds);
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 180;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.5);
    g.gain.linearRampToValueAtTime(0, t + seconds);
    osc.connect(f).connect(g).connect(this.fxBus);
    osc.start(t);
    osc.stop(t + seconds + 0.1);
  }
}

export const ambient = new AmbientEngine();
