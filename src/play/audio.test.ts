import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { Cue } from "./music";

type State = "suspended" | "running" | "interrupted" | "closed";

/** Every context made, oldest first. */
let made: FakeContext[] = [];
/** The next `new AudioContext()` throws. */
let refuse = false;
let page: { visibilityState: string; listeners: (() => void)[] };
/** Each tune and jingle started: on which context (its index), and at which bar. Only tunes loop. */
let tunes: { context: number; bar: number; loop: boolean }[] = [];

/** Any audio node or param: it takes every call, but connects only within its own context. */
function fakeNode(context: FakeContext): unknown {
  const own: Record<string | symbol, unknown> = {
    context,
    connect(to: { context: FakeContext }) {
      if (to.context !== context) throw new Error("nodes of two contexts");
      return to;
    },
  };
  return new Proxy(own, {
    get: (_, key) => (own[key] ??= Object.assign(() => {}, { value: 0, ...param })),
  });
}
const param = Object.fromEntries(
  [
    "setValueAtTime",
    "linearRampToValueAtTime",
    "exponentialRampToValueAtTime",
    "setTargetAtTime",
  ].map((name) => [name, () => {}]),
);

class FakeContext {
  state: State = "suspended";
  sampleRate = 10;
  nodes = 0;
  /** What a phone lock leaves behind. */
  broken: "" | "stays" | "rejects" | "frozen" = "";
  destination = fakeNode(this);
  private listeners: (() => void)[] = [];
  private before = 0;
  private since = 0;

  constructor() {
    if (refuse) throw new Error("no more contexts");
    made.push(this);
  }
  get currentTime() {
    const moving = this.state === "running" && !this.broken;
    return this.before + (moving ? (performance.now() - this.since) / 1000 : 0);
  }
  private become(state: State) {
    if (state === this.state || this.state === "closed") return;
    this.before = this.currentTime;
    this.since = performance.now();
    this.state = state;
    for (const listener of this.listeners) listener();
  }
  break(how: "stays" | "rejects" | "frozen") {
    this.become(how === "frozen" ? "running" : "interrupted");
    this.before = this.currentTime;
    this.broken = how;
  }
  async resume() {
    await Promise.resolve();
    if (this.broken === "rejects") throw new Error("not now");
    if (!this.broken) this.become("running");
  }
  async suspend() {
    await Promise.resolve();
    if (!this.broken) this.become("suspended");
  }
  async close() {
    await Promise.resolve();
    if (this.broken === "rejects") throw new Error("can't close");
    this.become("closed");
  }
  addEventListener(_: string, listener: () => void) {
    this.listeners.push(listener);
  }
  removeEventListener(_: string, listener: () => void) {
    this.listeners = this.listeners.filter((one) => one !== listener);
  }
  private node = () => {
    this.nodes++;
    return fakeNode(this);
  };
  createGain = this.node;
  createBiquadFilter = this.node;
  createOscillator = this.node;
  createBufferSource = this.node;
  createDelay = this.node;
  createDynamicsCompressor = this.node;
  createPeriodicWave = () => ({});
  createBuffer = () => ({ getChannelData: () => new Float32Array(10) });
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const show = (visible: boolean) => {
  page.visibilityState = visible ? "visible" : "hidden";
  for (const listener of page.listeners) listener();
};

const CUE: Cue = { tune: "Sunny Porch", when: "day" };

/** The real modules, new for each test, after an effect and some music on a first context. */
async function start() {
  const audio = await import("./audio");
  const music = await import("./music");
  const sounds = await import("./sounds");
  const tap = async () => {
    audio.unlock();
    await wait(80);
    audio.unlock();
    await wait(20);
  };
  /** A lock that leaves the context broken, and the way back. */
  const lock = async (how?: "stays" | "rejects" | "frozen") => {
    show(false);
    await wait(10_000);
    if (how) made.at(-1)!.break(how);
    show(true);
    await wait(1000);
  };
  audio.setVolumes({ music: 50, sound: 50 });
  music.want(CUE);
  await tap();
  sounds.play("cut");
  await wait(5000);
  return { audio, music, sounds, tap, lock };
}

/** Effects, jingles and music each make nodes on the newest context, and on no other. */
async function expectSound({ audio, music, sounds }: Awaited<ReturnType<typeof start>>) {
  const live = made.at(-1)!;
  expect(Object.is(audio.running(), live)).toBe(true);
  const others = made.slice(0, -1).map(({ nodes }) => nodes);
  const before = live.nodes;
  sounds.play("cut");
  expect(live.nodes).toBeGreaterThan(before);
  music.jingle("found");
  await wait(300);
  expect(tunes.at(-1)).toMatchObject({ context: made.length - 1, loop: false });
  await wait(6000);
  expect(tunes.at(-1)).toMatchObject({ context: made.length - 1, loop: true });
  expect(made.slice(0, -1).map(({ nodes }) => nodes)).toEqual(others);
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  made = [];
  tunes = [];
  refuse = false;
  page = { visibilityState: "visible", listeners: [] };
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("document", {
    get visibilityState() {
      return page.visibilityState;
    },
    addEventListener: (_: string, listener: () => void) => page.listeners.push(listener),
  });
  vi.doMock("./synth", async (original) => {
    const synth = await original<typeof import("./synth")>();
    const startTune: typeof synth.startTune = (...all) => {
      tunes.push({
        context: made.findIndex((one) => Object.is(one, all[0])),
        bar: all[5],
        loop: all[6],
      });
      return synth.startTune(...all);
    };
    return { ...synth, startTune };
  });
});

afterEach(() => {
  vi.doUnmock("./synth");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test.each(["stays", "rejects", "frozen"] as const)(
  "one press brings sound back when the context %s",
  async (how) => {
    const all = await start();
    await all.lock(how);
    all.audio.unlock();
    await wait(20);
    expect(made).toHaveLength(2);
    expect(tunes).toHaveLength(2);
    expect(tunes[0].bar).toBe(0);
    // Five seconds in, at about two seconds a bar.
    expect(tunes[1]).toMatchObject({ context: 1, loop: true });
    expect(tunes[1].bar).toBeGreaterThan(0);
    await expectSound(all);
    expect(page.listeners).toHaveLength(1);
  },
);

test("a second lock recovers too", async () => {
  const all = await start();
  await all.lock("stays");
  await all.tap();
  await wait(5000);
  await all.lock("frozen");
  await all.tap();
  expect(made).toHaveLength(3);
  await expectSound(all);
});

test("a healthy context is kept", async () => {
  const all = await start();
  for (let i = 0; i < 3; i++) {
    await all.lock();
    for (let j = 0; j < 20; j++) await all.tap();
    await wait(1000);
    await all.tap();
  }
  expect(made).toHaveLength(1);
  await expectSound(all);
});

test("one tap makes one context, even if it is slow to start", async () => {
  const { audio, tap } = await start();
  made[0].break("stays");
  audio.unlock();
  made[1].broken = "stays";
  await wait(80);
  audio.unlock();
  await tap();
  expect(made).toHaveLength(2);
});

test("quick presses still find a clock that stands still", async () => {
  const { audio } = await start();
  // No event: the page stayed in front.
  made[0].break("frozen");
  for (let i = 0; i < 5; i++) {
    audio.unlock();
    await wait(100);
  }
  expect(made).toHaveLength(2);
});

test("with both volumes at 0, nothing is replaced", async () => {
  const { audio, tap, lock } = await start();
  audio.setVolumes({ music: 0, sound: 0 });
  await lock("stays");
  await tap();
  await lock("frozen");
  await tap();
  expect(made).toHaveLength(1);
});

test("when no context can be made, the old one stays", async () => {
  const all = await start();
  await all.lock("stays");
  refuse = true;
  expect(all.audio.unlock).not.toThrow();
  expect(made).toHaveLength(1);
  expect(made[0].state).toBe("interrupted");
  // It is still listened to, and can still come back.
  made[0].broken = "";
  all.audio.unlock();
  await wait(20);
  await expectSound(all);
});
