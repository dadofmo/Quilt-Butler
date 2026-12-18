import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { farmersDaughterPolygons } from "@/lib/farmers-daughter";

export function FarmersDaughterBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("farmers-daughter");
  if (!pattern) throw new Error("Missing Farmer's Daughter pattern");
  return <g data-farmers-daughter="">{farmersDaughterPolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Farmer's Daughter section: ${p.role}`);
    const fill = fabricFill(assignments[p.role] ?? section.defaultFabric, photos);
    // A hairline stroke in the piece's own colour closes the faint anti-aliasing
    // line browsers draw between same-fabric neighbours; it is never a seam outline.
    const closeGap = fill.startsWith("url(") ? {} : { stroke: fill, strokeWidth: 0.6, strokeLinejoin: "round" as const, vectorEffect: "non-scaling-stroke" as const };
    return <polygon key={i} data-role={p.role} data-kind={p.kind} data-unit={`${p.unit[0] + 1}-${p.unit[1] + 1}`} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fill} {...closeGap} />;
  })}</g>;
}
