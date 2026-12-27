<script lang="ts">
  import { LINE_HEIGHT, measure } from "./lettering";
  import { wordPicture } from "./view";

  let { text, colour, dpr }: { text: string; colour: string; dpr: number } = $props();

  // A whole number of device pixels per letter pixel, so it stays sharp.
  const scale = $derived(Math.max(1, Math.round(1.75 * dpr)) / dpr);
  const draw = (canvas: HTMLCanvasElement) => {
    const word = wordPicture(text, colour);
    canvas.width = word.width;
    canvas.height = word.height;
    canvas.getContext("2d")!.drawImage(word, 0, 0);
  };
</script>

<canvas
  aria-hidden="true"
  style:width="{Math.max(1, measure(text)) * scale}px"
  style:height="{LINE_HEIGHT * scale}px"
  {@attach draw}
></canvas>

<style>
  canvas {
    display: block;
    image-rendering: pixelated;
    pointer-events: none;
  }
</style>
