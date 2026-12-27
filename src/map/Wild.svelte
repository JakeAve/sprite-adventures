<script lang="ts">
  import { TILE, type When } from "./draw";
  import { WILDS } from "./wild-maps";
  import { drawFlowing, drawWild, loadWild, type WildTiles } from "./wild-scene";

  let { when }: { when: When } = $props();

  const SCALE = 2;
  const STEP = 60;
  const PLACES = (
    [
      ["forest", "Forest"],
      ["shore", "Shore"],
      ["cave", "Cave"],
    ] as const
  ).map(([place, name]) => {
    const { land, rows } = WILDS[place];
    return { name, land, rows, width: rows[0].length, height: rows.length };
  });
  const sheets = loadWild();

  let moving = $state(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  let clock = $state(0);
  $effect(() => {
    if (!moving) return;
    const timer = setInterval(() => (clock += STEP), STEP);
    return () => clearInterval(timer);
  });

  const draw =
    (tiles: WildTiles, { land, rows, width, height }: (typeof PLACES)[number]) =>
    (canvas: HTMLCanvasElement) => {
      const still = document.createElement("canvas");
      still.width = width * TILE;
      still.height = height * TILE;
      drawWild(still.getContext("2d")!, tiles, rows, when, land);

      const x = canvas.getContext("2d")!;
      x.reset();
      x.imageSmoothingEnabled = false;
      x.scale(SCALE, SCALE);
      // Its own effect, so a step of the clock doesn't draw the still picture again.
      $effect(() => {
        x.drawImage(still, 0, 0);
        drawFlowing(x, tiles, rows, when, land, clock);
      });
    };
</script>

<section>
  <h2>Outside the towns</h2>
  <label><input type="checkbox" bind:checked={moving} /> Move the water</label>
  {#await sheets then tiles}
    {#each PLACES as place (place.name)}
      <h3>{place.name}</h3>
      <canvas
        width={place.width * TILE * SCALE}
        height={place.height * TILE * SCALE}
        style:width="{(place.width * TILE * SCALE) / 16}rem"
        aria-label="{place.name}, {place.width} by {place.height} tiles"
        {@attach draw(tiles, place)}
      ></canvas>
    {/each}
  {:catch}
    <p>The forest, shore and cave didn't load. Reload the page to try again.</p>
  {/await}
</section>

<style>
  section {
    margin-top: var(--space-6);
  }
  canvas {
    display: block;
    max-width: 100%;
    image-rendering: pixelated;
  }
</style>
