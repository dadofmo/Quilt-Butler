import { describe, it, expect } from "vitest";
import {
  KISSES_AND_RINGS_CELLS, KISSES_AND_RINGS_COUNTS, KISSES_AND_RINGS_X_OUTLINE,
  kissesAndRingsDimensions, kissesAndRingsPolygons, turnKissesClockwise,
} from "../kisses-and-rings";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, PATTERN_FAMILIES, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "kisses-and-rings", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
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
const count = (r: R, f: string) => pieces(r, f).reduce((s, p) => s + p.count, 0);
const inches = (r: R, f: string) => req(r, f)?.totalInches;
/** [cut size, pieces, strips] per cut line, largest cut first. */
const lines = (r: R, f: string) => (req(r, f)?.strips ?? []).map(g => [g.stripWidth, g.pieces.reduce((s, p) => s + p.count, 0), g.count]).sort((a, b) => b[0] - a[0]);
const note = (r: R, start: string) => { const n = (r.notes ?? []).filter(x => x.startsWith(start)); expect(n, start).toHaveLength(1); return n[0]; };
const area = (pts: Pt[]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const inside = (pts: readonly Pt[], x: number, y: number) => {
  const c = pts.map(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
};
const L: Record<string, string> = { ring: "A", background: "B", kiss: "C" };
const POLYS = kissesAndRingsPolygons(6);
const letterAt = (x: number, y: number) => POLYS.filter(p => inside(p.points, x, y)).map(p => L[p.role]).join("");
/** The independent cell map's answer at a point (not on a grid line or diagonal). */
const cellLetterAt = (x: number, y: number) => {
  const col = Math.floor(x), row = Math.floor(y), dx = x - col, dy = y - row, cell = KISSES_AND_RINGS_CELLS[row][col];
  if (cell.kind === "square") return L[cell.role];
  if (cell.seam === "\\") return L[dx > dy ? cell.tr : cell.bl];
  return L[dx + dy < 1 ? cell.tl : cell.br];
};
const SAMPLES: Pt[] = [];
for (let y = 0.0377; y < 6; y += 0.1733) for (let x = 0.0519; x < 6; x += 0.1811) SAMPLES.push([x, y]);

// The reference image read cell by cell: top, right, bottom, left edge letters.
const REFERENCE = [
  ["BAAB", "ABBA", "BBBB", "BBBB", "AABB", "BBAA"],
  ["ABBA", "BCCB", "BBCC", "BCCB", "BBCC", "AABB"],
  ["BBBB", "CCBB", "CCCC", "CCCC", "CBBC", "BBBB"],
  ["BBBB", "BCCB", "CCCC", "CCCC", "BBCC", "BBBB"],
  ["BBAA", "CCBB", "CBBC", "CCBB", "CBBC", "BAAB"],
  ["AABB", "BBAA", "BBBB", "BBBB", "BAAB", "ABBA"],
];

describe("Kisses and Rings reference and construction", () => {
  it("registers three block fabrics, straight set only, second after Nine Patch", () => {
    const p = getPattern("kisses-and-rings"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Kisses and Rings");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["ring", "A"], ["background", "B"], ["kiss", "C"], ["sashing", "D"], ["border", "E"],
    ]);
    expect(p.sections.slice(0, 3).map(s => s.label)).toEqual(["Rings", "Background", "Kisses (centre X)"]);
    expect(countBlockFabrics(p.sections)).toBe(3);
    expect(PATTERN_META["kisses-and-rings"]).toEqual({ skill: "confident", fabricCount: 3, techniques: ["squares", "hst", "flip"] });
    expect(PATTERN_FAMILIES["kisses-and-rings"]).toEqual(["cross"]);
    expect(p.layouts).toEqual(["straight"]);
    expect(p.hasMath).toBe(true);
    expect(PATTERNS.filter(x => x.id === "kisses-and-rings")).toHaveLength(1);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[5].id).toBe("kisses-and-rings");
    expect(PATTERNS).toHaveLength(100);
  });

  it("keeps every block straight, even with a stale saved rotation, with identical yardage", () => {
    for (const layout of ["straight", "alternating", "barn-raising", "herringbone"] as const) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) expect(rotationFor("kisses-and-rings", layout, row, col, 3, 3)).toBe(0);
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
  });

  it("tiles the block with no gaps or overlaps and agrees with the cell map everywhere", () => {
    expect(POLYS).toHaveLength(29);
    for (const [x, y] of SAMPLES) {
      const got = letterAt(x, y);
      expect(got, `${x},${y}`).toHaveLength(1);
      expect(got, `${x},${y}`).toBe(cellLetterAt(x, y));
    }
    expect(POLYS.reduce((s, p) => s + area(p.points), 0)).toBeCloseTo(36, 12);
  });

  it("has finished areas of 6 / 20 / 10 and the stated unit areas", () => {
    const areas: Record<string, number> = {}, byUnit: Record<string, Record<string, number>> = {};
    for (const p of POLYS) {
      areas[p.role] = (areas[p.role] ?? 0) + area(p.points);
      if (p.turn === 0) { byUnit[p.unit] ??= { ring: 0, background: 0, kiss: 0 }; byUnit[p.unit][p.role] += area(p.points); }
    }
    expect(areas).toEqual({ background: 20, ring: 6, kiss: 10 });
    expect(byUnit).toEqual(KISSES_AND_RINGS_COUNTS.unitArea);
    expect(KISSES_AND_RINGS_COUNTS.area).toEqual({ ring: 6, background: 20, kiss: 10 });
    const c = KISSES_AND_RINGS_COUNTS, u = c.unitArea;
    for (const role of ["ring", "background", "kiss"] as const) {
      expect(c.cornerUnits * u.corner[role] + c.edgeUnits * u.edge[role] + c.centres * u.centre[role]).toBe(c.area[role]);
    }
    expect(c.patches).toBe(POLYS.length);
  });

  it("has full D4 symmetry: both mirrors, the diagonal transpose and the quarter turn", () => {
    for (const [x, y] of SAMPLES) {
      const here = letterAt(x, y);
      expect(letterAt(6 - x, y)).toBe(here);
      expect(letterAt(x, 6 - y)).toBe(here);
      expect(letterAt(y, x)).toBe(here);
      expect(letterAt(6 - y, x)).toBe(here);
    }
    expect(turnKissesClockwise([0, 0])).toEqual([6, 0]);
  });

  it("draws the centre X as one 12-sided kiss region with touching tips", () => {
    expect(KISSES_AND_RINGS_X_OUTLINE).toHaveLength(12);
    expect(area([...KISSES_AND_RINGS_X_OUTLINE])).toBe(10);
    // Every kiss polygon lies inside the outline, and together they fill it (area 10).
    const even = (x: number, y: number) => { // even-odd point-in-polygon for the concave outline
      let hit = false; const o = KISSES_AND_RINGS_X_OUTLINE;
      for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
        const [xi, yi] = o[i], [xj, yj] = o[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
    for (const [x, y] of SAMPLES) expect(letterAt(x, y) === "C", `${x},${y}`).toBe(even(x, y));
    // Two kiss tips touch at the midpoint of each side of the centre square.
    for (const [x, y] of [[3, 2], [4, 3], [3, 4], [2, 3]]) {
      const touching = POLYS.filter(p => p.piece === "kiss-tip" && p.unit === "edge" && p.points.some(([px, py]) => px === x && py === y));
      expect(touching, `${x},${y}`).toHaveLength(2);
    }
    // The background point reaches the centre square between them.
    expect([letterAt(3, 1.9), letterAt(4.1, 3), letterAt(3, 4.1), letterAt(1.9, 3)]).toEqual(["B", "B", "B", "B"]);
  });

  it("keeps each ring band one continuous piece with no seam inside it", () => {
    const bands = POLYS.filter(p => p.role === "ring");
    expect(bands).toHaveLength(4);
    expect(bands.every(p => p.piece === "ring-band" && p.unit === "corner" && area(p.points) === 1.5)).toBe(true);
    expect(new Set(bands.map(p => p.turn)).size).toBe(4);
    // Top-left band: exactly the strip between x + y = 1 and x + y = 2.
    const tl = bands.find(p => p.turn === 0)!;
    expect(tl.points).toEqual([[1, 0], [2, 0], [0, 2], [0, 1]]);
    // No edge of any other polygon passes through the interior of a band.
    for (const band of bands) for (const other of POLYS) {
      if (other === band) continue;
      other.points.forEach(([ax, ay], i) => {
        const [bx, by] = other.points[(i + 1) % other.points.length];
        for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(inside(band.points, ax + (bx - ax) * t, ay + (by - ay) * t)).toBe(false);
      });
    }
    // A tiny background triangle sits at each very corner, outside the band.
    expect([letterAt(0.2, 0.2), letterAt(5.8, 0.2), letterAt(5.8, 5.8), letterAt(0.2, 5.8)]).toEqual(["B", "B", "B", "B"]);
    expect(POLYS.filter(p => p.piece === "corner-tip").every(p => area(p.points) === 0.5)).toBe(true);
  });

  it("joins four blocks into an on-point ring around a small background square", () => {
    // Sample around the meeting corner of four edge-to-edge blocks (block size 6).
    const tiled = (x: number, y: number) => letterAt(((x % 6) + 6) % 6, ((y % 6) + 6) % 6);
    for (const [dx, dy] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) expect(tiled(6 + dx, 6 + dy)).toBe("B");
    for (const [dx, dy] of [[0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75], [1.5, 0.05], [0.05, -1.5], [-1.5, -0.05], [-0.05, 1.5]]) expect(tiled(6 + dx, 6 + dy)).toBe("A");
    for (const [dx, dy] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) expect(tiled(6 + dx, 6 + dy)).toBe("B");
  });

  it.each([
    [6, 1, 1.5, 2.5, 3, 6.5],
    [9, 1.5, 2, 3.5, 4, 9.5],
    [10, 10 / 6, 10 / 6 + 0.5, 20 / 6 + 0.5, 4.375, 10.5],
    [12, 2, 2.5, 4.5, 5, 12.5],
    [15, 2.5, 3, 5.5, 6, 15.5],
    [18, 3, 3.5, 6.5, 7, 18.5],
  ])("hand-calculated dimensions at %s inches", (block, unit, flipSquare, unitTrim, hstStarter, blockTrim) => {
    const d = kissesAndRingsDimensions(block);
    expect(d.unit).toBeCloseTo(unit, 12);
    expect(d.flipSquare).toBeCloseTo(flipSquare, 12);
    expect(d.unitTrim).toBeCloseTo(unitTrim, 12);
    expect(d.hstStarter).toBe(hstStarter);
    expect(d.blockTrim).toBe(blockTrim);
    expect(d.rowTrim.w).toBe(blockTrim);
    expect(d.rowTrim.h).toBeCloseTo(unitTrim, 12);
    // Three units across and down, less two seams, is the unfinished block.
    expect(3 * d.unitTrim - 2 * 0.5).toBeCloseTo(d.blockTrim, 12);
    // A two-at-a-time HST from starter S is S − 3/8" unfinished: at least 1/8" to trim.
    expect(d.hstStarter - 0.375 - d.unitTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
    // A flip square finishes as a triangle with legs of one unit; two of them
    // on one side of an edge square overlap by exactly the 1/2" seam allowances.
    expect(d.flipSquare - 0.5).toBeCloseTo(d.unit, 12);
    expect(2 * d.flipSquare - d.unitTrim).toBeCloseTo(0.5, 12);
  });

  it("rounds only the HST starter, and always up", () => {
    const ten = kissesAndRingsDimensions(10);
    expect([ten.flipSquare.toFixed(4), ten.unitTrim.toFixed(4), ten.hstStarter]).toEqual(["2.1667", "3.8333", 4.375]);
    expect(ten.hstStarter - 0.375).toBe(4);
    expect(ten.hstStarter - 0.375 - ten.unitTrim).toBeCloseTo(1 / 6, 10);
    for (const block of [6, 9, 12, 15, 18]) { const d = kissesAndRingsDimensions(block); expect(d.hstStarter - 0.375 - d.unitTrim).toBeCloseTo(0.125, 12); }
    expect(kissesAndRingsDimensions(9.25).hstStarter).toBe(4.125); // 4.0833 → 4 1/8
    for (const bad of [0, -6, NaN, Infinity]) expect(() => kissesAndRingsDimensions(bad)).toThrow();
  });

  it("has 25 cut pieces per block (2 / 10 / 13) and 2 HST pairs with no spares", () => {
    const c = KISSES_AND_RINGS_COUNTS;
    expect(c.cutsByRole).toEqual({ ring: 2, background: 10, kiss: 13 });
    expect(c.ringStarters).toBe(c.cutsByRole.ring);
    expect(c.backgroundStarters + c.backgroundEdgeSquares + c.backgroundFlipSquares).toBe(c.cutsByRole.background);
    expect(c.kissCentreSquares + c.kissFlipSquares).toBe(c.cutsByRole.kiss);
    expect(c.cutsByRole.ring + c.cutsByRole.background + c.cutsByRole.kiss).toBe(c.cutPieces);
    expect(c.cutPieces).toBe(25);
    expect(c.hstPairs).toBe(2);
    expect(c.ringStarters).toBe(c.hstPairs); expect(c.backgroundStarters).toBe(c.hstPairs);
    expect(c.hstPairs * 2).toBe(c.largeHsts); expect(c.largeHsts).toBe(c.cornerUnits);
    expect(c.backgroundEdgeSquares).toBe(c.edgeUnits); expect(c.backgroundFlipSquares).toBe(c.cornerUnits);
    expect(c.kissEdgeFlipSquares).toBe(c.edgeUnits * 2); expect(c.kissCornerFlipSquares).toBe(c.cornerUnits);
    expect(c.kissEdgeFlipSquares + c.kissCornerFlipSquares).toBe(c.kissFlipSquares);
    // Units match the drawn polygons.
    expect(POLYS.filter(p => p.piece === "ring-band")).toHaveLength(c.cornerUnits);
    expect(POLYS.filter(p => p.piece === "edge-field")).toHaveLength(c.edgeUnits);
    expect(POLYS.filter(p => p.piece === "kiss-tip" && p.unit === "edge")).toHaveLength(c.kissEdgeFlipSquares);
    expect(POLYS.filter(p => p.piece === "kiss-tip" && p.unit === "corner")).toHaveLength(c.kissCornerFlipSquares);
    expect(POLYS.filter(p => p.piece === "corner-tip")).toHaveLength(c.backgroundFlipSquares);
    expect(POLYS.filter(p => p.piece === "centre")).toHaveLength(c.kissCentreSquares);
  });

  it("matches the hand-calculated yardage for nine 12-inch blocks", () => {
    const r = calculateYardage(base);
    // 42.5" usable: 8 five-inch, 9 four-and-a-half-inch, 17 two-and-a-half-inch squares per strip.
    expect(lines(r, "A")).toEqual([[5, 18, 3]]);
    expect(lines(r, "B")).toEqual([[5, 18, 3], [4.5, 36, 4], [2.5, 36, 3]]);
    expect(lines(r, "C")).toEqual([[4.5, 9, 1], [2.5, 108, 7]]);
    expect([inches(r, "A"), inches(r, "B"), inches(r, "C")]).toEqual([15, 40.5, 22]);
    expect([count(r, "A"), count(r, "B"), count(r, "C")]).toEqual([18, 90, 117]);
    // Quarter-yard rounding without the safety buffer: 15/36, 40.5/36, 22/36.
    expect([req(r, "A")?.yards, req(r, "B")?.yards, req(r, "C")?.yards]).toEqual([0.5, 1.25, 0.75]);
    const buffered = calculateYardage({ ...base, safetyBuffer: true });
    for (const f of ["A", "B", "C"]) expect(req(buffered, f)!.yards).toBeGreaterThanOrEqual(req(r, f)!.yards);
    // Every cut is a square; only block fabrics are used.
    for (const f of ["A", "B", "C"]) for (const p of pieces(r, f)) expect(p.w).toBe(p.h);
    expect(r.fabrics.map(f => f.fabric)).toEqual(["A", "B", "C"]);
    expect(note(r, "25 cut pieces per block")).toContain("36 large HSTs (18 pairs), 36 corner units, 36 edge units and 9 centres for the quilt");
  });

  it("counts strips at the exact unrounded widths for a 10-inch block", () => {
    const r = calculateYardage({ ...base, blockSize: 10, quiltWidth: 30, quiltHeight: 30 });
    const flip = 10 / 6 + 0.5, unit = 20 / 6 + 0.5;
    const close = (got: number[][], want: number[][]) => { expect(got).toHaveLength(want.length); got.forEach((g, i) => g.forEach((v, j) => expect(v).toBeCloseTo(want[i][j], 10))); };
    // 42.5 / 4.375 = 9 per strip; / 3.8333 = 11; / 2.1667 = 19.
    close(lines(r, "A"), [[4.375, 18, 2]]);
    close(lines(r, "B"), [[4.375, 18, 2], [unit, 36, 4], [flip, 36, 2]]);
    close(lines(r, "C"), [[unit, 9, 1], [flip, 108, 6]]);
    expect(inches(r, "A")).toBeCloseTo(8.75, 10);
    expect(inches(r, "B")).toBeCloseTo(2 * 4.375 + 4 * unit + 2 * flip, 10);
    expect(inches(r, "C")).toBeCloseTo(unit + 6 * flip, 10);
    expect(note(r, "Cutting per block")).toContain('2.1667" (a hair under 2 3/16" ruler mark)');
    expect(note(r, "Step 1")).toContain('3.8333" (a hair over 3 13/16" ruler mark) square UNFINISHED');
    expect(note(r, "Step 7")).toContain('10.5000" (exactly 10 1/2" ruler mark) square UNFINISHED');
  });

  it("writes unit, assembly, pressing and UNFINISHED notes with the right sizes", () => {
    const r = calculateYardage(base);
    for (let step = 1; step <= 8; step++) note(r, `Step ${step} — `);
    expect(note(r, "Kisses and Rings:")).toContain("4 corner units");
    expect(note(r, "25 cut pieces per block")).toContain("25 cut pieces per block: 2 Fabric A, 10 Fabric B, 13 Fabric C.");
    expect(note(r, "Cutting per block")).toContain('Fabric C — 1 centre square at 4.5000" (exactly 4 1/2" ruler mark) and 12 flip squares at 2.5000" (exactly 2 1/2" ruler mark)');
    expect(note(r, "Strip cutting")).toContain("Fabric C — 1 strip cut 4.5000");
    expect(note(r, "Strip cutting")).toContain("7 strips cut 2.5000");
    expect(note(r, "Step 1")).toContain("2 Fabric A/B pairs per block — exactly 4 large HSTs, no spares; 18 pairs for the quilt");
    expect(note(r, "Step 1")).toContain("Press toward Fabric B");
    expect(note(r, "Step 1")).toContain('Trim every HST to 4.5000" (exactly 4 1/2" ruler mark) square UNFINISHED');
    expect(note(r, "Step 2")).toContain("Place a Fabric B flip square right sides together on the Fabric A corner, and a Fabric C flip square on the opposite (Fabric B) corner");
    expect(note(r, "Step 2")).toContain("parallel to the HST seam");
    expect(note(r, "Step 2")).toContain("press toward the corner");
    expect(note(r, "Step 3")).toContain("form a V");
    expect(note(r, "Step 3")).toContain('meet exactly 1/4" in from the raw edge at the midpoint');
    expect(note(r, "Step 4")).toContain("Press both seams toward the corner units");
    expect(note(r, "Step 4")).toContain('12.5000" (exactly 12 1/2" ruler mark) × 4.5000" (exactly 4 1/2" ruler mark)');
    expect(note(r, "Step 5")).toContain("Fabric C centre square");
    expect(note(r, "Step 5")).toContain("Press both seams toward the centre square");
    expect(note(r, "Step 6")).toContain("Press both seams toward the corner units");
    expect(note(r, "Step 7")).toContain("The vertical seams nest");
    expect(note(r, "Step 7")).toContain("toward Row 2, or press them open");
    expect(note(r, "Step 7")).toContain('Check each block at 12.5000" (exactly 12 1/2" ruler mark) square UNFINISHED');
    expect(note(r, "Points to match and pin")).toContain('eight "kiss" tips');
    expect(note(r, "Pressing plan")).toContain("large HSTs toward Fabric B");
    expect(note(r, "Optional tip")).toContain("bonus mini-HST");
    expect(note(r, "Step 8")).toContain("continuous on-point ring");
    expect(note(r, "Block setting — ")).toContain("straight set only");
    expect((r.notes ?? []).some(n => /Y-seams are|template/i.test(n) && !/no templates or Y-seams/.test(n))).toBe(false);
  });

  it("moves counts and note letters intact when fabrics are reassigned", () => {
    const r = calculateYardage({ ...base, assignments: { ring: "H", background: "I", kiss: "J" } });
    expect(lines(r, "H")).toEqual([[5, 18, 3]]);
    expect(lines(r, "I")).toEqual([[5, 18, 3], [4.5, 36, 4], [2.5, 36, 3]]);
    expect(lines(r, "J")).toEqual([[4.5, 9, 1], [2.5, 108, 7]]);
    expect([inches(r, "H"), inches(r, "I"), inches(r, "J")]).toEqual([15, 40.5, 22]);
    expect(r.fabrics.map(f => f.fabric)).toEqual(["H", "I", "J"]);
    expect(note(r, "25 cut pieces per block")).toContain("2 Fabric H, 10 Fabric I, 13 Fabric J");
    expect(note(r, "Step 1")).toContain("2 Fabric H/I pairs per block");
    expect(note(r, "Step 2")).toContain("Place a Fabric I flip square right sides together on the Fabric H corner, and a Fabric J flip square");
    const blockNotes = (r.notes ?? []).filter(n => /^(Kisses and Rings:|25 cut|Cutting per block|Strip cutting|Step [1-8]|Points|Pressing plan)/.test(n));
    expect(blockNotes.length).toBeGreaterThanOrEqual(13);
    for (const n of blockNotes) expect(n).not.toMatch(/Fabric [ABC]\b/);
  });

  it("pools same-size squares when background and kisses share one fabric", () => {
    const r = calculateYardage({ ...base, assignments: { kiss: "B" } });
    expect(lines(r, "A")).toEqual([[5, 18, 3]]);
    // 36 + 9 = 45 squares at 4.5" → 5 strips; 36 + 108 = 144 at 2.5" → 9 strips.
    expect(lines(r, "B")).toEqual([[5, 18, 3], [4.5, 45, 5], [2.5, 144, 9]]);
    expect(pieces(r, "B")).toHaveLength(3);
    expect(inches(r, "B")).toBe(15 + 22.5 + 22.5);
    expect(req(r, "C")).toBeUndefined();
    expect(note(r, "25 cut pieces per block")).toContain("25 cut pieces per block: 2 Fabric A, 23 Fabric B.");
  });

  it("adds sashing with intersections and a border without changing block counts", () => {
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(lines(r, "A")).toEqual([[5, 18, 3]]);
    expect(lines(r, "B")).toEqual([[5, 18, 3], [4.5, 36, 4], [2.5, 36, 3]]);
    expect(lines(r, "C")).toEqual([[4.5, 9, 1], [2.5, 108, 7]]);
    // Sashing: 12 strips 2.5 × 12.5 (3 per strip → 4) + 4 intersection squares → 5 strips × 2.5".
    expect(pieces(r, "D").map(p => [p.count, p.w, p.h])).toEqual([[12, 12.5, 2.5], [4, 2.5, 2.5]]);
    expect(inches(r, "D")).toBe(12.5);
    expect(inches(r, "E")).toBe(17.5); // 5 border strips × 3.5"
    expect(note(r, "Step 8")).toContain("12 Fabric D strips");
    expect(note(r, "Step 8")).toContain("4 same-fabric intersection squares");
    expect(note(r, "Step 8")).toContain("on-point rings of the edge-to-edge setting do not form");
  });
});
