import type { SkillId } from "../../battle/trainer";
import type { SpeciesId } from "../../creatures/species";
import { ROOMS } from "../room-plans";
import { WAITING, type Cond, type Scene, type Step } from "../story";
import type { Person, ZoneFile } from "../zones";

type Starter = "oakub" | "wickling" | "stillet";

/** After you took this one, until the battle, won or lost. */
const due = (yours: Starter): Cond => ({ has: [`chose-${yours}`], not: ["rival-1-fought"] });

const TAM = { at: [9, 3], who: "rival", dir: "left" } satisfies Partial<Person>;
const BEATEN = [["You won? Well, it was only", "our first battle."]];
/** Said right after the battle, by Tam and then the professor. */
const after = (tam: string[][], professor: string[][]): Step[] => [
  { do: "say", says: tam },
  { do: "turn", who: "professor", to: "hero" },
  { do: "turn", who: "hero", to: "professor" },
  { do: "say", says: professor },
];
/**
 * Tam with the one that beats yours. Its level is low because yours has only a weak hit on it. The
 * level and skill are set so that Tam wins about 4 in 10: see `band` in `levels.ts`.
 */
const rival = (yours: Starter, who: SpeciesId, level: number, skill: SkillId) =>
  ({
    ...TAM,
    if: due(yours),
    says: BEATEN,
    trainer: {
      id: `rival-1-${yours}`,
      name: "Tam",
      skill,
      says: [
        ["That one? Then I know just", "which one I’m taking."],
        ["Right, {name}. Let’s see", "who chose better."],
      ],
      team: [{ who, level }],
      wins: [
        { do: "set", flag: "rival-1-won" },
        ...after(BEATEN, [["Well battled, {name}! Tam,", "you made it close."]]),
      ],
      loses: after(
        [["I won! See? I knew I chose", "right. You were close, too."]],
        [["Everyone loses some. You two", "will grow together."]],
      ),
    },
  }) satisfies Person;
const RIVALS = {
  oakub: rival("oakub", "wickling", 3, "new"),
  wickling: rival("wickling", "stillet", 3, "guessing"),
  stillet: rival("stillet", "oakub", 4, "eager"),
};

const ERRAND = [
  ["Now, a small favor. My friend", "Mull is past Jotterby."],
  ["She lives on Fold 2, and has a", "packet for me. Please get it."],
];

/** Only `give` may set the flag, or the packet could go with no tin. */
const DELIVERY: Step[] = [
  {
    do: "say",
    says: [
      ["My paper, {name}! And it’s", "not even bent."],
      ["Take this Crumb Tin. One of", "your team can hold it."],
    ],
  },
  { do: "give", item: "crumb-tin", flag: "packet-given" },
  {
    do: "say",
    says: [["Wow, it looks like your", "{starter} has already"], ["gained some experience."]],
  },
];
const GOODBYE: Step = { do: "say", says: [["Say goodbye to your mom", "before you go."]] };

/** Goes on the same way after a win and a loss. What differs is in `wins` and `loses`. */
function firstBattle(yours: Starter): Scene {
  const who = `rival-${yours}`;
  const { trainer } = RIVALS[yours];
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
      { do: "say", says: [["Hold still, you two. I’ll", "patch up both your teams."]] },
      { do: "heal", at: [6, 3] },
      { do: "turn", who: "hero", to: who },
      { do: "say", says: [["Good as new! I’m going west.", "Try to keep up!"]] },
      { do: "walk", who, to: [4, 7] },
      { do: "leave", who },
      { do: "turn", who: "hero", to: "professor" },
      { do: "set", flag: "rival-1-professor" },
      { do: "say", says: [["Fold 1 is west of town, when", "you’re ready to go."], ...ERRAND] },
    ],
  };
}

export default {
  name: "Professor Linen’s lab",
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
      says: [["Gusset has a gym, up past", "Fold 2. Mind the dark."]],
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
          // Nobody is sent to a gym they have beaten, and Glim is back there.
          if: { has: ["packet-got", "badge-1"], not: ["packet-given"] },
          do: [...DELIVERY, GOODBYE],
        },
        {
          if: { has: ["packet-got"], not: ["packet-given"] },
          do: [
            ...DELIVERY,
            { do: "say", says: [["You should try the gym in", "Gusset. You’re ready for it."]] },
            { do: "turn", who: "glim", to: "hero" },
            { do: "turn", who: "hero", to: "glim" },
            {
              do: "say",
              says: [
                ["That’s my gym! I was only", "here to see my old friend."],
                ["I’ll go and unlock it. Come", "and find me, {name}!"],
              ],
            },
            { do: "walk", who: "glim", to: [4, 7] },
            { do: "leave", who: "glim" },
            { do: "turn", who: "hero", to: "professor" },
            GOODBYE,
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
            ["No packet yet? My friend Mull", "is keeping it for you."],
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
    // Visiting from the errand until the delivery, while the gym in Gusset is shut.
    glim: {
      at: [4, 3],
      who: "jar-keeper",
      dir: "right",
      if: { any: ["rival-1-professor", "packet-got"], not: ["packet-given", "badge-1"] },
      says: [
        ["I’m Glim. Professor Linen", "and I go back a long way."],
        ["My gym in Gusset is locked", "until I’m done visiting."],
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
