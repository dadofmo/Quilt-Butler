import type { FabricKey, SectionAssignments } from "@/lib/planner-store";
import { getPattern } from "@/lib/patterns";
import { fabricFill } from "@/lib/fabric-fill";
import { twinkleLatticePolygons } from "@/lib/twinkle-lattice";

export function TwinkleLatticeBlock({ size, assignments = {}, photos }: {
  size: number; assignments?: SectionAssignments; photos?: Partial<Record<FabricKey, string>>;
}) {
  const pattern = getPattern("twinkle-lattice");
  if (!pattern) throw new Error("Missing Twinkle Lattice pattern");
  return <g data-twinkle-lattice-block="">{twinkleLatticePolygons(size).map((p, i) => {
    const section = pattern.sections.find(s => s.id === p.role);
    if (!section) throw new Error(`Missing Twinkle Lattice section: ${p.role}`);
    return <polygon key={i} data-role={p.role} data-cell={`${p.row}-${p.col}`} points={p.points.map(([x, y]) => `${x},${y}`).join(" ")}
      fill={fabricFill(assignments[p.role] ?? section.defaultFabric, photos)} />;
  })}</g>;
}
