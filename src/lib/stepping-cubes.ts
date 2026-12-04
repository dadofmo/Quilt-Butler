/** Stepping Cubes reference: a 6×6 grid of equal units — 24 whole-unit cells
 * and 12 two-at-a-time HSTs. Seam notation as Diamond Weave:
 *  - "\\" (backslash) runs top-left → bottom-right, splitting the unit into
 *    top-right (`tr`) and bottom-left (`bl`) triangles;
 *  - "/" (slash) runs bottom-left → top-right, splitting it into top-left
 *    (`tl`) and bottom-right (`br`) triangles.
 * Same-fabric whole cells that sit together inside one sewing unit are cut as
 * one continuous piece (see STEPPING_CUBES_MERGED), so a block is 22 cut
 * pieces and 34 finished patches. Mirror symmetric left ↔ right only, so the
 * alternating turn is a real choice. Reference letters A–D are the app's
 * fabric letters. */
export type SteppingCubesRole = "accent" | "light" | "field" | "dark";
export type SteppingCubesCell =
  | { kind: "square"; role: SteppingCubesRole }
  | { kind: "hst"; seam: "\\"; tr: SteppingCubesRole; bl: SteppingCubesRole }
  | { kind: "hst"; seam: "/"; tl: SteppingCubesRole; br: SteppingCubesRole };

export const STEPPING_CUBES_ROLES: readonly SteppingCubesRole[] = ["accent", "light", "field", "dark"];
const A = "accent", B = "light", C = "field", D = "dark";
const SQ = (role: SteppingCubesRole): SteppingCubesCell => ({ kind: "square", role });
const BS = (tr: SteppingCubesRole, bl: SteppingCubesRole): SteppingCubesCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: SteppingCubesRole, br: SteppingCubesRole): SteppingCubesCell => ({ kind: "hst", seam: "/", tl, br });

/** [row][col], read cell by cell from the user's reference image and cell map (they agree). */
export const STEPPING_CUBES_CELLS: readonly (readonly SteppingCubesCell[])[] = [
  [SL(A, B), SQ(B), SL(B, D), BS(B, D), SQ(B), BS(A, B)],
  [SQ(C),    SQ(C), SQ(D),    SQ(D),    SQ(C), SQ(C)],
  [SQ(C),    SQ(C), SL(D, A), BS(D, A), SQ(C), SQ(C)],
  [BS(B, D), SQ(B), BS(A, B), SL(A, B), SQ(B), SL(B, D)],
  [SQ(D),    SQ(C), SQ(C),    SQ(C),    SQ(C), SQ(D)],
  [BS(D, A), SQ(C), SQ(C),    SQ(C),    SQ(C), SL(D, A)],
];

export type SteppingCubesMergedKind = "largeSquare" | "topBar" | "bottomRectangle";
/** Continuous same-fabric pieces: zero-based anchor cell plus span in units. */
export const STEPPING_CUBES_MERGED: readonly { kind: SteppingCubesMergedKind; role: SteppingCubesRole; row: number; col: number; rows: number; cols: number }[] = [
  { kind: "topBar", role: D, row: 1, col: 2, rows: 1, cols: 2 },
  { kind: "largeSquare", role: C, row: 1, col: 0, rows: 2, cols: 2 },
  { kind: "largeSquare", role: C, row: 1, col: 4, rows: 2, cols: 2 },
  { kind: "bottomRectangle", role: C, row: 4, col: 1, rows: 2, cols: 4 },
];

export type SteppingCubesPair = "accentLight" | "lightDark" | "accentDark";
/** Role pairs sewn together as two-at-a-time starter squares. */
export const STEPPING_CUBES_PAIR_ROLES: Record<SteppingCubesPair, readonly [SteppingCubesRole, SteppingCubesRole]> = {
  accentLight: [A, B],
  lightDark: [B, D],
  accentDark: [A, D],
};

/** Per block. Each starter pair (one square of each fabric) makes two HSTs. */
export const STEPPING_CUBES_COUNTS = {
  singleSquares: { light: 4, dark: 2 },
  largeSquares: 2,
  topBars: 1,
  bottomRectangles: 1,
  starterPairs: { accentLight: 2, lightDark: 2, accentDark: 2 },
  hsts: 12,
  cutPieces: 22, // 6 single squares + 2 large squares + 1 bar + 1 rectangle + 12 starters
  patches: 34,   // 6 single squares + 2 large squares + 1 bar + 1 rectangle + 24 triangles
} as const;

export const hstRoles = (cell: Exclude<SteppingCubesCell, { kind: "square" }>): [SteppingCubesRole, SteppingCubesRole] =>
  cell.seam === "\\" ? [cell.tr, cell.bl] : [cell.tl, cell.br];

export function pairFor(cell: SteppingCubesCell): SteppingCubesPair | null {
  if (cell.kind === "square") return null;
  const roles = hstRoles(cell);
  for (const [pair, [x, y]] of Object.entries(STEPPING_CUBES_PAIR_ROLES) as [SteppingCubesPair, readonly [SteppingCubesRole, SteppingCubesRole]][])
    if ((roles[0] === x && roles[1] === y) || (roles[0] === y && roles[1] === x)) return pair;
  throw new Error(`Stepping Cubes HST pairs unexpected roles ${roles.join("/")}`);
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function steppingCubesDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Stepping Cubes requires a positive block size");
  const unit = block / 6;
  return {
    unit,
    unitTrim: unit + 0.5,
    /** Top bar, cut length × height. */
    twoByOne: { w: 2 * unit + 0.5, h: unit + 0.5 },
    twoSquare: 2 * unit + 0.5,
    /** Bottom rectangle, cut length × height. */
    fourByTwo: { w: 4 * unit + 0.5, h: 2 * unit + 0.5 },
    // Oversized two-at-a-time HST blank; trim back to the exact unitTrim.
    hstStarter: upEighth(unit + 1),
    blockTrim: block + 0.5,
  };
}

type Point = [number, number];
export type SteppingCubesPolygon = { role: SteppingCubesRole; row: number; col: number; points: Point[] };

/** One polygon per finished patch (34): merged pieces are single rectangles. */
export function steppingCubesPolygons(size: number): SteppingCubesPolygon[] {
  const u = size / 6;
  const rect = (role: SteppingCubesRole, row: number, col: number, rows: number, cols: number): SteppingCubesPolygon => ({
    role, row, col,
    points: [[col * u, row * u], [(col + cols) * u, row * u], [(col + cols) * u, (row + rows) * u], [col * u, (row + rows) * u]],
  });
  const mergedAt = (row: number, col: number) => STEPPING_CUBES_MERGED.find(m => row >= m.row && row < m.row + m.rows && col >= m.col && col < m.col + m.cols);
  return STEPPING_CUBES_CELLS.flatMap((cells, row) => cells.flatMap((cell, c): SteppingCubesPolygon[] => {
    const x = c * u, y = row * u;
    const tl: Point = [x, y], tr: Point = [x + u, y], br: Point = [x + u, y + u], bl: Point = [x, y + u];
    if (cell.kind === "square") {
      const m = mergedAt(row, c);
      if (!m) return [rect(cell.role, row, c, 1, 1)];
      return m.row === row && m.col === c ? [rect(m.role, m.row, m.col, m.rows, m.cols)] : [];
    }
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

/** Cell wording for the row notes, matching the user's cell map. */
export function describeSteppingCubesCell(cell: SteppingCubesCell, fabricOf: (role: SteppingCubesRole) => string): string {
  if (cell.kind === "square") return `Fabric ${fabricOf(cell.role)}`;
  return cell.seam === "\\"
    ? `Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
