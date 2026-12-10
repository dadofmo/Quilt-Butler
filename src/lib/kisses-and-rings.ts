/** Kisses and Rings reference: drawn on a 6×6 grid (unit u = block / 6) and
 * BUILT as a nine-patch of 2u × 2u units, the way an experienced quilter would:
 *  - four corner units: one large ring/background HST with a background flip
 *    square on the outer (ring) corner and a kiss flip square on the inner
 *    (background) corner, both flip seams parallel to the HST seam, so the ring
 *    band is one continuous piece;
 *  - four edge units: one background square with two kiss flip corners (a V)
 *    on the side facing the centre;
 *  - one whole kiss centre square.
 * The reference's grid lines are a drawing aid, not seams.
 * Seam notation as Twinkle Lattice: "\\" splits top-right (`tr`) / bottom-left
 * (`bl`); "/" splits top-left (`tl`) / bottom-right (`br`).
 * Full D4 symmetry: the block is the top-left corner unit and the top edge unit
 * turned clockwise about the centre via (x, y) → (6 − y, x), plus the centre. */
export type KissesAndRingsRole = "ring" | "background" | "kiss";
export const KISSES_AND_RINGS_ROLES: readonly KissesAndRingsRole[] = ["ring", "background", "kiss"];
const A = "ring", B = "background", C = "kiss";

export type KissesAndRingsCell =
  | { kind: "square"; role: KissesAndRingsRole }
  | { kind: "hst"; seam: "\\"; tr: KissesAndRingsRole; bl: KissesAndRingsRole }
  | { kind: "hst"; seam: "/"; tl: KissesAndRingsRole; br: KissesAndRingsRole };
const SQ = (role: KissesAndRingsRole): KissesAndRingsCell => ({ kind: "square", role });
const BS = (tr: KissesAndRingsRole, bl: KissesAndRingsRole): KissesAndRingsCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: KissesAndRingsRole, br: KissesAndRingsRole): KissesAndRingsCell => ({ kind: "hst", seam: "/", tl, br });

/** The 6×6 drawing grid read cell by cell from the reference (row 0 = top).
 *  For tests and descriptions only: the sewn pieces are the polygons below. */
export const KISSES_AND_RINGS_CELLS: readonly (readonly KissesAndRingsCell[])[] = [
  [SL(B, A), SL(A, B), SQ(B), SQ(B), BS(A, B), BS(B, A)],
  [SL(A, B), SL(B, C), BS(B, C), SL(B, C), BS(B, C), BS(A, B)],
  [SQ(B), BS(C, B), SQ(C), SQ(C), SL(C, B), SQ(B)],
  [SQ(B), SL(B, C), SQ(C), SQ(C), BS(B, C), SQ(B)],
  [BS(B, A), BS(C, B), SL(C, B), BS(C, B), SL(C, B), SL(B, A)],
  [BS(A, B), BS(B, A), SQ(B), SQ(B), SL(B, A), SL(A, B)],
];

/** Per block; no spares. */
export const KISSES_AND_RINGS_COUNTS = {
  cornerUnits: 4,
  edgeUnits: 4,
  centres: 1,
  /** Large ring/background HST pairs: each pair makes two corner-unit HSTs. */
  hstPairs: 2,
  largeHsts: 4,
  ringStarters: 2,
  backgroundStarters: 2,
  backgroundEdgeSquares: 4,
  backgroundFlipSquares: 4,
  kissCentreSquares: 1,
  kissEdgeFlipSquares: 8,
  kissCornerFlipSquares: 4,
  kissFlipSquares: 12,
  cutsByRole: { ring: 2, background: 10, kiss: 13 },
  cutPieces: 25,
  /** Finished patches: 4 per corner unit, 3 per edge unit, 1 centre. */
  patches: 29,
  /** Finished area in units² (u = 1). */
  area: { ring: 6, background: 20, kiss: 10 },
  unitArea: {
    corner: { ring: 1.5, background: 2, kiss: 0.5 },
    edge: { ring: 0, background: 3, kiss: 1 },
    centre: { ring: 0, background: 0, kiss: 4 },
  },
} as const;

type Point = [number, number];
export type KissesAndRingsUnit = "corner" | "edge" | "centre";
export type KissesAndRingsPiece = "corner-tip" | "ring-band" | "inner-field" | "kiss-tip" | "edge-field" | "centre";
export type KissesAndRingsPolygon = { role: KissesAndRingsRole; unit: KissesAndRingsUnit; piece: KissesAndRingsPiece; turn: number; points: Point[] };

/** Top-left corner unit and top edge unit, in block units. */
const TURNED: readonly { role: KissesAndRingsRole; unit: KissesAndRingsUnit; piece: KissesAndRingsPiece; points: Point[] }[] = [
  { role: B, unit: "corner", piece: "corner-tip", points: [[0, 0], [1, 0], [0, 1]] },
  { role: A, unit: "corner", piece: "ring-band", points: [[1, 0], [2, 0], [0, 2], [0, 1]] },
  { role: B, unit: "corner", piece: "inner-field", points: [[2, 0], [2, 1], [1, 2], [0, 2]] },
  { role: C, unit: "corner", piece: "kiss-tip", points: [[2, 1], [2, 2], [1, 2]] },
  { role: B, unit: "edge", piece: "edge-field", points: [[2, 0], [4, 0], [4, 1], [3, 2], [2, 1]] },
  { role: C, unit: "edge", piece: "kiss-tip", points: [[2, 1], [3, 2], [2, 2]] },
  { role: C, unit: "edge", piece: "kiss-tip", points: [[4, 1], [4, 2], [3, 2]] },
];
const CENTRE: Point[] = [[2, 2], [4, 2], [4, 4], [2, 4]];

/** Quarter turn clockwise about the block centre (y runs down the page). */
export const turnKissesClockwise = ([x, y]: Point): Point => [6 - y, x];

/** The outline of the centre X: one 12-sided kiss region, in block units. */
export const KISSES_AND_RINGS_X_OUTLINE: readonly Point[] = [
  [1, 2], [2, 1], [3, 2], [4, 1], [5, 2], [4, 3], [5, 4], [4, 5], [3, 4], [2, 5], [1, 4], [2, 3],
];

export function kissesAndRingsPolygons(size: number): KissesAndRingsPolygon[] {
  const u = size / 6, out: KissesAndRingsPolygon[] = [];
  const scale = (points: Point[]) => points.map(([x, y]): Point => [x * u, y * u]);
  for (let turn = 0; turn < 4; turn++) for (const piece of TURNED) {
    let points = piece.points;
    for (let i = 0; i < turn; i++) points = points.map(turnKissesClockwise);
    out.push({ role: piece.role, unit: piece.unit, piece: piece.piece, turn, points: scale(points) });
  }
  out.push({ role: C, unit: "centre", piece: "centre", turn: 0, points: scale(CENTRE) });
  return out;
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function kissesAndRingsDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Kisses and Rings requires a positive block size");
  const unit = block / 6;
  return {
    unit,
    /** Stitch-and-flip corner square: finishes as a triangle with legs of one unit. */
    flipSquare: unit + 0.5,
    /** Nine-patch unit, background edge square and kiss centre square (exact, never rounded). */
    unitTrim: 2 * unit + 0.5,
    /** Large two-at-a-time HST starter, oversized and rounded UP to an eighth. */
    hstStarter: upEighth(2 * unit + 1),
    rowTrim: { w: block + 0.5, h: 2 * unit + 0.5 },
    blockTrim: block + 0.5,
  };
}
