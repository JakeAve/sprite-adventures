/*
 * The one audio context, shared by the effects and the music, and the player's two volumes.
 * It runs only after a press, while the page is visible and a volume is above 0.
 */

/** In percent. */
type Volumes = { music: number; sound: number };

let context: AudioContext | undefined;
let levels: Volumes = { music: 0, sound: 0 };
const listeners: (() => void)[] = [];
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Called when the context starts or stops, and when a volume changes. */
export function onAudio(listener: () => void) {
  listeners.push(listener);
}
const tell = () => listeners.forEach((listener) => listener());

/** `state` lags behind these calls, so ask every time instead of checking it first. */
function follow() {
  if (!context) return;
  const wanted = document.visibilityState === "visible" && (levels.music > 0 || levels.sound > 0);
  // A phone call can refuse this. The next press tries again.
  (wanted ? context.resume() : context.suspend()).catch(() => {});
}

/** Browsers stay silent until a key or tap. Call this from those. */
export function unlock() {
  if (!context) {
    context = new AudioContext();
    context.addEventListener("statechange", tell);
    document.addEventListener("visibilitychange", follow);
  }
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
