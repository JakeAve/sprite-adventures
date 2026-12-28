import type { Step } from "../story";
import type { ZoneFile } from "../zones";

const BADGE: Step[] = [
  {
    do: "say",
    says: [
      ["Oh, well done! You lit up", "the whole room, {name}."],
      ["Take the Jarlight Badge. The", "bugs in it never go out."],
    ],
  },
  { do: "badge", flag: "badge-1" },
];
const DISC: Step[] = [
  { do: "say", says: [["And a Rolling Pin Disc. I sat", "on it in the dark. Twice."]] },
  { do: "give", item: "rolling-pin-disc", flag: "gym-1-disc" },
];

/**
 * The jar house, floor 2, where Glim is. The bugs keep this one bright.
 *
 * Keep the tiles beside Glim, and the one below the tile in front, solid: a leader sees four tiles
 * ahead.
 */
export default {
  name: "Jar house",
  kind: "inside",
  room: "gym",
  grid: `
##a##########a##
################
#y.l.yb.by.l..y#
#..............#
#...xxtttxx....#
#...xx...xx....#
#.d............#
################`,
  ways: { stairs: { at: [2, 6], to: "gusset-gym/stairs", front: [3, 6] } },
  people: {
    glim: {
      at: [7, 2],
      who: "jar-keeper",
      dir: "down",
      // In the lab in Flyleaf until then.
      if: { any: ["packet-given", "badge-1"] },
      // Only for someone with nobody who can battle.
      says: [["Your team can’t battle now.", "Rest first, then come back."]],
      talks: [
        // An odd save can have beaten Glim and still lack either.
        { if: { not: ["badge-1", "gym-1-disc"] }, do: [...BADGE, ...DISC] },
        { if: { not: ["badge-1"] }, do: BADGE },
        { if: { not: ["gym-1-disc"] }, do: DISC },
        { says: [["North is Fold 3. Show the", "guard your badge. He’ll cry."]] },
      ],
      trainer: {
        // Saves know the leader here by this id.
        id: "gusset-twill",
        name: "Glim",
        // Any sharper, and someone with only Stillet can hardly win.
        skill: "new",
        says: [
          ["You counted! Most people", "just walk into my walls."],
          ["I’m Glim. The bugs live in", "my hair. Say hello to them!"],
        ],
        team: [
          { who: "zapkin", level: 4 },
          { who: "filamite", level: 6 },
        ],
        wins: [...BADGE, ...DISC],
      },
    },
  },
  signs: [
    { at: [6, 2], says: [["Jars, all open. The bugs come", "back because they like it."]] },
    { at: [8, 2], says: [["“Hair Care for Beginners.”", "It has never been opened."]] },
    ...[6, 7, 8].map((x) => ({
      at: [x, 4] as [number, number],
      says: [["Sugar water in tiny cups.", "Somebody is having a party."]],
    })),
  ],
  bugs: [
    [4, 3, 3],
    [11, 3, 3],
    [13, 6, 3],
    [6, 6, 2],
  ],
} satisfies ZoneFile;
