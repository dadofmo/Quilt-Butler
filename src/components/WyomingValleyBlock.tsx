import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { wyomingValleyPolygons } from "@/lib/wyoming-valley";

export function WyomingValleyBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("wyoming-valley");
  if (!pattern) throw new Error("Missing Wyoming Valley pattern");
  return <g data-wyoming-valley-block="">{wyomingValleyPolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Wyoming Valley section: ${p.role}`);
    return <polygon key={i} data-role={p.role} data-cell={`${p.row}-${p.col}`} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
