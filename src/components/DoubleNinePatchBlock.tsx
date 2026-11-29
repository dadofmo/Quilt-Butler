import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { doubleNinePatchPolygons } from "@/lib/double-nine-patch";

export function DoubleNinePatchBlock({size, assignments = {}, photos}: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey,string>>;
}) {
  const pattern = getPattern("double-nine-patch");
  if (!pattern) throw new Error("Missing Double Nine Patch pattern");
  return <g data-double-nine-patch-block="">{doubleNinePatchPolygons(size).map((p,i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Double Nine Patch section: ${p.role}`);
    return <polygon key={i} data-role={p.role} points={p.points.map(([x,y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
