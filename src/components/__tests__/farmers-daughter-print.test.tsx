import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FarmersDaughterBlock } from "../FarmersDaughterBlock";
import { FarmersDaughterGuide } from "../FarmersDaughterGuide";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { farmersDaughterPlanMap, farmersDaughterPolygons } from "@/lib/farmers-daughter";

describe("Farmer's Daughter print and rendering", () => {
  it("renders all 25 shared polygons with D/E/B fills and no strokes or gutters", () => {
    const { container } = render(<svg><FarmersDaughterBlock size={250} /></svg>);
    expect(container.querySelectorAll("polygon")).toHaveLength(25);
    expect(container.querySelector("[data-farmers-daughter]")).not.toBeNull();
    expect(container.querySelector("line,[stroke]")).toBeNull();
    for (const [role, fabric, count] of [["background","d",13],["points","e",4],["accent","b",8]] as const) {
      const pieces=[...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(count); expect(pieces.every(p=>p.getAttribute("fill")===`var(--fabric-${fabric})`)).toBe(true);
    }
    const expected=farmersDaughterPolygons(250).map(p=>p.points.map(pt=>pt.join(",")).join(" "));
    expect([...container.querySelectorAll("polygon")].map(p=>p.getAttribute("points"))).toEqual(expected);
  });
  it("uses photo fills on every piece without restarting at transformed units", () => {
    const { container } = render(<svg><FarmersDaughterBlock size={250} assignments={{background:"K",points:"A",accent:"C"}} photos={{K:"photo-k",A:"photo-a",C:"photo-c"}} /></svg>);
    for(const [role,f]of[["background","K"],["points","A"],["accent","C"]])expect([...container.querySelectorAll(`[data-role="${role}"]`)].every(p=>p.getAttribute("fill")===`url(#fabric-${f})`)).toBe(true);
    expect(container.querySelector("[transform],[stroke]")).toBeNull();
  });
  it("resolves the print key and excludes inactive sashing and border", () => {
    const {container}=render(<PrintBlockLegend pattern="farmers-daughter" assignments={{background:"K",points:"A",accent:"C"}} hasBorder={false} borderFabric="C" sashingWidth={0}/>);
    expect(container.querySelectorAll("li")).toHaveLength(3);
    expect(container.querySelectorAll('[data-role="points"]')).toHaveLength(4);
    expect(container.textContent).toContain("Fabric K");
  });
  it("prints all diagrams, pressing arrows, three-row units and checkerboard plans",()=>{
    const {container}=render(<FarmersDaughterGuide blockSize={10} assignments={{}} plans={farmersDaughterPlanMap(4,5)} sashed={false}/>);
    expect(container.querySelectorAll("svg")).toHaveLength(3);
    expect(container.querySelectorAll("[data-sewing-line]")).toHaveLength(2);
    expect(container.querySelectorAll("[data-pressing-arrow]")).toHaveLength(6);
    expect(container.querySelectorAll("[data-unit]")).toHaveLength(25);
    expect(container.querySelector('[aria-label="Plan 1 and Plan 2 pressing table"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Checkerboard pressing map"]')!.querySelectorAll("td")).toHaveLength(20);
    expect(container.textContent).toContain('2.5" × 6.5" UNFINISHED');
    expect(container.textContent).toContain('6.5" UNFINISHED square');
    expect(container.textContent).toContain('10.5" UNFINISHED');
    expect(container.textContent).toContain('10 blocks with Plan 1; 10 with Plan 2');
  });
  it("sashed print uses only Plan 1 and no checkerboard",()=>{
    const {container}=render(<FarmersDaughterGuide blockSize={12} assignments={{}} plans={farmersDaughterPlanMap(3,4,true)} sashed/>);
    expect(container.querySelector('[aria-label="Checkerboard pressing map"]')).toBeNull();
    expect(container.textContent).toContain("Plan 1 for every block");
    expect(container.textContent).not.toContain("Plan 2 —");
  });
  it("merged print omits obsolete flip and strip-set steps",()=>{
    const side=render(<FarmersDaughterGuide blockSize={12.5} assignments={{points:"D"}} plans={farmersDaughterPlanMap(3,3)} sashed={false}/>);
    expect(side.container.querySelector('[aria-label="Side-unit diagram: flip squares, sewing lines and pressing arrows"]')).toBeNull();
    const centre=render(<FarmersDaughterGuide blockSize={12.5} assignments={{accent:"D"}} plans={farmersDaughterPlanMap(3,3)} sashed={false}/>);
    expect(centre.container.querySelector('[aria-label="Nine-patch strip-set diagram with pressing arrows"]')).toBeNull();
    const whole=render(<FarmersDaughterGuide blockSize={12.5} assignments={{accent:"D",points:"D"}} plans={farmersDaughterPlanMap(3,3)} sashed={false}/>);
    expect(whole.container.querySelector("svg,table")).toBeNull();
    expect(whole.container.textContent).toContain('one 13" square per block');
  });
});
