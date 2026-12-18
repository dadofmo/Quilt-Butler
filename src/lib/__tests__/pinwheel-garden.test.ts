import { describe, it, expect } from "vitest";
import { PINWHEEL_GARDEN_COUNTS, PINWHEEL_GARDEN_GEESE, PINWHEEL_GARDEN_HSTS, pinwheelGardenDimensions, pinwheelGardenPolygons } from "../pinwheel-garden";
import { calculateYardage } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, PATTERN_FAMILIES, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "pinwheel-garden", quiltWidth: 36, quiltHeight: 48, sizePreset: "custom",
  blockSize: 12, fabricWidth: 44, borderWidth: 0, sashingWidth: 0, assignments: {},
  safetyBuffer: false, fabricNames: {}, fabricPhotos: {}, cornerAccentSize: 0,
  patchworkFabricCount: 3, patchworkGrid: {}, pricePerYard: "", itemPrices: {},
  fabricSource: "yardage", jellyRollStripCount: 40, fatQuarterWidth: 18, fatQuarterHeight: 21,
  fatQuarterTrimMargin: .5, fatQuarterCount: 20, alternateBlocks: false, blockLayout: "straight",
  customBlock: null, customBlockB: null, useBlockB: false, customSwapPair: null,
};
type R = ReturnType<typeof calculateYardage>;
const pieces = (r: R, f: string) => r.fabrics.find(x => x.fabric === f)?.pieces ?? [];
const count = (r: R, f: string) => pieces(r, f).reduce((s, p) => s + p.count, 0);
const inches = (r: R, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches;
const area = (pts: [number, number][]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const L: Record<string, string> = { background: "A", pinwheel: "B", geese: "C", corners: "D" };
const POLYS = pinwheelGardenPolygons(4);
const letterAt = (x: number, y: number) => POLYS.filter(p => {
  const c = p.points.map(([ax, ay], i) => { const [bx, by] = p.points[(i + 1) % p.points.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-8) || c.every(v => v < -1e-8);
}).map(p => L[p.role]).join("");

// The reference image read cell by cell on its own 8×8 drawing grid, each cell
// as top/right/bottom/left edge letters (A background, B "P" red pinwheel,
// C "W" gold geese, D "Q" blue corners). Independent of the macro cell map.
const REFERENCE = [
  ["DDAA", "DDDD", "CCAA", "CCCC", "CCCC", "CAAC", "AAAA", "ADDA"],
  ["AAAA", "DDAA", "AAAA", "CCAA", "CAAC", "AAAA", "ADDA", "DDDD"],
  ["AACC", "AAAA", "BBAA", "BBBB", "AAAA", "ABBA", "AAAA", "ACCA"],
  ["CCCC", "AACC", "AAAA", "BBAA", "ABBA", "BBBB", "ACCA", "CCCC"],
  ["CCCC", "CAAC", "BBBB", "BAAB", "AABB", "AAAA", "CCAA", "CCCC"],
  ["CAAC", "AAAA", "BAAB", "AAAA", "BBBB", "AABB", "AAAA", "CCAA"],
  ["DDDD", "DAAD", "AAAA", "ACCA", "AACC", "AAAA", "AADD", "AAAA"],
  ["DAAD", "AAAA", "ACCA", "CCCC", "CCCC", "AACC", "DDDD", "AADD"],
];

describe("Pinwheel Garden reference and construction", () => {
  it("registers four block fabrics, straight set only, second after Nine Patch", () => {
    const p = getPattern("pinwheel-garden"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Pinwheel Garden");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["background", "A"], ["pinwheel", "B"], ["geese", "C"], ["corners", "D"], ["sashing", "E"], ["border", "F"],
    ]);
    expect(countBlockFabrics(p.sections)).toBe(4);
    expect(PATTERN_META["pinwheel-garden"]).toEqual({ skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst", "geese"] });
    expect(PATTERN_META["pinwheel-garden"].skill).toBe(PATTERN_META["eight-hands-around"].skill);
    expect(PATTERN_FAMILIES["pinwheel-garden"]).toEqual(["pinwheel"]);
    expect(p.layouts).toEqual(["straight"]);
    expect(p.hasMath).toBe(true);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[6].id).toBe("pinwheel-garden");
    expect(PATTERNS).toHaveLength(100);
  });

  it("matches the reference image on its 8×8 drawing grid, every cell", () => {
    const e = 0.1;
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const got = [[0.5, e], [1 - e, 0.5], [0.5, 1 - e], [e, 0.5]].map(([dx, dy]) => letterAt((col + dx) / 2, (row + dy) / 2)).join("");
      expect(got, `row ${row} col ${col}`).toBe(REFERENCE[row][col]);
    }
  });

  it("covers the block with no gaps or overlaps and areas of 8/2/4/2", () => {
    expect(POLYS).toHaveLength(28);
    const areas: Record<string, number> = {}, n: Record<string, number> = {};
    for (const p of POLYS) { areas[L[p.role]] = (areas[L[p.role]] ?? 0) + area(p.points); n[L[p.role]] = (n[L[p.role]] ?? 0) + 1; }
    expect(areas).toEqual({ D: 2, A: 8, C: 4, B: 2 });
    expect(n).toEqual({ D: 4, A: 16, C: 4, B: 4 });
    expect(PINWHEEL_GARDEN_COUNTS.area).toEqual({ background: 8, pinwheel: 2, geese: 4, corners: 2 });
    expect(PINWHEEL_GARDEN_COUNTS.patches).toBe(28);
    for (let y = 0.0377; y < 4; y += 0.1733) for (let x = 0.0519; x < 4; x += 0.1811) expect(letterAt(x, y), `${x},${y}`).toHaveLength(1);
  });

  it("has quarter-turn symmetry but no mirror symmetry", () => {
    let mirrorX = 0, mirrorY = 0, mirrorD = 0, mirrorAnti = 0;
    for (let y = 0.0377; y < 4; y += 0.1733) for (let x = 0.0519; x < 4; x += 0.1811) {
      const here = letterAt(x, y);
      expect(letterAt(4 - y, x)).toBe(here);
      expect(letterAt(4 - x, 4 - y)).toBe(here);
      if (letterAt(4 - x, y) !== here) mirrorX++;
      if (letterAt(x, 4 - y) !== here) mirrorY++;
      if (letterAt(y, x) !== here) mirrorD++;
      if (letterAt(4 - y, 4 - x) !== here) mirrorAnti++;
    }
    for (const broken of [mirrorX, mirrorY, mirrorD, mirrorAnti]) expect(broken).toBeGreaterThan(0);
  });

  it("agrees with the declared cell map: 8 HSTs, 4 geese pointing at the centre", () => {
    expect(PINWHEEL_GARDEN_HSTS).toHaveLength(8);
    for (const c of PINWHEEL_GARDEN_HSTS) {
      const x = c.col, y = c.row;
      if (c.seam === "\\") {
        expect(letterAt(x + 0.75, y + 0.25)).toBe(L[c.tr]); expect(letterAt(x + 0.25, y + 0.75)).toBe(L[c.bl]);
      } else {
        expect(letterAt(x + 0.25, y + 0.25)).toBe(L[c.tl]); expect(letterAt(x + 0.75, y + 0.75)).toBe(L[c.br]);
      }
      // Every corner and pinwheel diagonal runs through the block centre.
      const onMain = c.row === c.col;
      expect(c.seam).toBe(onMain ? "\\" : "/");
    }
    expect(PINWHEEL_GARDEN_GEESE.map(g => [g.side, g.points])).toEqual([["top", "down"], ["right", "left"], ["bottom", "up"], ["left", "right"]]);
    // Goose bodies: full-width base on the block edge, tip at the centre unit.
    expect([letterAt(1.1, 0.05), letterAt(2.9, 0.05), letterAt(2, 0.9)]).toEqual(["C", "C", "C"]);
    expect([letterAt(1.1, 0.9), letterAt(2.9, 0.9)]).toEqual(["A", "A"]);
    expect([letterAt(3.95, 1.1), letterAt(3.1, 2)]).toEqual(["C", "C"]);
    expect([letterAt(2, 3.1), letterAt(2.9, 3.95)]).toEqual(["C", "C"]);
    expect([letterAt(0.05, 2.9), letterAt(0.9, 2)]).toEqual(["C", "C"]);
  });

  it("puts each corner triangle against the goose clockwise from it", () => {
    // Just inside each corner unit, beside the neighbouring goose units.
    expect(letterAt(0.9, 0.3)).toBe("D");  // top-left: against the top goose
    expect(letterAt(0.3, 0.9)).toBe("A");  //           background against the left goose
    expect(letterAt(3.7, 0.9)).toBe("D");  // top-right: against the right goose
    expect(letterAt(3.1, 0.3)).toBe("A");
    expect(letterAt(3.1, 3.7)).toBe("D");  // bottom-right: against the bottom goose
    expect(letterAt(3.7, 3.1)).toBe("A");
    expect(letterAt(0.3, 3.1)).toBe("D");  // bottom-left: against the left goose
    expect(letterAt(0.9, 3.7)).toBe("A");
  });

  it.each([
    [8, 2, 3, 2.5, 5.5, 4.5, 2.5, 4.5, 8.5],
    [10, 2.5, 3.5, 3, 6.5, 5.5, 3, 5.5, 10.5],
    [12, 3, 4, 3.5, 7.5, 6.5, 3.5, 6.5, 12.5],
    [16, 4, 5, 4.5, 9.5, 8.5, 4.5, 8.5, 16.5],
  ])("hand-calculated dimensions and cuts at %s inches", (block, m, starter, hstTrim, large, gw, gh, centre, blockTrim) => {
    const d = pinwheelGardenDimensions(block);
    expect(d).toEqual({ m, starter, hstTrim, geeseLarge: large, geeseTrim: { w: gw, h: gh }, centreTrim: centre, blockTrim });
    // Units add up: corner + goose + corner, and two HSTs across the centre.
    expect(2 * d.hstTrim + d.geeseTrim.w - 1).toBeCloseTo(d.blockTrim, 12);
    expect(2 * d.hstTrim - 0.5).toBeCloseTo(d.centreTrim, 12);
    expect(2 * d.geeseTrim.h + d.centreTrim - 1).toBeCloseTo(d.blockTrim, 12);
    // Two-at-a-time HST from starter S is S - 3/8 unfinished: at least 1/8 to trim.
    expect(d.starter - 0.375 - d.hstTrim).toBeGreaterThanOrEqual(0.125 - 1e-9);
    // No-waste geese: exact sizes are sky = m + 7/8 and large = 2m + 1 1/4; both are oversized.
    expect(d.starter).toBeGreaterThanOrEqual(m + 0.875);
    expect(d.geeseLarge).toBeGreaterThanOrEqual(2 * m + 1.25);
    expect(d.geeseLarge).toBe(2 * d.starter - 0.5);
    const r = calculateYardage({ ...base, blockSize: block, quiltWidth: block * 3, quiltHeight: block * 3 });
    expect(pieces(r, "A")).toHaveLength(1); // starters and sky squares pool into one cut
    expect([count(r, "A"), count(r, "B"), count(r, "C"), count(r, "D")]).toEqual([72, 18, 9, 18]);
    for (const f of ["A", "B", "D"]) expect(pieces(r, f)[0]).toMatchObject({ w: starter, h: starter });
    expect(pieces(r, "C")[0]).toMatchObject({ w: large, h: large });
  });

  it("rounds an off-eighth starter UP", () => {
    expect(pinwheelGardenDimensions(9.25).starter).toBe(3.375);
    expect(() => pinwheelGardenDimensions(0)).toThrow();
  });

  it("has 13 cut pieces, 8 HSTs and 4 geese per block with no spares", () => {
    const c = PINWHEEL_GARDEN_COUNTS, b = c.backgroundSquares;
    expect(b.pinwheelPairs + b.cornerPairs + b.gooseSky).toBe(b.total);
    expect(b.total + c.pinwheelStarters + c.cornerStarters + c.geeseLargeSquares).toBe(c.cutPieces);
    expect(c.cutPieces).toBe(13);
    expect((c.pinwheelStarters + c.cornerStarters) * 2).toBe(c.hsts);
    expect(b.pinwheelPairs).toBe(c.pinwheelStarters); expect(b.cornerPairs).toBe(c.cornerStarters);
    expect(c.geeseLargeSquares * 4).toBe(c.geese); expect(b.gooseSky).toBe(c.geeseLargeSquares * 4);
    expect(PINWHEEL_GARDEN_HSTS).toHaveLength(c.hsts); expect(PINWHEEL_GARDEN_GEESE).toHaveLength(c.geese);
  });

  it("matches hand-calculated yardage and sewing notes for twelve 12-inch blocks", () => {
    const r = calculateYardage(base);
    // 42.5" usable: 10 four-inch squares per strip, 5 seven-and-a-half-inch squares per strip.
    expect([count(r, "A"), count(r, "B"), count(r, "C"), count(r, "D")]).toEqual([96, 24, 12, 24]);
    expect(inches(r, "A")).toBe(40);   // 96 -> 10 strips x 4"
    expect(inches(r, "B")).toBe(12);   // 24 -> 3 strips
    expect(inches(r, "D")).toBe(12);
    expect(inches(r, "C")).toBe(22.5); // 12 -> 3 strips x 7.5"
    const notes = r.notes ?? [];
    for (let step = 1; step <= 8; step++) expect(notes.filter(n => n.startsWith(`Step ${step} — `))).toHaveLength(1);
    expect(notes.find(n => n.startsWith("Strip cutting"))).toContain("Fabric A — 10 strips");
    expect(notes.find(n => n.startsWith("Strip cutting"))).toContain("Fabric C — 3 strips");
    expect(notes.find(n => n.startsWith("Step 1"))).toContain("press toward Fabric B or Fabric D");
    expect(notes.find(n => n.startsWith("Step 2"))).toContain("no-waste four at a time");
    expect(notes.find(n => n.startsWith("Step 2"))).toContain('6.5000" (exactly 6 1/2" ruler mark) × 3.5000"');
    expect(notes.find(n => n.startsWith("Step 3"))).toContain("top left: HST, seam top-left to bottom-right: Fabric B top-right / Fabric A bottom-left");
    expect(notes.find(n => n.startsWith("Step 4"))).toContain("Fabric D top-right / Fabric A bottom-left");
    expect(notes.find(n => n.startsWith("Step 6"))).toContain("Fabric A top-right / Fabric D bottom-left");
    expect(notes.find(n => n.startsWith("Step 7"))).toContain('12.5000"');
    expect(notes.find(n => n.startsWith("Step 8"))).toContain("secondary pinwheels");
  });

  it("keeps every block straight, even with a stale saved rotation, with identical yardage", () => {
    for (const layout of ["straight", "alternating", "barn-raising", "herringbone"] as const) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) expect(rotationFor("pinwheel-garden", layout, row, col, 3, 3)).toBe(0);
      expect(calculateYardage({ ...base, blockLayout: layout }).fabrics).toEqual(calculateYardage(base).fabrics);
    }
  });

  it("fits sashing with intersections, a border, and honours reassigned or shared fabrics", () => {
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(count(r, "A")).toBe(72);
    expect(inches(r, "A")).toBe(32);
    expect(inches(r, "E")).toBe(12.5);
    expect(inches(r, "F")).toBe(17.5);
    expect((r.notes ?? []).find(n => n.startsWith("Step 8"))).toContain("12 Fabric E strips");
    const nine = { ...base, quiltHeight: 36 };
    const swapped = calculateYardage({ ...nine, assignments: { background: "H", pinwheel: "I", geese: "J", corners: "K" } });
    expect([count(swapped, "H"), count(swapped, "I"), count(swapped, "J"), count(swapped, "K")]).toEqual([72, 18, 9, 18]);
    // Pinwheel and corners in one fabric pool into a single starter cut.
    const shared = calculateYardage({ ...nine, assignments: { corners: "B" } });
    expect(pieces(shared, "B")).toHaveLength(1);
    expect(count(shared, "B")).toBe(36);
    expect(inches(shared, "B")).toBe(16);
    // Geese sharing the pinwheel fabric keeps both cut sizes.
    const mixed = calculateYardage({ ...nine, assignments: { geese: "B" } });
    expect(pieces(mixed, "B").map(p => [p.count, p.w]).sort()).toEqual([[18, 4], [9, 7.5]]);
    expect(inches(mixed, "B")).toBe(23); // 2 x 4" + 2 x 7.5"
  });
});
