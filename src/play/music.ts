/*
 * Decides what music plays: a tune for the place, the battle or the screen, and jingles over it.
 */
import type { When } from "../map/draw";
import { loudness, onAudio, running, volumes } from "./audio";
import { CUT, FADE, makeOutput, startTune } from "./synth";
import { JINGLES, TUNES, type Jingle, type TuneName } from "./tunes";

/** A tune, and the time of day it is played for. */
export type Cue = { tune: TuneName; when: When };

export type Scene = {
  zone: string;
  kind: "outside" | "inside" | "cave";
  surfing: boolean;
  /** In the murky woods, which have their own tune. */
  murk?: boolean;
  when: When;
  /** A screen's own tune, in place of the zone's. `null` is silence. */
  music?: TuneName | null;
};

export const BATTLE_TUNES: Record<
  "wild" | "trainer" | "rival" | "leader" | "legendary" | "villain" | "final",
  TuneName
> = {
  wild: "Scuffle",
  trainer: "Face Off",
  rival: "Show-off",
  leader: "The Big Seal",
  legendary: "Torn Sky",
  villain: "Mischief",
  final: "Last Page",
};

/** By zone id. Any other zone follows its kind. */
const PLACES: Record<string, TuneName | undefined> = {
  flyleaf: "Sunny Porch",
  fold1: "First Steps",
  jotterby: "Dew Morning",
  fold2: "First Steps",
  gusset: "Bottled Lightning",
  "gusset-gym": "Held Breath",
  "gusset-loft": "Held Breath",
  fold3: "First Steps",
  pinhole: "Drip Hollow",
  pinholedark: "Drip Hollow",
  waxham: "Dew Morning",
  "waxham-gym": "Held Breath",
  "waxham-mill": "Held Breath",
  fold4: "Open Road",
  cardstoke: "Market Stalls",
  "cardstoke-wall": "Market Stalls",
  "cardstoke-gym": "Held Breath",
  palimpsest: "Old Stones",
  fold5: "Open Road",
  papercut: "Drip Hollow",
  fold6: "Open Road",
  vellum: "Old Stones",
  quire: "Old Stones",
  fold7: "Open Road",
  blotter: "Under Leaves",
  stapleforge: "Market Stalls",
  galley: "Old Stones",
  underlay: "Drip Hollow",
  underlaydeep: "Drip Hollow",
  fold8: "Little Boat",
  crumpleton: "Dew Morning",
  sandpaper: "Open Road",
  fold9: "Little Boat",
  lake: "Little Boat",
  fold10: "Open Road",
  glassine: "Dew Morning",
  kiln: "Drip Hollow",
  deeppulp: "Under Leaves",
  fold11: "Ridge Climb",
  onionskin: "Drip Hollow",
  giltedge: "Dew Morning",
  fold12: "Ridge Climb",
  margin: "Ridge Climb",
  watermarkdeep: "Drip Hollow",
  fold13: "Little Boat",
  fold14: "Ridge Climb",
  gate: "Ridge Climb",
  spine: "Ridge Climb",
  colophon: "Held Breath",
  snipcrag: "Ridge Climb",
  offcut: "Old Stones",
};
const KINDS = { outside: "First Steps", inside: "Warm Cup", cave: "Drip Hollow" } as const;

/** The rest sound the same all day, so nightfall never restarts them. */
const VARIED: TuneName[] = [
  "Sunny Porch",
  "Dew Morning",
  "Market Stalls",
  "First Steps",
  "Open Road",
  "Little Boat",
  "Under Leaves",
  "Pale Trees",
  "Bottled Lightning",
];

function tuneFor({ zone, kind, surfing, murk, music }: Scene) {
  if (music !== undefined) return music;
  if (surfing && kind === "outside" && zone !== "fold14") return "Little Boat";
  if (murk) return "Pale Trees";
  return PLACES[zone] ?? KINDS[kind];
}

export function cueFor(scene: Scene): Cue | null {
  const tune = tuneFor(scene);
  return tune && { tune, when: VARIED.includes(tune) ? scene.when : "day" };
}

/** One playing of a tune. Times are on the audio clock, in seconds. */
export type Track = {
  /** When a jingle is over. `Infinity` for a loop. */
  ends: number;
  /** Makes the notes up to then. */
  fill(until: number): void;
  barAt(time: number): number;
  /** Silent after `FADE` seconds, or `CUT` seconds. */
  fade(at: number): void;
  cut(at: number): void;
  /** Lets go of everything, at once. */
  end(): void;
};

/** A new tune starts this far ahead, so its first note is whole. */
const LEAD = 0.05;
/** Notes are made this far ahead, as a page's timers can be a second late. */
const AHEAD = 1.2;

const same = (a: Cue | null, b: Cue | null) => a?.tune === b?.tune && a?.when === b?.when;

/** Plays one track at a time: the next starts only once the last is silent. */
export class Player {
  private wanted: Cue | null = null;
  private waiting: Jingle | undefined;
  private playing: { what: Cue | Jingle; track: Track } | undefined;
  /** When the track that is stopping will be silent. `Infinity` while none is. */
  private silent = Infinity;
  /** What a jingle or a change of time interrupted. */
  private paused: { cue: Cue; bar: number } | undefined;

  constructor(private start: (what: Cue | Jingle, at: number, bar: number) => Track) {}

  get idle() {
    return !this.playing;
  }

  want(cue: Cue | null, now: number) {
    this.wanted = cue;
    this.tick(now);
  }

  jingle(name: Jingle, now: number) {
    this.waiting = name;
    if (this.playing) {
      const { what, track } = this.playing;
      if (this.silent === Infinity && typeof what !== "string")
        this.paused = { cue: what, bar: track.barAt(now) };
      this.cut(track, now);
    }
    this.tick(now);
  }

  /** The audio clock is gone, and its nodes with it. `now` is its last time. */
  lost(now: number) {
    if (this.playing && this.silent === Infinity && typeof this.playing.what !== "string")
      this.paused = { cue: this.playing.what, bar: this.playing.track.barAt(now) };
    this.playing = undefined;
    this.waiting = undefined;
    this.silent = Infinity;
  }

  tick(now: number) {
    if (this.playing) {
      const { what, track } = this.playing;
      if (now >= this.silent) {
        track.end();
        this.playing = undefined;
        this.silent = Infinity;
      } else if (now >= track.ends) this.cut(track, now);
      else if (typeof what !== "string" && !same(what, this.wanted)) {
        // The same tune at another time carries on, unless another is asked for on the way.
        if (what.tune !== this.wanted?.tune) this.paused = undefined;
        else if (this.silent === Infinity) this.paused = { cue: what, bar: track.barAt(now) };
        if (this.silent === Infinity) {
          track.fade(now);
          this.silent = now + FADE;
        }
      }
    }
    if (!this.playing) this.next(now);
    if (this.silent === Infinity) this.playing?.track.fill(now + AHEAD);
  }

  private next(now: number) {
    const what = this.waiting ?? this.wanted;
    let bar = 0;
    if (!this.waiting) {
      if (this.paused && this.paused.cue.tune === this.wanted?.tune) bar = this.paused.bar;
      this.paused = undefined;
    }
    this.waiting = undefined;
    if (what) this.playing = { what, track: this.start(what, now + LEAD, bar) };
  }

  /** Unless it will be silent sooner anyway. */
  private cut(track: Track, now: number) {
    if (now + CUT >= this.silent) return;
    track.cut(now);
    this.silent = now + CUT;
  }
}

let context: AudioContext;
let outputs: Record<"music" | "sound", ReturnType<typeof makeOutput>> | undefined;
let wanted: Cue | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

const player = new Player((what, at, bar) =>
  typeof what === "string"
    ? startTune(context, outputs!.sound.input, JINGLES[what], "day", at, bar, false)
    : startTune(context, outputs!.music.input, TUNES[what.tune], what.when, at, bar, true),
);

function update() {
  const live = running();
  if (live) {
    if (!outputs || context !== live) {
      if (outputs) player.lost(context.currentTime);
      context = live;
      outputs = { music: makeOutput(live), sound: makeOutput(live) };
    }
    const { music, sound } = volumes();
    outputs.music.volume.value = loudness(music);
    // Jingles are feedback, like the effects.
    outputs.sound.volume.value = loudness(sound);
    player.want(music ? wanted : null, live.currentTime);
  }
  if (live && !player.idle) timer ??= setInterval(update, 100);
  else {
    clearInterval(timer);
    timer = undefined;
  }
}
onAudio(update);

/** What should play from now on. `null` is silence. */
export function want(cue: Cue | null) {
  // Asked every frame. Everything else that changes calls `update` itself.
  if (same(cue, wanted)) return;
  wanted = cue;
  update();
}

/** Plays over the music, which then carries on. Dropped while silent, not saved up. */
export function jingle(name: Jingle) {
  const live = running();
  if (!live || !volumes().sound) return;
  update();
  player.jingle(name, live.currentTime);
  update();
}
