import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { Game } from "./game";
import { read, toSave } from "./save";

const save = toSave(new Game());
let coarse: boolean;
let share: ReturnType<typeof vi.fn<(data: ShareData) => Promise<void>>>;
let canShare: ((data: ShareData) => boolean) | undefined;
/** The names of the files downloaded. */
let downloads: string[];
let revoke: ReturnType<typeof vi.spyOn>;
/** A new one each test, since it remembers how sharing went. */
let saveFile: typeof import("./save-file").saveFile;

beforeEach(async () => {
  coarse = true;
  share = vi.fn(() => Promise.resolve());
  canShare = () => true;
  downloads = [];
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(pointer: coarse)" && coarse,
  }));
  vi.stubGlobal("navigator", {
    share: (data: ShareData) => share(data),
    get canShare() {
      return canShare;
    },
  });
  vi.stubGlobal("document", {
    createElement: () => ({
      download: "",
      click() {
        downloads.push(this.download);
      },
    }),
  });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:save");
  revoke = vi.spyOn(URL, "revokeObjectURL");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.resetModules();
  ({ saveFile } = await import("./save-file"));
});

afterEach(() => {
  vi.runAllTimers();
  expect(revoke).not.toHaveBeenCalled();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const refusal = (name: string) => () => Promise.reject(new DOMException("no", name));

test("a touch device shares a save file in the tap", async () => {
  const outcome = saveFile(save);
  // Before anything was awaited.
  expect(share).toHaveBeenCalledOnce();
  expect(await outcome).toBe("shared");
  expect(downloads).toEqual([]);
  const [file] = share.mock.calls[0][0].files!;
  expect(file.name).toMatch(/^sprite-adventures-[\d-]+\.json$/);
  expect(file.type).toBe("application/json");
  expect(read(JSON.parse(await file.text())).repairs).toEqual([]);
});

test.each([
  ["a mouse", () => (coarse = false)],
  ["no canShare", () => (canShare = undefined)],
  ["canShare false", () => (canShare = () => false)],
])("%s downloads", async (_, arrange) => {
  arrange();
  expect(await saveFile(save)).toBe("started");
  expect(downloads).toEqual([expect.stringMatching(/\.json$/)]);
  expect(share).not.toHaveBeenCalled();
});

test.each([
  ["NotAllowedError", refusal("NotAllowedError")],
  ["TypeError", () => Promise.reject(new TypeError("no"))],
])("%s downloads at once, and sharing isn't tried again", async (_, answer) => {
  share.mockImplementation(answer);
  expect(await saveFile(save)).toBe("started");
  expect(await saveFile(save)).toBe("started");
  expect(downloads).toHaveLength(2);
  expect(share).toHaveBeenCalledOnce();
});

test("closing the share sheet saves nothing", async () => {
  share.mockImplementation(refusal("AbortError"));
  expect(await saveFile(save)).toBe("canceled");
  expect(downloads).toEqual([]);
  share.mockImplementation(() => Promise.resolve());
  expect(await saveFile(save)).toBe("shared");
});

test("any other error is a failure", async () => {
  share.mockImplementation(refusal("DataError"));
  expect(await saveFile(save)).toBe("failed");
  expect(downloads).toEqual([]);
  coarse = false;
  vi.stubGlobal("document", {
    createElement: () => {
      throw new Error("no");
    },
  });
  expect(await saveFile(save)).toBe("failed");
});

test("a share that never settles doesn't block saving", async () => {
  share.mockImplementation(() => new Promise<void>(() => {}));
  void saveFile(save);
  expect(await saveFile(save)).toBe("started");
  expect(downloads).toHaveLength(1);
  expect(share).toHaveBeenCalledOnce();
});
