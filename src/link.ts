/** What the end of the address asks for: `#map`, `#gallery`, or `#<kind>=<name>` such as `#save=night-lake`. */
export function link(hash: string) {
  const [kind, name = ""] = hash.replace("#", "").split("=");
  return { kind, name };
}
