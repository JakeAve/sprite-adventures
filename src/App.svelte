<script lang="ts">
  import Staging from "./map/Staging.svelte";
  import Game from "./play/Game.svelte";

  let hash = $state(location.hash);
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

<main>
  {#if hash === "#map"}<Staging />{:else}<Game />{/if}
</main>
