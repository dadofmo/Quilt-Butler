import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { stringBlockPolygons } from "@/lib/string-block";

/** String block from the shared region map. No strokes: each band runs a
 * hair under the next one (painted later) so same-fabric neighbours join flush. */
export function StringBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("string-block");
  if (!pattern) throw new Error("Missing String pattern");
  return <g data-string-block="">{stringBlockPolygons(size, size * 0.004).map(p => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing String section: ${p.role}`);
    return <polygon key={p.role} data-role={p.role} points={p.points.map(([x, y]) => `${+x.toFixed(4)},${+y.toFixed(4)}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
