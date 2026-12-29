import { expect, test } from "vite-plus/test";
import { BATTLE_TUNES, cueFor, Player, type Cue, type Scene, type Track } from "./music";
import { CUT, FADE } from "./synth";
import { JINGLES, TUNES, type Jingle, type Tune } from "./tunes";

const A: Cue = { tune: "Sunny Porch", when: "day" };
const B: Cue = { tune: "First Steps", when: "day" };
/** How long the fake jingles and bars last. */
const JINGLE = 1;
const BAR = 2;

/** A player with fake tracks, and a clock that ticks it. */
function setup() {
  const log: string[] = [];
  let now = 0;
  let live: { silent: number } | undefined;
  const player = new Player((what, at, bar): Track => {
    expect(live, "the last track was let go").toBeUndefined();
    const mine = { silent: Infinity };
    live = mine;
    log.push(typeof what === "string" ? what : `${what.tune} ${bar}`);
    return {
      ends: typeof what === "string" ? at + JINGLE : Infinity,
      fill: () => {},
      barAt: (time) => bar + Math.max(0, Math.floor((time - at) / BAR)),
      fade: (from) => (mine.silent = Math.min(mine.silent, from + FADE)),
      cut: (from) => (mine.silent = Math.min(mine.silent, from + CUT)),
      end() {
        expect(now, "it was silent first").toBeGreaterThanOrEqual(mine.silent);
        expect(live).toBe(mine);
        live = undefined;
      },
    };
  });
  return {
    log,
    want: (cue: Cue | null) => player.want(cue && { ...cue }, now),
    jingle: (name: Jingle) => player.jingle(name, now),
    wait: (seconds: number) => {
      for (const end = now + seconds; now < end; now += 0.01) player.tick(now);
    },
    lose: () => {
      player.lost(now);
      live = undefined;
      now = 0;
    },
    idle: () => player.idle && !live,
  };
}

test("the same tune again changes nothing", () => {
  const { log, want, wait } = setup();
  for (let i = 0; i < 100; i++) {
    want(A);
    wait(0.02);
  }
  expect(log).toEqual(["Sunny Porch 0"]);
});

test("A to B to A inside one fade starts A again", () => {
  const { log, want, wait } = setup();
  want(A);
  wait(5);
  want(B);
  wait(0.1);
  want(A);
  wait(1);
  expect(log).toEqual(["Sunny Porch 0", "Sunny Porch 0"]);
});

test("a change in mid-fade doesn't make the fade longer", () => {
  const { log, want, wait } = setup();
  want(A);
  wait(5);
  want(null);
  wait(0.3);
  want(B);
  wait(0.1);
  expect(log).toEqual(["Sunny Porch 0", "First Steps 0"]);
});

test("a tune carries on from its bar after jingles", () => {
  const { log, want, jingle, wait } = setup();
  want(A);
  wait(5);
  jingle("found");
  wait(0.5);
  jingle("levelUp");
  wait(3);
  expect(log).toEqual(["Sunny Porch 0", "found", "levelUp", "Sunny Porch 2"]);
});

const NIGHT: Cue = { ...A, when: "night" };

test("a change of time carries on from the same bar, however often in one fade", () => {
  const { log, want, wait } = setup();
  want(A);
  wait(5);
  want(NIGHT);
  wait(0.1);
  want({ ...A, when: "morning" });
  wait(0.1);
  want(NIGHT);
  wait(1);
  expect(log).toEqual(["Sunny Porch 0", "Sunny Porch 2"]);
});

test("another tune in between starts a change of time from the top", () => {
  const { log, want, wait } = setup();
  want(A);
  wait(5);
  want(NIGHT);
  wait(0.1);
  want(B);
  wait(0.1);
  want(NIGHT);
  wait(1);
  expect(log).toEqual(["Sunny Porch 0", "Sunny Porch 0"]);
});

test("a change of time during a jingle carries on", () => {
  const { log, want, jingle, wait } = setup();
  want(A);
  wait(5);
  jingle("found");
  wait(0.5);
  want(NIGHT);
  wait(3);
  expect(log).toEqual(["Sunny Porch 0", "found", "Sunny Porch 2"]);
});

test("a change during a jingle waits for its end, and starts from the top", () => {
  const { log, want, jingle, wait } = setup();
  want(A);
  wait(5);
  jingle("found");
  wait(0.5);
  want(B);
  wait(0.4);
  expect(log).toEqual(["Sunny Porch 0", "found"]);
  wait(1);
  expect(log).toEqual(["Sunny Porch 0", "found", "First Steps 0"]);
});

test("a jingle cuts a fade short", () => {
  const { log, want, jingle, wait } = setup();
  want(A);
  wait(5);
  want(B);
  wait(0.1);
  jingle("found");
  wait(0.1);
  expect(log).toEqual(["Sunny Porch 0", "found"]);
  wait(2);
  expect(log).toEqual(["Sunny Porch 0", "found", "First Steps 0"]);
});

test("of two jingles at once, only the second plays", () => {
  const { log, want, jingle, wait } = setup();
  want(A);
  wait(1);
  jingle("found");
  jingle("levelUp");
  wait(3);
  expect(log).toEqual(["Sunny Porch 0", "levelUp", "Sunny Porch 0"]);
});

test("silence lets go of everything", () => {
  const { want, jingle, wait, idle } = setup();
  want(A);
  wait(1);
  want(null);
  jingle("wonWild");
  wait(3);
  expect(idle()).toBe(true);
});

test("on a new clock, a tune carries on from its bar", () => {
  const { log, want, wait, lose } = setup();
  want(A);
  wait(5);
  lose();
  want(A);
  wait(1);
  expect(log).toEqual(["Sunny Porch 0", "Sunny Porch 2"]);
});

test("on a new clock, a jingle is dropped and the tune under it carries on", () => {
  const { log, want, jingle, wait, lose } = setup();
  want(A);
  wait(5);
  jingle("found");
  wait(0.5);
  jingle("levelUp");
  lose();
  want(A);
  wait(1);
  expect(log).toEqual(["Sunny Porch 0", "found", "Sunny Porch 2"]);
});

test("on a new clock, a fade is over", () => {
  const { log, want, wait, lose } = setup();
  want(A);
  wait(5);
  want(NIGHT);
  wait(0.1);
  lose();
  want(NIGHT);
  wait(5);
  want(B);
  wait(0.1);
  lose();
  want(B);
  wait(0.1);
  expect(log).toEqual(["Sunny Porch 0", "Sunny Porch 2", "First Steps 0"]);
});

const bars = (mel: string) => mel.split("|").map((bar) => bar.trim().split(/\s+/));

test.each(Object.entries<Tune>({ ...TUNES, ...JINGLES }))("%s has full bars", (name, tune) => {
  const { steps = 8, chords, drums, mel } = tune;
  const count = chords.split(" ").length;
  if (name in TUNES) expect(count % 8).toBe(0);
  expect(drums).toMatch(new RegExp(`^[ksh.]{${steps}}$`));
  expect(bars(mel).map((bar) => bar.length)).toEqual(Array(count).fill(steps));
  for (const token of bars(mel).flat()) expect(token).toMatch(/^([A-G]#?\d|[-.])$/);
});

test("the final challenge quotes the home town, a fourth higher", () => {
  const up = (token: string) => {
    const notes = "C C# D D# E F F# G G# A A# B".split(" ");
    const at = notes.indexOf(token.slice(0, -1)) + 5;
    return at < 5 ? token : `${notes[at % 12]}${Number(token.at(-1)) + Math.floor(at / 12)}`;
  };
  const home = bars(TUNES["Sunny Porch"].mel).slice(0, 2);
  expect(bars(TUNES["Last Page"].mel).slice(4, 6)).toEqual(home.map((bar) => bar.map(up)));
});

test("each place, screen and battle has its tune", () => {
  const tune = (scene: Partial<Scene>) =>
    cueFor({ zone: "nowhere", kind: "outside", surfing: false, when: "night", ...scene });
  expect(tune({ zone: "flyleaf" })).toEqual({ tune: "Sunny Porch", when: "night" });
  expect(tune({ zone: "gusset" })).toEqual({ tune: "Bottled Lightning", when: "night" });
  expect(tune({ zone: "gusset", when: "day" })).toEqual({ tune: "Bottled Lightning", when: "day" });
  for (const zone of ["cardstoke", "cardstoke-wall"])
    for (const when of ["day", "night"] as const)
      expect(tune({ zone, when }), zone).toEqual({ tune: "Market Stalls", when });
  expect(tune({ zone: "fold1" })?.tune).toBe("First Steps");
  expect(tune({ zone: "fold14", surfing: true })?.tune).toBe("Ridge Climb");
  expect(tune({ zone: "fold1", surfing: true })?.tune).toBe("Little Boat");
  expect(tune({})?.tune).toBe("First Steps");
  expect(tune({ kind: "inside" })?.tune).toBe("Warm Cup");
  expect(tune({ kind: "cave", surfing: true })?.tune).toBe("Drip Hollow");
  expect(tune({ zone: "flyleaf", surfing: true, music: "Shimmer" })?.tune).toBe("Shimmer");
  expect(tune({ zone: "flyleaf", music: null })).toBeNull();
  expect(tune({ music: BATTLE_TUNES.wild })).toEqual({ tune: "Scuffle", when: "day" });
});
