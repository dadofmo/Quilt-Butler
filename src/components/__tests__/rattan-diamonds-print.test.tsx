import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { RattanDiamondsBlock } from "../RattanDiamondsBlock";

const ROLES = ["centre", "diamonds", "corners", "weave"] as const;

describe("Rattan Diamonds fabric rendering and print", () => {
  it("resolves all four block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="rattan-diamonds" assignments={{ centre: "D", diamonds: "C", corners: "A", weave: "B" }}
        hasBorder={false} borderFabric="F" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["centre", "d"], ["diamonds", "c"], ["corners", "a"], ["weave", "b"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="rattan-diamonds" assignments={{}} hasBorder borderFabric="F" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(6);
  });

  it("uses the standard A–D fabrics by default", () => {
    const { container } = render(<svg><RattanDiamondsBlock size={240} /></svg>);
    expect(container.querySelector("[data-rattan-diamonds-block]")).not.toBeNull();
    const fills = Object.fromEntries(ROLES.map(role => [role, new Set([...container.querySelectorAll(`[data-role="${role}"]`)].map(p => p.getAttribute("fill")))]));
    expect(fills).toEqual({ centre: new Set(["var(--fabric-a)"]), diamonds: new Set(["var(--fabric-b)"]), corners: new Set(["var(--fabric-c)"]), weave: new Set(["var(--fabric-d)"]) });
  });

  it("paints photo fills on all 25 patches with 5/8/4/8 per role and no seam lines", () => {
    const { container } = render(
      <svg><RattanDiamondsBlock size={240} assignments={{ centre: "H", diamonds: "I", corners: "J", weave: "K" }} photos={{ H: "h", I: "i", J: "j", K: "k" }} /></svg>,
    );
    const expected = { centre: ["H", 5], diamonds: ["I", 8], corners: ["J", 4], weave: ["K", 8] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(25);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });

  it("never draws a visible seam outline: any stroke is the piece's own colour", () => {
    const { container } = render(<svg><RattanDiamondsBlock size={240} /></svg>);
    const pieces = [...container.querySelectorAll("polygon")];
    expect(pieces).toHaveLength(25);
    expect(container.querySelector("line")).toBeNull();
    expect(pieces.every(p => p.getAttribute("stroke") === p.getAttribute("fill"))).toBe(true);
  });
});
