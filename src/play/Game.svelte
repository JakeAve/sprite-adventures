<script lang="ts">
  import type { Dir } from "../map/rules";
  import { Game, QUICK } from "./game";
  import { play as playSound, unlock } from "./sounds";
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

  let testing = $state(false);
  let touch = $state(matchMedia("(pointer: coarse)").matches);
  let mode = $state<"keys" | "portrait" | "landscape">("keys");
  let size = $state({ w: VIEW_W, h: VIEW_H, dpr: 1 });
  let lit = $state<Press | null>(null);
  let pushed = $state<Dir | null>(null);
  let words = $state({ a: "", b: "Run", free: true, menu: false });
  let spoken = $state("");
  let frame: HTMLElement;

  const game = new Game(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => {
      letGo();
      testing = true;
    },
    playSound,
  );

  const PRESS: Record<Press, () => void> = {
    a: () => game.pressA(),
    b: () => game.pressB(),
    menu: () => game.pressMenu(),
    s1: () => game.pressQuick(0),
    s2: () => game.pressQuick(1),
  };
  function press(id: Press) {
    PRESS[id]();
    lit = id;
    setTimeout(() => (lit = null), 90);
  }

  // The newest direction wins; letting go falls back to the one before.
  let held: Dir[] = [];
  function aim(dir: Dir | null) {
    pushed = dir;
    game.hold(dir);
  }
  function letGo() {
    held = [];
    aim(null);
  }

  const nameOf = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  function keydown(e: KeyboardEvent) {
    unlock();
    // A Mac never reports a key let go while Cmd is down, so let go of everything now.
    if (e.metaKey) letGo();
    if (testing || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = nameOf(e);
    const dir = DIRS[key];
    const id = key === "Escape" ? (game.top ? "b" : "menu") : KEYS[key];
    if (key !== "`" && !dir && !id) return;
    // Let a button that was reached with Tab do its own thing.
    const onButton = document.activeElement?.matches("button:focus-visible");
    if ((key === "Enter" || key === " ") && onButton) return;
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
    mode = !touch ? "keys" : innerWidth > innerHeight ? "landscape" : "portrait";
    const style = getComputedStyle(frame);
    const pad = (...sides: string[]) =>
      sides.reduce((sum, side) => sum + parseFloat(style.getPropertyValue(`padding-${side}`)), 0);
    const across = mode === "portrait" ? 0 : pad("left", "right");
    const w = innerWidth - across - (mode === "landscape" ? LANDSCAPE_ROOM * rem : 0);
    const taken =
      {
        keys: innerWidth < NARROW * rem ? NARROW_KEYS_ROOM : KEYS_ROOM,
        portrait: PORTRAIT_ROOM,
        landscape: 0,
      }[mode] * rem;
    // Sideways, the picture may use the full height; the buttons keep clear of the edges.
    const h = frame.clientHeight - (mode === "landscape" ? 0 : pad("top", "bottom")) - taken;
    const k = Math.max(1, Math.floor(Math.min((w * dpr) / VIEW_W, (h * dpr) / VIEW_H) + 1e-6));
    size = { w: (VIEW_W * k) / dpr, h: (VIEW_H * k) / dpr, dpr };
  }
  $effect(fit);

  function play(canvas: HTMLCanvasElement) {
    const draw = makeView(canvas.getContext("2d")!, game);
    let last = performance.now();
    let request = requestAnimationFrame(function loop(now) {
      if (!testing) game.tick(Math.min(50, now - last));
      last = now;
      draw();
      const top = game.top;
      if (words.a !== game.a) words.a = game.a;
      if (words.b !== game.b) words.b = game.b;
      if (words.free !== !top) words.free = !top;
      if (words.menu !== (top?.kind === "menu")) words.menu = top?.kind === "menu";
      const line =
        top?.kind === "say"
          ? top.full()
            ? top.lines().join(" ")
            : spoken
          : top
            ? `${top.rows[top.at()].label}. ${top.rows[top.at()].help}`
            : "";
      if (spoken !== line) spoken = line;
      request = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(request);
  }

  function tapScreen(e: PointerEvent & { currentTarget: HTMLElement }) {
    const box = e.currentTarget.getBoundingClientRect();
    game.tap(
      ((e.clientX - box.left) * VIEW_W) / box.width,
      ((e.clientY - box.top) * VIEW_H) / box.height,
    );
  }

  // The pad is one surface: the thumb slides between directions without lifting.
  let thumb: number | null = null;
  function slide(e: PointerEvent & { currentTarget: HTMLElement }) {
    if (e.pointerId !== thumb) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const [ax, ay] = [Math.abs(x), Math.abs(y)];
    if (Math.max(ax, ay) < box.width * 0.09) return;
    const across: Dir = x < 0 ? "left" : "right";
    const along: Dir = y < 0 ? "up" : "down";
    // The other axis has to win clearly, so it never flickers on a diagonal.
    const wasAcross = pushed === "left" || pushed === "right";
    const wasAlong = pushed === "up" || pushed === "down";
    if (wasAcross) aim(ay > ax * 1.25 ? along : across);
    else if (wasAlong) aim(ax > ay * 1.25 ? across : along);
    else aim(ax > ay ? across : along);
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
  onresize={fit}
  onpointerupcapture={unlock}
  onpointerdowncapture={(e) => {
    unlock();
    if (e.pointerType === "touch") touch = true;
  }}
/>
<svelte:document onvisibilitychange={letGo} />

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
      PRESS[id]();
      lit = id;
    }}
    onpointerup={() => (lit = null)}
    onpointercancel={() => (lit = null)}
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

<div class={["game", mode, { touch }]} bind:this={frame} {@attach quiet}>
  <canvas
    class="view"
    width={VIEW_W}
    height={VIEW_H}
    style:width="{size.w}px"
    style:height="{size.h}px"
    aria-label="Game screen"
    onpointerdown={tapScreen}
    {@attach play}
  ></canvas>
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
  <div class="ab">
    {@render button("b", touch ? "B" : "X", words.b, `B: ${words.b}`, false)}
    {@render button(
      "a",
      touch ? "A" : "Z",
      words.a || (touch ? "" : "Talk"),
      `A: ${words.a || "nothing here"}`,
      !words.a,
    )}
  </div>
  <p class="spoken" aria-live="polite">{spoken}</p>
</div>

{#if testing}
  <Tests {game} close={() => (testing = false)} />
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
  svg {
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
</style>
