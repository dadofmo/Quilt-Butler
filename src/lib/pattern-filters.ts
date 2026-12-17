import type { BlockFamily, PatternDef, PatternSkill, TechniqueTag } from "./patterns";

/** Fabric-count buckets shown in the filter panel. */
export type FabricBucket = "1-2" | "3" | "4" | "5+";
export type FeatureTag = "precut" | "alternate" | "turnable" | "no-triangles" | "sashing";

export interface FilterState {
  query: string;
  skills: PatternSkill[];
  fabrics: FabricBucket[];
  techniques: TechniqueTag[];
  features: FeatureTag[];
  families: BlockFamily[];
}

export const EMPTY_FILTERS: FilterState = {
  query: "", skills: [], fabrics: [], techniques: [], features: [], families: [],
};

export const SKILL_OPTIONS: { value: PatternSkill; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "confident", label: "Confident beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];
export const FABRIC_OPTIONS: { value: FabricBucket; label: string }[] = [
  { value: "1-2", label: "1–2 fabrics" },
  { value: "3", label: "3 fabrics" },
  { value: "4", label: "4 fabrics" },
  { value: "5+", label: "5+ fabrics" },
];
export const TECHNIQUE_OPTIONS: { value: TechniqueTag; label: string }[] = [
  { value: "squares", label: "Squares & rectangles" },
  { value: "hst", label: "Half-square triangles" },
  { value: "qst", label: "QST / hourglass" },
  { value: "geese", label: "Flying geese" },
  { value: "flip", label: "Stitch-and-flip corners" },
  { value: "sis", label: "Square-in-a-square" },
  { value: "onpoint", label: "Other on-point / diagonal seams" },
  { value: "strips", label: "Strip piecing" },
  { value: "foundation", label: "Foundation piecing" },
];
export const FEATURE_OPTIONS: { value: FeatureTag; label: string }[] = [
  { value: "precut", label: "Precut friendly" },
  { value: "alternate", label: "Reversible A/B blocks" },
  { value: "turnable", label: "Turnable layouts" },
  { value: "no-triangles", label: "No triangles" },
  { value: "sashing", label: "Sashing friendly" },
];
export const FAMILY_OPTIONS: { value: BlockFamily; label: string }[] = [
  { value: "star", label: "Stars" },
  { value: "ninepatch", label: "Nine-patch family" },
  { value: "chain", label: "Chains" },
  { value: "pinwheel", label: "Pinwheels" },
  { value: "cross", label: "Crosses" },
  { value: "diamond", label: "Diamonds & economy blocks" },
  { value: "logcabin", label: "Log cabins & rails" },
  { value: "onepatch", label: "Simple units & four-patches" },
  { value: "geometric", label: "Other geometric blocks" },
];

export function fabricBucket(count: number): FabricBucket {
  return count <= 2 ? "1-2" : count === 3 ? "3" : count === 4 ? "4" : "5+";
}

/** Rotation controls, not the independent A/B fabric-reversal switch. */
export function hasTurnableLayout(p: PatternDef): boolean {
  return Boolean(p.layouts?.some((layout) => layout !== "straight"));
}

/** All angled techniques are excluded, including loose triangles and templates. */
export function hasNoTriangles(p: PatternDef): boolean {
  return p.techniques.length > 0 && p.techniques.every((t) => t === "squares" || t === "strips");
}

function hasFeature(p: PatternDef, f: FeatureTag): boolean {
  switch (f) {
    case "precut": return Boolean(p.precut);
    case "alternate": return Boolean(p.supportsAlternate);
    case "turnable": return hasTurnableLayout(p);
    case "no-triangles": return hasNoTriangles(p);
    case "sashing": return p.sections.some((s) => s.id === "sashing");
  }
}

/** Search construction names as well as the intro; never infer tags from prose. */
const TECHNIQUE_SEARCH: Record<TechniqueTag, string> = {
  squares: "squares rectangles bars rails",
  hst: "HST HSTs half square triangle half-square triangles",
  qst: "QST QSTs quarter square triangles hourglass hourglasses",
  geese: "flying geese goose",
  flip: "stitch and flip stitch-and-flip corners",
  sis: "SIS square in a square square-in-a-square",
  onpoint: "on point diagonal seams setting triangles",
  strips: "strip piecing strip-pieced strips",
  foundation: "foundation piecing foundation-pieced paper piecing FPP string",
};

/** AND across groups, OR within groups; selected features must all hold. */
export function filterPatterns(patterns: PatternDef[], state: FilterState): PatternDef[] {
  const q = normalize(state.query);
  return patterns.filter((p) => {
    const text = [p.name, p.intro, ...p.techniques.map((t) => TECHNIQUE_SEARCH[t])].join(" ");
    if (q && !normalize(text).includes(q)) return false;
    if (state.skills.length && !state.skills.includes(p.skill)) return false;
    if (state.fabrics.length && !state.fabrics.includes(fabricBucket(p.fabricCount))) return false;
    if (state.techniques.length && !state.techniques.some((t) => p.techniques.includes(t))) return false;
    if (state.features.length && !state.features.every((f) => hasFeature(p, f))) return false;
    if (state.families?.length && !state.families.some((f) => p.families.includes(f))) return false;
    return true;
  });
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function activeFilterCount(state: FilterState): number {
  return state.skills.length + state.fabrics.length + state.techniques.length + state.features.length + (state.families?.length ?? 0);
}
export function isFiltering(state: FilterState): boolean {
  return activeFilterCount(state) > 0 || state.query.trim().length > 0;
}
export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

const PARAM_KEYS = { query: "q", skills: "level", fabrics: "fabrics", techniques: "tech", features: "feat", families: "family" } as const;

export function encodeFilters(state: FilterState): URLSearchParams {
  const params = new URLSearchParams();
  // Keep a trailing space: the search box reads its text back from the address,
  // so trimming here would swallow the space typed between two words.
  if (state.query.trim()) params.set(PARAM_KEYS.query, state.query.replace(/^\s+/, ""));
  for (const group of ["skills", "fabrics", "techniques", "features", "families"] as const) {
    if (state[group]?.length) params.set(PARAM_KEYS[group], state[group].join(","));
  }
  return params;
}
function readList<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]): T[] {
  const allow = new Set<string>(allowed);
  return [...new Set((params.get(key) ?? "").split(",").map((v) => v.trim()).filter((v) => allow.has(v)))] as T[];
}

/** Old shared 4+ links now select both new buckets, without losing patterns. */
export function decodeFilters(params: URLSearchParams): FilterState {
  const migrated = new URLSearchParams(params);
  const fabrics = (migrated.get(PARAM_KEYS.fabrics) ?? "").split(",");
  migrated.set(PARAM_KEYS.fabrics, fabrics.flatMap((v) => v.trim() === "4+" ? ["4", "5+"] : [v]).join(","));
  return {
    query: params.get(PARAM_KEYS.query) ?? "",
    skills: readList(params, PARAM_KEYS.skills, SKILL_OPTIONS.map((o) => o.value)),
    fabrics: readList(migrated, PARAM_KEYS.fabrics, FABRIC_OPTIONS.map((o) => o.value)),
    techniques: readList(params, PARAM_KEYS.techniques, TECHNIQUE_OPTIONS.map((o) => o.value)),
    features: readList(params, PARAM_KEYS.features, FEATURE_OPTIONS.map((o) => o.value)),
    families: readList(params, PARAM_KEYS.families, FAMILY_OPTIONS.map((o) => o.value)),
  };
}

export function describeActiveFilters(state: FilterState): { group: keyof Omit<FilterState, "query">; value: string; label: string }[] {
  const out: { group: keyof Omit<FilterState, "query">; value: string; label: string }[] = [];
  const options = { skills: SKILL_OPTIONS, fabrics: FABRIC_OPTIONS, techniques: TECHNIQUE_OPTIONS, features: FEATURE_OPTIONS, families: FAMILY_OPTIONS };
  for (const group of Object.keys(options) as (keyof typeof options)[]) {
    for (const value of state[group] ?? []) {
      const option = options[group].find((o) => o.value === value);
      if (option) out.push({ group, value, label: option.label });
    }
  }
  return out;
}
