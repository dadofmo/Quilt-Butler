import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { WyomingValleyBlock } from "../WyomingValleyBlock";

const ROLES = ["background", "darkStar", "starPoints", "innerAccent"] as const;

describe("Wyoming Valley fabric rendering and print", () => {
  it("resolves all four block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="wyoming-valley" assignments={{ background: "D", darkStar: "C", starPoints: "B", innerAccent: "A" }}
        hasBorder={false} borderFabric="F" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["background", "d"], ["darkStar", "c"], ["starPoints", "b"], ["innerAccent", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="wyoming-valley" assignments={{}} hasBorder borderFabric="F" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(6);
  });

  it("paints photo fills on all 68 pieces with 26/16/16/10 per role", () => {
    const { container } = render(
      <svg><WyomingValleyBlock size={240} assignments={{ background: "H", darkStar: "I", starPoints: "J", innerAccent: "K" }} photos={{ H: "h", I: "i", J: "j", K: "k" }} /></svg>,
    );
    const expected = { background: ["H", 26], darkStar: ["I", 16], starPoints: ["J", 16], innerAccent: ["K", 10] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(68);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });
});
