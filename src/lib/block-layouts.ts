import type { BlockLayout, PatternId } from "./planner-store";
import { getPattern } from "./patterns";

/**
 * Block-setting (layout) helpers.
 *
 * Every setting here is ROTATION ONLY: each block is pieced identically, so
 * the cutting list and yardage never change — only how the finished blocks
 * are turned when they're sewn together, which is what produces (or breaks)
 * a secondary design across the quilt.
 *
 * Two things live here so the rules stay in one place:
 *
 * 1. `INTRINSIC_ROTATION` — patterns whose secondary design depends on a
 *    fixed, non-negotiable tiling (Rail Fence's weave, Jacob's Ladder's
 *    on-point chain, Broken Dishes' diamonds). These are NOT user
 *    selectable; `PatternDef.layouts` is undefined for them and the picker
 *    never renders.
 * 2. `rotationFor()` — the single source of truth used by the full-quilt
 *    preview, replacing the old ad-hoc per-pattern rotate flags.
 */

/** Patterns that always rotate every other block, by design. */
const INTRINSIC_ROTATION: PatternId[] = [
  "rail-fence",
  "jacobs-ladder",
  "broken-dishes",
];

export function hasIntrinsicRotation(pattern: PatternId): boolean {
  return INTRINSIC_ROTATION.includes(pattern);
}

export const LAYOUT_LABELS: Record<BlockLayout, string> = {
  straight: "Straight set",
  alternating: "Alternating turn",
  "barn-raising": "Barn raising",
  herringbone: "Diagonal streak",
  diamonds: "Diamonds",
  "diamonds-reversed": "Diamonds, reversed",
  "chevron-rows": "Chevrons (rows)",
  "chevron-columns": "Chevrons (columns)",
  crossroads: "Crossroads (X)",
  "concentric-diamonds": "Big diamond (barn raising)",
};

export const LAYOUT_HINTS: Record<BlockLayout, string> = {
  straight: "Every block faces the same way — the classic setting.",
  alternating: "Give every other block a quarter turn, checkerboard style.",
  "barn-raising": "Turn blocks in concentric rings so the design spirals out from the centre.",
  herringbone: "Step the quarter turns along each diagonal for a streaking, woven look.",
  diamonds: "Four top corners meet in the centre of each big diamond, ringed by the top strips; the bottom corners make smaller diamonds between them.",
  "diamonds-reversed": "The bottom corners meet in the centres instead, and the top strips form large X-shaped bands.",
  "chevron-rows": "Every second row is turned, so the strips zigzag up and down the quilt.",
  "chevron-columns": "Every second column is turned, so the strips zigzag across the quilt.",
  crossroads: "The centre diagonals of each group of four form a big X, with the top strips meeting like an hourglass.",
  "concentric-diamonds": "One large set of diamond rings centred on the quilt. Looks best with an even number of rows and columns.",
};

/** 2 × 2 repeating turns, indexed [row % 2][col % 2]. */
const TWO_BY_TWO: Partial<Record<BlockLayout, number[][]>> = {
  diamonds: [[90, 180], [0, 270]],
  "diamonds-reversed": [[270, 0], [180, 90]],
  crossroads: [[0, 270], [90, 180]],
};

/** Where a block's top-right corner (as drawn) ends up after a clockwise turn. */
export const TURN_CORNER: Record<number, { arrow: string; name: string }> = {
  0: { arrow: "↗", name: "top-right" },
  90: { arrow: "↘", name: "bottom-right" },
  180: { arrow: "↙", name: "bottom-left" },
  270: { arrow: "↖", name: "top-left" },
};

/** Every block's turn, [row][col], for the layout map. */
export function layoutTurnMap(pattern: PatternId, layout: BlockLayout, blocksAcross: number, blocksDown: number): number[][] {
  return Array.from({ length: blocksDown }, (_, row) =>
    Array.from({ length: blocksAcross }, (_, col) => rotationFor(pattern, layout, row, col, blocksAcross, blocksDown)));
}

/**
 * Rotation (degrees, clockwise) for the block at `row`/`col`.
 * Always a multiple of 90 so blocks stay square and butt up flush.
 */
export function rotationFor(
  pattern: PatternId,
  layout: BlockLayout,
  row: number,
  col: number,
  blocksAcross = 1,
  blocksDown = 1,
): number {
  if (hasIntrinsicRotation(pattern)) return (row + col) % 2 === 1 ? 90 : 0;

  // blockLayout is shared planner state, so a choice made for one pattern can
  // still be present after the user chooses another. Never apply that stale
  // choice unless the current pattern explicitly offers it. Custom blocks are
  // the exception because their valid layouts depend on the user's design and
  // are determined dynamically rather than declared in patterns.ts.
  if (
    layout !== "straight" &&
    pattern !== "custom-block" &&
    !getPattern(pattern)?.layouts?.includes(layout)
  ) {
    return 0;
  }

  switch (layout) {
    case "alternating":
      return (row + col) % 2 === 1 ? 90 : 0;
    case "barn-raising": {
      // Concentric rings measured from the centre of the quilt.
      const cx = (blocksAcross - 1) / 2;
      const cy = (blocksDown - 1) / 2;
      const ring = Math.round(Math.max(Math.abs(col - cx), Math.abs(row - cy)));
      return 90 * (ring % 4);
    }
    case "herringbone":
      return 90 * ((row + col) % 4);
    case "diamonds":
    case "diamonds-reversed":
    case "crossroads":
      return TWO_BY_TWO[layout]![row % 2][col % 2];
    case "chevron-rows":
      return row % 2 === 1 ? 90 : 0;
    case "chevron-columns":
      return col % 2 === 1 ? 270 : 0;
    case "concentric-diamonds": {
      // By quadrant, the block's top-right corner turned toward the quilt centre.
      const top = row < blocksDown / 2, left = col < blocksAcross / 2;
      return top ? (left ? 90 : 180) : (left ? 0 : 270);
    }
    case "straight":
    default:
      return 0;
  }
}

/** Plain-English assembly note for the results page. */
export function layoutAssemblyNote(layout: BlockLayout, corner = "I"): string | null {
  const c = `Fabric ${corner}`;
  switch (layout) {
    case "diamonds":
      return `Block setting — Diamonds: piece every block the same way. Lay them out in 2 × 2 groups with the ${c} corners meeting at each group's centre: top-left block turned so ${c} is bottom-right, top-right block with ${c} bottom-left, bottom-left block with ${c} top-right, bottom-right block with ${c} top-left. Same blocks, same cutting list; only the turn changes.`;
    case "diamonds-reversed":
      return `Block setting — Diamonds, reversed: piece every block the same way. Lay them out in 2 × 2 groups with the ${c} corners pointing away from each group's centre, so the opposite corners meet there: top-left block turned so ${c} is top-left, top-right block with ${c} top-right, bottom-left block with ${c} bottom-left, bottom-right block with ${c} bottom-right. Same blocks, same cutting list; only the turn changes.`;
    case "chevron-rows":
      return `Block setting — Chevrons (rows): piece every block the same way. In rows 1, 3, 5 and so on, set every block as drawn with ${c} top-right. In rows 2, 4, 6 and so on, give every block a quarter turn clockwise so ${c} is bottom-right. The strips zigzag up and down the quilt. Same blocks, same cutting list; only the turn changes.`;
    case "chevron-columns":
      return `Block setting — Chevrons (columns): piece every block the same way. In columns 1, 3, 5 and so on, set every block as drawn with ${c} top-right. In columns 2, 4, 6 and so on, give every block a quarter turn anticlockwise so ${c} is top-left. The strips zigzag across the quilt. Same blocks, same cutting list; only the turn changes.`;
    case "crossroads":
      return `Block setting — Crossroads (X): piece every block the same way. Lay them out in 2 × 2 groups so the centre diagonals form an X through each group's centre: top-left block as drawn with ${c} top-right, top-right block with ${c} top-left, bottom-left block with ${c} bottom-right, bottom-right block with ${c} bottom-left. Same blocks, same cutting list; only the turn changes.`;
    case "concentric-diamonds":
      return `Block setting — Big diamond (barn raising): piece every block the same way, then turn every block so its ${c} corner points at the centre of the quilt: blocks in the top-left quarter with ${c} bottom-right, top-right quarter with ${c} bottom-left, bottom-left quarter with ${c} top-right, bottom-right quarter with ${c} top-left. With an odd number of rows the middle row follows the top half; with an odd number of columns the middle column follows the left half. Looks best with an even number of rows and columns. Lay the whole top out on the floor or a design wall before sewing rows together.`;
    case "alternating":
      return "Block setting — alternating turn: piece every block the same way, then give every other block a quarter turn (clockwise) as you lay out the rows, checkerboard style. Same blocks, same cutting list — only the orientation changes.";
    case "barn-raising":
      return "Block setting — barn raising: piece every block the same way, then lay them out in rings around the centre of the quilt, turning each ring a further quarter turn (centre ring 0°, next ring 90°, then 180°, then 270°, repeating outward). Lay the whole top out on the floor or a design wall before sewing rows together.";
    case "herringbone":
      return "Block setting — diagonal streak: piece every block the same way, then turn each block a quarter turn more than the block up and to its left (0°, 90°, 180°, 270°, repeating along each diagonal). Label your rows as you lay them out so the streaks stay lined up.";
    case "straight":
    default:
      return null;
  }
}
