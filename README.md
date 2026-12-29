# Sprite Adventures

```sh
npm install
npm run dev
```

`npm run check`, `npm test` and `npm run build` are what CI runs, once for each pull request. A push
runs only the tests of what changed: see `scripts/push-tests.mjs`.

To add or change art, read [`sprites/README.md`](sprites/README.md).

## Walking behind things

People walk behind buildings in every town. What is out of sight is still open ground, so a street is
never shut by a roof, an awning, a lamp or a sign. A new town follows this rule from the start:

- **A town made of tiles** needs nothing. Write a roof as `1`, `2` or `3`, and the map opens all its
  rows but the last, at most two. A lamp or a sign post never blocks anyone.
- **A town drawn as a picture** has `THINGS` in its art file, such as `sprites/tiles/cardstoke.ts`.
  Each says which of its tiles people walk behind. Mark the same tiles `^` in the zone's grid, and
  draw a `-ground` sheet from them, which says what goes in front. A sign on a wall or a shut door is
  `$`, which stays solid.

`npm test` fails when the picture and the grid differ, when a person, a door or a sign is used from
out of sight, and when the only way somewhere goes behind something.

## Saves

A save is a JSON file. Save and open your own from the game's menu, or open one from the title
screen. Continue on the title screen starts from a copy kept in the browser. The game keeps that copy
up to date by itself, after a battle, a door or a scene and when you leave the page. A file stays as
it is.

Continue follows the game you started from the title screen, or last saved or opened as a file.
Opening a link to a save or a battle, or changing anything in the Testing panel, leaves it as it was
until you save to a file or open one.

The files in `saves/` are places to start testing from. Open one from the Testing panel, or with a
link such as <http://localhost:5173/sprite-adventures/#save=night-lake>; reloading the page starts
it again. To make another, copy the closest one and edit it, or save from the menu and move the file
there. `npm test` fails if any of them no longer loads exactly as written.

Private saves go in `.claude/dev-saves/` in the main checkout, which git ignores. `npm run dev` opens
them with `#dev-save=<name>` and lists them in the Testing panel; the published game never has them.

When you add something the game should remember, add it to `src/play/save.ts`, which says when a
change needs a new version.
