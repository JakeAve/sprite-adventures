import type { SpeciesId } from "../../creatures/species";
import { WAITING, type Cond, type Scene } from "../story";
import type { Person, ZoneFile } from "../zones";

type Starter = "oakub" | "wickling" | "stillet";

/** After you took this one, until the battle, won or lost. */
const due = (yours: Starter): Cond => ({ has: [`chose-${yours}`], not: ["rival-1-fought"] });

const TAM = { at: [9, 3], who: "rival", dir: "left" } satisfies Partial<Person>;
/** Tam with the one that beats yours. Its level is low because yours has only a weak hit on it. */
const rival = (yours: Starter, who: SpeciesId, level: number) =>
  ({
    ...TAM,
    if: due(yours),
    says: [["You won? Well, it was only", "our first battle."]],
    trainer: {
      id: `rival-1-${yours}`,
      name: "Tam",
      skill: "new",
      says: [
        ["That one? Then I know just", "which one I’m taking."],
        ["Right, {name}. Let’s see", "who chose better."],
      ],
      team: [{ who, level }],
    },
  }) satisfies Person;
const RIVALS = {
  oakub: rival("oakub", "wickling", 2),
  wickling: rival("wickling", "stillet", 2),
  stillet: rival("stillet", "oakub", 3),
};

const WELL_BATTLED = [
  ["Well battled, both of you."],
  ["Rest at the healing house,", "then try Fold 1, to the west."],
];

/** Losing ends this at the battle, so anything that has to last is set before it. */
function firstBattle(yours: Starter): Scene {
  const who = `rival-${yours}`;
  const { trainer, says } = RIVALS[yours];
  return {
    if: due(yours),
    do: [
      { do: "leave", who: "rival" },
      { do: "come", who, at: TAM.at },
      { do: "turn", who, to: "hero" },
      { do: "turn", who: "hero", to: who },
      { do: "walk", who, to: "hero" },
      { do: "turn", who, to: "hero" },
      { do: "turn", who: "hero", to: who },
      { do: "say", says: trainer.says },
      { do: "set", flag: "rival-1-fought" },
      { do: "battle", who },
      { do: "set", flag: "rival-1-won" },
      { do: "say", says: [...says, ["I’m going west. Try to keep", "up!"]] },
      { do: "walk", who, to: [4, 7] },
      { do: "leave", who },
      { do: "turn", who: "professor", to: "hero" },
      { do: "turn", who: "hero", to: "professor" },
      { do: "say", says: WELL_BATTLED },
    ],
  };
}

export default {
  name: "Professor’s lab",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o###
############
#bbbbV.bbbb#
#..........#
#.tttt.tt..#
#.tttt.tt..#
#..........#
#..........#
####mm######`,
  ways: {
    out: { at: [4, 8], to: "flyleaf/lab" },
    out2: { at: [5, 8], to: "flyleaf/lab" },
  },
  people: {
    professor: {
      at: [6, 3],
      who: "professor",
      dir: "down",
      says: [
        ["Rest at the healing house", "when your team is tired."],
        ["Tall grass is full of wild", "creatures. Stay alert."],
      ],
      talks: [
        {
          if: WAITING,
          do: [
            {
              do: "say",
              says: [
                ["Come in, {name}! Good,", "you’re just in time."],
                ["These three are ready to see", "the world, but not alone."],
                ["Look at each one, then take", "the one you like best."],
              ],
            },
            { do: "choose" },
          ],
        },
        {
          if: { has: ["rival-1-fought"], not: ["rival-1-won"] },
          says: [
            ["Everyone loses some. You two", "will grow together."],
            ["Try Fold 1, to the west. Take", "your time."],
          ],
        },
        { if: { has: ["rival-1-won"] }, says: WELL_BATTLED },
      ],
    },
    rival: {
      ...TAM,
      if: WAITING,
      says: [["After you, {name}.", "I can wait. Just this once."]],
    },
    "rival-oakub": RIVALS.oakub,
    "rival-wickling": RIVALS.wickling,
    "rival-stillet": RIVALS.stillet,
  },
  scenes: {
    oakub: firstBattle("oakub"),
    wickling: firstBattle("wickling"),
    stillet: firstBattle("stillet"),
  },
  signs: [
    { at: [1, 2], says: [["Notes on creatures that", "live in tall grass."]] },
    { at: [2, 2], says: [["Notes on creatures that", "live in water."]] },
    { at: [3, 2], says: [["Notes on creatures that", "live in caves."]] },
    { at: [4, 2], says: [["A long list of numbers."]] },
    { at: [5, 2], says: [["A map of Flyleaf. The lab", "has the blue roof."]] },
    { at: [7, 2], says: [["Books about the sea."]] },
    { at: [8, 2], says: [["Books about the weather."]] },
    { at: [9, 2], says: [["Sketches of creatures,", "some half finished."]] },
    { at: [10, 2], says: [["Empty notebooks."]] },
  ],
} satisfies ZoneFile;
