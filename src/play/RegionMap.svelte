<script lang="ts" module>
  import { ZONES, type Spot } from "../map/zones";
  import { BOUNDS, HUBS, isTown, landscape, PLACED, placeOn, routes, type Terrain } from "./region";

  const { left, top, wide, tall } = BOUNDS;
  const COLOURS: Record<Terrain, string> = {
    sea: "#58b4d8",
    grass: "#8fcf7a",
    forest: "#69b56b",
    water: "#58b4d8",
    hill: "#d3a874",
  };
  const COAST = "#e9d9a0";
  const RIM = "#22304c";
  /** Canvas pixels to a tile. */
  const DOT = 2;

  /** The landscape, then the roads over it, then the towns. */
  function paint(canvas: HTMLCanvasElement) {
    const pen = canvas.getContext("2d")!;
    const land = landscape();
    const dot = (x: number, y: number, w: number, h: number, colour: string) => {
      pen.fillStyle = colour;
      pen.fillRect(x * DOT, y * DOT, w * DOT, h * DOT);
    };
    land.forEach((terrain, n) => {
      const [x, y] = [n % wide, Math.floor(n / wide)];
      const shore =
        terrain !== "sea" &&
        terrain !== "water" &&
        [n - 1, n + 1, n - wide, n + wide].some((m) => land[m] === "sea");
      dot(x, y, 1, 1, shore ? COAST : COLOURS[terrain]);
    });
    // Little trees in the woods and ridges on the hills, set out in a staggered grid.
    for (let y = 2; y < tall - 6; y += 6)
      for (let x = 2 + ((y / 6) % 2) * 3; x < wide - 6; x += 7) {
        const under = land[(y + 2) * wide + Math.floor(x) + 2];
        if (under === "forest") {
          dot(x + 1, y, 3, 1, "#3f8a55");
          dot(x, y + 1, 5, 3, "#3f8a55");
          dot(x + 1, y + 1, 2, 1, "#8fcf7a");
          dot(x + 2, y + 4, 1, 1, "#7a5334");
        } else if (under === "hill") {
          dot(x + 2, y + 1, 1, 1, "#a87850");
          dot(x + 1, y + 2, 3, 1, "#a87850");
          dot(x, y + 3, 5, 1, "#a87850");
        }
      }

    const px = (x: number) => (x - left) * DOT;
    const py = (y: number) => (y - top) * DOT;
    const ways = routes();
    pen.lineCap = "square";
    for (const [width, rim] of [
      [5, true],
      [3, false],
    ] as const)
      for (const { points, water } of ways) {
        pen.strokeStyle = rim ? RIM : water ? "#9fdcf5" : "#fff6e4";
        pen.lineWidth = width * DOT;
        pen.beginPath();
        points.forEach(([x, y]) => pen.lineTo(px(x), py(y)));
        pen.stroke();
      }
    for (const id of PLACED.keys()) {
      if (!isTown(id)) continue;
      const [x, y] = HUBS.get(id)!;
      for (const [size, colour] of [
        [11, RIM],
        [9, "#cc4030"],
      ] as const) {
        pen.fillStyle = colour;
        pen.fillRect(px(x - size / 2), py(y - size / 2), size * DOT, size * DOT);
      }
      pen.fillStyle = "#ee6444";
      pen.fillRect(px(x - 4.5), py(y - 4.5), 9 * DOT, 3 * DOT);
    }
  }

  type Mark = { text: string; at: Spot; town: boolean; cave?: Spot };
  /** Names and cave mouths, all read off the zones. */
  function marks() {
    const all = new Map<string, Mark>();
    for (const [id, [x, y]] of PLACED) {
      const zone = ZONES[id];
      for (const { at, to } of Object.values(zone.ways)) {
        const inner = ZONES[to?.split("/")[0] ?? ""];
        if (inner?.kind !== "cave") continue;
        const cave: Spot = [x + at[0] + 0.5, y + at[1] + 0.5];
        // Once for each place it opens onto, so every way in is marked.
        all.set(`${id} ${inner.name}`, { text: inner.name, at: cave, town: false, cave });
      }
      all.set(zone.name, { text: zone.name, at: HUBS.get(id)!, town: isTown(id) });
    }
    return [...all.values()];
  }
  const MARKS = marks();

  /** A spot in tiles, as a place on the drawing. */
  const across = (x: number) => `${((x - left) / wide) * 100}%`;
  const down = (y: number) => `${((y - top) / tall) * 100}%`;
</script>

<script lang="ts">
  import { CLOSEST, held, spokenMap, type Eye } from "./region";
  import Word from "./Word.svelte";

  let {
    zone,
    full,
    eye,
    look,
  }: { zone: string; full: boolean; eye: Eye; look: (next: Eye) => void } = $props();

  const INK = "#22304c";
  const here = $derived(placeOn(zone));
  let w = $state(0);
  let h = $state(0);
  const dpr = devicePixelRatio || 1;
  /** CSS pixels to a tile with the whole map in view, and now. */
  const fit = $derived(Math.min(w / wide, h / tall));
  const scale = $derived(fit * eye.zoom);

  /** Zoomed by `by`, keeping the tile under a point of the view where it is. */
  function zoomed(by: number, px = w / 2, py = h / 2): Eye {
    const next = Math.max(1, Math.min(CLOSEST, eye.zoom * by));
    const shift = (1 - eye.zoom / next) / scale;
    return held({ zoom: next, x: eye.x + (px - w / 2) * shift, y: eye.y + (py - h / 2) * shift });
  }

  const fingers = new Map<number, [number, number]>();
  const where = (e: PointerEvent | WheelEvent, view: Element): [number, number] => {
    const box = view.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  /** The middle of the fingers, and how far apart two of them are. */
  function grip(): [x: number, y: number, apart: number] {
    const [a, b = a] = [...fingers.values()];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])];
  }
  function drag(e: PointerEvent & { currentTarget: Element }) {
    if (!fingers.has(e.pointerId)) return;
    const [x, y, apart] = grip();
    fingers.set(e.pointerId, where(e, e.currentTarget));
    const [nx, ny, now] = grip();
    const to = apart && now ? zoomed(now / apart, nx, ny) : eye;
    const each = fit * to.zoom;
    look(held({ ...to, x: to.x - (nx - x) / each, y: to.y - (ny - y) / each }));
  }
  const lift = (e: PointerEvent) => fingers.delete(e.pointerId);

  /** A wheel listener that is not passive, so the page doesn't scroll or zoom instead. */
  function wheel(view: HTMLElement) {
    const turn = (e: WheelEvent) => {
      e.preventDefault();
      look(zoomed(Math.exp(-e.deltaY / 300), ...where(e, view)));
    };
    view.addEventListener("wheel", turn, { passive: false });
    return () => view.removeEventListener("wheel", turn);
  }
</script>

{#snippet zoomer(text: string, name: string, by: number)}
  <!-- On the pointer going down: the game cancels `touchstart`, so a finger never makes a click. -->
  <button
    class="box"
    aria-label={name}
    onpointerdown={(e) => {
      if (!e.button) look(zoomed(by));
    }}
    onclick={(e) => {
      if (!e.detail) look(zoomed(by));
    }}
  >
    <Word {text} colour={INK} {dpr} />
  </button>
{/snippet}

<div class={["map", { full }]} role="group" aria-label={spokenMap(zone)}>
  <h2 class="box title" aria-label="The Deckle"><Word text="The Deckle" colour={INK} {dpr} /></h2>
  <div
    class="view"
    role="presentation"
    bind:clientWidth={w}
    bind:clientHeight={h}
    {@attach wheel}
    onpointerdown={(e) => {
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, where(e, e.currentTarget));
    }}
    onpointermove={drag}
    onpointerup={lift}
    onpointercancel={lift}
    onlostpointercapture={lift}
  >
    <div
      class="land"
      style:width="{wide * scale}px"
      style:height="{tall * scale}px"
      style:left="{w / 2 - (eye.x - left) * scale}px"
      style:top="{h / 2 - (eye.y - top) * scale}px"
    >
      <canvas width={wide * DOT} height={tall * DOT} {@attach paint}></canvas>
      {#each MARKS as { text, at, town, cave } (at.join())}
        {#if cave}
          <svg
            class="cave"
            style:left={across(cave[0])}
            style:top={down(cave[1])}
            viewBox="0 0 9 7"
          >
            <path d="M0 7V3h1V1h2V0h3v1h2v2h1v4H6V4H5V3H4v1H3v3z" />
          </svg>
        {/if}
        <!-- Zoomed right out there is only room for the towns. -->
        {#if town || eye.zoom >= 1.5}
          <span
            class={["name", { town, over: cave }]}
            style:left={across(at[0])}
            style:top={down(at[1])}
          >
            <Word {text} colour={INK} {dpr} />
          </span>
        {/if}
      {/each}
      {#if here.spot}
        <svg
          class="pin"
          style:left={across(here.spot[0])}
          style:top={down(here.spot[1])}
          viewBox="0 0 9 12"
        >
          <path d="M2 0h5v1h1v1h1v5H8v1H7v1H6v2H5v1H4v-1H3V9H2V8H1V7H0V2h1V1h1z" />
          <path class="eyelet" d="M3 3h3v3H3z" />
        </svg>
      {/if}
    </div>
  </div>
  <div class="foot">
    {@render zoomer("-", "Zoom out", 0.5)}
    <p class="box caption"><Word text={here.caption} colour={INK} {dpr} /></p>
    {@render zoomer("+", "Zoom in", 2)}
  </div>
</div>

<style>
  .map {
    grid-area: view;
    container-type: size;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    box-sizing: border-box;
    min-width: 0;
    min-height: 0;
    padding: var(--space-2) var(--space-3) var(--space-3);
    background: var(--color-bg);
    touch-action: none;
  }
  .view {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    background: #58b4d8;
    cursor: grab;
  }
  .land {
    position: absolute;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }
  .name,
  .cave,
  .pin {
    position: absolute;
    pointer-events: none;
  }
  /* Under the middle of its zone, where the pin's tip is. */
  .name {
    translate: -50% var(--space-3);
    padding: var(--space-1);
    background: var(--color-surface);
    opacity: 0.9;
  }
  /* A cave's name sits above its mouth, clear of the road that comes up to it. */
  .over {
    translate: -50% calc(-100% - var(--space-3));
  }
  .town {
    border-left: var(--drop) solid var(--color-accent);
    box-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
    opacity: 1;
  }
  .cave {
    width: var(--space-6);
    translate: -50% -50%;
    fill: var(--color-shadow);
    shape-rendering: crispEdges;
  }
  .pin {
    width: var(--space-6);
    translate: -50% -100%;
    fill: var(--color-accent);
    stroke: var(--color-shadow);
    stroke-width: 0.5px;
    overflow: visible;
    animation: bob 1s steps(2) infinite;
  }
  .eyelet {
    fill: var(--color-surface);
    stroke: none;
  }
  @keyframes bob {
    50% {
      margin-top: calc(var(--space-1) * -1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .pin {
      animation: none;
    }
  }

  /* The game's own box: cream, a red edge and a drop shadow. */
  .box {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: var(--target);
    min-height: var(--target);
    margin: 0;
    padding: var(--space-1) var(--space-3);
    border: 0;
    border-left: var(--drop) solid var(--color-accent);
    background: var(--color-surface);
    box-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
  }
  button.box:active {
    translate: var(--drop) var(--drop);
    box-shadow: none;
  }
  button.box:focus-visible {
    outline: var(--ring) solid var(--color-focus);
    outline-offset: var(--ring);
  }
  .title {
    align-self: center;
  }
  /* A phone on its side: the map needs the height more than its name. */
  @container (height < 30rem) {
    .title {
      display: none;
    }
  }
  .foot {
    display: flex;
    justify-content: center;
    gap: var(--space-3);
  }
  .caption {
    min-width: 0;
    overflow: hidden;
  }

  /* Over the whole screen, but under the buttons, which it must not lie behind. */
  .full {
    position: absolute;
    inset: 0;
    z-index: -1;
    /* Below the quick items and Menu, which lie over the top corners. */
    padding-top: calc(
      max(var(--space-3), env(safe-area-inset-top)) + var(--target) + var(--space-2)
    );
  }
  @media (orientation: portrait) {
    /* Above the A button: its size, twice the step it is raised by, and the edge of the screen. */
    .full {
      padding-bottom: calc(
        var(--round) + 2 * var(--space-4) + var(--space-2) +
          max(var(--space-3), env(safe-area-inset-bottom))
      );
    }
  }
  /* Sideways, the round buttons are in the bottom corners, and the row sits between them. */
  @media (orientation: landscape) {
    /* The corner buttons are at the sides, so the title needs no room above it. */
    .full {
      padding-top: max(var(--space-2), env(safe-area-inset-top));
    }
    .full .foot {
      padding-inline: calc(2 * var(--round) + var(--space-6));
    }
  }
</style>
