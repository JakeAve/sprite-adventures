import { expect, test } from "vite-plus/test";
import { NAMES } from "../sheets";
import { PEOPLE } from "./people";
import { act, newWorld, tileAt } from "./rules";
import { ZONES, type ZoneId } from "./staging";

test("everyone you can talk to on the maps has a sheet", () => {
  const world = newWorld();
  const met = new Set<string>();
  for (const zone of Object.keys(ZONES) as ZoneId[])
    ZONES[zone].forEach((row, y) =>
      row.split("").forEach((_, x) => {
        const does = act(world, { zone, x, y }, "up", () => true);
        if (does?.does === "talk") met.add(tileAt(world, does.at));
      }),
    );
  expect([...met].sort()).toEqual(Object.keys(PEOPLE).sort());
  for (const { name } of Object.values(PEOPLE)) expect(NAMES.people).toContain(name);
});
