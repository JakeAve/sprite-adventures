import { expect, test } from "vite-plus/test";
import { NAMES } from "../sheets";
import { everyone } from "./people";
import { act, newWorld } from "./rules";
import { personAt, ZONES } from "./zones";

test("everyone you can talk to on the maps has a sheet", () => {
  const met = new Set<string>();
  for (const when of ["day", "night"] as const) {
    // Tam is there with the first, Glim and Dad with the second, the handcart with the third.
    const world = newWorld({ flags: new Set(["new-game", "packet-given", "badge-3"]), when });
    for (const zone of Object.keys(ZONES))
      ZONES[zone].rows.forEach((row, y) =>
        row.split("").forEach((_, x) => {
          const does = act(world, { zone, x, y }, "up", () => true);
          if (does?.does === "talk") met.add(personAt(world, does.at)!.person.who);
        }),
      );
  }
  expect([...met].sort()).toEqual([...everyone()].sort());
  for (const name of everyone()) expect(NAMES.people).toContain(name);
});
