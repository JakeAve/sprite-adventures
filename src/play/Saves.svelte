<script lang="ts">
  import { timeAt } from "./clock";
  import type { Game } from "./game";
  import { wrap } from "./lettering";
  import { drawList, drawText, rowBox } from "./panel";
  import { keep } from "./recent";
  import { BadSave, read, toSave } from "./save";
  import { SAVE_TEXT, saveFrame } from "./screens";
  import { VIEW_H, VIEW_W } from "./view";

  type Props = {
    game: Game;
    /** The game's picture, which the panel lies over, and where its frame for menus is. */
    view: HTMLCanvasElement;
    size: { across: number; x: number; y: number };
    /** The title screen's way in, where there is nothing to save yet. */
    loading: boolean;
    /** Called when a file has opened. */
    followClock: () => void;
    close: () => void;
  };
  let { game, view, size, loading, followClock, close }: Props = $props();
  let problem = $state("");
  let dialog: HTMLDialogElement;
  /** The row with focus. It stays put when a click on nothing takes focus away. */
  let at = $state(0);
  let place = $state.raw({ left: 0, top: 0, scale: 1 });

  const rows = $derived<{ label: string; go?: () => void }[]>([
    ...(loading ? [] : [{ label: "Save to a file", go: download }]),
    { label: "Open a save" },
    { label: "Close", go: () => dialog.close() },
  ]);
  const frame = $derived(saveFrame(rows.length));
  const hint = $derived(loading ? SAVE_TEXT.pick : SAVE_TEXT.replace);

  const show = (el: HTMLDialogElement) => el.showModal();
  function draw(canvas: HTMLCanvasElement) {
    const pen = canvas.getContext("2d")!;
    drawList(pen, frame, rows, at);
    drawText(pen, wrap(problem || hint, 140), 12, 78);
  }
  $effect(() => {
    const { across, x, y } = size;
    const box = view.getBoundingClientRect();
    const scale = box.width / across;
    place = { left: box.left + x * scale, top: box.top + y * scale, scale };
  });
  /** Lays a control over its drawn row. */
  function over(i: number) {
    const [x, y, w, h] = rowBox(frame, rows.length, at, i)!.map((n) => `${n * place.scale}px`);
    return `left: ${x}; top: ${y}; width: ${w}; height: ${h}`;
  }

  const STEPS: Record<string, number> = { ArrowUp: -1, w: -1, ArrowDown: 1, s: 1 };
  function keydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab") return;
    // Held down, Enter would click a button again and again.
    if (e.repeat) return e.preventDefault();
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const enter = key === "Enter" || key === " ";
    // A button does this itself, and doing both would save twice.
    if (enter && document.activeElement?.matches("button")) return;
    const controls = dialog.querySelectorAll<HTMLElement>("button, input");
    const by = STEPS[key];
    if (by) controls[(at + by + controls.length) % controls.length].focus();
    else if (enter || key === "z") controls[at].click();
    // Not `close()`: that would let this same key press reach the game.
    else if (key === "x" || key === "Backspace") dialog.close();
    else return;
    e.preventDefault();
  }

  function download() {
    const save = toSave(game);
    keep(save);
    const file = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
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
      const { state, repairs } = read(JSON.parse(await file.text()), timeAt(new Date()));
      if (repairs.length) console.warn("Save repaired:", repairs);
      game.load(state);
      followClock();
      keep(toSave(game));
      close();
    } catch (error) {
      console.warn("Save not opened:", error);
      problem = error instanceof BadSave && error.newer ? SAVE_TEXT.newer : SAVE_TEXT.broken;
      // So picking the same file again counts as a change.
      input.value = "";
    }
  }
</script>

<svelte:window onkeydown={keydown} />

<dialog
  bind:this={dialog}
  {@attach show}
  onclose={close}
  aria-label={loading ? "Load file" : "Save"}
  style="left: {place.left}px; top: {place.top}px; width: {VIEW_W *
  place.scale}px; height: {VIEW_H * place.scale}px"
>
  <canvas width={VIEW_W} height={VIEW_H} aria-hidden="true" {@attach draw}></canvas>
  <!-- See-through: the canvas shows the rows. Safari doesn't focus what is clicked, so they do. -->
  {#each rows as { label, go }, i (label)}
    {#if go}
      <button
        type="button"
        class="row"
        style={over(i)}
        onfocus={() => (at = i)}
        onclick={(e) => {
          e.currentTarget.focus();
          go();
        }}
      >
        {label}
      </button>
    {:else}
      <label class="row" style={over(i)}>
        {label}
        <input
          class="unseen"
          type="file"
          accept=".json,application/json"
          onfocus={() => (at = i)}
          onclick={(e) => e.currentTarget.focus()}
          onchange={(e) => open(e.currentTarget)}
        />
      </label>
    {/if}
  {/each}
  <p class="unseen">{hint}</p>
  {#if problem}<p class="unseen" role="alert">{problem}</p>{/if}
</dialog>

<style>
  dialog {
    position: fixed;
    box-sizing: border-box;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    overflow: hidden;
    background: none;
    box-shadow: none;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }
  .row {
    position: absolute;
    box-sizing: border-box;
    min-height: 0;
    margin: 0;
    padding: 0;
    overflow: hidden;
    opacity: 0;
  }
  .unseen {
    position: absolute;
    width: var(--hairline);
    height: var(--hairline);
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
