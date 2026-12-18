import { describe, it, expect } from "vitest";
import { WYOMING_VALLEY_CELLS, WYOMING_VALLEY_COUNTS, pairFor, wyomingValleyDimensions, wyomingValleyPolygons } from "../wyoming-valley";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "wyoming-valley", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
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
const roleAt = (x: number, y: number) => wyomingValleyPolygons(6).filter(p => {
  const c = p.points.map(([ax, ay], i) => { const [bx, by] = p.points[(i + 1) % p.points.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
}).map(p => p.role);
const L: Record<string, string> = { background: "A", darkStar: "B", starPoints: "C", innerAccent: "D" };
const letterAt = (x: number, y: number) => roleAt(x, y).map(r => L[r]).join("");

describe("Wyoming Valley reference and construction", () => {
  it("registers four block fabrics, both settings, and keeps Nine Patch first", () => {
    const p = getPattern("wyoming-valley"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Wyoming Valley");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["background", "A"], ["darkStar", "B"], ["starPoints", "C"], ["innerAccent", "D"], ["sashing", "E"], ["border", "F"],
    ]);
    expect(countBlockFabrics(p.sections)).toBe(4);
    expect(PATTERN_META["wyoming-valley"]).toEqual({ skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] });
    expect(p.layouts).toEqual(["straight", "alternating"]);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[7].id).toBe("stepping-cubes");
    expect(PATTERNS[8].id).toBe("diamond-weave");
    expect(PATTERNS[9].id).toBe("twinkle-lattice");
    expect(PATTERNS[10].id).toBe("wyoming-valley");

    expect(PATTERNS).toHaveLength(100);
  });

  it("matches the exploded reference cell by cell", () => {
    // Each cell sampled just inside its top, right, bottom and left edges (one letter each).
    const expected = [
      ["AAAA", "AABB", "AACC", "ACCA", "ABBA", "AAAA"],
      ["BBAA", "ABBA", "CCDD", "CDDC", "AABB", "BAAB"],
      ["CCAA", "DDCC", "BAAB", "BBDD", "DCCD", "CAAC"],
      ["ACCA", "CDDC", "DDBB", "ABBA", "CCDD", "AACC"],
      ["ABBA", "BBAA", "DCCD", "DDCC", "BAAB", "AABB"],
      ["AAAA", "BAAB", "CAAC", "CCAA", "BBAA", "AAAA"],
    ];
    const e = 0.1;
    for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
      const got = [[0.5, e], [1 - e, 0.5], [0.5, 1 - e], [e, 0.5]].map(([dx, dy]) => letterAt(col + dx, row + dy)).join("");
      expect(got, `row ${row + 1} col ${col + 1}`).toBe(expected[row][col]);
    }
  });

  it("has 4 squares and 32 HSTs in the specified pairings, 68 pieces, and is 180° symmetric", () => {
    const flat = WYOMING_VALLEY_CELLS.flat();
    expect(flat.filter(c => c.kind === "square")).toHaveLength(4);
    const pairs: Record<string, number> = {};
    for (const c of flat) { const p = pairFor(c); if (p) pairs[p] = (pairs[p] ?? 0) + 1; }
    expect(pairs).toEqual({ darkBackground: 14, coralBackground: 8, coralTeal: 8, darkTeal: 2 });
    for (const [k, v] of Object.entries(WYOMING_VALLEY_COUNTS.starterPairs)) expect(v * 2).toBe(pairs[k]);
    const polys = wyomingValleyPolygons(6);
    expect(polys).toHaveLength(68);
    const pieces: Record<string, number> = {};
    for (const p of polys) pieces[L[p.role]] = (pieces[L[p.role]] ?? 0) + 1;
    expect(pieces).toEqual({ A: 26, B: 16, C: 16, D: 10 });
    const areas: Record<string, number> = {};
    for (const p of polys) areas[L[p.role]] = (areas[L[p.role]] ?? 0) + area(p.points);
    expect(areas).toEqual({ A: 15, B: 8, C: 8, D: 5 });
    for (let y = 0.0377; y < 6; y += 0.1733) for (let x = 0.0519; x < 6; x += 0.1811) {
      expect(roleAt(x, y)).toHaveLength(1);
      expect(roleAt(x, y)).toEqual(roleAt(6 - x, 6 - y));
    }
    // Not quarter-turn symmetric: the centre pinwheel alternates A and D, so alternating setting is meaningful.
    expect(letterAt(2.5, 2.9)).toBe("A");
    expect(letterAt(6 - 2.9, 2.5)).toBe("D"); // same point after a quarter turn
  });

  it.each([[6, 1, 1.5, 2], [9, 1.5, 2, 2.5], [12, 2, 2.5, 3], [15, 2.5, 3, 3.5], [18, 3, 3.5, 4]])("hand-calculated cuts at %s inches", (block, unit, trim, starter) => {
    const d = wyomingValleyDimensions(block);
    expect(d).toEqual({ unit, unitTrim: trim, hstStarter: starter, blockTrim: block + 0.5 });
    expect(d.unitTrim * 6 - 2.5).toBeCloseTo(d.blockTrim, 12);
    // Two-at-a-time HST from starter S is S - 3/8 unfinished; leaves >= 1/8 to trim.
    expect(d.hstStarter - 0.375 - d.unitTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
    const r = calculateYardage({ ...base, blockSize: block, quiltWidth: block * 3, quiltHeight: block * 3 });
    expect(count(r, "A", "Background corner squares")).toBe(36);
    expect(cuts(r, "A", "Background corner squares")[0]?.w).toBe(trim);
    expect(count(r, "A", "HST starter squares")).toBe(99);
    expect(count(r, "B", "HST starter squares")).toBe(72);
    expect(count(r, "C", "HST starter squares")).toBe(72);
    expect(count(r, "D", "HST starter squares")).toBe(45);
    for (const f of ["A", "B", "C", "D"]) expect(cuts(r, f, "HST starter squares")[0]?.w).toBe(starter);
  });

  it("rounds an off-eighth starter UP and keeps exact trims at 10 inches", () => {
    const d = wyomingValleyDimensions(10);
    expect(d.unitTrim).toBeCloseTo(10 / 6 + 0.5, 12);
    expect(d.hstStarter).toBe(2.75); // 2.6667 -> 2.75
    for (const b of [7, 8, 10, 11, 13, 14, 16]) {
      const x = wyomingValleyDimensions(b);
      expect(x.hstStarter).toBeGreaterThanOrEqual(x.unit + 1 - 1e-12);
      expect(x.hstStarter - (x.unit + 1)).toBeLessThan(0.125);
    }
  });

  it("matches hand-calculated 12-inch yardage and sewing notes for nine blocks", () => {
    const r = calculateYardage(base);
    // 42.5" usable: 17 × 2.5" squares/strip (3 strips) + 14 × 3" starters/strip.
    expect(inches(r, "A")).toBe(31.5); // 7.5 + 8 strips × 3
    expect(inches(r, "B")).toBe(18);   // 72 -> 6 strips
    expect(inches(r, "C")).toBe(18);
    expect(inches(r, "D")).toBe(12);   // 45 -> 4 strips
    const notes = r.notes ?? [];
    expect(notes.filter(n => n.startsWith("Wyoming Valley row "))).toHaveLength(6);
    expect(notes.some(n => n.includes("exactly 32, no spares"))).toBe(true);
    expect(notes.some(n => n.startsWith("Method 1") && n.includes("Corner units (make 4"))).toBe(true);
    expect(notes.some(n => n.startsWith("Method 2"))).toBe(true);
    expect(notes.some(n => n.includes("twirl"))).toBe(true);
    expect(notes.find(n => n.startsWith("Wyoming Valley row 4"))).toContain("Fabric A top-right / Fabric C bottom-left.");
  });

  it("rotates finished blocks only: alternating turns every other block with identical cuts", () => {
    expect(rotationFor("wyoming-valley", "straight", 0, 1)).toBe(0);
    expect(rotationFor("wyoming-valley", "alternating", 0, 1)).toBe(90);
    expect(rotationFor("wyoming-valley", "alternating", 1, 1)).toBe(0);
    expect(rotationFor("wyoming-valley", "barn-raising", 0, 1, 3, 3)).toBe(0);
    expect(calculateYardage({ ...base, blockLayout: "alternating" }).fabrics).toEqual(calculateYardage(base).fabrics);
  });

  it("fits sashing with intersections, a border, and honours reassigned fabrics", () => {
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(count(r, "E", "Sashing strips")).toBe(12);
    expect(count(r, "E", "Sashing intersection")).toBe(4);
    expect(inches(r, "E")).toBe(12.5);
    expect(inches(r, "F")).toBe(17.5);
    const swapped = calculateYardage({ ...base, assignments: { background: "C", starPoints: "A" } });
    expect(count(swapped, "C", "Background corner squares")).toBe(36);
    expect(count(swapped, "C", "HST starter squares")).toBe(99);
    expect(count(swapped, "A", "HST starter squares")).toBe(72);
  });
});
