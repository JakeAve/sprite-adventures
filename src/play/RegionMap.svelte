<script lang="ts" module>
  import type { Spot } from "../map/zones";
  import { pageX as X, pageY as Y } from "./region";

  const INK = "#3a2a1c";
  const PAPER = "#f3e6c6";
  const EDGE = "#6a4f33";
  const NAME = `class="name" font-size="30" font-weight="700" fill="${INK}" paint-order="stroke" stroke="${PAPER}" stroke-width="6" stroke-linejoin="round"`;
  const SMALL = `class="small" font-size="19" font-style="italic" fill="#6a533a" paint-order="stroke" stroke="${PAPER}" stroke-width="5" stroke-linejoin="round"`;

  /** The land, as SVG. The order of the random numbers is the drawing: don't change it. */
  function draw() {
    let out = "";
    const add = (s: string) => {
      out += s;
    };
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const smooth = (pts: Spot[], close = false) => {
      const p = pts.map(([x, y]): Spot => [X(x), Y(y)]),
        n = p.length;
      let d = `M${p[0]}`;
      for (let i = 0; i < (close ? n : n - 1); i++) {
        const a = p[(i - 1 + n) % n],
          b = p[i],
          c = p[(i + 1) % n],
          e = p[(i + 2) % n];
        const a2 = !close && i == 0 ? b : a,
          e2 = !close && i == n - 2 ? c : e;
        d += `C${b[0] + (c[0] - a2[0]) / 6},${b[1] + (c[1] - a2[1]) / 6} ${c[0] - (e2[0] - b[0]) / 6},${c[1] - (e2[1] - b[1]) / 6} ${c}`;
      }
      return d + (close ? "Z" : "");
    };
    add(`<defs>
<filter id="torn" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence baseFrequency=".045" numOctaves="4" seed="3"/><feDisplacementMap in="SourceGraphic" scale="20"/></filter>
<filter id="wob"><feTurbulence baseFrequency=".03" numOctaves="3" seed="9"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
<filter id="grain"><feTurbulence baseFrequency=".8" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 0 .5 -.18"/></filter>
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
<radialGradient id="sea" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#8fb9bd"/><stop offset="1" stop-color="#4f7f93"/></radialGradient>
<radialGradient id="lake"><stop offset=".2" stop-color="#5f98b0"/><stop offset="1" stop-color="#93c0c4"/></radialGradient></defs>`);
    add(`<rect width="600" height="1100" fill="url(#sea)"/>`);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 600,
        y = rnd() * 1100;
      add(
        `<path d="M${x},${y}q6,-5 12,0t12,0" fill="none" stroke="#e8f1ea" stroke-opacity=".35" stroke-width="1.6"/>`,
      );
    }
    const coast: Spot[] = [
      [1, 12],
      [9, 11.5],
      [17, 12.5],
      [25, 11],
      [28, 14],
      [28, 30],
      [28, 45],
      [28, 53],
      [24, 55.5],
      [20, 55],
      [17, 52.8],
      [13, 54.5],
      [8, 55.3],
      [3.5, 54.5],
      [2, 50],
      [3.5, 45],
      [1.2, 40],
      [1.6, 33],
      [0.2, 27],
      [1.5, 20],
    ];
    for (const [w, o] of [
      [34, 0.18],
      [20, 0.28],
      [9, 0.4],
    ])
      add(
        `<path d="${smooth(coast, true)}" fill="none" stroke="#eaf3e8" stroke-opacity="${o}" stroke-width="${w}" filter="url(#torn)"/>`,
      );
    add(
      `<g filter="url(#torn)"><path d="${smooth(coast, true)}" fill="#f3e6c6" stroke="#6a4f33" stroke-width="3"/></g>`,
    );
    // Washes of color.
    const wash = (x: number, y: number, rx: number, ry: number, c: string, o = 0.55) =>
      add(
        `<ellipse cx="${X(x)}" cy="${Y(y)}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}" filter="url(#blur)"/>`,
      );
    wash(11, 50, 230, 60, "#b9c27a");
    wash(6, 44, 80, 140, "#a9bb6c");
    wash(6, 35, 100, 80, "#8fa35a", 0.7);
    wash(12, 24, 100, 120, "#7e9c55", 0.75);
    wash(15, 30, 120, 60, "#8fa860", 0.6);
    wash(6, 19, 100, 80, "#b4a387");
    wash(24, 25, 70, 330, "#b79f80", 0.7);
    wash(20, 50, 110, 70, "#c3c57e");
    wash(14, 16, 110, 50, "#d8bd63", 0.6);
    // The lake and its waterfall.
    const lake: Spot[] = [
      [12, 41],
      [14, 39.6],
      [14.4, 37],
      [16, 36.8],
      [16.8, 39.8],
      [19.5, 40.5],
      [20.4, 43.5],
      [18, 46],
      [15, 45.6],
      [12.2, 44.5],
    ];
    add(`<g filter="url(#wob)"><path d="${smooth(lake, true)}" fill="url(#lake)" stroke="#3c6676" stroke-width="3"/>
<path d="${smooth([
      [16.6, 45.6],
      [17.4, 47.5],
      [16.4, 49.3],
      [17, 52.8],
      [16.6, 54.6],
    ])}" fill="none" stroke="#3c6676" stroke-width="10" stroke-linecap="round"/>
<path d="${smooth([
      [16.6, 45.6],
      [17.4, 47.5],
      [16.4, 49.3],
      [17, 52.8],
      [16.6, 54.6],
    ])}" fill="none" stroke="#93c0c4" stroke-width="6" stroke-linecap="round"/></g>`);
    for (let i = 0; i < 9; i++) {
      const x = X(13 + rnd() * 6),
        y = Y(41 + rnd() * 3.6);
      add(
        `<path d="M${x},${y}h${10 + rnd() * 14}" stroke="#eef5ee" stroke-width="1.6" opacity=".7"/>`,
      );
    }
    for (let i = -1; i <= 1; i++)
      add(`<path d="M${X(16.9) + i * 4},${Y(47.6)}v16" stroke="#fff" stroke-width="1.8"/>`);
    // Roads.
    const road = (pts: Spot[]) =>
      add(
        `<g filter="url(#wob)"><path d="${smooth(pts)}" fill="none" stroke="#fbf4de" stroke-width="10" stroke-linecap="round"/><path d="${smooth(pts)}" fill="none" stroke="#8a5a34" stroke-width="3.4" stroke-dasharray="9 7" stroke-linecap="round"/></g>`,
      );
    road([
      [21, 52],
      [18, 53],
      [14, 52],
      [11, 53],
      [7, 52],
    ]);
    road([
      [7, 52],
      [6, 48],
      [7, 45],
      [5.5, 41],
      [5.5, 36.5],
    ]);
    road([
      [5.5, 36.5],
      [4, 31],
      [5, 27],
      [3.8, 23],
      [5, 19],
    ]);
    road([
      [5, 19],
      [7, 17],
      [10.5, 16.5],
    ]);
    road([
      [10.5, 16.5],
      [11, 20],
      [9.8, 23],
      [12, 26],
      [11.5, 30],
      [13, 32],
      [17, 31.5],
      [19.5, 29.5],
      [19.5, 26],
    ]);
    road([
      [5.5, 36.5],
      [10, 36.5],
      [10, 39],
      [12.3, 40.5],
    ]);
    road([
      [12.3, 40.5],
      [12.8, 37.5],
      [15, 35],
      [17, 31.5],
    ]);
    // Scenery.
    const tree = (x: number, y: number, s: number, c: string) =>
      `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="3" cy="8" rx="9" ry="3" fill="#3a2a1c" opacity=".18"/><path d="M0,3v6" stroke="#5a3d25" stroke-width="2.4"/><path d="M0,-14C9,-12 11,2 4,4C1,6 -5,6 -7,3C-11,-3 -7,-13 0,-14Z" fill="${c}" stroke="#35482a" stroke-width="1.6"/><path d="M-4,-7q2,-4 5,-4" stroke="#dbe3a8" fill="none" stroke-width="1.6"/></g>`;
    const trees: [number, number, number, string][] = [];
    const grove = (x: number, y: number, w: number, h: number, n: number, c: string[]) => {
      for (let i = 0; i < n; i++)
        trees.push([X(x + rnd() * w), Y(y + rnd() * h), 0.75 + rnd() * 0.4, c[i % c.length]]);
    };
    grove(8, 19, 7, 8, 62, ["#6f8f4a", "#809c52", "#5f8045"]);
    grove(13, 29.5, 7, 4, 24, ["#6f8f4a", "#90a85a"]);
    grove(18, 25, 3, 6, 12, ["#809c52"]);
    grove(1.5, 32, 3, 7, 14, ["#4f6f48", "#5f8045"]);
    grove(7, 45, 4, 4, 9, ["#90a85a"]);
    grove(1.8, 44, 2.5, 6, 7, ["#90a85a"]);
    grove(20, 46, 4, 5, 10, ["#90a85a", "#809c52"]);
    grove(12, 47, 3, 2, 5, ["#809c52"]);
    const peak = (x: number, y: number, s: number) =>
      `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30,16L-4,-30L6,-14L12,-20L32,16Z" fill="#cbb594" stroke="#5a442e" stroke-width="2.2" stroke-linejoin="round"/><path d="M-4,-30L6,-14L12,-20L32,16L6,16L2,-6Z" fill="#9c8467"/><path d="M-13,-14L-4,-30L6,-14L12,-20L17,-12L10,-13L6,-7L0,-14Z" fill="#fffdf5" stroke="#5a442e" stroke-width="1.4" stroke-linejoin="round"/></g>`;
    const peaks: [number, number, number][] = [];
    for (let y = 13; y < 50; y += 2.4) {
      peaks.push([X(23 + rnd() * 1.5), Y(y), 0.8 + rnd() * 0.5]);
      peaks.push([X(25.8 + rnd()), Y(y + 1.2), 0.8 + rnd() * 0.5]);
    }
    [
      [2.5, 15.5, 0.75],
      [4, 17, 0.9],
      [2.6, 19.5, 0.7],
      [2.8, 23, 0.6],
      [9.5, 35, 0.8],
      [11, 33.5, 0.65],
    ].forEach(([x, y, s]) => peaks.push([X(x), Y(y), s]));
    [
      ...trees.map((t): [number, string] => [t[1], tree(...t)]),
      ...peaks.map((t): [number, string] => [t[1], peak(...t)]),
    ]
      .sort((a, b) => a[0] - b[0])
      .forEach((t) => add(t[1]));
    for (let i = 0; i < 150; i++) {
      const x = X(2 + rnd() * 19),
        y = Y(14 + rnd() * 39);
      add(
        `<path d="M${x},${y}l2,-5l2,5l2,-4" fill="none" stroke="#8a8a4a" stroke-width="1.3" opacity=".6"/>`,
      );
    }
    const cave = (x: number, y: number) =>
      add(
        `<g transform="translate(${X(x)} ${Y(y)})"><path d="M-22,12C-20,-22 20,-22 22,12Z" fill="#a89478" stroke="#4a3826" stroke-width="2.4"/><path d="M-11,12C-10,-9 10,-9 11,12Z" fill="#2c2119"/></g>`,
      );
    cave(4.4, 19.4);
    cave(10, 36.3);
    const house = (x: number, y: number, c: string) =>
      add(
        `<g transform="translate(${x} ${y})"><ellipse cx="4" cy="11" rx="15" ry="4" fill="#3a2a1c" opacity=".22"/><path d="M-10,0h20v11h-20Z" fill="#fbf1d8" stroke="#4a3826" stroke-width="1.8"/><path d="M-14,1L0,-12L14,1Z" fill="${c}" stroke="#4a3826" stroke-width="1.8" stroke-linejoin="round"/><path d="M-3,11v-7h6v7" fill="#7a5334"/></g>`,
      );
    const town = (x: number, y: number, roofs: string[]) => {
      const cx = X(x),
        cy = Y(y);
      add(
        `<ellipse cx="${cx}" cy="${cy + 4}" rx="50" ry="33" fill="#f6ecd0" stroke="#8a6a44" stroke-width="1.5" stroke-dasharray="3 4"/>`,
      );
      [
        [-22, -10],
        [16, -16],
        [-4, 10],
        [27, 9],
      ].forEach(([dx, dy], i) => house(cx + dx, cy + dy, roofs[i % roofs.length]));
    };
    town(21, 52, ["#4f7fc0", "#c8553c", "#c8553c"]);
    town(7, 52, ["#8a6a9a", "#c8553c"]);
    town(5.5, 36.5, ["#d9a23a", "#4f7a5a"]);
    town(10.5, 16.5, ["#d9a23a", "#e0b84a"]);
    for (const [dx, dy] of [
      [-34, -24],
      [36, -28],
      [8, -34],
      [-44, 12],
    ]) {
      const x = X(5.5) + dx,
        y = Y(36.5) + dy;
      add(
        `<circle cx="${x}" cy="${y}" r="9" fill="#ffe27a" opacity=".45"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff3a8" stroke="#a87820"/>`,
      );
    }
    const label = (x: number, y: number, s: string, c = NAME, a = "middle") =>
      add(`<text ${c} x="${X(x)}" y="${Y(y)}" text-anchor="${a}">${s}</text>`);
    label(20.6, 55, "Flyleaf");
    label(7, 55, "Jotterby");
    label(5.5, 39.6, "Gusset");
    label(10.5, 14.6, "Waxham");
    label(13.6, 51, "Fold 1", SMALL);
    label(8.4, 45, "Fold 2", SMALL, "start");
    label(5.6, 27, "Fold 3", SMALL, "start");
    label(16, 43, "Lake Watermark", SMALL);
    label(11.6, 22.6, "Pulpwood", SMALL);
    label(15.5, 33.6, "Fold 4", SMALL);
    label(10, 38.4, "The Blind Fold", SMALL, "start");
    label(5, 21.9, "Pinhole Cave", SMALL);
    // The compass and the title.
    add(
      `<g transform="translate(58 ${Y(45)})" opacity=".95"><circle r="30" fill="#f3e6c6" stroke="#6a4f33" stroke-width="2"/><path d="M0,-27L6,0L0,27L-6,0Z" fill="#3a2a1c"/><path d="M-27,0L0,-6L27,0L0,6Z" fill="#8a6a44"/><path d="M0,-27L6,0H-6Z" fill="#c8553c"/></g><text x="58" y="${Y(45) - 36}" text-anchor="middle" ${SMALL}>N</text>`,
    );
    add(
      `<g transform="translate(300 40)"><path d="M-130,-24H130L114,0L130,24H-130L-114,0Z" fill="#f3e6c6" stroke="#6a4f33" stroke-width="3"/><text y="11" text-anchor="middle" ${NAME} style="font-size:32px;letter-spacing:3px">THE DECKLE</text></g>`,
    );
    // A nested svg clips: without it a wide screen shows the land spilling past the sea.
    return `<svg width="600" height="1100">${out}</svg>`;
  }
  const LAND = draw();
</script>

<script lang="ts">
  import { placeOn, spokenMap } from "./region";

  let { zone, full, tap }: { zone: string; full: boolean; tap: () => void } = $props();

  const here = $derived(placeOn(zone));
</script>

<!-- Three layers, so the pulse doesn't make the browser paint the land and its filters every frame. -->
<div
  class={["map", { full }]}
  role="img"
  aria-label={spokenMap(zone)}
  onpointerdown={(e) => {
    if (!e.button) tap();
  }}
>
  <div class="page">
    <svg viewBox="0 0 600 1100">{@html LAND}</svg>
    {#if here.spot}
      <svg viewBox="0 0 600 1100">
        <g transform="translate({X(here.spot[0])} {Y(here.spot[1])})">
          <circle class="pulse" r="20" fill="none" stroke="#d8322a" stroke-width="4" />
          <path
            d="M0,0C-6,-14 -18,-22 -18,-36a18,18 0 1 1 36,0C18,-22 6,-14 0,0Z"
            fill="#d8322a"
            stroke="#fff6e4"
            stroke-width="3.5"
          />
          <circle cy="-36" r="7" fill="#fff6e4" />
        </g>
      </svg>
    {/if}
    <svg viewBox="0 0 600 1100">
      <rect width="600" height="1100" filter="url(#grain)" opacity=".55" />
      <rect
        x="90"
        y="1028"
        width="420"
        height="56"
        rx="28"
        fill={PAPER}
        stroke={EDGE}
        stroke-width="3"
      />
      <text class="caption" x="300" y="1064" text-anchor="middle" font-size="25" fill={INK}>
        {here.caption}
      </text>
    </svg>
  </div>
</div>

<style>
  .map {
    grid-area: view;
    container-type: size;
    position: relative;
    box-sizing: border-box;
    background: var(--color-bg);
    font-family: var(--font-map);
  }
  .page {
    position: relative;
    width: 100%;
    height: 100%;
  }
  .page > svg {
    position: absolute;
    width: 100%;
    height: 100%;
    will-change: transform;
  }
  .pulse {
    animation: pulse 1.6s ease-out infinite;
  }
  @keyframes pulse {
    from {
      transform: scale(0.4);
      opacity: 0.9;
    }
    to {
      transform: scale(2.2);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .pulse {
      animation: none;
      opacity: 0;
    }
  }

  /* A short map, as on a phone on its side, is drawn under half size, so the words grow. */
  @container (height < 32rem) {
    .map :global(.name) {
      font-size: 40px;
    }
    .map :global(.small) {
      font-size: 30px;
    }
    .caption {
      font-size: 28px;
    }
  }

  /* Over the whole screen, but under the buttons, which it must not lie behind. */
  .full {
    position: absolute;
    inset: 0;
    z-index: -1;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
  }
  @media (orientation: portrait) {
    /* The A button's top: its size, twice the step it is raised by, and the edge of the screen. */
    .full {
      padding-bottom: calc(
        var(--round) + 2 * var(--space-4) + var(--space-2) +
          max(var(--space-3), env(safe-area-inset-bottom))
      );
    }
  }
</style>
