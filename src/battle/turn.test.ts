import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import { KINDS } from "./choices";
import {
  activeOf,
  enter,
  newBattle,
  other,
  record,
  setHealth,
  usable,
  type Choice,
  type Event,
  type SideId,
  type State,
} from "./state";
import { STEPS } from "./steps";
import { turn } from "./turn";

/** `sleeves-up` raises your own attack, and `first-dibs` goes first. */
const PLAIN: MoveId = "sleeves-up";
const QUICK: MoveId = "first-dibs";
const MOVE: Choice = { kind: "move", at: 0 };
const RUN: Choice = { kind: "run" };

const one = (level = 20, move: MoveId = PLAIN): Creature => ({
  ...create("oakub", level, () => 0.5),
  moves: [{ id: move, uses: 5 }],
});
const never = () => {
  throw new Error("Drew a number");
};
const users = (events: Event[]) => events.flatMap((e) => (e.kind === "used" ? [e.side] : []));
const both = (choice: Choice) => ({ you: choice, foe: choice });
/** The same creature on both sides, with stages of speed. */
const even = (you = 0, foe = 0): State => {
  const state = newBattle([one()], [one()]);
  state.sides.you.stages.speed = you;
  state.sides.foe.stages.speed = foe;
  return state;
};

test("the faster creature goes first, counting stages", () => {
  const first = (state: State) => users(turn(state, both(MOVE), () => 0.5).events);
  expect(first(newBattle([one(20)], [one(30)]))).toEqual(["foe", "you"]);
  expect(first(newBattle([one(30)], [one(20)]))).toEqual(["you", "foe"]);
  expect(first(even(0, 1))).toEqual(["foe", "you"]);
  expect(first(even(0, -1))).toEqual(["you", "foe"]);
});

test("a tie is drawn", () => {
  expect(users(turn(even(), both(MOVE), () => 0.49).events)).toEqual(["you", "foe"]);
  expect(users(turn(even(), both(MOVE), () => 0.5).events)).toEqual(["foe", "you"]);
});

test("a move that goes first beats speed, and running beats both", () => {
  const state = newBattle([one(10, QUICK)], [one(50)]);
  expect(users(turn(state, both(MOVE), () => 0.5).events)).toEqual(["you", "foe"]);

  state.sides.foe.team[0].moves[0].id = QUICK;
  const { events } = turn(state, { you: RUN, foe: MOVE }, () => 0.99);
  expect(events.slice(0, 2)).toMatchObject([{ kind: "stuck", side: "you" }, { kind: "used" }]);
});

test("running always works for a creature at least as fast, whatever its stages", () => {
  const { state, events } = turn(even(-6, 6), { you: RUN, foe: MOVE }, never);
  expect(events).toEqual([{ kind: "over", how: "ran" }]);
  expect(state).toMatchObject({ over: "ran", runs: 1 });
});

test("a slower creature's chance grows with each try", () => {
  const slow = one(20);
  const fast = one(40);
  const chance = Math.floor((statsOf(slow).speed * 128) / statsOf(fast).speed);
  for (const tries of [1, 2]) {
    const state = { ...newBattle([slow], [fast]), runs: tries - 1 };
    const roll = (n: number) => turn(state, { you: RUN, foe: MOVE }, () => n / 256).state;
    expect(roll(chance + 30 * tries - 1)).toMatchObject({ over: "ran", runs: tries });
    expect(roll(chance + 30 * tries)).toMatchObject({ over: null, runs: tries });
  }
});

test("some battles can't be run from", () => {
  const { state, events } = turn(
    newBattle([one(50)], [one()], false),
    { you: RUN, foe: MOVE },
    () => 0,
  );
  expect(events[0]).toEqual({ kind: "stuck", side: "you" });
  expect(state.over).toBeNull();
});

test("the state given is unchanged", () => {
  const state = newBattle([one(20)], [one(40)]);
  const before = structuredClone(state);
  const after = turn(state, { you: RUN, foe: MOVE }, () => 0.99).state;
  expect(state).toEqual(before);
  expect(after).not.toEqual(before);
});

test("health is rounded, kept in range, and only told when it changes", () => {
  const max = statsOf(one()).hp;
  const { state, events } = record(even(), never, (battle) => {
    for (const hp of [max + 5, 7.6, 8, -3, 0]) setHealth(battle, "foe", hp);
    expect(battle.fell).toEqual(["foe"]);
  });
  expect(events).toEqual([
    { kind: "health", side: "foe", hp: 8 },
    { kind: "health", side: "foe", hp: 0 },
    { kind: "fainted", side: "foe" },
  ]);
  expect(activeOf(state, "foe").hp).toBe(0);
});

test("entering clears stages", () => {
  const { sides } = newBattle([one(), one(30)], [one()]);
  sides.you.stages.attack = 3;
  enter(sides.you, 1);
  expect(sides.you.active).toBe(1);
  expect(sides.you.stages.attack).toBe(0);
});

test("usable moves are the ones with uses left", () => {
  const creature = create("oakub", 10, () => 0.5);
  creature.moves[1].uses = 0;
  expect(usable(creature)).toEqual([0, 2, 3]);
});

/** Adds steps for one test. */
function withSteps(steps: Partial<typeof STEPS>, play: () => void): void {
  const before = { ...STEPS };
  Object.assign(STEPS, steps);
  try {
    play();
  } finally {
    Object.assign(STEPS, before);
  }
}

test("each end-of-turn step finishes for both sides, the faster first", () => {
  const calls: string[] = [];
  const step = (name: string) => (_: unknown, side: SideId) => void calls.push(name + side);
  withSteps({ endOfTurn: [step("a "), step("b ")] }, () => {
    turn(newBattle([one(20)], [one(30)]), both(MOVE), () => 0.5);
    expect(calls.splice(0)).toEqual(["a foe", "a you", "b foe", "b you"]);
    turn(even(), both(MOVE), () => 0.9);
    expect(calls).toEqual(["a you", "a foe", "b you", "b foe"]);
  });
});

test("both fainting is a loss, and a faint is dealt with before the battle ends", () => {
  const fell: SideId[] = [];
  withSteps(
    {
      afterFaint: [(_, side) => void fell.push(side)],
      endOfTurn: [
        (battle, side) => {
          setHealth(battle, side, 0);
          setHealth(battle, other(side), 0);
        },
      ],
    },
    () => {
      const { state, events } = turn(even(), both(MOVE), () => 0);
      expect(fell).toEqual(["you", "foe"]);
      expect(state.over).toBe("lost");
      expect(events.filter(({ kind }) => kind === "over")).toHaveLength(1);
      expect(events.at(-1)).toEqual({ kind: "over", how: "lost" });
    },
  );
});

test("a battle goes on while a team has health, but a fainted creature does nothing more", () => {
  const ended: SideId[] = [];
  withSteps(
    {
      endOfTurn: [(battle) => setHealth(battle, "foe", 0), (_, side) => void ended.push(side)],
    },
    () => {
      const { state } = turn(newBattle([one(30)], [one(), one()]), both(MOVE), () => 0.5);
      expect(state.over).toBeNull();
      expect(ended).toEqual(["you"]);
    },
  );
});

test("a made-up choice and a made-up end-of-turn step", () => {
  const kinds = KINDS as Record<string, unknown>;
  const poke = { kind: "poke" } as unknown as Choice;
  kinds.poke = {
    order: () => 1,
    act: (battle: Parameters<typeof setHealth>[0], side: SideId) =>
      setHealth(battle, other(side), 0),
  };
  try {
    withSteps(
      {
        endOfTurn: [(battle, side) => setHealth(battle, side, activeOf(battle.state, side).hp - 1)],
        // Sends in the next one, which doesn't get the fainted one's action.
        afterFaint: [({ state }, side) => enter(state.sides[side], 1)],
      },
      () => {
        const next = one();
        const { state, events } = turn(
          newBattle([one(10)], [one(50), next]),
          { you: poke, foe: MOVE },
          never,
        );
        expect(users(events)).toEqual([]);
        expect(activeOf(state, "foe").hp).toBe(next.hp - 1);
        expect(state.over).toBeNull();
      },
    );
  } finally {
    delete kinds.poke;
  }
});
