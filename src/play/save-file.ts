import type { Save } from "./save";

/**
 * What is known about a save handed over as a file. "started" is a download, which the page is never
 * told the end of.
 */
export type Outcome = "shared" | "started" | "canceled" | "failed";

/** A share that hasn't settled. It may never, so meanwhile saves are downloaded. */
let sharing = false;
/** The browser said no to sharing the file, so don't ask again. */
let refused = false;

/** Call it straight from the tap: a browser only shares during one. */
export async function saveFile(save: Save): Promise<Outcome> {
  // Nothing may be awaited before `share`.
  try {
    // Swedish dates sort: 2026-12-26 14:05:33.
    const now = new Date().toLocaleString("sv").replace(/[ :]/g, "-");
    const file = new File([JSON.stringify(save, null, 2)], `sprite-adventures-${now}.json`, {
      type: "application/json",
    });
    // A mouse gets a download, which it knows better than a share sheet.
    if (
      !sharing &&
      !refused &&
      matchMedia("(pointer: coarse)").matches &&
      navigator.canShare?.({ files: [file] })
    ) {
      sharing = true;
      try {
        await navigator.share({ files: [file] });
        return "shared";
      } catch (error) {
        const { name } = error as Error;
        if (name === "AbortError") return "canceled";
        // Chrome says it can share any file, then refuses a `.json` one.
        if (name !== "NotAllowedError" && name !== "TypeError") throw error;
        refused = true;
      } finally {
        sharing = false;
      }
    }
    download(file);
    return "started";
  } catch (error) {
    console.warn("Save not written:", error);
    return "failed";
  }
}

function download(file: File) {
  const a = document.createElement("a");
  // Never revoked: some browsers start the download late, and it goes with the page.
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
}
