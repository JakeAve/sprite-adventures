// Runs the tests that a push needs: those that import what changed since origin/main. CI runs them
// all. The slow ones run here only when their own area changed.
//   node scripts/push-tests.mjs [--list] [changed files]
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const MAPS = /^src\/map\/(zones\/|(zones|story|trainers|rules|roam|check|staging)\.ts)/;
const STORY = /^src\/play\/(intro|opening|cutscene)\.ts/;
/**
 * The chapters whose tests are about each place. One that isn't here is in all of them. A later
 * chapter also walks through earlier places: `chapters.test.ts` checks the way, and CI the rest.
 */
const CHAPTERS = [
  [/^(valley|room|cave)$/, []], // for trying things, and not joined to the story
  [/^flyleaf-lab$/, [1, 2, 3]],
  [/^flyleaf(-home)?$/, [1, 3]],
  [/^flyleaf/, [1]],
  [/^jotterby-healing$/, [2, 3, 4]], // where most of their walks start
  [/^jotterby/, [2, 3]],
  [/^fold[12]/, [2, 3]],
  [/^cardstoke/, [5]],
  [/^fold4$/, [3, 5]],
  [/^(gusset|kitestring|lake|fold4)/, [3]],
  [/^(pulpwood|waxham)$/, [3, 4]],
  [/^(fold3|pinhole|waxham)/, [4]],
];
const WALKS = /^src\/play\/walkthrough\.ts/;
/** Whether a file is part of a chapter, or with no chapter, of any place in the story. */
const inChapter = (chapter) => ({
  test(file) {
    const zone = /^src\/map\/zones\/(.+)\.ts$/.exec(file)?.[1];
    if (!zone) return [MAPS, STORY, WALKS].some((area) => area.test(file));
    const chapters = CHAPTERS.find(([places]) => places.test(zone))?.[1];
    return !chapters || (chapter ? chapters.includes(chapter) : chapters.length > 0);
  },
});
/** Trainers' teams are in the zones. */
const FIGHTS =
  /^src\/(creatures|battle)\/|^src\/map\/(zones\/|trainers\.ts)|^src\/play\/levels\.ts/;
/** Slow tests, and what each is for. */
const SLOW = {
  "src/map/zones.test.ts": [MAPS],
  "src/map/story.test.ts": [MAPS, STORY],
  "src/play/chapters.test.ts": [inChapter()],
  "src/play/chapter-1.test.ts": [inChapter(1)],
  "src/play/chapter-2.test.ts": [inChapter(2)],
  "src/play/chapter-3.test.ts": [inChapter(3)],
  "src/play/chapter-4.test.ts": [inChapter(4)],
  "src/play/chapter-5.test.ts": [inChapter(5)],
  "src/play/save.test.ts": [MAPS, /^saves\/|^src\/play\/save\.ts/],
  "src/play/stands-out.test.ts": [
    /^sprites\/|^src\/creatures\/species|^src\/play\/(backdrops?|battle|battle-view|stands-out)\.ts/,
  ],
  "src/play/levels-oakub.test.ts": [FIGHTS],
  "src/play/levels-stillet.test.ts": [FIGHTS],
  "src/play/levels-wickling.test.ts": [FIGHTS],
};
/** No test reads these. */
const UNTESTED = /\.md$|^(\.github|\.vite-hooks|\.vscode|public|scripts)\/|^\.gitignore$/;
/** What vitest can follow from a file to its tests. */
const FOLLOWED = /^(src|sprites|saves)\//;

const args = process.argv.slice(2);
const list = args.includes("--list");
const given = args.filter((arg) => arg !== "--list");
const git = (...rest) => execFileSync("git", rest, { encoding: "utf8" }).split("\n");
const changed = (
  given.length ? given : git("diff", "--name-only", "--no-renames", "origin/main...HEAD")
).filter((file) => file && !UNTESTED.test(file));

if (!changed.length) {
  console.log("push-tests: nothing that tests cover has changed");
  process.exit(0);
}

// It reads the art from disk, which vitest can't follow.
if (changed.some((file) => file.startsWith("sprites/"))) changed.push("sprites/sheets.test.ts");

const skipped = Object.keys(SLOW).filter(
  (test) => !changed.some((file) => file === test || SLOW[test].some((area) => area.test(file))),
);
// A file that is gone, or one vitest can't follow, could affect anything.
const all = changed.some((file) => !FOLLOWED.test(file) || !existsSync(file));
console.log(`push-tests: ${all ? "all but the slow tests" : `tests of ${changed.join(", ")}`}`);
if (skipped.length) console.log(`push-tests: left to CI: ${skipped.join(", ")}`);

const { status } = spawnSync(
  "vp",
  [
    "test",
    ...(all ? ["run"] : ["related", ...changed, "--run"]),
    ...skipped.flatMap((test) => ["--exclude", test]),
    ...(list ? ["-t", "no test has this name"] : []),
  ],
  { stdio: "inherit" },
);
process.exit(status ?? 1);
