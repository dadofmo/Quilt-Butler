/** Wyoming Valley reference: a 6×6 grid of equal units — four whole background
 * corner squares and 32 two-at-a-time HSTs. Every HST seam is a diagonal:
 *  - "\\" (backslash) runs top-left → bottom-right, splitting the unit into
 *    top-right (`tr`) and bottom-left (`bl`) triangles;
 *  - "/" (slash) runs bottom-left → top-right, splitting it into top-left
 *    (`tl`) and bottom-right (`br`) triangles.
 * The block is 180° rotationally symmetric (the centre pinwheel alternates
 * background and inner accent), so a quarter-turn setting reads differently. */
export type WyomingValleyRole = "background" | "darkStar" | "starPoints" | "innerAccent";
export type WyomingValleyCell =
  | { kind: "square"; role: WyomingValleyRole }
  | { kind: "hst"; seam: "\\"; tr: WyomingValleyRole; bl: WyomingValleyRole }
  | { kind: "hst"; seam: "/"; tl: WyomingValleyRole; br: WyomingValleyRole };

const A = "background", B = "darkStar", C = "starPoints", D = "innerAccent";
const SQ = (role: WyomingValleyRole): WyomingValleyCell => ({ kind: "square", role });
const BS = (tr: WyomingValleyRole, bl: WyomingValleyRole): WyomingValleyCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: WyomingValleyRole, br: WyomingValleyRole): WyomingValleyCell => ({ kind: "hst", seam: "/", tl, br });

/** [row][col], read from the user's exploded 6×6 reference. */
export const WYOMING_VALLEY_CELLS: readonly (readonly WyomingValleyCell[])[] = [
  [SQ(A), BS(A, B), BS(A, C), SL(A, C), SL(A, B), SQ(A)],
  [BS(B, A), SL(A, B), BS(C, D), SL(C, D), BS(A, B), SL(B, A)],
  [BS(C, A), BS(D, C), SL(B, A), BS(B, D), SL(D, C), SL(C, A)],
  [SL(A, C), SL(C, D), BS(D, B), SL(A, B), BS(C, D), BS(A, C)],
  [SL(A, B), BS(B, A), SL(D, C), BS(D, C), SL(B, A), BS(A, B)],
  [SQ(A), SL(B, A), SL(C, A), BS(C, A), BS(B, A), SQ(A)],
];

export type WyomingValleyPair = "darkBackground" | "coralBackground" | "coralTeal" | "darkTeal";
/** Role pairs sewn together as two-at-a-time starter squares. */
export const WYOMING_VALLEY_PAIR_ROLES: Record<WyomingValleyPair, readonly [WyomingValleyRole, WyomingValleyRole]> = {
  darkBackground: [B, A],
  coralBackground: [C, A],
  coralTeal: [C, D],
  darkTeal: [B, D],
};

export const hstRoles = (cell: WyomingValleyCell): [WyomingValleyRole, WyomingValleyRole] | null =>
  cell.kind === "square" ? null : cell.seam === "\\" ? [cell.tr, cell.bl] : [cell.tl, cell.br];

export function pairFor(cell: WyomingValleyCell): WyomingValleyPair | null {
  const roles = hstRoles(cell);
  if (!roles) return null;
  for (const [pair, [x, y]] of Object.entries(WYOMING_VALLEY_PAIR_ROLES) as [WyomingValleyPair, readonly [WyomingValleyRole, WyomingValleyRole]][])
    if ((roles[0] === x && roles[1] === y) || (roles[0] === y && roles[1] === x)) return pair;
  throw new Error(`Wyoming Valley HST pairs unexpected roles ${roles.join("/")}`);
}

/** Per block. Each starter pair (one square of each fabric) makes two HSTs. */
export const WYOMING_VALLEY_COUNTS = {
  plainSquares: 4,
  starterPairs: { darkBackground: 7, coralBackground: 4, coralTeal: 4, darkTeal: 1 },
  hsts: 32,
  pieces: 68,
} as const;

type Point = [number, number];
export type WyomingValleyPolygon = { role: WyomingValleyRole; row: number; col: number; points: Point[] };

export function wyomingValleyPolygons(size: number): WyomingValleyPolygon[] {
  const u = size / 6;
  return WYOMING_VALLEY_CELLS.flatMap((cells, row) => cells.flatMap((cell, c): WyomingValleyPolygon[] => {
    const x = c * u, y = row * u;
    const tl: Point = [x, y], tr: Point = [x + u, y], br: Point = [x + u, y + u], bl: Point = [x, y + u];
    if (cell.kind === "square") return [{ role: cell.role, row, col: c, points: [tl, tr, br, bl] }];
    if (cell.seam === "\\") return [
      { role: cell.tr, row, col: c, points: [tl, tr, br] },
      { role: cell.bl, row, col: c, points: [tl, br, bl] },
    ];
    return [
      { role: cell.tl, row, col: c, points: [tl, tr, bl] },
      { role: cell.br, row, col: c, points: [tr, br, bl] },
    ];
  }));
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function wyomingValleyDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Wyoming Valley requires a positive block size");
  const unit = block / 6;
  return {
    unit,
    unitTrim: unit + 0.5,
    // Oversized two-at-a-time HST blank; trim back to the exact unitTrim.
    hstStarter: upEighth(unit + 1),
    blockTrim: block + 0.5,
  };
}

/** Human-readable seam/half description for one cell, with fabric letters. */
export function describeWyomingValleyCell(cell: WyomingValleyCell, fabricOf: (role: WyomingValleyRole) => string): string {
  if (cell.kind === "square") return `whole Fabric ${fabricOf(cell.role)} square`;
  return cell.seam === "\\"
    ? `HST, seam top-left to bottom-right: Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `HST, seam bottom-left to top-right: Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
