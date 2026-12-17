import { georgiaRulerFriendly } from "./georgia";
import { usableFabricWidth } from "./yardage";

/** Farmer's Daughter reference: a traditional five-patch star drafted on a
 * 5×5 grid (u = block / 5). Sewn the experienced quilter's way as an uneven
 * nine-patch in three straight-seam rows:
 *  - four corner squares (accent);
 *  - four identical star-point side units: one points rectangle with two
 *    background stitch-and-flip corners on its INNER long edge, so the
 *    reference's trapezoid is one continuous piece;
 *  - a strip-pieced centre nine-patch (background / accent).
 * Seam notation as Georgia: "\\" runs top-left → bottom-right (halves `tr` /
 * `bl`); "/" runs bottom-left → top-right (halves `tl` / `br`).
 * The block has all eight symmetries of the square, so only straight set is
 * offered. The reference's white lines are drawing gutters, never fabric. */
export type FarmersDaughterRole = "background" | "points" | "accent";
export const FARMERS_DAUGHTER_ROLES: readonly FarmersDaughterRole[] = ["background", "points", "accent"];
const L = "background", P = "points", G = "accent";

export type FarmersDaughterCell =
  | { kind: "square"; role: FarmersDaughterRole }
  | { kind: "hst"; seam: "\\"; tr: FarmersDaughterRole; bl: FarmersDaughterRole }
  | { kind: "hst"; seam: "/"; tl: FarmersDaughterRole; br: FarmersDaughterRole };
const SQ = (role: FarmersDaughterRole): FarmersDaughterCell => ({ kind: "square", role });
const BS = (tr: FarmersDaughterRole, bl: FarmersDaughterRole): FarmersDaughterCell => ({ kind: "hst", seam: "\\", tr, bl });
const SL = (tl: FarmersDaughterRole, br: FarmersDaughterRole): FarmersDaughterCell => ({ kind: "hst", seam: "/", tl, br });

/** [row][col] (row 0 = top): the reference read cell by cell. A test map only —
 * the sewn pieces are FARMERS_DAUGHTER polygons below, never these 25 cells. */
export const FARMERS_DAUGHTER_CELLS: readonly (readonly FarmersDaughterCell[])[] = [
  [SQ(G), BS(P, L), SQ(P), SL(P, L), SQ(G)],
  [BS(L, P), SQ(L), SQ(G), SQ(L), SL(L, P)],
  [SQ(P), SQ(G), SQ(L), SQ(G), SQ(P)],
  [SL(P, L), SQ(L), SQ(G), SQ(L), BS(P, L)],
  [SQ(G), SL(L, P), SQ(P), BS(L, P), SQ(G)],
];

/** Measured from the reference: each cell sampled at its top (0.5, 0.15),
 * right (0.85, 0.5), bottom (0.5, 0.85) and left (0.15, 0.5) points. */
export const FARMERS_DAUGHTER_EDGE_SAMPLES: readonly (readonly string[])[] = [
  ["GGGG", "PPLL", "PPPP", "PLLP", "GGGG"],
  ["LLPP", "LLLL", "GGGG", "LLLL", "LPPL"],
  ["PPPP", "GGGG", "LLLL", "GGGG", "PPPP"],
  ["PLLP", "LLLL", "GGGG", "LLLL", "PPLL"],
  ["GGGG", "LPPL", "PPPP", "LLPP", "GGGG"],
];
export const FARMERS_DAUGHTER_LETTER: Record<FarmersDaughterRole, string> = { background: "L", points: "P", accent: "G" };

type Point = [number, number];
export type FarmersDaughterPieceKind = "corner" | "ninePatch" | "starPoint" | "flip";
/** Which of the nine sewn units a piece belongs to: [unit row, unit column], 0–2. */
export type FarmersDaughterPolygon = { role: FarmersDaughterRole; kind: FarmersDaughterPieceKind; unit: [number, number]; points: Point[] };

/** Quarter turn clockwise about the block centre, in u units. */
const turn = ([x, y]: Point): Point => [5 - y, x];
const turned = (pts: Point[], times: number): Point[] => { let out = pts; for (let i = 0; i < times; i++) out = out.map(turn); return out; };

/** The top star-point side unit in u units; the other three are quarter turns of it. */
export const FARMERS_DAUGHTER_TOP_UNIT: readonly { role: FarmersDaughterRole; kind: FarmersDaughterPieceKind; points: Point[] }[] = [
  { role: P, kind: "starPoint", points: [[1, 0], [4, 0], [3, 1], [2, 1]] },
  { role: L, kind: "flip", points: [[1, 0], [2, 1], [1, 1]] },
  { role: L, kind: "flip", points: [[4, 0], [4, 1], [3, 1]] },
];
/** Unit slot of the top unit after 0–3 clockwise quarter turns: top, right, bottom, left. */
const SIDE_SLOTS: [number, number][] = [[0, 1], [1, 2], [2, 1], [1, 0]];

/** The 25 finished pieces of one block: the single source of truth for every view. */
export function farmersDaughterPolygons(size: number): FarmersDaughterPolygon[] {
  const u = size / 5;
  const scale = (pts: Point[]): Point[] => pts.map(([x, y]) => [x * u, y * u]);
  const square = (x: number, y: number): Point[] => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  const out: FarmersDaughterPolygon[] = [];
  for (const [x, y] of [[0, 0], [4, 0], [0, 4], [4, 4]]) out.push({ role: G, kind: "corner", unit: [y ? 2 : 0, x ? 2 : 0], points: scale(square(x, y)) });
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
    out.push({ role: (row + col) % 2 === 0 ? L : G, kind: "ninePatch", unit: [1, 1], points: scale(square(col + 1, row + 1)) });
  for (let t = 0; t < 4; t++) for (const piece of FARMERS_DAUGHTER_TOP_UNIT)
    out.push({ role: piece.role, kind: piece.kind, unit: SIDE_SLOTS[t], points: scale(turned(piece.points, t)) });
  return out;
}

/** Per block, all three roles different. */
export const FARMERS_DAUGHTER_COUNTS = {
  cornerSquares: 4,
  starPointRectangles: 4,
  flipSquares: 8,
  sideUnits: 4,
  ninePatch: { background: 5, accent: 4 },
  /** Segments per block: set 1 is background–accent–background, set 2 accent–background–accent. */
  segments: { set1: 2, set2: 1 },
  /** Strips per strip set. */
  stripsPerSet: { set1: { background: 2, accent: 1 }, set2: { background: 1, accent: 2 } },
  bonusHsts: 8,
  pieces: 25,
  /** Finished area in u². */
  area: { background: 9, points: 8, accent: 8 },
} as const;

const downEighth = (value: number) => Math.floor(value * 8 + 1e-9) / 8;

export function farmersDaughterDimensions(block: number, fabricWidth = 44) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Farmer's Daughter requires a positive block size");
  const unit = block / 5, cut = unit + 0.5;
  return {
    /** Finished cell. */
    unit,
    /** Every square, the strip width and the segment cross-cut (exact, never rounded). */
    cut,
    /** Star-point rectangle length; nine-patch trim; middle-row height. */
    barLength: 3 * unit + 0.5,
    blockTrim: block + 0.5,
    /** Segments per full strip set, keeping 1/2" to square up the set's end. */
    setSegments: Math.max(1, Math.floor((usableFabricWidth(fabricWidth) - 0.5) / cut + 1e-9)),
    /** Optional bonus triangle squares: the largest eighth below u + 1/2 − √2/2. */
    bonusHstTrim: downEighth(cut - Math.SQRT1_2),
  };
}

/** True when every cut lands on an eighth-inch ruler line (block divisible by 5/8"): the five-patch rule shared with Georgia. */
export const farmersDaughterRulerFriendly = georgiaRulerFriendly;

/** Strip sets for `blocks` blocks: counts, and the exact strip length of each set. */
export function farmersDaughterStripSets(blocks: number, block: number, fabricWidth = 44) {
  const d = farmersDaughterDimensions(block, fabricWidth), k = d.setSegments;
  const plan = (segments: number) => {
    const sets = Math.ceil(segments / k), lastSegments = segments - (sets - 1) * k;
    const fullLength = k * d.cut + 0.5, lastLength = lastSegments * d.cut + 0.5;
    return {
      segments, sets, lastSegments, fullLength, lastLength,
      /** Segments cut from each set, in order. */
      perSet: Array.from({ length: sets }, (_, i) => (i < sets - 1 ? k : lastSegments)),
      /** Strip length of each set, in order: full sets, then the shorter last set. */
      lengths: Array.from({ length: sets }, (_, i) => (i < sets - 1 ? fullLength : lastLength)),
    };
  };
  return { setSegments: k, set1: plan(FARMERS_DAUGHTER_COUNTS.segments.set1 * blocks), set2: plan(FARMERS_DAUGHTER_COUNTS.segments.set2 * blocks) };
}

/** Which pieces merge when roles share a fabric. Merge only where the result
 * is still a rectangle and the block stays straight-seam:
 *  - "centre": background = accent → the nine-patch is one square;
 *  - "sideUnit": points = background → each side unit is one plain rectangle;
 *  - "whole": all three alike → the block is one square;
 *  - points = accent never merges (they touch only at a point or part of an edge). */
export type FarmersDaughterMerge = "none" | "centre" | "sideUnit" | "whole";
export function farmersDaughterMerge(fabric: Record<FarmersDaughterRole, string>): FarmersDaughterMerge {
  const bgAccent = fabric.background === fabric.accent, ptsBg = fabric.points === fabric.background;
  return bgAccent && ptsBg ? "whole" : bgAccent ? "centre" : ptsBg ? "sideUnit" : "none";
}

export type FarmersDaughterCutPiece = {
  id: "block" | "corner" | "starPoint" | "sideRectangle" | "flip" | "centre" | "ninePatchBackground" | "ninePatchAccent";
  role: FarmersDaughterRole;
  /** Finished size in u. */
  w: number; h: number;
  perBlock: number;
  /** Finished area of ONE piece in u² (a flip square finishes as a half-cell triangle; a star point as a trapezoid). */
  area: number;
  /** Cut in strip sets rather than as single pieces. */
  stripSet?: boolean;
};
/** Cut pieces per block for each merge case; finished areas always total 25 u². */
export function farmersDaughterCutPieces(merge: FarmersDaughterMerge): FarmersDaughterCutPiece[] {
  if (merge === "whole") return [{ id: "block", role: L, w: 5, h: 5, perBlock: 1, area: 25 }];
  const corners: FarmersDaughterCutPiece = { id: "corner", role: G, w: 1, h: 1, perBlock: 4, area: 1 };
  const side: FarmersDaughterCutPiece[] = merge === "sideUnit"
    ? [{ id: "sideRectangle", role: L, w: 3, h: 1, perBlock: 4, area: 3 }]
    : [{ id: "starPoint", role: P, w: 3, h: 1, perBlock: 4, area: 2 }, { id: "flip", role: L, w: 1, h: 1, perBlock: 8, area: 0.5 }];
  const centre: FarmersDaughterCutPiece[] = merge === "centre"
    ? [{ id: "centre", role: L, w: 3, h: 3, perBlock: 1, area: 9 }]
    : [{ id: "ninePatchBackground", role: L, w: 1, h: 1, perBlock: 5, area: 1, stripSet: true }, { id: "ninePatchAccent", role: G, w: 1, h: 1, perBlock: 4, area: 1, stripSet: true }];
  return [corners, ...side, ...centre];
}
export const farmersDaughterPieceCount = (merge: FarmersDaughterMerge) => farmersDaughterCutPieces(merge).reduce((n, p) => n + p.perBlock, 0);

/** Two pressing plans, set as a checkerboard so every seam that reaches a
 * shared block edge meets one pressed the other way and nests. */
export type FarmersDaughterPlan = 1 | 2;
export type PressDirection = "right" | "left" | "down" | "up";
/** Plan 1 where (row + column) is even; with sashing every block is Plan 1. */
export const farmersDaughterPlanAt = (row: number, col: number, sashed = false): FarmersDaughterPlan => (sashed || (row + col) % 2 === 0 ? 1 : 2);
export const farmersDaughterPlanMap = (blocksAcross: number, blocksDown: number, sashed = false): FarmersDaughterPlan[][] =>
  Array.from({ length: blocksDown }, (_, row) => Array.from({ length: blocksAcross }, (_, col) => farmersDaughterPlanAt(row, col, sashed)));
export function farmersDaughterPlanCounts(blocksAcross: number, blocksDown: number, sashed = false) {
  const flat = farmersDaughterPlanMap(blocksAcross, blocksDown, sashed).flat();
  return { plan1: flat.filter(p => p === 1).length, plan2: flat.filter(p => p === 2).length };
}
const flip = (d: PressDirection): PressDirection => (d === "right" ? "left" : d === "left" ? "right" : d === "down" ? "up" : "down");
type SeamPress = { at: 1 | 4; press: PressDirection };
/** Pressing of every seam in a block, positions in u. `outerRows` and
 * `middleRow` are the vertical seams inside a row; `rowJoins` are the two
 * horizontal seams joining the rows. */
export function farmersDaughterSeams(plan: FarmersDaughterPlan): { outerRows: SeamPress[]; middleRow: SeamPress[]; rowJoins: SeamPress[] } {
  const one: { outerRows: SeamPress[]; middleRow: SeamPress[]; rowJoins: SeamPress[] } = {
    outerRows: [{ at: 1, press: "right" }, { at: 4, press: "left" }],   // toward the side unit
    middleRow: [{ at: 1, press: "left" }, { at: 4, press: "right" }],   // toward the side units
    rowJoins: [{ at: 1, press: "down" }, { at: 4, press: "up" }],       // toward the middle row
  };
  if (plan === 1) return one;
  const other = (list: SeamPress[]) => list.map(s => ({ at: s.at, press: flip(s.press) }));
  return { outerRows: other(one.outerRows), middleRow: other(one.middleRow), rowJoins: other(one.rowJoins) };
}
/** The seams that reach each block edge, with their pressing direction. */
export function farmersDaughterEdgeSeams(plan: FarmersDaughterPlan): Record<"top" | "bottom" | "left" | "right", SeamPress[]> {
  const s = farmersDaughterSeams(plan);
  return { top: s.outerRows, bottom: s.outerRows, left: s.rowJoins, right: s.rowJoins };
}
/** The pressing table, as shown on Results and Print. */
export const FARMERS_DAUGHTER_PRESSING: Record<FarmersDaughterPlan, { name: string; outerRows: string; middleRow: string; rowJoins: string; edge: string }> = {
  1: { name: "toward the middle", outerRows: "toward the side unit", middleRow: "toward the side units", rowJoins: "toward the middle row", edge: "toward the middle of that edge" },
  2: { name: "toward the corners", outerRows: "toward the corner squares", middleRow: "toward the nine-patch", rowJoins: "toward the top and bottom rows", edge: "toward the ends of that edge" },
};

/** Human-readable description of one reference cell, with fabric letters. */
export function describeFarmersDaughterCell(cell: FarmersDaughterCell, fabricOf: (role: FarmersDaughterRole) => string): string {
  if (cell.kind === "square") return `Fabric ${fabricOf(cell.role)} square`;
  return cell.seam === "\\"
    ? `seam top-left to bottom-right: Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `seam bottom-left to top-right: Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
