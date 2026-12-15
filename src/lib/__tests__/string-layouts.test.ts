import { describe, it, expect } from "vitest";
import { LAYOUT_HINTS, LAYOUT_LABELS, TURN_CORNER, layoutAssemblyNote, layoutTurnMap, rotationFor } from "../block-layouts";
import { STRING_ROLES, stringRoleAtTurned } from "../string-block";
import { calculateYardage } from "../yardage";
import { getPattern } from "../patterns";
import type { BlockLayout, PlannerState } from "../planner-store";

const LAYOUTS: BlockLayout[] = ["straight", "diamonds", "diamonds-reversed", "chevron-rows", "chevron-columns", "crossroads", "concentric-diamonds"];
const map = (layout: BlockLayout, across = 4, down = 4) => layoutTurnMap("string-block", layout, across, down);
const FRACTIONS = [0.05, 0.15, 0.25, 0.40, 0.50, 0.60, 0.75, 0.90, 0.97];
const e = 0.004;
/** Role at a quilt point (block units), reading the turned block that owns it. */
const roleAt = (turns: number[][], x: number, y: number) => {
  const col = Math.floor(x), row = Math.floor(y);
  return stringRoleAtTurned(x - col, y - row, 1, turns[row][col]);
};
const base: PlannerState = {
  pattern: "string-block", quiltWidth: 40, quiltHeight: 40, sizePreset: "custom",
  blockSize: 10, fabricWidth: 44, borderWidth: 0, sashingWidth: 0, assignments: {},
  safetyBuffer: false, fabricNames: {}, fabricPhotos: {}, cornerAccentSize: 0,
  patchworkFabricCount: 3, patchworkGrid: {}, pricePerYard: "", itemPrices: {},
  fabricSource: "yardage", jellyRollStripCount: 40, fatQuarterWidth: 18, fatQuarterHeight: 21,
  fatQuarterTrimMargin: .5, fatQuarterCount: 20, alternateBlocks: false, blockLayout: "straight",
  customBlock: null, customBlockB: null, useBlockB: false, customSwapPair: null,
};

describe("String block-turning layouts", () => {
  it("labels and hints all six new settings", () => {
    expect(LAYOUTS.map(l => LAYOUT_LABELS[l])).toEqual(["Straight set", "Diamonds", "Diamonds, reversed", "Chevrons (rows)", "Chevrons (columns)", "Crossroads (X)", "Big diamond (barn raising)"]);
    for (const l of LAYOUTS) expect(LAYOUT_HINTS[l].length).toBeGreaterThan(20);
    expect(LAYOUT_HINTS["concentric-diamonds"]).toContain("even number of rows and columns");
  });

  it("turns the top-right corner clockwise: top-right, bottom-right, bottom-left, top-left", () => {
    const corner = (deg: number) => ([[1 - e, e, "top-right"], [1 - e, 1 - e, "bottom-right"], [e, 1 - e, "bottom-left"], [e, e, "top-left"]] as const)
      .filter(([x, y]) => stringRoleAtTurned(x, y, 1, deg) === "highCorner").map(c => c[2]);
    for (const deg of [0, 90, 180, 270]) expect(corner(deg)).toEqual([TURN_CORNER[deg].name]);
    expect([0, 90, 180, 270].map(d => TURN_CORNER[d].arrow).join("")).toBe("↗↘↙↖");
  });

  it("gives the exact 4 × 4 rotation matrix for every layout", () => {
    expect(map("straight")).toEqual(Array(4).fill([0, 0, 0, 0]));
    expect(map("diamonds")).toEqual([[90, 180, 90, 180], [0, 270, 0, 270], [90, 180, 90, 180], [0, 270, 0, 270]]);
    expect(map("diamonds-reversed")).toEqual([[270, 0, 270, 0], [180, 90, 180, 90], [270, 0, 270, 0], [180, 90, 180, 90]]);
    expect(map("chevron-rows")).toEqual([[0, 0, 0, 0], [90, 90, 90, 90], [0, 0, 0, 0], [90, 90, 90, 90]]);
    expect(map("chevron-columns")).toEqual(Array(4).fill([0, 270, 0, 270]));
    expect(map("crossroads")).toEqual([[0, 270, 0, 270], [90, 180, 90, 180], [0, 270, 0, 270], [90, 180, 90, 180]]);
    expect(map("concentric-diamonds")).toEqual([[90, 90, 180, 180], [90, 90, 180, 180], [0, 0, 270, 270], [0, 0, 270, 270]]);
  });

  it("follows the quadrant rule on a 5-across by 4-down big diamond", () => {
    // left = col < 2.5 → columns 0–2; top = row < 2 → rows 0–1.
    expect(map("concentric-diamonds", 5, 4)).toEqual([
      [90, 90, 90, 180, 180], [90, 90, 90, 180, 180], [0, 0, 0, 270, 270], [0, 0, 0, 270, 270],
    ]);
  });

  it("Diamonds: Fabric I meets at (1,1), (1,3), (3,1), (3,3) and Fabric A at (2,2); reversed is the opposite", () => {
    const around = (turns: number[][], x: number, y: number) =>
      [[-e, -e], [e, -e], [-e, e], [e, e]].map(([dx, dy]) => roleAt(turns, x + dx, y + dy));
    const d = map("diamonds"), rev = map("diamonds-reversed");
    for (const [x, y] of [[1, 1], [1, 3], [3, 1], [3, 3]]) {
      expect(around(d, x, y)).toEqual(Array(4).fill("highCorner"));
      expect(around(rev, x, y)).toEqual(Array(4).fill("lowCorner"));
    }
    expect(around(d, 2, 2)).toEqual(Array(4).fill("lowCorner"));
    expect(around(rev, 2, 2)).toEqual(Array(4).fill("highCorner"));
  });

  it("Crossroads: the centre diagonals of each 2 × 2 group meet at its centre", () => {
    const turns = map("crossroads");
    // The wide band and top strip 1 meet on the centre diagonal; both touch the group centre in all four blocks.
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const seen = new Set([[0.02, 0.05], [0.05, 0.02]].map(([a, b]) => roleAt(turns, 1 + dx * a, 1 + dy * b)));
      expect(seen).toEqual(new Set(["wideBand", "highStrip1"]));
    }
    // The Fabric I sides meet at the top and bottom of the group, like an hourglass.
    expect([roleAt(turns, 1 - e, e), roleAt(turns, 1 + e, e), roleAt(turns, 1 - e, 2 - e), roleAt(turns, 1 + e, 2 - e)]).toEqual(Array(4).fill("highCorner"));
  });

  it("neighbours with different turns are mirror images, so every strip seam meets across the shared edge", () => {
    const grids: [BlockLayout, number, number][] = [...LAYOUTS.map(l => [l, 4, 4] as [BlockLayout, number, number]), ["concentric-diamonds", 5, 4], ["concentric-diamonds", 6, 6]];
    let mirrored = 0;
    for (const [layout, across, down] of grids) {
      const turns = map(layout, across, down);
      for (let r = 0; r < down; r++) for (let c = 0; c < across; c++) {
        if (c + 1 < across && turns[r][c] !== turns[r][c + 1]) {
          mirrored++;
          expect(FRACTIONS.map(t => roleAt(turns, c + 1 - e, r + t)), `${layout} ${r},${c} right`).toEqual(FRACTIONS.map(t => roleAt(turns, c + 1 + e, r + t)));
        }
        if (r + 1 < down && turns[r][c] !== turns[r + 1][c]) {
          mirrored++;
          expect(FRACTIONS.map(t => roleAt(turns, c + t, r + 1 - e)), `${layout} ${r},${c} below`).toEqual(FRACTIONS.map(t => roleAt(turns, c + t, r + 1 + e)));
        }
      }
    }
    expect(mirrored).toBeGreaterThan(80);
    // Same turn side by side steps at the edge, exactly as in the straight set.
    const straight = map("straight");
    expect(FRACTIONS.map(t => roleAt(straight, 1 - e, t))).not.toEqual(FRACTIONS.map(t => roleAt(straight, 1 + e, t)));
  });

  it("a mirror image of the block always equals one of its turns", () => {
    const pts = FRACTIONS.flatMap(x => FRACTIONS.map(y => [x, y]));
    const same = (mirror: (x: number, y: number) => number[], deg: number) =>
      pts.every(([x, y]) => { const [mx, my] = mirror(x, y); return stringRoleAtTurned(mx, my, 1, 0) === stringRoleAtTurned(x, y, 1, deg); });
    expect(same((x, y) => [1 - x, y], 270)).toBe(true);  // left–right mirror = quarter turn anticlockwise
    expect(same((x, y) => [x, 1 - y], 90)).toBe(true);   // top–bottom mirror = quarter turn clockwise
    expect(same((x, y) => [y, x], 180)).toBe(true);      // mirror across the centre diagonal = half turn
    expect(same((x, y) => [1 - y, 1 - x], 0)).toBe(true);
    // All four turns look different.
    const look = (deg: number) => pts.map(([x, y]) => STRING_ROLES.indexOf(stringRoleAtTurned(x, y, 1, deg))).join("");
    expect(new Set([0, 90, 180, 270].map(look)).size).toBe(4);
  });

  it("never applies a String layout to a pattern that does not offer it, and leaves existing layouts alone", () => {
    for (const layout of LAYOUTS) for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) expect(rotationFor("georgia", layout, r, c, 4, 4)).toBe(0);
    expect(getPattern("georgia")!.layouts).toEqual(["straight"]);
    expect(rotationFor("string-block", "alternating", 0, 1, 4, 4)).toBe(0);
    expect(rotationFor("string-block", "barn-raising", 0, 0, 4, 4)).toBe(0);
    expect(rotationFor("wyoming-valley", "alternating", 0, 1, 4, 4)).toBe(90);
    expect(rotationFor("custom-block", "herringbone", 1, 2, 4, 4)).toBe(270);
    expect(rotationFor("custom-block", "barn-raising", 0, 0, 4, 4)).toBe(180);
    expect(layoutAssemblyNote("alternating")).toContain("alternating turn");
    expect(layoutAssemblyNote("straight")).toBeNull();
  });

  it("writes one assembly note per layout and a layout map, naming the live corner fabric", () => {
    for (const blockLayout of LAYOUTS) {
      const r = calculateYardage({ ...base, blockLayout, assignments: { highCorner: "L" } });
      const setting = (r.notes ?? []).filter(n => n.startsWith("Block setting —"));
      expect(setting, blockLayout).toHaveLength(1);
      expect(setting[0]).toContain(`Block setting — ${LAYOUT_LABELS[blockLayout]}:`);
      expect(setting[0]).toContain("Fabric L");
      expect(setting[0]).not.toContain("Fabric I");
      const mapNote = (r.notes ?? []).filter(n => n.startsWith("Layout map"));
      expect(mapNote).toHaveLength(1);
      expect(mapNote[0]).toContain("Fabric L corner");
      expect(r.turnMap).toEqual(map(blockLayout));
      const rows = mapNote[0].split(" — ")[1].split("; ");
      expect(rows).toHaveLength(4);
      map(blockLayout).forEach((row, i) => expect(rows[i].replace(/\.$/, "")).toBe(`Row ${i + 1}: ${row.map(d => `${TURN_CORNER[d].arrow} ${d}°`).join(", ")}`));
    }
    const diamonds = layoutAssemblyNote("diamonds", "I")!;
    expect(diamonds).toContain("top-left block turned so Fabric I is bottom-right, top-right block with Fabric I bottom-left, bottom-left block with Fabric I top-right, bottom-right block with Fabric I top-left");
    // Each note's corner positions agree with the rotation rule it describes.
    const where = (layout: BlockLayout, r: number, c: number) => TURN_CORNER[map(layout)[r][c]].name;
    expect([where("diamonds-reversed", 0, 0), where("diamonds-reversed", 0, 1), where("diamonds-reversed", 1, 0), where("diamonds-reversed", 1, 1)]).toEqual(["top-left", "top-right", "bottom-left", "bottom-right"]);
    expect(layoutAssemblyNote("diamonds-reversed")).toContain("top-left block turned so Fabric I is top-left, top-right block with Fabric I top-right, bottom-left block with Fabric I bottom-left, bottom-right block with Fabric I bottom-right");
    expect([where("crossroads", 0, 0), where("crossroads", 0, 1), where("crossroads", 1, 0), where("crossroads", 1, 1)]).toEqual(["top-right", "top-left", "bottom-right", "bottom-left"]);
    expect(layoutAssemblyNote("crossroads")).toContain("top-left block as drawn with Fabric I top-right, top-right block with Fabric I top-left, bottom-left block with Fabric I bottom-right, bottom-right block with Fabric I bottom-left");
    expect([where("chevron-rows", 1, 0), where("chevron-columns", 0, 1)]).toEqual(["bottom-right", "top-left"]);
    expect([where("concentric-diamonds", 0, 0), where("concentric-diamonds", 0, 3), where("concentric-diamonds", 3, 0), where("concentric-diamonds", 3, 3)]).toEqual(["bottom-right", "bottom-left", "top-right", "top-left"]);
  });

  it("uses the pattern's layout map with sashing and a stale layout falls back to straight", () => {
    const sashed = calculateYardage({ ...base, quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, blockLayout: "diamonds" });
    expect(sashed.turnMap).toEqual(map("diamonds"));
    const stale = calculateYardage({ ...base, blockLayout: "herringbone" });
    expect(stale.turnMap).toEqual(map("straight"));
    expect((stale.notes ?? []).filter(n => n.startsWith("Block setting —"))).toHaveLength(1);
    expect(calculateYardage({ ...base, pattern: "georgia" }).turnMap).toBeUndefined();
  });
});
