import { expect, test } from "vite-plus/test";
import { ZONES, type ZoneId } from "../map/zones";
import { Game } from "./game";
import { pageX, pageY, placeOn, spokenMap } from "./region";

const STAGING = ["valley", "room", "cave"];
const OFF = { caption: "This place isn’t on the map." };

test("every zone but the staging ones is on the map, outdoors and caves by themselves", () => {
  for (const { id, kind } of Object.values(ZONES)) {
    const { place, spot } = placeOn(id);
    if (STAGING.includes(id)) expect(spot, id).toBeUndefined();
    else if (kind === "inside") expect(ZONES[place ?? ""]?.kind, id).toBe("outside");
    else expect(place, id).toBe(id);
  }
});

test("the pin is where you are, or where the building is", () => {
  const pin = (zone: ZoneId) => {
    const [x, y] = placeOn(zone).spot!;
    return [pageX(x), pageY(y)].map(Math.round);
  };
  expect(pin("gusset")).toEqual([136, 608]);
  expect(pin("gusset-healing")).toEqual([136, 608]);
  expect(pin("pinhole")).toEqual([112, 241]);
});

test("the caption names the place, and the town around a building", () => {
  expect(placeOn("fold1").caption).toBe("Fold 1");
  expect(placeOn("gusset-loft").caption).toBe("Jar house, Gusset");
  expect(placeOn("flyleaf-bedroom").caption).toBe("Your room, Flyleaf");
  expect(placeOn("waxham-gym").caption).toBe("Hive hall, Waxham");
  expect(spokenMap("gusset-healing")).toBe("Map. You are at Healing house, Gusset.");
});

test("off the map there is no pin", () => {
  for (const zone of [...STAGING, "nowhere"]) expect(placeOn(zone), zone).toEqual(OFF);
  expect(spokenMap("valley")).toBe("Map. This place isn’t on the map.");
});

function openMap(game: Game) {
  game.pressMenu();
  if (game.top?.kind !== "menu") throw new Error("no menu");
  const row = game.top.rows.find(({ label }) => label === "Map")!;
  expect(row.help).toBe("The region and where you are.");
  row.go();
}

test("without the map, the menu says so", () => {
  const game = new Game(true);
  openMap(game);
  expect(game.top?.kind === "say" && game.top.lines()).toEqual(["You have no map yet."]);
});

test("the map opens from the menu, and only B or a tap closes it", () => {
  const game = new Game(true);
  game.world.flags.add("home-map");
  openMap(game);
  const map = game.top;
  expect(map).toMatchObject({ kind: "map", zone: game.at.zone });
  game.pressA();
  game.pressMenu();
  game.pressQuick(0);
  game.hold("down");
  game.hold(null);
  // The second of a double tap on the menu.
  game.tap(80, 72);
  expect(game.top).toBe(map);
  game.pressB();
  expect(game.top?.kind).toBe("menu");

  if (game.top?.kind === "menu") game.top.rows.find(({ label }) => label === "Map")!.go();
  game.tick(400);
  game.tap(80, 72);
  expect(game.top?.kind).toBe("menu");
  // The second of a double tap on the map must not pick what was under it.
  game.tap(120, 10);
  expect(game.screens).toHaveLength(1);
});
