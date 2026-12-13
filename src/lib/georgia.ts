/** Georgia reference: a traditional five-patch drafted on a 5×5 grid of equal
 * cells (u = block / 5) — 21 plain squares and 4 half-square triangles (HSTs),
 * sewn as five straight-seam rows. Seam notation as Twinkle Lattice:
 *  - "\\" runs top-left → bottom-right, splitting the cell into top-right
 *    (`tr`) and bottom-left (`bl`) triangles;
 *  - "/" runs bottom-left → top-right, splitting it into top-left (`tl`) and
 *    bottom-right (`br`) triangles.
 * One rule places all four HSTs: the points half always faces the centre
 * square and the chevrons half faces the outer block corner. The block has all
 * eight symmetries of the square, so only straight set is offered.
 * The reference's gutters and outlines are drawing aids, never fabric or seams. */
export type GeorgiaRole = "background" | "chevrons" | "points";
export const GEORGIA_ROLES: readonly GeorgiaRole[] = ["background", "chevrons", "points"];
const A = "background", B = "chevrons", C = "points";

export type GeorgiaCell =
  | { kind: "square"; role: GeorgiaRole }
  | { kind: "hst"; seam: "\\"; tr: GeorgiaRole; bl: GeorgiaRole }
  | { kind: "hst"; seam: "/"; tl: GeorgiaRole; br: GeorgiaRole };
const SQ = (role: GeorgiaRole): GeorgiaCell => ({ kind: "square", role });
const BS = (tr: GeorgiaRole, bl: GeorgiaRole): GeorgiaCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: GeorgiaRole, br: GeorgiaRole): GeorgiaCell => ({ kind: "hst", seam: "/", tl, br });

/** [row][col] (row 0 = top), read from the user's reference and cell map. */
export const GEORGIA_CELLS: readonly (readonly GeorgiaCell[])[] = [
  [SQ(A), SQ(B), SQ(C), SQ(B), SQ(A)],
  [SQ(B), SL(B, C), SQ(A), BS(B, C), SQ(B)],
  [SQ(C), SQ(A), SQ(B), SQ(A), SQ(C)],
  [SQ(B), BS(C, B), SQ(A), SL(C, B), SQ(B)],
  [SQ(A), SQ(B), SQ(C), SQ(B), SQ(A)],
];

/** The two halves of an HST cell: [upper half, lower half]. */
export const hstRoles = (cell: GeorgiaCell): [GeorgiaRole, GeorgiaRole] | null =>
  cell.kind === "square" ? null : cell.seam === "\\" ? [cell.tr, cell.bl] : [cell.tl, cell.br];

/** Per block. Each starter pair (one chevrons + one points square) makes two HSTs. */
export const GEORGIA_COUNTS = {
  squares: { background: 8, chevrons: 9, points: 4 },
  starterSquares: { background: 0, chevrons: 2, points: 2 },
  starterPairs: 2,
  hsts: 4,
  spareHsts: 0,
  plainSquares: 21,
  cutPieces: { background: 8, chevrons: 11, points: 6 },
  totalCutPieces: 25,
  patches: 25,
  /** Finished area in cells² (u = 1). */
  area: { background: 8, chevrons: 11, points: 6 },
} as const;

type Point = [number, number];
export type GeorgiaPolygon = { role: GeorgiaRole; row: number; col: number; kind: "square" | "hst"; points: Point[] };

export function georgiaPolygons(size: number): GeorgiaPolygon[] {
  const u = size / 5;
  return GEORGIA_CELLS.flatMap((cells, row) => cells.flatMap((cell, col): GeorgiaPolygon[] => {
    const x = col * u, y = row * u;
    const tl: Point = [x, y], tr: Point = [x + u, y], br: Point = [x + u, y + u], bl: Point = [x, y + u];
    if (cell.kind === "square") return [{ role: cell.role, row, col, kind: "square", points: [tl, tr, br, bl] }];
    if (cell.seam === "\\") return [
      { role: cell.tr, row, col, kind: "hst", points: [tl, tr, br] },
      { role: cell.bl, row, col, kind: "hst", points: [tl, br, bl] },
    ];
    return [
      { role: cell.tl, row, col, kind: "hst", points: [tl, tr, bl] },
      { role: cell.br, row, col, kind: "hst", points: [tr, br, bl] },
    ];
  }));
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function georgiaDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Georgia requires a positive block size");
  const unit = block / 5;
  return {
    /** Finished cell. */
    unit,
    /** Plain square cut and HST trim size (exact, never rounded). */
    unitTrim: unit + 0.5,
    /** Oversized two-at-a-time HST starter, rounded UP to an eighth. */
    hstStarter: upEighth(unit + 1),
    rowTrim: { w: block + 0.5, h: unit + 0.5 },
    blockTrim: block + 0.5,
  };
}

/** True when every cut lands on an eighth-inch ruler line (block divisible by 5/8"). */
export function georgiaRulerFriendly(block: number): boolean {
  const eighths = block * 8 / 5;
  return Math.abs(eighths - Math.round(eighths)) < 1e-9;
}

/** Human-readable description of one cell, with fabric letters. */
export function describeGeorgiaCell(cell: GeorgiaCell, fabricOf: (role: GeorgiaRole) => string): string {
  if (cell.kind === "square") return `Fabric ${fabricOf(cell.role)} square`;
  return cell.seam === "\\"
    ? `triangle square, seam top-left to bottom-right: Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `triangle square, seam bottom-left to top-right: Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
