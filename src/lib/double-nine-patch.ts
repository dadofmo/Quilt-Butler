/** Double Nine Patch: a 9×9 cell grid grouped as a 3×3 layout of major units, each B/3 finished.
 *  The four corner units and the centre unit are small nine-patches (cells B/9 finished);
 *  the four side units are whole large squares. The four outer nine-patches put Fabric B in
 *  their corners and centre and Fabric C on their edges; the centre nine-patch repeats that
 *  layout in two of its own fabrics (D corners/centre, E edges). */
export type DoubleNinePatchRole = "solid" | "cornerPrimary" | "cornerSecondary" | "centerPrimary" | "centerSecondary";
export const DOUBLE_NINE_PATCH_ROLES: readonly DoubleNinePatchRole[] = ["solid", "cornerPrimary", "cornerSecondary", "centerPrimary", "centerSecondary"];
type Point = [number, number];

/** Role of each of the 81 small grid cells (row, col in 0..8). Large-square cells report "solid". */
export function doubleNinePatchCellRole(row: number, col: number): DoubleNinePatchRole {
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row > 8 || col < 0 || col > 8) {
    throw new Error(`Double Nine Patch cell out of range: ${row},${col}`);
  }
  const R = Math.floor(row / 3), C = Math.floor(col / 3);
  if ((R + C) % 2 === 1) return "solid";
  const primary = (row % 3 + col % 3) % 2 === 0;
  if (R === 1 && C === 1) return primary ? "centerPrimary" : "centerSecondary";
  return primary ? "cornerPrimary" : "cornerSecondary";
}

/** Major units in sewing order: rows of the 3×3 block layout. */
export const DOUBLE_NINE_PATCH_UNITS = [
  { row: 0, col: 0, kind: "outer", name: "top-left" },
  { row: 0, col: 1, kind: "solid", name: "top" },
  { row: 0, col: 2, kind: "outer", name: "top-right" },
  { row: 1, col: 0, kind: "solid", name: "left" },
  { row: 1, col: 1, kind: "centre", name: "centre" },
  { row: 1, col: 2, kind: "solid", name: "right" },
  { row: 2, col: 0, kind: "outer", name: "bottom-left" },
  { row: 2, col: 1, kind: "solid", name: "bottom" },
  { row: 2, col: 2, kind: "outer", name: "bottom-right" },
] as const;

/** One polygon per cut piece: 4 whole large squares + 45 small squares = 49. */
export function doubleNinePatchPolygons(size: number): { role: DoubleNinePatchRole; points: Point[] }[] {
  const u = size / 3, c = size / 9;
  const rect = (x: number, y: number, w: number, h: number): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const out: { role: DoubleNinePatchRole; points: Point[] }[] = [];
  for (const unit of DOUBLE_NINE_PATCH_UNITS) {
    if (unit.kind === "solid") { out.push({ role: "solid", points: rect(unit.col * u, unit.row * u, u, u) }); continue; }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
      const row = unit.row * 3 + r, col = unit.col * 3 + k;
      out.push({ role: doubleNinePatchCellRole(row, col), points: rect(col * c, row * c, c, c) });
    }
  }
  return out;
}

export function doubleNinePatchDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Double Nine Patch requires a positive block size");
  const unit = block / 3, cell = block / 9;
  return { unit, cell, smallCut: cell + .5, largeCut: unit + .5, unitTrim: unit + .5, blockTrim: block + .5 };
}

/** True when every cut lands on an eighth-inch ruler line (block divisible by 9/8"). */
export function doubleNinePatchRulerFriendly(block: number): boolean {
  const eighths = block * 8 / 9;
  return Math.abs(eighths - Math.round(eighths)) < 1e-9;
}

/** Pieces per block. */
export const DOUBLE_NINE_PATCH_COUNTS = { solid: 4, cornerPrimary: 20, cornerSecondary: 16, centerPrimary: 5, centerSecondary: 4 } as const;
