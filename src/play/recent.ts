/*
 * The copy behind Continue, kept in the browser: the last save made or opened, and from then on
 * wherever the player got to, kept by `Autosave`. A file on disk stays the real backup.
 */
import type { When } from "../map/draw";
import type { ZoneId } from "../map/zones";
import type { Game } from "./game";
import { BadSave, read, toSave, type Save, type State } from "./save";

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

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function isNewer(text: string | null) {
  try {
    if (text) read(JSON.parse(text));
    return false;
  } catch (error) {
    return error instanceof BadSave && error.newer;
  }
}
const isTitled = (game: Game) => game.screens.some(({ kind }) => kind === "title");

/**
 * Keeps the game being played, whenever it is safe to. Only ever over the copy this one last saw, so a
 * tab left open can't put its old game over a newer one.
 */
export class Autosave {
  /** What was stored when this last looked or wrote. */
  private mine: string | null = null;
  /** That is from a newer version of the game, so it isn't ours to replace. */
  private newer = false;
  private titled = false;
  /** Where the hero was at the last check, or null if it wasn't safe to keep. */
  private zone: ZoneId | null = null;

  constructor(
    private readonly game: Game,
    /** This isn't a game the player started, saved or opened, so Continue stays as it is. */
    public testing: boolean,
  ) {
    this.look();
  }

  /** True if Continue is no longer this game's to replace. */
  get stopped(): boolean {
    return this.newer || stored() !== this.mine;
  }

  /** Call after `keep`: from here on, Continue follows this game. */
  kept() {
    this.testing = false;
    this.look();
  }

  /** Every frame, after the game's tick. Writes as it becomes safe to, or in a new zone. */
  check() {
    this.leaveTitle();
    const zone = this.game.settled ? this.game.at.zone : null;
    if (zone && zone !== this.zone) this.write();
    this.zone = zone;
  }

  /** When the page goes out of sight, which may be the last that is heard of it. */
  hide() {
    this.leaveTitle();
    if (this.game.settled) this.write();
  }

  private look() {
    this.mine = stored();
    this.newer = isNewer(this.mine);
    this.titled = isTitled(this.game);
  }
  /** The game was picked just now, so what is stored now is what it may replace. */
  private leaveTitle() {
    if (isTitled(this.game)) this.titled = true;
    else if (this.titled) this.look();
  }
  /** Only while `settled`. */
  private write() {
    if (this.testing || this.stopped) return;
    keep(toSave(this.game));
    // Read back, because it may not have been written.
    this.mine = stored();
  }
}
