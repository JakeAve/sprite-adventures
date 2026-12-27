<script lang="ts">
  import type { When } from "../map/draw";
  import type { Ability } from "../map/rules";
  import { SPOTS } from "../map/staging";
  import { ABILITIES, type Game } from "./game";
  import { play, SOUNDS, type Sound } from "./sounds";

  let { game, close }: { game: Game; close: () => void } = $props();

  const NAMES: Record<Ability, string> = {
    surf: "Surf",
    cut: "Cut",
    smash: "Smash",
    push: "Push",
    climb: "Climb waterfalls",
    whirl: "Cross whirlpools",
    light: "Light",
  };
  const TIMES: When[] = ["morning", "day", "night"];

  const show = (dialog: HTMLDialogElement) => dialog.showModal();
</script>

<!-- Made fresh each time it opens, so it starts from the game's current settings. -->
<dialog {@attach show} onclose={close} aria-label="Testing">
  <form method="dialog">
    <fieldset>
      <legend>Abilities</legend>
      {#each ABILITIES as ability (ability)}
        <label>
          <input
            type="checkbox"
            checked={game.abilities.has(ability)}
            onchange={(e) =>
              e.currentTarget.checked ? game.abilities.add(ability) : game.abilities.delete(ability)
            }
          />
          {NAMES[ability]}
        </label>
      {/each}
    </fieldset>
    <fieldset>
      <legend>Time of day</legend>
      {#each TIMES as time (time)}
        <label>
          <input
            type="radio"
            name="when"
            checked={game.when === time}
            onchange={() => (game.when = time)}
          />
          {time[0].toUpperCase() + time.slice(1)}
        </label>
      {/each}
    </fieldset>
    <fieldset>
      <legend>Sound effects</legend>
      {#each Object.keys(SOUNDS) as name (name)}
        <button type="button" onclick={() => play(name as Sound)}>
          {name[0].toUpperCase() + name.slice(1)}
        </button>
      {/each}
    </fieldset>
    <label>
      Go to
      <select
        onchange={(e) => {
          game.jump(Number(e.currentTarget.value));
          close();
        }}
      >
        <option value="" disabled selected>Pick a spot</option>
        {#each SPOTS as [name], i (name)}<option value={i}>{i + 1}. {name}</option>{/each}
      </select>
    </label>
    <div>
      <button
        type="button"
        onclick={() => {
          game.restart();
          close();
        }}
      >
        Put everything back
      </button>
      <a href="#map">See the whole map</a>
      <button>Close</button>
    </div>
  </form>
</dialog>

<style>
  dialog {
    max-width: var(--dialog);
    border: 0;
    border-left: var(--drop) solid var(--color-accent);
    background: var(--color-surface);
    color: var(--color-text);
    box-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
  }
  form,
  fieldset,
  div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
  }
  form {
    gap: var(--space-4);
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    padding: 0;
    font-weight: var(--weight-bold);
  }
  label,
  a {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: var(--target);
    color: inherit;
  }
  button,
  select {
    min-height: var(--target);
    font: inherit;
  }
</style>
