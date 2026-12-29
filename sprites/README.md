# Sprites

All the art in the game. Each picture is a **sheet**: a PNG, and the code that draws it.
Both are committed. Change the code, never the PNG.

Never copy anything from `art/reference/` into this folder.

## The three kinds

A sheet is a grid of equal cells with no gaps. Its folder says which kind it is.

| Folder       | Cell  | Columns                                              | Rows                  |
| ------------ | ----- | ---------------------------------------------------- | --------------------- |
| `tiles/`     | 16x16 | any number                                           | any number            |
| `people/`    | 12x17 | stand, step 1, step 2; a hero adds push 1 and push 2 | down, up, left, right |
| `creatures/` | 58x56 | front, back                                          | one                   |

- No cell may be empty, except in a `-ground` mask.
- Something bigger than one tile gets its own sheet in `tiles/`, padded to whole cells.
- A creature's sheet is named by its id in `src/creatures/`, such as `oakub`. The battle finds it by that.
- A creature's back is 50 tall and sits on the bottom edge of its cell. `sheet()` puts it there.

## Outdoor tiles

`tiles/outdoor.ts` draws the outdoor sheets and exports their colors, dark to light, for other tile
files to use. `src/map/outdoors.ts` picks the cells.

- **Path, water and fence** have a cell for every mix of open sides. A side is open when the tile
  next to it is something else. Columns: none, left, right, both. Rows: none, top, bottom, both.
- **Roof** columns are left, middle, right. Its rows are ridge, body and eave, for red, then blue,
  then brown.
- **Wall** columns are left, middle, right, window, lit window, door. Its rows are upper wall and
  bottom wall. The lit window has its own cell because the color shift can't brighten a dark one.
- **Lamp** columns are unlit and lit. Its rows are top and bottom.

`tiles/gusset.ts` draws two more lights, which `outdoors.ts` picks too:

- **Lantern** has the same cells as the lamp.
- **Bug jar** is two tiles wide and two tall. Its columns are left and right unlit, then left and right
  lit. Its rows are top and bottom.

`tiles/cardstoke.ts` draws whole maps, not pieces: Cardstoke and the top of its wall, 48 by 48 cells
each. A cell's column and row are the tile's x and y in the zone, so the picture and the zone's grid
must agree. The game draws the people and the town's lamps. The lamps you see from the wall are in its
picture. The `-night` sheets are in night colors already, with the lamplight and lit windows, so the
game does not shift them. The `-later` sheets are the same maps with every change of the story made.
`cardstoke-ground` is a mask, not a picture: it is clear only where a roof or the fountain goes in front of
someone behind it. `city-wall` is the same wall from outside, in cells that repeat, for the zone next door.

## Colors

- Write every color as lowercase `#rrggbb`. A pixel is either solid or clear.
- Draw day colors only. The game shifts them for morning and night: tiles fully, people partly,
  creatures not at all.
- `#ffdc78` stays bright at night, and so does `#fff0b0` on tiles. Use them for lit windows and lamps,
  and not for things that should go dark.
- Don't draw a shadow or an outline. The game adds the shadow.

## Add a sheet

1. Open a `.ts` file in the right folder, or make one. One file can draw several sheets.
2. Draw each frame with the helpers in `lib.ts`. `fromRows()` turns rows of letters into a frame.
   `buf()` makes an empty frame for `rect()`, `poly()`, `ell()` and the rest to draw on.
   For a person, `walker()` in `figure.ts` does steps 2 and 3. Give it a body from `BODIES` or your
   own, the colors, and a front, back and side head. It adds the steps and the view facing right.
3. Put the frames together with `sheet(kind, rows)`, and add it to the file's `SHEETS`:

   ```ts
   export const SHEETS = { grass: () => sheet("tiles", [[plain(), tufts()]]) };
   ```

   This one makes `tiles/grass.png`. Names use lowercase letters, digits and hyphens. Every `.ts`
   file in the three folders must export `SHEETS`.

4. From the top folder of the repo, write the PNGs and test them:

   ```sh
   node sprites/build.ts
   npx vp test run sprites
   ```

   If a sheet breaks a rule, the build says which one and writes nothing.

5. Run `npm run dev` and add `#gallery` to the end of the address. It shows every tile and
   person in the morning, by day and at night, and every creature by day.
6. Commit the code and the PNG together. If you rename or remove a sheet, delete its old PNG.

Import other files here with `.ts` at the end, because Node runs them directly. The game itself
imports only `contract.ts` and the PNGs.
