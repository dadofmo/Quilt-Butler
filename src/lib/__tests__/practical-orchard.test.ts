import { describe, it, expect } from "vitest";
import { PRACTICAL_ORCHARD_CELLS, practicalOrchardDimensions, practicalOrchardPolygons, practicalOrchardQstPairs } from "../practical-orchard";
import { calculateYardage } from "../yardage";
import { getPattern, PATTERNS, countBlockFabrics } from "../patterns";
import type { PlannerState } from "../planner-store";

const base: PlannerState = {
  pattern:"practical-orchard", quiltWidth:36, quiltHeight:36, sizePreset:"custom",
  blockSize:12, fabricWidth:44, borderWidth:0, sashingWidth:0, assignments:{},
  safetyBuffer:false, fabricNames:{}, fabricPhotos:{}, cornerAccentSize:0,
  patchworkFabricCount:3, patchworkGrid:{}, pricePerYard:"", itemPrices:{},
  fabricSource:"yardage", jellyRollStripCount:40, fatQuarterWidth:18, fatQuarterHeight:21,
  fatQuarterTrimMargin:.5, fatQuarterCount:20, alternateBlocks:false, blockLayout:"straight",
  customBlock:null, customBlockB:null, useBlockB:false, customSwapPair:null,
};
type R = ReturnType<typeof calculateYardage>;
const cuts=(r:R,f:string,label:string)=>r.fabrics.find(x=>x.fabric===f)?.pieces.filter(p=>p.label.startsWith(label))??[];
const count=(r:R,f:string,label:string)=>cuts(r,f,label).reduce((s,p)=>s+p.count,0);
const area=(pts:[number,number][])=>Math.abs(pts.reduce((s,[x,y],i)=>{const [nx,ny]=pts[(i+1)%pts.length];return s+x*ny-nx*y;},0))/2;
const roleAt=(x:number,y:number)=>practicalOrchardPolygons(6).filter(p=>{
  const c=p.points.map(([ax,ay],i)=>{const [bx,by]=p.points[(i+1)%p.points.length];return (bx-ax)*(y-ay)-(by-ay)*(x-ax);});
  return c.every(v=>v>1e-8)||c.every(v=>v< -1e-8);
}).map(p=>p.role);

describe("The Practical Orchard reference and construction",()=>{
  it("registers two block fabrics and keeps Nine Patch first",()=>{
    const p=getPattern("practical-orchard"); if(!p) throw new Error("missing");
    expect(p.name).toBe("The Practical Orchard");
    expect(countBlockFabrics(p.sections)).toBe(2);
    expect(p.sections.map(s=>[s.id,s.defaultFabric])).toEqual([["corners","A"],["edges","B"],["sashing","C"],["border","D"]]);
    expect(PATTERNS[0].id).toBe("nine-patch");
    expect(PATTERNS).toHaveLength(100);
  });
  it("matches the reference: A corners, B edges, hourglass A left/right and B top/bottom",()=>{
    expect(PRACTICAL_ORCHARD_CELLS).toEqual([["corners","edges","corners"],["edges","hourglass","edges"],["corners","edges","corners"]]);
    // 6-unit block, cells of 2.
    for (const [x,y] of [[1,1],[5,1],[1,5],[5,5]]) expect(roleAt(x,y)).toEqual(["corners"]);
    for (const [x,y] of [[3,1],[1,3],[5,3],[3,5]]) expect(roleAt(x,y)).toEqual(["edges"]);
    expect(roleAt(2.3,3)).toEqual(["corners"]); expect(roleAt(3.7,3)).toEqual(["corners"]);
    expect(roleAt(3,2.3)).toEqual(["edges"]); expect(roleAt(3,3.7)).toEqual(["edges"]);
    const areas:Record<string,number>={};
    for(const p of practicalOrchardPolygons(6)) areas[p.role]=(areas[p.role]??0)+area(p.points);
    expect(areas).toEqual({corners:18,edges:18});
    expect(practicalOrchardPolygons(6)).toHaveLength(12);
  });
  it("tiles the block exactly once everywhere and is mirror-symmetric",()=>{
    for(let y=.071;y<6;y+=.293) for(let x=.113;x<6;x+=.311){
      expect(roleAt(x,y)).toHaveLength(1);
      expect(roleAt(x,y)).toEqual(roleAt(6-x,y));
      expect(roleAt(x,y)).toEqual(roleAt(x,6-y));
    }
  });
  it.each([[6,2.5,3.25],[9,3.5,4.25],[12,4.5,5.25],[15,5.5,6.25],[18,6.5,7.25]])("hand-calculated cuts at %s inches",(block,trim,starter)=>{
    const d=practicalOrchardDimensions(block);
    expect(d.unitTrim).toBeCloseTo(trim,12); expect(d.qstStarter).toBe(starter);
    expect(d.unitTrim*3-1).toBeCloseTo(d.blockTrim,12);
  });
  it("rounds an off-eighth hourglass starter UP, never down",()=>{
    const d=practicalOrchardDimensions(10); // 3.3333 + 1.25 = 4.5833 -> 4.625
    expect(d.unitTrim).toBeCloseTo(23/6,12); expect(d.qstStarter).toBe(4.625);
    for (const b of [7,8,10,11,13,14,16]) {
      const x=practicalOrchardDimensions(b);
      expect(x.qstStarter).toBeGreaterThanOrEqual(x.unit+1.25-1e-12);
      expect(x.qstStarter-(x.unit+1.25)).toBeLessThan(.125);
      expect(x.qstStarter*8).toBeCloseTo(Math.round(x.qstStarter*8),12);
    }
  });
  it("one A/B starter pair makes two hourglasses: ceil(N/2) pairs",()=>{
    expect(practicalOrchardQstPairs(1)).toEqual({pairs:1,units:2,spare:1});
    expect(practicalOrchardQstPairs(9)).toEqual({pairs:5,units:10,spare:1});
    expect(practicalOrchardQstPairs(12)).toEqual({pairs:6,units:12,spare:0});
  });
  it("cuts 4 A + 4 B squares per block and ceil(N/2) starter pairs, with 12-inch yardage",()=>{
    const r=calculateYardage(base);
    expect(count(r,"A","Plain squares")).toBe(36); expect(count(r,"B","Plain squares")).toBe(36);
    expect(count(r,"A","Hourglass QST")).toBe(5); expect(count(r,"B","Hourglass QST")).toBe(5);
    expect(cuts(r,"A","Plain squares")[0]?.w).toBe(4.5); expect(cuts(r,"B","Hourglass QST")[0]?.w).toBe(5.25);
    // 9 squares per 42.5" strip -> 4 strips at 4.5" + 1 strip at 5.25".
    for (const f of ["A","B"]) expect(r.fabrics.find(x=>x.fabric===f)?.totalInches).toBeCloseTo(23.25,9);
    const even=calculateYardage({...base,quiltWidth:48,quiltHeight:36}); // 4 × 3 = 12 blocks
    expect(count(even,"A","Hourglass QST")).toBe(6); expect(count(even,"B","Hourglass QST")).toBe(6);
  });
  it("fits sashing with intersections and honours reassigned or shared fabrics",()=>{
    const r=calculateYardage({...base,quiltWidth:46,quiltHeight:46,sashingWidth:2,borderWidth:3});
    expect(count(r,"C","Sashing strips")).toBe(12); expect(count(r,"C","Sashing intersection")).toBe(4);
    expect(r.fabrics.find(x=>x.fabric==="D")?.totalInches).toBeCloseTo(17.5,9);
    const x=calculateYardage({...base,assignments:{corners:"E",edges:"F"}});
    expect(count(x,"E","Plain squares")).toBe(36); expect(count(x,"F","Hourglass QST")).toBe(5);
    const same=calculateYardage({...base,assignments:{corners:"A",edges:"A"}});
    expect(cuts(same,"A","Plain squares")).toHaveLength(1); expect(count(same,"A","Plain squares")).toBe(72);
    expect(count(same,"A","Hourglass QST")).toBe(10);
  });
  it("sewing notes cover stage-1 HSTs, stage-2 hourglass, orientation, row pressing and block size",()=>{
    const notes=(calculateYardage(base).notes ?? []).join("\n");
    expect(notes).toContain("5 Fabric A and 5 Fabric B starter squares at 5.250\"");
    expect(notes).toContain("make 10 for 9 blocks (1 spare)");
    expect(notes).toContain("Do NOT trim them");
    expect(notes).toContain("Fabric A triangles sit on the left and right sides and its Fabric B triangles on the top and bottom");
    expect(notes).toContain("Press rows 1 and 3 toward the Fabric B centre square and row 2 outward");
    expect(notes).toContain("12.5000\" (exactly 12 1/2\" ruler mark) square unfinished");
  });
});
