/** Twinkle Lattice reference: a 4×4 grid of equal units, every cell one
 * two-at-a-time HST (16 HSTs, 32 triangles). Seam notation as Wyoming Valley:
 *  - "\\" (backslash) runs top-left → bottom-right, splitting the unit into
 *    top-right (`tr`) and bottom-left (`bl`) triangles;
 *  - "/" (slash) runs bottom-left → top-right, splitting it into top-left
 *    (`tl`) and bottom-right (`br`) triangles.
 * The block is four identical 2×2 quadrants turned 90° into place, so it has
 * full quarter-turn (and mirror) symmetry: an alternating turn looks identical
 * to straight set, which is why only straight set is offered. */
export type TwinkleLatticeRole = "cornerAccents" | "latticeFrame" | "latticeRing" | "twinkleCenter";
export type TwinkleLatticeCell =
  | { kind: "hst"; seam: "\\"; tr: TwinkleLatticeRole; bl: TwinkleLatticeRole }
  | { kind: "hst"; seam: "/"; tl: TwinkleLatticeRole; br: TwinkleLatticeRole };

export const TWINKLE_LATTICE_ROLES: readonly TwinkleLatticeRole[] = ["cornerAccents", "latticeFrame", "latticeRing", "twinkleCenter"];
const A = "cornerAccents", B = "latticeFrame", C = "latticeRing", D = "twinkleCenter";
const BS = (tr: TwinkleLatticeRole, bl: TwinkleLatticeRole): TwinkleLatticeCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: TwinkleLatticeRole, br: TwinkleLatticeRole): TwinkleLatticeCell => ({ kind: "hst", seam: "/", tl, br });

/** [row][col], read from the user's reference image and cell matrix. */
export const TWINKLE_LATTICE_CELLS: readonly (readonly TwinkleLatticeCell[])[] = [
  [SL(A, B), SL(B, C), BS(B, C), BS(A, B)],
  [SL(B, C), SL(C, D), BS(C, D), BS(B, C)],
  [BS(C, B), BS(D, C), SL(D, C), SL(C, B)],
  [BS(B, A), BS(C, B), SL(C, B), SL(B, A)],
];

export type TwinkleLatticePair = "cornerFrame" | "frameRing" | "ringCenter";
/** Role pairs sewn together as two-at-a-time starter squares. */
export const TWINKLE_LATTICE_PAIR_ROLES: Record<TwinkleLatticePair, readonly [TwinkleLatticeRole, TwinkleLatticeRole]> = {
  cornerFrame: [A, B],
  frameRing: [B, C],
  ringCenter: [C, D],
};

export const hstRoles = (cell: TwinkleLatticeCell): [TwinkleLatticeRole, TwinkleLatticeRole] =>
  cell.seam === "\\" ? [cell.tr, cell.bl] : [cell.tl, cell.br];

export function pairFor(cell: TwinkleLatticeCell): TwinkleLatticePair {
  const roles = hstRoles(cell);
  for (const [pair, [x, y]] of Object.entries(TWINKLE_LATTICE_PAIR_ROLES) as [TwinkleLatticePair, readonly [TwinkleLatticeRole, TwinkleLatticeRole]][])
    if ((roles[0] === x && roles[1] === y) || (roles[0] === y && roles[1] === x)) return pair;
  throw new Error(`Twinkle Lattice HST pairs unexpected roles ${roles.join("/")}`);
}

/** Per block. Each starter pair (one square of each fabric) makes two HSTs. */
export const TWINKLE_LATTICE_COUNTS = {
  starterPairs: { cornerFrame: 2, frameRing: 4, ringCenter: 2 },
  starterSquares: { cornerAccents: 2, latticeFrame: 6, latticeRing: 6, twinkleCenter: 2 },
  hsts: 16,
  triangles: { cornerAccents: 4, latticeFrame: 12, latticeRing: 12, twinkleCenter: 4 },
  pieces: 32,
} as const;

type Point = [number, number];
export type TwinkleLatticePolygon = { role: TwinkleLatticeRole; row: number; col: number; points: Point[] };

export function twinkleLatticePolygons(size: number): TwinkleLatticePolygon[] {
  const u = size / 4;
  return TWINKLE_LATTICE_CELLS.flatMap((cells, row) => cells.flatMap((cell, c): TwinkleLatticePolygon[] => {
    const x = c * u, y = row * u;
    const tl: Point = [x, y], tr: Point = [x + u, y], br: Point = [x + u, y + u], bl: Point = [x, y + u];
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

export function twinkleLatticeDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Twinkle Lattice requires a positive block size");
  const unit = block / 4;
  return {
    unit,
    unitTrim: unit + 0.5,
    // Oversized two-at-a-time HST blank; trim back to the exact unitTrim.
    hstStarter: upEighth(unit + 1),
    // Optional Magic 8 alternative for the eight B/C HSTs (exact-size formula).
    magicEightSquare: 2 * unit + 1.75,
    quadrantTrim: 2 * unit + 0.5,
    blockTrim: block + 0.5,
  };
}

/** Human-readable seam/half description for one cell, with fabric letters. */
export function describeTwinkleLatticeCell(cell: TwinkleLatticeCell, fabricOf: (role: TwinkleLatticeRole) => string): string {
  return cell.seam === "\\"
    ? `HST, seam top-left to bottom-right: Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `HST, seam bottom-left to top-right: Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
