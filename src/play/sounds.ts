/*
 * Every sound effect, made with Web Audio as it plays, so there are no files to load.
 * To add one, add a row to SOUNDS; the testing panel gets a button for it.
 */

/** One sweep from one pitch to another. For noise, the pitch is the middle of a filter. */
type Part = [
  wave: "sine" | "triangle" | "noise",
  from: number,
  to: number,
  /** Seconds after the sound starts, and how long it lasts. */
  at: number,
  length: number,
  volume: number,
];

/** Notes one after another, all alike. */
const run = (wave: "sine" | "triangle", notes: number[], each: number, volume: number): Part[] =>
  notes.map((hz, i) => [wave, hz, hz, i * each, each * 1.5, volume]);

export const SOUNDS = {
  // Moving
  bump: [["triangle", 200, 140, 0, 0.11, 0.15]],
  jump: [["sine", 260, 560, 0, 0.2, 0.09]],
  land: [
    ["noise", 400, 200, 0, 0.09, 0.25],
    ["sine", 160, 90, 0, 0.12, 0.2],
  ],
  grass: [
    ["noise", 2000, 3000, 0, 0.09, 0.13],
    ["noise", 2600, 1600, 0.06, 0.11, 0.1],
  ],
  slide: [["noise", 3000, 1500, 0, 0.3, 0.07]],
  splash: [
    ["noise", 1500, 400, 0, 0.32, 0.25],
    ["sine", 500, 180, 0, 0.18, 0.09],
  ],
  waterfall: [["noise", 700, 1500, 0, 0.5, 0.17]],

  // Going somewhere else
  door: [
    ["triangle", 240, 180, 0, 0.09, 0.11],
    ["noise", 700, 300, 0.06, 0.18, 0.18],
  ],
  stairs: [
    ["noise", 600, 350, 0, 0.08, 0.23],
    ["noise", 520, 320, 0.11, 0.08, 0.19],
    ["noise", 450, 280, 0.22, 0.08, 0.15],
  ],
  fall: [["sine", 800, 160, 0, 0.45, 0.14]],
  warp: run("sine", [392, 523, 659, 784, 1047, 1319], 0.05, 0.09),

  // Doing something to the map
  // A blade sweeping down, the chop into wood, then leaves as the top lands.
  cut: [
    ["noise", 2800, 500, 0, 0.13, 0.75],
    ["triangle", 220, 110, 0.08, 0.1, 0.12],
    ["noise", 1400, 700, 0.11, 0.1, 0.3],
    ["noise", 1100, 600, 0.25, 0.12, 0.18],
  ],
  smash: [
    ["noise", 900, 150, 0, 0.3, 0.3],
    ["triangle", 160, 90, 0, 0.18, 0.15],
  ],
  push: [["noise", 300, 220, 0, 0.27, 0.35]],
  fill: [
    ["sine", 180, 80, 0, 0.3, 0.22],
    ["noise", 400, 150, 0, 0.25, 0.22],
  ],
  whirl: [
    ["sine", 300, 700, 0, 0.22, 0.08],
    ["sine", 700, 220, 0.2, 0.3, 0.08],
  ],
  item: run("triangle", [523, 659, 784, 1047], 0.09, 0.1),

  // Things the hero carries, people and menus
  bike: run("sine", [1319, 1319], 0.1, 0.09),
  lamp: [
    ["noise", 2000, 3500, 0, 0.06, 0.1],
    ["sine", 600, 900, 0.03, 0.14, 0.09],
  ],
  alert: run("triangle", [784, 1047], 0.08, 0.12),
  menu: run("triangle", [523, 784], 0.05, 0.09),
  cursor: [["sine", 660, 660, 0, 0.05, 0.06]],
  select: [["sine", 660, 880, 0, 0.08, 0.07]],
} satisfies Record<string, Part[]>;

export type Sound = keyof typeof SOUNDS;

/** How loud every sound is, and how much of the sharp top is taken off. Tune by ear. */
const VOLUME = 0.7;
const BRIGHTEST_HZ = 4000;

let context: AudioContext | undefined;
let noise: AudioBuffer;
let output: AudioNode;

/** Browsers stay silent until a key or tap. Call this from those. */
export function unlock() {
  if (!context) {
    context = new AudioContext();
    const master = context.createGain();
    const soften = context.createBiquadFilter();
    master.gain.value = VOLUME;
    soften.type = "lowpass";
    soften.frequency.value = BRIGHTEST_HZ;
    soften.Q.value = 0;
    master.connect(soften).connect(context.destination);
    output = master;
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
    // Easing in takes the click off; very short sounds ease in faster.
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.02, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    gain.connect(output);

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
