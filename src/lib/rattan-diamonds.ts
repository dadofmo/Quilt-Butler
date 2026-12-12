/** Rattan Diamonds reference: drawn on a 6×6 grid (cell u = block / 6) and BUILT
 * as a nine-patch of 2u × 2u units, the way an experienced quilter would:
 *  - four corner units: a corners half-square triangle sewn to a
 *    diamonds + weave pair of quarter-square triangles;
 *  - four edge units: a weave half-square triangle sewn to a
 *    diamonds + centre pair of quarter-square triangles;
 *  - one whole centre square.
 * The reference's grid lines are a drawing aid, not seams.
 * Seam notation as Kisses and Rings: "\\" splits top-right (`tr`) / bottom-left
 * (`bl`); "/" splits top-left (`tl`) / bottom-right (`br`).
 * Quarter-turn symmetric ONLY (no mirror): the block is the top-left corner unit
 * and the top edge unit turned clockwise about the centre via (x, y) → (6 − y, x),
 * plus the centre. The units are chiral — never mirror one. */
export type RattanDiamondsRole = "centre" | "diamonds" | "corners" | "weave";
export const RATTAN_DIAMONDS_ROLES: readonly RattanDiamondsRole[] = ["centre", "diamonds", "corners", "weave"];
const A = "centre", B = "diamonds", C = "corners", D = "weave";

export type RattanDiamondsCell =
  | { kind: "square"; role: RattanDiamondsRole }
  | { kind: "hst"; seam: "\\"; tr: RattanDiamondsRole; bl: RattanDiamondsRole }
  | { kind: "hst"; seam: "/"; tl: RattanDiamondsRole; br: RattanDiamondsRole };
const SQ = (role: RattanDiamondsRole): RattanDiamondsCell => ({ kind: "square", role });
const BS = (tr: RattanDiamondsRole, bl: RattanDiamondsRole): RattanDiamondsCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: RattanDiamondsRole, br: RattanDiamondsRole): RattanDiamondsCell => ({ kind: "hst", seam: "/", tl, br });

/** The 6×6 drawing grid read cell by cell from the reference (row 0 = top).
 *  For tests and descriptions only: the sewn pieces are the polygons below. */
export const RATTAN_DIAMONDS_CELLS: readonly (readonly RattanDiamondsCell[])[] = [
  [SQ(C), SL(C, B), BS(D, B), SQ(D), BS(C, D), SQ(C)],
  [SL(C, D), BS(B, D), SL(B, A), BS(D, A), SL(D, B), BS(C, B)],
  [SQ(D), SL(D, A), SQ(A), SQ(A), BS(B, A), SL(B, D)],
  [SL(D, B), BS(A, B), SQ(A), SQ(A), SL(A, D), SQ(D)],
  [BS(B, C), SL(B, D), BS(A, D), SL(A, B), BS(D, B), SL(D, C)],
  [SQ(C), BS(D, C), SQ(D), BS(B, D), SL(B, C), SQ(C)],
];

/** Per block; every triangle is used, so there are no spares. */
export const RATTAN_DIAMONDS_COUNTS = {
  cornerUnits: 4,
  edgeUnits: 4,
  centres: 1,
  /** Cut squares per role. Quarter squares are cut twice diagonally (4 quarters),
   *  half squares once (2 halves); the centre square is used whole. */
  centreSquares: 1,
  quarterSquares: { centre: 1, diamonds: 2, corners: 0, weave: 1 },
  halfSquares: { centre: 0, diamonds: 0, corners: 2, weave: 2 },
  squaresByRole: { centre: 2, diamonds: 2, corners: 2, weave: 3 },
  cutSquares: 9,
  patchesByRole: { centre: 5, diamonds: 8, corners: 4, weave: 8 },
  patches: 25,
  /** Finished area in cells² (u = 1). */
  area: { centre: 8, diamonds: 8, corners: 8, weave: 12 },
  unitArea: {
    corner: { centre: 0, diamonds: 1, corners: 2, weave: 1 },
    edge: { centre: 1, diamonds: 1, corners: 0, weave: 2 },
    centre: { centre: 4, diamonds: 0, corners: 0, weave: 0 },
  },
} as const;

type Point = [number, number];
export type RattanDiamondsUnit = "corner" | "edge" | "centre";
export type RattanDiamondsPiece = "half" | "quarter" | "centre";
export type RattanDiamondsPolygon = { role: RattanDiamondsRole; unit: RattanDiamondsUnit; piece: RattanDiamondsPiece; turn: number; points: Point[] };

/** Top-left corner unit and top edge unit, in cells. */
const TURNED: readonly { role: RattanDiamondsRole; unit: RattanDiamondsUnit; piece: RattanDiamondsPiece; points: Point[] }[] = [
  { role: C, unit: "corner", piece: "half", points: [[0, 0], [2, 0], [0, 2]] },
  { role: B, unit: "corner", piece: "quarter", points: [[2, 0], [2, 2], [1, 1]] },
  { role: D, unit: "corner", piece: "quarter", points: [[0, 2], [1, 1], [2, 2]] },
  { role: D, unit: "edge", piece: "half", points: [[2, 0], [4, 0], [4, 2]] },
  { role: B, unit: "edge", piece: "quarter", points: [[2, 0], [3, 1], [2, 2]] },
  { role: A, unit: "edge", piece: "quarter", points: [[2, 2], [3, 1], [4, 2]] },
];
const CENTRE: Point[] = [[2, 2], [4, 2], [4, 4], [2, 4]];

/** Quarter turn clockwise about the block centre (y runs down the page). */
export const turnRattanClockwise = ([x, y]: Point): Point => [6 - y, x];

/** The big centre diamond and the four small diamonds, in cells. */
export const RATTAN_DIAMONDS_CENTRE_DIAMOND: readonly Point[] = [[3, 1], [5, 3], [3, 5], [1, 3]];
export const RATTAN_DIAMONDS_SMALL_DIAMONDS: readonly { centre: Point; tip: Point }[] = [
  { centre: [2, 1], tip: [2, 0] }, { centre: [5, 2], tip: [6, 2] }, { centre: [4, 5], tip: [4, 6] }, { centre: [1, 4], tip: [0, 4] },
];

export function rattanDiamondsPolygons(size: number): RattanDiamondsPolygon[] {
  const u = size / 6, out: RattanDiamondsPolygon[] = [];
  const scale = (points: Point[]) => points.map(([x, y]): Point => [x * u, y * u]);
  for (let turn = 0; turn < 4; turn++) for (const piece of TURNED) {
    let points = piece.points;
    for (let i = 0; i < turn; i++) points = points.map(turnRattanClockwise);
    out.push({ role: piece.role, unit: piece.unit, piece: piece.piece, turn, points: scale(points) });
  }
  out.push({ role: A, unit: "centre", piece: "centre", turn: 0, points: scale(CENTRE) });
  return out;
}

const SIDES = ["top", "right", "bottom", "left"] as const;
const HALVES = ["upper left", "upper right", "lower right", "lower left"] as const;
const SPOTS = { corner: ["top-left", "top-right", "bottom-right", "bottom-left"], edge: ["top", "right", "bottom", "left"] } as const;

/** Where each triangle sits in a unit after `turn` clockwise quarter turns
 *  (0 = the top-left corner unit / the top edge unit). The instructions read
 *  this, so wording can never drift from the drawn block. */
export function rattanDiamondsUnitLayout(unit: "corner" | "edge", turn: number) {
  const t = ((turn % 4) + 4) % 4;
  return unit === "corner"
    ? { spot: SPOTS.corner[t], half: { role: C as RattanDiamondsRole, at: HALVES[t] }, quarters: [{ role: B as RattanDiamondsRole, at: SIDES[(1 + t) % 4] }, { role: D as RattanDiamondsRole, at: SIDES[(2 + t) % 4] }] }
    : { spot: SPOTS.edge[t], half: { role: D as RattanDiamondsRole, at: HALVES[(1 + t) % 4] }, quarters: [{ role: B as RattanDiamondsRole, at: SIDES[(3 + t) % 4] }, { role: A as RattanDiamondsRole, at: SIDES[(2 + t) % 4] }] };
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function rattanDiamondsDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Rattan Diamonds requires a positive block size");
  const unit = block / 3;
  const halfSquare = upEighth(unit + 1.25), quarterSquare = upEighth(unit + 1.5);
  return {
    cell: block / 6,
    /** Finished nine-patch unit. */
    unit,
    /** Three-triangle unit trim and centre square cut (exact, never rounded). */
    unitTrim: unit + 0.5,
    /** Cut once diagonally: two half-square triangles. Oversized, rounded UP to an eighth. */
    halfSquare,
    /** Cut twice diagonally: four quarter-square triangles. Oversized, rounded UP to an eighth. */
    quarterSquare,
    /** Smallest the untrimmed unit can be: the half gives S − 3/8", the quarter pair Q − 3/4". */
    untrimmed: Math.min(halfSquare - 0.375, quarterSquare - 0.75),
    rowTrim: { w: block + 0.5, h: unit + 0.5 },
    blockTrim: block + 0.5,
  };
}
