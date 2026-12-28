import { nameOf, type Creature } from "../creatures/creature";
import { itemName } from "../items/items";
import { hold } from "../items/use";
import { TAGS } from "./battle";
import { BOX, boxCount, boxName, putAway, release, renamed, takeOut, type Owned } from "./boxes";
import { mark } from "./found";
import type { Game } from "./game";
import { openSlow, SURE } from "./learn";
import { wrap } from "./lettering";
import { naming } from "./naming";
import type { ListFrame } from "./panel";
import { PARTY_MAX } from "./party";
import { list, type Row, type Screen } from "./screens";
import {
  eggHelp,
  inWords,
  NOBODY,
  noRoom,
  openDetails,
  openMoves,
  optionsFrame,
  typesOf,
  WIDE,
} from "./team";

/** A little wider than in the team, for "Take with you". */
const choices = (count: number): ListFrame => {
  const { panel, area, ...frame } = optionsFrame(count);
  return {
    ...frame,
    panel: [panel[0] - 4, panel[1], panel[2] + 4, panel[3]],
    area: [area[0] - 4, area[1], area[2] + 4, area[3]],
  };
};

const rowOf = (creature: Creature): Omit<Row, "go"> =>
  creature.egg === undefined
    ? {
        label: nameOf(creature),
        value: () => `${creature.status ? `${TAGS[creature.status.kind]} ` : ""}L${creature.level}`,
        help: creature.hp === 0 ? "Fainted." : `${typesOf(creature)}.`,
      }
    : { label: nameOf(creature), help: eggHelp(creature) };

/**
 * The computer: the team and the boxes, to move creatures between them. A list is closed while one
 * opened from it is up, and made again on the way back, so none is ever out of date.
 */
export function openBoxes(game: Game): void {
  const tell = (text: string) => game.say([wrap(text, 139)]);
  const refuse = () => tell("Someone in your team must be able to fight.");

  function openAll(start: number) {
    const go = (place: number | "team") => () => {
      game.close(screen);
      openPlace(place);
    };
    const { party, kept } = game;
    const rows: Row[] = [
      {
        label: "Your team",
        value: () => `${party.length}/${PARTY_MAX}`,
        help: "Put one in a box.",
        go: party.length ? go("team") : () => tell(NOBODY),
      },
      ...Array.from({ length: boxCount(kept) }, (_, box) => ({
        label: boxName(game.boxes, box),
        value: () => `${Math.min(BOX, kept.length - box * BOX)}/${BOX}`,
        help: "Look inside.",
        go: go(box),
      })),
    ];
    const screen = list(WIDE, rows, () => game.close(screen), start);
    game.open(screen);
  }

  /** The team, or a box by its number. */
  function openPlace(place: number | "team", start = 0) {
    const inTeam = place === "team";
    const from = inTeam ? "party" : "kept";
    const first = inTeam ? 0 : place * BOX;
    const here = inTeam ? game.party : game.kept.slice(first, first + BOX);
    const rows: Row[] = here.map((creature, i) => ({
      ...rowOf(creature),
      go: () => openOptions(creature, first + i),
    }));
    if (!inTeam)
      rows.push({
        label: "Name this box",
        help: "Give it a name of its own.",
        go: () => nameBox(place),
      });
    const screen = list(
      WIDE,
      rows,
      () => {
        game.close(screen);
        openAll(inTeam ? 0 : place + 1);
      },
      Math.min(start, rows.length - 1),
    );
    game.open(screen);

    /** Makes a move and shows the list again, or says why not. Every change goes through here. */
    function apply(owned: Owned | null, open: Screen[], said: () => string) {
      if (!owned) return refuse();
      Object.assign(game, owned);
      for (const one of [...open, screen]) game.close(one);
      openPlace(place, screen.kind === "list" ? screen.at() : 0);
      tell(said());
    }

    function openOptions(creature: Creature, at: number) {
      const isEgg = creature.egg !== undefined;
      const name = inWords(creature);
      /** To start a sentence. */
      const subject = isEgg ? "The egg" : name;
      const full = game.party.length >= PARTY_MAX;
      const joined = () => `${subject} joined your team.`;
      const move: Row = inTeam
        ? {
            label: "Put in a box",
            help: `Leave ${name} here.`,
            go: () =>
              apply(putAway(game, at), [options], () => {
                const box = Math.floor((game.kept.length - 1) / BOX);
                return `${subject} went to ${boxName(game.boxes, box)}.`;
              }),
          }
        : full
          ? { label: "Swap", help: "Your team is full. Swap with one of them.", go: () => swap() }
          : {
              label: "Take with you",
              help: `Add ${name} to your team.`,
              go: () => apply(takeOut(game, at), [options], joined),
            };
      const rows: Row[] = [
        move,
        ...(isEgg
          ? []
          : [
              { label: "Moves", help: `What ${name} can do.`, go: () => openMoves(game, creature) },
              {
                label: "Details",
                help: `More about ${name}.`,
                go: () => openDetails(game, creature),
              },
              { label: "Release", help: `Let ${name} go for good.`, go: () => letGo() },
            ]),
      ];
      const options = list(choices(rows.length), rows, () => game.close(options));
      game.open(options);

      function swap() {
        const rows = game.party.map((other, i) => ({
          ...rowOf(other),
          help: `Swap with ${name}.`,
          go: () => apply(takeOut(game, at, i), [team, options], joined),
        }));
        const team = list(WIDE, rows, () => game.close(team));
        team.a = "Swap";
        game.open(team);
      }

      function letGo() {
        const after = () => release(game, from, at);
        // Said before asking, not after a yes.
        if (!after()) return refuse();
        const { held } = creature;
        if (!hold(game.bag, creature)) return tell(noRoom(held!));
        const back = () => game.close(sure);
        const yes = () => {
          mark(game, creature.species, "caught");
          game.bag = hold(game.bag, creature)!.bag;
          apply(after(), [sure, options], () => `You released ${name}.`);
          // On top, so it is read first.
          if (held !== undefined) tell(`You took back ${itemName(held)}.`);
        };
        const sure = openSlow(
          game,
          SURE,
          [
            { label: "Go back", help: `Keep ${name}.`, go: back },
            { label: `Release ${name}`, help: "It leaves for good.", go: yes },
          ],
          back,
        );
      }
    }

    function nameBox(box: number) {
      const asking = naming(
        `Name ${boxName(game.boxes, box)}?`,
        (name) => {
          if (name) game.boxes = renamed(game.boxes, box, name);
          game.close(asking);
          game.close(screen);
          // Made again, so the second of a double tap picks nothing.
          openPlace(box, rows.length - 1);
        },
        () => game.clock,
      );
      game.open(asking);
    }
  }

  openAll(0);
}
