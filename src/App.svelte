<script lang="ts">
  import Gallery from "./Gallery.svelte";
  import { link } from "./link";
  import Staging from "./map/Staging.svelte";
  import Game from "./play/Game.svelte";

  let hash = $state(location.hash);
  const kind = $derived(link(hash).kind);
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

<main>
  {#if kind === "map"}<Staging />{:else if kind === "gallery"}<Gallery />{:else}<Game />{/if}
</main>
