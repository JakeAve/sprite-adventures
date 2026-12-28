import type { SpeciesId } from "../../creatures/species";
import { ROOMS } from "../room-plans";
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

const ERRAND = [
  ["Now, a small favor. My", "papermaker is past Jotterby."],
  ["She lives on Fold 2, and has a", "packet for me. Please get it."],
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
      {
        do: "say",
        says: [
          ["Well battled, both of you."],
          ["Rest at the healing house,", "then try Fold 1, to the west."],
          ...ERRAND,
        ],
      },
    ],
  };
}

export default {
  name: "Professor’s lab",
  kind: "inside",
  room: "lab",
  grid: ROOMS.lab.join("\n"),
  ways: {
    out: { at: [4, 8], to: "flyleaf/lab" },
    out2: { at: [5, 8], to: "flyleaf/lab" },
  },
  people: {
    // In the gap in the shelves, so there is only one place to talk from.
    professor: {
      at: [6, 2],
      who: "professor",
      dir: "down",
      says: [["Gusset has a gym, up past", "Fold 2. Mind the kites."]],
      talks: [
        {
          if: WAITING,
          do: [
            {
              do: "say",
              says: [
                ["Come in, {name}! Your", "bag has five capsules in it."],
                ["They’re for catching. These", "three just want to go along."],
                ["Look at each one, then take", "the one you like best."],
              ],
            },
            { do: "choose" },
          ],
        },
        {
          // Only `give` may set the flag, or the packet could go with no tin.
          if: { has: ["packet-got"], not: ["packet-given"] },
          do: [
            {
              do: "say",
              says: [
                ["My paper, {name}! And it’s", "not even bent."],
                ["Take this Crumb Tin. One of", "your team can hold it."],
              ],
            },
            { do: "give", item: "crumb-tin", flag: "packet-given" },
          ],
        },
        {
          // Said once. After a win, the scene has said it.
          if: {
            has: ["rival-1-fought"],
            not: ["rival-1-won", "rival-1-professor", "packet-given"],
          },
          sets: "rival-1-professor",
          says: [["Everyone loses some. You two", "will grow together."], ...ERRAND],
        },
        {
          // A save that never fought Tam was never asked.
          if: { not: ["rival-1-fought", "rival-1-professor", "packet-given"] },
          sets: "rival-1-professor",
          says: ERRAND,
        },
        {
          if: { not: ["packet-given"] },
          // Some saves were never asked, so this has to do for them too.
          says: [
            ["No packet yet? My papermaker", "is keeping it for you."],
            ["Her hut is on Fold 2, north", "of Jotterby. Go west first."],
          ],
        },
        {
          // Last, so the errand still comes first. True however many badges there are.
          if: { has: ["badge-1"] },
          says: [["A badge looks good on you.", "I tell everyone we’ve met."]],
        },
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
    { at: [5, 2], says: [["A map of Flyleaf. The lab", "has the blue roof."]] },
    { at: [7, 2], says: [["Books about the sea."]] },
    { at: [8, 2], says: [["Books about the weather."]] },
  ],
} satisfies ZoneFile;
