import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PrintBlockLegend } from "../PrintBlockLegend";
import { StringBlock } from "../StringBlock";
import { BlockTurnMap } from "../BlockTurnMap";
import { PatternThumb } from "../PatternThumb";
import { STRING_ROLES } from "@/lib/string-block";

describe("String fabric rendering and print", () => {
  it("lists all nine block fabrics in the print key and skips inactive finishing", () => {
    const { container } = render(<PrintBlockLegend pattern="string-block" assignments={{}} hasBorder={false} borderFabric="K" sashingWidth={0} />);
    expect(container.querySelectorAll("li")).toHaveLength(9);
    expect(container.querySelector("[data-string-block]")).not.toBeNull();
  });

  it("adds active sashing and border to the print key, and pools shared fabrics", () => {
    const full = render(<PrintBlockLegend pattern="string-block" assignments={{}} hasBorder borderFabric="K" sashingWidth={2} />);
    expect(full.container.querySelectorAll("li")).toHaveLength(11);
    const wash = render(<PrintBlockLegend pattern="string-block" assignments={{ highStrip1: "B", highCorner: "A" }} hasBorder={false} borderFabric="K" sashingWidth={0} />);
    expect(wash.container.querySelectorAll("li")).toHaveLength(7);
  });

  it("draws nine flush regions in Fabrics A–I by default, with no strokes or lines", () => {
    const { container } = render(<svg><StringBlock size={200} /></svg>);
    const pieces = [...container.querySelectorAll("polygon")];
    expect(pieces.map(p => p.getAttribute("data-role"))).toEqual([...STRING_ROLES]);
    expect(pieces.map(p => p.getAttribute("fill"))).toEqual("abcdefghi".split("").map(l => `var(--fabric-${l})`));
    expect(container.querySelector("line, [stroke]")).toBeNull();
  });

  it("follows reassigned fabrics and photos", () => {
    const { container } = render(<svg><StringBlock size={200} assignments={{ wideBand: "L", lowCorner: "H" }} photos={{ L: "x" }} /></svg>);
    expect(container.querySelector('[data-role="wideBand"]')?.getAttribute("fill")).toBe("url(#fabric-L)");
    expect(container.querySelector('[data-role="lowCorner"]')?.getAttribute("fill")).toBe("var(--fabric-h)");
  });

  it("keeps the picker thumbnail on the shared A–E colours", () => {
    const { container } = render(<PatternThumb pattern="string-block" />);
    const fills = [...container.querySelectorAll("[data-string-block] polygon")].map(p => p.getAttribute("fill"));
    expect(fills).toEqual(["c", "b", "a", "d", "e", "b", "c", "a", "e"].map(l => `var(--fabric-${l})`));
  });

  it("shows the layout map with an arrow, the turn and row numbers for every block", () => {
    const { container, getByText } = render(<BlockTurnMap turns={[[90, 180, 90], [0, 270, 0]]} cornerFabric="L" />);
    expect(container.querySelectorAll("td")).toHaveLength(6);
    expect([...container.querySelectorAll("th")].map(th => th.textContent)).toEqual(["Row 1", "Row 2"]);
    expect([...container.querySelectorAll("td")].map(td => td.textContent)).toEqual(["↘90°", "↙180°", "↘90°", "↗0°", "↖270°", "↗0°"]);
    expect(getByText(/Fabric L corner/)).toBeTruthy();
    expect(container.querySelector("td")?.getAttribute("aria-label")).toBe("Row 1, block 1: Fabric L bottom-right, turned 90 degrees");
  });
});
