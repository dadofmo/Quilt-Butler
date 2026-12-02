import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { TwinkleLatticeBlock } from "../TwinkleLatticeBlock";

const ROLES = ["cornerAccents", "latticeFrame", "latticeRing", "twinkleCenter"] as const;

describe("Twinkle Lattice fabric rendering and print", () => {
  it("resolves all four block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="twinkle-lattice" assignments={{ cornerAccents: "D", latticeFrame: "C", latticeRing: "B", twinkleCenter: "A" }}
        hasBorder={false} borderFabric="F" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["cornerAccents", "d"], ["latticeFrame", "c"], ["latticeRing", "b"], ["twinkleCenter", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="twinkle-lattice" assignments={{}} hasBorder borderFabric="F" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(6);
  });

  it("paints photo fills on all 32 triangles with 4/12/12/4 per role and no seam lines", () => {
    const { container } = render(
      <svg><TwinkleLatticeBlock size={240} assignments={{ cornerAccents: "H", latticeFrame: "I", latticeRing: "J", twinkleCenter: "K" }} photos={{ H: "h", I: "i", J: "j", K: "k" }} /></svg>,
    );
    const expected = { cornerAccents: ["H", 4], latticeFrame: ["I", 12], latticeRing: ["J", 12], twinkleCenter: ["K", 4] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(32);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });
});
