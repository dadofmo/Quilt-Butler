import type { PatternId } from "./planner-store";

/**
 * The finished block size the stash check ("What can I make?") tries each
 * pattern at. The planner itself has no default — the quilter types a size —
 * so this table is only used where a size has to be chosen for them.
 *
 * 12" unless the block's grid makes 12" land between eighth-inch ruler
 * lines; those use the nearest size that cuts cleanly. Single-unit patterns
 * (one square, one triangle pair, one rail block) use 6".
 */
export const STANDARD_BLOCK_SIZE = 12;

const BLOCK_SIZE_OVERRIDES: Partial<Record<PatternId, number>> = {
  // Five-by-five grids: 2" units.
  "farmers-daughter": 10,
  georgia: 10,
  "dakota-gold": 10,
  "wedding-rings": 10,
  "duck-and-duckling": 10,
  "fools-square": 10,
  "star-and-cross": 10,
  "four-x-star": 10,
  "wishing-ring": 10,
  "domino-chicken-foot": 10,
  "bird-nest": 10,
  // Seven-by-seven grids: 2" units.
  "country-roads": 14,
  "walls-of-jericho": 14,
  "four-queens": 14,
  // Nine-by-nine grid: 1" units.
  "double-nine-patch": 9,
  // Other grids that miss the eighth-inch lines at 12".
  "disappearing-nine-patch": 12.5,
  "cabin-in-the-cotton": 15,
  "x-marks-the-chain": 10.5,
  // One unit per block.
  "simple-squares": 6,
  hst: 6,
  "rail-fence": 6,
};

export function defaultBlockSize(pattern: PatternId): number {
  return BLOCK_SIZE_OVERRIDES[pattern] ?? STANDARD_BLOCK_SIZE;
}
