import { getPattern } from "./patterns";
import type { FabricKey, PatternId, SectionAssignments } from "./planner-store";

export const THUMBNAIL_FABRICS: readonly FabricKey[] = ["A", "B", "C", "D", "E"];
const NON_BLOCK = new Set(["sashing", "cornerstone", "border"]);

/** Picker-only colours: preserve shared roles without changing planning defaults. */
export function thumbnailAssignments(id: PatternId): SectionAssignments {
  // Pinwheel Parlor has seven roles; keep touching roles distinct within A–E.
  if (id === "pinwheel-parlor") return { dark: "A", background: "C", sky: "B", accent: "E", coral: "D", frame: "D", pale: "D" };
  // String has nine roles; this picker-only mapping keeps touching strips distinct within A–E.
  if (id === "string-block") return { lowCorner: "C", lowStrip2: "B", lowStrip1: "A", wideBand: "D", highStrip1: "E", highStrip2: "B", highStrip3: "C", highStrip4: "A", highCorner: "E" };
  // Farmer's Daughter keeps its own pink, coral and yellow, already within A–E.
  if (id === "farmers-daughter") return { background: "D", points: "E", accent: "B" };
  const pattern = getPattern(id);
  if (!pattern) return {};
  const remap = new Map<FabricKey, FabricKey>();
  const assignments: SectionAssignments = {};
  for (const section of pattern.sections) {
    if (NON_BLOCK.has(section.id)) continue;
    let fabric = remap.get(section.defaultFabric);
    if (!fabric) {
      fabric = THUMBNAIL_FABRICS[remap.size % THUMBNAIL_FABRICS.length];
      remap.set(section.defaultFabric, fabric);
    }
    assignments[section.id] = fabric;
  }
  return assignments;
}