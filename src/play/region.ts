import { ZONES, type Spot, type ZoneId } from "../map/zones";

/*
 * The region map: where each place is on it. The drawing is in `RegionMap.svelte`. Spots are in
 * blocks, which `pageX` and `pageY` put on its 600 by 1100 page.
 */
export const pageX = (x: number) => (x + 0.5) * 22 + 4;
export const pageY = (y: number) => (y - 11) * 21.5 + 60;

const GUSSET: Spot = [5.5, 36.5];
const PINHOLE: Spot = [4.4, 19.4];
/** Every outdoor and cave zone but the staging ones. Indoor zones take the place they open onto. */
const PLACES: Partial<Record<ZoneId, Spot>> = {
  flyleaf: [21, 52],
  fold1: [14, 52],
  jotterby: [7, 52],
  fold2: [7, 45],
  gusset: GUSSET,
  kitestring: [10, 36.3],
  kitestring2: GUSSET,
  kitestring3: GUSSET,
  lake: [16, 41.5],
  fold3: [4.4, 29],
  pinhole: PINHOLE,
  pinholedark: PINHOLE,
  waxham: [10.5, 16.5],
  pulpwood: [12, 26],
  fold4: [17, 31.5],
};

/** Where a zone is on the map, and the words under it. No `spot` means it is off the map. */
export function placeOn(zone: ZoneId): { place?: ZoneId; spot?: Spot; caption: string } {
  // A set takes in what is added while it is walked, so this is breadth first and visits each once.
  const found = new Set([zone]);
  for (const place of found) {
    const spot = PLACES[place];
    if (spot) {
      const names = place === zone ? [zone] : [zone, place];
      return { place, spot, caption: names.map((id) => ZONES[id].name).join(", ") };
    }
    for (const { to } of Object.values(ZONES[place]?.ways ?? {}))
      if (to) found.add(to.split("/")[0]);
  }
  return { caption: "This place isn’t on the map." };
}

/** What a screen reader says for the map. */
export function spokenMap(zone: ZoneId) {
  const { spot, caption } = placeOn(zone);
  return spot ? `Map. You are at ${caption}.` : `Map. ${caption}`;
}
