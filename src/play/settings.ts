export type Settings = {
  /** Fill a touch screen with the map and lay the buttons over it. */
  full: boolean;
  /** How visible those buttons are, in percent. */
  buttons: number;
  /** How loud the music and the sound effects are, in percent. */
  music: number;
  sound: number;
};

/** Never lower, or the way back to the menu could not be found. */
export const FAINTEST = 15;
const STEP = 5;
const KEY = "sprite-adventures settings";

/** The nearest step a slider can stop at. */
export const stepped = (percent: number, least = 0) =>
  Math.max(least, Math.min(100, Math.round(percent / STEP) * STEP));

export const newSettings = (): Settings => ({ full: true, buttons: 100, music: 70, sound: 100 });

export function loadSettings(): Settings {
  const settings = newSettings();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (typeof saved.full === "boolean") settings.full = saved.full;
    if (Number.isFinite(saved.buttons)) settings.buttons = stepped(saved.buttons, FAINTEST);
    if (Number.isFinite(saved.music)) settings.music = stepped(saved.music);
    if (Number.isFinite(saved.sound)) settings.sound = stepped(saved.sound);
  } catch {
    // Nothing usable was saved, or storage is blocked.
  }
  return settings;
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage is blocked: the settings last until the page closes.
  }
}
