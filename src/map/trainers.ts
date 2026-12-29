import type { SkillId } from "../battle/trainer";
import type { SpeciesId } from "../creatures/species";
import type { BATTLE_TUNES } from "../play/music";
import { NAMES } from "../sheets";
import { DIRS, isLoose, keyOf, landings, newWorld, watched, type Dir } from "./rules";
import { FLAGS, type Step } from "./story";
import { START, ZONES, type Person, type Zone } from "./zones";

export type Trainer = {
  /** Kept in `flags` once they are beaten, so saves use it. Never change or reuse one that has shipped. */
  id: string;
  name: string;
  skill: SkillId;
  /** What they say before the battle. */
  says: string[][];
  /** Sent in from the first to the last. */
  team: { who: SpeciesId; level: number }[];
  /** What happens right after they are beaten, once. */
  wins?: Step[];
  /**
   * What happens right after they beat you, in place of hurrying back to safety. The team has no
   * health until a `heal`, so there has to be one in the same scene.
   */
  loses?: Step[];
};

export type BattleTune = keyof typeof BATTLE_TUNES;

/**
 * By people sheet. A win pays `pay` times the level of the last creature in the team. Without a
 * `tune`, battles play `trainer`.
 */
export const TRAINER_KINDS: Record<string, { title: string; pay: number; tune?: BattleTune }> = {
  netter: { title: "Netter", pay: 12 },
  youngster: { title: "Youngster", pay: 16 },
  schoolgirl: { title: "Schoolgirl", pay: 16 },
  rival: { title: "Rival", pay: 16, tune: "rival" },
  camper: { title: "Camper", pay: 16 },
  picnicker: { title: "Picnicker", pay: 16 },
  swimmer: { title: "Swimmer", pay: 16 },
  angler: { title: "Angler", pay: 24 },
  hiker: { title: "Hiker", pay: 24 },
  "bird-keeper": { title: "Bird Keeper", pay: 24 },
  cyclist: { title: "Cyclist", pay: 24 },
  skier: { title: "Skier", pay: 24 },
  snowboarder: { title: "Snowboarder", pay: 24 },
  sailor: { title: "Sailor", pay: 32 },
  mystic: { title: "Mystic", pay: 32 },
  "martial-artist": { title: "Martial Artist", pay: 32 },
  boxer: { title: "Boxer", pay: 32 },
  scientist: { title: "Scientist", pay: 40 },
  "fire-juggler": { title: "Fire Juggler", pay: 40 },
  "police-officer": { title: "Police Officer", pay: 40 },
  "veteran-man": { title: "Veteran", pay: 60 },
  "veteran-woman": { title: "Veteran", pay: 60 },
  gentleman: { title: "Gentleman", pay: 80 },
  socialite: { title: "Socialite", pay: 80 },
  "jar-keeper": { title: "Jar Keeper", pay: 100, tune: "leader" },
  beekeeper: { title: "Beekeeper", pay: 100, tune: "leader" },
  wrestler: { title: "Wrestler", pay: 100, tune: "leader" },
  "grunt-cap": { title: "Shusher", pay: 24, tune: "villain" },
  "grunt-bunches": { title: "Shusher", pay: 24, tune: "villain" },
  "officer-visor": { title: "Officer", pay: 60, tune: "villain" },
};

/** Both are only for someone with a `trainer`. */
export const titleOf = ({ who, trainer }: Person) => `${TRAINER_KINDS[who].title} ${trainer!.name}`;
export const prizeOf = ({ who, trainer }: Person) =>
  TRAINER_KINDS[who].pay * trainer!.team.at(-1)!.level;

const everyId = () =>
  Object.values(ZONES).flatMap(({ people }) =>
    Object.values(people).flatMap(({ trainer }) => (trainer ? [trainer.id] : [])),
  );
export const isTrainerId = (id: string) => everyId().includes(id);

/**
 * What is wrong with a zone's trainers, in a sentence each. `reached` is everywhere the hero can get
 * to in the zone.
 *
 * ponytail: someone who walks about is only checked from home. Check every tile they can walk to if a
 * trainer on a path ever sees a landing from further along it.
 */
export function trainerProblems(zone: Zone, reached: () => Set<string>): string[] {
  const trainers = Object.entries(zone.people).flatMap(([key, { trainer, ...person }]) =>
    trainer ? [{ key, trainer, ...person }] : [],
  );
  if (!trainers.length) return [];
  const ids = everyId();
  const places = reached();
  const kept = landings(zone.id).add(keyOf(START));
  // As far as anyone could ever see: only those who never leave or move are in the way.
  const cells = new Set(
    zone.rows.flatMap((row, y) => row.split("").map((_, x) => keyOf({ zone: zone.id, x, y }))),
  );
  const fresh = newWorld();
  const still = fresh.people[zone.id].filter(
    (who) => !isLoose(zone.id, who) && !zone.people[who.id].if,
  );
  const world = {
    ...fresh,
    cleared: cells,
    taken: cells,
    boulders: [],
    people: { [zone.id]: still },
  };

  return trainers.flatMap(({ key, trainer, at: [x, y], who, dir, says, moves }) => {
    const at = { zone: zone.id, x, y };
    const name = `The trainer ${key} at ${keyOf(at)}`;
    const { id, team } = trainer;
    const turns = moves && ("turn" in moves ? moves.turn : (Object.keys(DIRS) as Dir[]));
    const seen = new Set(
      [dir, ...(turns ?? [])].flatMap((way) => watched(world, at, way).map(keyOf)),
    );
    const isSaid = (words: string[][]) => words.flat().some((line) => line.trim());
    return [
      ...(Object.hasOwn(TRAINER_KINDS, who)
        ? []
        : [`${name} has the sheet ${who}, which is not a kind of trainer.`]),
      ...(isSaid(trainer.says) ? [] : [`${name} has no words for before the battle.`]),
      ...(isSaid(says) ? [] : [`${name} has no words for once they are beaten.`]),
      ...(ids.filter((other) => other === id).length > 1
        ? [`${name} has the id ${id}, which another trainer has.`]
        : []),
      ...((FLAGS as readonly string[]).includes(id)
        ? [`${name} has the id ${id}, which is a flag.`]
        : []),
      ...(1 <= team.length && team.length <= 6
        ? []
        : [`${name} has a team of ${team.length}, not 1 to 6.`]),
      ...team.flatMap(({ who: creature, level }) => [
        ...(NAMES.creatures.includes(creature)
          ? []
          : [`${name} has ${creature}, which has no sheet.`]),
        ...(Number.isInteger(level) && 1 <= level && level <= 100
          ? []
          : [`${name} has ${creature} at level ${level}.`]),
      ]),
      ...([...seen].some((spot) => places.has(spot))
        ? []
        : [`${name} sees nowhere that you can go.`]),
      ...[...seen]
        .filter((spot) => kept.has(spot))
        .map(
          (spot) => `${name} sees ${spot}, where the game, a way, a ledge or a waterfall puts you.`,
        ),
    ];
  });
}
