import { describe, it, expect } from "vitest";
import { TWINKLE_LATTICE_CELLS, TWINKLE_LATTICE_COUNTS, pairFor, twinkleLatticeDimensions, twinkleLatticePolygons } from "../twinkle-lattice";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "twinkle-lattice", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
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
const L: Record<string, string> = { cornerAccents: "A", latticeFrame: "B", latticeRing: "C", twinkleCenter: "D" };
const POLYS = twinkleLatticePolygons(4);
const rolesAt = (x: number, y: number) => POLYS.filter(p => {
  const c = p.points.map(([ax, ay], i) => { const [bx, by] = p.points[(i + 1) % p.points.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
}).map(p => L[p.role]);
const letterAt = (x: number, y: number) => rolesAt(x, y).join("");

describe("Twinkle Lattice reference and construction", () => {
  it("registers four block fabrics, straight set only, and keeps Nine Patch first", () => {
    const p = getPattern("twinkle-lattice"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Twinkle Lattice");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["cornerAccents", "A"], ["latticeFrame", "B"], ["latticeRing", "C"], ["twinkleCenter", "D"], ["sashing", "E"], ["border", "F"],
    ]);
    expect(countBlockFabrics(p.sections)).toBe(4);
    expect(PATTERN_META["twinkle-lattice"]).toEqual({ skill: "beginner", fabricCount: 4, techniques: ["squares", "hst"] });
    expect(p.layouts).toEqual(["straight"]);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[7].id).toBe("stepping-cubes");
    expect(PATTERNS[8].id).toBe("diamond-weave");
    expect(PATTERNS[9].id).toBe("twinkle-lattice");
    expect(PATTERNS).toHaveLength(100);
  });

  it("matches the reference cell by cell (top, right, bottom, left edge samples)", () => {
    // Read directly from the user's image and 16-cell matrix.
    const expected = [
      ["ABBA", "BCCB", "BBCC", "AABB"],
      ["BCCB", "CDDC", "CCDD", "BBCC"],
      ["CCBB", "DDCC", "DCCD", "CBBC"],
      ["BBAA", "CCBB", "CBBC", "BAAB"],
    ];
    const e = 0.1;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const got = [[0.5, e], [1 - e, 0.5], [0.5, 1 - e], [e, 0.5]].map(([dx, dy]) => letterAt(col + dx, row + dy)).join("");
      expect(got, `row ${row} col ${col}`).toBe(expected[row][col]);
    }
  });

  it("has 16 HSTs in 4 A/B, 8 B/C and 4 C/D, 32 triangles at 4/12/12/4, and full D4 symmetry", () => {
    const pairs: Record<string, number> = {};
    for (const c of TWINKLE_LATTICE_CELLS.flat()) { const p = pairFor(c); pairs[p] = (pairs[p] ?? 0) + 1; }
    expect(pairs).toEqual({ cornerFrame: 4, frameRing: 8, ringCenter: 4 });
    for (const [k, v] of Object.entries(TWINKLE_LATTICE_COUNTS.starterPairs)) expect(v * 2).toBe(pairs[k]);
    expect(Object.values(TWINKLE_LATTICE_COUNTS.starterSquares).reduce((a, b) => a + b, 0)).toBe(16);
    expect(POLYS).toHaveLength(32);
    const pieces: Record<string, number> = {}, areas: Record<string, number> = {};
    for (const p of POLYS) { pieces[L[p.role]] = (pieces[L[p.role]] ?? 0) + 1; areas[L[p.role]] = (areas[L[p.role]] ?? 0) + area(p.points); }
    expect(pieces).toEqual({ A: 4, B: 12, C: 12, D: 4 });
    expect(areas).toEqual({ A: 2, B: 6, C: 6, D: 2 });
    for (let y = 0.0377; y < 4; y += 0.1733) for (let x = 0.0519; x < 4; x += 0.1811) {
      const here = letterAt(x, y);
      expect(here).toHaveLength(1);
      expect(letterAt(4 - y, x)).toBe(here);  // quarter turn
      expect(letterAt(4 - x, y)).toBe(here);  // mirror
      expect(letterAt(y, x)).toBe(here);      // diagonal mirror
    }
    // The four D triangles meet at the block centre as an on-point diamond.
    expect([letterAt(1.8, 1.8), letterAt(2.2, 1.8), letterAt(1.8, 2.2), letterAt(2.2, 2.2)]).toEqual(["D", "D", "D", "D"]);
    expect(letterAt(1.05, 1.05)).toBe("C");
  });

  it.each([[4, 1, 1.5, 2], [8, 2, 2.5, 3], [10, 2.5, 3, 3.5], [12, 3, 3.5, 4], [16, 4, 4.5, 5]])("hand-calculated cuts at %s inches", (block, unit, trim, starter) => {
    const d = twinkleLatticeDimensions(block);
    expect(d).toMatchObject({ unit, unitTrim: trim, hstStarter: starter, blockTrim: block + 0.5, quadrantTrim: 2 * unit + 0.5, magicEightSquare: 2 * unit + 1.75 });
    expect(d.unitTrim * 4 - 1.5).toBeCloseTo(d.blockTrim, 12);
    // Two-at-a-time HST from starter S is S - 7/8 finished, S - 3/8 unfinished; leaves >= 1/8 to trim.
    expect(d.hstStarter - 0.375 - d.unitTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
    const r = calculateYardage({ ...base, blockSize: block, quiltWidth: block * 3, quiltHeight: block * 3 });
    expect(count(r, "A", "HST starter squares")).toBe(18);
    expect(count(r, "B", "HST starter squares")).toBe(54);
    expect(count(r, "C", "HST starter squares")).toBe(54);
    expect(count(r, "D", "HST starter squares")).toBe(18);
    for (const f of ["A", "B", "C", "D"]) {
      expect(cuts(r, f, "HST starter squares")).toHaveLength(1);
      expect(cuts(r, f, "HST starter squares")[0]?.w).toBe(starter);
    }
  });

  it("rounds an off-eighth starter UP and never below unit + 1", () => {
    expect(twinkleLatticeDimensions(9.25).hstStarter).toBe(3.375); // 3.3125 -> 3.375
    for (const b of [5, 6, 7, 9, 9.25, 11, 13, 14.5]) {
      const x = twinkleLatticeDimensions(b);
      expect(x.hstStarter).toBeGreaterThanOrEqual(x.unit + 1 - 1e-12);
      expect(x.hstStarter - (x.unit + 1)).toBeLessThan(0.125);
    }
  });

  it("matches hand-calculated 12-inch yardage and sewing notes for nine blocks", () => {
    const r = calculateYardage(base);
    // 42.5" usable / 4" starters = 10 per strip.
    expect(inches(r, "A")).toBe(8);  // 18 -> 2 strips
    expect(inches(r, "B")).toBe(24); // 54 -> 6 strips
    expect(inches(r, "C")).toBe(24);
    expect(inches(r, "D")).toBe(8);
    const notes = r.notes ?? [];
    expect(notes.filter(n => n.startsWith("Twinkle Lattice row "))).toHaveLength(4);
    expect(notes.some(n => n.includes("exactly 16, no spares"))).toBe(true);
    expect(notes.some(n => n.startsWith("Optional Magic 8") && n.includes("7.7500\""))).toBe(true);
    expect(notes.some(n => n.startsWith("Quadrants (make 4, all alike)") && n.includes("6.5000\""))).toBe(true);
    expect(notes.some(n => n.includes("Swirl"))).toBe(true);
    expect(notes.some(n => n.startsWith("Check each block at 12.5000\"") && n.includes("square UNFINISHED"))).toBe(true);
    expect(notes.find(n => n.startsWith("Twinkle Lattice row 1"))).toContain("Fabric A top-left / Fabric B bottom-right");
    expect(notes.find(n => n.startsWith("Twinkle Lattice row 4"))).toContain("Fabric B top-left / Fabric A bottom-right.");
  });

  it("keeps every block straight, even with a stale saved rotation, with identical yardage", () => {
    for (const layout of ["straight", "alternating", "barn-raising", "herringbone"] as const) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) expect(rotationFor("twinkle-lattice", layout, row, col, 3, 3)).toBe(0);
      expect(calculateYardage({ ...base, blockLayout: layout }).fabrics).toEqual(calculateYardage(base).fabrics);
    }
  });

  it("fits sashing with intersections, a border, and honours reassigned or shared fabrics", () => {
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(count(r, "E", "Sashing strips")).toBe(12);
    expect(count(r, "E", "Sashing intersection")).toBe(4);
    expect(inches(r, "E")).toBe(12.5);
    expect(inches(r, "F")).toBe(17.5);
    const swapped = calculateYardage({ ...base, assignments: { cornerAccents: "H", latticeFrame: "I", latticeRing: "J", twinkleCenter: "K" } });
    expect([count(swapped, "H", "HST starter"), count(swapped, "I", "HST starter"), count(swapped, "J", "HST starter"), count(swapped, "K", "HST starter")]).toEqual([18, 54, 54, 18]);
    // Corner accents and centre in one fabric pool into a single starter cut.
    const shared = calculateYardage({ ...base, assignments: { twinkleCenter: "A" } });
    expect(cuts(shared, "A", "HST starter squares")).toHaveLength(1);
    expect(count(shared, "A", "HST starter squares")).toBe(36);
    expect(inches(shared, "A")).toBe(16); // 36 -> 4 strips x 4"
  });
});
