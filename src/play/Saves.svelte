<script lang="ts">
  import { timeAt } from "./clock";
  import type { Game } from "./game";
  import { wrap } from "./lettering";
  import { drawList, drawText, rowBox } from "./panel";
  import { keep, type Autosave } from "./recent";
  import { BadSave, read, toSave } from "./save";
  import { saveFile } from "./save-file";
  import { SAVE_TEXT, saveFrame } from "./screens";
  import { VIEW_H, VIEW_W } from "./view";

  type Props = {
    game: Game;
    autosave: Autosave;
    /** The game's picture, which the panel lies over, and where its frame for menus is. */
    view: HTMLCanvasElement;
    size: { across: number; x: number; y: number };
    /** The title screen's way in, where there is nothing to save yet. */
    loading: boolean;
    /** Called when a file has opened. */
    followClock: () => void;
    close: () => void;
  };
  let { game, autosave, view, size, loading, followClock, close }: Props = $props();
  let problem = $state("");
  /** What became of the file, if it didn't fail. */
  let outcome = $state("");
  let dialog: HTMLDialogElement;
  /** The row with focus. It stays put when a click on nothing takes focus away. */
  let at = $state(0);
  let place = $state.raw({ left: 0, top: 0, scale: 1 });

  const rows = $derived<{ label: string; go?: () => void }[]>([
    ...(loading ? [] : [{ label: "Save to a file", go: save }]),
    { label: "Open a save" },
    { label: "Close", go: () => dialog.close() },
  ]);
  const frame = $derived(saveFrame(rows.length));
  /** Asked again each time it shows, because `autosave` can't say when it changes. */
  function hint() {
    if (loading) return SAVE_TEXT.pick;
    if (autosave.testing) return SAVE_TEXT.testing;
    return autosave.stopped ? SAVE_TEXT.stopped : SAVE_TEXT.replace;
  }

  // Not modal: that would leave the game's own A, B and pad dead under a finger.
  const show = (el: HTMLDialogElement) => el.show();
  function draw(canvas: HTMLCanvasElement) {
    const pen = canvas.getContext("2d")!;
    drawList(pen, frame, rows, at);
    drawText(pen, wrap(problem || outcome || hint(), 140), 12, 78);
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

  const controls = () => dialog.querySelectorAll<HTMLElement>("button, input");
  /** Moves the cursor, wrapping at either end. */
  export function step(by: number) {
    const all = controls();
    // Set here too: a page that isn't focused may not report the focus.
    at = (at + by + all.length) % all.length;
    all[at].focus();
  }
  /** Picks the row under the cursor. Sharing and the file picker need it called from a tap. */
  export const pick = () => controls()[at].click();
  export const back = () => dialog.close();

  const STEPS: Record<string, number> = { ArrowUp: -1, w: -1, ArrowDown: 1, s: 1 };
  function keydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab") return;
    // Held down, Enter would click a button again and again.
    if (e.repeat) return e.preventDefault();
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const enter = key === "Enter" || key === " ";
    // A button does this itself, and doing both would save twice.
    if (enter && document.activeElement?.matches("button")) return;
    const by = STEPS[key];
    if (by) step(by);
    else if (enter || key === "z") pick();
    // Not `close()`: that would let this same key press reach the game.
    else if (key === "x" || key === "Backspace" || key === "Escape") back();
    else return;
    e.preventDefault();
  }

  /** Taps so far. Only the latest one's outcome is shown. */
  let taps = 0;
  async function save() {
    const tap = ++taps;
    problem = outcome = "";
    const copy = toSave(game);
    const follow = () => {
      keep(copy);
      autosave.kept();
    };
    const { testing } = autosave;
    if (!testing) follow();
    // A browser only shares during a tap, so nothing may be awaited before this.
    const end = await saveFile(copy);
    // Testing leaves Continue alone until there is a file, unless a later save got there first.
    if (testing && autosave.testing && (end === "shared" || end === "started")) follow();
    if (tap !== taps) return;
    if (end === "failed") problem = SAVE_TEXT.failed;
    else outcome = SAVE_TEXT[end];
  }

  async function open(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    taps++;
    problem = outcome = "";
    try {
      const { state, repairs } = read(JSON.parse(await file.text()), timeAt(new Date()));
      if (repairs.length) console.warn("Save repaired:", repairs);
      game.load(state);
      followClock();
      keep(toSave(game));
      autosave.kept();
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
  {#if !problem && !outcome}<p class="unseen">{hint()}</p>{/if}
  <!-- Always here, because one added with its words may not be read out. -->
  <p class="unseen" role="status">{outcome}</p>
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
