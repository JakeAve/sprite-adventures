import { expect, test } from "vite-plus/test";
import { create, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import { LAST_RESORT } from "./move";
import { activeOf, newBattle, type Choice } from "./state";
import { STEPS } from "./steps";
import { sendIn, whyNot } from "./switch";
import { turn } from "./turn";

const knows = (move: MoveId, level = 30, uses = 5): Creature => ({
  ...create("oakub", level, () => 0.5),
  moves: [{ id: move, uses }],
});
const fainted = (): Creature => ({ ...knows("button-bop"), hp: 0 });
const MOVE: Choice = { kind: "move", at: 0 };
const never = () => {
  throw new Error("Drew a number");
};

test("a battle starts with the first creature that has health", () => {
  const { sides } = newBattle([fainted(), knows("button-bop")], [fainted()]);
  expect([sides.you.active, sides.foe.active]).toEqual([1, 0]);
});

test("a switch goes first and clears stages, and the foe hits the newcomer", () => {
  const next = knows("sleeves-up", 25);
  const state = newBattle([knows("sleeves-up", 5), next], [knows("button-bop", 30)]);
  state.sides.you.stages.attack = 3;
  const after = turn(state, { you: { kind: "switch", to: 1 }, foe: MOVE }, () => 0.5);
  expect(after.events.slice(0, 3)).toEqual([
    { kind: "sent", side: "you", creature: next },
    { kind: "used", side: "foe", move: "button-bop", uses: 4 },
    { kind: "health", side: "you", hp: activeOf(after.state, "you").hp },
  ]);
  const { you } = after.state.sides;
  expect([you.active, you.stages.attack]).toEqual([1, 0]);
  expect(you.team[1].hp).toBeLessThan(next.hp);
  expect(you.team[0]).toEqual(state.sides.you.team[0]);
});

test("who can't go in, and why", () => {
  const state = newBattle([knows("sleeves-up"), fainted(), knows("sleeves-up")], [fainted()]);
  const { you, foe } = state.sides;
  expect([0, 1, 2].map((at) => whyNot(you, at))).toEqual(["active", "fainted", null]);
  expect(whyNot(foe, 0)).toBe("fainted");
  for (const to of [0, 1, 3]) {
    expect(() => turn(state, { you: { kind: "switch", to }, foe: MOVE }, never)).toThrow(
      RangeError,
    );
    expect(() => sendIn(state, "you", to)).toThrow(RangeError);
  }
});

test("sending one in takes no turn", () => {
  const next = knows("sleeves-up");
  const state = newBattle([knows("sleeves-up"), next], [knows("button-bop")]);
  state.sides.you.team[0].hp = 0;
  state.sides.you.stages.speed = -2;
  const before = structuredClone(state);
  STEPS.endOfTurn.push(never);
  try {
    const after = sendIn(state, "you", 1);
    expect(after.events).toEqual([{ kind: "sent", side: "you", creature: next }]);
    expect(after.state.sides.you).toMatchObject({ active: 1, stages: { speed: 0 } });
    expect(after.state.sides.foe).toEqual(before.sides.foe);
  } finally {
    STEPS.endOfTurn.pop();
  }
  expect(state).toEqual(before);
});

/** Your last resort knocks you out, with a teammate left. Then the foe moves. */
const afterYouFall = (foe: Creature) => {
  const you = { ...knows("button-bop", 40, 0), hp: 1 };
  let draws = 0;
  const { state, events } = turn(
    newBattle([you, knows("sleeves-up")], [foe]),
    { you: MOVE, foe: MOVE },
    () => {
      draws++;
      return 0.5;
    },
  );
  const fell = events.findIndex(({ kind }) => kind === "fainted");
  expect(events[fell]).toEqual({ kind: "fainted", side: "you" });
  expect(state.over).toBeNull();
  // Yours draws two: critical and spread.
  return { state, rest: events.slice(fell + 1), draws: draws - 2 };
};

test.each<MoveId>(["button-bop", "soft-blanket"])(
  "%s at a fainted creature spends a use and does nothing",
  (id) => {
    const { state, rest, draws } = afterYouFall(knows(id));
    expect(rest).toEqual([
      { kind: "used", side: "foe", move: id, uses: 4 },
      { kind: "nothing", side: "foe" },
    ]);
    expect(activeOf(state, "foe").moves[0].uses).toBe(4);
    expect(draws).toBe(0);
  },
);

test("the last resort at a fainted creature costs its user nothing", () => {
  const { rest } = afterYouFall(knows("button-bop", 30, 0));
  expect(rest).toEqual([
    { kind: "used", side: "foe", move: LAST_RESORT, uses: 0 },
    { kind: "nothing", side: "foe" },
  ]);
});

test("a move on the user still works when the other has fainted", () => {
  const { rest } = afterYouFall(knows("sleeves-up"));
  expect(rest).toEqual([
    { kind: "used", side: "foe", move: "sleeves-up", uses: 4 },
    { kind: "stage", side: "foe", stat: "attack", by: 1, stages: 1 },
  ]);
});
