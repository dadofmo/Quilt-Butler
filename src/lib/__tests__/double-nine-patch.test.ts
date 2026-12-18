import { describe, it, expect } from "vitest";
import { DOUBLE_NINE_PATCH_COUNTS, doubleNinePatchCellRole, doubleNinePatchDimensions, doubleNinePatchPolygons, doubleNinePatchRulerFriendly } from "../double-nine-patch";
import { calculateYardage, piecesPerStrip } from "../yardage";
import { getPattern, PATTERNS, PATTERN_META, countBlockFabrics } from "../patterns";
import { thumbnailAssignments } from "../pattern-thumbnail-palette";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern:"double-nine-patch", quiltWidth:36, quiltHeight:36, sizePreset:"custom",
  blockSize:12, fabricWidth:44, borderWidth:0, sashingWidth:0, assignments:{},
  safetyBuffer:false, fabricNames:{}, fabricPhotos:{}, cornerAccentSize:0,
  patchworkFabricCount:3, patchworkGrid:{}, pricePerYard:"", itemPrices:{},
  fabricSource:"yardage", jellyRollStripCount:40, fatQuarterWidth:18, fatQuarterHeight:21,
  fatQuarterTrimMargin:.5, fatQuarterCount:20, alternateBlocks:false, blockLayout:"straight",
  customBlock:null, customBlockB:null, useBlockB:false, customSwapPair:null,
};
type R = ReturnType<typeof calculateYardage>;
const fab=(r:R,f:string)=>r.fabrics.find(x=>x.fabric===f);
const count=(r:R,f:string,label:string)=>(fab(r,f)?.pieces.filter(p=>p.label.startsWith(label))??[]).reduce((s,p)=>s+p.count,0);
const area=(pts:[number,number][])=>Math.abs(pts.reduce((s,[x,y],i)=>{const [nx,ny]=pts[(i+1)%pts.length];return s+x*ny-nx*y;},0))/2;
const inside=(pts:[number,number][],x:number,y:number)=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return x>Math.min(...xs)&&x<Math.max(...xs)&&y>Math.min(...ys)&&y<Math.max(...ys);};

describe("Double Nine Patch reference and construction",()=>{
  it("registers five block fabrics plus optional sashing and border, and keeps Nine Patch first",()=>{
    const p=getPattern("double-nine-patch"); if(!p) throw new Error("missing");
    expect(p.sections.map(s=>[s.id,s.defaultFabric])).toEqual([
      ["solid","A"],["cornerPrimary","B"],["cornerSecondary","C"],["centerPrimary","D"],["centerSecondary","E"],["sashing","F"],["border","G"],
    ]);
    expect(countBlockFabrics(p.sections)).toBe(5);
    expect(PATTERN_META["double-nine-patch"]).toEqual({ skill:"confident", fabricCount:5, techniques:["squares"] });
    expect(p.layouts).toBeUndefined();
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS).toHaveLength(100);
    expect(thumbnailAssignments("double-nine-patch")).toEqual({ solid:"A", cornerPrimary:"B", cornerSecondary:"C", centerPrimary:"D", centerSecondary:"E" });
  });

  it("has no precut designation",()=>{
    expect(getPattern("double-nine-patch")?.precut).toBeUndefined();
    expect(PATTERN_META["double-nine-patch"].precut).toBeUndefined();
  });

  it("matches the reference cell map: large squares on the sides, checkerboard nine-patches, distinct centre",()=>{
    const map=Array.from({length:9},(_,r)=>Array.from({length:9},(_,c)=>{
      const role=doubleNinePatchCellRole(r,c);
      return {solid:"A",cornerPrimary:"B",cornerSecondary:"C",centerPrimary:"D",centerSecondary:"E"}[role];
    }).join(""));
    expect(map).toEqual([
      "BCBAAABCB","CBCAAACBC","BCBAAABCB",
      "AAADEDAAA","AAAEDEAAA","AAADEDAAA",
      "BCBAAABCB","CBCAAACBC","BCBAAABCB",
    ]);
    // Same map reads identically under every quarter turn and mirror.
    for(let r=0;r<9;r++) for(let c=0;c<9;c++){
      expect(doubleNinePatchCellRole(r,c)).toBe(doubleNinePatchCellRole(c,8-r));
      expect(doubleNinePatchCellRole(r,c)).toBe(doubleNinePatchCellRole(r,8-c));
    }
  });

  it("draws 49 pieces with no gaps or overlaps",()=>{
    const polys=doubleNinePatchPolygons(9);
    expect(polys).toHaveLength(49);
    const byRole:Record<string,number>={};
    for(const p of polys) byRole[p.role]=(byRole[p.role]??0)+1;
    expect(byRole).toEqual({...DOUBLE_NINE_PATCH_COUNTS});
    expect(polys.reduce((s,p)=>s+area(p.points),0)).toBeCloseTo(81,10);
    for(let y=.25;y<9;y+=.5) for(let x=.25;x<9;x+=.5){
      const hits=polys.filter(p=>inside(p.points,x,y));
      expect(hits).toHaveLength(1);
      expect(hits[0].role).toBe(doubleNinePatchCellRole(Math.floor(y),Math.floor(x)));
    }
    for(const p of polys.filter(p=>p.role==="solid")) expect(area(p.points)).toBeCloseTo(9,10);
  });

  it.each([
    [9, 1.5, 3.5],
    [12, 4/3+.5, 4.5],
    [15, 5/3+.5, 5.5],
    [18, 2.5, 6.5],
  ])("cuts %s-inch blocks exactly and counts every piece",(block,small,large)=>{
    const d=doubleNinePatchDimensions(block);
    expect(d.smallCut).toBeCloseTo(small,12);
    expect(d.largeCut).toBeCloseTo(large,12);
    // Three sewn small squares equal one large square; three units equal the block.
    expect(d.smallCut*3-1).toBeCloseTo(d.largeCut,12);
    expect(d.unitTrim*3-1).toBeCloseTo(d.blockTrim,12);
    const r=calculateYardage({...base,blockSize:block,quiltWidth:block*3,quiltHeight:block*3});
    expect(count(r,"A","Large setting squares")).toBe(36);
    expect(count(r,"B","Small nine-patch squares")).toBe(180);
    expect(count(r,"C","Small nine-patch squares")).toBe(144);
    expect(count(r,"D","Small nine-patch squares")).toBe(45);
    expect(count(r,"E","Small nine-patch squares")).toBe(36);
    const all=r.fabrics.flatMap(f=>f.pieces).reduce((s,p)=>s+p.count,0);
    expect(all).toBe(49*9);
    for(const f of ["B","C","D","E"]) expect(fab(r,f)?.pieces[0]?.w).toBeCloseTo(small,12);
    expect(fab(r,"A")?.pieces[0]?.w).toBeCloseTo(large,12);
    // Yardage is whole strips: ceil(count / per strip) × cut width.
    for(const [f,n,cut] of [["A",36,large],["B",180,small],["C",144,small],["D",45,small],["E",36,small]] as const)
      expect(fab(r,f)?.totalInches).toBeCloseTo(Math.ceil(n/piecesPerStrip(cut,44))*cut,10);
  });

  it("matches hand-calculated 12-inch yardage on 44-inch fabric",()=>{
    const r=calculateYardage(base);
    // 42.5" usable. A: 4.5" → 9 per strip, 36 → 4 strips = 18". Small 1.8333" → 23 per strip.
    expect(fab(r,"A")?.totalInches).toBeCloseTo(18,10);
    expect(fab(r,"B")?.totalInches).toBeCloseTo(8*(11/6),10);  // 180 → 8 strips
    expect(fab(r,"C")?.totalInches).toBeCloseTo(7*(11/6),10);  // 144 → 7 strips
    expect(fab(r,"D")?.totalInches).toBeCloseTo(2*(11/6),10);  // 45 → 2 strips
    expect(fab(r,"E")?.totalInches).toBeCloseTo(2*(11/6),10);  // 36 → 2 strips
  });

  it("flags cuts that miss eighth-inch ruler lines",()=>{
    expect([9,13.5,18].map(doubleNinePatchRulerFriendly)).toEqual([true,true,true]);
    expect([12,15].map(doubleNinePatchRulerFriendly)).toEqual([false,false]);
    expect((calculateYardage(base).notes ?? []).some(n=>n.startsWith("Ruler tip"))).toBe(true);
    expect((calculateYardage({...base,blockSize:9,quiltWidth:27,quiltHeight:27}).notes ?? []).some(n=>n.startsWith("Ruler tip"))).toBe(false);
  });

  it("writes nesting sewing directions with the requested pressing",()=>{
    const notes=(calculateYardage(base).notes ?? []).join("\n");
    expect(notes).toContain("49 pieces per block: 4 large + 45 small squares");
    expect(notes).toContain("Press Row 1 and Row 3 seams toward the Fabric A square (inward); press Row 2 seams outward toward the Fabric A squares");
    expect(notes).toContain("row 1 = B / C / B, row 2 = C / B / C");
    expect(notes).toContain("row 1 = D / E / D, row 2 = E / D / E");
    expect(notes).toContain('Check 12 1/2" square unfinished');
  });

  it("fits sashing with intersections, honours reassigned fabrics and shares strips for shared fabrics",()=>{
    const r=calculateYardage({...base,quiltWidth:46,quiltHeight:46,sashingWidth:2,borderWidth:3,assignments:{sashing:"G",border:"H"}});
    expect(count(r,"G","Sashing strips")).toBe(12);
    expect(count(r,"G","Sashing intersection")).toBe(4);
    expect(count(r,"A","Large setting squares")).toBe(36);
    const x=calculateYardage({...base,assignments:{solid:"H",cornerPrimary:"I",cornerSecondary:"J",centerPrimary:"K",centerSecondary:"L"}});
    expect(count(x,"H","Large setting squares")).toBe(36);
    expect(count(x,"I","Small")).toBe(180); expect(count(x,"J","Small")).toBe(144);
    expect(count(x,"K","Small")).toBe(45); expect(count(x,"L","Small")).toBe(36);
    // Reference colouring (centre uses the corner fabrics): one combined cut per fabric.
    const same=calculateYardage({...base,assignments:{centerPrimary:"B",centerSecondary:"C"}});
    expect(fab(same,"B")?.pieces).toHaveLength(1);
    expect(count(same,"B","Small")).toBe(225);
    expect(count(same,"C","Small")).toBe(180);
    expect(fab(same,"B")?.totalInches).toBeCloseTo(Math.ceil(225/23)*(11/6),10);
  });
});
