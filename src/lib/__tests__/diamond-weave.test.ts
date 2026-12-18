import { describe, it, expect } from "vitest";
import { DIAMOND_WEAVE_CELLS, DIAMOND_WEAVE_COUNTS, pairFor, diamondWeaveDimensions, diamondWeavePolygons } from "../diamond-weave";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "diamond-weave", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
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
const area = (pts: [number, number][]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const POLYS = diamondWeavePolygons(6);
const roleAt = (x: number, y: number) => POLYS.filter(p => {
  const c = p.points.map(([ax, ay], i) => { const [bx, by] = p.points[(i + 1) % p.points.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
}).map(p => p.role);
// The mockup labels the accent "E"; in the app it is role/fabric D.
const L: Record<string, string> = { background: "A", primaryRibbon: "B", secondaryRibbon: "C", accentPoints: "D" };
const letterAt = (x: number, y: number) => roleAt(x, y).map(r => L[r]).join("");

describe("Lantern Weave reference and construction", () => {
  it("registers four block fabrics, both settings, and keeps Nine Patch first", () => {
    const p = getPattern("diamond-weave"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Lantern Weave");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["background", "A"], ["primaryRibbon", "B"], ["secondaryRibbon", "C"], ["accentPoints", "D"], ["sashing", "E"], ["border", "F"],
    ]);
    expect(countBlockFabrics(p.sections)).toBe(4);
    expect(PATTERN_META["diamond-weave"]).toEqual({ skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] });
    expect(p.layouts).toEqual(["straight", "alternating"]);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[7].id).toBe("stepping-cubes");
    expect(PATTERNS).toHaveLength(100);
  });

  it("matches the reference image cell by cell (top, right, bottom, left edge samples)", () => {
    // Read from the user's labelled image, mockup "E" written as D.
    const expected = [
      ["CBBC", "AABB", "DDAA", "DAAD", "ACCA", "CCCC"],
      ["BBAA", "BBBB", "AABB", "ACCA", "CCCC", "CAAC"],
      ["AADD", "BBAA", "BBBB", "CCBB", "CAAC", "ADDA"],
      ["DAAD", "ACCA", "BBCC", "BBBB", "AABB", "DDAA"],
      ["ACCA", "CCCC", "CAAC", "BBAA", "BBBB", "AABB"],
      ["CCCC", "CAAC", "ADDA", "AADD", "BBAA", "BCCB"],
    ];
    const e = 0.1;
    for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
      const got = [[0.5, e], [1 - e, 0.5], [0.5, 1 - e], [e, 0.5]].map(([dx, dy]) => letterAt(col + dx, row + dy)).join("");
      expect(got, `row ${row + 1} col ${col + 1}`).toBe(expected[row][col]);
    }
  });

  it("has 8 squares and 28 HSTs in the specified pairings, 64 pieces, and is 180° (not 90°) symmetric", () => {
    const flat = DIAMOND_WEAVE_CELLS.flat();
    const squares = flat.filter(c => c.kind === "square");
    expect(squares.map(c => c.kind === "square" && L[c.role]).sort().join("")).toBe("BBBBCCCC");
    const pairs: Record<string, number> = {};
    for (const c of flat) { const p = pairFor(c); if (p) pairs[p] = (pairs[p] ?? 0) + 1; }
    expect(pairs).toEqual({ primaryBackground: 8, secondaryBackground: 8, accentBackground: 8, ribbonCross: 4 });
    for (const [k, v] of Object.entries(DIAMOND_WEAVE_COUNTS.starterPairs)) expect(v * 2).toBe(pairs[k]);
    expect(POLYS).toHaveLength(DIAMOND_WEAVE_COUNTS.pieces);
    const pieces: Record<string, number> = {}, areas: Record<string, number> = {};
    for (const p of POLYS) { pieces[L[p.role]] = (pieces[L[p.role]] ?? 0) + 1; areas[L[p.role]] = (areas[L[p.role]] ?? 0) + area(p.points); }
    expect(pieces).toEqual({ A: 24, B: 16, C: 16, D: 8 });
    expect(areas).toEqual({ A: 12, B: 10, C: 10, D: 4 });
    for (let y = 0.0377; y < 6; y += 0.1733) for (let x = 0.0519; x < 6; x += 0.1811) {
      expect(roleAt(x, y)).toHaveLength(1);
      expect(letterAt(6 - x, 6 - y)).toBe(letterAt(x, y)); // half turn
    }
    // A quarter turn swaps the ribbons, so the alternating setting is a real choice.
    expect(letterAt(1.5, 1.5)).toBe("B");
    expect(letterAt(6 - 1.5, 1.5)).toBe("C");
    // B ribbon runs unbroken through the centre; C crosses under it.
    expect([letterAt(2.95, 2.95), letterAt(3.05, 3.05)]).toEqual(["B", "B"]);
  });

  it.each([[6, 1, 1.5, 2], [9, 1.5, 2, 2.5], [12, 2, 2.5, 3], [15, 2.5, 3, 3.5], [18, 3, 3.5, 4]])("hand-calculated cuts at %s inches", (block, unit, trim, starter) => {
    const d = diamondWeaveDimensions(block);
    expect(d).toEqual({ unit, unitTrim: trim, hstStarter: starter, blockTrim: block + 0.5 });
    expect(d.unitTrim * 6 - 2.5).toBeCloseTo(d.blockTrim, 12);
    // Two-at-a-time HST from starter S is S - 3/8 unfinished; leaves >= 1/8 to trim.
    expect(d.hstStarter - 0.375 - d.unitTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
    const r = calculateYardage({ ...base, blockSize: block, quiltWidth: block * 3, quiltHeight: block * 3 });
    expect(count(r, "B", "Top ribbon squares")).toBe(36);
    expect(count(r, "C", "Under ribbon squares")).toBe(36);
    expect(cuts(r, "B", "Top ribbon squares")[0]?.w).toBe(trim);
    expect(cuts(r, "C", "Under ribbon squares")[0]?.w).toBe(trim);
    expect(count(r, "A", "HST starter squares")).toBe(108);
    expect(count(r, "B", "HST starter squares")).toBe(54);
    expect(count(r, "C", "HST starter squares")).toBe(54);
    expect(count(r, "D", "HST starter squares")).toBe(36);
    expect(r.fabrics.find(x => x.fabric === "A")?.pieces.every(p => p.label.startsWith("HST starter"))).toBe(true);
    for (const f of ["A", "B", "C", "D"]) {
      expect(cuts(r, f, "HST starter squares")).toHaveLength(1);
      expect(cuts(r, f, "HST starter squares")[0]?.w).toBe(starter);
    }
  });

  it("rounds an off-eighth starter UP and keeps exact trims at 10 inches", () => {
    const d = diamondWeaveDimensions(10);
    expect(d.unitTrim).toBeCloseTo(10 / 6 + 0.5, 12);
    expect(d.hstStarter).toBe(2.75); // 2.6667 -> 2.75
    for (const b of [7, 8, 10, 11, 13, 14, 16]) {
      const x = diamondWeaveDimensions(b);
      expect(x.hstStarter).toBeGreaterThanOrEqual(x.unit + 1 - 1e-12);
      expect(x.hstStarter - (x.unit + 1)).toBeLessThan(0.125);
    }
    expect(() => diamondWeaveDimensions(0)).toThrow();
  });

  it("matches hand-calculated 12-inch yardage and sewing notes for nine blocks", () => {
    const r = calculateYardage(base);
    // 42.5" usable: 17 × 2.5" squares/strip, 14 × 3" starters/strip.
    expect(inches(r, "A")).toBe(24);   // 108 starters -> 8 strips × 3
    expect(inches(r, "B")).toBe(19.5); // 36 squares (3 strips × 2.5) + 54 starters (4 strips × 3)
    expect(inches(r, "C")).toBe(19.5);
    expect(inches(r, "D")).toBe(9);    // 36 starters -> 3 strips × 3
    const notes = r.notes ?? [];
    expect(notes.filter(n => n.startsWith("Lantern Weave row "))).toHaveLength(6);
    expect(notes.some(n => n.includes("exactly 28, no spares"))).toBe(true);
    expect(notes.some(n => n.includes("64 pieces per block: 24 Fabric A, 16 Fabric B, 16 Fabric C, 8 Fabric D"))).toBe(true);
    expect(notes.some(n => n.startsWith("Sew six rows of six") && n.includes("nests"))).toBe(true);
    expect(notes.some(n => n.startsWith("Check each block at 12.5000\"") && n.includes("UNFINISHED"))).toBe(true);
    expect(notes.find(n => n.startsWith("Lantern Weave row 1"))).toContain("Fabric C top-left / Fabric B bottom-right;");
    expect(notes.find(n => n.startsWith("Lantern Weave row 1"))).toMatch(/whole Fabric C square\.$/);
    expect(notes.find(n => n.startsWith("Lantern Weave row 6"))).toContain("Fabric B top-left / Fabric C bottom-right.");
    expect(notes.some(n => n.startsWith("Block setting — straight set"))).toBe(true);
  });

  it("rotates finished blocks only: alternating turns every other block with identical cuts", () => {
    expect(rotationFor("diamond-weave", "straight", 0, 1)).toBe(0);
    expect(rotationFor("diamond-weave", "alternating", 0, 1)).toBe(90);
    expect(rotationFor("diamond-weave", "alternating", 1, 1)).toBe(0);
    expect(rotationFor("diamond-weave", "barn-raising", 0, 1, 3, 3)).toBe(0);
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
    expect(count(r, "A", "HST starter squares")).toBe(108);
    const swapped = calculateYardage({ ...base, assignments: { background: "H", primaryRibbon: "I", secondaryRibbon: "J", accentPoints: "K" } });
    expect([count(swapped, "H", "HST starter"), count(swapped, "I", "HST starter"), count(swapped, "J", "HST starter"), count(swapped, "K", "HST starter")]).toEqual([108, 54, 54, 36]);
    expect([count(swapped, "I", "Top ribbon squares"), count(swapped, "J", "Under ribbon squares")]).toEqual([36, 36]);
    // One fabric for both ribbons pools the 72 whole squares into one cut.
    const shared = calculateYardage({ ...base, assignments: { secondaryRibbon: "B" } });
    expect(cuts(shared, "B", "Ribbon squares")).toHaveLength(1);
    expect(count(shared, "B", "Ribbon squares")).toBe(72);
  });
});
