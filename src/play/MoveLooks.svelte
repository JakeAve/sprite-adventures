<script lang="ts">
  import { drawFrame, loadSheet, type Sheet } from "../sheets";
  import { arrange, FRAME } from "./battle";
  import { drawLook, lasts, LOOKS, type Look } from "./move-looks";

  let { moving }: { moving: boolean } = $props();

  const { mate, foe, bottom } = arrange(FRAME);
  const [w, h] = [FRAME.w, bottom[1]];
  const SCALE = 2;
  const GROUND = "#a4dc7c";
  /** From the start of one play to the next. */
  const TURN = 1200;

  const nameOf = ({ type, way }: Look) => `${type}, ${way}`;
  const sheets = Promise.all([loadSheet("creatures", "oakub"), loadSheet("creatures", "wickling")]);

  const play =
    ([mine, theirs]: Sheet[], look: Look, atFoe: boolean) =>
    (canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext("2d")!;
      const [from, to] = atFoe ? [mate, foe] : [foe, mate];
      const calm = !moving;
      let shown = false;
      const draw = (ms: number) => {
        const over = ms >= lasts(look, calm);
        if (over && !shown) return;
        shown = !over;
        ctx.fillStyle = GROUND;
        ctx.fillRect(0, 0, w, h);
        drawFrame(ctx, theirs, 0, 0, foe[0], foe[1], "day");
        drawFrame(ctx, mine, 1, 0, mate[0], mate[1] - 6, "day");
        drawLook(ctx, look, from, to, ms, calm);
      };
      draw(0);
      if (calm) return;
      let frame = 0;
      const next = (now: number) => {
        draw(now % TURN);
        frame = requestAnimationFrame(next);
      };
      const observer = new IntersectionObserver((entries) => {
        cancelAnimationFrame(frame);
        if (entries.at(-1)!.isIntersecting) frame = requestAnimationFrame(next);
      });
      observer.observe(canvas);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      };
    };
</script>

{#await sheets then sheets}
  <div class="looks">
    {#each LOOKS as look (look)}
      <figure>
        <figcaption>{nameOf(look)}</figcaption>
        {#each [true, false] as atFoe (atFoe)}
          <canvas
            width={w}
            height={h}
            style:width="{w * SCALE}px"
            aria-label="{nameOf(look)}, {atFoe ? 'at the foe' : 'at you'}"
            {@attach play(sheets, look, atFoe)}
          ></canvas>
        {/each}
      </figure>
    {/each}
  </div>
{:catch}
  <p>The creatures didn't load. Reload the page to try again.</p>
{/await}

<style>
  .looks {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
  }
  figure {
    margin: 0;
  }
  figcaption {
    font-weight: var(--weight-bold);
    text-transform: capitalize;
  }
  canvas {
    max-width: 100%;
    margin-top: var(--space-1);
    image-rendering: pixelated;
  }
</style>
