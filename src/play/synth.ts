/*
 * Plays a tune's notes with Web Audio. `music.ts` decides which tune, and when.
 */
import type { When } from "../map/draw";
import { noise } from "./audio";
import type { Track } from "./music";
import type { Tune } from "./tunes";

/** Seconds until a tune is silent after `fade` and after `cut`. */
export const FADE = 0.35;
export const CUT = 0.05;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITIES: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
};

const pitch = (name: string) =>
  SEMITONES[name[0]] + (name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0);
const midi = (note: string) => pitch(note) + 12 * (Number(note.at(-1)) + 1);
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

function chord(name: string) {
  const root = /^[A-G][#b]?/.exec(name)![0];
  return QUALITIES[name.slice(root.length)].map((above) => pitch(root) + above);
}

/** A bar has a place for each step, with a note and its length in steps where one starts. */
function parse(mel: string) {
  let held: [note: number, length: number] | null = null;
  return mel.split("|").map((bar) =>
    bar
      .trim()
      .split(/\s+/)
      .map((token) => {
        if (token === "-") {
          if (held) held[1]++;
          return null;
        }
        held = token === "." ? null : [midi(token), 1];
        return held;
      }),
  );
}

const pulses = new WeakMap<BaseAudioContext, PeriodicWave>();

/** A square wave that is high for a quarter of the time: the thin sound of old handhelds. */
function pulse(context: BaseAudioContext) {
  let wave = pulses.get(context);
  if (!wave) {
    const real = new Float32Array(32);
    const imag = new Float32Array(32);
    for (let k = 1; k < 32; k++) {
      real[k] = Math.sin(2 * Math.PI * k * 0.25) / k;
      imag[k] = (1 - Math.cos(2 * Math.PI * k * 0.25)) / k;
    }
    wave = context.createPeriodicWave(real, imag);
    pulses.set(context, wave);
  }
  return wave;
}

/** Leaves room for the loudest effect on top of the loudest tune. */
const HEADROOM = 0.8;

/** Where tracks connect, and the player's volume. That comes last, so it never changes the tone. */
export function makeOutput(context: BaseAudioContext) {
  const input = context.createGain();
  const level = context.createGain();
  const volume = context.createGain();
  input.gain.value = 0.6;
  level.gain.value = HEADROOM;
  input.connect(context.createDynamicsCompressor()).connect(level);
  level.connect(volume).connect(context.destination);
  return { input, volume: volume.gain };
}

/** Starts at bar `bar`. Nothing sounds until `fill` is called, and it must be called again in time. */
export function startTune(
  context: BaseAudioContext,
  to: AudioNode,
  tune: Tune,
  when: When,
  at: number,
  bar: number,
  loop: boolean,
): Track {
  const { steps = 8, lead, bass, comp, spark } = tune;
  const melody = parse(tune.mel);
  const chords = tune.chords.split(" ").map(chord);
  const total = chords.length * steps;
  const length = 30 / tune.bpm / (when === "night" ? 0.9 : 1);
  const firstHit = tune.drums.search(/[ksh]/);

  const fading = context.createGain();
  const cutting = context.createGain();
  fading.connect(cutting).connect(to);
  const voice = context.createGain();
  voice.gain.value = when === "morning" ? 0.6 : 1;
  voice.connect(fading);
  const sparkle = context.createGain();
  const echo = context.createDelay(2);
  const feedback = context.createGain();
  echo.delayTime.value = length * 1.5;
  feedback.gain.value = 0.3;
  sparkle.connect(fading);
  sparkle.connect(echo).connect(fading);
  echo.connect(feedback).connect(echo);

  function tone(
    to: AudioNode,
    note: number,
    at: number,
    length: number,
    volume: number,
    wave: OscillatorType | "pulse",
    attack = 0.008,
    sustain = true,
  ) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    if (wave === "pulse") osc.setPeriodicWave(pulse(context));
    else osc.type = wave;
    osc.frequency.value = hz(note);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    if (sustain) gain.gain.setTargetAtTime(volume * 0.6, at + attack, length / 2);
    gain.gain.setTargetAtTime(0, at + length * (sustain ? 0.85 : 0.1), sustain ? 0.03 : length / 4);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(at + length + 0.3);
  }

  function sing(note: number, at: number, length: number) {
    if (lead === "flute") {
      tone(voice, note, at, length, 0.2, "sine", 0.05);
      tone(voice, note, at, length, 0.06, "triangle", 0.08);
    } else if (lead === "bell") {
      tone(voice, note, at, length + 0.6, 0.16, "sine", 0.005, false);
      tone(voice, note + 19, at, length, 0.04, "sine", 0.005, false);
    } else if (lead === "pluck")
      tone(voice, note, at, length + 0.15, 0.22, "triangle", 0.004, false);
    else tone(voice, note, at, length, 0.11, lead);
  }

  function hit(kind: string, at: number) {
    const gain = context.createGain();
    gain.connect(fading);
    if (kind === "k") {
      const osc = context.createOscillator();
      osc.frequency.setValueAtTime(140, at);
      osc.frequency.exponentialRampToValueAtTime(40, at + 0.15);
      gain.gain.setValueAtTime(0.4, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
      osc.connect(gain);
      osc.start(at);
      osc.stop(at + 0.2);
    } else {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const length = kind === "s" ? 0.14 : 0.04;
      source.buffer = noise(context);
      filter.type = "highpass";
      filter.frequency.value = kind === "s" ? 1500 : 7000;
      gain.gain.setValueAtTime(kind === "s" ? 0.2 : 0.22, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + length);
      source.connect(filter).connect(gain);
      source.start(at, Math.random() * 0.5, length);
    }
  }

  function step(bar: number, s: number, at: number) {
    const notes = chords[bar];
    const root = 36 + (notes[0] % 12);

    const sung = melody[bar][s];
    if (sung) sing(sung[0], at, sung[1] * length);
    if (when !== "night") {
      if (spark === "echo" && sung)
        tone(sparkle, sung[0] + 12, at + length * 2, length, 0.075, "sine", 0.005, false);
      if (spark === "bells" && (s === 0 || s === Math.ceil(steps / 2)))
        tone(sparkle, 84 + (notes[s ? 2 : 1] % 12), at, length * 4, 0.05, "sine", 0.005, false);
    }

    const low = (note: number, beats: number) =>
      tone(fading, note, at, beats * length, 0.18, "triangle");
    if (bass === "hold" && s === 0) low(root, steps);
    if (bass === "sparse" && s === 0) low(root, 3);
    if (bass === "waltz" && s === 0) low(root, 2);
    if (bass === "two" && (s === 0 || s === 4)) low(root + (s ? 7 : 0), 3);
    if (bass === "bounce") low(root + (s % 2 ? 12 : 0), 0.8);
    if (bass === "drive") low(root, 0.8);
    if (bass === "walk" && s % 2 === 0) low(root + notes[[0, 1, 2, 1][s / 2]] - notes[0], 1.8);

    if (when !== "night") {
      const mid = (i: number) => 48 + notes[i % notes.length] + 12 * Math.floor(i / notes.length);
      const all = (beats: number, volume: number, wave: OscillatorType, attack?: number) =>
        notes.forEach((_, i) => tone(fading, mid(i), at, beats * length, volume, wave, attack));
      if (comp === "pad" && s === 0) all(steps, 0.045, "triangle", 0.3);
      if (comp === "stab" && s % 2 === 1) all(0.6, 0.045, "square");
      if (comp === "waltz" && (s === 2 || s === 4)) all(1.2, 0.05, "triangle");
      if (comp === "arp") {
        const note = mid([0, 1, 2, 3, 2, 1][s % 6]);
        tone(fading, note, at, length * 1.5, 0.07, "triangle", 0.005, false);
      }
      if (comp === "roll")
        for (const half of [0, 1]) {
          const note = mid((s * 2 + half) % 4) + 12;
          tone(fading, note, at + (half * length) / 2, length / 2, 0.035, "square");
        }
    }

    const kind = tune.drums[s];
    if (kind !== "." && when !== "morning" && (when === "day" || s === firstHit)) hit(kind, at);
  }

  let n = bar * steps;
  let next = at;
  const bars: { at: number; bar: number }[] = [];

  const silence = ({ gain }: GainNode, at: number, length: number) => {
    gain.setValueAtTime(1, at);
    gain.linearRampToValueAtTime(0, at + length);
  };

  return {
    get ends() {
      return loop ? Infinity : next + (total - n) * length;
    },
    fill(until) {
      // After a late timer, carry on from now, or the missed notes would all sound at once.
      next = Math.max(next, context.currentTime);
      while (bars[1]?.at <= context.currentTime) bars.shift();
      for (; next < until && (loop || n < total); next += length, n++) {
        const [bar, s] = [Math.floor(n / steps) % chords.length, n % steps];
        if (s === 0) bars.push({ at: next, bar });
        step(bar, s, next);
      }
    },
    barAt: (time) => bars.findLast(({ at }) => at <= time)?.bar ?? bar,
    fade: (at) => silence(fading, at, FADE),
    cut: (at) => silence(cutting, at, CUT),
    end() {
      cutting.disconnect();
      // A loop of nodes is never freed while it is joined up.
      feedback.disconnect();
    },
  };
}
