<script lang="ts">
  import { TILE, type When } from "./draw";
  import { ROOMS, STREET } from "./room-plans";
  import { drawEmblem, drawRoom, loadRooms, type RoomTiles } from "./room-scene";
  import type { Emblem, RoomKind } from "./rooms";
  import { drawWild, loadWild, type WildTiles } from "./wild-scene";

  const SCALE = 2;
  const KINDS: [RoomKind, string][] = [
    ["house", "House"],
    ["healing", "Healing center"],
    ["shop", "Shop"],
    ["gym", "Gym"],
    ["lab", "Lab"],
  ];
  const TIMES: [When, string][] = [
    ["morning", "Morning"],
    ["day", "Day"],
    ["night", "Night"],
  ];

  let when = $state<When>("day");
  const sheets = Promise.all([loadRooms(), loadWild()]);

  const ready = (canvas: HTMLCanvasElement) => {
    const x = canvas.getContext("2d")!;
    x.reset();
    x.imageSmoothingEnabled = false;
    x.scale(SCALE, SCALE);
    return x;
  };
  const room = (tiles: RoomTiles, kind: RoomKind) => (canvas: HTMLCanvasElement) =>
    drawRoom(ready(canvas), tiles, ROOMS[kind], kind);
  const street = (tiles: RoomTiles, outdoors: WildTiles) => (canvas: HTMLCanvasElement) => {
    const x = ready(canvas);
    drawWild(x, outdoors, STREET.rows, when, "grass");
    for (const [kind, [doorX, doorY]] of Object.entries(STREET.doors))
      drawEmblem(x, tiles, kind as Emblem, doorX, doorY, when);
  };
</script>

{#snippet picture(name: string, rows: string[], draw: (canvas: HTMLCanvasElement) => void)}
  <div class="map" style:width="{(rows[0].length * TILE * SCALE) / 16}rem">
    <canvas
      width={rows[0].length * TILE * SCALE}
      height={rows.length * TILE * SCALE}
      aria-label="{name}, {rows[0].length} by {rows.length} tiles"
      {@attach draw}
    ></canvas>
  </div>
{/snippet}

<div class="page">
  <h1>Rooms</h1>
  <p>
    A sample room of each kind, then a street with each building's emblem over its door.
    <a href="#map">See the world map</a> or <a href="#play">play</a>.
  </p>

  {#await sheets then [tiles, outdoors]}
    <div class="rooms">
      {#each KINDS as [kind, name] (kind)}
        <section>
          <h2>{name}</h2>
          {@render picture(name, ROOMS[kind], room(tiles, kind))}
        </section>
      {/each}
    </div>

    <section>
      <h2>Street</h2>
      <fieldset>
        <legend>Time of day</legend>
        {#each TIMES as [value, name] (value)}
          <label><input type="radio" name="when" {value} bind:group={when} /> {name}</label>
        {/each}
      </fieldset>
      {@render picture("Street", STREET.rows, street(tiles, outdoors))}
    </section>
  {:catch}
    <p>The rooms didn't load. Reload the page to try again.</p>
  {/await}
</div>

<style>
  a {
    color: var(--color-focus);
  }
  .page {
    padding: var(--space-4);
  }
  .rooms {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-6);
  }
  section {
    max-width: 100%;
    margin-top: var(--space-6);
  }
  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    margin: 0 0 var(--space-4);
    padding: 0;
    border: 0;
  }
  legend {
    float: left;
    padding: 0;
  }
  .map {
    max-width: 100%;
  }
  canvas {
    display: block;
    width: 100%;
    image-rendering: pixelated;
  }
</style>
