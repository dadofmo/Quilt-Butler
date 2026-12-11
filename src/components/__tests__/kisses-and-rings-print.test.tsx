import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { KissesAndRingsBlock } from "../KissesAndRingsBlock";

const ROLES = ["ring", "background", "kiss"] as const;

describe("Kisses and Rings fabric rendering and print", () => {
  it("resolves all three block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="kisses-and-rings" assignments={{ ring: "C", background: "A", kiss: "B" }}
        hasBorder={false} borderFabric="E" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["ring", "c"], ["background", "a"], ["kiss", "b"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(3);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="kisses-and-rings" assignments={{}} hasBorder borderFabric="E" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(5);
  });

  it("uses the standard A–C fabrics by default", () => {
    const { container } = render(<svg><KissesAndRingsBlock size={240} /></svg>);
    expect(container.querySelector("[data-kisses-and-rings-block]")).not.toBeNull();
    const fills = Object.fromEntries(ROLES.map(role => [role, new Set([...container.querySelectorAll(`[data-role="${role}"]`)].map(p => p.getAttribute("fill")))]));
    expect(fills).toEqual({ ring: new Set(["var(--fabric-a)"]), background: new Set(["var(--fabric-b)"]), kiss: new Set(["var(--fabric-c)"]) });
  });

  it("paints photo fills on all 29 patches with 4/12/13 per role and no seam lines", () => {
    const { container } = render(
      <svg><KissesAndRingsBlock size={240} assignments={{ ring: "H", background: "I", kiss: "J" }} photos={{ H: "h", I: "i", J: "j" }} /></svg>,
    );
    const expected = { ring: ["H", 4], background: ["I", 12], kiss: ["J", 13] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(29);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });
  it("never draws a visible seam outline: any stroke is the piece's own colour", () => {
    const { container } = render(<svg><KissesAndRingsBlock size={240} /></svg>);
    const pieces = [...container.querySelectorAll("polygon")];
    expect(pieces).toHaveLength(29);
    expect(container.querySelector("line")).toBeNull();
    expect(pieces.every(p => p.getAttribute("stroke") === p.getAttribute("fill"))).toBe(true);
  });
});
