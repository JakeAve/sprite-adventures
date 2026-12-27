<script lang="ts">
  import { CELLS, type Kind } from "../sprites/contract";
  import { grade, type When } from "./map/draw";
  import { TIMES } from "./play/save";
  import { drawFrame, loadSheet, NAMES, type Sheet } from "./sheets";

  const KINDS = Object.keys(NAMES) as Kind[];
  const SCALE = { tiles: 3, people: 3, creatures: 2 };
  const SHADOW = { tiles: null, people: [2, 1], creatures: [3, 3] };
  const GRASS = "#a4dc7c";
  /** Around every cell, wide enough that a shadow never reaches the next one. */
  const GAP = 4;

  const width = ({ kind, cols }: Sheet) => (cols * (CELLS[kind].w + GAP) + GAP) * SCALE[kind];
  const height = ({ kind, rows }: Sheet) => (rows * (CELLS[kind].h + GAP) + GAP) * SCALE[kind];

  const draw = (sheet: Sheet, when: When) => (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d")!;
    const { w, h } = CELLS[sheet.kind];
    const shadow = SHADOW[sheet.kind];
    ctx.imageSmoothingEnabled = false;
    ctx.scale(SCALE[sheet.kind], SCALE[sheet.kind]);
    if (shadow) {
      ctx.fillStyle = grade(GRASS, when);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    for (let row = 0; row < sheet.rows; row++) {
      for (let col = 0; col < sheet.cols; col++) {
        const x = GAP + col * (w + GAP);
        const y = GAP + row * (h + GAP);
        if (shadow) {
          ctx.globalAlpha = 0.3;
          drawFrame(ctx, sheet, col, row, x + shadow[0], y + shadow[1], when, true);
          ctx.globalAlpha = 1;
        }
        drawFrame(ctx, sheet, col, row, x, y, when);
      }
    }
  };
</script>

<div class="page">
  <h1>Gallery</h1>
  <p>
    Every sprite sheet, in the morning, by day and at night.
    <a href="#play">Play the game</a>
  </p>

  {#each KINDS as kind (kind)}
    <section>
      <h2>{kind}</h2>
      {#each NAMES[kind] as name (name)}
        <figure>
          <figcaption>{name}</figcaption>
          {#await loadSheet(kind, name) then sheet}
            <div class="times">
              {#each TIMES as when (when)}
                <div>
                  <span>{when}</span>
                  <canvas
                    width={width(sheet)}
                    height={height(sheet)}
                    aria-label="{name}, {when}"
                    {@attach draw(sheet, when)}
                  ></canvas>
                </div>
              {/each}
            </div>
          {:catch}
            <p>This sheet didn't load. Reload the page to try again.</p>
          {/await}
        </figure>
      {/each}
    </section>
  {/each}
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
  h2,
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
  }
</style>
