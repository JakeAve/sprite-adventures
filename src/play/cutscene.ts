import { withMore } from "../items/bag";
import { itemName, type ItemId } from "../items/items";
import { DIRS, nearest, same, tileAt, WALK, type Dir } from "../map/rules";
import { BADGES, holds, type Facts, type Scene, type Step } from "../map/story";
import {
  around,
  ZONES,
  type Person,
  type Place,
  type Spot,
  type Stander,
  type ZoneId,
} from "../map/zones";
import { newEgg } from "../creatures/breeding";
import { eggWent, openDayCare } from "./day-care";
import type { Game } from "./game";
import { openStarters } from "./starters";
import { wrap } from "./lettering";
import { addCaught } from "./party";
import { openShop } from "./shop";

/** What someone says or does when you talk to them, or a sign when read. `id` is their key in `people`. */
export function talkTo(
  { talks = [], says, trainer }: Pick<Person, "talks" | "says" | "trainer">,
  facts: Facts,
  id: string,
): Step[] {
  if (trainer && !facts.flags.has(trainer.id))
    return [
      { do: "say", says: trainer.says },
      { do: "battle", who: id },
    ];
  const talk = talks.find((one) => holds(one.if, facts));
  const sets: Step[] = talk?.sets ? [{ do: "set", flag: talk.sets }] : [];
  if (talk && "do" in talk) return [...sets, ...talk.do];
  return [...sets, { do: "say", says: talk?.says ?? says }];
}

/**
 * The scene to start with the hero here, if there is one. `ran` are those they have seen here. One with
 * a battle waits until somebody in the party `canFight`.
 */
export const sceneAt = (
  { zone, x, y }: Place,
  facts: Facts,
  ran: ReadonlySet<Scene>,
  canFight: boolean,
  /** The way the hero is trying to step, to find the scene that stops them. */
  push?: Dir,
) =>
  Object.values(ZONES[zone].scenes).find(
    (scene) =>
      !ran.has(scene) &&
      scene.push === push &&
      (canFight || !scene.do.some((step) => step.do === "battle")) &&
      holds(scene.if, facts) &&
      (!scene.at || scene.at.some((spot) => spot[0] === x && spot[1] === y)),
  );

/** What is said on getting an item, as in "You got a Bandage." */
export function gained(how: "got" | "found", item: ItemId, count = 1): string[][] {
  const name = itemName(item);
  const article = /^([AEIOU]|Herb)/.test(name) ? "an" : "a";
  const what = count > 1 ? `${name} × ${count}` : `${article} ${name}`;
  return [wrap(`You ${how} ${what}.`, 139)];
}

/** Which way to look from one tile to another, or undefined if they are the same. */
export function facing(from: Place, to: Place): Dir | undefined {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  if (dy) return dy > 0 ? "down" : "up";
  return undefined;
}

const isBeside = (a: Place, b: Place) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/**
 * Plays steps one after another. Each waits until everyone has stopped, so how a scene ends never
 * depends on when something was pressed.
 */
export class Cutscene {
  private ended = false;
  private wait = 0;
  private readonly story: Generator<void, void>;

  constructor(
    private readonly game: Game,
    steps: Step[],
    /** Who turns to the hero, and back at the end. */
    talker?: string,
    /** Where the people in it are, if that may be over the edge from the hero. */
    private readonly from?: ZoneId,
  ) {
    this.story = this.play(steps, talker);
  }

  get done() {
    return this.ended;
  }

  tick(ms: number) {
    this.wait -= ms;
    while (!this.ended && !(this.wait > 0) && this.isStill()) {
      this.wait = 0;
      this.ended = Boolean(this.story.next().done);
    }
  }

  private get zone() {
    return this.from ?? this.game.at.zone;
  }
  private get people() {
    return (this.game.world.people[this.zone] ??= []);
  }
  private isStill() {
    const { top, fade, motion, crowd } = this.game;
    return !top && !fade && !motion && !this.people.some((who) => crowd.isMoving(who));
  }

  private *play(steps: Step[], talker?: string) {
    const was = this.find(talker)?.dir;
    if (talker) this.turn(talker, "hero");
    for (const step of steps) yield* this.run(step);
    const who = this.find(talker);
    if (!who || !was) return;
    const { at } = ZONES[this.zone].people[who.id];
    if (who.at[0] === at[0] && who.at[1] === at[1]) who.dir = was;
  }

  private *run(step: Step) {
    const { game } = this;
    const { flags } = game.world;
    if (step.do === "say") {
      if (step.says.length) game.say(step.says);
    } else if (step.do === "walk") yield* this.walk(step.who, step.to, step.behind);
    else if (step.do === "turn") this.turn(step.who, step.to);
    else if (step.do === "come") this.put(step.who, this.free(step.who, this.placeOf(step.at)));
    else if (step.do === "leave")
      game.world.people[this.zone] = this.people.filter(({ id }) => id !== step.who);
    else if (step.do === "set") {
      flags.add(step.flag);
      // The bike may have just gone back.
      if (!game.rides) game.biking = false;
    } else if (step.do === "wait") this.wait = step.ms;
    else if (step.do === "battle") yield* this.battle(step.who);
    else if (step.do === "choose") openStarters(game);
    else if (step.do === "heal") game.rest(this.placeOf(step.at));
    else if (step.do === "shop") openShop(game, step.sells);
    else if (step.do === "badge") {
      const { ability, says } = BADGES[step.flag];
      if (!flags.has(step.flag)) {
        flags.add(step.flag);
        game.abilities.add(ability);
        game.jingle("badge");
        game.say(says);
      }
    } else if (step.do === "egg") {
      if (!flags.has(step.flag)) {
        flags.add(step.flag);
        const to = addCaught(game, newEgg(step.species, game.random));
        game.jingle("found");
        game.say(eggWent(game, to).map((text) => wrap(text, 139)));
      }
    } else if (step.do === "dayCare") openDayCare(game);
    else if (!flags.has(step.flag)) {
      flags.add(step.flag);
      game.bag = withMore(game.bag, step.item, step.count ?? 1);
      game.jingle("found");
      game.say(gained("got", step.item, step.count));
    }
    yield;
  }

  /** A loss ends the scene at the wait, unless the trainer has steps for it. */
  private *battle(who: string): Generator<void, void> {
    const { flags } = this.game.world;
    const trainer = ZONES[this.zone].people[who]?.trainer;
    if (!trainer || flags.has(trainer.id)) return;
    // It is skipped if nobody can fight.
    if (!this.game.fightTrainer(this.zone, who)) return;
    yield;
    const steps = flags.has(trainer.id) ? trainer.wins : trainer.loses;
    for (const step of steps ?? []) yield* this.run(step);
  }

  private placeOf([x, y]: Spot): Place {
    return { zone: this.zone, x, y };
  }
  private find(id?: string): Stander | undefined {
    return this.people.find((who) => who.id === id);
  }
  /** Where someone is, in tiles of this zone even when the hero is in the next one. */
  private where(id: string): Place | undefined {
    const { at } = this.game;
    if (id !== "hero") {
      const who = this.find(id);
      return who && this.placeOf(who.at);
    }
    const near = around(this.zone).find(({ zone }) => zone === at.zone);
    return near && this.placeOf([near.x + at.x, near.y + at.y]);
  }

  private turn(id: string, to: string) {
    const who = id === "hero" ? this.game : this.find(id);
    const [from, at] = [this.where(id), this.where(to)];
    const dir = Object.hasOwn(DIRS, to) ? (to as Dir) : from && at && facing(from, at);
    if (who && dir) who.dir = dir;
  }

  /** The world as someone finds it: their own tile is free. */
  private without(id: string) {
    const { world } = this.game;
    const people = { ...world.people, [this.zone]: this.people.filter((who) => who.id !== id) };
    return { ...world, people };
  }
  /** True for a tile someone can end on. The hero may stand where a door puts them. */
  private canEnd(id: string) {
    const { crowd, at: hero } = this.game;
    const world = this.without(id);
    return (at: Place) => {
      const tile = tileAt(world, at);
      if (tile === "_" || !WALK.includes(tile)) return false;
      return id === "hero" || (!same(at, hero) && crowd.canStop(world, at));
    };
  }
  /** This tile, or the nearest one that is free. */
  private free(id: string, at: Place) {
    const canEnd = this.canEnd(id);
    return canEnd(at) ? at : nearest(this.without(id), at, canEnd);
  }

  private put(id: string, to?: Place) {
    if (!to) return;
    if (id === "hero") return this.game.moveTo(to);
    const person = ZONES[this.zone].people[id];
    if (!person) return;
    let who = this.find(id);
    if (!who) this.people.push((who = { id, at: person.at, dir: person.dir }));
    who.at = [to.x, to.y];
    who.moved = true;
  }

  /** With no way there, they are put at the end, so a scene can't get stuck. */
  private *walk(id: string, to: Spot | "hero", behind: string[] = []) {
    const { game } = this;
    const from = this.where(id);
    const goal = to === "hero" ? this.where(to) : this.placeOf(to);
    if (!from || !goal || id === to) return;
    const world = this.without(id);
    const taken = id === "hero" ? [] : [game.at];
    const wayTo = (ok: (at: Place) => boolean) => game.crowd.wayTo(world, from, taken, ok);

    const canEnd = this.canEnd(id);
    // Up to whoever is there, on this side of them.
    const beside = canEnd(goal) ? undefined : wayTo((at) => isBeside(at, goal) && canEnd(at));
    const end = beside?.at ?? this.free(id, goal);
    const way = beside?.way ?? (end && wayTo((at) => same(at, end))?.way);
    if (!way) return this.put(id, end);
    for (const dir of way) {
      let left = this.where(id)!;
      if (id === "hero") game.stride(dir);
      else game.crowd.send(this.find(id)!, dir);
      for (const next of behind) {
        const at = this.where(next);
        // Someone who is not in the line stays where they are, and so do those after them.
        if (!at || !isBeside(at, left)) break;
        game.crowd.send(this.find(next)!, facing(at, left)!);
        left = at;
      }
      yield;
    }
  }
}
