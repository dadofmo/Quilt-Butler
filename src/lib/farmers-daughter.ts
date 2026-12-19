import { georgiaRulerFriendly } from "./georgia";
import { usableFabricWidth, type FabricRequirement } from "./yardage";
import type { FabricKey, PlannerState } from "./planner-store";
import type { PatternDef } from "./patterns";
import { rulerMark } from "./broken-wheel";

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

/** Construction, cut descriptors and sewing narrative shared by the yardage engine
 * and the guide. Helpers are supplied by yardage so every cut uses its packer. */
export function farmersDaughterConstruction(s: PlannerState, pattern: PatternDef,
  reqs: Record<FabricKey, FabricRequirement>, blocksAcross: number, blocksDown: number,
  helpers: {
    addSquares: (req: FabricRequirement, label: string, count: number, size: number, fabricWidth: number) => void;
    addRails: (req: FabricRequirement, label: string, count: number, length: number, height: number, fabricWidth: number) => void;
    addSharedStrips: (req: FabricRequirement, items: { len: number; count: number; label: string }[], height: number, fabricWidth: number) => void;
  }) {
  const { addSquares, addRails, addSharedStrips } = helpers;
  const notes: string[] = [];
  const blockCount = blocksAcross * blocksDown, sashWidth = Math.max(0, s.sashingWidth || 0), SEAM = 0.5;
    const d = farmersDaughterDimensions(s.blockSize, s.fabricWidth), n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Farmer's Daughter section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), pts = fabric("points"), acc = fabric("accent");
    const merge = farmersDaughterMerge({ background: bg, points: pts, accent: acc });
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const plain = (v: number) => `${+v.toFixed(4)}"`;
    const usable = usableFabricWidth(s.fabricWidth);
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    const sashed = sashWidth > 0;
    const plans = farmersDaughterPlanCounts(blocksAcross, blocksDown, sashed);
    const sets = farmersDaughterStripSets(n, s.blockSize, s.fabricWidth);
    const blockFabrics = [...new Set([acc, pts, bg])];
    const oversize: string[] = [], lengthwise: string[] = [];
    // A merged single square (centre or whole block) too wide for the fabric is counted one per length.
    const addBig = (fab: FabricKey, label: string, count: number, size: number) => {
      if (size > usable + 1e-9) {
        oversize.push(`Fabric ${fab} ${label.toLowerCase()} (${plain(size)} square)`);
        addSquares(reqs[fab], `${label}||cut along the lengthwise grain, one per ${plain(size)} length of fabric`, count, size, s.fabricWidth);
      } else addSquares(reqs[fab], label, count, size, s.fabricWidth);
    };
    // Everything else is cut from strips one width (d.cut) wide. Per fabric, the
    // strip-set strips go in at their exact lengths and the single squares and
    // rectangles fill their remnants (first-fit decreasing, via addSharedStrips).
    type Item = { len: number; count: number; label: string; set?: boolean };
    const pool = new Map<FabricKey, Item[]>();
    const add = (fab: FabricKey, len: number, count: number, label: string, set = false) => {
      if (count <= 0) return;
      const list = pool.get(fab) ?? [];
      pool.set(fab, list);
      const same = set ? undefined : list.find(it => !it.set && Math.abs(it.len - len) < 1e-6);
      if (same) { same.count += count; same.label += ` + ${label}`; } else list.push({ len, count, label, set });
    };
    if (merge === "whole") addBig(bg, "Whole-block squares", n, d.blockTrim);
    else {
      if (merge !== "centre") {
        const setStrips = (plan: typeof sets.set1, name: string, perSet: { background: number; accent: number }) => {
          const full = plan.sets - 1;
          for (const [fab, per] of [[bg, perSet.background], [acc, perSet.accent]] as const) {
            add(fab, plan.fullLength, full * per, `${name} strips`, true);
            add(fab, plan.lastLength, per, full > 0 ? `${name} strips (last set)` : `${name} strips`, true);
          }
        };
        setStrips(sets.set1, "Strip set 1", FARMERS_DAUGHTER_COUNTS.stripsPerSet.set1);
        setStrips(sets.set2, "Strip set 2", FARMERS_DAUGHTER_COUNTS.stripsPerSet.set2);
      } else addBig(bg, "Centre squares", n, d.barLength);
      add(acc, d.cut, FARMERS_DAUGHTER_COUNTS.cornerSquares * n, "Corner squares");
      if (merge === "sideUnit") add(bg, d.barLength, FARMERS_DAUGHTER_COUNTS.sideUnits * n, "Side rectangles");
      else {
        add(pts, d.barLength, FARMERS_DAUGHTER_COUNTS.starPointRectangles * n, "Star-point rectangles");
        add(bg, d.cut, FARMERS_DAUGHTER_COUNTS.flipSquares * n, "Flip-corner squares");
      }
      for (const fab of blockFabrics) {
        const items = pool.get(fab) ?? [];
        const long = items.filter(it => it.len > usable + 1e-9), across = items.filter(it => it.len <= usable + 1e-9);
        for (const it of long) {
          lengthwise.push(`Fabric ${fab} ${it.label.toLowerCase()} (${plain(it.len)} long)`);
          addRails(reqs[fab], `${it.label}||cut along the lengthwise grain, parallel to the selvage`, it.count, d.cut, it.len, s.fabricWidth);
        }
        if (across.length === 1) addRails(reqs[fab], across[0].label, across[0].count, across[0].len, d.cut, s.fabricWidth);
        else if (across.length > 1) addSharedStrips(reqs[fab], across.map(({ len, count, label }) => ({ len, count, label })), d.cut, s.fabricWidth);
      }
    }
    const pressPlanMap = farmersDaughterPlanMap(blocksAcross, blocksDown, sashed);
    const stripLines = blockFabrics.filter(fab => reqs[fab].strips.length).map(fab => `Fabric ${fab} — ` + reqs[fab].strips.map(g => {
      const parts = g.pieces.map(p => Math.abs(p.w - p.h) < 0.01 ? plural(p.count, "square") : `${plural(p.count, "piece")} ${plain(Math.max(p.w, p.h))} long`);
      return `${plural(g.count, "strip")} cut ${exact(g.stripWidth)} wide, sub-cut into ${parts.join(" and ")}`;
    }).join("; "));
    const sizeUnit = `${exact(d.cut)} × ${exact(d.barLength)}`;
    if (merge === "whole") {
      notes.push(
        `Farmer's Daughter with Background, Star points and Corners & cross all in Fabric ${bg}: every piece merges, so each block is 1 piece — one plain Fabric ${bg} square cut at ${exact(d.blockTrim)} (${s.blockSize}" finished). There is nothing to piece inside the block. Give at least two of the three roles different fabrics to see the star.`,
        `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}.`,
      );
    } else {
      const countLine = merge === "none"
        ? `25 pieces per block: 4 Fabric ${acc} corner squares, 4 Fabric ${pts} star-point rectangles with 8 Fabric ${bg} flip-corner squares, and a centre nine-patch strip-pieced from Fabric ${bg} and Fabric ${acc} (5 ${bg} and 4 ${acc} squares).${pts === acc ? ` Star points and Corners & cross share Fabric ${acc}: nothing merges, because the star points touch the corner squares only at a point and the cross squares only along part of an edge, but their same-width cuts come from the same strips.` : ""}`
        : merge === "centre"
        ? `17 pieces per block: 4 Fabric ${acc} corner squares, 4 Fabric ${pts} star-point rectangles with 8 Fabric ${bg} flip-corner squares, and 1 Fabric ${bg} centre square. Background and Corners & cross share Fabric ${bg}, so the nine-patch merges into one square and there are no strip sets. The corner squares and flip-corner squares stay separate pieces, because merging them would need set-in seams.`
        : `17 pieces per block: 4 Fabric ${acc} corner squares, 4 plain Fabric ${bg} side rectangles, and a centre nine-patch strip-pieced from Fabric ${bg} and Fabric ${acc} (5 ${bg} and 4 ${acc} squares). Star points and Background share Fabric ${bg}, so each side unit merges into one plain rectangle with no flip corners.`;
      const perBlock = [
        `Fabric ${acc} — 4 corner squares at ${exact(d.cut)}`,
        merge === "sideUnit" ? `Fabric ${bg} — 4 side rectangles at ${sizeUnit}` : `Fabric ${pts} — 4 star-point rectangles at ${sizeUnit}; Fabric ${bg} — 8 flip-corner squares at ${exact(d.cut)}`,
        merge === "centre" ? `Fabric ${bg} — 1 centre square at ${exact(d.barLength)}` : `centre nine-patch — cut in strip sets from ${exact(d.cut)} strips, not as single squares (5 Fabric ${bg} and 4 Fabric ${acc} squares' worth)`,
      ];
      const setLine = (plan: typeof sets.set1, name: string, order: string, perSet: { background: number; accent: number }) => {
        const full = plan.sets - 1;
        const lengths = full > 0
          ? `${plural(full, "full set")} with strips ${plain(plan.fullLength)} long (${sets.setSegments} segments each) and a last set with strips only ${plain(plan.lastLength)} long (${plural(plan.lastSegments, "segment")})`
          : `1 set with strips ${plain(plan.lastLength)} long (${plural(plan.lastSegments, "segment")})`;
        return `${name} (${order}): ${plural(plan.segments, "segment")} from ${plural(plan.sets, "strip set")} — ${lengths}. Each set uses ${plural(perSet.background, `Fabric ${bg} strip`)} and ${plural(perSet.accent, `Fabric ${acc} strip`)}.`;
      };
      notes.push(
        `Farmer's Daughter: a traditional five-patch star drafted on a 5 × 5 grid of ${exact(d.unit)} finished cells, sewn the experienced quilter's way as an uneven nine-patch in three straight-seam rows: four corner squares, four identical star-point side units and one centre. Straight seams only; no templates, Y-seams or partial seams.`,
        countLine,
        `Cutting per block: ${perBlock.join(". ")}. Every size is exact; never round a cut down.${merge === "centre" ? "" : ` Nearly everything comes from one strip width, ${exact(d.cut)}.`}`,
      );
      if (merge !== "centre") notes.push(
        `Strip sets for the nine-patch (cut every strip ${exact(d.cut)} wide; a full ${plain(usable)} strip set gives ${sets.setSegments} segments, keeping 1/2" to square up its end): ${setLine(sets.set1, "Strip set 1", `Fabric ${bg} – ${acc} – ${bg}`, FARMERS_DAUGHTER_COUNTS.stripsPerSet.set1)} ${setLine(sets.set2, "Strip set 2", `Fabric ${acc} – ${bg} – ${acc}`, FARMERS_DAUGHTER_COUNTS.stripsPerSet.set2)} Cut the last set's strips only as long as stated; the rest of each strip goes back into that fabric's ${plain(d.cut)} strips for squares and rectangles, and the cutting guide counts it that way.`,
      );
      notes.push(`Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}. Cut strips across the width of the fabric; cut the strip-set strips first, then sub-cut squares and rectangles from what is left.`);
      const rulerTip = farmersDaughterRulerTip(s.blockSize);
      if (rulerTip) notes.push(rulerTip);
      if (merge === "centre") notes.push(`Centre: Background and Corners & cross share Fabric ${bg}, so the centre is one plain square cut at ${exact(d.barLength)} UNFINISHED. No strip sets and no nine-patch seams.`);
      else notes.push(
        `Centre nine-patch, step 1 — strip set 1: sew a Fabric ${acc} strip between two Fabric ${bg} strips. Press both seams toward Fabric ${acc}, the centre strip.`,
        `Centre nine-patch, step 2 — strip set 2: sew a Fabric ${bg} strip between two Fabric ${acc} strips. Press both seams toward Fabric ${acc}, the outer strips.`,
        `Centre nine-patch, step 3 — square up one end of each strip set and cross-cut every ${plain(d.cut)}. You need ${2 * n} set-1 segments and ${n} set-2 segments. Each segment measures ${plain(d.cut)} × ${plain(d.barLength)}.`,
        `Centre nine-patch, step 4 — sew a set-1, a set-2 and a set-1 segment together. The seams nest because they are pressed opposite ways. Press the two row seams toward the centre row. Check: ${exact(d.barLength)} UNFINISHED square. Make ${n}.`,
      );
      if (merge === "sideUnit") notes.push(`Side units: Star points and Background share Fabric ${bg}, so each side unit is one plain Fabric ${bg} rectangle, ${sizeUnit} UNFINISHED. Cut ${4 * n}; there are no flip corners to sew.`);
      else notes.push(
        `Star-point side units (make ${4 * n}, chain-pieced), step 1 — draw a diagonal line on the wrong side of each of the ${8 * n} Fabric ${bg} flip-corner squares.`,
        `Star-point side units, step 2 — lay a flip square right sides together on one end of a Fabric ${pts} rectangle, square to the corner. Turn it so the drawn line runs from the corner on the rectangle's OUTER long edge to the inner long edge. Sew on the line. Repeat at the other end. The two lines splay outward like a V, and the Fabric ${bg} triangles end up on the two corners of the INNER edge, the edge that faces the block centre.`,
        `Star-point side units, step 3 — trim 1/4" outside each seam and press toward the corner triangle. Tip: if a dark Fabric ${pts} shadows through Fabric ${bg}, press that seam toward Fabric ${pts} instead. It does not affect any other seam.`,
        `Star-point side units, step 4 — check: ${sizeUnit} UNFINISHED. The Fabric ${pts} piece is one continuous trapezoid; its finished inner edge is exactly ${plain(d.unit)} wide, the same as one nine-patch square.`,
        ...(d.bonusHstTrim >= 1 ? [`Optional bonus half-square triangles (not counted in the yardage; they use no extra fabric): before trimming, sew a second line 1/2" outside the first, toward the corner, then cut between the two lines. Each block gives 8 bonus Fabric ${bg}/${pts} triangle squares, ${8 * n} for the quilt. Trim them to ${plain(d.bonusHstTrim)}.`] : []),
      );
      const centreName = merge === "centre" ? "centre square" : "nine-patch", sideName = merge === "sideUnit" ? "side rectangle" : "side unit";
      const light = merge === "sideUnit" ? "" : ` The side unit's Fabric ${bg} triangles face the block centre, so they sit on the bottom edge of the top row and the top edge of the bottom row.`;
      notes.push(
        `Block assembly, three rows — top and bottom rows: corner square + ${sideName} + corner square.${light} Each measures ${plain(d.blockTrim)} × ${plain(d.cut)} UNFINISHED.`,
        `Block assembly — middle row: left ${sideName} + ${centreName} + right ${sideName}${merge === "sideUnit" ? "" : `, with the Fabric ${bg} triangles touching the ${centreName}`}. It measures ${plain(d.blockTrim)} × ${plain(d.barLength)} UNFINISHED.`,
        ...(merge === "none" ? [`Match points: each flip-triangle diagonal meets the nine-patch at a nine-patch seam, ${plain(d.unit)} (finished) from each end of the side unit. Pin through those points, and stitch just on the seam-allowance side of the point so the star-point tips stay sharp.`]
          : merge === "centre" ? [`Match points: each flip-triangle diagonal ends ${plain(d.unit)} (finished) from each end of the side unit. Stitch just on the seam-allowance side of those points so the star-point tips stay sharp.`] : []),
        `Block assembly — join the three rows, pinning where the corner-square seams cross. Check: block ${exact(d.blockTrim)} UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
      );
      const p1 = FARMERS_DAUGHTER_PRESSING[1], p2 = FARMERS_DAUGHTER_PRESSING[2];
      const planText = (p: typeof p1, num: number) => `Plan ${num}, "${p.name}" — top and bottom rows ${p.outerRows}; middle row ${num === 1 ? p.middleRow : `toward the ${centreName}`}; row-joining seams ${p.rowJoins}; every seam at the block edge points ${p.edge}`;
      if (sashed) notes.push(`Pressing plan — with sashing, press all ${n} blocks the same way. ${planText(p1, 1)}. Inside the block the corner-square seams of the outer rows and the middle row are pressed opposite ways, so they nest when the rows are joined. Press the block-to-sashing seams toward the sashing. Pressing never changes cuts or yardage.`);
      else notes.push(
        `Pressing plan — two plans set as a checkerboard, so every seam that reaches a block edge meets one pressed the other way and nests. ${planText(p1, 1)}. ${planText(p2, 2)}. Inside each plan the corner-square seams of the outer rows and the middle row are pressed opposite ways, so they nest when the rows are joined.`,
        `Pressing plan counts: make ${plural(plans.plan1, "block")} with Plan 1 and ${plural(plans.plan2, "block")} with Plan 2. Plan 1 goes where row + column is even (the top-left block is Plan 1) and Plan 2 where it is odd, as the pressing map shows. Pressing never changes cuts or yardage.`,
      );
    }
    if (oversize.length) notes.push(`Wider than the fabric: ${oversize.join("; ")} ${oversize.length === 1 ? "is" : "are"} larger than the ${plain(usable)} usable width. The yardage counts one square per length of fabric, cut along the lengthwise grain. That needs fabric at least that wide, such as wide backing fabric; with ${s.fabricWidth}" fabric, piece the square from two lengths or choose a smaller block.`);
    if (lengthwise.length) notes.push(`Longer than the fabric is wide: ${lengthwise.join("; ")}. Cut these along the lengthwise grain, parallel to the selvage; the yardage counts them that way.`);
    if (sashed) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Sashing keeps each block separate, so the large Fabric ${acc} squares and long Fabric ${pts} hexagons of the edge-to-edge setting do not form.`);
    } else if (merge === "whole") notes.push(`Quilt top, straight set edge to edge: join the squares in rows, pressing the seams of alternate rows in opposite directions so they nest, then join the rows and add the optional border last.`);
    else notes.push(
      `Quilt top, straight set edge to edge: lay out the Plan 1 and Plan 2 blocks as a checkerboard. Join the blocks in rows, pressing the block-joining seams in alternate directions row by row (row 1 to the right, row 2 to the left, and so on) so they nest where four corner squares meet. Join the rows and press the row seams in one direction. Pin at every corner-square seam and every star-point tip on the block edges. Add the optional border last.`,
      `Edge to edge: wherever four blocks meet, their Fabric ${acc} corner squares join into one larger ${plain(2 * d.unit)} square. The Fabric ${pts} star points of neighbouring blocks join into long hexagons, each running from the middle of one large Fabric ${acc} square to the middle of the next, so the blocks link into a lattice around each nine-patch centre. Sashing would break this up.`,
    );
    notes.push("Block setting — straight set only: Farmer's Daughter looks the same at every quarter turn and in a mirror, so turning blocks would not change the quilt.");
  return { notes, pressPlanMap };
}

/** One place for the ruler warning shown on Size, Results and Print. */
export function farmersDaughterRulerTip(block: number): string | undefined {
  if (farmersDaughterRulerFriendly(block)) return undefined;
  const d = farmersDaughterDimensions(block);
  return `Ruler tip: a ${block}" block gives ${+d.cut.toFixed(4)}" squares, which fall between eighth-inch ruler lines. Block sizes divisible by 5/8", such as 7 1/2", 10", 12 1/2" or 15", cut every piece on an exact eighth-inch line.`;
}

/** Instruction-only overlays derived from the top side-unit polygons. */
export function farmersDaughterSideDiagram() {
  const triangles = FARMERS_DAUGHTER_TOP_UNIT.filter(p => p.kind === "flip");
  return {
    rectangle: { x: 1, y: 0, w: 3, h: 1 },
    flipSquares: triangles.map(p => ({ x: Math.min(...p.points.map(([x]) => x)), y: 0, w: 1, h: 1 })),
    sewingLines: triangles.map(p => [p.points[0], p.points.find(([x, y]) => y === 1 && x !== p.points[0][0])!]),
    pressingArrows: [[[1.65, .4], [1.3, .65]], [[3.35, .4], [3.7, .65]]] as [number, number][][],
  };
}
