import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { practicalOrchardPolygons } from "@/lib/practical-orchard";

export function PracticalOrchardBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("practical-orchard");
  if (!pattern) throw new Error("Missing The Practical Orchard pattern");
  return <g data-practical-orchard-block="">{practicalOrchardPolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing The Practical Orchard section: ${p.role}`);
    return <polygon key={i} data-role={p.role} data-unit={p.unit} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
