<script lang="ts">
  import { link } from "./link";
  import Staging from "./map/Staging.svelte";
  import Game from "./play/Game.svelte";

  let hash = $state(location.hash);
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

<main>
  {#if link(hash).kind === "map"}<Staging />{:else}<Game />{/if}
</main>
