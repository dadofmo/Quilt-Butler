/** The Practical Orchard: a 3×3 nine-patch. Four Fabric-A corner squares, four Fabric-B edge
 * squares and one hourglass (quarter-square-triangle) centre with Fabric A on the left and right
 * and Fabric B on the top and bottom. Reference white lines are seams, not fabric. */
export type PracticalOrchardRole = "corners" | "edges";
type Point = [number, number];
export type PracticalOrchardPolygon = { role: PracticalOrchardRole; unit: "square" | "hourglass"; points: Point[] };

/** Row-major 3×3 cell map, matching the reference block. */
export const PRACTICAL_ORCHARD_CELLS = [
  ["corners", "edges", "corners"],
  ["edges", "hourglass", "edges"],
  ["corners", "edges", "corners"],
] as const;

/** Which role fills each triangle of the hourglass centre. */
export const PRACTICAL_ORCHARD_HOURGLASS = { left: "corners", right: "corners", top: "edges", bottom: "edges" } as const;

export function practicalOrchardPolygons(size: number): PracticalOrchardPolygon[] {
  const u = size / 3, out: PracticalOrchardPolygon[] = [];
  PRACTICAL_ORCHARD_CELLS.forEach((row, r) => row.forEach((cell, c) => {
    const x = c * u, y = r * u;
    const tl: Point = [x, y], tr: Point = [x + u, y], br: Point = [x + u, y + u], bl: Point = [x, y + u];
    if (cell !== "hourglass") { out.push({ role: cell, unit: "square", points: [tl, tr, br, bl] }); return; }
    const mid: Point = [x + u / 2, y + u / 2], h = PRACTICAL_ORCHARD_HOURGLASS;
    out.push(
      { role: h.top, unit: "hourglass", points: [tl, tr, mid] },
      { role: h.right, unit: "hourglass", points: [tr, br, mid] },
      { role: h.bottom, unit: "hourglass", points: [br, bl, mid] },
      { role: h.left, unit: "hourglass", points: [bl, tl, mid] },
    );
  }));
  return out;
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

/** Unit finishes at S/3; plain squares cut S/3 + 1/2"; hourglass starters cut S/3 + 1 1/4"
 * (rounded UP to the next 1/8" when S/3 + 1 1/4" is not already on an eighth). */
export function practicalOrchardDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("The Practical Orchard requires a positive block size");
  const unit = block / 3;
  return { unit, unitTrim: unit + 0.5, qstStarter: upEighth(unit + 1.25), blockTrim: block + 0.5 };
}

/** Per block: 4 plain squares of each fabric and one hourglass unit. */
export const PRACTICAL_ORCHARD_COUNTS = { cornerSquares: 4, edgeSquares: 4, hourglassUnits: 1 } as const;

/** One Fabric A + one Fabric B starter pair makes two identical hourglass units. */
export function practicalOrchardQstPairs(blocks: number) {
  const pairs = Math.ceil(blocks / 2);
  return { pairs, units: pairs * 2, spare: pairs * 2 - blocks };
}
