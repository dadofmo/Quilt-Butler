import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { kissesAndRingsPolygons } from "@/lib/kisses-and-rings";

export function KissesAndRingsBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("kisses-and-rings");
  if (!pattern) throw new Error("Missing Kisses and Rings pattern");
  return <g data-kisses-and-rings-block="">{kissesAndRingsPolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Kisses and Rings section: ${p.role}`);
    return <polygon key={i} data-role={p.role} data-unit={p.unit} data-piece={p.piece} data-turn={p.turn} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
