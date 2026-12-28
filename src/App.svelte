<script lang="ts">
  import Gallery from "./Gallery.svelte";
  import { link } from "./link";
  import Rooms from "./map/Rooms.svelte";
  import Staging from "./map/Staging.svelte";
  import Game from "./play/Game.svelte";
  import { wholeMap } from "./play/region";
  import RegionMap from "./play/RegionMap.svelte";

  let hash = $state(location.hash);
  let eye = $state.raw(wholeMap());
  const { kind, name } = $derived(link(hash));
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

<main>
  {#if kind === "map" && name === "in-game"}
    <div class="in-game">
      <RegionMap zone="flyleaf" full={false} {eye} look={(next) => (eye = next)} />
    </div>
  {:else if kind === "map" && name === "planning" && import.meta.env.DEV}
    <iframe
      class="planning"
      src="{import.meta.env.BASE_URL}planning-map"
      title="Planning map"
    ></iframe>
  {:else if kind === "map"}
    <Staging />
  {:else if kind === "rooms"}
    <Rooms />
  {:else if kind === "gallery"}
    <Gallery />
  {:else}
    <Game />
  {/if}
</main>

<style>
  .in-game {
    display: grid;
    grid-template: "view" 100dvh / 100%;
  }
  .planning {
    display: block;
    width: 100%;
    height: 100dvh;
    border: 0;
  }
</style>
