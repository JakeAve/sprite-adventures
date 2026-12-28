<script lang="ts">
  import { SPECIES } from "../creatures/species";
  import type { Ability } from "../map/rules";
  import { SPOTS } from "../map/staging";
  import { FLAGS } from "../map/story";
  import { STARTERS } from "./battle";
  import { ABILITIES, HEROES, type Game } from "./game";
  import { devSaves, SAVES, TIMES } from "./save";
  import { play, SOUNDS, type Sound } from "./sounds";

  let {
    game,
    close,
    openSave,
    changed,
    byHand = $bindable(),
  }: {
    game: Game;
    close: () => void;
    openSave: (hash: string) => void;
    /** Called just before anything here changes the game. */
    changed: () => void;
    /** True once a time of day is picked, until the game follows the clock again. */
    byHand: boolean;
  } = $props();

  const NAMES: Record<Ability, string> = {
    surf: "Surf",
    cut: "Cut",
    smash: "Smash",
    push: "Push",
    climb: "Climb waterfalls",
    whirl: "Cross whirlpools",
    light: "Light",
  };

  const show = (dialog: HTMLDialogElement) => dialog.showModal();
</script>

<!-- Made fresh each time it opens, so it starts from the game's current settings. -->
<dialog {@attach show} onclose={close} aria-label="Testing">
  <!-- While capturing, so it comes before the change itself. -->
  <form method="dialog" onchangecapture={changed}>
    <p>
      Once you change anything here, Continue stays as it was until you save to a file or open one
      from the Save panel.
    </p>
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
      <legend>Hero</legend>
      {#each HEROES as hero (hero)}
        <label>
          <input
            type="radio"
            name="hero"
            checked={game.hero === hero}
            onchange={() => (game.hero = hero)}
          />
          {hero[0].toUpperCase() + hero.slice(1)}
        </label>
      {/each}
    </fieldset>
    <fieldset>
      <legend>Time of day</legend>
      <label>
        <input type="radio" name="when" checked={!byHand} onchange={() => (byHand = false)} />
        Follow the clock
      </label>
      {#each TIMES as time (time)}
        <label>
          <input
            type="radio"
            name="when"
            checked={byHand && game.when === time}
            onchange={() => {
              game.when = time;
              byHand = true;
            }}
          />
          {time[0].toUpperCase() + time.slice(1)}
        </label>
      {/each}
    </fieldset>
    <fieldset>
      <legend>Flags</legend>
      {#each FLAGS as flag (flag)}
        <label>
          <input
            type="checkbox"
            checked={game.world.flags.has(flag)}
            onchange={(e) =>
              e.currentTarget.checked ? game.world.flags.add(flag) : game.world.flags.delete(flag)
            }
          />
          {flag}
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
    <label>
      Open a save
      <select
        onchange={(e) => {
          openSave(e.currentTarget.value);
          close();
        }}
      >
        <option value="" disabled selected>Pick a save</option>
        {#each SAVES.keys() as name (name)}<option value="#save={name}">{name}</option>{/each}
        {#await devSaves() then names}
          {#if names.length}
            <optgroup label="Dev saves">
              {#each names as name (name)}<option value="#dev-save={name}">{name}</option>{/each}
            </optgroup>
          {/if}
        {/await}
      </select>
    </label>
    <label>
      Open a battle
      <select
        onchange={(e) => {
          openSave(e.currentTarget.value);
          close();
        }}
      >
        <option value="" disabled selected>Pick yours</option>
        {#each STARTERS as id (id)}<option value="#battle={id}">{SPECIES[id].name}</option>{/each}
      </select>
    </label>
    <div>
      <button
        type="button"
        onclick={() => {
          changed();
          game.restart();
          close();
        }}
      >
        Put everything back
      </button>
      <a href="#map=world">World map</a>
      <a href="#map=in-game">In-game map</a>
      {#if import.meta.env.DEV}<a href="#map=planning">Planning map</a>{/if}
      <a href="#gallery">See the gallery</a>
      <button>Close</button>
    </div>
  </form>
</dialog>
