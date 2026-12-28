import { beforeEach, expect, test } from "vite-plus/test";
import { create } from "../creatures/creature";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { openIndex } from "./creature-index";
import { Game } from "./game";
import { canWrite, measure, wrap } from "./lettering";
import { inView, rowBox } from "./panel";
import type { Row } from "./screens";

const IDS = (Object.keys(SPECIES) as SpeciesId[]).sort((a, b) => SPECIES[a].no - SPECIES[b].no);

let game: Game;
beforeEach(() => {
  game = new Game(true);
  game.party = [create("oakub", 5, () => 0.5)];
  game.kept = [];
  game.seen = new Set(["pomlet", "cobblet", "moonling"]);
  game.caught = new Set(["minnet", "toString"]);
});

function top() {
  const { top } = game;
  if (top?.kind !== "list" && top?.kind !== "menu") throw new Error(`${top?.kind} is open`);
  return top;
}
const rowOf = (id: SpeciesId) => top().rows[SPECIES[id].no - 1];
const textOf = ({ label, value, help }: Row) => [label, value?.() ?? "", help].join(" ");

/** Every row of the list on top fits, with room for the arrows if it scrolls. */
function fits() {
  const { frame, rows } = top();
  const arrows = rows.length > inView(frame, rows.length, 0).fits ? 10 : 0;
  for (const row of rows) {
    const value = row.value?.() ?? "";
    const wide = 9 + measure(row.label) + (value ? 6 + measure(value) : 0);
    expect(wide, textOf(row)).toBeLessThanOrEqual(frame.area[2] - arrows);
    // Under a list the help has two lines, on a page one.
    const lines = frame.help ? wrap(row.help, frame.help[2] - 20) : wrap(row.help, 140);
    expect(lines.length, row.help).toBeLessThanOrEqual(frame.help ? 2 : 1);
    expect(canWrite(textOf(row)), textOf(row)).toBe(true);
  }
}

test("lists all of them in number order, and names only those seen", () => {
  openIndex(game);
  const { rows } = top();
  expect(rows.map(({ label }) => label.slice(0, 5))).toEqual(
    Array.from({ length: IDS.length }, (_, i) => `${`${i + 1}`.padStart(3, "0")}  `),
  );
  const known = ["oakub", "pomlet", "cobblet", "minnet"];
  const all = rows.map(textOf).join("\n");
  for (const id of IDS) {
    if (known.includes(id)) expect(rowOf(id).label).toContain(SPECIES[id].name);
    else {
      expect(rowOf(id).label.slice(5)).toBe("???");
      expect(rowOf(id).value).toBeUndefined();
      expect(all).not.toMatch(new RegExp(`\\b${SPECIES[id].name}\\b`));
    }
  }
  expect((["oakub", "minnet", "pomlet"] as const).map((id) => rowOf(id).value?.())).toEqual([
    "Caught",
    "Caught",
    "Seen",
  ]);
  expect(rows[0].help).toBe("Seen 4, caught 2.");
});

test("one not seen opens no page", () => {
  openIndex(game);
  const index = top();
  rowOf("bruinut").go();
  expect(game.top?.kind === "say" && game.top.lines()).toEqual(["You haven’t seen this one yet."]);
  game.pressA();
  expect(game.top).toBe(index);
});

test("a page opens by a tap, does nothing on A, and goes back to its row", () => {
  game.seen.add("bruinut");
  openIndex(game);
  const index = top();
  game.tick(300);
  const [x, y] = rowBox(index.frame, IDS.length, 0, 1)!;
  game.tap(x + 1, y + 1);
  const page = top();
  expect(page.page).toMatchObject({ species: "bruinut" });
  expect([page.a, page.frame.help]).toEqual(["", undefined]);
  game.pressA();
  expect(game.top).toBe(page);
  game.pressB();
  expect(game.top).toBe(index);
  expect(index.at()).toBe(1);
  game.pressB();
  expect(game.top).toBeUndefined();
});

test("a page says what it is and where it lives", () => {
  openIndex(game);
  rowOf("pomlet").go();
  expect(top().page?.facts.slice(0, 2)).toEqual(["016", "Pomlet"]);
  expect(top().page?.facts.at(-1)).toBe("Seen");
  expect(top().rows.map(({ help }) => help)).toContain("Here in the morning.");
  game.pressB();
  rowOf("cobblet").go();
  expect(top().rows.map(textOf)).toContain("Staging cave Cave Here at any time.");
  game.pressB();
  game.seen.add("webwick");
  game.pressB();
  openIndex(game);
  rowOf("webwick").go();
  expect(top().rows.map(textOf)).toContain("Fold 3 Grass Here at night.");
  game.pressB();
  rowOf("oakub").go();
  expect(top().page?.facts.at(-1)).toBe("Caught");
  expect(top().rows.map(({ label }) => label)).toEqual(["No wild ones found yet"]);
});

test.each(["seen", "caught"] as const)("everything fits once all are %s", (as) => {
  game[as] = new Set(IDS);
  openIndex(game);
  fits();
  for (const id of IDS) {
    rowOf(id).go();
    fits();
    // Right of the picture, and above the entry.
    expect(top().page!.facts.length).toBeLessThanOrEqual(5);
    for (const fact of top().page!.facts) expect(measure(fact), fact).toBeLessThanOrEqual(80);
    game.pressB();
  }
});

test("it opens from the menu", () => {
  game.pressMenu();
  top()
    .rows.find(({ label }) => label === "Index")!
    .go();
  expect(top().rows).toHaveLength(IDS.length);
});

test("a jump by a screenful is heard, unless there is nowhere to go", () => {
  const heard: string[] = [];
  game = new Game(true, undefined, (name) => heard.push(name));
  openIndex(game);
  game.hold("left");
  expect(heard).toEqual([]);
  game.hold("right");
  expect(heard).toEqual(["cursor"]);
});
