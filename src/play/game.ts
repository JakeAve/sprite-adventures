import { newBattle, type State as BattleEnd } from "../battle/state";
import { hatched } from "../creatures/breeding";
import { create, healed, nameOf, type Creature } from "../creatures/creature";
import { becomes, evolutionOf } from "../creatures/growth";
import { SPECIES } from "../creatures/species";
import type { Random } from "../creatures/types";
import { BAG, withMore, without, type Bag } from "../items/bag";
import type { ItemId } from "../items/items";
import { Crowd, STEP } from "../map/crowd";
import type { When } from "../map/draw";
import { groundAt, meet } from "../map/encounters";
import {
  act,
  ahead,
  clear,
  DIRS,
  gather,
  gatherUnseen,
  isSlope,
  isSurfing,
  isTallGrass,
  keyOf,
  move,
  nearest,
  newWorld,
  reset,
  tileAt,
  watched,
  type Ability,
  type Act,
  type Dir,
} from "../map/rules";
import { SPOTS } from "../map/staging";
import { BADGES, rides, type Badge, type Facts, type Scene, type Step } from "../map/story";
import { prizeOf, titleOf, TRAINER_KINDS } from "../map/trainers";
import {
  around,
  HOME,
  isLampPlace,
  landAt,
  isUnlit,
  personAt,
  signAt,
  START,
  wordsAt,
  ZONES,
  type Place,
  type ZoneId,
} from "../map/zones";
import { openBag } from "./bag";
import { backdropAt, battle, FRAME, type Driver, type Room, type Sample } from "./battle";
import { BOX, boxName } from "./boxes";
import { capital, openIndex } from "./creature-index";
import { Cutscene, facing, gained, sceneAt, talkTo } from "./cutscene";
import { countStep, noDayCare } from "./day-care";
import { evolution, ready } from "./evolution";
import { fight, type Opponent } from "./fight";
import { mark } from "./found";
import { openSlow } from "./learn";
import { hatching } from "./hatching";
import type { Scene as MusicScene } from "./music";
import { wrap } from "./lettering";
import { naming } from "./naming";
import { introduce, tell, type Stage } from "./intro";
import { askWho } from "./opening";
import { addCaught, starter, starterName } from "./party";
import { amount, MONEY, type State } from "./save";
import { menu, options, regionMap, say, title, type Screen } from "./screens";
import { newSettings } from "./settings";
import type { Sound } from "./sounds";
import { openBoxes } from "./storage";
import { NOBODY, openFacts, openTeam, optionsFrame, WIDE } from "./team";
import type { Jingle } from "./tunes";
import { WIPES, type Wipe } from "./wipes";

export const ABILITIES: Ability[] = ["surf", "cut", "smash", "push", "climb", "whirl", "light"];
/** Also the names of their sheets. */
export const HEROES = ["boy", "girl"] as const;
export type Hero = (typeof HEROES)[number];
/** For a player who gives no name. */
export const NAME = "Robin";
export const QUICK = ["Bike", "Lamp"] as const;

/** Milliseconds a tile. Starting guesses, to tune by feel. */
const WALK = STEP;
const RUN = 133;
const BIKE = 67;
const SLIDE = 67;
const HOP = 533;
/** Slower than a step, so the boulder has some weight. */
const PUSH = 400;
/** Onto the water: a crouch, then the jump. */
const BOARD = 340;
const CROUCH = 80;
const TURN = 80;
/** From casting the rod to a bite or none. */
const CAST = 900;
const FADE = 160;
/** How long a one-off effect on the map plays. */
export const EFFECT = 500;
/** Walking into a wall repeats faster than the thud should. */
const BUMP_EVERY = 400;
/** How long you walk into someone who moves about before they make way. */
const MAKE_WAY = 400;
/** Between being seen and being walked up to. */
const SPOTTED = 400;
/** How long a direction is held before a menu repeats, then how often. */
const REPEAT_AFTER = 350;
const REPEAT = 120;

/** What the game says when a link names something it can't open. */
export const BAD_LINKS = {
  missing: [["There’s no save with", "that name."]],
  broken: [["That save can’t be", "opened."]],
  battle: [["There’s no battle with", "that name."]],
};

/** Something that plays out on a tile after the world has already changed. */
export type Effect = { kind: "cut" | "smash" | "whirl" | "splash"; at: Place; spent: number };

type Motion = {
  how: "walk" | "hop" | "slide" | "bump" | "turn" | "push" | "board";
  to: Place;
  /** How far that is, across and down. `to` may be in the next zone, so it can't be subtracted. */
  by: [dx: number, dy: number];
  spent: number;
  ms: number;
  after?: () => void;
  /** The boulder on the move, and whether it is going into a hole. */
  boulder?: { from: Place; to: Place; fills: boolean };
};

/** What each way sounds like, by its tile. A mat is a door indoors and steps out of a cave. */
const WAY_SOUNDS: Record<string, Sound> = {
  D: "door",
  M: "stairs",
  u: "stairs",
  d: "stairs",
  q: "stairs",
  "%": "fall",
  "0": "warp",
};

/** Everything on screen except the drawing. Time only passes through `tick`. */
export class Game {
  world = newWorld();
  at = START;
  dir: Dir = "down";
  hero: Hero = "boy";
  /** Said in place of `{name}`. */
  name = NAME;
  abilities = new Set<Ability>(ABILITIES);
  when: When = "day";
  running = false;
  biking = false;
  lamp = false;
  party: Creature[] = [starter()];
  /** Creatures there was no room for in the party. */
  kept: Creature[] = [];
  dayCare = noDayCare();
  /** Whole, and never below 0 or above `MONEY.most`. */
  money = MONEY.start;
  bag: Bag = new Map(BAG.start);
  /** Where losing takes you. */
  safe = START;
  /** Names of the boxes, "" for none. */
  boxes: string[] = [];
  /** Species ids. `foundBy` adds what is in `party` and `kept`. */
  seen = new Set<string>();
  caught = new Set<string>();
  motion: Motion | null = null;
  /**
   * A dip to black. The map changes, or `done` runs, while it is darkest. With `wipe`, a shape
   * closes over the map instead, and then it fades back in.
   */
  fade: { spent: number; to: Place | null; done?: () => void; wipe?: Wipe } | null = null;
  screens: Screen[] = [];
  /** A picture in the map's place, while a new game is introduced. */
  stage: Stage | null = null;
  /** The canvas around the frame, for screens that use all of it. */
  room: Room = FRAME;
  clock = 0;
  /** Taps on anything but a message count from here on. */
  private tapsFrom = 0;
  effects: Effect[] = [];
  /** Taken on wild ground since the last battle, or since coming here. */
  wildSteps = 0;
  /** What is playing out, during which nothing but turning a page can be pressed. */
  cutscene: Cutscene | null = null;
  foot = 0;
  /** Goes up when the map looks different, so the drawing knows to repaint. */
  changes = 0;
  /** Goes up when the hero gets somewhere other than by crossing a join, so nothing on screen carries over. */
  entries = 0;

  readonly crowd = new Crowd();
  /** Scenes seen since the hero last moved, so standing still doesn't start one again. */
  private ran = new Set<Scene>();
  private held: Dir | null = null;
  /** How long the hero has been walking into what is ahead. */
  private leaned = 0;
  /** `held` is left over from a battle, and does nothing until it changes. */
  private stale = false;
  /** On the map, buttons count from here on. */
  private quietUntil = 0;
  private repeatAt = 0;
  private still = true;
  private menuAt = 0;
  private bumpedAt = -Infinity;
  /** Said it is too dark already, for as long as this direction is held. */
  private warned = false;

  constructor(
    /** For people who prefer less motion: text appears at once and nothing fades. */
    readonly calm = false,
    readonly openTests = () => {},
    readonly sound: (name: Sound) => void = () => {},
    readonly settings = newSettings(),
    readonly openSaves = () => {},
    /** Plays a short tune over the music, which then carries on. */
    readonly jingle: (name: Jingle) => void = () => {},
    /** Decides what is met in the wild, and every roll of those battles. */
    readonly random: Random = Math.random,
  ) {}

  can = (ability: Ability) => this.abilities.has(ability);
  get top() {
    return this.screens.at(-1);
  }
  private get kind() {
    return ZONES[this.at.zone].kind;
  }
  get surfing() {
    return isSurfing(this.world, this.at);
  }
  get facts(): Facts {
    return { flags: this.world.flags, when: this.when };
  }
  /** Whether there is a bike to ride here. Indoors and on the water it still has to wait. */
  get rides(): boolean {
    return rides(this.facts, this.at.zone);
  }
  private get badges() {
    return (Object.keys(BADGES) as Badge[]).filter((id) => this.world.flags.has(id));
  }
  /** How many are beaten. */
  get gyms(): number {
    return this.badges.length;
  }
  /** How a battle here looks. */
  private get look(): Sample["look"] {
    const { at, surfing, when, hero } = this;
    return { place: backdropAt(at.zone, surfing), when, hero };
  }
  private get canFight() {
    return this.party.some(({ hp }) => hp > 0);
  }
  /** The first unbeaten trainer who sees the hero and can walk up to them. */
  private get spotter() {
    if (!this.canFight) return undefined;
    const { zone } = this.at;
    const here = keyOf(this.at);
    return this.world.people[zone]?.find(({ id, at: [x, y], dir }) => {
      const { trainer } = ZONES[zone].people[id];
      // First, because this is asked several times a frame and looking costs more.
      if (!trainer || this.world.flags.has(trainer.id)) return false;
      const line = [{ zone, x, y }, ...watched(this.world, { zone, x, y }, dir)];
      const at = line.findIndex((spot) => keyOf(spot) === here);
      return at > 0 && this.crowd.canStop(this.world, line[at - 1]);
    });
  }
  /** True from the moment a scene is due, or a trainer sees the hero. */
  private get staged() {
    return (
      this.cutscene !== null ||
      sceneAt(this.at, this.facts, this.ran, this.canFight) !== undefined ||
      this.spotter !== undefined
    );
  }
  /** What the music is chosen from. */
  get scene(): MusicScene {
    const { kind, surfing, when } = this;
    const { music } = this.screens.findLast((screen) => screen.music !== undefined) ?? {};
    const murk = landAt(this.at) === "murk" || undefined;
    return { zone: this.at.zone, kind, surfing, when, murk, music };
  }
  /** Turning and walking on the spot can be interrupted; a real step cannot. */
  private get busy() {
    return (
      this.staged ||
      this.fade !== null ||
      (this.motion !== null && this.motion.how !== "bump" && this.motion.how !== "turn")
    );
  }
  private get offer(): Act | null {
    return this.busy ? null : act(this.world, this.at, this.dir, this.can);
  }

  get a() {
    if (this.top) return this.top.a;
    const offer = this.offer;
    if (!offer) return "";
    if (offer.does === "surf" && offer.fish) return "Choose";
    if (offer.does === "talk" && personAt(this.world, offer.at)?.person.thing) return "Take";
    return offer.does === "whirl" ? "Calm" : offer.does[0].toUpperCase() + offer.does.slice(1);
  }
  get b() {
    return this.top?.b ?? (this.staged ? "" : this.running ? "Walk" : "Run");
  }
  get free() {
    return !this.top && !this.busy;
  }
  /**
   * True while the game is safe to keep: the hero is the player's to move, with nothing playing out. A
   * step under way is fine, because `at` stays where it began. A new kind of screen isn't, until named here.
   */
  get settled() {
    return (
      this.screens.every(({ kind }) => ["menu", "options", "map"].includes(kind)) &&
      this.party.length > 0 &&
      !this.stage &&
      !this.fade &&
      !this.staged
    );
  }

  hold(dir: Dir | null) {
    if (dir === this.held) return;
    this.held = dir;
    this.stale = false;
    this.warned = false;
    this.leaned = 0;
    this.repeatAt = this.clock + REPEAT_AFTER;
    if (dir) this.steer(dir);
    // Start at once: a quick flick can be over before the next tick.
    if (dir && !this.top && !this.fade && !this.motion && !this.cutscene) this.begin();
  }
  /** Move the cursor, if a menu is open. */
  private steer(dir: Dir) {
    const { top } = this;
    if (!top?.move) return;
    const spot = () =>
      top.kind === "battle" ? top.state().ask?.at : top.kind === "list" ? top.at() : null;
    const was = spot();
    top.move(dir);
    if (
      spot() !== was ||
      (top.kind !== "battle" && (top.kind === "name" || dir === "up" || dir === "down"))
    )
      this.sound("cursor");
  }
  private get quiet() {
    return !this.top && this.clock < this.quietUntil;
  }
  pressA() {
    if (this.quiet) return;
    if (this.top) {
      this.sound("select");
      this.top.ok();
    } else if (this.offer) this.perform(this.offer);
  }
  pressB() {
    if (this.quiet) return;
    if (this.top) {
      this.sound("select");
      this.top.back();
    } else if (!this.staged) this.running = !this.running;
  }
  pressMenu() {
    if (this.quiet) return;
    if (this.top?.kind === "menu") this.pressB();
    else if (this.free) this.openMenu();
  }
  pressQuick(slot: number) {
    if (!this.free) return;
    if (QUICK[slot] === "Bike") {
      if (!this.rides) this.say([["You have no bike of", "your own yet."]]);
      else if (this.kind === "inside") this.say([["No bikes indoors."]]);
      else if (this.surfing) this.say([["Not on the water."]]);
      else {
        this.biking = !this.biking;
        this.sound("bike");
      }
    } else if (!isLampPlace(this.at)) this.say([["It’s bright enough here."]]);
    else if (!this.can("light")) this.say([["You can’t light it yet."]]);
    else {
      this.lamp = !this.lamp;
      this.sound("lamp");
    }
  }
  /** True if there was something there to tap. */
  tap(x: number, y: number) {
    if (this.top && this.top.kind !== "say" && this.clock < this.tapsFrom) return true;
    const hit = this.top
      ?.taps()
      .find(([[l, t, w, h]]) => x >= l && x < l + w && y >= t && y < t + h);
    if (!hit) return false;
    this.sound("select");
    hit[1]();
    return true;
  }

  /** True while a finger has hold of something on the open screen. */
  drag(x: number, y: number, start: boolean) {
    return this.top?.drag?.(x, y, start) ?? false;
  }

  /** Do something behind a dip to black, or at once when calm. */
  private dip(done: () => void, wipe?: Wipe) {
    if (this.calm) done();
    else this.fade = { spent: 0, to: null, done, wipe };
  }

  /** `again` gets the recent game as Continue is chosen: another tab may have moved it on since `last`. */
  openTitle(last: State | null = null, loadFile = () => {}, again = () => last) {
    /** Dip to black, leave the title, then do what was picked. */
    const leave = (then?: () => void) => {
      if (this.fade) return;
      this.dip(() => {
        this.close(screen);
        then?.();
      });
    };
    const rows = [
      {
        label: "New game",
        help: "Start from the beginning.",
        go: () => leave(() => this.newGame()),
      },
      { label: "Load file", help: "Open a saved game.", go: loadFile },
    ];
    if (last)
      rows.unshift({
        label: "Continue",
        help: "Carry on where you left off.",
        go: () => leave(() => this.load(again() ?? last)),
      });
    const screen = title(() => this.clock, rows, this.calm);
    this.screens.push(screen);
  }

  /** `then` runs once it is closed. */
  say(pages: string[][], then = () => {}) {
    this.motion = null;
    const screen = say(
      pages.map((lines) =>
        lines.map((line) =>
          line
            .replaceAll("{name}", () => this.name)
            .replaceAll("{starter}", () => starterName(this)),
        ),
      ),
      () => this.clock,
      () => {
        this.close(screen);
        // The second of a double tap on a message must not pick what was under it.
        this.tapsFrom = this.clock + 300;
        then();
      },
      this.calm,
    );
    this.screens.push(screen);
  }
  open(screen: Screen) {
    // A direction still held must not move the new cursor, nor a double tap pick from it.
    this.repeatAt = Infinity;
    this.tapsFrom = this.clock + 300;
    this.screens.push(screen);
  }
  close(screen: Screen) {
    this.screens = this.screens.filter((s) => s !== screen);
  }
  private openMenu() {
    const screen = menu(
      [
        {
          label: "Team",
          help: "Your creatures.",
          go: () => {
            if (this.party.length) openTeam(this, this.party);
            else this.say([[NOBODY]]);
          },
        },
        { label: "Bag", help: "What you carry.", go: () => openBag(this) },
        { label: "Index", help: "Creatures you have seen.", go: () => openIndex(this) },
        {
          label: "Map",
          help: "The region and where you are.",
          go: () => {
            if (this.world.flags.has("home-map")) this.openMap();
            else this.say([["You have no map yet."]]);
          },
        },
        { label: "Player", help: "Name, money and badges.", go: () => this.openPlayer() },
        { label: "Save", help: "Save or open a file.", go: this.openSaves },
        { label: "Options", help: "Screen, buttons and sound.", go: () => this.openOptions() },
        { label: "Testing", help: "Tools for this map.", go: this.openTests },
      ],
      this.menuAt,
      (at) => {
        this.menuAt = at;
        this.close(screen);
      },
    );
    this.motion = null;
    this.open(screen);
    this.sound("menu");
  }

  private openMap() {
    const screen = regionMap(this.at.zone, () => {
      this.close(screen);
      // The second of a double tap must not pick from the menu under it.
      this.tapsFrom = this.clock + 300;
    });
    this.open(screen);
  }

  private openPlayer() {
    const badges = this.badges.map((id) => {
      const { name, ability, says } = BADGES[id];
      return {
        label: name,
        value: () => capital(ability),
        help: says.at(-1)!.join(" "),
        badge: id,
      };
    });
    const none = { label: "No badges yet", help: "Win at a gym to get one." };
    openFacts(this, WIDE, [
      { label: "Name", value: () => this.name, help: "What people call you." },
      { label: "Money", value: () => amount(this.money), help: "What you have to spend." },
      ...(badges.length ? badges : [none]),
    ]);
  }

  private openOptions() {
    const screen = options(this.settings, () => this.close(screen));
    this.open(screen);
  }

  /** Returns what closes it. */
  openBattle(driver: Driver): () => void {
    this.motion = null;
    this.repeatAt = Infinity;
    const screen = battle(
      driver,
      () => this.room,
      () => this.clock,
    );
    this.screens.push(screen);
    return () => this.toMap(screen);
  }
  /** Back to the map. Whatever is still held, or pressed twice, was meant for the screen. */
  private toMap(screen: Screen) {
    this.close(screen);
    this.stale = true;
    this.quietUntil = this.clock + 300;
  }
  /** Test tool: a battle that leaves the game as it was. */
  openSample({ you, foe, look }: Sample, random: Random = Math.random) {
    this.stop();
    const close: () => void = this.openBattle(
      fight(this, newBattle([you], [foe]), look, random, () => close()),
    );
  }

  /**
   * `then` runs if it isn't lost, with the places in the party that `evolve` should ask. `lost` runs
   * if it is.
   */
  private startBattle(
    foes: Creature[],
    then: (places: number[], end: BattleEnd) => void,
    trainer?: Opponent,
    lost = () => this.retreat(),
  ) {
    this.wildSteps = 0;
    const open = () => {
      const close: () => void = this.openBattle(
        fight(
          this,
          newBattle(this.party, foes, !trainer),
          this.look,
          this.random,
          (end) =>
            // The party and bag change only here, all at once, so half a battle can't be saved.
            this.dip(() => {
              close();
              const { team } = end.sides.you;
              const places = ready(this.party, team);
              this.party = team;
              this.bag = without(this.bag, end.spent);
              // Only those that were sent in, which happens in order.
              for (const { species } of end.sides.foe.team.slice(0, end.sides.foe.active + 1))
                mark(this, species, "seen");
              if (end.over === "lost") lost();
              else then(places, end);
            }),
          trainer,
        ),
      );
    };
    this.dip(open, trainer ? "bars" : "iris");
  }
  /** What a tile has in the wild, if anything, against the party. True if there was something. */
  private wildBattle(at = this.at, ground = groundAt(this.world, at)): boolean {
    if (!this.canFight) return false;
    if (ground && ground !== "rod") this.wildSteps++;
    const found = meet(this.world, at, this.when, this.random, this.wildSteps, ground);
    if (!found) return false;
    this.startBattle([create(found.who, found.level, this.random)], (places, { sides, over }) => {
      if (over === "won") this.evolve(places);
      if (over === "caught") this.keep(sides.foe.team[sides.foe.active], () => this.evolve(places));
    });
    return true;
  }
  private cast(at: Place) {
    if (!this.canFight) return this.say([["None of your creatures", "can battle right now."]]);
    this.sound("splash");
    const pull = () => {
      // Someone may have seen the hero meanwhile.
      if (this.staged || this.wildBattle(at, "rod")) return;
      this.say([["Nothing took the bait."]]);
    };
    if (this.calm) pull();
    else this.travel("slide", this.at, CAST, pull);
  }
  /** Fish or surf. */
  private askWater(to: Place) {
    const back = () => this.toMap(screen);
    const pick = (offer: Act) => () => {
      back();
      if (!this.busy) this.perform(offer);
    };
    const rows = [
      { label: "Fish", help: "Cast your rod.", go: pick({ does: "fish", at: to }) },
      { label: "Surf", help: "Go out on the water.", go: pick({ does: "surf", to }) },
    ];
    const screen = openSlow(this, optionsFrame(rows.length), rows, back);
  }
  /**
   * For a scene. Does nothing if they are beaten, or if nobody in the party has health. True if a
   * battle started.
   */
  fightTrainer(zone: ZoneId, id: string): boolean {
    const person = ZONES[zone].people[id];
    const trainer = person?.trainer;
    if (!trainer || this.world.flags.has(trainer.id) || !this.canFight) return false;
    const foes = trainer.team.map(({ who, level }) => create(who, level, this.random));
    const won = (places: number[]) => {
      const prize = prizeOf(person);
      this.money = Math.min(MONEY.most, this.money + prize);
      this.world.flags.add(trainer.id);
      this.say([[`You got ${amount(prize)} for winning.`]], () => this.evolve(places));
    };
    const { tune } = TRAINER_KINDS[person.who];
    const opponent = { name: titleOf(person), skill: trainer.skill, tune };
    // With steps for a loss, the scene goes on instead.
    this.startBattle(foes, won, opponent, trainer.loses && (() => {}));
    return true;
  }
  /**
   * Asks those in these places, in turn, whether to evolve. For after a battle that wasn't lost, or
   * for an `item`, which the first of them uses up if it changes.
   */
  evolve([at, ...rest]: number[], item?: ItemId): void {
    if (at === undefined) return;
    const creature = this.party[at];
    const to = item ? becomes(creature.species, item) : evolutionOf(creature, this.gyms);
    if (!to) return this.evolve(rest);
    const close: () => void = this.openBattle(
      evolution(this, creature, to, this.look, (changed) => {
        if (changed) {
          mark(this, creature.species, "caught");
          this.party = this.party.with(at, changed);
          if (item) this.bag = withMore(this.bag, item, -1);
        }
        this.dip(() => {
          close();
          // The new form may be ready too.
          this.evolve(changed ? [at, ...rest] : rest);
        });
      }),
    );
  }
  /** From the bag. Closes it and the menu first, so nothing is left under the battle screen. */
  evolveWith(at: number, item: ItemId) {
    this.screens = [];
    this.evolve([at], item);
  }
  /** It is yours before it is named, so nothing that happens then can lose it. `then` runs last. */
  keep(creature: Creature, then: () => void) {
    const to = addCaught(this, creature);
    this.askName(creature, () => {
      if (to === "kept") {
        const box = boxName(this.boxes, Math.floor((this.kept.length - 1) / BOX));
        this.say([["Your team is full."], wrap(`${nameOf(creature)} went to ${box}.`, 139)], then);
      } else then();
    });
  }
  /** Names this very object, so it must be the one in the party or a box. */
  private askName(creature: Creature, then: () => void) {
    const screen = naming(
      `Name your ${SPECIES[creature.species].name}?`,
      (name) => {
        if (name) creature.name = name;
        this.toMap(screen);
        then();
      },
      () => this.clock,
    );
    this.open(screen);
  }
  /** As with `keep`, it is yours before any of this is shown. */
  private hatch(at: number) {
    const creature = hatched(this.party[at]);
    this.party = this.party.with(at, creature);
    mark(this, creature.species, "caught");
    const close: () => void = this.openBattle(
      hatching(this, creature, this.look, () =>
        this.dip(() => {
          close();
          this.askName(creature, () => {});
        }),
      ),
    );
  }
  /** For a scene. Heals the team, and makes this the safe place. */
  rest(safe: Place) {
    this.jingle("healed");
    this.dip(() => {
      this.party = this.party.map(healed);
      this.safe = safe;
    });
  }
  private retreat() {
    const lost = Math.floor(this.money / 10);
    this.money -= lost;
    this.cutscene = null;
    this.party = this.party.map(healed);
    this.arrive(this.safe, "edge");
    this.biking = this.lamp = false;
    this.dir = "down";
    const cost = lost ? [[`You lost ${amount(lost)}.`]] : [];
    this.say([["You hurry back to safety."], ...cost]);
  }

  /**
   * Play a scene, once any step under way is over. It takes the place of one already playing. `talker`
   * turns to the hero, and `zone` is where the people in it are, if not where the hero is.
   */
  play(steps: Step[], talker?: string, zone?: ZoneId) {
    this.cutscene = new Cutscene(this, steps, talker, zone);
  }

  private perform(offer: Act) {
    this.motion = null;
    if (offer.does === "talk") {
      this.sound("select");
      const { id, person } = personAt(this.world, offer.at)!;
      // Nobody announces a battle that can't start, or acts as if it was won.
      const unbeaten = person.trainer && !this.world.flags.has(person.trainer.id);
      const who =
        unbeaten && !this.canFight ? { ...person, trainer: undefined, talks: [] } : person;
      this.play(talkTo(who, this.facts, id), id, offer.at.zone);
    } else if (offer.does === "read") {
      this.sound("select");
      const sign = signAt(offer.at);
      // Nobody turns: a sign has no one to.
      if (sign?.talks) this.play(talkTo(sign, this.facts, ""), undefined, offer.at.zone);
      else this.say(wordsAt(offer.at, this.facts), sign?.opens && (() => openBoxes(this)));
    } else if (offer.does === "fish") this.cast(offer.at);
    else if (offer.does === "surf" && offer.fish) this.askWater(offer.to);
    else if (offer.does === "surf" && !this.calm) {
      this.biking = false;
      this.travel("board", offer.to, BOARD);
    } else if ("to" in offer) {
      this.sound(offer.does === "surf" ? "splash" : "waterfall");
      this.biking = false;
      this.travel(offer.does === "surf" ? "walk" : "slide", offer.to, WALK);
    } else if (offer.does === "take") {
      const { zone, x, y } = offer.at;
      const [, , item] = Object.values(ZONES[zone].items).find(([i, j]) => i === x && j === y)!;
      clear(this.world, offer);
      this.bag = withMore(this.bag, item, 1);
      this.changes++;
      this.jingle("found");
      this.say(gained("found", item));
    } else {
      clear(this.world, offer);
      this.changes++;
      const breaks = offer.does === "cut" || offer.does === "smash";
      if ((breaks && !this.calm) || offer.does === "whirl")
        this.effects.push({ kind: offer.does, at: offer.at, spent: 0 });
      this.sound(offer.does);
    }
  }

  /** Go to a tile straight ahead, or stay on this one. */
  private travel(how: Motion["how"], to: Place, ms: number, after?: () => void) {
    let far = 0;
    for (let at = this.at; keyOf(at) !== keyOf(to); at = ahead(at, this.dir)) far++;
    const [dx, dy] = DIRS[this.dir];
    this.motion = {
      how,
      to,
      by: [dx * far, dy * far],
      spent: 0,
      ms: ms * Math.max(1, far),
      after,
    };
    this.foot ^= 1;
  }

  /** For a scene: one step at walking pace, whatever is held. */
  stride(dir: Dir) {
    this.dir = dir;
    this.travel("walk", ahead(this.at, dir), WALK);
  }
  /** Be on another tile, in this zone or one joined to it. */
  moveTo(to: Place) {
    if (to.zone !== this.at.zone) this.arrive(to, "join");
    else this.at = to;
  }

  private pace(dir: Dir) {
    if (this.surfing) return WALK;
    if (!this.biking) return this.running ? RUN : WALK;
    return isSlope(this.world, this.at) && dir !== "down" ? WALK : BIKE;
  }

  /** Start the next step, if there is one to take. */
  private begin(): boolean {
    const scene = sceneAt(this.at, this.facts, this.ran, this.canFight);
    if (scene) {
      this.ran.add(scene);
      this.play(scene.do);
      return false;
    }
    const { spotter } = this;
    if (spotter) {
      const { id } = spotter;
      this.jingle("spotted");
      this.play([
        { do: "wait", ms: SPOTTED },
        { do: "walk", who: id, to: "hero" },
        { do: "turn", who: "hero", to: id },
        ...talkTo(ZONES[this.at.zone].people[id], this.facts, id),
      ]);
      return false;
    }
    const rolling = this.biking && isSlope(this.world, this.at);
    const held = this.stale ? null : this.held;
    const dir = held ?? (rolling ? "down" : null);
    if (!dir) {
      this.still = true;
      return false;
    }
    const turned = dir !== this.dir;
    this.dir = dir;
    if (turned) this.leaned = 0;
    if (turned && this.still && held) {
      this.still = false;
      this.motion = { how: "turn", to: this.at, by: [0, 0], spent: 0, ms: TURN };
      return true;
    }
    this.still = false;

    const stop = sceneAt(this.at, this.facts, this.ran, this.canFight, dir);
    if (stop) {
      this.play(stop.do);
      return false;
    }

    let step = move(this.world, this.at, dir, this.can);
    if (
      step.how === "bump" &&
      this.leaned >= MAKE_WAY &&
      this.crowd.makeWay(this.world, this.at, dir, this.can)
    )
      step = move(this.world, this.at, dir, this.can);
    if (step.how === "dark" && held && !this.warned) {
      this.warned = true;
      this.say([["It’s too dark to go on", "without a light."]]);
    } else if (step.how === "bump" || step.how === "dark") {
      // Rolling into something with no key held should not walk on the spot.
      if (!held) return false;
      if (this.clock - this.bumpedAt >= BUMP_EVERY) {
        this.bumpedAt = this.clock;
        this.sound("bump");
      }
      // Stops short when it is time for someone to make way.
      const left = MAKE_WAY - this.leaned;
      this.travel("bump", this.at, left > 0 ? Math.min(RUN, left) : RUN);
    } else if (step.how === "push") {
      this.changes++;
      // The world has already moved it; a filled hole no longer has a boulder on it.
      const fills = tileAt(this.world, step.to) !== "O";
      this.sound("push");
      this.biking = false;
      this.travel("push", step.from, PUSH);
      this.motion!.boulder = { from: step.from, to: step.to, fills };
    } else if (step.how === "hop") {
      this.sound("jump");
      this.travel("hop", step.to, HOP / 2);
    } else if (step.how === "slide") {
      this.sound(tileAt(this.world, ahead(this.at, dir)) === "Y" ? "waterfall" : "slide");
      this.travel("slide", step.to, SLIDE);
    } else if (step.how === "walk") this.travel("walk", step.to, this.pace(dir));
    else if (tileAt(this.world, this.at) === "m") this.leave(step.to);
    else {
      const { to, how } = step;
      this.travel("walk", ahead(this.at, dir), this.pace(dir), () =>
        how === "edge" ? this.arrive(to, "edge") : this.leave(to),
      );
    }
    return true;
  }

  private leave(to: Place) {
    this.motion = null;
    const tile = tileAt(this.world, this.at);
    this.sound(WAY_SOUNDS[tile] ?? (this.kind === "inside" ? "door" : "stairs"));
    if (this.calm) this.arrive(to);
    else this.fade = { spent: 0, to };
  }
  private arrive(to: Place, how: "way" | "edge" | "join" = "way") {
    if (how !== "join") this.entries++;
    if (how === "edge" || to.zone !== this.at.zone) {
      // Over a join the zone left is still in sight, so its bushes stay cut until a door.
      reset(this.world, this.at.zone, how === "join");
      if (how !== "join") this.world.cleared.clear();
      this.effects = [];
    }
    this.at = to;
    this.wildSteps = 0;
    this.ran.clear();
    // Over a join, whoever may be in sight stays where they are.
    const near = how === "join" ? around(to.zone) : [];
    const far = Object.keys(ZONES).filter((id) => !near.some(({ zone }) => zone === id));
    gather(this.world, this.when, to, far);
    gatherUnseen(this.world, this.when, to, near);
    this.changes++;
    if (this.kind === "inside" || !this.rides) this.biking = false;
    if (!isLampPlace(this.at)) this.lamp = false;
  }

  private finish(motion: Motion) {
    const before = this.at;
    this.motion = null;
    // First, because it clears the effects of the zone left behind.
    this.moveTo(motion.to);
    // Being walked about by a scene sets nothing off.
    const moved = !this.cutscene && keyOf(before) !== keyOf(this.at);
    if (moved) this.ran.clear();
    if (motion.how === "hop") this.sound("land");
    if (motion.how === "board") {
      this.sound("splash");
      this.effects.push({ kind: "splash", at: motion.to, spent: 0 });
    }
    if (motion.how === "push") this.changes++;
    if (motion.boulder?.fills) this.sound("fill");
    if (moved && isTallGrass(this.world, this.at)) this.sound("grass");
    if (moved) countStep(this, this.random);
    if (motion.after) motion.after();
    else if (moved && !this.staged) {
      const due = this.party.findIndex(({ egg }) => egg === 0);
      if (due < 0) this.wildBattle();
      else this.hatch(due);
    }
  }

  tick(ms: number) {
    this.advance(ms);
    // After the hero, so nobody takes a tile the hero is about to step to.
    const taken = this.motion ? [this.at, this.motion.to] : [this.at];
    this.crowd.tick(this.world, ms, taken, !this.top && !this.fade && !this.staged);
  }
  private advance(ms: number) {
    this.clock += ms;
    for (const effect of this.effects) effect.spent += ms;
    this.effects = this.effects.filter((effect) => effect.spent < EFFECT);
    if (this.fade) {
      const fade = this.fade;
      fade.spent += ms;
      if (this.fade.to && this.fade.spent >= FADE) {
        this.arrive(this.fade.to);
        this.fade.to = null;
      }
      const { done } = fade;
      if (done && fade.spent >= (fade.wipe ? WIPES[fade.wipe].ms : FADE)) {
        fade.done = undefined;
        // Black by now, so it fades back in like any dip.
        if (fade.wipe) Object.assign(fade, { wipe: undefined, spent: FADE });
        done();
        // Loading a save stops everything, but the picture still has to fade back in.
        this.fade = fade;
      }
      if (!this.fade.wipe && this.fade.spent >= FADE * 2) this.fade = null;
      return;
    }
    if (this.top) {
      // A direction held since before there was a cursor must not move it.
      if (!this.top.move) this.repeatAt = Infinity;
      if (this.held && this.top.move && this.clock >= this.repeatAt) {
        this.repeatAt = this.clock + REPEAT;
        this.steer(this.held);
      }
      if (this.top.kind === "battle") this.top.tick(ms);
      return;
    }
    // Spare time carries into the next step, so speed does not depend on the frame rate.
    for (let left = ms; left > 0 && !this.top && !this.fade;) {
      if (!this.motion && this.cutscene) {
        this.cutscene.tick(left);
        // The hero is let go on the next tick.
        if (this.cutscene.done) this.cutscene = null;
      } else if (!this.motion && !this.begin()) return;
      const motion = this.motion as Motion | null;
      if (!motion) return;
      const used = Math.min(left, motion.ms - motion.spent);
      motion.spent += used;
      this.leaned = motion.how === "bump" ? this.leaned + used : 0;
      left -= used;
      if (motion.spent >= motion.ms) this.finish(motion);
    }
  }

  /**
   * Where the hero is, in tiles of `at.zone` even halfway into the next, with `lift` in pixels for a
   * hop and `lean` for a push.
   */
  get spot() {
    const m = this.motion;
    const { x, y } = this.at;
    if (!m) return { x, y, lift: 0, lean: [0, 0], frame: 0 };
    const t = m.spent / m.ms;
    const [dx, dy] = m.by;
    if (m.how === "push") {
      // Follow the boulder, leaning into it and driving with the feet.
      const by = Math.min(2, Math.sin(t * Math.PI) * 3);
      return {
        x: x + dx * t,
        y: y + dy * t,
        lift: 0,
        // Pixels for the hero alone, so the camera does not lurch.
        lean: [dx * by, dy * by],
        frame: 3 + (Math.floor(t * 4) % 2),
      };
    }
    if (m.how === "board") {
      const a = Math.max(0, (m.spent - CROUCH) / (m.ms - CROUCH));
      return {
        x: x + dx * a,
        y: y + dy * a,
        // Ends at the height he rides the raft at, so landing does not jump.
        lift: a && Math.sin(a * Math.PI) * 9 + a * 3,
        lean: [0, a ? 0 : 1],
        frame: 0,
      };
    }
    const strides = m.how === "slide" || m.how === "turn" || m.how === "hop";
    return {
      x: x + dx * t,
      y: y + dy * t,
      lift: m.how === "hop" ? Math.sin(t * Math.PI) * 10 : 0,
      lean: [0, 0],
      frame: strides || t >= 0.6 ? 0 : 1 + this.foot,
    };
  }
  /** Everyone who may be in sight, in tiles of `at.zone`. `who` is a people sheet. */
  get people(): {
    who: string;
    dir: Dir;
    frame: number;
    x: number;
    y: number;
    rides?: true;
  }[] {
    return around(this.at.zone).flatMap((near) =>
      (this.world.people[near.zone] ?? []).map((one) => {
        const { x, y, frame } = this.crowd.look(one);
        const { who, rides } = ZONES[near.zone].people[one.id];
        return { who, dir: one.dir, frame, x: near.x + x, y: near.y + y, ...(rides && { rides }) };
      }),
    );
  }
  /** The water the hero is jumping to, where the raft waits for him. */
  get boarding() {
    if (this.motion?.how !== "board") return null;
    const [dx, dy] = this.motion.by;
    return { x: this.at.x + dx, y: this.at.y + dy };
  }
  /** A boulder between two tiles, while it is being pushed. */
  get rolling() {
    const m = this.motion;
    if (!m?.boulder) return null;
    const { from, to, fills } = m.boulder;
    // The hero's pace, so the two stay together.
    const t = m.spent / m.ms;
    return {
      to,
      fills,
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    };
  }
  /** The shape closing over the map, and how far it has got, from 0 to 1. */
  get wipe() {
    const { wipe, spent } = this.fade ?? {};
    return wipe ? { shape: wipe, part: Math.min(1, spent! / WIPES[wipe].ms) } : null;
  }
  /** 0 is clear, 1 is black. */
  get darkness() {
    if (!this.fade || this.fade.wipe) return 0;
    return 1 - Math.abs(this.fade.spent - FADE) / FADE;
  }
  get unlit() {
    return isUnlit(this.at) && !this.lamp;
  }

  /** Test tool: stand next to a numbered spot, facing it. */
  jump(spot: number) {
    const [, zone, x, y] = SPOTS[spot];
    const place = nearest(this.world, { zone, x, y });
    if (!place) return;
    this.stop();
    if (place.zone !== this.at.zone) this.arrive(place);
    this.at = place;
    if (this.surfing) this.biking = false;
    this.dir = facing(place, { zone, x, y }) ?? this.dir;
  }
  /** Tells the story, asks who you are, then wakes you in your room. */
  newGame() {
    this.restart();
    this.at = this.safe = HOME;
    this.abilities = new Set();
    this.party = [];
    this.world.flags.add("new-game");
    gather(this.world, this.when, this.at);
    const wake = () =>
      this.dip(() => {
        this.stage = null;
        this.say([["{name}! Are you up?", "Come downstairs!"]]);
      });
    introduce(this, () =>
      askWho(this, (hero, name) => {
        this.hero = hero;
        this.name = name;
        // A direction still held was meant for the questions.
        this.stale = true;
        tell(this, "bye", [["{name}, come by my lab.", "I’ve got something for you."]], wake);
      }),
    );
  }
  /** Carry on from a save. */
  load(state: State) {
    this.stop();
    Object.assign(this, state);
  }
  /** Test tool: put everything back, items included. */
  restart() {
    this.stop();
    this.world = newWorld({ flags: new Set(), when: this.when });
    this.at = this.safe = START;
    this.party = [starter()];
    this.kept = [];
    this.dayCare = noDayCare();
    this.boxes = [];
    this.seen = new Set();
    this.caught = new Set();
    this.money = MONEY.start;
    this.name = NAME;
    this.bag = new Map(BAG.start);
    this.dir = "down";
    this.biking = this.lamp = this.running = false;
    this.changes++;
  }
  private stop() {
    this.motion = this.fade = this.cutscene = null;
    this.ran.clear();
    // A push cut short leaves the picture without its boulder.
    this.changes++;
    this.entries++;
    this.screens = [];
    this.stage = null;
    this.effects = [];
    this.held = null;
    this.wildSteps = 0;
  }
}
