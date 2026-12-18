import { describe, it, expect } from "vitest";
import { STEPPING_CUBES_CELLS, STEPPING_CUBES_COUNTS, STEPPING_CUBES_MERGED, pairFor, steppingCubesDimensions, steppingCubesPolygons } from "../stepping-cubes";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "stepping-cubes", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
  blockSize: 12, fabricWidth: 44, borderWidth: 0, sashingWidth: 0, assignments: {},
  safetyBuffer: false, fabricNames: {}, fabricPhotos: {}, cornerAccentSize: 0,
  patchworkFabricCount: 3, patchworkGrid: {}, pricePerYard: "", itemPrices: {},
  fabricSource: "yardage", jellyRollStripCount: 40, fatQuarterWidth: 18, fatQuarterHeight: 21,
  fatQuarterTrimMargin: .5, fatQuarterCount: 20, alternateBlocks: false, blockLayout: "straight",
  customBlock: null, customBlockB: null, useBlockB: false, customSwapPair: null,
};
type R = ReturnType<typeof calculateYardage>;
const cuts = (r: R, f: string, label: string) => r.fabrics.find(x => x.fabric === f)?.pieces.filter(p => p.label.startsWith(label)) ?? [];
const count = (r: R, f: string, label: string) => cuts(r, f, label).reduce((s, p) => s + p.count, 0);
const inches = (r: R, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches;
const stripGroups = (r: R, f: string) => r.fabrics.find(x => x.fabric === f)?.strips ?? [];
const area = (pts: [number, number][]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const POLYS = steppingCubesPolygons(6);
const roleAt = (x: number, y: number) => POLYS.filter(p => {
  const c = p.points.map(([ax, ay], i) => { const [bx, by] = p.points[(i + 1) % p.points.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
}).map(p => p.role);
const L: Record<string, string> = { accent: "A", light: "B", field: "C", dark: "D" };
const letterAt = (x: number, y: number) => roleAt(x, y).map(r => L[r]).join("");

describe("Stepping Cubes reference and construction", () => {
  it("registers four block fabrics, both settings, and keeps Nine Patch first", () => {
    const p = getPattern("stepping-cubes"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Stepping Cubes");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["accent", "A"], ["light", "B"], ["field", "C"], ["dark", "D"], ["sashing", "E"], ["border", "F"],
    ]);
    expect(countBlockFabrics(p.sections)).toBe(4);
    expect(PATTERN_META["stepping-cubes"]).toEqual({ skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] });
    expect(p.layouts).toEqual(["straight", "alternating"]);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[7].id).toBe("stepping-cubes");
    expect(PATTERNS[8].id).toBe("diamond-weave");
    expect(PATTERNS).toHaveLength(100);
  });

  it("matches the reference image cell by cell (top, right, bottom, left edge samples)", () => {
    const expected = [
      ["ABBA", "BBBB", "BDDB", "BBDD", "BBBB", "AABB"],
      ["CCCC", "CCCC", "DDDD", "DDDD", "CCCC", "CCCC"],
      ["CCCC", "CCCC", "DAAD", "DDAA", "CCCC", "CCCC"],
      ["BBDD", "BBBB", "AABB", "ABBA", "BBBB", "BDDB"],
      ["DDDD", "CCCC", "CCCC", "CCCC", "CCCC", "DDDD"],
      ["DDAA", "CCCC", "CCCC", "CCCC", "CCCC", "DAAD"],
    ];
    const e = 0.1;
    for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
      const got = [[0.5, e], [1 - e, 0.5], [0.5, 1 - e], [e, 0.5]].map(([dx, dy]) => letterAt(col + dx, row + dy)).join("");
      expect(got, `row ${row + 1} col ${col + 1}`).toBe(expected[row][col]);
    }
  });

  it("has 24 whole cells and 12 HSTs in the specified pairings, with the right areas", () => {
    const flat = STEPPING_CUBES_CELLS.flat();
    const squares = flat.filter(c => c.kind === "square");
    expect(squares.map(c => c.kind === "square" && L[c.role]).sort().join("")).toBe("B".repeat(4) + "C".repeat(16) + "D".repeat(4));
    const pairs: Record<string, number> = {};
    for (const c of flat) { const p = pairFor(c); if (p) pairs[p] = (pairs[p] ?? 0) + 1; }
    expect(pairs).toEqual({ accentLight: 4, lightDark: 4, accentDark: 4 });
    for (const [k, v] of Object.entries(STEPPING_CUBES_COUNTS.starterPairs)) expect(v * 2).toBe(pairs[k]);
    expect(STEPPING_CUBES_COUNTS.hsts).toBe(12);
    const areas: Record<string, number> = {}, patches: Record<string, number> = {};
    for (const p of POLYS) { areas[L[p.role]] = (areas[L[p.role]] ?? 0) + area(p.points); patches[L[p.role]] = (patches[L[p.role]] ?? 0) + 1; }
    expect(areas).toEqual({ A: 4, B: 8, C: 16, D: 8 });
    // One polygon per finished patch: continuous pieces are never split.
    expect(POLYS).toHaveLength(STEPPING_CUBES_COUNTS.patches);
    expect(patches).toEqual({ A: 8, B: 12, C: 3, D: 11 });
  });

  it("merges only same-fabric whole cells, and counts 22 cut pieces per block", () => {
    for (const m of STEPPING_CUBES_MERGED)
      for (let r = m.row; r < m.row + m.rows; r++) for (let c = m.col; c < m.col + m.cols; c++)
        expect(STEPPING_CUBES_CELLS[r][c]).toEqual({ kind: "square", role: m.role });
    expect(STEPPING_CUBES_MERGED.map(m => [m.kind, L[m.role], m.rows, m.cols])).toEqual([
      ["topBar", "D", 1, 2], ["largeSquare", "C", 2, 2], ["largeSquare", "C", 2, 2], ["bottomRectangle", "C", 2, 4],
    ]);
    const c = STEPPING_CUBES_COUNTS, pairsTotal = c.starterPairs.accentLight + c.starterPairs.lightDark + c.starterPairs.accentDark;
    expect(c.singleSquares.light + c.singleSquares.dark + c.largeSquares + c.topBars + c.bottomRectangles + pairsTotal * 2).toBe(22);
    expect(c.cutPieces).toBe(22);
    const r = calculateYardage({ ...base, quiltWidth: 12, quiltHeight: 12 });
    const perFabric = Object.fromEntries(["A", "B", "C", "D"].map(f => [f, r.fabrics.find(x => x.fabric === f)?.pieces.reduce((s, p) => s + p.count, 0)]));
    expect(perFabric).toEqual({ A: 4, B: 8, C: 3, D: 7 });
  });

  it("is mirror symmetric left to right only, with the reference's visual features", () => {
    for (let y = 0.0377; y < 6; y += 0.1733) for (let x = 0.0519; x < 6; x += 0.1811) {
      expect(roleAt(x, y)).toHaveLength(1);
      expect(letterAt(6 - x, y)).toBe(letterAt(x, y));
    }
    // Not 180° symmetric: row 2 col 3 is D, its half-turn partner row 5 col 4 is C.
    expect([letterAt(2.5, 1.5), letterAt(3.5, 4.5)]).toEqual(["D", "C"]);
    // Not quarter-turn symmetric either, so the alternating turn is a real choice.
    expect([letterAt(2.5, 1.5), letterAt(6 - 1.5, 2.5)]).toEqual(["D", "C"]);
    // Accent diamond on the centre line across rows 3-4, navy chevron above it.
    expect([letterAt(2.9, 2.7), letterAt(3.1, 2.7), letterAt(2.9, 3.3), letterAt(3.1, 3.3)]).toEqual(["A", "A", "A", "A"]);
    expect([letterAt(2.9, 0.5), letterAt(3.1, 0.5), letterAt(3, 1.5), letterAt(2.2, 2.2), letterAt(3.8, 2.2)]).toEqual(["D", "D", "D", "D", "D"]);
    // Navy side columns in rows 4-6 and accent triangles in all four corners.
    expect([letterAt(0.2, 3.8), letterAt(0.5, 4.5), letterAt(0.8, 5.2), letterAt(5.8, 3.8), letterAt(5.5, 4.5), letterAt(5.2, 5.2)]).toEqual(Array(6).fill("D"));
    expect([letterAt(0.2, 0.2), letterAt(5.8, 0.2), letterAt(0.2, 5.8), letterAt(5.8, 5.8)]).toEqual(["A", "A", "A", "A"]);
  });

  it.each([
    [6, 1, 1.5, 2.5, 4.5, 2],
    [9, 1.5, 2, 3.5, 6.5, 2.5],
    [12, 2, 2.5, 4.5, 8.5, 3],
    [15, 2.5, 3, 5.5, 10.5, 3.5],
    [18, 3, 3.5, 6.5, 12.5, 4],
  ])("hand-calculated cuts at %s inches", (block, unit, trim, twoSquare, fourLong, starter) => {
    const d = steppingCubesDimensions(block);
    expect(d).toEqual({
      unit, unitTrim: trim, twoByOne: { w: twoSquare, h: trim }, twoSquare,
      fourByTwo: { w: fourLong, h: twoSquare }, hstStarter: starter, blockTrim: block + 0.5,
    });
    // Four sections (two rows, two bands) lose 1/2" at each of three seams.
    expect(2 * d.unitTrim + 2 * d.twoSquare - 3 * 0.5).toBeCloseTo(d.blockTrim, 12);
    // Widths: six units; C square + centre + C square; column + rectangle + column.
    expect(6 * d.unitTrim - 5 * 0.5).toBeCloseTo(d.blockTrim, 12);
    expect(3 * d.twoSquare - 2 * 0.5).toBeCloseTo(d.blockTrim, 12);
    expect(2 * d.unitTrim + d.fourByTwo.w - 2 * 0.5).toBeCloseTo(d.blockTrim, 12);
    // Centre unit: HST pair + bar is twoSquare square.
    expect(2 * d.unitTrim - 0.5).toBeCloseTo(d.twoByOne.w, 12);
    expect(d.twoByOne.h + d.unitTrim - 0.5).toBeCloseTo(d.twoSquare, 12);
    // Two-at-a-time HST from starter S is S - 3/8 unfinished; leaves >= 1/8 to trim.
    expect(d.hstStarter - 0.375 - d.unitTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
    const r = calculateYardage({ ...base, blockSize: block, quiltWidth: block * 3, quiltHeight: block * 3 });
    expect([count(r, "A", "HST starter"), count(r, "B", "HST starter"), count(r, "D", "HST starter")]).toEqual([36, 36, 36]);
    expect(count(r, "C", "HST starter")).toBe(0);
    expect([count(r, "B", "Single squares"), count(r, "D", "Single squares")]).toEqual([36, 18]);
    expect([count(r, "C", "Large squares"), count(r, "C", "Bottom rectangles"), count(r, "D", "Top bars")]).toEqual([18, 9, 9]);
    expect(cuts(r, "B", "Single squares")[0]?.w).toBe(trim);
    expect(cuts(r, "C", "Large squares")[0]?.w).toBe(twoSquare);
    expect([cuts(r, "C", "Bottom rectangles")[0]?.w, cuts(r, "C", "Bottom rectangles")[0]?.h].sort((a, b) => a - b)).toEqual([twoSquare, fourLong]);
    expect([cuts(r, "D", "Top bars")[0]?.w, cuts(r, "D", "Top bars")[0]?.h].sort((a, b) => a - b)).toEqual([trim, twoSquare]);
    for (const f of ["A", "B", "D"]) {
      expect(cuts(r, f, "HST starter squares")).toHaveLength(1);
      expect(cuts(r, f, "HST starter squares")[0]?.w).toBe(starter);
    }
  });

  it("rounds an off-eighth starter UP and keeps exact trims at 10 inches", () => {
    const d = steppingCubesDimensions(10);
    expect(d.unitTrim).toBeCloseTo(2.1667, 4);
    expect(d.twoSquare).toBeCloseTo(3.8333, 4);
    expect([d.fourByTwo.w, d.fourByTwo.h].map(v => +v.toFixed(4))).toEqual([7.1667, 3.8333]);
    expect(d.unitTrim).toBeCloseTo(10 / 6 + 0.5, 12);
    expect(d.hstStarter).toBe(2.75); // 2.6667 -> 2.75
    for (const b of [7, 8, 10, 11, 13, 14, 16]) {
      const x = steppingCubesDimensions(b);
      expect(x.hstStarter).toBeGreaterThanOrEqual(x.unit + 1 - 1e-12);
      expect(x.hstStarter - (x.unit + 1)).toBeLessThan(0.125);
      expect(x.hstStarter - 0.375 - x.unitTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
      expect(2 * x.unitTrim + 2 * x.twoSquare - 1.5).toBeCloseTo(x.blockTrim, 12);
    }
    expect(() => steppingCubesDimensions(0)).toThrow();
    expect(() => steppingCubesDimensions(-6)).toThrow();
  });

  it("matches hand-calculated 12-inch yardage for nine blocks, strip by strip", () => {
    const r = calculateYardage(base);
    // 42.5" usable: 17 × 2.5" squares, 14 × 3" starters, 9 × 4.5" per strip.
    expect(inches(r, "A")).toBe(9);    // 36 starters -> 3 strips × 3"
    expect(inches(r, "B")).toBe(16.5); // 36 squares (3 × 2.5") + 36 starters (3 × 3")
    expect(inches(r, "C")).toBe(17.5); // 18 squares (2 × 4.5") + 9 rectangles from ONE 8.5" strip
    expect(inches(r, "D")).toBe(16.5); // bars + squares share 3 × 2.5"; 36 starters (3 × 3")
    // The rectangle is cut from a wide strip sub-cut at its short side, not end to end (which needs 2 strips = 18").
    const rect = stripGroups(r, "C").filter(g => g.pieces.some(p => p.h === 8.5));
    expect(rect).toHaveLength(1);
    expect([rect[0].stripWidth, rect[0].count, rect[0].pieces[0].w, rect[0].pieces[0].count]).toEqual([8.5, 1, 4.5, 9]);
    expect(stripGroups(r, "C").filter(g => g.stripWidth === 4.5).reduce((s, g) => s + g.count, 0)).toBe(2);
    // Dark bars (9 × 4.5") and squares (18 × 2.5") = 85.5" of pieces on 2.5" strips -> 3 strips.
    const narrow = stripGroups(r, "D").filter(g => g.stripWidth === 2.5);
    expect(narrow.reduce((s, g) => s + g.count, 0)).toBe(3);
    expect(narrow.flatMap(g => g.pieces).filter(p => p.w === 4.5).reduce((s, p) => s + p.count, 0)).toBe(9);
    expect(narrow.flatMap(g => g.pieces).filter(p => p.w === 2.5).reduce((s, p) => s + p.count, 0)).toBe(18);
    // Every strip's pieces fit the usable width, and totals equal the strips listed.
    for (const f of r.fabrics.filter(x => "ABCD".includes(x.fabric))) {
      for (const g of f.strips) expect(g.pieces.reduce((s, p) => s + p.w * p.count, 0) / g.count).toBeLessThanOrEqual(42.5 + 1e-9);
      expect(f.strips.reduce((s, g) => s + g.count * g.stripWidth, 0)).toBeCloseTo(f.totalInches, 9);
    }
  });

  it("writes the sewing notes from the shared map and dimensions", () => {
    const notes = calculateYardage(base).notes ?? [];
    const rows = notes.filter(n => n.startsWith("Stepping Cubes row "));
    expect(rows).toHaveLength(6);
    expect(rows[0].startsWith("Stepping Cubes row 1: Fabric A top-left / Fabric B bottom-right;")).toBe(true);
    expect(rows[0]).toMatch(/Fabric A top-right \/ Fabric B bottom-left\.$/);
    expect(rows[2]).toContain("Fabric C; Fabric C; Fabric D top-left / Fabric A bottom-right; Fabric D top-right / Fabric A bottom-left; Fabric C; Fabric C.");
    expect(rows[3]).toContain("Fabric B top-right / Fabric D bottom-left; Fabric B; Fabric A top-right / Fabric B bottom-left; Fabric A top-left / Fabric B bottom-right; Fabric B; Fabric B top-left / Fabric D bottom-right.");
    expect(rows[5]).toContain("Fabric D top-right / Fabric A bottom-left; Fabric C; Fabric C; Fabric C; Fabric C; Fabric D top-left / Fabric A bottom-right.");
    expect(notes.some(n => n.includes("2 A/B, 2 B/D, 2 A/D pairs per block — exactly 12 HSTs, no spares"))).toBe(true);
    expect(notes.some(n => n.includes("22 cut pieces per block: 4 Fabric A, 8 Fabric B, 3 Fabric C, 7 Fabric D"))).toBe(true);
    expect(notes.some(n => n.includes("34 finished patches per block: 8 Fabric A, 12 Fabric B, 3 Fabric C, 11 Fabric D"))).toBe(true);
    const sections = notes.filter(n => /^Section [1-4] — /.test(n));
    expect(sections).toHaveLength(4);
    expect(sections[0]).toContain('12.5000" (exactly 12 1/2" ruler mark) × 2.5000"');
    expect(sections[1]).toContain('12.5000" (exactly 12 1/2" ruler mark) × 4.5000"');
    expect(sections[1]).toContain("toward the centre unit");
    expect(sections[2]).toContain("nests");
    expect(sections[3]).toContain("toward the outer Fabric D columns");
    expect(notes.some(n => n.startsWith("Join the sections top to bottom") && n.includes("chevron apex") && n.includes("bottom point"))).toBe(true);
    // The strip text says exactly what the packer counted.
    const strip = notes.find(n => n.startsWith("Strip cutting")) ?? "";
    expect(strip).toContain('cut 1 strip 8.5000" (exactly 8 1/2" ruler mark) wide across the fabric for the 9 bottom rectangles and sub-cut every 4.5000"');
    expect(strip).toContain("(up to 9 per strip)");
    expect(strip).toContain('the 9 top bars come off the same 3 strips cut 2.5000"');
    expect(notes.some(n => n.startsWith('Check each block at 12.5000"') && n.includes("UNFINISHED"))).toBe(true);
    expect(notes.filter(n => n.startsWith("Block setting —"))).toHaveLength(1);
    expect(notes.some(n => n.startsWith("Block setting — straight set"))).toBe(true);
    // At 9" the packer finds rectangles and large squares fit three shared 3.5" strips (10.5", not 13.5"), and says so.
    const nine = calculateYardage({ ...base, blockSize: 9, quiltWidth: 27, quiltHeight: 27 });
    expect(inches(nine, "C")).toBe(10.5);
    expect(nine.notes?.find(n => n.startsWith("Strip cutting"))).toContain('the 9 bottom rectangles share 3 strips cut 3.5000"');
    const ten = calculateYardage({ ...base, blockSize: 10, quiltWidth: 30, quiltHeight: 30 }).notes ?? [];
    expect(ten.some(n => n.startsWith('Check each block at 10.5000"'))).toBe(true);
    expect(ten.some(n => n.includes('starters at 2.750"'))).toBe(true);
  });

  it("rotates finished blocks only: alternating turns every other block with identical cuts", () => {
    expect(rotationFor("stepping-cubes", "straight", 0, 1)).toBe(0);
    expect(rotationFor("stepping-cubes", "alternating", 0, 1)).toBe(90);
    expect(rotationFor("stepping-cubes", "alternating", 1, 1)).toBe(0);
    expect(rotationFor("stepping-cubes", "barn-raising", 0, 1, 3, 3)).toBe(0);
    const turned = calculateYardage({ ...base, blockLayout: "alternating" });
    expect(turned.fabrics).toEqual(calculateYardage(base).fabrics);
    expect(turned.notes?.filter(n => n.startsWith("Block setting —"))).toHaveLength(1);
    expect(turned.notes?.filter(n => n.startsWith("Block setting — alternating turn"))).toHaveLength(1);
    expect(calculateYardage({ ...base, blockLayout: "barn-raising" }).notes?.some(n => n.startsWith("Block setting — straight set"))).toBe(true);
  });

  it("fits sashing with intersections, a border, and honours reassigned or shared fabrics", () => {
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(count(r, "E", "Sashing strips")).toBe(12);
    expect(count(r, "E", "Sashing intersection")).toBe(4);
    expect(inches(r, "E")).toBe(12.5);
    expect(inches(r, "F")).toBe(17.5);
    expect([inches(r, "A"), inches(r, "B"), inches(r, "C"), inches(r, "D")]).toEqual([9, 16.5, 17.5, 16.5]);
    expect([count(r, "A", "HST starter"), count(r, "C", "Bottom rectangles")]).toEqual([36, 9]);
    const swapped = calculateYardage({ ...base, assignments: { accent: "H", light: "I", field: "J", dark: "K" } });
    expect([inches(swapped, "H"), inches(swapped, "I"), inches(swapped, "J"), inches(swapped, "K")]).toEqual([9, 16.5, 17.5, 16.5]);
    expect([count(swapped, "H", "HST starter"), count(swapped, "I", "HST starter"), count(swapped, "K", "HST starter")]).toEqual([36, 36, 36]);
    expect([count(swapped, "I", "Single squares"), count(swapped, "K", "Single squares"), count(swapped, "J", "Large squares"), count(swapped, "J", "Bottom rectangles"), count(swapped, "K", "Top bars")]).toEqual([36, 18, 18, 9, 9]);
    for (const f of ["A", "B", "C", "D"]) expect(swapped.fabrics.find(x => x.fabric === f)?.pieces ?? []).toHaveLength(0);
    expect(swapped.notes?.some(n => n.includes("4 Fabric H, 8 Fabric I, 3 Fabric J, 7 Fabric K"))).toBe(true);
    // One fabric for light and dark pools the 2.5" squares and the 3" starters into one line each.
    const shared = calculateYardage({ ...base, assignments: { dark: "B" } });
    expect(cuts(shared, "B", "Single squares")).toHaveLength(1);
    expect(count(shared, "B", "Single squares")).toBe(54);
    expect(cuts(shared, "B", "HST starter squares")).toHaveLength(1);
    expect(count(shared, "B", "HST starter squares")).toBe(72);
    expect(count(shared, "B", "Top bars")).toBe(9);
    // 54 squares (135") + 9 bars (40.5") = 175.5" on 2.5" strips -> 5 strips; 72 starters -> 6 strips × 3".
    expect(inches(shared, "B")).toBe(30.5);
  });
});
