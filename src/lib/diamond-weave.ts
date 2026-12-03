/** Diamond Weave reference: a 6×6 grid of equal units — 8 whole squares and
 * 28 two-at-a-time HSTs (64 visible patches). Seam notation as Wyoming Valley:
 *  - "\\" (backslash) runs top-left → bottom-right, splitting the unit into
 *    top-right (`tr`) and bottom-left (`bl`) triangles;
 *  - "/" (slash) runs bottom-left → top-right, splitting it into top-left
 *    (`tl`) and bottom-right (`br`) triangles.
 * Two diagonal ribbons (B top-left → bottom-right, C top-right → bottom-left)
 * cross at the centre, with background-framed accent chevrons on every edge.
 * Only 180° rotationally symmetric, so the alternating turn is a real choice.
 * The user's mockup labels the accent "E"; in the app it is Fabric role D. */
export type DiamondWeaveRole = "background" | "primaryRibbon" | "secondaryRibbon" | "accentPoints";
export type DiamondWeaveCell =
  | { kind: "square"; role: DiamondWeaveRole }
  | { kind: "hst"; seam: "\\"; tr: DiamondWeaveRole; bl: DiamondWeaveRole }
  | { kind: "hst"; seam: "/"; tl: DiamondWeaveRole; br: DiamondWeaveRole };

export const DIAMOND_WEAVE_ROLES: readonly DiamondWeaveRole[] = ["background", "primaryRibbon", "secondaryRibbon", "accentPoints"];
const A = "background", B = "primaryRibbon", C = "secondaryRibbon", D = "accentPoints";
const SQ = (role: DiamondWeaveRole): DiamondWeaveCell => ({ kind: "square", role });
const BS = (tr: DiamondWeaveRole, bl: DiamondWeaveRole): DiamondWeaveCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: DiamondWeaveRole, br: DiamondWeaveRole): DiamondWeaveCell => ({ kind: "hst", seam: "/", tl, br });

/** [row][col], from the user's reference image and cell matrix (they agree cell for cell). */
export const DIAMOND_WEAVE_CELLS: readonly (readonly DiamondWeaveCell[])[] = [
  [SL(C, B), BS(A, B), BS(D, A), SL(D, A), SL(A, C), SQ(C)],
  [BS(B, A), SQ(B),    BS(A, B), SL(A, C), SQ(C),    SL(C, A)],
  [BS(A, D), BS(B, A), SQ(B),    BS(C, B), SL(C, A), SL(A, D)],
  [SL(D, A), SL(A, C), BS(B, C), SQ(B),    BS(A, B), BS(D, A)],
  [SL(A, C), SQ(C),    SL(C, A), BS(B, A), SQ(B),    BS(A, B)],
  [SQ(C),    SL(C, A), SL(A, D), BS(A, D), BS(B, A), SL(B, C)],
];

export type DiamondWeavePair = "primaryBackground" | "secondaryBackground" | "accentBackground" | "ribbonCross";
/** Role pairs sewn together as two-at-a-time starter squares. */
export const DIAMOND_WEAVE_PAIR_ROLES: Record<DiamondWeavePair, readonly [DiamondWeaveRole, DiamondWeaveRole]> = {
  primaryBackground: [B, A],
  secondaryBackground: [C, A],
  accentBackground: [D, A],
  ribbonCross: [B, C],
};

/** Per block. Each starter pair (one square of each fabric) makes two HSTs. */
export const DIAMOND_WEAVE_COUNTS = {
  plainSquares: { primaryRibbon: 4, secondaryRibbon: 4 },
  starterPairs: { primaryBackground: 4, secondaryBackground: 4, accentBackground: 4, ribbonCross: 2 },
  hsts: 28,
  pieces: 64, // visible patches: 8 solid squares + 56 triangles
} as const;

export const hstRoles = (cell: Exclude<DiamondWeaveCell, { kind: "square" }>): [DiamondWeaveRole, DiamondWeaveRole] =>
  cell.seam === "\\" ? [cell.tr, cell.bl] : [cell.tl, cell.br];

export function pairFor(cell: DiamondWeaveCell): DiamondWeavePair | null {
  if (cell.kind === "square") return null;
  const roles = hstRoles(cell);
  for (const [pair, [x, y]] of Object.entries(DIAMOND_WEAVE_PAIR_ROLES) as [DiamondWeavePair, readonly [DiamondWeaveRole, DiamondWeaveRole]][])
    if ((roles[0] === x && roles[1] === y) || (roles[0] === y && roles[1] === x)) return pair;
  throw new Error(`Diamond Weave HST pairs unexpected roles ${roles.join("/")}`);
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function diamondWeaveDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Diamond Weave requires a positive block size");
  const unit = block / 6;
  return {
    unit,
    unitTrim: unit + 0.5,
    // Oversized two-at-a-time HST blank; trim back to the exact unitTrim.
    hstStarter: upEighth(unit + 1),
    blockTrim: block + 0.5,
  };
}

type Point = [number, number];
export type DiamondWeavePolygon = { role: DiamondWeaveRole; row: number; col: number; points: Point[] };

export function diamondWeavePolygons(size: number): DiamondWeavePolygon[] {
  const u = size / 6;
  return DIAMOND_WEAVE_CELLS.flatMap((cells, row) => cells.flatMap((cell, c): DiamondWeavePolygon[] => {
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

/** Human-readable seam/half description for one cell, with fabric letters. */
export function describeDiamondWeaveCell(cell: DiamondWeaveCell, fabricOf: (role: DiamondWeaveRole) => string): string {
  if (cell.kind === "square") return `whole Fabric ${fabricOf(cell.role)} square`;
  return cell.seam === "\\"
    ? `HST, seam top-left to bottom-right: Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `HST, seam bottom-left to top-right: Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
