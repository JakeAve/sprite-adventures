import type { BattleState, Layout } from "./battle";

type Capsule = NonNullable<BattleState["capsule"]>;
export type Spot = {
  frame: number;
  x: number;
  y: number;
  inside: boolean;
  marks: number;
  done: boolean;
};

/**
 * Where the capsule is after `spent` milliseconds, from the frame's corner. `x`, `y` is its cell.
 * `inside` hides the foe. When `done`, a caught capsule stays and any other is gone.
 * `marks` are the calm version's shakes.
 */
export function capsuleAt(
  { spent, shakes, caught, calm }: Capsule,
  { mate, foe }: Pick<Layout, "mate" | "foe">,
): Spot {
  const [SHUT, OPEN, LEFT, RIGHT, SQUASHED] = [0, 1, 2, 3, 4];
  const x = foe[0] + 22;
  const feet = foe[1] + 40;
  const middle = foe[1] + 20;
  const rest = { x, y: feet, inside: true, marks: 0, done: false };

  if (calm) {
    const t = spent - shakes * 700 - 700;
    const marks = Math.min(shakes, Math.floor(spent / 700));
    if (t < 0) return { ...rest, frame: SHUT, marks };
    if (caught) return { ...rest, frame: SHUT, marks, done: true };
    return { ...rest, frame: OPEN, marks, inside: false, done: t >= 700 };
  }

  let t = spent;
  if (t < 500) {
    const p = t / 500;
    const [fromX, fromY] = [mate[0] + 34, mate[1] - 6];
    return {
      ...rest,
      frame: p < 0.5 ? LEFT : RIGHT,
      x: Math.round(fromX + (x - fromX) * p),
      y: Math.round(fromY + (middle - fromY) * p - 96 * p * (1 - p)),
      inside: false,
    };
  }
  t -= 500;
  if (t < 300) return { ...rest, frame: OPEN, y: middle, inside: t >= 150 };
  t -= 300;
  if (t < 100) return { ...rest, frame: SHUT, y: Math.round(middle + 20 * (t / 100) ** 2) };
  if (t < 200) return { ...rest, frame: SQUASHED };
  t -= 200;
  // It stands a moment, or the first lean hides the landing.
  if (t < 300) return { ...rest, frame: SHUT };
  t -= 300;
  if (t < shakes * 700) {
    const at = t % 700;
    return { ...rest, frame: at < 150 ? LEFT : at < 300 ? RIGHT : SHUT };
  }
  t -= shakes * 700;
  if (caught) return { ...rest, frame: t < 150 ? SQUASHED : SHUT, done: t >= 400 };
  return { ...rest, frame: OPEN, inside: t < 150, done: t >= 300 };
}
