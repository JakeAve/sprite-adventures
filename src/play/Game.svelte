<script lang="ts">
  import { onDestroy } from "svelte";
  import { gather, type Dir } from "../map/rules";
  import { setVolumes, unlock } from "./audio";
  import { backdropAt, FRAME, sample } from "./battle";
  import { timeAt } from "./clock";
  import { BAD_LINKS, Game, QUICK } from "./game";
  import { cueFor, jingle, want } from "./music";
  import { loadSettings, saveSettings, type Settings } from "./settings";
  import { spokenMap, wholeMap } from "./region";
  import RegionMap from "./RegionMap.svelte";
  import type { Row } from "./screens";
  import { link, opens } from "../link";
  import { Autosave, recent } from "./recent";
  import { find, read } from "./save";
  import Saves from "./Saves.svelte";
  import { dirOf, Slide } from "./slide";
  import { play as playSound } from "./sounds";
  import Tests from "./Tests.svelte";
  import { makeView, VIEW_H, VIEW_W } from "./view";
  import Word from "./Word.svelte";

  type Press = "a" | "b" | "menu" | "s1" | "s2";

  const INK = "#22304c";
  const RED = "#cc4030";
  const PAPER = "#fff6e4";
  const GREY = "#857f8c";
  const DIRS: Record<string, Dir> = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    s: "down",
    a: "left",
    d: "right",
  };
  const KEYS: Record<string, Press> = {
    z: "a",
    Enter: "a",
    " ": "a",
    x: "b",
    Backspace: "b",
    Shift: "b",
    m: "menu",
    "1": "s1",
    "2": "s2",
  };
  /** Room the controls need around the screen, in rem. */
  const KEYS_ROOM = 3.75;
  /** The key hints take two rows below this width. Matches the media query. */
  const NARROW = 32;
  const NARROW_KEYS_ROOM = 7;
  const PORTRAIT_ROOM = 14;
  const LANDSCAPE_ROOM = 20;

  /** The panel open over the game, which waits for it. */
  let panel = $state<"tests" | "saves" | "loading" | null>(null);
  let touch = $state(matchMedia("(pointer: coarse)").matches);
  const saved = loadSettings();
  let options = $state.raw(saved);
  setVolumes(saved);
  let screen = $state.raw({ w: innerWidth, h: innerHeight });

  /** The picture: its size on the page, its size in game pixels, and where menus go in it. */
  let size = $state.raw({ w: VIEW_W, h: VIEW_H, dpr: 1, across: VIEW_W, down: VIEW_H, x: 0, y: 0 });
  let lit = $state<Press | null>(null);
  let pushed = $state<Dir | null>(null);
  let words = $state({ a: "", b: "Run", free: true, menu: false, titled: true, naming: false });
  // The title fills every screen.
  const mode = $derived(
    words.titled || (touch && options.full)
      ? "full"
      : !touch
        ? "keys"
        : screen.w > screen.h
          ? "landscape"
          : "portrait",
  );
  let spoken = $state("");
  /** The zone the open region map shows, if it is open. */
  let mapped = $state<string | null>(null);
  /** The open Save or Load panel. The buttons and pad work it instead of the game. */
  let saves = $state<ReturnType<typeof Saves> | null>(null);
  let eye = $state.raw(wholeMap());
  let frame: HTMLElement;
  let round: HTMLElement;
  let view = $state.raw<HTMLCanvasElement>();
  /** Where the thumb is while it slides over the picture. */
  let mark = $state.raw<{ x: number; y: number } | null>(null);

  const game = new Game(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => show("tests"),
    playSound,
    { ...saved },
    () => show("saves"),
    jingle,
  );
  /** True while the time of day is one picked in the Testing panel or set by a link, not the clock's. */
  let byHand = $state(false);
  game.when = timeAt(new Date());
  // Whoever is here at this time.
  gather(game.world, game.when, game.at);
  function followClock() {
    const now = timeAt(new Date());
    if (now === game.when) return;
    game.when = now;
    if (game.top?.kind !== "title") return;
    // Nobody has seen the map yet, so people can still change.
    gather(game.world, now, game.at);
    if (last) Object.assign(last, recent(now));
  }
  function show(name: "tests" | "saves" | "loading") {
    letGo();
    panel = name;
  }

  /** Start from the save or battle the address names, so a reload comes back to it. */
  async function follow() {
    const { hash } = location;
    const wanted = link(hash);
    // Plain links such as #play name nothing to open.
    if (!wanted.name) return;
    // Even if it can't be opened, this is no longer a game the player started.
    autosave.testing = true;
    if (wanted.kind === "battle") {
      const { hero, when, at, surfing } = game;
      const found = sample(wanted.name, { hero, when, place: backdropAt(at.zone, surfing) });
      if (found) game.openSample(found);
      else game.say(BAD_LINKS.battle);
      return;
    }
    try {
      const raw = await find(wanted);
      if (location.hash !== hash) return;
      if (raw === undefined) return game.say(BAD_LINKS.missing);
      const { state, repairs } = read(raw);
      if (repairs.length) console.warn(`${hash} repaired:`, repairs);
      game.load(state);
      // A link is a checkpoint, so it keeps the save's time.
      byHand = true;
    } catch (error) {
      console.warn(`${hash} not opened:`, error);
      game.say(BAD_LINKS.broken);
    }
  }
  function openSave(hash: string) {
    // Setting the same address again would not count as a change.
    if (location.hash === hash) void follow();
    else location.hash = hash;
  }
  // A link to a save or a battle goes straight into it.
  const testing = opens(location.hash);
  const last = testing ? null : recent(game.when);
  if (!testing)
    game.openTitle(
      last,
      () => show("loading"),
      () => recent(game.when),
    );
  const autosave = new Autosave(game, testing);
  // Leaving for the map or the gallery doesn't hide the page.
  onDestroy(() => autosave.hide());
  void follow();

  const PRESS: Record<Press, () => void> = {
    a: () => game.pressA(),
    b: () => game.pressB(),
    menu: () => game.pressMenu(),
    s1: () => game.pressQuick(0),
    s2: () => game.pressQuick(1),
  };
  function act(id: Press) {
    if (!saves) PRESS[id]();
    else if (id === "a") saves.pick();
    else if (id === "b" || id === "menu") saves.back();
  }
  /**
   * True while A is down on the panel. It picks as the finger lifts, because a browser only shares
   * or opens a file picker then. The press that opened the panel never set this, so picks nothing.
   */
  let picking = false;
  function press(id: Press) {
    act(id);
    lit = id;
    setTimeout(() => (lit = null), 90);
  }

  // The newest direction wins; letting go falls back to the one before.
  let held: Dir[] = [];
  function aim(dir: Dir | null) {
    if (!saves) game.hold(dir);
    else if (dir !== pushed && (dir === "up" || dir === "down")) saves.step(dir === "up" ? -1 : 1);
    pushed = dir;
  }
  function letGo() {
    held = [];
    finger = null;
    mark = null;
    aim(null);
  }

  const nameOf = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  function keydown(e: KeyboardEvent) {
    unlock();
    // A Mac never reports a key let go while Cmd is down, so let go of everything now.
    if (e.metaKey) letGo();
    if (panel || e.metaKey || e.ctrlKey || e.altKey) return;
    // Let a button that was reached with Tab do its own thing.
    const onButton = document.activeElement?.matches("button:focus-visible");
    if ((e.key === "Enter" || e.key === " ") && onButton) return;
    // A key still held from before must not type, but Backspace repeats.
    const typing = game.top?.kind === "name" && (!e.repeat || e.key === "Backspace");
    if (typing && game.top.type(e.key)) {
      e.preventDefault();
      touch = false;
      return;
    }
    const key = nameOf(e);
    const dir = DIRS[key];
    const id = key === "Escape" ? (game.top ? "b" : "menu") : KEYS[key];
    if (key !== "`" && !dir && !id) return;
    e.preventDefault();
    if (e.repeat) return;
    touch = false;
    if (dir) {
      held.push(dir);
      aim(dir);
    } else if (key === "`") game.openTests();
    else press(id);
  }
  function keyup(e: KeyboardEvent) {
    const i = held.lastIndexOf(DIRS[nameOf(e)]);
    if (i < 0) return;
    held.splice(i, 1);
    aim(held.at(-1) ?? null);
  }

  /** The largest whole number of device pixels per game pixel that fits. */
  function fit() {
    const dpr = devicePixelRatio || 1;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (mode === "full") {
      const [w, h] = [frame.clientWidth * dpr, frame.clientHeight * dpr];
      const k = Math.max(1, Math.floor(Math.min(w / VIEW_W, h / VIEW_H) + 1e-6));
      const [across, down] = [Math.ceil(w / k), Math.ceil(h / k)];
      // Upright, menus and dialog stay above the round buttons. Sideways, they go between them.
      const highest = round.lastElementChild as HTMLElement;
      const sideways = screen.w > screen.h;
      const floor = sideways ? down : Math.floor((highest.offsetTop * dpr) / k);
      const x = Math.floor((across - VIEW_W) / 2);
      // The title's choices sit in the middle; in play, menus stay above the buttons.
      const y = words.titled
        ? Math.floor((down - VIEW_H) / 2)
        : Math.max(0, Math.min(down, floor) - VIEW_H);
      const right = sideways ? across - Math.floor((round.offsetLeft * dpr) / k) : 0;
      game.room = { w: across, h: down, x, y, right };
      size = {
        w: (across * k) / dpr,
        h: (down * k) / dpr,
        dpr,
        across,
        down,
        x,
        y,
      };
      return;
    }
    game.room = FRAME;
    const style = getComputedStyle(frame);
    const pad = (...sides: string[]) =>
      sides.reduce((sum, side) => sum + parseFloat(style.getPropertyValue(`padding-${side}`)), 0);
    const across = mode === "portrait" ? 0 : pad("left", "right");
    const w = screen.w - across - (mode === "landscape" ? LANDSCAPE_ROOM * rem : 0);
    const taken =
      {
        keys: screen.w < NARROW * rem ? NARROW_KEYS_ROOM : KEYS_ROOM,
        portrait: PORTRAIT_ROOM,
        landscape: 0,
      }[mode] * rem;
    // Sideways, the picture may use the full height; the buttons keep clear of the edges.
    const h = frame.clientHeight - (mode === "landscape" ? 0 : pad("top", "bottom")) - taken;
    const k = Math.max(1, Math.floor(Math.min((w * dpr) / VIEW_W, (h * dpr) / VIEW_H) + 1e-6));
    size = {
      w: (VIEW_W * k) / dpr,
      h: (VIEW_H * k) / dpr,
      dpr,
      across: VIEW_W,
      down: VIEW_H,
      x: 0,
      y: 0,
    };
  }
  $effect(fit);

  /** Hide the browser's own bars. An iPhone can't: there, add the game to the Home Screen. */
  function hideBars() {
    if (options.full && touch && !document.fullscreenElement)
      document.documentElement.requestFullscreen?.().catch(() => {});
  }
  // A page may only fill the screen once a finger lifts. A saved setting waits for the first
  // touch, and switching it on tries again as the finger that did it lifts.
  let waiting = saved.full;
  function lifted() {
    if (waiting) hideBars();
    waiting = false;
  }
  function keepSettings() {
    const now = game.settings;
    const { full } = now;
    if ((Object.keys(now) as (keyof Settings)[]).every((key) => now[key] === options[key])) return;
    const switched = full !== options.full;
    const louder = now.sound !== options.sound;
    options = { ...now };
    saveSettings(options);
    setVolumes(options);
    // So the new level can be judged.
    if (louder) playSound("cursor");
    if (!switched) return;
    waiting = full;
    if (full) hideBars();
    else if (document.fullscreenElement) void document.exitFullscreen();
  }

  function play(canvas: HTMLCanvasElement) {
    const draw = makeView(
      canvas.getContext("2d")!,
      game,
      () => [size.x, size.y],
      () => touch,
    );
    let last = performance.now();
    let request = requestAnimationFrame(function loop(now) {
      if (!byHand) followClock();
      if (!panel) game.tick(Math.min(50, now - last));
      autosave.check();
      last = now;
      draw();
      keepSettings();
      want(cueFor(game.scene));
      const top = game.top;
      if (words.a !== game.a) words.a = game.a;
      if (words.b !== game.b) words.b = game.b;
      if (words.free !== !top) words.free = !top;
      if (words.menu !== (top?.kind === "menu")) words.menu = top?.kind === "menu";
      if (words.titled !== (top?.kind === "title")) words.titled = top?.kind === "title";
      if (words.naming !== (top?.kind === "name")) words.naming = top?.kind === "name";
      const zone = top?.kind === "map" ? top.zone : null;
      if (mapped !== zone) mapped = zone;
      if (top?.kind === "map" && eye !== top.eye) eye = top.eye;
      const line =
        top?.kind === "say"
          ? top.full()
            ? top.lines().join(" ")
            : spoken
          : top?.kind === "title" && !top.open()
            ? `Sprite Adventures. ${touch ? "Tap" : "Press Enter"} to ${top.waiting() ? "begin" : "start"}.`
            : top?.kind === "battle"
              ? (top.spoken() ?? spoken)
              : top?.kind === "name"
                ? top.spoken()
                : top?.kind === "map"
                  ? spokenMap(top.zone)
                  : top
                    ? (top.kind === "list" && top.page
                        ? `${top.page.facts.join(", ")}. ${top.page.about} `
                        : "") + describe(top.rows[top.at()])
                    : "";
      if (spoken !== line) spoken = line;
      request = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(request);
      want(null);
    };
  }

  /** The keys to show on A and B. Z and X are letters while a name is typed. */
  const hints = $derived(
    touch
      ? { a: "A", b: "B" }
      : words.naming
        ? { a: "Enter", b: words.b === "Skip" ? "Esc" : "Backspace" }
        : { a: "Z", b: "X" },
  );
  const describe = (row?: Row) =>
    row ? `${row.label}${row.value ? `, ${row.value()}` : ""}. ${row.help}` : "Nothing here.";

  // One finger on the picture: it holds a slider, or slides to walk, or taps.
  let finger: { id: number; at: number; slide: Slide | null } | null = null;
  const TAP = 300;
  function point(e: PointerEvent & { currentTarget: HTMLElement }): [number, number] {
    const box = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * size.across) / box.width - size.x,
      ((e.clientY - box.top) * size.down) / box.height - size.y,
    ];
  }
  function touchScreen(e: PointerEvent & { currentTarget: HTMLElement }) {
    if (finger || e.button) return;
    const [x, y] = point(e);
    // Under the Save panel a finger on the picture only slides, to move the cursor.
    const holds = !saves && game.drag(x, y, true);
    if (!holds && mode !== "full") {
      if (!saves) game.tap(x, y);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const slide = holds ? null : new Slide(e.clientX, e.clientY);
    finger = { id: e.pointerId, at: e.timeStamp, slide };
  }
  function moveScreen(e: PointerEvent & { currentTarget: HTMLElement }) {
    if (e.pointerId !== finger?.id) return;
    if (!finger.slide) {
      game.drag(...point(e), false);
      return;
    }
    if (finger.slide.to(e.clientX, e.clientY)) aim(finger.slide.dir);
    if (finger.slide.dir) mark = { x: e.clientX, y: e.clientY };
  }
  function leaveScreen(e: PointerEvent & { currentTarget: HTMLElement }) {
    if (e.pointerId !== finger?.id) return;
    const { slide, at } = finger;
    finger = mark = null;
    if (!slide) {
      // A list that scrolls can't tell a tap until the finger lifts.
      if (e.type === "pointerup" && game.top?.scrolled?.() === false) game.tap(...point(e));
      return;
    }
    if (slide.dir) aim(null);
    else if (!saves && e.type === "pointerup" && e.timeStamp - at < TAP) {
      // A tap on nothing in particular is A, but it must not pick from an open menu.
      const picking = game.top && game.top.kind !== "say";
      if (!game.tap(...point(e)) && !picking) game.pressA();
    }
  }

  // The pad is one surface: the thumb slides between directions without lifting.
  let thumb: number | null = null;
  function slide(e: PointerEvent & { currentTarget: HTMLElement }) {
    if (e.pointerId !== thumb) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    if (Math.max(Math.abs(x), Math.abs(y)) < box.width * 0.09) return;
    aim(dirOf(x, y, pushed));
  }
  function lift(e: PointerEvent) {
    if (e.pointerId !== thumb) return;
    thumb = null;
    aim(null);
  }

  /** Stops the iPhone magnifier and double-tap zoom. Needs a listener that is not passive. */
  function quiet(el: HTMLElement) {
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("touchstart", stop, { passive: false });
    el.addEventListener("contextmenu", stop);
    return () => {
      el.removeEventListener("touchstart", stop);
      el.removeEventListener("contextmenu", stop);
    };
  }
</script>

<svelte:window
  onkeydown={keydown}
  onkeyup={keyup}
  onblur={letGo}
  onpagehide={() => autosave.hide()}
  onhashchange={follow}
  onresize={() => (screen = { w: innerWidth, h: innerHeight })}
  onpointerupcapture={() => {
    unlock();
    lifted();
  }}
  onpointerdowncapture={(e) => {
    unlock();
    if (e.pointerType === "touch") touch = true;
  }}
/>
<svelte:document
  onvisibilitychange={() => {
    letGo();
    if (document.hidden) autosave.hide();
  }}
/>

{#snippet button(id: Press, key: string, text: string, name: string, off: boolean)}
  <button
    {id}
    class={{ on: lit === id }}
    aria-label={name}
    aria-disabled={off}
    onpointerdown={(e) => {
      if (e.button) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (saves && id === "a") picking = true;
      else act(id);
      lit = id;
    }}
    onpointerup={(e) => {
      if (picking && id === "a") {
        picking = false;
        // Slid off, or the panel closed under the finger: nothing is picked.
        const under = document.elementFromPoint(e.clientX, e.clientY);
        if (e.currentTarget.contains(under)) saves?.pick();
      }
      lit = null;
    }}
    onpointercancel={() => {
      picking = false;
      lit = null;
    }}
    onclick={(e) => {
      // Only clicks from a keyboard or screen reader; pointers were handled above.
      if (!e.detail) press(id);
    }}
  >
    {#if key}
      <Word text={key} colour={!touch ? RED : id === "a" ? PAPER : GREY} dpr={size.dpr} />
    {/if}
    {#if text}
      <Word {text} colour={touch && id === "a" ? PAPER : INK} dpr={size.dpr} />
    {/if}
  </button>
{/snippet}

<div
  class={["game", mode, { touch, titled: words.titled }]}
  style:--see="{options.buttons}%"
  bind:this={frame}
  {@attach quiet}
>
  <canvas
    class="view"
    width={size.across}
    height={size.down}
    style:width="{size.w}px"
    style:height="{size.h}px"
    aria-label="Game screen"
    onpointerdown={touchScreen}
    onpointermove={moveScreen}
    onpointerup={leaveScreen}
    onpointercancel={leaveScreen}
    onlostpointercapture={leaveScreen}
    bind:this={view}
    {@attach play}
  ></canvas>
  {#if mapped !== null}
    <RegionMap
      zone={mapped}
      full={mode === "full"}
      {eye}
      look={(next) => {
        // Here too, so a second finger in the same frame starts from where the first left it.
        if (game.top?.kind === "map") game.top.eye = eye = next;
      }}
    />
  {/if}
  <div class="slots">
    {#each QUICK as item, i (item)}
      {@render button(
        i ? "s2" : "s1",
        `${i + 1}`,
        item,
        `Quick item ${i + 1}: ${item}`,
        !words.free,
      )}
    {/each}
  </div>
  <div class="menu">
    {@render button(
      "menu",
      touch ? "" : "Esc",
      words.menu ? "Close" : "Menu",
      words.menu ? "Close menu" : "Menu",
      !words.free && !words.menu,
    )}
  </div>
  <div
    class="pad {pushed ?? ''}"
    role="img"
    aria-label="Direction pad"
    onpointerdown={(e) => {
      if (thumb !== null) return;
      e.preventDefault();
      thumb = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      slide(e);
    }}
    onpointermove={slide}
    onpointerup={lift}
    onpointercancel={lift}
    onlostpointercapture={lift}
  >
    <svg viewBox="0 0 48 48" shape-rendering="crispEdges" aria-hidden="true">
      <path class="base" d="M16 0h16v16h16v16H32v16H16V32H0V16h16z" />
      <path class="arm up" d="M16 0h16v16H16z" />
      <path class="arm down" d="M16 32h16v16H16z" />
      <path class="arm left" d="M0 16h16v16H0z" />
      <path class="arm right" d="M32 16h16v16H32z" />
      <path class="tip" d="M24 5l4 5h-8zM24 43l4-5h-8zM5 24l5-4v8zM43 24l-5-4v8z" />
    </svg>
  </div>
  <div class="ab" bind:this={round}>
    {@render button("b", hints.b, words.b, `B: ${words.b}`, false)}
    {@render button(
      "a",
      hints.a,
      words.a || (touch ? "" : "Talk"),
      `A: ${words.a || "nothing here"}`,
      !words.a,
    )}
  </div>
  {#if mark && pushed}
    <svg
      class="mark {pushed}"
      viewBox="0 0 9 5"
      style:left="{mark.x}px"
      style:top="{mark.y}px"
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M4 0h1v1h1v1h1v1h1v1h1v1H0V4h1V3h1V2h1V1h1z" />
    </svg>
  {/if}
  <p class="spoken" aria-live="polite">{spoken}</p>
</div>

{#if panel === "tests"}
  <Tests
    {game}
    {openSave}
    bind:byHand
    changed={() => (autosave.testing = true)}
    close={() => (panel = null)}
  />
{:else if panel && view}
  <Saves
    bind:this={saves}
    {game}
    {autosave}
    {view}
    {size}
    loading={panel === "loading"}
    followClock={() => (byHand = false)}
    close={() => (panel = null)}
  />
{/if}

<style>
  .game {
    display: grid;
    box-sizing: border-box;
    height: 100dvh;
    gap: var(--space-2);
    padding: env(safe-area-inset-top) max(var(--space-3), env(safe-area-inset-right))
      max(var(--space-3), env(safe-area-inset-bottom))
      max(var(--space-3), env(safe-area-inset-left));
    overflow: hidden;
    overscroll-behavior: none;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }
  .view {
    grid-area: view;
    display: block;
    place-self: center;
    image-rendering: pixelated;
  }
  .slots {
    grid-area: slots;
    display: flex;
    gap: var(--space-2);
  }
  .menu {
    grid-area: menu;
  }
  .ab {
    grid-area: ab;
    display: flex;
    gap: var(--space-3);
  }
  .spoken {
    position: absolute;
    top: 0;
    width: var(--hairline);
    height: var(--hairline);
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
  }

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-width: var(--target);
    min-height: var(--target);
    margin: 0;
    padding: var(--space-1) var(--space-3);
    border: 0;
    background: var(--color-surface);
    box-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
    touch-action: none;
  }
  .menu button,
  .slots button {
    border-left: var(--drop) solid var(--color-accent);
  }
  button.on {
    translate: var(--drop) var(--drop);
    box-shadow: none;
  }
  button[aria-disabled="true"] {
    opacity: var(--faded);
  }
  button:focus-visible {
    outline: var(--ring) solid var(--color-focus);
    outline-offset: var(--ring);
  }

  .pad {
    grid-area: pad;
    width: var(--pad);
    height: var(--pad);
    filter: drop-shadow(var(--drop) var(--drop) 0 var(--color-shadow));
    touch-action: none;
  }
  .pad svg {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .base {
    fill: var(--color-surface);
  }
  .arm {
    fill: transparent;
  }
  .tip {
    fill: var(--color-text);
  }
  .pad.up .arm.up,
  .pad.down .arm.down,
  .pad.left .arm.left,
  .pad.right .arm.right {
    fill: var(--color-accent);
  }

  /* Keyboard: the buttons shrink to a row of key hints. */
  .keys {
    grid-template: "view view view view view" 1fr ". slots ab menu ." auto / 1fr auto auto auto 1fr;
    gap: var(--space-3);
  }
  .keys .pad {
    display: none;
  }
  @media (width < 32rem) {
    .keys {
      grid-template: "view view" 1fr "slots menu" auto "ab ab" auto / auto auto;
      justify-content: center;
    }
    .keys .ab {
      justify-content: center;
    }
  }
  .keys .ab {
    flex-direction: row-reverse;
  }

  /* Touch: big round buttons, stepped so the thumb rolls from B up to A. */
  .touch .ab {
    place-self: end;
    margin-bottom: var(--space-4);
  }
  .touch .ab button {
    flex-direction: column;
    gap: var(--space-1);
    width: var(--round);
    height: var(--round);
    padding: 0;
    border-radius: var(--circle);
  }
  .touch .ab button:last-child {
    margin: calc(var(--space-4) * -1) 0 var(--space-4);
    background: var(--color-accent);
  }
  .touch .pad {
    align-self: end;
  }
  .touch .menu {
    justify-self: end;
  }
  .portrait {
    grid-template: "view view" auto "slots menu" auto "pad ab" 1fr / minmax(0, 1fr) minmax(0, 1fr);
    padding-inline: 0;
  }
  .portrait .slots,
  .portrait .pad {
    margin-left: var(--space-3);
  }
  .portrait .menu,
  .portrait .ab {
    margin-right: var(--space-3);
  }
  .portrait .ab,
  .portrait .pad {
    align-self: center;
  }
  /* The pad and both round buttons only just fit across the narrowest phones. */
  @media (width < 22rem) {
    .portrait .pad {
      width: var(--pad-small);
      height: var(--pad-small);
    }
  }
  .landscape {
    grid-template: "slots view menu" auto "pad view ab" 1fr / 1fr auto 1fr;
    gap: var(--space-1);
    padding-block: 0;
  }
  .landscape .slots,
  .landscape .menu {
    margin-top: max(var(--space-2), env(safe-area-inset-top));
  }
  .landscape .slots {
    flex-direction: column;
    align-items: start;
  }
  .landscape .pad,
  .landscape .ab {
    margin-bottom: max(var(--space-4), env(safe-area-inset-bottom));
  }

  /* Full screen: the map fills the phone and the buttons lie over it. */
  .full {
    position: relative;
    isolation: isolate;
    grid-template: "slots menu" auto ". ab" 1fr / minmax(0, 1fr) auto;
    padding-top: max(var(--space-3), env(safe-area-inset-top));
  }
  .full .view {
    position: absolute;
    top: 0;
    left: 0;
    z-index: -1;
  }
  .full .pad {
    display: none;
  }
  .full .slots {
    width: max-content;
  }
  .full .slots,
  .full .ab {
    pointer-events: none;
  }
  .full button {
    opacity: var(--see);
    pointer-events: auto;
  }
  .full button.on,
  .full button:focus-visible {
    opacity: 1;
  }
  .full button[aria-disabled="true"] {
    opacity: 0;
    pointer-events: none;
  }
  /* The title has the screen to itself. The buttons stay there for screen readers and Tab. */
  .slots,
  .menu,
  .pad,
  .ab {
    transition: opacity 0.4s;
  }
  .titled .slots,
  .titled .menu,
  .titled .pad,
  .titled .ab {
    opacity: 0;
    pointer-events: none;
  }
  .titled :focus-within {
    opacity: 1;
  }
  .titled button {
    pointer-events: none;
  }
  .titled .mark {
    display: none;
  }
  /* An arrow ahead of the thumb, where the thumb does not hide it. */
  .mark {
    position: absolute;
    width: var(--space-6);
    margin: calc(var(--space-6) * -0.28) 0 0 calc(var(--space-6) * -0.5);
    fill: var(--color-surface);
    opacity: var(--faint);
    pointer-events: none;
    transform: rotate(var(--turn, 0deg)) translateY(calc(var(--round) * -0.75));
  }
  .mark.right {
    --turn: 90deg;
  }
  .mark.down {
    --turn: 180deg;
  }
  .mark.left {
    --turn: 270deg;
  }
</style>
