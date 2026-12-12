import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { DiamondWeaveBlock } from "../DiamondWeaveBlock";

const ROLES = ["background", "primaryRibbon", "secondaryRibbon", "accentPoints"] as const;

describe("Lantern Weave fabric rendering and print", () => {
  it("resolves all four block roles in print and skips inactive finishing", () => {
    const { container } = render(
      <PrintBlockLegend pattern="diamond-weave" assignments={{ background: "D", primaryRibbon: "C", secondaryRibbon: "B", accentPoints: "A" }}
        hasBorder={false} borderFabric="F" sashingWidth={0} />,
    );
    for (const [role, fabric] of [["background", "d"], ["primaryRibbon", "c"], ["secondaryRibbon", "b"], ["accentPoints", "a"]]) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces.length).toBeGreaterThan(0);
      expect(pieces.every(p => p.getAttribute("fill") === `var(--fabric-${fabric})`)).toBe(true);
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("includes active sashing and border in the print key", () => {
    const { container } = render(
      <PrintBlockLegend pattern="diamond-weave" assignments={{}} hasBorder borderFabric="F" sashingWidth={2} />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(6);
  });

  it("paints photo fills on all 64 pieces with 24/16/16/8 per role and no seam lines", () => {
    const { container } = render(
      <svg><DiamondWeaveBlock size={240} assignments={{ background: "H", primaryRibbon: "I", secondaryRibbon: "J", accentPoints: "K" }} photos={{ H: "h", I: "i", J: "j", K: "k" }} /></svg>,
    );
    const expected = { background: ["H", 24], primaryRibbon: ["I", 16], secondaryRibbon: ["J", 16], accentPoints: ["K", 8] } as const;
    for (const role of ROLES) {
      const pieces = [...container.querySelectorAll(`[data-role="${role}"]`)];
      expect(pieces).toHaveLength(expected[role][1]);
      expect(pieces.every(p => p.getAttribute("fill") === `url(#fabric-${expected[role][0]})`)).toBe(true);
    }
    expect(container.querySelectorAll("polygon")).toHaveLength(64);
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });
});
