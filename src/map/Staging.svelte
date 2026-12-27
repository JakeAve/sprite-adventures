<script lang="ts">
  import { drawKinds, drawZone, KINDS, TILE, type When } from "./draw";
  import { drawPeople, loadPeople, type Cast } from "./people";
  import { newWorld } from "./rules";
  import { SPOTS, ZONES, type ZoneId } from "./staging";

  const SCALE = 2;
  const NAMES: [ZoneId, string][] = [
    ["valley", "Outside"],
    ["room", "Inside"],
    ["cave", "Cave"],
  ];
  const PLACES = NAMES.map(([zone, name]) => ({
    zone,
    name,
    width: ZONES[zone][0].length,
    height: ZONES[zone].length,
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

  const draw = (zone: ZoneId) => (canvas: HTMLCanvasElement) => {
    const x = canvas.getContext("2d")!;
    if (kinds) {
      x.clearRect(0, 0, canvas.width, canvas.height);
      drawKinds(x, world, zone, TILE * SCALE);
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
  <h1>Staging map</h1>
  <p>
    Every obstacle in one small place, for building the controls. The terrain is a stand-in.
    <a href="#play">Play it</a>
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

  {#each PLACES as { zone, name, width, height } (zone)}
    <section>
      <h2>{name}</h2>
      <div class="map" style:width="{(width * TILE * SCALE) / 16}rem">
        <canvas
          width={width * TILE * SCALE}
          height={height * TILE * SCALE}
          aria-label="{name}, {width} by {height} tiles"
          {@attach draw(zone)}
        ></canvas>
        {#if numbers}
          {#each SPOTS as [spot, where, x, y], i (spot)}
            {#if where === zone}
              <span
                class="spot"
                title={spot}
                style:left="{((x + 1) / width) * 100}%"
                style:top="{(y / height) * 100}%"
              >
                {i + 1}
              </span>
            {/if}
          {/each}
        {/if}
      </div>
      <ol>
        {#each SPOTS as [spot, where], i (spot)}
          {#if where === zone}<li value={i + 1}>{spot}</li>{/if}
        {/each}
      </ol>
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
  .map {
    position: relative;
    max-width: 100%;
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
