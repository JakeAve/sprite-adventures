// Draws every sheet and writes its PNG. Run it with `node sprites/build.ts`.
import { writeFileSync } from "node:fs";
import { drawings, faults } from "./drawings.ts";
import { png } from "./lib.ts";

const all = await drawings();
const seen = new Set<string>();
const problems = all.flatMap(({ kind, name, sprite }) => {
  const id = `${kind}/${name}`;
  const found = faults(kind, sprite, name);
  if (!/^[a-z0-9-]+$/.test(name))
    found.push("the name may only have lowercase letters, digits and hyphens");
  if (seen.has(id)) found.push("the name is used twice");
  seen.add(id);
  return found.map((fault) => `${id}: ${fault}`);
});

if (problems.length) {
  console.error(`Nothing was written.\n${problems.join("\n")}`);
  process.exit(1);
}
for (const { kind, name, sprite } of all)
  writeFileSync(new URL(`${kind}/${name}.png`, import.meta.url), png(sprite));
console.log(`Wrote ${all.length} sheets.`);
