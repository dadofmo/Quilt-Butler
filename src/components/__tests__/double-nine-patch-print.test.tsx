import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { DoubleNinePatchBlock } from "../DoubleNinePatchBlock";

describe("Double Nine Patch fabric rendering and print", () => {
  it("resolves all five independently selected block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="double-nine-patch"
        assignments={{ solid: "E", cornerPrimary: "D", cornerSecondary: "C", centerPrimary: "B", centerSecondary: "A" }}
        hasBorder={false} borderFabric="G" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["solid", "e"], ["cornerPrimary", "d"], ["cornerSecondary", "c"], ["centerPrimary", "b"], ["centerSecondary", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every((p) => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(5);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="double-nine-patch" assignments={{ sashing: "F" }} hasBorder borderFabric="G" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(7);
  });

  it("paints photo fills on every piece of each role", () => {
    const { container } = render(
      <svg><DoubleNinePatchBlock size={200}
        assignments={{ solid: "H", cornerPrimary: "I", cornerSecondary: "J", centerPrimary: "K", centerSecondary: "L" }}
        photos={{ H: "h", I: "i", J: "j", K: "k", L: "l" }} /></svg>,
    );
    for (const [role, fabric, total] of [["solid", "H", 4], ["cornerPrimary", "I", 20], ["cornerSecondary", "J", 16], ["centerPrimary", "K", 5], ["centerSecondary", "L", 4]] as const) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(total);
      expect(pieces.every((p) => p.getAttribute("fill") === `url(#fabric-${fabric})`)).toBe(true);
    }
  });
});
