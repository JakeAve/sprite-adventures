import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, lazyPlugins, type Plugin } from "vite-plus";

const BASE = "/sprite-adventures/";

/** The main checkout's `.claude`, which is private and shared by every worktree. */
const privateFolder = () => {
  const args = ["rev-parse", "--path-format=absolute", "--git-common-dir"];
  return join(dirname(execFileSync("git", args, { encoding: "utf8" }).trim()), ".claude");
};

/** Serves the newest region plan for `#map=planning`, in development only. */
const planningMap = (): Plugin => ({
  name: "planning-map",
  configureServer(server) {
    server.middlewares.use(`${BASE}planning-map`, (_req, res) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      try {
        const folder = join(privateFolder(), "plans", "2026-12-26-region-map");
        const drafts = readdirSync(folder).filter((file) => /^design-region-\d+\.html$/.test(file));
        const newest = drafts.sort((a, b) => a.localeCompare(b, "en", { numeric: true })).at(-1);
        res.end(readFileSync(join(folder, newest!)));
      } catch {
        res.statusCode = 404;
        res.end("There is no planning map on this computer.");
      }
    });
  },
});

/**
 * Serves private saves for `#dev-save=<name>`, in development only. They are in the main checkout,
 * so every worktree shares them, and are read afresh each time.
 */
const devSaves = (): Plugin => ({
  name: "dev-saves",
  configureServer(server) {
    server.middlewares.use(`${BASE}dev-saves`, (req, res) => {
      const folder = join(privateFolder(), "dev-saves");
      const name = /^\/([\w-]+)\.json$/.exec(req.url ?? "")?.[1];
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      try {
        if (name) res.end(readFileSync(join(folder, `${name}.json`)));
        else
          res.end(
            JSON.stringify(
              readdirSync(folder).flatMap((file) => /^([\w-]+)\.json$/.exec(file)?.[1] ?? []),
            ),
          );
      } catch {
        res.statusCode = 404;
        res.end("[]");
      }
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site from /<repo>/
  base: BASE,
  // Only to catch a hang: correct tests run many times slower on a busy computer.
  test: {
    passWithNoTests: true,
    testTimeout: 60_000,
    // Other worktrees have their own copies of the tests.
    exclude: ["**/node_modules/**", "**/.git/**", ".worktrees/**", ".claude/**"],
  },
  staged: {
    "*": "vp check --fix",
  },
  fmt: {},
  lint: {
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "vite-plus/vitest-matcher-types": "error",
    },
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    options: { typeAware: true, typeCheck: true },
  },
  plugins: lazyPlugins(() => [svelte(), devSaves(), planningMap()]),
});
