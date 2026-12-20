import { describe, expect, it } from "vitest";
import { FARMERS_DAUGHTER_CELLS as CELLS, FARMERS_DAUGHTER_EDGE_SAMPLES, FARMERS_DAUGHTER_LETTER as LETTER, FARMERS_DAUGHTER_TOP_UNIT, farmersDaughterPolygons, farmersDaughterDimensions, farmersDaughterRulerFriendly, farmersDaughterRulerTip, farmersDaughterMerge, farmersDaughterCutPieces, farmersDaughterPieceCount, farmersDaughterStripSets, farmersDaughterPlanAt, farmersDaughterPlanMap, farmersDaughterPlanCounts, farmersDaughterSeams, farmersDaughterEdgeSeams, farmersDaughterSideDiagram } from "../farmers-daughter";
import { PATTERNS, getPattern, getEffectiveBorderDefault } from "../patterns";
import { EMPTY_FILTERS, filterPatterns } from "../pattern-filters";
import { thumbnailAssignments } from "../pattern-thumbnail-palette";
import { calculateYardage, usableFabricWidth } from "../yardage";
import { rotationFor } from "../block-layouts";
import type { PlannerState } from "../planner-store";
const base: PlannerState = { pattern: "farmers-daughter", quiltWidth: 40, quiltHeight: 50, sizePreset: "custom", blockSize: 10, fabricWidth: 44, borderWidth: 0, sashingWidth: 0, assignments: {}, safetyBuffer: false, fabricNames: {}, fabricPhotos: {}, cornerAccentSize: 0, patchworkFabricCount: 3, patchworkGrid: {}, pricePerYard: "", itemPrices: {}, fabricSource: "yardage", jellyRollStripCount: 40, fatQuarterWidth: 18, fatQuarterHeight: 21, fatQuarterTrimMargin: .5, fatQuarterCount: 20, alternateBlocks: false, customBlock: null, customBlockB: null, useBlockB: false, customSwapPair: null, blockLayout: "straight" };
const calc = (block: number, across: number, down: number, extra: Partial<PlannerState> = {}) => calculateYardage({ ...base, blockSize: block, quiltWidth: block * across, quiltHeight: block * down, ...extra });
type R = ReturnType<typeof calculateYardage>;
const req = (r: R, f: string) => r.fabrics.find(x => x.fabric === f)!;
const inches = (r: R, f: string) => req(r, f).totalInches;
const strips = (r: R, f: string) => req(r, f).strips.reduce((n, g) => n + g.count, 0);
const notes = (r: R) => r.notes!.join("\n");
type Pt = [number, number];
const area = (pts: readonly Pt[]) => Math.abs(pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y; }, 0)) / 2;
const inside = (pts: readonly Pt[], x: number, y: number) => {
  const cross = pts.map(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); });
  return cross.every(v => v > 1e-9) || cross.every(v => v < -1e-9);
};
const polys = farmersDaughterPolygons(5);
const at = (x: number, y: number) => polys.filter(p => inside(p.points, x, y)).map(p => LETTER[p.role]).join("");
const cellAt = (x: number, y: number) => {
  const cell = CELLS[Math.floor(y)][Math.floor(x)], dx = x % 1, dy = y % 1;
  if (cell.kind === "square") return LETTER[cell.role];
  return cell.seam === "\\" ? LETTER[dx > dy ? cell.tr : cell.bl] : LETTER[dx + dy < 1 ? cell.tl : cell.br];
};
const REFERENCE = [ ["GGGG", "PPLL", "PPPP", "PLLP", "GGGG"], ["LLPP", "LLLL", "GGGG", "LLLL", "LPPL"], ["PPPP", "GGGG", "LLLL", "GGGG", "PPPP"], ["PLLP", "LLLL", "GGGG", "LLLL", "PPLL"], ["GGGG", "LPPL", "PPPP", "LLPP", "GGGG"] ];
const samplePoints: Pt[] = [];
let seed = 731992; const random = () => { seed = (Math.imul(1664525, seed) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
while (samplePoints.length < 20000) {
  const x = random() * 5, y = random() * 5, dx = x % 1, dy = y % 1;
  if (Math.min(dx, dy, 1 - dx, 1 - dy, Math.abs(dx - dy), Math.abs(dx + dy - 1)) < 1e-4) continue;
  samplePoints.push([x, y]);
}
const dimensions = [
  [7.5, 1.5, 2, 5, 8, 21, 1.25, true],
  [10, 2, 2.5, 6.5, 10.5, 16, 1.75, true],
  [12, 2.4, 2.9, 7.7, 12.5, 14, 2.125, false],
  [12.5, 2.5, 3, 8, 13, 14, 2.25, true],
  [15, 3, 3.5, 9.5, 15.5, 12, 2.75, true],
] as const;
describe("Farmer's Daughter", () => {
  it("registers pattern 100 second after Nine Patch with locked defaults, metadata and straight set", () => {
    const p = getPattern("farmers-daughter")!;
    expect(PATTERNS).toHaveLength(100); expect(PATTERNS[0].id).toBe("nine-patch"); expect(PATTERNS[1]).toBe(p);
    expect(p.name).toBe("Farmer's Daughter"); expect(p.layouts).toEqual(["straight"]);
    expect(p.sections.map(s => [s.id, s.defaultFabric])).toEqual([["background", "D"], ["points", "E"], ["accent", "B"], ["sashing", "A"], ["border", "C"]]);
    expect(p.skill).toBe("confident"); expect(p.fabricCount).toBe(3); expect(p.techniques).toEqual(["squares", "flip", "strips"]); expect(p.families).toEqual(["star", "ninepatch"]);
    expect(thumbnailAssignments(p.id)).toEqual({ background: "D", points: "E", accent: "B" });
    expect(getEffectiveBorderDefault(p, false, false)).toBe("C"); expect(getEffectiveBorderDefault(p, true, false)).toBe("C");
    expect(filterPatterns([p], { ...EMPTY_FILTERS, features: ["no-triangles"] })).toHaveLength(0);
    for (const t of ["flip", "strips"] as const) expect(filterPatterns([p], { ...EMPTY_FILTERS, techniques: [t] })).toEqual([p]);
    for (const layout of ["straight", "alternating", "diamonds"] as const) expect(rotationFor(p.id, layout, 1, 2, 4, 5)).toBe(0);
  });
  it("matches the measured reference table at all four edge samples in all 25 cells", () => {
    expect(FARMERS_DAUGHTER_EDGE_SAMPLES).toEqual(REFERENCE);
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
      const samples = [[.5, .15], [.85, .5], [.5, .85], [.15, .5]];
      expect(samples.map(([x, y]) => at(col + x, row + y)).join("")).toBe(REFERENCE[row][col]);
      expect(samples.map(([x, y]) => cellAt(col + x, row + y)).join("")).toBe(REFERENCE[row][col]);
    }
  });
  it("tiles with exactly 25 polygons, zero gaps or overlaps at 20,000 independent sample points", () => {
    expect(polys).toHaveLength(25);
    for (const [x, y] of samplePoints) expect(at(x, y)).toBe(cellAt(x, y));
    expect(area(polys.find(p => p.kind === "starPoint")!.points)).toBe(2);
    for (const [role, expected] of [["accent", 8], ["points", 8], ["background", 9]] as const) expect(polys.filter(p => p.role === role).reduce((a, p) => a + area(p.points), 0)).toBe(expected);
  });
  it("has all eight square symmetries in fabric", () => {
    for (const [x, y] of samplePoints.slice(0, 3000)) for (const [a, b] of [[x, y], [5-y, x], [5-x, 5-y], [y, 5-x], [5-x, y], [x, 5-y], [y, x], [5-y, 5-x]]) expect(at(a, b)).toBe(at(x, y));
  });
  it("uses identical top-side pieces quarter turned into the four sides", () => {
    for (let turn = 0; turn < 4; turn++) for (const p of FARMERS_DAUGHTER_TOP_UNIT) {
      let points = p.points; for (let t = 0; t < turn; t++) points = points.map(([x, y]) => [5-y, x]);
      expect(polys.some(q => q.kind === p.kind && q.role === p.role && JSON.stringify(q.points) === JSON.stringify(points))).toBe(true);
    }
    expect(farmersDaughterSideDiagram().sewingLines).toEqual([[[1,0],[2,1]], [[4,0],[3,1]]]);
  });
  it.each(dimensions)("uses exact dimensions and ruler guidance at %s inches", (size, unit, cut, barLength, blockTrim, k, bonus, friendly) => {
    const d = farmersDaughterDimensions(size);
    expect(d.unit).toBeCloseTo(unit, 12); expect(d.cut).toBeCloseTo(cut, 12); expect(d.barLength).toBeCloseTo(barLength, 12); expect(d.blockTrim).toBe(blockTrim); expect(d.setSegments).toBe(k); expect(d.bonusHstTrim).toBe(bonus);
    expect(farmersDaughterRulerFriendly(size)).toBe(friendly);
    if (friendly) expect(farmersDaughterRulerTip(size)).toBeUndefined(); else expect(farmersDaughterRulerTip(size)).toContain('2.9" squares');
  });
  it("takes segment capacity from usable fabric width with half an inch for squaring up", () => {
    expect(farmersDaughterDimensions(12.5, 54).setSegments).toBe(Math.floor((usableFabricWidth(54) - .5) / 3));
  });
  it.each([0, -1, Infinity, NaN])("rejects invalid block size %s", size => expect(() => farmersDaughterDimensions(size)).toThrow());
  it.each([
    [{ background: "D", points: "E", accent: "B" }, "none", 25],
    [{ background: "D", points: "E", accent: "D" }, "centre", 17],
    [{ background: "D", points: "D", accent: "B" }, "sideUnit", 17],
    [{ background: "D", points: "B", accent: "B" }, "none", 25],
    [{ background: "D", points: "D", accent: "D" }, "whole", 1],
  ] as const)("merges %j only as straight-seam rectangles", (f, model, count) => {
    expect(farmersDaughterMerge(f)).toBe(model); expect(farmersDaughterPieceCount(model)).toBe(count);
    for (const size of [7.5, 10, 12, 12.5, 15]) expect(farmersDaughterCutPieces(model).reduce((a, p) => a + p.area * p.perBlock * (size / 5) ** 2, 0)).toBeCloseTo(size ** 2, 10);
    if (model === "centre" || model === "whole") expect(farmersDaughterCutPieces(model).some(p => p.stripSet)).toBe(false);
  });
  it.each([
    [10,4,5,[10,16,14],[25,40,35], [16,16,8], [16,4],20.5,10.5],
    [12.5,3,3,[6,9,8],[18,27,24], [14,4], [9],12.5,27.5],
    [12,3,4,[7,12,10],[20.3,34.8,29], [14,10], [12],29.5,35.3],
  ])("matches hand-calculated quilt at %s inches, including partial sets and remnant pooling", (size: number, across: number, down: number, stripCounts: number[], inchCounts: number[], s1: number[], s2: number[], last1: number, last2: number) => {
    const r = calc(size, across, down), set = farmersDaughterStripSets(across * down, size);
    ["B", "D", "E"].forEach((f, i) => { expect(strips(r, f)).toBe(stripCounts[i]); expect(inches(r, f)).toBeCloseTo(inchCounts[i], 10); });
    expect(set.set1.perSet).toEqual(s1); expect(set.set2.perSet).toEqual(s2); expect(set.set1.lastLength).toBeCloseTo(last1, 10); expect(set.set2.lastLength).toBeCloseTo(last2, 10);
    expect(notes(r)).toContain(`${last1}" long`); expect(notes(r)).toContain(`${last2}" long`);
    expect(req(r, "B").pieces.filter(p => p.label === "Corner squares").reduce((n,p) => n+p.count,0)).toBe(4*across*down);
    expect(req(r, "D").pieces.filter(p => p.label === "Flip-corner squares").reduce((n,p) => n+p.count,0)).toBe(8*across*down);
    expect(req(r, "E").pieces[0].count).toBe(4*across*down);
  });
  it.each([
    [{ accent: "D" }, [["D",10,40],["E",8,24]], "centre"],
    [{ points: "D" }, [["B",6,18],["D",11,33]], "sideUnit"],
    [{ points: "B" }, [["B",13,39],["D",9,27]], "none"],
    [{ points: "D", accent: "D" }, [["D",3,39]], "whole"],
  ] as const)("matches shared-fabric yardage %j", (assignments, expected, merge) => {
    const r = calc(12.5,3,3,{ assignments });
    for (const [f,c,i] of expected) { expect(strips(r,f)).toBe(c); expect(inches(r,f)).toBe(i); }
    if (merge === "centre" || merge === "whole") expect(r.fabrics.flatMap(f => f.pieces).some(p => p.label.startsWith("Strip set"))).toBe(false);
    if (merge === "sideUnit") expect(r.fabrics.flatMap(f => f.pieces).some(p => p.label.includes("Flip-corner"))).toBe(false);
  });
  it("moves all counts intact to reassigned fabrics, including sewing letters", () => {
    const r = calc(10,4,5,{ assignments: { background: "K", points: "A", accent: "C" } });
    for (const [f,c,i] of [["C",10,25],["K",16,40],["A",14,35]] as const) { expect(strips(r,f)).toBe(c); expect(inches(r,f)).toBe(i); }
    expect(notes(r)).toContain("4 Fabric A star-point");
    expect(notes(r)).toContain("160 Fabric K flip-corner");
    expect(notes(r)).toContain("Fabric C, the centre strip");
    expect(notes(r)).toContain('Fabric K/A triangle squares');
    expect(notes(r)).not.toMatch(/Fabric [BDE]\b/);
  });
  it("keeps block cuts identical with sashing and border and uses Plan 1 only", () => {
    const normal = calc(12,3,4), sashed = calc(12,3,4,{ quiltWidth:46,quiltHeight:60,sashingWidth:2,borderWidth:3 });
    for (const f of ["B","D","E"]) { expect(req(sashed,f)).toEqual(req(normal,f)); }
    expect(sashed.pressPlanMap).toEqual(Array.from({length:4},()=>[1,1,1]));
    expect(notes(sashed)).toContain("press all 12 blocks"); expect(notes(sashed)).not.toContain("Pressing plan counts:");
    expect(req(sashed,"A").pieces.map(p=>p.count)).toEqual([17,6]);
  });
  it("counts oversized merged centre and whole squares lengthwise without silently claiming they fit", () => {
    const centre = calc(75,1,1,{ assignments:{accent:"D"} }), whole = calc(50,1,1,{assignments:{accent:"D",points:"D"}});
    expect(inches(centre,"D")).toBe(138.5); // centre 45.5 + twelve 15.5 squares in six strips
    expect(notes(centre)).toContain('larger than the 42.5" usable width');
    expect(req(whole,"D").strips[0]).toMatchObject({count:1,stripWidth:50.5}); expect(inches(whole,"D")).toBe(50.5);
    expect(notes(whole)).toContain("one square per length of fabric"); expect(notes(whole)).toContain("needs fabric at least that wide");
  });
  it("states all sewing checks, bonus option, match points, strip-set pressing, three rows and edge-to-edge lattice", () => {
    const n = notes(calc(10,4,5));
    for (const text of ['25 pieces per block:', 'Strip set 1', '20.5" long', '10.5" long', 'toward Fabric B, the centre strip', 'toward Fabric B, the outer strips', 'lines splay outward like a V', 'INNER edge', 'toward the corner triangle', 'Trim them to 1.75"', 'three rows', 'Match points:', '10.5000"', '6.5000"', 'UNFINISHED', '10 blocks with Plan 1 and 10 blocks with Plan 2', 'long hexagons', 'straight set only']) expect(n).toContain(text);
    expect(n).not.toContain("Ruler tip:"); expect(notes(calc(12,3,4))).toContain('Ruler tip: a 12" block gives 2.9" squares');
  });
  it("presses every block-edge seam in the locked directions and the second plan opposite", () => {
    const one=farmersDaughterEdgeSeams(1),two=farmersDaughterEdgeSeams(2);
    expect(one.top).toEqual([{at:1,press:"right"},{at:4,press:"left"}]); expect(one.bottom).toEqual(one.top);
    expect(one.left).toEqual([{at:1,press:"down"},{at:4,press:"up"}]); expect(one.right).toEqual(one.left);
    const opposite={right:"left",left:"right",up:"down",down:"up"};
    for (const edge of ["top","bottom","left","right"] as const) expect(two[edge]).toEqual(one[edge].map(s=>({...s,press:opposite[s.press]})));
    for (const plan of [1,2] as const) {
      const s=farmersDaughterSeams(plan); expect(s.middleRow).toEqual(s.outerRows.map(a=>({...a,press:opposite[a.press]})));
    }
  });
  it.each([[4,5],[3,3],[3,4],[4,4],[1,5]])("nests every neighbour of the %s by %s checkerboard", (across,down) => {
    const map=farmersDaughterPlanMap(across,down),opposite={right:"left",left:"right",up:"down",down:"up"};
    for(let r=0;r<down;r++)for(let c=0;c<across;c++) {
      const here=farmersDaughterEdgeSeams(map[r][c]);
      if(c+1<across)expect(farmersDaughterEdgeSeams(map[r][c+1]).left).toEqual(here.right.map(s=>({...s,press:opposite[s.press]})));
      if(r+1<down)expect(farmersDaughterEdgeSeams(map[r+1][c]).top).toEqual(here.bottom.map(s=>({...s,press:opposite[s.press]})));
    }
    expect(farmersDaughterPlanCounts(across,down)).toEqual({plan1:Math.ceil(across*down/2),plan2:Math.floor(across*down/2)});
    expect(farmersDaughterPlanCounts(across,down,true)).toEqual({plan1:across*down,plan2:0}); expect(farmersDaughterPlanAt(1,0,true)).toBe(1);
  });
});
