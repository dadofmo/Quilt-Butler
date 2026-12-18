import { describe, it, expect } from "vitest";
import {
  RATTAN_DIAMONDS_CELLS, RATTAN_DIAMONDS_COUNTS, RATTAN_DIAMONDS_CENTRE_DIAMOND, RATTAN_DIAMONDS_SMALL_DIAMONDS,
  rattanDiamondsDimensions, rattanDiamondsPolygons, rattanDiamondsUnitLayout, turnRattanClockwise,
} from "../rattan-diamonds";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, PATTERN_FAMILIES, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "rattan-diamonds", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
  blockSize: 12, fabricWidth: 44, borderWidth: 0, sashingWidth: 0, assignments: {},
  safetyBuffer: false, fabricNames: {}, fabricPhotos: {}, cornerAccentSize: 0,
  patchworkFabricCount: 3, patchworkGrid: {}, pricePerYard: "", itemPrices: {},
  fabricSource: "yardage", jellyRollStripCount: 40, fatQuarterWidth: 18, fatQuarterHeight: 21,
  fatQuarterTrimMargin: .5, fatQuarterCount: 20, alternateBlocks: false, blockLayout: "straight",
  customBlock: null, customBlockB: null, useBlockB: false, customSwapPair: null,
};
type R = ReturnType<typeof calculateYardage>;
type Pt = [number, number];
const req = (r: R, f: string) => r.fabrics.find(x => x.fabric === f);
const pieces = (r: R, f: string) => req(r, f)?.pieces ?? [];
const inches = (r: R, f: string) => req(r, f)?.totalInches;
/** [cut size, squares, strips] per cut line, largest cut first. */
const lines = (r: R, f: string) => (req(r, f)?.strips ?? []).map(g => [g.stripWidth, g.pieces.reduce((s, p) => s + p.count, 0), g.count]).sort((a, b) => b[0] - a[0]);
const note = (r: R, start: string) => { const n = (r.notes ?? []).filter(x => x.startsWith(start)); expect(n, start).toHaveLength(1); return n[0]; };
const area = (pts: Pt[]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const inside = (pts: readonly Pt[], x: number, y: number) => {
  const c = pts.map(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
};
const L: Record<string, string> = { centre: "A", diamonds: "B", corners: "C", weave: "D" };
const POLYS = rattanDiamondsPolygons(6);
const letterAt = (x: number, y: number) => POLYS.filter(p => inside(p.points, x, y)).map(p => L[p.role]).join("");
/** The independent cell map's answer at a point (not on a grid line or diagonal). */
const cellLetterAt = (x: number, y: number) => {
  const col = Math.floor(x), row = Math.floor(y), dx = x - col, dy = y - row, cell = RATTAN_DIAMONDS_CELLS[row][col];
  if (cell.kind === "square") return L[cell.role];
  if (cell.seam === "\\") return L[dx > dy ? cell.tr : cell.bl];
  return L[dx + dy < 1 ? cell.tl : cell.br];
};
// 2,772 fixed points that never land on a grid line or a diagonal.
const SAMPLES: Pt[] = [];
for (let y = 0.0377; y < 6; y += 0.0911) for (let x = 0.0519; x < 6; x += 0.1433) SAMPLES.push([x, y]);

// The reference image read cell by cell: top, right, bottom, left edge letters.
const REFERENCE = [
  ["CCCC", "CBBC", "DDBB", "DDDD", "CCDD", "CCCC"],
  ["CDDC", "BBDD", "BAAB", "DDAA", "DBBD", "CCBB"],
  ["DDDD", "DAAD", "AAAA", "AAAA", "BBAA", "BDDB"],
  ["DBBD", "AABB", "AAAA", "AAAA", "ADDA", "DDDD"],
  ["BBCC", "BDDB", "AADD", "ABBA", "DDBB", "DCCD"],
  ["CCCC", "DDCC", "DDDD", "BBDD", "BCCB", "CCCC"],
];

describe("Rattan Diamonds reference and construction", () => {
  it("registers four block fabrics, straight set only, second after Nine Patch", () => {
    const p = getPattern("rattan-diamonds"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Rattan Diamonds");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["centre", "A"], ["diamonds", "B"], ["corners", "C"], ["weave", "D"], ["sashing", "E"], ["border", "F"],
    ]);
    expect(p.sections.slice(0, 4).map(s => s.label)).toEqual(["Centre diamond", "Rattan diamonds", "Corners", "Weave band"]);
    expect(countBlockFabrics(p.sections)).toBe(4);
    expect(PATTERN_META["rattan-diamonds"]).toEqual({ skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst", "qst"] });
    expect(PATTERN_FAMILIES["rattan-diamonds"]).toEqual(["diamond"]);
    expect(p.layouts).toEqual(["straight"]);
    expect(p.hasMath).toBe(true);
    expect(PATTERNS.filter(x => x.id === "rattan-diamonds")).toHaveLength(1);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[4].id).toBe("rattan-diamonds");
    expect(PATTERNS).toHaveLength(100);
  });

  it("keeps every block straight, even with a stale saved rotation, with identical yardage", () => {
    for (const layout of ["straight", "alternating", "barn-raising", "herringbone"] as const) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) expect(rotationFor("rattan-diamonds", layout, row, col, 3, 3)).toBe(0);
      expect(calculateYardage({ ...base, blockLayout: layout }).fabrics).toEqual(calculateYardage(base).fabrics);
    }
  });

  it("matches the reference image cell by cell (top, right, bottom, left edge samples)", () => {
    const e = 0.1;
    for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
      const at = [[0.5, e], [1 - e, 0.5], [0.5, 1 - e], [e, 0.5]].map(([dx, dy]): Pt => [col + dx, row + dy]);
      expect(at.map(([x, y]) => letterAt(x, y)).join(""), `polygons row ${row + 1} col ${col + 1}`).toBe(REFERENCE[row][col]);
      expect(at.map(([x, y]) => cellLetterAt(x, y)).join(""), `cell map row ${row + 1} col ${col + 1}`).toBe(REFERENCE[row][col]);
    }
    // Read literally the drawing is 24 HSTs and 12 plain squares (4 A, 4 C, 4 D) — not how it is sewn.
    const flat = RATTAN_DIAMONDS_CELLS.flat();
    expect(flat.filter(c => c.kind === "hst")).toHaveLength(24);
    expect(["centre", "diamonds", "corners", "weave"].map(r => flat.filter(c => c.kind === "square" && c.role === r).length)).toEqual([4, 0, 4, 4]);
  });

  it("tiles the block with no gaps or overlaps and agrees with the cell map everywhere", () => {
    expect(POLYS).toHaveLength(25);
    expect(SAMPLES.length).toBeGreaterThan(2500);
    for (const [x, y] of SAMPLES) {
      const got = letterAt(x, y);
      expect(got, `${x},${y}`).toHaveLength(1);
      expect(got, `${x},${y}`).toBe(cellLetterAt(x, y));
    }
    expect(POLYS.reduce((s, p) => s + area(p.points), 0)).toBeCloseTo(36, 12);
  });

  it("has finished areas of 8 / 8 / 8 / 12 and the stated unit areas", () => {
    const areas: Record<string, number> = {}, byUnit: Record<string, Record<string, number>> = {};
    for (const p of POLYS) {
      areas[p.role] = (areas[p.role] ?? 0) + area(p.points);
      if (p.turn === 0) { byUnit[p.unit] ??= { centre: 0, diamonds: 0, corners: 0, weave: 0 }; byUnit[p.unit][p.role] += area(p.points); }
    }
    expect(areas).toEqual({ centre: 8, diamonds: 8, corners: 8, weave: 12 });
    expect(byUnit).toEqual(RATTAN_DIAMONDS_COUNTS.unitArea);
    const c = RATTAN_DIAMONDS_COUNTS, u = c.unitArea;
    for (const role of ["centre", "diamonds", "corners", "weave"] as const) {
      expect(c.cornerUnits * u.corner[role] + c.edgeUnits * u.edge[role] + c.centres * u.centre[role]).toBe(c.area[role]);
    }
  });

  it("turns onto itself at every quarter turn but is NOT mirror symmetric (the diamonds spin one way)", () => {
    let mirrorLR = 0, mirrorTB = 0, transpose = 0;
    for (const [x, y] of SAMPLES) {
      const here = letterAt(x, y);
      expect(letterAt(6 - y, x), `${x},${y}`).toBe(here);
      if (letterAt(6 - x, y) !== here) mirrorLR++;
      if (letterAt(x, 6 - y) !== here) mirrorTB++;
      if (letterAt(y, x) !== here) transpose++;
    }
    // Every reflection must disagree over a large part of the block.
    for (const misses of [mirrorLR, mirrorTB, transpose]) expect(misses / SAMPLES.length).toBeGreaterThan(0.2);
    expect(turnRattanClockwise([0, 0])).toEqual([6, 0]);
    // Spin direction, read from the reference: the top-left diamond sits right of the corner, on the top edge.
    expect([letterAt(1.8, 0.6), letterAt(4.2, 0.6)]).toEqual(["B", "D"]);
    expect([letterAt(5.4, 1.8), letterAt(5.4, 4.2)]).toEqual(["B", "D"]);
  });

  it("draws one large on-point centre diamond, four small diamonds touching the edge and whole corner triangles", () => {
    const diamond = (pts: readonly Pt[]) => (x: number, y: number) => inside(pts, x, y);
    const big = diamond(RATTAN_DIAMONDS_CENTRE_DIAMOND);
    expect(RATTAN_DIAMONDS_CENTRE_DIAMOND).toEqual([[3, 1], [5, 3], [3, 5], [1, 3]]);
    const small = RATTAN_DIAMONDS_SMALL_DIAMONDS.map(({ centre: [cx, cy] }) => diamond([[cx, cy - 1], [cx + 1, cy], [cx, cy + 1], [cx - 1, cy]]));
    expect(RATTAN_DIAMONDS_SMALL_DIAMONDS.map(d => d.centre)).toEqual([[2, 1], [5, 2], [4, 5], [1, 4]]);
    expect(RATTAN_DIAMONDS_SMALL_DIAMONDS.map(d => d.tip)).toEqual([[2, 0], [6, 2], [4, 6], [0, 4]]);
    for (const { centre: [cx, cy], tip: [tx, ty] } of RATTAN_DIAMONDS_SMALL_DIAMONDS) {
      expect(Math.abs(tx - cx) + Math.abs(ty - cy)).toBe(1);
      expect(tx === 0 || tx === 6 || ty === 0 || ty === 6).toBe(true);
      // Just inside the tip is diamond fabric.
      // (nudged off the unit seam that splits the diamond)
      expect(letterAt(cx + (tx - cx) * 0.9 + (tx === cx ? 0.03 : 0), cy + (ty - cy) * 0.9 + (ty === cy ? 0.03 : 0))).toBe("B");
    }
    for (const [x, y] of SAMPLES) {
      expect(letterAt(x, y) === "A", `${x},${y}`).toBe(big(x, y));
      expect(letterAt(x, y) === "B", `${x},${y}`).toBe(small.some(s => s(x, y)));
      const cornerTriangle = x + y < 2 || (6 - x) + y < 2 || x + (6 - y) < 2 || (6 - x) + (6 - y) < 2;
      expect(letterAt(x, y) === "C", `${x},${y}`).toBe(cornerTriangle);
    }
  });

  it("keeps the centre square and each corner triangle as one whole piece with no seam inside", () => {
    const centre = POLYS.filter(p => p.piece === "centre");
    expect(centre).toHaveLength(1);
    expect(centre[0].points).toEqual([[2, 2], [4, 2], [4, 4], [2, 4]]);
    const corners = POLYS.filter(p => p.role === "corners");
    expect(corners).toHaveLength(4);
    expect(corners.every(p => p.piece === "half" && p.unit === "corner" && p.points.length === 3 && area(p.points) === 2)).toBe(true);
    expect(corners.find(p => p.turn === 0)!.points).toEqual([[0, 0], [2, 0], [0, 2]]);
    // No edge of any other polygon passes through the interior of a whole piece.
    for (const whole of [...centre, ...corners]) for (const other of POLYS) {
      if (other === whole) continue;
      other.points.forEach(([ax, ay], i) => {
        const [bx, by] = other.points[(i + 1) % other.points.length];
        for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(inside(whole.points, ax + (bx - ax) * t, ay + (by - ay) * t)).toBe(false);
      });
    }
    // Each small diamond is two quarters, one from a corner unit and one from the next edge unit.
    for (const { tip: [tx, ty] } of RATTAN_DIAMONDS_SMALL_DIAMONDS) {
      const parts = POLYS.filter(p => p.role === "diamonds" && p.points.some(([x, y]) => x === tx && y === ty));
      expect(parts.map(p => p.unit).sort()).toEqual(["corner", "edge"]);
      expect(parts.every(p => p.piece === "quarter" && area(p.points) === 1)).toBe(true);
    }
  });

  it("joins four blocks' corner triangles into one on-point square", () => {
    const tiled = (x: number, y: number) => letterAt(((x % 6) + 6) % 6, ((y % 6) + 6) % 6);
    for (const [dx, dy] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4], [1.7, 0.1], [0.1, -1.7], [-1.7, -0.1], [-0.1, 1.7], [0.9, 0.9], [-0.9, -0.9]]) expect(tiled(6 + dx, 6 + dy)).toBe("C");
    for (const [dx, dy] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) expect(tiled(6 + dx, 6 + dy)).not.toBe("C");
  });

  it("describes each unit's layout from the drawn geometry (chirality cannot drift)", () => {
    const where = { top: [0.5, 0.12], right: [0.88, 0.5], bottom: [0.5, 0.88], left: [0.12, 0.5], "upper left": [0.2, 0.2], "upper right": [0.8, 0.2], "lower right": [0.8, 0.8], "lower left": [0.2, 0.8] } as const;
    const origin = { corner: [[0, 0], [4, 0], [4, 4], [0, 4]], edge: [[2, 0], [4, 2], [2, 4], [0, 2]] } as const;
    for (const unit of ["corner", "edge"] as const) for (let turn = 0; turn < 4; turn++) {
      const lay = rattanDiamondsUnitLayout(unit, turn), [ox, oy] = origin[unit][turn];
      for (const part of [lay.half, ...lay.quarters]) {
        const [fx, fy] = where[part.at];
        expect(letterAt(ox + fx * 2, oy + fy * 2), `${unit} ${turn} ${part.at}`).toBe(L[part.role]);
      }
    }
    expect(rattanDiamondsUnitLayout("corner", 0)).toEqual({ spot: "top-left", half: { role: "corners", at: "upper left" }, quarters: [{ role: "diamonds", at: "right" }, { role: "weave", at: "bottom" }] });
    expect(rattanDiamondsUnitLayout("edge", 0)).toEqual({ spot: "top", half: { role: "weave", at: "upper right" }, quarters: [{ role: "diamonds", at: "left" }, { role: "centre", at: "bottom" }] });
    expect(rattanDiamondsUnitLayout("edge", 1)).toEqual({ spot: "right", half: { role: "weave", at: "lower right" }, quarters: [{ role: "diamonds", at: "top" }, { role: "centre", at: "left" }] });
  });

  it.each([
    [6, 1, 2, 2.5, 3.25, 3.5, 6.5, 0.25],
    [9, 1.5, 3, 3.5, 4.25, 4.5, 9.5, 0.25],
    [10, 10 / 6, 10 / 3, 10 / 3 + 0.5, 4.625, 4.875, 10.5, 0.2917],
    [12, 2, 4, 4.5, 5.25, 5.5, 12.5, 0.25],
    [15, 2.5, 5, 5.5, 6.25, 6.5, 15.5, 0.25],
    [18, 3, 6, 6.5, 7.25, 7.5, 18.5, 0.25],
  ])("hand-calculated dimensions at %s inches", (block, cell, unit, unitTrim, halfSquare, quarterSquare, blockTrim, margin) => {
    const d = rattanDiamondsDimensions(block);
    expect(d.cell).toBeCloseTo(cell, 12);
    expect(d.unit).toBeCloseTo(unit, 12);
    expect(d.unitTrim).toBeCloseTo(unitTrim, 12);
    expect(d.halfSquare).toBe(halfSquare);
    expect(d.quarterSquare).toBe(quarterSquare);
    expect(d.blockTrim).toBe(blockTrim);
    expect(d.rowTrim.w).toBe(blockTrim);
    expect(d.rowTrim.h).toBeCloseTo(unitTrim, 12);
    // Three units across and down, less two seams, is the unfinished block.
    expect(3 * d.unitTrim - 2 * 0.5).toBeCloseTo(d.blockTrim, 12);
    // Untrimmed unit: half gives S − 3/8", the quarter pair Q − 3/4"; at least 1/4" to trim.
    expect(d.untrimmed).toBe(Math.min(halfSquare - 0.375, quarterSquare - 0.75));
    expect(d.untrimmed - d.unitTrim).toBeCloseTo(margin, 4);
    expect(d.untrimmed - d.unitTrim).toBeGreaterThanOrEqual(0.25 - 1e-9);
    // Never smaller than the exact traditional cuts (U + 7/8 and U + 1 1/4).
    expect(d.halfSquare).toBeGreaterThanOrEqual(unit + 0.875);
    expect(d.quarterSquare).toBeGreaterThanOrEqual(unit + 1.25);
  });

  it("rounds only the two triangle squares, always up, and rejects bad sizes", () => {
    const ten = rattanDiamondsDimensions(10);
    expect([ten.unitTrim.toFixed(4), ten.halfSquare, ten.quarterSquare]).toEqual(["3.8333", 4.625, 4.875]);
    for (let block = 4; block <= 24; block += 0.25) {
      const d = rattanDiamondsDimensions(block);
      expect(d.untrimmed - d.unitTrim, `${block}`).toBeGreaterThanOrEqual(0.25 - 1e-9);
      expect(d.untrimmed - d.unitTrim, `${block}`).toBeLessThan(0.375);
      expect(Number.isInteger(d.halfSquare * 8) && Number.isInteger(d.quarterSquare * 8)).toBe(true);
    }
    for (const bad of [0, -6, NaN, Infinity]) expect(() => rattanDiamondsDimensions(bad)).toThrow();
  });

  it("cuts 9 squares per block (2 / 2 / 2 / 3) into 25 patches (5 / 8 / 4 / 8) with no spares", () => {
    const c = RATTAN_DIAMONDS_COUNTS;
    expect(c.squaresByRole).toEqual({ centre: 2, diamonds: 2, corners: 2, weave: 3 });
    expect(c.patchesByRole).toEqual({ centre: 5, diamonds: 8, corners: 4, weave: 8 });
    expect(c.cutSquares).toBe(9); expect(c.patches).toBe(25);
    for (const role of ["centre", "diamonds", "corners", "weave"] as const) {
      const whole = role === "centre" ? c.centreSquares : 0;
      expect(c.quarterSquares[role] + c.halfSquares[role] + whole).toBe(c.squaresByRole[role]);
      expect(c.quarterSquares[role] * 4 + c.halfSquares[role] * 2 + whole).toBe(c.patchesByRole[role]);
      // Triangles cut equal triangles drawn: nothing left over.
      expect(POLYS.filter(p => p.role === role && p.piece === "quarter")).toHaveLength(c.quarterSquares[role] * 4);
      expect(POLYS.filter(p => p.role === role && p.piece === "half")).toHaveLength(c.halfSquares[role] * 2);
      expect(POLYS.filter(p => p.role === role)).toHaveLength(c.patchesByRole[role]);
    }
    expect(POLYS.filter(p => p.unit === "corner")).toHaveLength(c.cornerUnits * 3);
    expect(POLYS.filter(p => p.unit === "edge")).toHaveLength(c.edgeUnits * 3);
  });

  it("matches the hand-calculated yardage for nine 12-inch blocks", () => {
    const r = calculateYardage(base);
    // 42.5" usable: 7 squares at 5.5", 8 at 5.25", 9 at 4.5" per strip.
    expect(lines(r, "A")).toEqual([[5.5, 9, 2], [4.5, 9, 1]]);
    expect(lines(r, "B")).toEqual([[5.5, 18, 3]]);
    expect(lines(r, "C")).toEqual([[5.25, 18, 3]]);
    expect(lines(r, "D")).toEqual([[5.5, 9, 2], [5.25, 18, 3]]);
    expect(["A", "B", "C", "D"].map(f => inches(r, f))).toEqual([15.5, 16.5, 15.75, 26.75]);
    // Quarter-yard rounding without the safety buffer.
    expect(["A", "B", "C", "D"].map(f => req(r, f)?.yards)).toEqual([0.5, 0.5, 0.5, 0.75]);
    const buffered = calculateYardage({ ...base, safetyBuffer: true });
    for (const f of ["A", "B", "C", "D"]) expect(req(buffered, f)!.yards).toBeGreaterThanOrEqual(req(r, f)!.yards);
    // Every cut is a square; only block fabrics are used; cut notes ride on the cutting lines.
    for (const f of ["A", "B", "C", "D"]) for (const p of pieces(r, f)) expect(p.w).toBe(p.h);
    expect(r.fabrics.map(f => f.fabric)).toEqual(["A", "B", "C", "D"]);
    expect(pieces(r, "B").map(p => p.label)).toEqual(["Quarter-square triangle squares||cut twice diagonally; 4 quarters each; 2 per block for the corner and edge units"]);
    expect(pieces(r, "C").map(p => p.label)).toEqual(["Half-square triangle squares||cut once diagonally; 2 halves each; 2 per block for the corner units"]);
    expect(pieces(r, "A").map(p => p.label.split("||")[0])).toEqual(["Quarter-square triangle squares", "Centre squares"]);
    expect(pieces(r, "D").map(p => p.label.split(";")[0])).toEqual(["Quarter-square triangle squares||cut twice diagonally", "Half-square triangle squares||cut once diagonally"]);
    expect(note(r, "9 squares per block")).toContain("36 corner units, 36 edge units and 9 centres for the quilt");
  });

  it("counts strips at the exact widths for a 10-inch block", () => {
    const r = calculateYardage({ ...base, blockSize: 10, quiltWidth: 30, quiltHeight: 30 });
    const unit = 10 / 3 + 0.5;
    const close = (got: number[][], want: number[][]) => { expect(got).toHaveLength(want.length); got.forEach((g, i) => g.forEach((v, j) => expect(v).toBeCloseTo(want[i][j], 10))); };
    // 42.5 / 4.625 = 9 per strip; / 4.875 = 8; / 3.8333 = 11.
    close(lines(r, "A"), [[4.875, 9, 2], [unit, 9, 1]]);
    close(lines(r, "B"), [[4.875, 18, 3]]);
    close(lines(r, "C"), [[4.625, 18, 2]]);
    close(lines(r, "D"), [[4.875, 9, 2], [4.625, 18, 2]]);
    expect(inches(r, "A")).toBeCloseTo(2 * 4.875 + unit, 10);
    expect(inches(r, "D")).toBeCloseTo(19, 10);
    expect(note(r, "Cutting per block")).toContain('1 centre square at 3.8333" (a hair over 3 13/16" ruler mark)');
    expect(note(r, "Cutting per block")).toContain('2 squares at 4.6250" (exactly 4 5/8" ruler mark) cut once diagonally');
    expect(note(r, "Step 8")).toContain('10.5000" (exactly 10 1/2" ruler mark) square UNFINISHED');
  });

  it("writes unit, chirality, grain, assembly, pressing and UNFINISHED notes with the right sizes", () => {
    const r = calculateYardage(base);
    for (let step = 1; step <= 9; step++) note(r, `Step ${step} — `);
    expect(note(r, "Rattan Diamonds:")).toContain("4 corner units and 4 edge units, each a three-triangle unit (one half-square triangle sewn to two quarter-square triangles), around 1 whole Fabric A centre square");
    expect(note(r, "9 squares per block")).toContain("9 squares per block (2 Fabric A, 2 Fabric B, 2 Fabric C, 3 Fabric D), cut into 25 pieces");
    expect(note(r, "Cutting per block")).toContain('Fabric D — 1 square at 5.5000" (exactly 5 1/2" ruler mark) cut twice diagonally (4 quarters) and 2 squares at 5.2500" (exactly 5 1/4" ruler mark) cut once diagonally (4 halves)');
    expect(note(r, "Strip cutting")).toContain("Fabric B — 3 strips cut 5.5000");
    expect(note(r, "Strip cutting")).toContain("up to 7 per strip; cut twice diagonally");
    expect(note(r, "Grain:")).toContain("every outer edge of every unit is on the straight grain");
    expect(note(r, "Mirror-image warning")).toContain("these units are chiral");
    expect(note(r, "Mirror-image warning")).toContain("Lay out each unit exactly as described before sewing");
    expect(note(r, "Mirror-image warning")).toContain('"HST + square" shortcut for three-triangle units is not used here because it always makes one unit plus its mirror image');
    expect(note(r, "Step 1")).toContain("twice, on both diagonals (4 quarters each)");
    expect(note(r, "Step 2")).toContain("Fabric B on the right, Fabric D on the bottom");
    expect(note(r, "Step 2")).toContain("Fabric B on the left, Fabric A on the bottom");
    expect(note(r, "Step 2")).toContain("starting at the square (right-angle) corner");
    expect(note(r, "Step 3")).toContain("Press toward the half triangle (Fabric C in corner units, Fabric D in edge units)");
    expect(note(r, "Step 4")).toContain('square up every unit to 4.5000" (exactly 4 1/2" ruler mark) UNFINISHED');
    expect(note(r, "Step 4")).toContain('cross at the 2.2500" (exactly 2 1/4" ruler mark) mark');
    expect(note(r, "Step 5")).toContain("top-left corner unit (Fabric C half upper left, Fabric B quarter on the right, Fabric D quarter on the bottom) + top edge unit (Fabric D half upper right, Fabric B quarter on the left, Fabric A quarter on the bottom) + top-right corner unit (Fabric C half upper right, Fabric B quarter on the bottom, Fabric D quarter on the left)");
    expect(note(r, "Step 5")).toContain('12.5000" (exactly 12 1/2" ruler mark) × 4.5000" (exactly 4 1/2" ruler mark)');
    expect(note(r, "Step 5")).toContain("Press both seams toward the corner units");
    expect(note(r, "Step 6")).toContain("left edge unit (Fabric D half upper left, Fabric B quarter on the bottom, Fabric A quarter on the right) + Fabric A centre square + right edge unit (Fabric D half lower right, Fabric B quarter on the top, Fabric A quarter on the left)");
    expect(note(r, "Step 6")).toContain("Press both seams toward the centre square");
    expect(note(r, "Step 7")).toContain("bottom-left corner unit (Fabric C half lower left, Fabric B quarter on the top, Fabric D quarter on the right) + bottom edge unit (Fabric D half lower left, Fabric B quarter on the right, Fabric A quarter on the top) + bottom-right corner unit (Fabric C half lower right, Fabric B quarter on the left, Fabric D quarter on the top)");
    expect(note(r, "Step 8")).toContain("The vertical seams nest");
    expect(note(r, "Step 8")).toContain("Press the two long seams open (recommended");
    expect(note(r, "Step 8")).toContain('Check each block at 12.5000" (exactly 12 1/2" ruler mark) square UNFINISHED');
    expect(note(r, "Points to match and pin")).toContain('exactly 1/4" in from the raw edge');
    expect(note(r, "Pressing plan")).toContain("rows 1 and 3 toward the corner units; row 2 toward the centre square");
    expect(note(r, "Step 9")).toContain("the four Fabric C corner triangles form one on-point square");
    expect(note(r, "Block setting — ")).toContain("straight set only");
    expect(note(r, "Block setting — ")).toContain("Never flip or mirror a block");
  });

  it("moves counts and note letters intact when fabrics are reassigned", () => {
    const r = calculateYardage({ ...base, assignments: { centre: "H", diamonds: "I", corners: "J", weave: "K" } });
    expect(lines(r, "H")).toEqual([[5.5, 9, 2], [4.5, 9, 1]]);
    expect(lines(r, "I")).toEqual([[5.5, 18, 3]]);
    expect(lines(r, "J")).toEqual([[5.25, 18, 3]]);
    expect(lines(r, "K")).toEqual([[5.5, 9, 2], [5.25, 18, 3]]);
    expect(["H", "I", "J", "K"].map(f => inches(r, f))).toEqual([15.5, 16.5, 15.75, 26.75]);
    expect(r.fabrics.map(f => f.fabric)).toEqual(["H", "I", "J", "K"]);
    expect(note(r, "9 squares per block")).toContain("(2 Fabric H, 2 Fabric I, 2 Fabric J, 3 Fabric K)");
    expect(note(r, "Step 2")).toContain("Fabric I on the right, Fabric K on the bottom");
    expect(note(r, "Step 6")).toContain("Fabric H centre square");
    const blockNotes = (r.notes ?? []).filter(n => /^(Rattan Diamonds:|9 squares|Cutting per block|Strip cutting|Mirror|Step [1-9]|Points|Pressing plan)/.test(n));
    expect(blockNotes.length).toBeGreaterThanOrEqual(15);
    for (const n of blockNotes) expect(n).not.toMatch(/Fabric [ABCD]\b/);
  });

  it("pools the half squares into one line when corners and weave share a fabric", () => {
    const r = calculateYardage({ ...base, assignments: { weave: "C" } });
    // 18 + 18 = 36 half squares at 5.25" → 5 strips (26.25"); 9 quarter squares → 2 strips (11").
    expect(lines(r, "C")).toEqual([[5.5, 9, 2], [5.25, 36, 5]]);
    expect(pieces(r, "C")).toHaveLength(2);
    expect(inches(r, "C")).toBe(26.25 + 11);
    expect(req(r, "D")).toBeUndefined();
    expect(lines(r, "A")).toEqual([[5.5, 9, 2], [4.5, 9, 1]]);
    expect(lines(r, "B")).toEqual([[5.5, 18, 3]]);
    expect(note(r, "9 squares per block")).toContain("(2 Fabric A, 2 Fabric B, 5 Fabric C)");
    // Quarter squares pool too: centre + diamonds on one fabric → 27 at 5.5" → 4 strips.
    const q = calculateYardage({ ...base, assignments: { diamonds: "A" } });
    expect(lines(q, "A")).toEqual([[5.5, 27, 4], [4.5, 9, 1]]);
  });

  it("adds sashing with intersections and a border without changing block counts", () => {
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(["A", "B", "C", "D"].map(f => inches(r, f))).toEqual([15.5, 16.5, 15.75, 26.75]);
    // Sashing: 12 strips 2.5 × 12.5 (3 per strip → 4) + 4 intersection squares → 5 strips × 2.5".
    expect(pieces(r, "E").map(p => [p.count, p.w, p.h])).toEqual([[12, 12.5, 2.5], [4, 2.5, 2.5]]);
    expect(inches(r, "E")).toBe(12.5);
    expect(inches(r, "F")).toBe(17.5); // 5 border strips × 3.5"
    expect(note(r, "Step 9")).toContain("12 Fabric E strips");
    expect(note(r, "Step 9")).toContain("4 same-fabric intersection squares");
    expect(note(r, "Step 9")).toContain("on-point Fabric C squares of the edge-to-edge setting do not form");
  });
});
