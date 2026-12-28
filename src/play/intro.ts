import type { Game } from "./game";

export type Scene =
  | "professor"
  | "capsule"
  | "creature"
  | "gym"
  | "badge"
  | "league"
  | "you"
  | "bye";
/** A picture that takes the map's place, and when it was put up. */
export type Stage = { scene: Scene; since: number };

/** What a new game tells you before it asks who you are. */
export const BEATS: [Scene, string[][]][] = [
  [
    "professor",
    [
      ["Oh, hello! Welcome to", "the Deckle."],
      ["I’m Professor Linen.", "I study creatures."],
    ],
  ],
  ["capsule", [["See this? It’s a capsule."]]],
  ["creature", [["And this is a creature!", "Say hello, Nibbin."]]],
  [
    "creature",
    [
      ["They live in tall grass, in", "water and deep in caves."],
      ["Catch one, raise it well,", "and it fights beside you."],
    ],
  ],
  [
    "gym",
    [
      ["Many towns have a gym, run", "by a tough trainer."],
      ["Beat the leader and you", "earn that town’s badge."],
    ],
  ],
  [
    "badge",
    [
      ["Each badge teaches your", "team a new trick."],
      ["New tricks open places you", "couldn’t reach before."],
    ],
  ],
  [
    "league",
    [
      ["Win all eight and you can", "climb to the Colophon."],
      ["The Final Four wait there,", "and then the Champion."],
      ["Beat them all and you", "become the Champion."],
    ],
  ],
  ["creature", [["And nobody has met every", "creature yet. You might!"]]],
  ["you", [["Now, what about you?"]]],
];

/** Puts up a picture and tells what goes with it. With `skip`, B or its corner leaves at once. */
export function tell(
  game: Game,
  scene: Scene,
  pages: string[][],
  then: () => void,
  skip?: () => void,
) {
  if (game.stage?.scene !== scene) game.stage = { scene, since: game.clock };
  game.say(pages, then);
  const screen = game.top!;
  Object.assign(screen, { music: "Music Box" });
  if (!skip) return;
  const taps = screen.taps;
  const leave = () => {
    game.close(screen);
    skip();
  };
  Object.assign(screen, {
    b: "Skip",
    back: leave,
    taps: () => [[SKIP, leave], ...taps()],
  });
}

/** Where "Skip" is, from the frame's corner. */
export const SKIP: [number, number, number, number] = [124, 2, 34, 15];

/** The whole story, then `done`. */
export function introduce(game: Game, done: () => void, from = 0) {
  const skip = () => {
    game.stage = { scene: "you", since: game.clock };
    done();
  };
  if (from === BEATS.length) return done();
  const [scene, pages] = BEATS[from];
  tell(game, scene, pages, () => introduce(game, done, from + 1), skip);
}
