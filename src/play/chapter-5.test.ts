import { expect, test } from "vite-plus/test";
import { ahead, canStand, floorAt, keyOf, newWorld, type Dir } from "../map/rules";
import type { Flag } from "../map/story";
import { isLaterAt, signAt, ZONES, type Place } from "../map/zones";
import { ABILITIES, type Game } from "./game";
import { read, TIMES, toSave } from "./save";
import {
  ALL_TRAINERS,
  allowed,
  BUSHES,
  comeTo,
  COMING,
  edging,
  EGG,
  FIGHTER,
  forcing,
  game,
  gets,
  HALL_DOOR,
  losing,
  noWayOn,
  place,
  play,
  reach,
  SAM,
  saving,
  SLOW,
  staysOut,
  stepOn,
  trainerOf,
  walk,
  WON,
  type Spot,
} from "./walkthrough";

/*
 * Chapter 5: Cardstoke and the top of its wall.
 */

edging([
  {
    zone: "cardstoke",
    side: "up",
    to: [
      "cardstoke-angler",
      "cardstoke-aunt",
      "cardstoke-bakery",
      "cardstoke-bargeman",
      "cardstoke-bikes",
      "cardstoke-gym",
      "cardstoke-healing",
      "cardstoke-knockers",
      "cardstoke-lamplighter",
      "cardstoke-lemons",
      "cardstoke-lock-watcher",
      "cardstoke-museum",
      "cardstoke-narrow",
      "cardstoke-shop",
      "cardstoke-wall",
      "fold4",
    ],
    hows: ["biking", "surfing", "walking"],
  },
]);

/** With two badges, and everyone beaten but those in the wrestling hall. */
const TWO = [
  ...WON,
  "badge-1",
  "badge-2",
  ...ALL_TRAINERS.map(({ id }) => id).filter((id) => !id.startsWith("cardstoke")),
];
const GATEHOUSE = place("fold4", 54, 7);
const town = (x: number, y: number) => place("cardstoke", x, y);
const wall = (x: number, y: number) => place("cardstoke-wall", x, y);
const isHere = (one: Game, id: string) => one.world.people.cardstoke.some((who) => who.id === id);

const SHOP = "(the shop opens)";
/** Presses A this way, and gives every page said. A shop is left at once. */
function ask(one: Game, dir: Dir): string[] {
  const said: string[] = [];
  one.dir = dir;
  one.tick(400);
  one.pressA();
  play(one, true, () => {
    if (one.top && one.top.kind !== "say") {
      if (said.at(-1) !== SHOP) said.push(SHOP);
      one.pressB();
    }
    const page = one.top?.kind === "say" ? one.top.lines().join(" ") : "";
    if (page && page !== said.at(-1)) said.push(page);
  });
  return said;
}

test.each([
  "knockers",
  "bargeman",
  "lock-watcher",
  "lemons",
  "angler",
  "lamplighter",
  "narrow",
  "aunt",
])("the %s door goes in, and comes out below itself", (door) => {
  const [x, y] = ZONES.cardstoke.ways[door].at;
  const one = game([...TWO, "rival-bike", "lock-fixed"], { at: town(x, y + 1), dir: "up" });
  stepOn(one, "up");
  expect(one.at.zone).toBe(`cardstoke-${door}`);
  one.tick(400);
  stepOn(one, "down");
  expect(keyOf(one.at)).toBe(keyOf(town(x, y + 1)));
});

test("Tam rides up once, as you first come in from Fold 4", () => {
  const one = game(TWO, { at: GATEHOUSE, dir: "up" });
  expect(isHere(one, "rival")).toBe(true);
  walk(one, town(23, 44));
  one.tick(20);
  expect([keyOf(one.at), one.cutscene === null]).toEqual(["cardstoke,23,44", false]);
  const said = new Set<string>();
  const from = one.clock;
  play(one, true, () => {
    if (one.top?.kind === "say") said.add(one.top.lines().join(" "));
  });
  expect([...said]).toEqual([
    "Look what I’ve got! The very last one.",
    "You’re walking? Aw. That’s cute.",
  ]);
  expect([one.world.flags.has("rival-bike"), isHere(one, "rival")]).toEqual([true, false]);
  // Nobody stands in the way, or Tam goes all round the shop.
  expect(one.clock - from).toBeLessThan(12_000);

  walk(one, GATEHOUSE);
  walk(one, town(23, 44));
  one.tick(400);
  stepOn(one, "right");
  one.tick(400);
  expect([keyOf(one.at), one.cutscene, isHere(one, "rival")]).toEqual([
    "cardstoke,24,44",
    null,
    false,
  ]);
});

test(
  "on foot you get all over Cardstoke and round its wall, rest, and go back, and can save anywhere",
  () => {
    const one = game([...TWO, "rival-bike"], { at: GATEHOUSE, dir: "up" });
    one.party = one.party.map((who) => ({ ...who, hp: 1 }));
    const go = (to: Place) => {
      walk(one, to);
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(to), null]);
      expect(read(toSave(one)).repairs).toEqual([]);
    };
    go(town(23, 44));
    // Up the south steps, once round past the corner towers, and down the north ones.
    for (const at of [wall(27, 46), wall(2, 46), wall(2, 1), wall(45, 1), wall(45, 46)]) go(at);
    go(wall(28, 46));
    go(town(28, 44));
    go(town(19, 4));
    go(wall(19, 1));
    go(town(20, 4));
    // The museum's door, beside the lock, and past the brass tube.
    for (const at of [town(9, 14), town(32, 20), town(43, 5)]) go(at);
    go(place("cardstoke-shop", 3, 7));
    go(place("cardstoke-healing", 4, 5));
    expect(ask(one, "up")).toContain("All better. Take the steps slowly today.");
    expect(one.party[0].hp).toBeGreaterThan(1);
    expect(keyOf(one.safe)).toBe("cardstoke-healing,4,5");
    go(GATEHOUSE);
  },
  SLOW,
);

test.each([
  ["the north gate", 23, 3],
  ["the north gate", 24, 3],
  ["the house above another", 41, 38],
])("%s is shut, and says so, at %d,%d", (_, x, y) => {
  const one = game([...TWO, "rival-bike"], { at: town(23, 44), dir: "up" });
  walk(one, town(x, y + 1));
  expect(ask(one, "up")).toEqual(signAt(town(x, y))!.says.map((page) => page.join(" ")));
  expect(keyOf(one.at)).toBe(keyOf(town(x, y + 1)));
});

test("the ground changes only where the picture does", () => {
  for (const { after, tiles = [] } of ZONES.cardstoke.later) {
    const isLater = isLaterAt(ZONES.cardstoke, new Set([after]));
    for (const [, x, y, w, h] of tiles)
      for (let i = 0; i < w * h; i++) {
        const at = [x + (i % w), y + Math.floor(i / w)] as const;
        expect(isLater(...at), at.join()).toBe(true);
      }
  }
});

test("with the rod, you can fish in the canal", () => {
  // On the west bank of the canal.
  const from = town(7, 32);
  expect(ZONES.cardstoke.rows[from.y][from.x + 1]).toBe("~");
  const one = game([...TWO, "rival-bike"], { at: from, dir: "right" });
  one.tick(10);
  expect(one.a).toBe("");
  one.world.flags.add("rod");
  one.tick(10);
  expect(one.a).toBe("Fish");
});

// The stuck canal.

const LOCK_SAM: Spot = { at: town(32, 20), dir: "right" };
const PHOTO: Spot = { at: place("cardstoke-museum", 7, 2), dir: "up" };
const JUNE: Spot = { at: place("cardstoke-museum", 8, 9), dir: "right" };
const JERRY: Spot = { at: place("cardstoke-bikes", 8, 5), dir: "up" };
const BILL: Spot = { at: place("cardstoke-bakery", 3, 5), dir: "up" };
const SIGN: Spot = { at: town(22, 40), dir: "up" };
const HOIST: Spot = { at: town(37, 34), dir: "up" };
/** In front of each guard. */
const GUARDS = {
  "north-west": { at: wall(2, 2), dir: "left" },
  "north-east": { at: wall(45, 2), dir: "right" },
  "south-west": { at: wall(2, 46), dir: "left" },
  "south-east": { at: wall(45, 46), dir: "right" },
} satisfies Record<string, Spot>;
type Guard = keyof typeof GUARDS;
const ALL_GUARDS = Object.keys(GUARDS) as Guard[];

/** Every page, as `script.md` and the spec have it. Written out again, so a wrong one can't pass. */
const SAYS = {
  sam: [
    "Oh! Hello. Sorry. I can’t shake hands.",
    "The wheels broke. If I let go, whoosh.",
    "It’ll take weeks for the new ones.",
  ],
  samLinks: ["Wait... the photo! The bike shop’s sign!"],
  oneWheel: ["Oh, that fits! Where did you find it?", "Could there be another one around here?"],
  bothWheels: [
    "Turn... turn... there!",
    "I can let go! I can’t feel my arms.",
    "Come to the hall. I’ll be gentle.",
  ],
  photo: ["An old photo of the canal lock. Two big", "iron wheels, and a crowd looking proud."],
  photoLinks: ["Those are the lock’s wheels!", "And one looks just like the bike shop’s sign."],
  june: [
    "Welcome to the Pressing House.",
    "Do read the history, and look at the photos.",
    "They’re on the back wall. There’s more upstairs.",
  ],
  junePress: [
    "It’s gone! The press! The whole thing!",
    "I stepped out for bread, came back to bare floor.",
    "I never heard a sound.",
  ],
  cake: [
    "Shh! Walk softly. This is only a...",
    "...a cake.",
    "A very heavy cake. Please don’t knock.",
    "You looked at the cake! Nobody looks at the cake.",
    "Tiptoe! With the cake!",
    "...WAS THAT LOUD?",
  ],
  dents: ["Four dents in the floor."],
  juneAfter: [
    "That was opening day. Nothing was wasted",
    "in Cardstoke back then.",
    "When the lock got new wheels, folk found",
    "jobs for the old ones. Waste good iron? Never!",
    "There’s nothing as good as iron.",
    "Do read the history, and look at the photos.",
    "They’re on the back wall. There’s more upstairs.",
  ],
  sign: ["A big old iron wheel, swallowed by ivy."],
  signTaken: [
    "It’s the wheel from the photo!",
    "You cut the ivy away.",
    "You took the iron wheel. It’s heavier than it looks.",
  ],
  signGone: ["No sign now. Just a round, clean patch of wall."],
  hoist: ["The sack hoist. No barges, so no flour."],
  hoistTaken: [
    "That’s a lock wheel on the sack hoist!",
    "You unhook the wheel. The sack sways, but stays put.",
  ],
  hoistGone: ["No wheel, no hoist. The sack looks relieved."],
  jerry: [
    "I’d love to sell you a bike. I would!",
    "But the parts are sat on a barge.",
    "Canal’s backed up. Nothing gets unloaded.",
  ],
  jerryAgain: ["Still no parts. Ask me about wheels,", "and I’ve only got the one on my sign."],
  jerryAfter: ["My sign? A LOCK wheel? Well, I never.", "Take it. Sam needs it more than I do."],
  jerryTwo: ["The photo had two?"],
  jerryGives: [
    "The parts are here! And this one’s yours.",
    "No, put that away. You fixed the canal.",
    "You got a bike of your own! Press Bike outdoors to ride.",
  ],
  jerryDone: ["How’s the bike? Mind the cobbles. And the canal."],
  bill: [
    "Do me a favor? The guards are hungry",
    "and my knees won’t do the steps.",
    "Take my bike. Bring it back for a prize!",
    "Four guards up there, one in each corner tower.",
    "You got Bill’s bike, and a bag of warm buns.",
    "Press Bike outdoors to ride. It only goes in Cardstoke.",
  ],
  billAfter: [
    "That was Grandad’s. Nobody told me it was a LOCK wheel!",
    "No flour to lift anyway. Take it!",
  ],
  // By how many guards have theirs.
  billReminds: ["Four guards", "Three guards", "Two guards", "One guard"].map((left) => [
    `${left} left to find. Look in the corner towers.`,
    SHOP,
  ]),
  billPays: ["You’re a treasure. Here, for your trouble.", "You got Loaf of Bread × 3."],
  billSells: ["Fresh bread! One loaf feeds a whole team.", SHOP],
  billFlour: ["Flour! Sacks and sacks. My knees are thrilled.", SHOP],
  buns: ["Buns! Still warm. Tell the baker thanks."],
  guards: {
    "north-west": ["Nobody has ever attacked us. We’re very proud."],
    "north-east": ["You can see the lock from here. It doesn’t help."],
    "south-west": ["No running on the wall. Oh, go on. A little."],
    "south-east": ["Buns used to come up at noon. I still look."],
  },
  northEastFixed: ["I saw you fix the lock from up here. Nice turning."],
  southEastFed: ["Buns at noon again. You’ve made a guard very happy."],
};

const has = (one: Game, ...flags: Flag[]) => flags.every((flag) => one.world.flags.has(flag));
const bread = (one: Game) => one.bag.get("bread") ?? 0;
const start = (...flags: Flag[]) =>
  game([...TWO, "rival-bike", ...flags], { at: town(23, 44), dir: "up" });

/** Saves and opens the save, which has to be whole, and goes on from there. */
function reopen(one: Game) {
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(one))));
  expect(repairs).toEqual([]);
  expect([...state.world.flags].sort()).toEqual([...one.world.flags].sort());
  expect(state.bag).toEqual(one.bag);
  one.load(state);
}
/** Goes there, presses A, and goes on from a save. */
function visit(one: Game, { at, dir }: Spot): string[] {
  one.moveTo(at);
  const said = ask(one, dir);
  expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(at), null]);
  reopen(one);
  return said;
}
const visitGuard = (one: Game, guard: Guard) => visit(one, GUARDS[guard]);
/** What a guard says when they take no buns. */
const usual = (one: Game, guard: Guard) =>
  guard === "north-east" && has(one, "lock-fixed")
    ? SAYS.northEastFixed
    : guard === "south-east" && (has(one, "buns-south-east") || has(one, "buns-given"))
      ? SAYS.southEastFed
      : SAYS.guards[guard];
/** Gives all four their buns. */
function deliver(one: Game) {
  for (const guard of ALL_GUARDS) expect(visitGuard(one, guard), guard).toEqual(SAYS.buns);
}

/** Gives Sam both wheels, so the lock is mended and Sam can go. */
function fix(one: Game) {
  expect(isHere(one, "sam")).toBe(true);
  expect(visit(one, LOCK_SAM)).toEqual(SAYS.bothWheels);
  expect([has(one, "lock-fixed"), isHere(one, "sam")]).toEqual([true, false]);
  // Nobody is there to say it twice.
  expect(visit(one, LOCK_SAM)).toEqual([]);
}
function getBike(one: Game) {
  expect(has(one, "bike")).toBe(false);
  expect(visit(one, JERRY)).toEqual(SAYS.jerryGives);
  expect(has(one, "bike")).toBe(true);
  expect(visit(one, JERRY)).toEqual(SAYS.jerryDone);
}
/** Back to the bakery with the buns given. */
function getBread(one: Game) {
  const had = bread(one);
  expect(visit(one, BILL)).toEqual(SAYS.billPays);
  expect([bread(one), has(one, "bike-back", "buns-paid")]).toEqual([had + 3, true]);
  expect(one.rides).toBe(has(one, "bike"));
  const after = has(one, "lock-fixed")
    ? SAYS.billFlour
    : has(one, "wheel-bakery")
      ? [...SAYS.billAfter, SHOP]
      : SAYS.billSells;
  expect(visit(one, BILL)).toEqual(after);
  expect(bread(one)).toBe(had + 3);
}

const orders = <T>(all: T[]): T[][] =>
  all.length
    ? all.flatMap((one, i) => orders(all.toSpliced(i, 1)).map((rest) => [one, ...rest]))
    : [[]];
const ORDERS = orders(["Sam", "photo", "Jerry", "Bill"]).flatMap((order) =>
  ["done", "skipped"].map((run) => ({ order, run, name: order.join(", ") })),
);

test("there are 24 orders, with the bun run and without", () => {
  expect(new Set(ORDERS.map(({ name, run }) => name + run)).size).toBe(48);
});

test.each(ORDERS)("$name, with the bun run $run: the canal is mended", ({ order, run }) => {
  const one = start();
  const knows = () => has(one, "heard-sam", "seen-photo");
  /** Both wheels come at the first press after knowing, and never before. */
  const press = () => {
    const taken = has(one, "wheel-shop");
    const want = (gone: string[], now: string[], not: string[]) =>
      taken ? gone : knows() ? now : not;
    expect(visit(one, SIGN)).toEqual(want(SAYS.signGone, SAYS.signTaken, SAYS.sign));
    expect(visit(one, HOIST)).toEqual(want(SAYS.hoistGone, SAYS.hoistTaken, SAYS.hoist));
    for (const wheel of ["wheel-shop", "wheel-bakery"] as const)
      expect(has(one, wheel), wheel).toBe(knows());
  };
  press();
  for (const who of order) {
    if (who === "Sam")
      expect(visit(one, LOCK_SAM)).toEqual(
        has(one, "seen-photo") ? [...SAYS.sam, ...SAYS.samLinks] : SAYS.sam,
      );
    else if (who === "photo") {
      expect(visit(one, JUNE)).toEqual(SAYS.june);
      expect(visit(one, PHOTO)).toEqual(has(one, "heard-sam") ? SAYS.photoLinks : SAYS.photo);
      expect(visit(one, JUNE)).toEqual(SAYS.juneAfter);
    } else if (who === "Jerry") {
      expect(visit(one, JERRY)).toEqual(knows() ? SAYS.jerryAfter : SAYS.jerry);
      expect(visit(one, JERRY)).toEqual(knows() ? SAYS.jerryAfter : SAYS.jerryAgain);
    } else {
      const after = knows() ? SAYS.billAfter : [];
      expect(visit(one, BILL)).toEqual([...after, ...SAYS.bill]);
      expect(visit(one, BILL)).toEqual([...after, ...SAYS.billReminds[0]]);
      if (run === "done") {
        deliver(one);
        getBread(one);
      }
    }
    press();
  }
  fix(one);
  press();
  getBike(one);
  expect(visit(one, BILL)).toEqual(run === "done" ? SAYS.billFlour : SAYS.billReminds[0]);
  expect(bread(one)).toBe(run === "done" ? 3 : 0);
});

test("with only the sign’s wheel, Sam and Jerry ask for one more", () => {
  const one = start("heard-sam", "seen-photo");
  expect(visit(one, { ...SIGN, at: town(24, 40) })).toEqual(SAYS.signTaken);
  expect([has(one, "wheel-shop"), has(one, "wheel-bakery")]).toEqual([true, false]);
  expect(visit(one, SIGN)).toEqual(SAYS.signGone);
  expect(visit(one, LOCK_SAM)).toEqual(SAYS.oneWheel);
  expect(has(one, "lock-fixed")).toBe(false);
  expect(visit(one, JERRY)).toEqual([...SAYS.jerryAfter, ...SAYS.jerryTwo]);
  expect(visit(one, BILL)).toEqual(SAYS.bill);
  expect(visit(one, HOIST)).toEqual(SAYS.hoistTaken);
  expect(visit(one, JERRY)).toEqual(SAYS.jerryAfter);
  fix(one);
  getBike(one);
});

test("with only the hoist’s wheel, Sam asks for one more, and Jerry doesn’t know yet", () => {
  const one = start("heard-sam", "seen-photo");
  expect(visit(one, HOIST)).toEqual(SAYS.hoistTaken);
  expect([has(one, "wheel-shop"), has(one, "wheel-bakery")]).toEqual([false, true]);
  expect(visit(one, LOCK_SAM)).toEqual(SAYS.oneWheel);
  expect(has(one, "lock-fixed")).toBe(false);
  expect(visit(one, JERRY)).toEqual(SAYS.jerry);
  expect(visit(one, JERRY)).toEqual(SAYS.jerryAgain);
  expect(visit(one, BILL)).toEqual([...SAYS.billAfter, ...SAYS.bill]);
  expect(visit(one, SIGN)).toEqual(SAYS.signTaken);
  expect(visit(one, JERRY)).toEqual(SAYS.jerryAfter);
  fix(one);
  getBike(one);
});

const WHEELS: Flag[] = ["heard-sam", "seen-photo", "wheel-shop", "wheel-bakery"];
const BEFORE: { when: string; flags: Flag[] }[] = [
  { when: "at first", flags: [] },
  { when: "with the wheels gone", flags: WHEELS },
  { when: "after the lock", flags: [...WHEELS, "lock-fixed"] },
  { when: "with a bike of your own", flags: [...WHEELS, "lock-fixed", "bike"] },
];
const ROUNDS = orders(ALL_GUARDS);
test.each(
  BEFORE.flatMap((row) => ROUNDS.map((round) => ({ ...row, round, name: round.join(", ") }))),
)("the bun run begun $when, to $name, can be saved at every part", ({ flags, round }) => {
  const one = start(...flags);
  const gone = has(one, "wheel-bakery") && !has(one, "lock-fixed") ? SAYS.billAfter : [];
  for (const guard of round) expect(visitGuard(one, guard), guard).toEqual(usual(one, guard));
  expect(visit(one, BILL)).toEqual([...gone, ...SAYS.bill]);
  expect(visit(one, BILL)).toEqual([...gone, ...SAYS.billReminds[0]]);
  // Out, onto the bike, and up the south steps.
  one.moveTo(town(27, 44));
  one.tick(400);
  one.pressQuick(0);
  expect(one.biking).toBe(true);
  reopen(one);
  stepOn(one, "down");
  one.tick(400);
  expect([one.at.zone, one.biking]).toEqual(["cardstoke-wall", true]);
  reopen(one);
  expect(one.biking).toBe(true);

  for (const [i, guard] of round.entries()) {
    expect(visitGuard(one, guard), guard).toEqual(SAYS.buns);
    expect(has(one, "buns-given")).toBe(i === 3);
    // Once is enough.
    expect(visitGuard(one, guard), guard).toEqual(usual(one, guard));
    if (i < 3) expect(visit(one, BILL)).toEqual([...gone, ...SAYS.billReminds[i + 1]]);
  }
  getBread(one);
  for (const guard of round) expect(visitGuard(one, guard), guard).toEqual(usual(one, guard));
});

test("a save from when one guard was enough finds four to go, or is paid if the buns were given", () => {
  const halfway = start("bike-lent");
  expect(visit(halfway, BILL)).toEqual(SAYS.billReminds[0]);
  deliver(halfway);
  getBread(halfway);

  const given = start("bike-lent", "buns-given");
  for (const guard of ALL_GUARDS)
    expect(visitGuard(given, guard), guard).toEqual(usual(given, guard));
  getBread(given);
});

test("the guards stand still, clear of the walk round the wall", () => {
  const one = start();
  one.moveTo(wall(27, 46));
  const where = () => one.world.people["cardstoke-wall"].map(({ at }) => at.join());
  const before = where();
  for (let t = 0; t < 60_000; t += 20) one.tick(20);
  expect(where()).toEqual(before);
  expect(before).toEqual(["1,2", "46,2", "1,46", "46,46"]);
});

test.each([
  ["given and not brought back", true],
  ["never given", false],
])("buns %s stop nothing, and the run can still end", (_, given) => {
  const one = start("heard-sam", "seen-photo");
  expect(visit(one, BILL)).toEqual(SAYS.bill);
  if (given) deliver(one);
  expect(visit(one, SIGN)).toEqual(SAYS.signTaken);
  expect(visit(one, HOIST)).toEqual(SAYS.hoistTaken);
  fix(one);
  getBike(one);
  if (!given) {
    expect(visit(one, BILL)).toEqual(SAYS.billReminds[0]);
    deliver(one);
  }
  getBread(one);
});

const FIXED: Flag[] = ["rival-bike", ...WHEELS, "lock-fixed"];
test.each([
  { name: "stuck", flags: ["rival-bike"] as Flag[] },
  { name: "mended", flags: FIXED },
])(
  "with the canal $name, nobody is shut in or out, with the badges or with everything",
  ({ flags }) => {
    const goals = [PHOTO.at, JERRY.at, BILL.at, LOCK_SAM.at, GATEHOUSE];
    for (const can of [allowed(TWO), ABILITIES])
      expect(noWayOn(reach([...TWO, ...flags], "day", can), goals, goals)).toEqual([]);
  },
  SLOW,
);

test("the barges move once the lock is mended", () => {
  // Left, top, width, height, from the spec.
  const tiles = (all: number[][]) =>
    all.flatMap(([x, y, w, h]) =>
      Array.from({ length: w * h }, (_, i) => town(x + (i % w), y + Math.floor(i / w))),
    );
  const old = tiles([
    [36, 4, 1, 5],
    [37, 5, 1, 5],
    [36, 12, 1, 4],
    [12, 24, 5, 1],
    [30, 25, 5, 1],
    [9, 38, 1, 4],
  ]);
  const now = tiles([
    [37, 5, 1, 5],
    [12, 26, 5, 1],
    [28, 26, 5, 1],
    [29, 23, 5, 1],
    [10, 38, 1, 4],
    [10, 29, 1, 4],
  ]);
  const isNow = new Set(now.map(keyOf));
  const [before, after] = [[], FIXED].map((flags) =>
    newWorld({ flags: new Set(flags), when: "day" }),
  );
  for (const at of old) {
    expect(floorAt(before, at), keyOf(at)).toBe("H");
    expect(floorAt(after, at), keyOf(at)).toBe(isNow.has(keyOf(at)) ? "H" : "~");
  }
  for (const at of now) expect(floorAt(after, at), keyOf(at)).toBe("H");
});

test(
  "on foot, from the south gate to a bike of your own",
  () => {
    const one = start();
    const go = ({ at, dir }: Spot) => {
      walk(one, at);
      expect(keyOf(one.at)).toBe(keyOf(at));
      return ask(one, dir);
    };
    expect(go(JERRY)).toEqual(SAYS.jerry);
    expect(go(LOCK_SAM)).toEqual(SAYS.sam);
    expect(go(PHOTO)).toEqual(SAYS.photoLinks);
    expect(go(SIGN)).toEqual(SAYS.signTaken);
    expect(go(HOIST)).toEqual(SAYS.hoistTaken);
    expect(go(LOCK_SAM)).toEqual(SAYS.bothWheels);
    expect(isHere(one, "sam")).toBe(false);
    expect(go(JERRY)).toEqual(SAYS.jerryGives);
    walk(one, town(23, 40));
    one.tick(400);
    one.pressQuick(0);
    expect(one.biking).toBe(true);
    expect(read(toSave(one)).repairs).toEqual([]);
  },
  SLOW,
);

// The wrestling hall.

const inHall = (x: number, y: number) => place("cardstoke-gym", x, y);
const HALL_FLAGS: Flag[] = [...WON, "badge-1", "badge-2", ...FIXED];
const SAM_WON = "cardstoke-sam" as string as Flag;
const SAM_AFTER = ["There’s a boulder outside the south gate. Be gentle."];

losing(5, place("cardstoke-healing", 4, 5));
forcing(5);
saving([
  { name: "beating Sam", flags: HALL_FLAGS, from: SAM, done: ["badge-3"] },
  {
    name: "a beaten Sam, with no badge",
    flags: [...HALL_FLAGS, SAM_WON],
    from: SAM,
    done: ["badge-3"],
  },
]);

test.each(COMING)(
  "the wrestling hall is shut until the lock is mended, $how $from, whatever you can do",
  ({ how, from }) => {
    const begin = (flags: Flag[]) =>
      comeTo(town(23, 15), [...WON, "badge-1", "badge-2", "rival-bike", ...flags], how, from);
    // Even with both wheels, until Sam has them.
    for (const flags of [[], WHEELS]) {
      staysOut(begin(flags));
      const one = begin(flags);
      for (let t = 0; t < 2000 && !one.cutscene; t += 10) one.tick(10);
      one.hold(null);
      const said = new Set<string>();
      play(one, true, () => {
        if (one.top?.kind === "say") said.add(one.top.lines().join(" "));
      });
      expect([...said]).toEqual(["The wrestling hall is shut. “Holding the lock. Sorry.”"]);
    }
    const one = begin([...WHEELS, "lock-fixed"]);
    for (let t = 0; t < 2000 && one.at.zone === "cardstoke"; t += 10) one.tick(10);
    expect(keyOf(one.at)).toBe(keyOf(HALL_DOOR));
  },
  SLOW,
);

test("only mats are watched, and there is a way between the two you can miss", () => {
  const seen = (name: string) => trainerOf(`cardstoke-gym-${name}`).seen;
  const mats = {
    marta: [7, 8, 9, 10].map((x) => inHall(x, 18)),
    nils: [1, 2, 3, 4].map((x) => inHall(x, 11)),
    piet: [11, 12, 13, 14].map((x) => inHall(x, 11)),
  };
  for (const [name, tiles] of Object.entries(mats)) {
    expect(seen(name).map(keyOf).sort(), name).toEqual(tiles.map(keyOf).sort());
    for (const { x, y } of tiles) expect(ZONES["cardstoke-gym"].rows[y][x], name).toBe("x");
  }
  for (const when of TIMES)
    expect(
      gets(reach(HALL_FLAGS, when, allowed(TWO)), SAM.at, [...seen("nils"), ...seen("piet")]),
    ).toBe(true);
});

test("a beaten Sam with no badge gives it once, even to someone who can’t battle", () => {
  const one = game([...HALL_FLAGS, SAM_WON], SAM);
  one.party = [EGG, { ...FIGHTER, hp: 0 }];
  ask(one, "up");
  expect([one.gyms, [...one.abilities]]).toEqual([3, ["light", "cut", "push"]]);
  const after = [...one.world.flags];
  expect(ask(one, "up")).toEqual(SAM_AFTER);
  expect([one.gyms, [...one.world.flags]]).toEqual([3, after]);
});

test("someone with nobody who can battle walks through the hall and gets nothing", () => {
  const one = game(HALL_FLAGS, { at: HALL_DOOR, dir: "up" });
  one.party = [EGG, { ...FIGHTER, hp: 0 }];
  walk(one, SAM.at);
  expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(SAM.at), null]);
  expect(ask(one, "up")).toEqual(["Oh no. Your team’s worn out. Rest first. Please."]);
  expect([one.gyms, one.can("push"), [...one.world.flags]]).toEqual([2, false, HALL_FLAGS]);
  walk(one, town(23, 15));
  expect(keyOf(one.at)).toBe(keyOf(town(23, 15)));
});

// The Shushers outside the wrestling hall.

const TRIO = ["press-cart", "shusher-two", "shusher-one"];
const CAKE_FLAGS: Flag[] = [...FIXED, "badge-3"];
const MARKET = town(23, 33);
const BELOW_HALL: Spot = { at: town(23, 15), dir: "down" };
const theirs = (one: Game) => TRIO.filter((id) => isHere(one, id));
/** Plays the scene, and gives its pages. Each of the three goes a tile at a time, and never onto anyone. */
function playHeist(one: Game): string[] {
  const said: string[] = [];
  const last = new Map<string, readonly [number, number]>();
  const hero = keyOf(one.at);
  play(one, true, () => {
    expect(keyOf(one.at)).toBe(hero);
    const taken = one.world.people.cardstoke.map(({ at }) => at.join());
    expect(new Set(taken).size).toBe(taken.length);
    const page = one.top?.kind === "say" ? one.top.lines().join(" ") : "";
    if (page && page !== said.at(-1)) said.push(page);
    for (const { id, at } of one.world.people.cardstoke) {
      if (!TRIO.includes(id)) continue;
      const [x, y] = last.get(id) ?? at;
      expect(Math.abs(at[0] - x) + Math.abs(at[1] - y), id).toBeLessThanOrEqual(1);
      expect(at, id).not.toEqual([one.at.x, one.at.y]);
      last.set(id, [at[0], at[1]]);
    }
  });
  // Still in a line where they leave, and the last one is out of sight of the hero.
  expect(TRIO.map((id) => last.get(id))).toEqual([
    [26, 32],
    [26, 31],
    [26, 30],
  ]);
  expect([has(one, "press-gone"), theirs(one)]).toEqual([true, []]);
  return said;
}

test("with badge 3, coming out of the hall meets the Shushers, once", () => {
  const one = game([...TWO, ...CAKE_FLAGS], { at: HALL_DOOR, dir: "down" });
  const inAndOut = () => {
    if (one.at.zone === "cardstoke") walk(one, HALL_DOOR);
    walk(one, BELOW_HALL.at);
    // The fade ends first.
    one.tick(1000);
    expect(keyOf(one.at)).toBe(keyOf(BELOW_HALL.at));
  };
  inAndOut();
  expect([one.cutscene === null, has(one, "press-gone"), theirs(one)]).toEqual([
    false,
    false,
    TRIO,
  ]);
  expect(playHeist(one)).toEqual(SAYS.cake);

  for (const again of [() => {}, () => reopen(one)]) {
    again();
    inAndOut();
    expect([one.cutscene, theirs(one)]).toEqual([null, []]);
  }
});

test.each(COMING)("the Shushers meet you below the hall’s door, $how $from", ({ how, from }) => {
  const one = comeTo(BELOW_HALL.at, [...HALL_FLAGS, "badge-3"], how, from);
  one.hold(null);
  one.tick(20);
  expect([one.cutscene === null, one.biking]).toEqual([false, how === "biking"]);
  expect(playHeist(one)).toEqual(SAYS.cake);
});

test("the waiting Shushers leave a way past, from the museum to the hall", () => {
  const one = game([...TWO, ...CAKE_FLAGS], { at: town(9, 14), dir: "down" });
  walk(one, BELOW_HALL.at);
  one.tick(20);
  expect([keyOf(one.at), one.cutscene === null]).toEqual([keyOf(BELOW_HALL.at), false]);
  expect(playHeist(one)).toEqual(SAYS.cake);
});

test("without badge 3, no Shushers are outside the hall and nothing starts", () => {
  const one = game([...TWO, ...FIXED], { at: HALL_DOOR, dir: "down" });
  walk(one, BELOW_HALL.at);
  one.tick(1000);
  expect([keyOf(one.at), one.cutscene, theirs(one)]).toEqual([keyOf(BELOW_HALL.at), null, []]);
});

test("with badge 3, crossing the market starts nothing", () => {
  const one = game([...TWO, ...CAKE_FLAGS], { at: town(23, 44), dir: "up" });
  for (const at of [MARKET, town(15, 34), town(32, 34), town(23, 27)]) {
    walk(one, at);
    one.tick(400);
    expect([keyOf(one.at), one.cutscene, theirs(one)]).toEqual([keyOf(at), null, TRIO]);
  }
});

test("June and the empty spot, before the Shushers and after", () => {
  const press: Spot = { at: place("cardstoke-museum", 5, 5), dir: "up" };
  const spot = ahead(press.at, press.dir);
  const label = (one: Game) => {
    Object.assign(one, press);
    one.tick(10);
    return one.a;
  };
  const before = start(...CAKE_FLAGS);
  expect(visit(before, JUNE)).toEqual(SAYS.juneAfter);
  expect(visit(before, press)).toEqual([]);
  expect([label(before), canStand(before.world, spot)]).toEqual(["", false]);

  const after = start(...CAKE_FLAGS, "press-gone");
  expect(visit(after, JUNE)).toEqual(SAYS.junePress);
  expect(visit(after, press)).toEqual(SAYS.dents);
  expect([label(after), canStand(after.world, spot)]).toEqual(["Read", true]);
});

const BOULDER = place("fold4", 48, 7);
const HOLE = place("fold4", 47, 7);
const BY_BOULDER: Spot = { at: place("fold4", 49, 7), dir: "left" };
const bouldersIn = (one: Game) =>
  one.world.boulders.filter(({ zone }) => zone === "fold4").map(keyOf);
/** Pushes left, for one push at most. */
function lean(one: Game) {
  one.hold("left");
  one.tick(200);
  one.hold(null);
  one.tick(1500);
}

test("without Push the boulder on Fold 4 stays put", () => {
  const one = game(TWO, BY_BOULDER);
  lean(one);
  expect([keyOf(one.at), bouldersIn(one)]).toEqual([keyOf(BY_BOULDER.at), [keyOf(BOULDER)]]);
  expect(canStand(one.world, HOLE)).toBe(false);
});

test(
  "on foot, from below the bushes with two badges to Push, and what is behind the boulder",
  () => {
    const one = game(TWO, { at: BUSHES, dir: "up" });
    /** Walks there, and plays whatever stops you on the way. */
    const get = (at: Place) => {
      for (let i = 0; i < 9; i++) {
        walk(one, at);
        one.tick(400);
        if (!one.cutscene) break;
        play(one, true);
      }
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(at), null]);
    };
    /** Walks there and presses A, and goes on from a save. */
    const go = ({ at, dir }: Spot) => {
      get(at);
      return visit(one, { at, dir });
    };
    expect(canStand(one.world, ahead(BUSHES, "up"))).toBe(false);
    go({ at: BUSHES, dir: "up" });
    expect(canStand(one.world, ahead(BUSHES, "up"))).toBe(true);

    get(town(23, 44));
    expect(has(one, "rival-bike")).toBe(true);
    reopen(one);
    expect(go(LOCK_SAM)).toEqual(SAYS.sam);
    expect(go(PHOTO)).toEqual(SAYS.photoLinks);
    expect(go(SIGN)).toEqual(SAYS.signTaken);
    expect(go(HOIST)).toEqual(SAYS.hoistTaken);
    get(LOCK_SAM.at);
    fix(one);
    get(JERRY.at);
    getBike(one);

    expect(go(BILL)).toEqual(SAYS.bill);
    for (const guard of ALL_GUARDS) expect(go(GUARDS[guard]), guard).toEqual(SAYS.buns);
    get(BILL.at);
    getBread(one);
    expect(bread(one)).toBe(3);

    // Sam sees you come, so the battle is over by the time you can press A.
    expect(go(SAM)).toEqual(SAM_AFTER);
    expect(has(one, "badge-3", SAM_WON)).toBe(true);
    expect([one.gyms, [...one.abilities].sort()]).toEqual([3, ["cut", "light", "push"]]);

    expect(has(one, "press-gone")).toBe(false);
    get(BELOW_HALL.at);
    expect(has(one, "press-gone")).toBe(true);
    get(BY_BOULDER.at);
    expect(bouldersIn(one)).toEqual([keyOf(BOULDER)]);
    lean(one);
    expect([keyOf(one.at), bouldersIn(one)]).toEqual([keyOf(BOULDER), []]);
    // The hole stays filled in a save.
    reopen(one);
    expect([bouldersIn(one), canStand(one.world, HOLE)]).toEqual([[], true]);
    go({ at: place("fold4", 46, 7), dir: "left" });
    expect(one.bag.get("whetstone")).toBe(1);
  },
  SLOW,
);
