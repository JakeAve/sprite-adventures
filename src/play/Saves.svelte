<script lang="ts">
  import type { Game } from "./game";
  import { BadSave, read, toSave } from "./save";

  let { game, close }: { game: Game; close: () => void } = $props();
  let problem = $state("");

  const show = (dialog: HTMLDialogElement) => dialog.showModal();

  function download() {
    const file = new Blob([JSON.stringify(toSave(game), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    // Swedish dates sort: 2026-12-26 14:05:33.
    const now = new Date().toLocaleString("sv").replace(/[ :]/g, "-");
    const a = document.createElement("a");
    a.href = url;
    a.download = `sprite-adventures-${now}.json`;
    a.click();
    // Some browsers start the download late.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function open(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    problem = "";
    try {
      const { state, repairs } = read(JSON.parse(await file.text()));
      if (repairs.length) console.warn("Save repaired:", repairs);
      game.load(state);
      close();
    } catch (error) {
      console.warn("Save not opened:", error);
      problem =
        error instanceof BadSave && error.newer
          ? "This save is from a newer version of the game. Reload the page, then try again."
          : "This file can’t be opened. It isn’t a save, or it’s damaged. Your game hasn’t changed.";
      // So picking the same file again counts as a change.
      input.value = "";
    }
  }
</script>

<!-- ponytail: a plain page panel, as file pickers need a real button. Draw it in the game's style with the other menus. -->
<dialog {@attach show} onclose={close} aria-label="Save">
  <form method="dialog">
    <div>
      <button type="button" onclick={download}>Save to a file</button>
    </div>
    <label>
      Open a save
      <input type="file" accept=".json,application/json" onchange={(e) => open(e.currentTarget)} />
    </label>
    <p>Opening a save replaces the game you’re playing now.</p>
    {#if problem}<p role="alert">{problem}</p>{/if}
    <div>
      <button>Close</button>
    </div>
  </form>
</dialog>
