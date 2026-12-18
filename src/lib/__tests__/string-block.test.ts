import { describe, it, expect } from "vitest";
import {
  STRING_AREAS, STRING_BLOCK_COUNTS, STRING_ROLES, STRING_SEWING_LINES, clipSegment, stringBlockDimensions, stringBlockPolygons,
  stringBlockRulerFriendly, stringFoundationPages, stringFoundationTemplate, stringRoleAt, upQuarter, type StringRole,
} from "../string-block";
import { calculateYardage, usableFabricWidth } from "../yardage";
import { getPattern, PATTERNS, PATTERN_META, PATTERN_FAMILIES, countBlockFabrics } from "../patterns";
import { thumbnailAssignments } from "../pattern-thumbnail-palette";
import { EMPTY_FILTERS, TECHNIQUE_OPTIONS, filterPatterns, hasNoTriangles, hasTurnableLayout } from "../pattern-filters";
import type { BlockLayout, PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "string-block", quiltWidth: 36, quiltHeight: 36, sizePreset: "custom",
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
const inches = (r: R, f: string) => req(r, f)?.totalInches;
const strips = (r: R, f: string) => (req(r, f)?.strips ?? []).reduce((s, g) => s + g.count, 0);
/** [count, length, width] per cut line. */
const cuts = (r: R, f: string) => (req(r, f)?.pieces ?? []).map(p => [p.count, p.w, p.h]);
const note = (r: R, start: string) => { const n = (r.notes ?? []).filter(x => x.startsWith(start)); expect(n, start).toHaveLength(1); return n[0]; };
const area = (pts: Pt[]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const inside = (pts: readonly Pt[], x: number, y: number) => {
  const c = pts.map(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-9) || c.every(v => v < -1e-9);
};
const LETTER = Object.fromEntries(STRING_ROLES.map((role, i) => [role, "ABCDEFGHI"[i]])) as Record<StringRole, string>;
const POLYS = stringBlockPolygons(1);
const lettersAt = (x: number, y: number) => POLYS.filter(p => inside(p.points, x, y)).map(p => LETTER[p.role]).join("");
const FRACTIONS = [0.05, 0.15, 0.25, 0.40, 0.50, 0.60, 0.75, 0.90, 0.97];

describe("String registration", () => {
  it("registers nine block fabrics, seven layouts and sits right after Nine Patch", () => {
    const p = getPattern("string-block"); if (!p) throw new Error("missing");
    expect(p.name).toBe("String");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["lowCorner", "A"], ["lowStrip2", "B"], ["lowStrip1", "C"], ["wideBand", "D"], ["highStrip1", "E"],
      ["highStrip2", "F"], ["highStrip3", "G"], ["highStrip4", "H"], ["highCorner", "I"], ["sashing", "J"], ["border", "K"],
    ]);
    expect(p.sections.slice(0, 9).map(s => s.label)).toEqual(["Bottom corner", "Bottom strip 2", "Bottom strip 1", "Wide band", "Top strip 1", "Top strip 2", "Top strip 3", "Top strip 4", "Top corner"]);
    expect(countBlockFabrics(p.sections)).toBe(9);
    expect(p.fabricCount).toBe(9);
    expect(PATTERN_META["string-block"]).toEqual({ skill: "intermediate", fabricCount: 9, techniques: ["strips", "foundation"] });
    expect(PATTERN_FAMILIES["string-block"]).toEqual(["geometric"]);
    expect(p.layouts).toEqual(["straight", "diamonds", "diamonds-reversed", "chevron-rows", "chevron-columns", "crossroads", "concentric-diamonds"]);
    expect(p.hasMath).toBe(true);
    expect(PATTERNS.filter(x => x.id === "string-block")).toHaveLength(1);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[2].id).toBe("string-block");
    expect(PATTERNS).toHaveLength(100);
  });

  it("uses only Fabrics A–E on the picker, with no touching strips alike, without changing planning defaults", () => {
    const a = thumbnailAssignments("string-block");
    expect(STRING_ROLES.map(role => a[role])).toEqual(["C", "B", "A", "D", "E", "B", "C", "A", "E"]);
    STRING_ROLES.slice(1).forEach((role, i) => expect(a[role]).not.toBe(a[STRING_ROLES[i]]));
    expect(getPattern("string-block")!.sections.slice(0, 9).map(s => s.defaultFabric).join("")).toBe("ABCDEFGHI");
  });

  it("is filterable as foundation piecing with turnable layouts, and not as a no-triangle block", () => {
    const p = getPattern("string-block")!;
    expect(TECHNIQUE_OPTIONS).toContainEqual({ value: "foundation", label: "Foundation piecing" });
    expect(filterPatterns(PATTERNS, { ...EMPTY_FILTERS, techniques: ["foundation"] }).map(x => x.id)).toEqual(["string-block"]);
    expect(filterPatterns(PATTERNS, { ...EMPTY_FILTERS, query: "foundation piecing" }).map(x => x.id)).toContain("string-block");
    expect(filterPatterns(PATTERNS, { ...EMPTY_FILTERS, fabrics: ["5+"] }).map(x => x.id)).toContain("string-block");
    expect(hasTurnableLayout(p)).toBe(true);
    expect(hasNoTriangles(p)).toBe(false);
  });
});

describe("String geometry", () => {
  it("matches the reference edge-sample truth table and the y = 0.30 row", () => {
    const e = 0.004;
    const read = (at: (t: number) => Pt) => FRACTIONS.map(t => LETTER[stringRoleAt(...at(t), 1)]).join(" ");
    expect(read(t => [t, e])).toBe("E E F G G H I I I");
    expect(read(t => [1 - e, t])).toBe("I I I H G G F E E");
    expect(read(t => [t, 1 - e])).toBe("A A A B C C D D D");
    expect(read(t => [e, t])).toBe("D D D C C B A A A");
    expect(read(t => [t, 0.30])).toBe("D D D E F F G H H");
  });

  it("has nine polygons with the exact areas, equal corner triangles and the stated proportions", () => {
    expect(POLYS.map(p => p.role)).toEqual([...STRING_ROLES]);
    const expected = { lowCorner: 0.04289, lowStrip2: 0.06740, lowStrip1: 0.09865, wideBand: 0.29105, highStrip1: 0.16115, highStrip2: 0.12990, highStrip3: 0.09865, highStrip4: 0.06740, highCorner: 0.04289 };
    const r2 = Math.SQRT2;
    expect(STRING_AREAS.highStrip1).toBeCloseTo(r2 / 8 - 1 / 64, 12);
    expect(STRING_AREAS.highStrip2).toBeCloseTo(r2 / 8 - 3 / 64, 12);
    expect(STRING_AREAS.lowStrip1).toBeCloseTo(r2 / 8 - 5 / 64, 12);
    expect(STRING_AREAS.lowStrip2).toBeCloseTo(r2 / 8 - 7 / 64, 12);
    expect(STRING_AREAS.wideBand).toBeCloseTo(r2 / 4 - 1 / 16, 12);
    expect(STRING_AREAS.lowCorner).toBeCloseTo((3 - 2 * r2) / 4, 12);
    for (const p of POLYS) {
      expect(area(p.points), p.role).toBeCloseTo(STRING_AREAS[p.role], 10);
      expect(area(p.points), p.role).toBeCloseTo(expected[p.role], 5);
    }
    expect(POLYS.reduce((s, p) => s + area(p.points), 0)).toBeCloseTo(1, 10);
    const L = 1 - Math.SQRT1_2;
    const near = (pts: Pt[], want: Pt[]) => want.every(([x, y]) => pts.some(([px, py]) => Math.hypot(px - x, py - y) < 1e-9));
    expect(POLYS[8].points).toHaveLength(3); expect(near(POLYS[8].points, [[1 - L, 0], [1, 0], [1, L]])).toBe(true);
    expect(POLYS[0].points).toHaveLength(3); expect(near(POLYS[0].points, [[0, 1 - L], [0, 1], [L, 1]])).toBe(true);
    // The wide band is twice a narrow strip, measured across the strips.
    const across = (role: StringRole) => { const d = POLYS.find(p => p.role === role)!.points.map(([x, y]) => (x - y) / r2); return Math.max(...d) - Math.min(...d); };
    expect(across("wideBand")).toBeCloseTo(2 / 8, 10);
    for (const role of STRING_ROLES.filter(r => r.includes("Strip"))) expect(across(role), role).toBeCloseTo(1 / 8, 10);
  });

  it("covers 20,000 random points exactly once, matching the band table and the anti-diagonal mirror", () => {
    let a = 0x9e3779b9;
    const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const bounds = [-4, -3, -2, 0, 1, 2, 3, 4].map(k => k * Math.SQRT2 / 8);
    const tally: Record<string, number> = {};
    let n = 0;
    while (n < 20000) {
      const x = rnd(), y = rnd();
      if (bounds.some(b => Math.abs(x - y - b) < 1e-4)) continue;
      n++;
      const letter = LETTER[stringRoleAt(x, y, 1)];
      expect(lettersAt(x, y)).toBe(letter);
      // Mirror across the anti-diagonal (bottom-left to top-right): (x, y) → (1 − y, 1 − x).
      expect(LETTER[stringRoleAt(1 - y, 1 - x, 1)]).toBe(letter);
      // No other mirror or turn leaves the block unchanged at every point.
      tally[letter] = (tally[letter] ?? 0) + 1;
    }
    for (const role of STRING_ROLES) expect(tally[LETTER[role]] / 20000, role).toBeCloseTo(STRING_AREAS[role], 1);
    const differs = (map: (x: number, y: number) => Pt) => FRACTIONS.some(t => stringRoleAt(...map(t, 0.3), 1) !== stringRoleAt(t, 0.3, 1));
    expect(differs((x, y) => [1 - x, y])).toBe(true);
    expect(differs((x, y) => [x, 1 - y])).toBe(true);
    expect(differs((x, y) => [y, x])).toBe(true);
    expect(differs((x, y) => [1 - y, x])).toBe(true);
    expect(differs((x, y) => [1 - x, 1 - y])).toBe(true);
  });
});

describe("String dimensions", () => {
  it.each([
    [6, 0.75, 1.5, 2.25, 1.7574, 3.125, 10.25, 9.5, 8, 6.5],
    [8, 1, 1.75, 2.75, 2.3431, 3.625, 13.25, 12, 10, 8],
    [10, 1.25, 2, 3.25, 2.9289, 4.25, 16, 14.25, 11.75, 9.25],
    [12, 1.5, 2.25, 3.75, 3.5147, 4.875, 18.75, 16.5, 13.5, 10.5],
    [12.5, 1.5625, 2.375, 3.875, 3.6612, 5, 19.5, 17.25, 14, 11],
    [16, 2, 2.75, 4.75, 4.6863, 6, 24.5, 21.25, 17.25, 13.25],
  ])("%s-inch block matches the hand-calculated table", (block, w, narrow, wide, leg, corner, de, f, cg, bh) => {
    const d = stringBlockDimensions(block);
    expect(d.w).toBe(w); expect(d.narrowCut).toBe(narrow); expect(d.wideCut).toBe(wide);
    expect(d.cornerLeg).toBeCloseTo(leg, 4); expect(d.cornerSquare).toBe(corner);
    expect(d.edgeStep).toBeCloseTo(w * Math.SQRT2, 12);
    expect(d.blockTrim).toBe(block + 0.5); expect(d.foundation).toBe(block + 1);
    const len = d.stripLength;
    expect([len.wideBand, len.highStrip1, len.highStrip2, len.lowStrip1, len.highStrip3, len.lowStrip2, len.highStrip4]).toEqual([de, de, f, cg, cg, bh, bh]);
    // The formula itself, worked independently.
    const formula = (d1: number) => upQuarter((block + 0.5) * Math.SQRT2 - 2 * Math.max(0, d1 - 0.375) + 1);
    expect([formula(0), formula(w), formula(2 * w), formula(3 * w)]).toEqual([de, f, cg, bh]);
    // Every strip is wider than its zone by 3/8" each side or more, and four edge steps reach the corner triangle.
    expect(d.narrowCut - w).toBeGreaterThanOrEqual(0.75); expect(d.wideCut - 2 * w).toBeGreaterThanOrEqual(0.75);
    expect(4 * d.edgeStep + d.cornerLeg).toBeCloseTo(block, 10);
  });

  it("rejects impossible block sizes and flags ruler-unfriendly ones", () => {
    for (const bad of [0, -4, NaN, Infinity]) expect(() => stringBlockDimensions(bad)).toThrow();
    for (const ok of [6, 8, 10, 12, 16]) expect(stringBlockRulerFriendly(ok)).toBe(true);
    expect(stringBlockRulerFriendly(12.5)).toBe(false);
    const tip = note(calculateYardage({ ...base, blockSize: 12.5, quiltWidth: 37.5, quiltHeight: 37.5 }), "Ruler tip:");
    expect(tip).toBe('Ruler tip: a 12.5" block gives 1.5625" strips, which fall between eighth-inch ruler lines. Print the full-size foundation, or pick a whole-inch block size such as 8", 10" or 12" to draw every line with your ruler.');
    expect((calculateYardage(base).notes ?? []).some(n => n.startsWith("Ruler tip"))).toBe(false);
  });
});

describe("String cutting and yardage", () => {
  it("case 1: nine 12-inch blocks match the hand calculation, with spare corner triangles", () => {
    const r = calculateYardage(base);
    const want: Record<string, [number[][], number, number]> = {
      A: [[[5, 4.875, 4.875]], 1, 4.875], B: [[[9, 10.5, 2.25]], 3, 6.75], C: [[[9, 13.5, 2.25]], 3, 6.75],
      D: [[[9, 18.75, 3.75]], 5, 18.75], E: [[[9, 18.75, 2.25]], 5, 11.25], F: [[[9, 16.5, 2.25]], 5, 11.25],
      G: [[[9, 13.5, 2.25]], 3, 6.75], H: [[[9, 10.5, 2.25]], 3, 6.75], I: [[[5, 4.875, 4.875]], 1, 4.875],
    };
    expect(r.fabrics.map(f => f.fabric).join("")).toBe("ABCDEFGHI");
    for (const [fab, [c, s, total]] of Object.entries(want)) {
      expect(cuts(r, fab), fab).toEqual(c); expect(strips(r, fab), fab).toBe(s); expect(inches(r, fab), fab).toBe(total);
    }
    expect(note(r, "Corner triangles:")).toContain("With 9 blocks there is one spare Fabric A and one spare Fabric I triangle.");
    expect(note(r, "9 pieces per block:")).toBe("9 pieces per block: one strip each of Fabrics B, C, D (the wide band), E, F, G and H, plus one Fabric A and one Fabric I corner triangle (cut 5 squares of each, once diagonally). For the quilt: 63 strips and 18 corner triangles for 9 blocks.");
    expect(STRING_BLOCK_COUNTS).toMatchObject({ patches: 9, strips: 7, cornerTriangles: 2, sewingLines: 8 });
  });

  it("case 2: sixteen 10-inch blocks match the hand calculation, with no spare triangles", () => {
    const r = calculateYardage({ ...base, blockSize: 10, quiltWidth: 40, quiltHeight: 40 });
    const want: Record<string, [number[], number, number]> = {
      A: [[8, 4.25, 4.25], 1, 4.25], I: [[8, 4.25, 4.25], 1, 4.25], B: [[16, 9.25, 2], 4, 8], H: [[16, 9.25, 2], 4, 8],
      C: [[16, 11.75, 2], 6, 12], G: [[16, 11.75, 2], 6, 12], D: [[16, 16, 3.25], 8, 26], E: [[16, 16, 2], 8, 16], F: [[16, 14.25, 2], 8, 16],
    };
    for (const [fab, [c, s, total]] of Object.entries(want)) {
      expect(cuts(r, fab), fab).toEqual([c]); expect(strips(r, fab), fab).toBe(s); expect(inches(r, fab), fab).toBe(total);
    }
    expect(note(r, "Corner triangles:")).not.toContain("spare");
  });

  it("pools roles that share a fabric: mixed lengths share strips and corner squares pair up", () => {
    // E and B on one fabric: 9 × 18.75 + 9 × 10.5 at 2.25" → 7 strips, not 8.
    const eb = calculateYardage({ ...base, assignments: { highStrip1: "B" } });
    expect(strips(eb, "B")).toBe(7); expect(inches(eb, "B")).toBe(15.75);
    expect(Math.ceil((9 * 18.75 + 9 * 10.5) / usableFabricWidth(44))).toBe(7);
    expect(cuts(eb, "B")).toEqual([[9, 10.5, 2.25], [9, 18.75, 2.25]]);
    expect(req(eb, "E")).toBeUndefined();
    // A and I on one fabric: 18 triangles from 9 squares, no spare.
    const ai = calculateYardage({ ...base, assignments: { highCorner: "A" } });
    expect(cuts(ai, "A")).toEqual([[9, 4.875, 4.875]]);
    expect(note(ai, "Corner triangles:")).not.toContain("spare");
    expect(note(ai, "9 pieces per block:")).toContain("two Fabric A corner triangles (cut 9 squares, once diagonally)");
    // C and G on one fabric: 18 at 13.5" → 6 strips.
    const cg = calculateYardage({ ...base, assignments: { highStrip3: "C" } });
    expect(cuts(cg, "C")).toEqual([[18, 13.5, 2.25]]); expect(strips(cg, "C")).toBe(6);
  });

  it("moves counts intact when fabrics are reassigned, and names the live letters in the steps", () => {
    const r = calculateYardage({ ...base, assignments: { lowCorner: "L", wideBand: "A", highCorner: "D" } });
    expect(cuts(r, "L")).toEqual([[5, 4.875, 4.875]]);
    expect(cuts(r, "A")).toEqual([[9, 18.75, 3.75]]);
    expect(cuts(r, "D")).toEqual([[5, 4.875, 4.875]]);
    expect(req(r, "I")).toBeUndefined();
    expect(note(r, "Piecing step 1")).toContain("Fabric A wide strip");
    expect(note(r, "Piecing step 4")).toContain("Fabric D corner triangle");
    expect(note(r, "Piecing step 5")).toContain("Fabric L corner triangle");
    expect(note(r, "Foundation step 4")).toContain("L, B, C, A, E, F, G, H, D");
    expect(note(r, "Block setting —")).toContain("Fabric D corner top-right");
    expect(note(r, "Layout map")).toContain("Fabric D corner");
  });

  it("leaves block cuts unchanged with sashing and a border", () => {
    const plainTop = calculateYardage(base);
    const r = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
    expect(r.notes?.[0]).toContain("3 × 3 = 9 blocks");
    for (const fab of "ABCDEFGHI") { expect(cuts(r, fab), fab).toEqual(cuts(plainTop, fab)); expect(inches(r, fab)).toBe(inches(plainTop, fab)); }
    // 12 sashing strips 12.5 × 2.5 (3 per strip → 4 strips) + 4 intersections 2.5" (1 strip) = 12.5".
    expect(cuts(r, "J")).toEqual([[12, 12.5, 2.5], [4, 2.5, 2.5]]); expect(inches(r, "J")).toBe(12.5);
    expect(req(r, "K")?.pieces[0].label).toBe("Border strips");
    expect(note(r, "Quilt top with sashing:")).toContain("12 Fabric J strips");
  });

  it("gives identical cuts and yardage in all seven layouts", () => {
    const layouts = getPattern("string-block")!.layouts as BlockLayout[];
    const first = JSON.stringify(calculateYardage(base).fabrics);
    for (const blockLayout of layouts) expect(JSON.stringify(calculateYardage({ ...base, blockLayout }).fabrics), blockLayout).toBe(first);
  });

  it("cuts strips longer than the usable width along the lengthwise grain", () => {
    const d = stringBlockDimensions(30);
    expect(d.stripLength.wideBand).toBe(44.25);
    expect(d.stripLength.wideBand).toBeGreaterThan(usableFabricWidth(44));
    const r = calculateYardage({ ...base, blockSize: 30, quiltWidth: 60, quiltHeight: 60 });
    // 4 strips 8.25" wide side by side across 42.5" (5 fit), each 44.25" down the bolt.
    expect(req(r, "D")?.strips).toMatchObject([{ stripWidth: 44.25, count: 1 }]); expect(inches(r, "D")).toBe(44.25);
    expect(req(r, "E")?.strips).toMatchObject([{ stripWidth: 44.25, count: 1 }]);
    expect(cuts(r, "F")).toEqual([[4, 37.5, 4.5]]); expect(strips(r, "F")).toBe(4);
    expect(note(r, "Long strips:")).toContain("lengthwise grain");
    expect((calculateYardage(base).notes ?? []).some(n => n.startsWith("Long strips"))).toBe(false);
  });
});

describe("String sewing directions", () => {
  it("gives the foundation steps with the right offsets, the sewing order and the finishing notes", () => {
    const r = calculateYardage(base);
    expect(note(r, "Foundation step 1")).toContain('13.0000"'); 
    expect(note(r, "Foundation step 1")).toContain('12.5000"');
    expect(note(r, "Foundation step 2")).toContain("top-left corner to the bottom-right corner");
    const step3 = note(r, "Foundation step 3");
    expect(step3).toContain('four on the top-right side of the diagonal, at 1 1/2", 3", 4 1/2" and 6" from it, and three on the bottom-left side, at 3", 4 1/2" and 6"');
    expect(step3).toContain('about 2 1/8" (2.1213")');
    expect(note(r, "Foundation step 4")).toContain("A, B, C, D, E, F, G, H, I");
    expect(note(r, "Piecing step 2")).toContain("sew on line 0");
    expect(note(r, "Piecing step 4")).toContain('Fabric F on the 1 1/2" line, Fabric G on the 3" line, Fabric H on the 4 1/2" line, then the Fabric I corner triangle on the 6" line');
    expect(note(r, "Piecing step 5")).toContain('Fabric C on the 3" line beyond the wide band, Fabric B on the 4 1/2" line, then the Fabric A corner triangle on the 6" line');
    expect(note(r, "Piecing step 6")).toContain('12.5000" (exactly 12 1/2" ruler mark) square UNFINISHED');
    expect(note(r, "Piecing step 7")).toContain("Leave the paper in");
    expect(note(r, "Sewing order on the foundation:")).toContain("1 = Fabric D and Fabric E on line 0");
    expect(note(r, "Pressing:")).toContain("row seams open");
    expect(note(r, "Paper removal:")).toContain("from the corners toward the centre diagonal");
    expect(note(r, "Matching points:")).toContain('2.1213"');
    expect(note(r, "Materials — foundation:")).toContain("9 foundation squares");
    expect(note(r, "Materials — foundation:")).toContain('Blocks over 7 1/2"');
    expect(note(calculateYardage({ ...base, blockSize: 6, quiltWidth: 18, quiltHeight: 18 }), "Materials — foundation:")).not.toContain("Blocks over");
    expect(STRING_SEWING_LINES.map(l => [l.order, l.steps, l.adds])).toEqual([
      [1, 0, "highStrip1"], [2, 1, "highStrip2"], [3, 2, "highStrip3"], [4, 3, "highStrip4"], [5, 4, "highCorner"],
      [6, -2, "lowStrip1"], [7, -3, "lowStrip2"], [8, -4, "lowCorner"],
    ]);
  });

  it("uses decimal line offsets on a block that is not ruler friendly", () => {
    const r = calculateYardage({ ...base, blockSize: 12.5, quiltWidth: 37.5, quiltHeight: 37.5 });
    expect(note(r, "Foundation step 3")).toContain('at 1.5625", 3.125", 4.6875" and 6.25" from it');
  });
});

describe("String printable foundation", () => {
  it("draws the diagonal, seven more sewing lines, the trim line and a 1-inch test square", () => {
    const t = stringFoundationTemplate(12);
    expect(t.foundation).toBe(13); expect(t.trim).toEqual({ x: 0.25, y: 0.25, size: 12.5 }); expect(t.finished).toEqual({ x: 0.5, y: 0.5, size: 12 });
    expect(t.testSquare).toBe(1);
    expect(t.lines).toHaveLength(8);
    expect(t.lines.filter(l => l.steps !== 0)).toHaveLength(7);
    expect(t.lines.filter(l => l.steps > 0)).toHaveLength(4); expect(t.lines.filter(l => l.steps < 0)).toHaveLength(3);
    const diagonal = t.lines[0];
    expect([diagonal.x1, diagonal.y1, diagonal.x2, diagonal.y2]).toEqual([0.25, 0.25, 12.75, 12.75]);
    for (const l of t.lines) {
      // Every line is at 45°, the right distance from the diagonal, and runs trim edge to trim edge.
      expect(l.x2 - l.x1).toBeCloseTo(l.y2 - l.y1, 10);
      expect(((l.x1 - l.y1) / Math.SQRT2)).toBeCloseTo(l.steps * 1.5, 10);
      for (const v of [l.x1, l.y1, l.x2, l.y2]) { expect(v).toBeGreaterThanOrEqual(0.25 - 1e-9); expect(v).toBeLessThanOrEqual(12.75 + 1e-9); }
      expect([l.x1, l.y1].some(v => Math.abs(v - 0.25) < 1e-9)).toBe(true);
      expect([l.x2, l.y2].some(v => Math.abs(v - 12.75) < 1e-9)).toBe(true);
    }
    // Each fabric label sits inside its own zone.
    expect(t.zones.map(z => stringRoleAt(z.x - 0.5, z.y - 0.5, 12))).toEqual([...STRING_ROLES]);
  });

  it("fits a small block on one page and tiles a large one with half-inch overlaps", () => {
    const small = stringFoundationPages(6);
    expect(small).toMatchObject({ size: 7, cols: 1, rows: 1, tiled: false });
    expect(small.pages[0]).toMatchObject({ x: 0, y: 0, w: 7, h: 7, joinsX: [], joinsY: [] });
    const big = stringFoundationPages(12);
    expect(big).toMatchObject({ size: 13, cols: 2, rows: 2, tiled: true });
    expect(big.pages.map(p => [p.number, p.row, p.col, p.x, p.y, p.w, p.h])).toEqual([
      [1, 0, 0, 0, 0, 7.5, 9], [2, 0, 1, 7, 0, 6, 9], [3, 1, 0, 0, 8.5, 7.5, 4.5], [4, 1, 1, 7, 8.5, 6, 4.5],
    ]);
    expect(big.pages[0].joinsX).toEqual([7, 7.5]); expect(big.pages[1].joinsX).toEqual([7, 7.5]);
    expect(big.pages[0].joinsY).toEqual([8.5, 9]); expect(big.pages[2].joinsY).toEqual([8.5, 9]);
    for (const block of [8, 16, 24]) {
      const layout = stringFoundationPages(block);
      // Tiles reach every edge of the foundation and neighbours share the overlap band.
      expect(Math.max(...layout.pages.map(p => p.x + p.w))).toBeCloseTo(block + 1, 10);
      expect(Math.max(...layout.pages.map(p => p.y + p.h))).toBeCloseTo(block + 1, 10);
      for (const p of layout.pages) { expect(p.w).toBeLessThanOrEqual(7.5); expect(p.h).toBeLessThanOrEqual(9); expect(p.w).toBeGreaterThan(0.5); expect(p.h).toBeGreaterThan(0.5); }
    }
  });

  it("clips lines to a page tile", () => {
    expect(clipSegment({ x1: 0, y1: 0, x2: 10, y2: 10 }, 2, 2, 4, 4)).toEqual({ x1: 2, y1: 2, x2: 6, y2: 6 });
    expect(clipSegment({ x1: 0, y1: 5, x2: 1, y2: 6 }, 2, 2, 4, 4)).toBeNull();
    expect(clipSegment({ x1: 3, y1: 0, x2: 3, y2: 10 }, 2, 2, 4, 4)).toEqual({ x1: 3, y1: 2, x2: 3, y2: 6 });
  });
});
