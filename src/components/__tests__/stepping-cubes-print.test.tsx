import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { SteppingCubesBlock } from "../SteppingCubesBlock";

const ROLES = ["accent", "light", "field", "dark"] as const;

describe("Stepping Cubes fabric rendering and print", () => {
  it("resolves all four block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="stepping-cubes" assignments={{ accent: "D", light: "C", field: "B", dark: "A" }}
        hasBorder={false} borderFabric="F" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["accent", "d"], ["light", "c"], ["field", "b"], ["dark", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="stepping-cubes" assignments={{}} hasBorder borderFabric="F" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(6);
  });

  it("paints photo fills on all 34 patches with 8/12/3/11 per role and no seam lines", () => {
    const { container } = render(
      <svg><SteppingCubesBlock size={240} assignments={{ accent: "H", light: "I", field: "J", dark: "K" }} photos={{ H: "h", I: "i", J: "j", K: "k" }} /></svg>,
    );
    const expected = { accent: ["H", 8], light: ["I", 12], field: ["J", 3], dark: ["K", 11] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(34);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });
});
