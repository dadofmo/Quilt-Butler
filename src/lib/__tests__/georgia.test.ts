import { describe, it, expect } from "vitest";
import { GEORGIA_CELLS, GEORGIA_COUNTS, GEORGIA_ROLES, describeGeorgiaCell, georgiaDimensions, georgiaPolygons, georgiaRulerFriendly, hstRoles } from "../georgia";
import { calculateYardage, piecesPerStrip } from "../yardage";
import { rotationFor } from "../block-layouts";
import { getPattern, PATTERNS, PATTERN_META, PATTERN_FAMILIES, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern: "georgia", quiltWidth: 30, quiltHeight: 30, sizePreset: "custom",
  blockSize: 10, fabricWidth: 44, borderWidth: 0, sashingWidth: 0, assignments: {},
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
/** [cut size, squares, strips] per cut line, as listed. */
const lines = (r: R, f: string) => (req(r, f)?.strips ?? []).map(g => [g.stripWidth, g.pieces.reduce((s, p) => s + p.count, 0), g.count]);
const note = (r: R, start: string) => { const n = (r.notes ?? []).filter(x => x.startsWith(start)); expect(n, start).toHaveLength(1); return n[0]; };
const area = (pts: Pt[]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const inside = (pts: readonly Pt[], x: number, y: number) => {
  const c = pts.map(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return c.every(v => v > 1e-9) || c.every(v => v < -1e-9);
};
const L: Record<string, string> = { background: "A", chevrons: "B", points: "C" };
const POLYS = georgiaPolygons(5);
const lettersAt = (x: number, y: number) => POLYS.filter(p => inside(p.points, x, y)).map(p => L[p.role]).join("");
/** The cell map's own answer at a point (never on a grid line or diagonal). */
const cellLetterAt = (x: number, y: number) => {
  const col = Math.floor(x), row = Math.floor(y), dx = x - col, dy = y - row, cell = GEORGIA_CELLS[row][col];
  if (cell.kind === "square") return L[cell.role];
  if (cell.seam === "\\") return L[dx > dy ? cell.tr : cell.bl];
  return L[dx + dy < 1 ? cell.tl : cell.br];
};
// Deterministic pseudo-random points (mulberry32), nudged off grid lines and diagonals.
const SAMPLES: Pt[] = [];
{
  let a = 0x9e3779b9;
  const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  while (SAMPLES.length < 20000) {
    const x = rnd() * 5, y = rnd() * 5, dx = x % 1, dy = y % 1;
    if (Math.min(dx, 1 - dx, dy, 1 - dy) < 1e-4 || Math.abs(dx - dy) < 1e-4 || Math.abs(dx + dy - 1) < 1e-4) continue;
    SAMPLES.push([x, y]);
  }
}

// The reference image read cell by cell: top, right, bottom, left edge letters.
const REFERENCE = [
  ["AAAA", "BBBB", "CCCC", "BBBB", "AAAA"],
  ["BBBB", "BCCB", "AAAA", "BBCC", "BBBB"],
  ["CCCC", "AAAA", "BBBB", "AAAA", "CCCC"],
  ["BBBB", "CCBB", "AAAA", "CBBC", "BBBB"],
  ["AAAA", "BBBB", "CCCC", "BBBB", "AAAA"],
];

describe("Georgia reference and construction", () => {
  it("registers three block fabrics, straight set only, right after Nine Patch", () => {
    const p = getPattern("georgia"); if (!p) throw new Error("missing");
    expect(p.name).toBe("Georgia");
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([
      ["background", "A"], ["chevrons", "B"], ["points", "C"], ["sashing", "D"], ["border", "E"],
    ]);
    expect(p.sections.slice(0, 3).map(s => s.label)).toEqual(["Background", "Chevrons & centre", "Points"]);
    expect(countBlockFabrics(p.sections)).toBe(3);
    expect(PATTERN_META["georgia"]).toEqual({ skill: "beginner", fabricCount: 3, techniques: ["squares", "hst"] });
    expect(PATTERN_FAMILIES["georgia"]).toEqual(["geometric"]);
    expect(p.layouts).toEqual(["straight"]);
    expect(p.hasMath).toBe(true);
    expect(PATTERNS.filter(x => x.id === "georgia")).toHaveLength(1);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS[3].id).toBe("georgia");
    expect(PATTERNS).toHaveLength(100);
  });

  it("keeps every block straight, even with a stale saved rotation, with identical yardage", () => {
    for (const layout of ["straight", "alternating", "barn-raising", "herringbone"] as const) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) expect(rotationFor("georgia", layout, row, col, 3, 3)).toBe(0);
      expect(calculateYardage({ ...base, blockLayout: layout }).fabrics).toEqual(calculateYardage(base).fabrics);
    }
  });

  it("matches the reference cell by cell (top, right, bottom, left edge samples)", () => {
    const e = 0.04;
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
      const got = [[col + .5, row + e], [col + 1 - e, row + .5], [col + .5, row + 1 - e], [col + e, row + .5]].map(([x, y]) => lettersAt(x, y)).join("");
      expect(got, `row ${row + 1} col ${col + 1}`).toBe(REFERENCE[row][col]);
    }
  });

  it("tiles the block exactly once and agrees with the cell map at 20,000 random points", () => {
    expect(SAMPLES).toHaveLength(20000);
    for (const [x, y] of SAMPLES) {
      const got = lettersAt(x, y);
      if (got !== cellLetterAt(x, y)) throw new Error(`(${x}, ${y}) drew "${got}" but the cell map says ${cellLetterAt(x, y)}`);
    }
    expect(POLYS.reduce((s, p) => s + area(p.points), 0)).toBeCloseTo(25, 10);
  });

  it("has areas 8 / 11 / 6 and 21 squares + 4 HSTs = 25 patches", () => {
    const c = GEORGIA_COUNTS;
    for (const role of GEORGIA_ROLES) {
      expect(POLYS.filter(p => p.role === role).reduce((s, p) => s + area(p.points), 0)).toBeCloseTo(c.area[role], 10);
      expect(POLYS.filter(p => p.role === role && p.kind === "square")).toHaveLength(c.squares[role]);
      // Area cross-check from the cut list: squares + half of each triangle.
      expect(c.squares[role] + c.starterSquares[role] * 2 * 0.5).toBe(c.area[role]);
      expect(c.squares[role] + c.starterSquares[role]).toBe(c.cutPieces[role]);
    }
    expect(c.area).toEqual({ background: 8, chevrons: 11, points: 6 });
    const cells = GEORGIA_CELLS.flat();
    expect(cells.filter(x => x.kind === "square")).toHaveLength(21);
    expect(cells.filter(x => x.kind === "hst")).toHaveLength(4);
    expect(c.plainSquares).toBe(21);
    expect(c.hsts).toBe(4);
    expect(c.patches).toBe(c.plainSquares + c.hsts);
    expect(c.patches).toBe(25);
    expect(POLYS.filter(p => p.kind === "hst" && p.role === "chevrons")).toHaveLength(4);
    expect(POLYS.filter(p => p.kind === "hst" && p.role === "points")).toHaveLength(4);
    expect(POLYS.filter(p => p.kind === "hst" && p.role === "background")).toHaveLength(0);
    // Cut pieces: A 8, B 9 + 2, C 4 + 2 = 25; 2 pairs make exactly 4 HSTs with no spares.
    expect(c.cutPieces).toEqual({ background: 8, chevrons: 11, points: 6 });
    expect(c.totalCutPieces).toBe(25);
    expect(c.starterPairs * 2).toBe(c.hsts);
    expect(c.spareHsts).toBe(0);
    expect(c.starterSquares).toEqual({ background: 0, chevrons: 2, points: 2 });
  });

  it("is unchanged by a quarter turn, a left-right mirror and a diagonal mirror", () => {
    for (const [x, y] of SAMPLES.slice(0, 4000)) {
      const here = lettersAt(x, y);
      expect(lettersAt(5 - y, x)).toBe(here);
      expect(lettersAt(5 - x, y)).toBe(here);
      expect(lettersAt(y, x)).toBe(here);
    }
  });

  it("points the C half of every HST at the centre square and the B half at the block corner", () => {
    const hsts = GEORGIA_CELLS.flatMap((cells, row) => cells.flatMap((cell, col) => cell.kind === "hst" ? [{ row, col, cell }] : []));
    expect(hsts.map(h => [h.row + 1, h.col + 1])).toEqual([[2, 2], [2, 4], [4, 2], [4, 4]]);
    for (const { row, col, cell } of hsts) {
      expect([...hstRoles(cell)!].sort()).toEqual(["chevrons", "points"]);
      // Cell corner nearest the block centre (2.5, 2.5), and the one nearest the block corner.
      const inner: Pt = [col < 2 ? col + 1 : col, row < 2 ? row + 1 : row];
      const outer: Pt = [col < 2 ? col : col + 1, row < 2 ? row : row + 1];
      const touches = (role: string, [x, y]: Pt) => POLYS.some(p => p.row === row && p.col === col && p.role === role && p.points.some(([px, py]) => px === x && py === y) && p.points.filter(([px, py]) => px === x && py === y).length === 1 && area(p.points) === 0.5 && isRightAngleAt(p.points, [x, y]));
      expect(touches("points", inner), `C at inner corner of row ${row + 1} col ${col + 1}`).toBe(true);
      expect(touches("chevrons", outer), `B at outer corner of row ${row + 1} col ${col + 1}`).toBe(true);
    }
    expect(hstRoles(GEORGIA_CELLS[0][0])).toBeNull();
  });

  it("describes the four HST placements exactly as specified", () => {
    const f = (role: string) => L[role];
    expect(describeGeorgiaCell(GEORGIA_CELLS[1][1], f)).toBe("triangle square, seam bottom-left to top-right: Fabric B top-left / Fabric C bottom-right");
    expect(describeGeorgiaCell(GEORGIA_CELLS[1][3], f)).toBe("triangle square, seam top-left to bottom-right: Fabric B top-right / Fabric C bottom-left");
    expect(describeGeorgiaCell(GEORGIA_CELLS[3][1], f)).toBe("triangle square, seam top-left to bottom-right: Fabric C top-right / Fabric B bottom-left");
    expect(describeGeorgiaCell(GEORGIA_CELLS[3][3], f)).toBe("triangle square, seam bottom-left to top-right: Fabric C top-left / Fabric B bottom-right");
    expect(describeGeorgiaCell(GEORGIA_CELLS[2][2], f)).toBe("Fabric B square");
  });

  it("matches the hand-calculated dimension table", () => {
    // [block, u, unitTrim, hstStarter, blockTrim, trim margin]
    const table = [[5, 1, 1.5, 2, 5.5, .125], [7.5, 1.5, 2, 2.5, 8, .125], [10, 2, 2.5, 3, 10.5, .125], [12, 2.4, 2.9, 3.5, 12.5, .225], [12.5, 2.5, 3, 3.5, 13, .125], [15, 3, 3.5, 4, 15.5, .125]];
    for (const [block, u, trim, starter, blockTrim, margin] of table) {
      const d = georgiaDimensions(block);
      expect(d.unit).toBeCloseTo(u, 10);
      expect(d.unitTrim).toBeCloseTo(trim, 10);
      expect(d.hstStarter).toBe(starter);
      expect(d.blockTrim).toBe(blockTrim);
      expect(d.rowTrim.w).toBe(blockTrim);
      expect(d.rowTrim.h).toBeCloseTo(trim, 10);
      expect(d.hstStarter - .375 - d.unitTrim).toBeCloseTo(margin, 10);
      // Height check: five rows less four half-inch seam allowances.
      expect(5 * d.unitTrim - 4 * .5).toBeCloseTo(d.blockTrim, 10);
    }
    expect(georgiaDimensions(10).rowTrim).toEqual({ w: 10.5, h: 2.5 });
    for (let block = 4; block <= 24; block += .25) {
      const d = georgiaDimensions(block);
      expect(d.hstStarter - .375 - d.unitTrim).toBeGreaterThanOrEqual(.125 - 1e-9);
      expect(d.hstStarter - (d.unit + 1)).toBeLessThan(.125);
      expect(Number.isInteger(Math.round(d.hstStarter * 8 * 1e6) / 1e6)).toBe(true);
    }
    for (const bad of [0, -5, NaN, Infinity]) expect(() => georgiaDimensions(bad)).toThrow();
  });

  it("flags block sizes that do not cut on eighth-inch lines", () => {
    for (const ok of [5, 7.5, 10, 12.5, 15]) {
      expect(georgiaRulerFriendly(ok)).toBe(true);
      expect((calculateYardage({ ...base, blockSize: ok, quiltWidth: ok * 3, quiltHeight: ok * 3 }).notes ?? []).some(n => n.startsWith("Ruler tip"))).toBe(false);
    }
    expect(georgiaRulerFriendly(12)).toBe(false);
    const r = calculateYardage({ ...base, blockSize: 12, quiltWidth: 36, quiltHeight: 36 });
    expect(note(r, "Ruler tip")).toBe('Ruler tip: a 12" block gives 2.9" squares, which fall between eighth-inch ruler lines. Block sizes divisible by 5/8", such as 7 1/2", 10", 12 1/2" or 15", cut every piece on an exact eighth-inch line.');
  });

  it("matches the hand-calculated yardage for nine 10-inch blocks", () => {
    const r = calculateYardage(base);
    expect(piecesPerStrip(2.5, 44)).toBe(17);
    expect(piecesPerStrip(3, 44)).toBe(14);
    expect(lines(r, "A")).toEqual([[2.5, 72, 5]]);
    expect(lines(r, "B")).toEqual([[2.5, 81, 5], [3, 18, 2]]);
    expect(lines(r, "C")).toEqual([[2.5, 36, 3], [3, 18, 2]]);
    expect(["A", "B", "C"].map(f => inches(r, f))).toEqual([12.5, 18.5, 13.5]);
    expect(["A", "B", "C"].map(f => req(r, f)?.yards)).toEqual([0.5, 0.75, 0.5]);
    const buffered = calculateYardage({ ...base, safetyBuffer: true });
    for (const f of ["A", "B", "C"]) expect(req(buffered, f)!.yards).toBeGreaterThanOrEqual(req(r, f)!.yards);
    for (const f of ["A", "B", "C"]) for (const p of pieces(r, f)) expect(p.w).toBe(p.h);
    expect(r.fabrics.map(f => f.fabric)).toEqual(["A", "B", "C"]);
    // 9 blocks: 189 plain squares, 36 starters = 18 pairs = 36 HSTs.
    const plain = ["A", "B", "C"].flatMap(f => pieces(r, f)).filter(p => p.w === 2.5).reduce((s, p) => s + p.count, 0);
    const starters = ["A", "B", "C"].flatMap(f => pieces(r, f)).filter(p => p.w === 3).reduce((s, p) => s + p.count, 0);
    expect([plain, starters]).toEqual([189, 36]);
    expect(note(r, "25 pieces per block")).toContain("189 plain squares and 36 triangle squares from 18 starter pairs");
    expect(pieces(r, "A").map(p => p.label)).toEqual(["Squares||8 per block for the four corners and the four squares around the centre"]);
    expect(pieces(r, "B").map(p => p.label)).toEqual([
      "Squares||9 per block for the centre and the eight chevron squares",
      'HST starter squares||2 per block paired with Fabric C; two at a time: draw a diagonal, sew 1/4" each side, cut apart, trim to 2.5"',
    ]);
    expect(pieces(r, "C")[1].label).toBe('HST starter squares||2 per block paired with Fabric B; two at a time: draw a diagonal, sew 1/4" each side, cut apart, trim to 2.5"');
  });

  it("matches the hand-calculated yardage for 12-inch and 15-inch blocks", () => {
    const twelve = calculateYardage({ ...base, blockSize: 12, quiltWidth: 36, quiltHeight: 36 });
    const close = (got: number[][], want: number[][]) => { expect(got).toHaveLength(want.length); got.forEach((g, i) => g.forEach((v, j) => expect(v).toBeCloseTo(want[i][j], 10))); };
    expect(piecesPerStrip(2.9, 44)).toBe(14);
    expect(piecesPerStrip(3.5, 44)).toBe(12);
    close(lines(twelve, "A"), [[2.9, 72, 6]]);
    close(lines(twelve, "B"), [[2.9, 81, 6], [3.5, 18, 2]]);
    close(lines(twelve, "C"), [[2.9, 36, 3], [3.5, 18, 2]]);
    expect(inches(twelve, "A")).toBeCloseTo(17.4, 10);
    expect(inches(twelve, "B")).toBeCloseTo(24.4, 10);
    expect(inches(twelve, "C")).toBeCloseTo(15.7, 10);
    expect(pieces(twelve, "B")[1].label).toContain('trim to 2.9"');
    expect(note(twelve, "Cutting per block")).toContain('8 squares at 2.9000" (a hair over 2 7/8" ruler mark)');
    expect(note(twelve, "Step 4")).toContain('so there is 0.2250"');

    const fifteen = calculateYardage({ ...base, blockSize: 15, quiltWidth: 45, quiltHeight: 45 });
    expect(piecesPerStrip(4, 44)).toBe(10);
    expect(lines(fifteen, "A")).toEqual([[3.5, 72, 6]]);
    expect(lines(fifteen, "B")).toEqual([[3.5, 81, 7], [4, 18, 2]]);
    expect(lines(fifteen, "C")).toEqual([[3.5, 36, 3], [4, 18, 2]]);
    expect(["A", "B", "C"].map(f => inches(fifteen, f))).toEqual([21, 32.5, 18.5]);
  });

  it("writes the HST method, placement, check, rows, pressing and UNFINISHED notes with the right sizes", () => {
    const r = calculateYardage(base);
    for (let step = 1; step <= 9; step++) note(r, `Step ${step} — `);
    expect(note(r, "Georgia:")).toContain("21 plain squares and 4 half-square triangles (triangle squares) made two at a time");
    expect(note(r, "Georgia:")).toContain("no templates, Y-seams or partial seams");
    expect(note(r, "25 pieces per block")).toContain("25 pieces per block: 8 Fabric A squares, 9 Fabric B squares, 4 Fabric C squares and 2 Fabric B/C starter pairs for 4 triangle squares");
    expect(note(r, "Cutting per block")).toContain('Fabric B — 9 squares at 2.5000" (exactly 2 1/2" ruler mark) and 2 starter squares at 3.0000" (exactly 3" ruler mark)');
    expect(note(r, "Strip cutting")).toContain("Fabric A — 5 strips cut 2.5000");
    expect(note(r, "Strip cutting")).toContain("sub-cut into 18 starter squares (up to 14 per strip)");
    expect(note(r, "Step 1")).toContain("on the wrong side of each Fabric B starter square, draw one diagonal line");
    expect(note(r, "Step 2")).toContain('right sides together with a Fabric C starter. Sew a scant 1/4" on both sides of the line, then cut on the line');
    expect(note(r, "Step 2")).toContain("4 per block from 2 pairs, 36 for the quilt from 18 pairs, with no spares");
    expect(note(r, "Step 3")).toContain("toward Fabric C");
    expect(note(r, "Step 4")).toContain('trim every triangle square to 2.5000" (exactly 2 1/2" ruler mark) UNFINISHED');
    expect(note(r, "Step 4")).toContain("45° line on the seam, trim two sides, rotate the unit and trim the other two");
    expect(note(r, "Step 4")).toContain('so there is 0.1250" (exactly 1/8" ruler mark) to trim away');
    const place = note(r, "Step 5");
    expect(place).toContain("lay out all 25 patches");
    expect(place).toContain("Row 2, square 2: seam bottom-left to top-right: Fabric B top-left / Fabric C bottom-right.");
    expect(place).toContain("Row 2, square 4: seam top-left to bottom-right: Fabric B top-right / Fabric C bottom-left.");
    expect(place).toContain("Row 4, square 2: seam top-left to bottom-right: Fabric C top-right / Fabric B bottom-left.");
    expect(place).toContain("Row 4, square 4: seam bottom-left to top-right: Fabric C top-left / Fabric B bottom-right.");
    expect(note(r, "Check:")).toContain("the Fabric C half of every triangle square points toward the centre square. If a Fabric C triangle points to the block corner, turn it before sewing");
    expect(note(r, "Step 6")).toContain('Each row measures 10.5000" (exactly 10 1/2" ruler mark) × 2.5000" (exactly 2 1/2" ruler mark) UNFINISHED');
    expect(note(r, "Georgia row 1")).toBe(note(r, "Georgia row 5").replace("row 5", "row 1"));
    expect(note(r, "Georgia row 1")).toContain("Fabric A square; Fabric B square; Fabric C square; Fabric B square; Fabric A square. Press toward the centre Fabric C square: the two outer seams toward Fabric B (away from the Fabric A corners)");
    expect(note(r, "Georgia row 2")).toContain("Fabric B square; triangle square, seam bottom-left to top-right: Fabric B top-left / Fabric C bottom-right; Fabric A square; triangle square, seam top-left to bottom-right: Fabric B top-right / Fabric C bottom-left; Fabric B square.");
    expect(note(r, "Georgia row 2")).toContain("press the two outer seams open — they are Fabric B against Fabric B");
    expect(note(r, "Georgia row 3")).toContain("Fabric C square; Fabric A square; Fabric B square; Fabric A square; Fabric C square. Press away from the Fabric A squares");
    expect(note(r, "Georgia row 4")).toContain("Fabric C top-right / Fabric B bottom-left; Fabric A square; triangle square, seam bottom-left to top-right: Fabric C top-left / Fabric B bottom-right");
    expect(note(r, "Step 7")).toContain("Row 1 to Row 2, then Rows 3, 4 and 5 in order, pinning at every seam intersection");
    expect(note(r, "Step 7")).toContain("Press all four row-joining seams open");
    expect(note(r, "Step 8")).toContain('check each block at 10.5000" (exactly 10 1/2" ruler mark) square UNFINISHED (10" finished)');
    expect(note(r, "Points to match and pin")).toContain("(2) the four corners of the centre Fabric B square");
    expect(note(r, "Points to match and pin")).toContain("pair with the next block's Fabric C squares to form bars");
    expect(note(r, "Pressing plan")).toContain("Rows 2 and 4 inner seams toward the triangle squares and outer seams open; all row joins open");
    expect(note(r, "Step 9")).toContain("their Fabric A corner squares join into one large square framed by Fabric B");
    expect(note(r, "Step 9")).toContain("Pin those four-way intersections");
    expect(note(r, "Block setting — ")).toContain("straight set only");
  });

  it("moves counts and note letters intact when fabrics are reassigned", () => {
    const r = calculateYardage({ ...base, assignments: { background: "H", chevrons: "I", points: "J" } });
    expect(lines(r, "H")).toEqual([[2.5, 72, 5]]);
    expect(lines(r, "I")).toEqual([[2.5, 81, 5], [3, 18, 2]]);
    expect(lines(r, "J")).toEqual([[2.5, 36, 3], [3, 18, 2]]);
    expect(["H", "I", "J"].map(f => inches(r, f))).toEqual([12.5, 18.5, 13.5]);
    expect(r.fabrics.map(f => f.fabric)).toEqual(["H", "I", "J"]);
    expect(note(r, "25 pieces per block")).toContain("8 Fabric H squares, 9 Fabric I squares, 4 Fabric J squares and 2 Fabric I/J starter pairs");
    expect(note(r, "Step 5")).toContain("Row 4, square 4: seam bottom-left to top-right: Fabric J top-left / Fabric I bottom-right.");
    expect(note(r, "Check:")).toContain("the Fabric J half of every triangle square points toward the centre square");
    expect(pieces(r, "I")[1].label).toContain("paired with Fabric J");
    const blockNotes = (r.notes ?? []).filter(n => /^(Georgia|25 pieces|Cutting per block|Strip cutting|Step [1-9]|Check:|Points|Pressing plan)/.test(n));
    expect(blockNotes.length).toBeGreaterThanOrEqual(20);
    for (const n of blockNotes) expect(n).not.toMatch(/Fabric [ABC]\b/);
  });

  it("pools same-size squares into one line when background and points share a fabric", () => {
    const r = calculateYardage({ ...base, assignments: { points: "A" } });
    // 72 + 36 = 108 squares at 2.5" → 7 strips (17.5"), one fewer than 5 + 3 cut separately.
    expect(lines(r, "A")).toEqual([[2.5, 108, 7], [3, 18, 2]]);
    expect(pieces(r, "A")).toHaveLength(2);
    expect(inches(r, "A")).toBe(17.5 + 6);
    expect(req(r, "C")).toBeUndefined();
    expect(lines(r, "B")).toEqual([[2.5, 81, 5], [3, 18, 2]]);
  });

  it("adds sashing with intersections and a border without changing block counts", () => {
    const r = calculateYardage({ ...base, quiltWidth: 40, quiltHeight: 40, sashingWidth: 2, borderWidth: 3 });
    expect(["A", "B", "C"].map(f => inches(r, f))).toEqual([12.5, 18.5, 13.5]);
    expect(lines(r, "A")).toEqual([[2.5, 72, 5]]);
    // Sashing: 12 strips 2.5 × 10.5 (4 per strip → 3) + 4 intersection squares (1 strip) → 4 × 2.5".
    expect(pieces(r, "D").map(p => [p.count, p.w, p.h])).toEqual([[12, 10.5, 2.5], [4, 2.5, 2.5]]);
    expect(inches(r, "D")).toBe(10);
    // Border: 40" quilt → 2 × 34" + 2 × 40" = 148" of 3.5" strip → 4 strips.
    expect(inches(r, "E")).toBe(14);
    expect(note(r, "Step 9")).toContain("12 Fabric D strips");
    expect(note(r, "Step 9")).toContain("4 same-fabric intersection squares");
    expect(note(r, "Step 9")).toContain("do not form");
  });
});

function isRightAngleAt(pts: Pt[], [x, y]: Pt) {
  const others = pts.filter(([px, py]) => px !== x || py !== y);
  if (others.length !== 2) return false;
  const [[ax, ay], [bx, by]] = others;
  return (ax - x) * (bx - x) + (ay - y) * (by - y) === 0;
}
