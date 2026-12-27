import { nameOf, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import type { Game } from "./game";
import { wrap } from "./lettering";
import type { ListFrame } from "./panel";
import { HELP, list, type Row, type Screen } from "./screens";

const FIVE: ListFrame = { panel: [2, 1, 156, 73], area: [8, 5, 144, 65], rowH: 13, help: HELP };
/** Two answers. Below the moves, so a second tap on one of them can't land on an answer. */
export const SURE: ListFrame = {
  panel: [2, 74, 156, 43],
  area: [8, 78, 144, 36],
  rowH: 18,
  help: HELP,
};

/** Opens a list whose rows ignore quick presses at first, before it can be read. */
export function openSlow(game: Game, frame: ListFrame, rows: Row[], back: () => void, start = 0) {
  const opened = game.clock;
  const slow = rows.map((row) => ({
    ...row,
    go: () => {
      if (game.clock - opened >= 300) row.go();
    },
  }));
  const screen = list(frame, slow, back, start) as Screen & { kind: "list" };
  game.open(screen);
  return screen;
}

/**
 * Teaches a move, and asks what to give up if four are known. Changes nothing itself: `done` gets
 * the moves to keep, once the last message is closed.
 */
export function learn(
  game: Game,
  creature: Creature,
  move: MoveId,
  done: (moves: Creature["moves"]) => void,
): void {
  const { moves } = creature;
  const name = nameOf(creature);
  const learned = { id: move, uses: MOVES[move].uses };
  const says = {
    can: `${name} can learn ${MOVES[move].name}.`,
    learned: `${name} learned ${MOVES[move].name}!`,
    not: `${name} didn’t learn ${MOVES[move].name}.`,
  };
  const end = (kept: Creature["moves"], ...said: string[]) =>
    game.say(
      said.map((text) => wrap(text, 139)),
      () => done(kept),
    );

  if (moves.some(({ id }) => id === move)) return done(moves);
  if (moves.length < 4) return end([...moves, learned], says.learned);

  const ask = () => {
    /** `at` is the move to give up. The last is the new one. */
    const confirm = (at: number) => {
      const old = moves[at] && MOVES[moves[at].id].name;
      const yes = () => {
        game.close(sure);
        game.close(five);
        if (old) end(moves.with(at, learned), `${name} forgot ${old}.`, says.learned);
        else end(moves, says.not);
      };
      const back = () => game.close(sure);
      const sure = openSlow(
        game,
        SURE,
        [
          { label: "Go back", help: "Look at the moves again.", go: back },
          old
            ? { label: `Forget ${old}`, help: `Learn ${MOVES[move].name} instead.`, go: yes }
            : { label: "Don’t learn it", help: "Keep the four old moves.", go: yes },
        ],
        back,
      );
    };
    const rows = [...moves, learned].map(({ id }, at) => ({
      label: MOVES[id].name,
      help: MOVES[id].text,
      value: at === moves.length ? () => "New" : undefined,
      go: () => confirm(at),
    }));
    const five = openSlow(game, FIVE, rows, () => confirm(moves.length));
  };
  game.say([wrap(says.can, 139), ["It can only know four moves.", "Pick one to give up."]], ask);
}
