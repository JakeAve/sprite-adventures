/*
 * The copy behind Continue: the last save made or opened, kept in the browser.
 * The file on disk stays the real backup.
 */
import type { When } from "../map/draw";
import { read, type Save, type State } from "./save";

const KEY = "sprite-adventures:recent";

export function keep(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private windows and full storage: there is just no Continue.
  }
}

/** It goes through the same loader as a file, at the time given. A missing or bad copy means no Continue. */
export function recent(now?: When): State | null {
  try {
    const text = localStorage.getItem(KEY);
    return text ? read(JSON.parse(text), now).state : null;
  } catch {
    return null;
  }
}
