import type { ZoneFile } from "../zones";
import cave from "./kitestring";

/** Only for old saves, like `kitestring3`. */
export default {
  ...cave,
  ways: { out: { at: [3, 5], to: "gusset/outside-cave" } },
} satisfies ZoneFile;
