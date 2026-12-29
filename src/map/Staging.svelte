<script lang="ts">
  import { drawKinds, KINDS, TILE, type When } from "./draw";
  import { drawPeople, loadPeople, type Cast } from "./people";
  import { drawEmblem, drawRoom, loadRooms, type RoomTiles } from "./room-scene";
  import { newWorld } from "./rules";
  import { SPOTS } from "./staging";
  import {
    drawFlowing,
    drawPicture,
    drawWild,
    loadPictures,
    loadWild,
    type WildTiles,
  } from "./wild-scene";
  import Wild from "./Wild.svelte";
  import { withItems, ZONES, type ZoneId } from "./zones";

  const SCALE = 2;
  const PLACES = Object.values(ZONES).map(({ id: zone, name, rows }) => ({
    zone,
    name,
    width: rows[0].length,
    height: rows.length,
    spots: SPOTS.flatMap(([spot, where, x, y], i) =>
      where === zone ? [{ spot, x, y, number: i + 1 }] : [],
    ),
  }));
  const TIMES: [When, string][] = [
    ["morning", "Morning"],
    ["day", "Day"],
    ["night", "Night"],
  ];

  const world = newWorld();
  let when = $state<When>("day");
  let kinds = $state(false);
  let numbers = $state(true);
  let cast = $state.raw<Cast>(new Map());
  void loadPeople().then((people) => (cast = people));

  let tiles = $state.raw<WildTiles & RoomTiles>();
  let failed = $state(false);
  Promise.all([loadWild(), loadRooms()]).then(
    ([land, rooms]) => (tiles = { ...land, ...rooms }),
    () => (failed = true),
  );
  let pictures = $state.raw<Awaited<ReturnType<typeof loadPictures>>>();
  loadPictures().then(
    (sheets) => (pictures = sheets),
    () => (failed = true),
  );

  // The water moves here as it does in the game.
  const STEP = 60;
  let clock = $state(0);
  $effect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => (clock += STEP), STEP);
    return () => clearInterval(timer);
  });

  const draw = (zone: ZoneId) => (canvas: HTMLCanvasElement) => {
    const x = canvas.getContext("2d")!;
    x.reset();
    const { rows, ways, room, picture, land } = ZONES[zone];
    if (kinds) {
      drawKinds(x, world, zone, TILE * SCALE);
    } else {
      if (!tiles) return;
      x.imageSmoothingEnabled = false;
      x.scale(SCALE, SCALE);
      if (room) drawRoom(x, tiles, rows, room);
      else if (picture) {
        // Drawn again once they are here.
        if (!pictures) return;
        drawPicture(x, { ...tiles, ...pictures }, rows, when, picture);
      } else {
        drawWild(x, tiles, withItems(ZONES[zone]), when, land);
      }
      for (const { at, emblem } of Object.values(ways))
        // A picture has its emblems painted in.
        if (emblem && !picture) drawEmblem(x, tiles, emblem, ...at, when);
      drawPeople(x, world, zone, when, cast);
      if (room || picture || !/[@Y]/.test(rows.join())) return;
      const still = document.createElement("canvas");
      still.width = canvas.width;
      still.height = canvas.height;
      still.getContext("2d")!.drawImage(canvas, 0, 0);
      const sheets = tiles;
      const light = when;
      // Its own effect, so a step of the clock doesn't draw the still picture again.
      $effect(() => {
        x.drawImage(still, 0, 0, canvas.width / SCALE, canvas.height / SCALE);
        drawFlowing(x, sheets, rows, light, land, clock);
      });
    }
  };
</script>

<div class="page">
  <h1>World map</h1>
  <p>
    Every place in the game, then a sample forest, shore and cave.
    <a href="#play">Play the game</a>
  </p>

  <form>
    <fieldset>
      <legend>Time of day</legend>
      {#each TIMES as [value, name] (value)}
        <label>
          <input type="radio" name="when" {value} bind:group={when} disabled={kinds} /> {name}
        </label>
      {/each}
    </fieldset>
    <label><input type="checkbox" bind:checked={kinds} /> Show what each tile does</label>
    <label><input type="checkbox" bind:checked={numbers} /> Show numbers</label>
  </form>

  {#if kinds}
    <ul class="key">
      {#each Object.values(KINDS) as [colour, name] (name)}
        <li><span style:background={colour}></span>{name}</li>
      {/each}
    </ul>
  {/if}

  {#if failed}
    <p>The finished tiles didn’t load. Reload the page to try again.</p>
  {/if}

  {#each PLACES as { zone, name, width, height, spots } (zone)}
    <section>
      <h2>{name}</h2>
      <div class="scroll">
        <div class="map" style:width="{(width * TILE * SCALE) / 16}rem">
          <canvas
            width={width * TILE * SCALE}
            height={height * TILE * SCALE}
            aria-label="{name}, {width} by {height} tiles"
            {@attach draw(zone)}
          ></canvas>
          {#if numbers}
            {#each spots as { spot, x, y, number } (number)}
              <span
                class="spot"
                title={spot}
                style:left="{((x + 1) / width) * 100}%"
                style:top="{(y / height) * 100}%"
              >
                {number}
              </span>
            {/each}
          {/if}
        </div>
      </div>
      {#if spots.length}
        <ol>
          {#each spots as { spot, number } (number)}<li value={number}>{spot}</li>{/each}
        </ol>
      {/if}
    </section>
  {/each}

  {#if !kinds}
    <Wild {when} />
  {/if}
</div>

<style>
  a {
    color: var(--color-focus);
  }
  .page {
    padding: var(--space-4);
  }
  form,
  fieldset,
  .key {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    float: left;
    padding: 0;
  }
  .key {
    margin-top: var(--space-4);
    list-style: none;
  }
  .key span {
    display: inline-block;
    width: 1em;
    height: 1em;
    margin-right: var(--space-1);
    vertical-align: -0.125em;
  }
  section {
    margin-top: var(--space-6);
  }
  .scroll {
    overflow-x: auto;
  }
  .map {
    position: relative;
  }
  canvas {
    display: block;
    width: 100%;
    image-rendering: pixelated;
  }
  .spot {
    position: absolute;
    translate: -60% -40%;
    min-width: 1.5em;
    border-radius: 1em;
    background: var(--color-bg);
    color: var(--color-focus);
    font-size: var(--text-xs);
    font-weight: var(--weight-bold);
    line-height: 1.5;
    text-align: center;
  }
  ol {
    columns: 12rem;
    max-width: 56rem;
  }
</style>
