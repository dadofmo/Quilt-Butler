import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { pinwheelGardenPolygons } from "@/lib/pinwheel-garden";

export function PinwheelGardenBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("pinwheel-garden");
  if (!pattern) throw new Error("Missing Pinwheel Garden pattern");
  return <g data-pinwheel-garden-block="">{pinwheelGardenPolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Pinwheel Garden section: ${p.role}`);
    return <polygon key={i} data-role={p.role} data-unit={p.unit} data-turn={p.turn} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
