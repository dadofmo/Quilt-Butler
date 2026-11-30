import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { PracticalOrchardBlock } from "../PracticalOrchardBlock";

describe("The Practical Orchard fabric rendering and print", () => {
  it("resolves both block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="practical-orchard" assignments={{ corners: "B", edges: "A" }}
        hasBorder={false} borderFabric="D" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["corners", "b"], ["edges", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every((p) => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(2);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="practical-orchard" assignments={{ sashing: "C" }} hasBorder borderFabric="D" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("paints photo fills on every square and hourglass triangle", () => {
    const { container } = render(
      <svg><PracticalOrchardBlock size={200} assignments={{ corners: "H", edges: "I" }} photos={{ H: "h", I: "i" }} /></svg>,
    );
    for (const [role, fabric] of [["corners", "H"], ["edges", "I"]] as const) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(6); // 4 squares + 2 hourglass triangles
      expect(pieces.filter((p) => p.getAttribute("data-unit") === "hourglass")).toHaveLength(2);
      expect(pieces.every((p) => p.getAttribute("fill") === `url(#fabric-${fabric})`)).toBe(true);
    }
  });
});
