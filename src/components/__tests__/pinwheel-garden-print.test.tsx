import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { PinwheelGardenBlock } from "../PinwheelGardenBlock";

const ROLES = ["background", "pinwheel", "geese", "corners"] as const;

describe("Pinwheel Garden fabric rendering and print", () => {
  it("resolves all four block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="pinwheel-garden" assignments={{ background: "D", pinwheel: "C", geese: "B", corners: "A" }}
        hasBorder={false} borderFabric="F" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["background", "d"], ["pinwheel", "c"], ["geese", "b"], ["corners", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="pinwheel-garden" assignments={{}} hasBorder borderFabric="F" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(6);
  });

  it("uses the standard A–D fabrics by default", () => {
    const { container } = render(<svg><PinwheelGardenBlock size={240} /></svg>);
    const fills = Object.fromEntries(ROLES.map(role => [role, new Set([...container.querySelectorAll(`[data-role="${role}"]`)].map(p => p.getAttribute("fill")))]));
    expect(fills).toEqual({ background: new Set(["var(--fabric-a)"]), pinwheel: new Set(["var(--fabric-b)"]), geese: new Set(["var(--fabric-c)"]), corners: new Set(["var(--fabric-d)"]) });
  });

  it("paints photo fills on all 28 patches with 16/4/4/4 per role and no seam lines", () => {
    const { container } = render(
      <svg><PinwheelGardenBlock size={240} assignments={{ background: "H", pinwheel: "I", geese: "J", corners: "K" }} photos={{ H: "h", I: "i", J: "j", K: "k" }} /></svg>,
    );
    const expected = { background: ["H", 16], pinwheel: ["I", 4], geese: ["J", 4], corners: ["K", 4] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(28);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });
});
