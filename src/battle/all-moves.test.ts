import { expect, test } from "vite-plus/test";
import { create, statsOf } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import type { Effect } from "../creatures/types";
import { EFFECTS } from "./effects";
import { activeOf, newBattle, type Choice, type Event } from "./state";
import { turn } from "./turn";

/** What two turns of one move did, with every draw 0, so every hit and every chance lands. */
type Seen = { first: Event[]; second: Event[]; full: number; half: number; took: number };
type Does = Effect["does"];
type Proof<E> = (seen: Seen, effect: E) => void;

/** What shows that each kind of effect worked. `you` used the move. */
const PROOF: { [D in Does]: Proof<Effect & { does: D }> } = {
  stage: ({ first }, { who, stat, by }) =>
    expect(first).toContainEqual({
      kind: "stage",
      side: who === "self" ? "you" : "foe",
      stat,
      by,
      stages: expect.any(Number),
    }),
  status: ({ first }, { status }) =>
    expect(first).toContainEqual({ kind: "status", side: "foe", status }),
  confuse: ({ first }) =>
    expect(first).toContainEqual({ kind: "confusion", side: "foe", now: "starts" }),
  flinch: ({ first }) => expect(first).toContainEqual({ kind: "held", side: "foe", by: "flinch" }),
  drain: (seen, { part }) => {
    expect(seen.first).toContainEqual({ kind: "healed", side: "you", by: "drain" });
    expect(healthAfter(seen)).toBe(Math.round(seen.half + seen.took * part));
  },
  recoil: (seen, { part }) => {
    expect(seen.first).toContainEqual({ kind: "hurt", side: "you", by: "recoil" });
    expect(healthAfter(seen)).toBe(seen.half - Math.max(1, Math.floor(seen.took * part)));
  },
  heal: (seen, { part }) => {
    expect(seen.first).toContainEqual({ kind: "healed", side: "you", by: "heal" });
    expect(healthAfter(seen)).toBe(Math.min(seen.full, Math.round(seen.half + seen.full * part)));
  },
  hits: ({ first }, { min }) =>
    expect(first).toContainEqual({ kind: "hits", side: "foe", count: min }),
  protect: ({ first }) => expect(first).toContainEqual({ kind: "protected", side: "you" }),
  recharge: ({ second }) =>
    expect(second).toContainEqual({ kind: "held", side: "you", by: "recharge" }),
  copy: ({ first }) =>
    expect(first).toContainEqual({ kind: "copied", side: "you", species: "mothball" }),
};

const healthAfter = ({ first }: Seen) =>
  first.flatMap((e) => (e.kind === "health" && e.side === "you" ? [e.hp] : []))[0];

const FIRST: Choice = { kind: "move", at: 0 };

function prove(id: MoveId): void {
  const you = { ...create("oakub", 60, () => 0.5), moves: [{ id, uses: 5 }] };
  const full = statsOf(you).hp;
  const half = Math.floor(full / 2);
  you.hp = half;
  // Bug: every type can touch it, and it can have every status. It only ever heals itself.
  const foe = {
    ...create("mothball", 100, () => 0.5),
    moves: [{ id: "broth-bowl" as const, uses: 5 }],
  };
  const state = newBattle([you], [foe]);
  // Slower than you, with room to be lowered.
  state.sides.foe.stages.speed = -4;

  const one = turn(state, { you: FIRST, foe: FIRST }, () => 0);
  const two = turn(one.state, { you: FIRST, foe: FIRST }, () => 0);
  const hit = one.events.find((e) => e.kind === "health" && e.side === "foe");
  const took = hit?.kind === "health" ? foe.hp - hit.hp : 0;
  const seen: Seen = { first: one.events, second: two.events, full, half, took };

  const move = MOVES[id];
  expect(one.events[0]).toEqual({ kind: "used", side: "you", move: id, uses: 4 });
  if (move.kind !== "support") expect(took).toBeGreaterThan(0);
  else expect(one.events).not.toContainEqual({ kind: "nothing", side: "you" });
  expect(activeOf(two.state, "foe").hp).toBeGreaterThan(0);
  for (const effect of move.effects ?? []) (PROOF[effect.does] as Proof<Effect>)(seen, effect);
}

const ids = Object.keys(MOVES) as MoveId[];

test.each(ids)("%s does what its data says", prove);

test.each(Object.keys(PROOF) as Does[])("without its entry, %s is noticed", (does) => {
  const using = ids.filter((id) => MOVES[id].effects?.some((effect) => effect.does === does));
  expect(using).not.toEqual([]);
  const table = EFFECTS as Record<Does, () => void>;
  const entry = table[does];
  table[does] = () => {};
  try {
    for (const id of using) expect(() => prove(id)).toThrow();
  } finally {
    table[does] = entry;
  }
});
