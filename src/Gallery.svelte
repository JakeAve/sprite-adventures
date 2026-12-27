<script lang="ts">
  import { SvelteSet } from "svelte/reactivity";
  import { CELLS, FACING, type Kind } from "../sprites/contract";
  import { grade, type When } from "./map/draw";
  import MoveLooks from "./play/MoveLooks.svelte";
  import { TIMES } from "./play/save";
  import { drawFrame, loadSheet, NAMES, type Sheet } from "./sheets";

  const KINDS = Object.keys(NAMES) as Kind[];
  const SCALE = { tiles: 3, people: 3, creatures: 2 };
  const SHADOW = { tiles: null, people: [2, 1], creatures: [3, 3] };
  const GRASS = "#a4dc7c";
  /** Around every cell, wide enough that a shadow never reaches the next one. */
  const GAP = 4;

  const width = ({ kind }: Pick<Sheet, "kind">, cols: number) =>
    (cols * (CELLS[kind].w + GAP) + GAP) * SCALE[kind];
  const height = ({ kind }: Pick<Sheet, "kind">, rows: number) =>
    (rows * (CELLS[kind].h + GAP) + GAP) * SCALE[kind];

  /** The columns of a walk: stand, step 1, stand, step 2. */
  const WALK = [0, 1, 0, 2];
  const STEP = 180;

  let moving = $state(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  let step = $state(0);
  $effect(() => {
    if (!moving) return;
    const timer = setInterval(() => step++, STEP);
    return () => clearInterval(timer);
  });

  /** Draws cells of the sheet, laid out as they are listed. */
  function paint(
    canvas: HTMLCanvasElement,
    sheet: Sheet,
    when: When,
    cells: [col: number, row: number][][],
  ) {
    const ctx = canvas.getContext("2d")!;
    const { w, h } = CELLS[sheet.kind];
    const shadow = SHADOW[sheet.kind];
    ctx.reset();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(SCALE[sheet.kind], SCALE[sheet.kind]);
    if (shadow) {
      ctx.fillStyle = grade(GRASS, when);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    cells.forEach((line, j) =>
      line.forEach(([col, row], i) => {
        const x = GAP + i * (w + GAP);
        const y = GAP + j * (h + GAP);
        if (shadow) {
          ctx.globalAlpha = 0.3;
          drawFrame(ctx, sheet, col, row, x + shadow[0], y + shadow[1], when, true);
          ctx.globalAlpha = 1;
        }
        drawFrame(ctx, sheet, col, row, x, y, when);
      }),
    );
  }

  const draw = (sheet: Sheet, when: When) => (canvas: HTMLCanvasElement) =>
    paint(
      canvas,
      sheet,
      when,
      Array.from({ length: sheet.rows }, (_, row) =>
        Array.from({ length: sheet.cols }, (_, col) => [col, row]),
      ),
    );

  const walk = (sheet: Sheet) => (canvas: HTMLCanvasElement) => {
    const col = moving ? WALK[step % WALK.length] : 0;
    paint(canvas, sheet, "day", [FACING.map((_, row) => [col, row])]);
  };

  /** The creatures that have been within a screen of view. Only these load. */
  const near = new SvelteSet<string>();
  const watch = (name: string) => (box: HTMLElement) => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.add(name);
        observer.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(box);
    return () => observer.disconnect();
  };
</script>

{#snippet failed()}
  <p>This sheet didn't load. Reload the page to try again.</p>
{/snippet}

<div class="page">
  <h1>Gallery</h1>
  <p>
    Every tile and person in the morning, by day and at night, every creature by day, and every
    move’s look.
    <a href="#play">Play the game</a>
  </p>
  <label><input type="checkbox" bind:checked={moving} /> Move</label>
  <nav>
    Jump to
    {#each [...KINDS, "moves"] as kind (kind)}
      <button type="button" onclick={() => document.getElementById(kind)?.scrollIntoView()}>
        {kind}
      </button>
    {/each}
  </nav>

  {#each KINDS as kind (kind)}
    <section id={kind}>
      <h2>{kind}</h2>
      {#each NAMES[kind] as name (name)}
        <figure>
          <figcaption>{name}</figcaption>
          {#if kind === "creatures"}
            <!-- Full size from the start, so nothing moves when the picture arrives. -->
            <div
              class="creature"
              style:width="{width({ kind }, 2)}px"
              style:min-height="{height({ kind }, 1)}px"
              {@attach watch(name)}
            >
              {#if near.has(name)}
                {#await loadSheet(kind, name) then sheet}
                  <canvas
                    width={width(sheet, sheet.cols)}
                    height={height(sheet, sheet.rows)}
                    aria-label="{name}, front and back"
                    {@attach draw(sheet, "day")}
                  ></canvas>
                {:catch}
                  {@render failed()}
                {/await}
              {/if}
            </div>
          {:else}
            {#await loadSheet(kind, name) then sheet}
              <div class="times">
                {#each TIMES as when (when)}
                  <div>
                    <span>{when}</span>
                    <canvas
                      width={width(sheet, sheet.cols)}
                      height={height(sheet, sheet.rows)}
                      aria-label="{name}, {when}"
                      {@attach draw(sheet, when)}
                    ></canvas>
                  </div>
                {/each}
                {#if kind === "people"}
                  <div>
                    <span>walking</span>
                    <canvas
                      width={width(sheet, FACING.length)}
                      height={height(sheet, 1)}
                      aria-label="{name}, walking"
                      {@attach walk(sheet)}
                    ></canvas>
                  </div>
                {/if}
              </div>
            {:catch}
              {@render failed()}
            {/await}
          {/if}
        </figure>
      {/each}
    </section>
  {/each}
  <section id="moves">
    <h2>moves</h2>
    <MoveLooks {moving} />
  </section>
</div>

<style>
  a {
    color: var(--color-focus);
  }
  .page {
    padding: var(--space-4);
  }
  section {
    margin-top: var(--space-6);
  }
  #creatures {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-4);
  }
  #creatures h2 {
    flex-basis: 100%;
    margin-bottom: 0;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
  button {
    min-height: var(--target);
    font: inherit;
  }
  h2,
  button,
  span {
    text-transform: capitalize;
  }
  figure {
    margin: var(--space-4) 0 0;
  }
  figcaption {
    font-weight: var(--weight-bold);
  }
  .times {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    margin-top: var(--space-2);
    overflow-x: auto;
  }
  canvas {
    display: block;
    margin-top: var(--space-1);
    image-rendering: pixelated;
  }
  .creature {
    margin-top: var(--space-1);
  }
  .creature > * {
    margin: 0;
  }
</style>
