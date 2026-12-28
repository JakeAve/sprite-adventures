import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, lazyPlugins, type Plugin } from "vite-plus";

const BASE = "/sprite-adventures/";

/**
 * Serves private saves for `#dev-save=<name>`, in development only. They are in the main checkout,
 * so every worktree shares them, and are read afresh each time.
 */
const devSaves = (): Plugin => ({
  name: "dev-saves",
  configureServer(server) {
    server.middlewares.use(`${BASE}dev-saves`, (req, res) => {
      const args = ["rev-parse", "--path-format=absolute", "--git-common-dir"];
      const git = execFileSync("git", args, { encoding: "utf8" }).trim();
      const folder = join(dirname(git), ".claude", "dev-saves");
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
  plugins: lazyPlugins(() => [svelte(), devSaves()]),
});
