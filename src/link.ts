/** What the end of the address asks for: `#map` (or `#map=world`, `#map=in-game`, `#map=planning`), `#gallery`, or `#<kind>=<name>` such as `#save=night-lake`. */
export function link(hash: string) {
  const [kind, name = ""] = hash.replace("#", "").split("=");
  return { kind, name };
}

/** True if it names something to open, whether or not there is such a thing. Then there is no title. */
export const opens = (hash: string): boolean => link(hash).name !== "";
