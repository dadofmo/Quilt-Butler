import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { diamondWeavePolygons } from "@/lib/diamond-weave";

export function DiamondWeaveBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("diamond-weave");
  if (!pattern) throw new Error("Missing Lantern Weave pattern");
  return <g data-diamond-weave-block="">{diamondWeavePolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Lantern Weave section: ${p.role}`);
    return <polygon key={i} data-role={p.role} data-cell={`${p.row}-${p.col}`} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
