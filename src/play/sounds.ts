/*
 * Every sound effect, made with Web Audio as it plays, so there are no files to load.
 * To add one, add a row to SOUNDS; the testing panel gets a button for it.
 */

/** One sweep from one pitch to another. For noise, the pitch is the middle of a filter. */
type Part = [
  wave: OscillatorType | "noise",
  from: number,
  to: number,
  /** Seconds after the sound starts, and how long it lasts. */
  at: number,
  length: number,
  volume: number,
];

/** Notes one after another, all alike. */
const run = (wave: OscillatorType, notes: number[], each: number, volume: number): Part[] =>
  notes.map((hz, i) => [wave, hz, hz, i * each, each * 1.5, volume]);

export const SOUNDS = {
  // Moving
  bump: [["square", 110, 70, 0, 0.09, 0.12]],
  jump: [["square", 220, 620, 0, 0.18, 0.08]],
  land: [
    ["noise", 500, 200, 0, 0.08, 0.3],
    ["sine", 120, 60, 0, 0.1, 0.2],
  ],
  grass: [
    ["noise", 3200, 5200, 0, 0.07, 0.16],
    ["noise", 4500, 2500, 0.06, 0.09, 0.12],
  ],
  slide: [["noise", 6000, 2500, 0, 0.3, 0.08]],
  splash: [
    ["noise", 2500, 500, 0, 0.3, 0.3],
    ["sine", 500, 150, 0, 0.15, 0.1],
  ],
  waterfall: [["noise", 900, 2200, 0, 0.5, 0.2]],

  // Going somewhere else
  door: [
    ["square", 180, 130, 0, 0.06, 0.08],
    ["noise", 900, 300, 0.05, 0.16, 0.25],
  ],
  stairs: [
    ["noise", 700, 400, 0, 0.06, 0.25],
    ["noise", 600, 350, 0.11, 0.06, 0.2],
    ["noise", 500, 300, 0.22, 0.06, 0.15],
  ],
  fall: [["triangle", 900, 120, 0, 0.45, 0.16]],
  warp: run("sine", [392, 523, 659, 784, 1047, 1319], 0.05, 0.12),

  // Doing something to the map
  cut: [
    ["noise", 7000, 3000, 0, 0.07, 0.25],
    ["noise", 5000, 1500, 0.08, 0.12, 0.2],
  ],
  smash: [
    ["noise", 1500, 150, 0, 0.3, 0.4],
    ["square", 90, 40, 0, 0.15, 0.12],
  ],
  push: [["noise", 250, 180, 0, 0.25, 0.4]],
  fill: [
    ["sine", 130, 45, 0, 0.3, 0.35],
    ["noise", 400, 100, 0, 0.25, 0.3],
  ],
  whirl: [
    ["sine", 300, 800, 0, 0.2, 0.1],
    ["sine", 800, 200, 0.2, 0.3, 0.1],
  ],
  item: run("square", [523, 659, 784, 1047], 0.08, 0.07),

  // Things the hero carries, people and menus
  bike: run("triangle", [1568, 1568], 0.1, 0.12),
  lamp: [
    ["noise", 4000, 8000, 0, 0.05, 0.15],
    ["sine", 600, 900, 0.03, 0.12, 0.1],
  ],
  alert: run("square", [988, 1319], 0.07, 0.09),
  menu: run("square", [660, 880], 0.04, 0.06),
  cursor: [["square", 880, 880, 0, 0.035, 0.05]],
  select: [["square", 990, 1320, 0, 0.06, 0.05]],
} satisfies Record<string, Part[]>;

export type Sound = keyof typeof SOUNDS;

let context: AudioContext | undefined;
let noise: AudioBuffer;

/** Browsers stay silent until a key or tap. Call this from those. */
export function unlock() {
  if (!context) {
    context = new AudioContext();
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (context.state !== "running") void context.resume();
}

export function play(name: Sound) {
  // Sounds asked for while silent are dropped, not saved up to burst out later.
  if (context?.state !== "running") return;
  for (const [wave, from, to, at, length, volume] of SOUNDS[name] as Part[]) {
    const start = context.currentTime + at;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    gain.connect(context.destination);

    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    if (wave === "noise") {
      const buffer = context.createBufferSource();
      const filter = context.createBiquadFilter();
      buffer.buffer = noise;
      filter.type = "bandpass";
      buffer.connect(filter).connect(gain);
      [source, pitch] = [buffer, filter.frequency];
    } else {
      const osc = context.createOscillator();
      osc.type = wave;
      osc.connect(gain);
      [source, pitch] = [osc, osc.frequency];
    }
    pitch.setValueAtTime(from, start);
    pitch.exponentialRampToValueAtTime(to, start + length);
    source.start(start);
    source.stop(start + length);
  }
}
