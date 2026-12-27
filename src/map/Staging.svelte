<script lang="ts">
  import { drawKinds, drawZone, KINDS, TILE, type When } from "./draw";
  import { drawPeople, loadPeople, type Cast } from "./people";
  import { drawEmblem, drawRoom, loadRooms, type RoomTiles } from "./room-scene";
  import { newWorld } from "./rules";
  import { SPOTS } from "./staging";
  import { drawFlowing, drawWild, loadWild, type WildTiles } from "./wild-scene";
  import Wild from "./Wild.svelte";
  import { withItems, ZONES, type ZoneId } from "./zones";

  const SCALE = 2;
  // Finished zones first.
  const PLACES = Object.values(ZONES)
    .sort((a, b) => Number(!!a.standIn) - Number(!!b.standIn))
    .map(({ id: zone, name, rows }) => ({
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

  const draw = (zone: ZoneId) => (canvas: HTMLCanvasElement) => {
    const x = canvas.getContext("2d")!;
    x.reset();
    const { rows, ways, standIn, room, land } = ZONES[zone];
    if (kinds) {
      drawKinds(x, world, zone, TILE * SCALE);
    } else if (!standIn) {
      if (!tiles) return;
      x.imageSmoothingEnabled = false;
      x.scale(SCALE, SCALE);
      if (room) drawRoom(x, tiles, rows, room);
      else {
        drawWild(x, tiles, withItems(ZONES[zone]), when, land);
        drawFlowing(x, tiles, rows, when, land, 0);
      }
      for (const { at, emblem } of Object.values(ways))
        if (emblem) drawEmblem(x, tiles, emblem, ...at, when);
      drawPeople(x, world, zone, when, cast);
    } else {
      // putImageData cannot scale, so draw it onto itself.
      x.putImageData(drawZone(world, zone, when), 0, 0);
      drawPeople(x, world, zone, when, cast);
      x.imageSmoothingEnabled = false;
      x.globalCompositeOperation = "copy";
      x.drawImage(canvas, 0, 0, canvas.width * SCALE, canvas.height * SCALE);
      x.globalCompositeOperation = "source-over";
    }
  };
</script>

<div class="page">
  <h1>The whole map</h1>
  <p>
    Every place in the game, finished ones first. The rest use stand-in tiles until their own are
    ready. After them come a sample forest, shore and cave.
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
