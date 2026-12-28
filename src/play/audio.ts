/*
 * The one audio context, shared by the effects and the music, and the player's two volumes.
 * It runs only after a press, while the page is visible and a volume is above 0.
 * After a phone lock it can be dead for good, so a press replaces it. Nodes kept from one context
 * must be made again when `running` gives another.
 */

/** In percent. */
type Volumes = { music: number; sound: number };

/** In milliseconds. A context gets this long to start, and its clock this long to move. */
const STARTING = 3000;
const STUCK = 250;

let context: AudioContext | undefined;
let made = 0;
/** What the context's clock said, and when. */
let sample: { time: number; at: number } | undefined;
let levels: Volumes = { music: 0, sound: 0 };
const listeners: (() => void)[] = [];
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Called when the context starts or stops, and when a volume changes. */
export function onAudio(listener: () => void) {
  listeners.push(listener);
}
const tell = () => listeners.forEach((listener) => listener());

const wanted = () =>
  document.visibilityState === "visible" && (levels.music > 0 || levels.sound > 0);

/** `state` lags behind these calls, so ask every time instead of checking it first. */
function follow() {
  if (!context) return;
  // A phone call can refuse this. The next press tries again.
  (wanted() ? context.resume() : context.suspend()).catch(() => {});
}

function look() {
  if (context) sample = { time: context.currentTime, at: performance.now() };
}

/** It never started, or it says "running" while its clock stands still. */
function dead({ state, currentTime }: AudioContext) {
  if (!wanted()) return false;
  if (state !== "running") return performance.now() - made > STARTING;
  return sample?.time === currentTime && performance.now() - sample.at > STUCK;
}

function replace() {
  const old = context;
  try {
    context = new AudioContext();
  } catch {
    // Every key press comes through here, so go on without sound. The next press tries again.
    return follow();
  }
  made = performance.now();
  sample = undefined;
  context.addEventListener("statechange", tell);
  if (old) {
    old.removeEventListener("statechange", tell);
    old.close().catch(() => {});
  } else
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") look();
      follow();
    });
  follow();
  tell();
}

/** Browsers stay silent until a key or tap. Call this from those. */
export function unlock() {
  if (!context || dead(context)) return replace();
  // Only if the clock moved, or quick taps would keep putting off the check.
  if (sample?.time !== context.currentTime) look();
  follow();
}

export function setVolumes({ music, sound }: Volumes) {
  levels = { music, sound };
  follow();
  tell();
}

export const volumes = (): Volumes => levels;

/** How much to multiply by. Squared, because ears hear even steps as uneven. */
export const loudness = (percent: number) => (percent / 100) ** 2;

export const running = () => (context?.state === "running" ? context : null);

/** A second of noise. */
export function noise(context: BaseAudioContext) {
  let buffer = noises.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noises.set(context, buffer);
  }
  return buffer;
}
