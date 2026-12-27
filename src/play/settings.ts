export type Settings = {
  /** Fill a touch screen with the map and lay the buttons over it. */
  full: boolean;
  /** How visible those buttons are, in percent. */
  buttons: number;
};

/** Never lower, or the way back to the menu could not be found. */
export const FAINTEST = 15;
const STEP = 5;
const KEY = "sprite-adventures settings";

export const visible = (percent: number) =>
  Math.max(FAINTEST, Math.min(100, Math.round(percent / STEP) * STEP));

export const newSettings = (): Settings => ({ full: false, buttons: 100 });

export function loadSettings(): Settings {
  const settings = newSettings();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (typeof saved.full === "boolean") settings.full = saved.full;
    if (Number.isFinite(saved.buttons)) settings.buttons = visible(saved.buttons);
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
