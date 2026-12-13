import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { GeorgiaBlock } from "../GeorgiaBlock";

const ROLES = ["background", "chevrons", "points"] as const;

describe("Georgia fabric rendering and print", () => {
  it("resolves all three block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="georgia" assignments={{ background: "C", chevrons: "A", points: "B" }}
        hasBorder={false} borderFabric="E" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["background", "c"], ["chevrons", "a"], ["points", "b"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(3);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="georgia" assignments={{}} hasBorder borderFabric="E" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(5);
  });

  it("uses the standard A–C fabrics by default", () => {
    const { container } = render(<svg><GeorgiaBlock size={250} /></svg>);
    expect(container.querySelector("[data-georgia-block]")).not.toBeNull();
    const fills = Object.fromEntries(ROLES.map(role => [role, new Set([...container.querySelectorAll(`[data-role="${role}"]`)].map(p => p.getAttribute("fill")))]));
    expect(fills).toEqual({ background: new Set(["var(--fabric-a)"]), chevrons: new Set(["var(--fabric-b)"]), points: new Set(["var(--fabric-c)"]) });
  });

  it("paints photo fills on all 29 shapes (21 squares + 8 triangles) with 8/13/8 per role and no seam lines", () => {
    const { container } = render(
      <svg><GeorgiaBlock size={250} assignments={{ background: "H", chevrons: "I", points: "J" }} photos={{ H: "h", I: "i", J: "j" }} /></svg>,
    );
    const expected = { background: ["H", 8], chevrons: ["I", 13], points: ["J", 8] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(29);
    expect(container.querySelectorAll('[data-kind="hst"]')).toHaveLength(8);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });

  it("never draws a visible seam outline: any stroke is the piece's own colour", () => {
    const { container } = render(<svg><GeorgiaBlock size={250} /></svg>);
    const pieces = [...container.querySelectorAll("polygon")];
    expect(pieces).toHaveLength(29);
    expect(container.querySelector("line")).toBeNull();
    expect(pieces.every(p => p.getAttribute("stroke") === p.getAttribute("fill"))).toBe(true);
  });

  it("puts the Fabric C half of each triangle square on the side facing the centre", () => {
    const { container } = render(<svg><GeorgiaBlock size={250} /></svg>);
    const centroid = (el: Element) => { const pts = el.getAttribute("points")!.split(" ").map(p => p.split(",").map(Number)); return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]; };
    const dist = (el: Element) => { const [x, y] = centroid(el); return Math.hypot(x - 125, y - 125); };
    for (const [row, col] of [[2, 2], [2, 4], [4, 2], [4, 4]]) {
      const halves = [...container.querySelectorAll(`[data-kind="hst"][data-row="${row}"][data-col="${col}"]`)];
      expect(halves).toHaveLength(2);
      const c = halves.find(h => h.getAttribute("data-role") === "points")!, b = halves.find(h => h.getAttribute("data-role") === "chevrons")!;
      expect(dist(c)).toBeLessThan(dist(b));
    }
  });
});
