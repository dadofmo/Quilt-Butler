import { describe, it, expect } from "vitest";
import { PATTERNS, countBlockFabrics, getPattern } from "@/lib/patterns";
import { xChainDesigns } from "@/lib/x-marks-the-chain";
import {
  EMPTY_FILTERS,
  FABRIC_OPTIONS,
  FEATURE_OPTIONS,
  FAMILY_OPTIONS,
  SKILL_OPTIONS,
  TECHNIQUE_OPTIONS,
  activeFilterCount,
  decodeFilters,
  encodeFilters,
  fabricBucket,
  filterPatterns,
  toggleValue,
  type FilterState,
} from "@/lib/pattern-filters";

const SKILLS = SKILL_OPTIONS.map((o) => o.value);
const TECHS = TECHNIQUE_OPTIONS.map((o) => o.value);

/** Sections that don't count toward a pattern's block-fabric total. */
const NON_BLOCK = new Set(["sashing", "cornerstone", "border"]);

describe("pattern metadata", () => {
  it("keeps the free Nine Patch first in the picker and unfiltered results", () => {
    expect(PATTERNS[0]?.id).toBe("nine-patch");
    expect(filterPatterns(PATTERNS, EMPTY_FILTERS)[0]?.id).toBe("nine-patch");
  });

  it.each(PATTERNS.map((p) => [p.name, p] as const))("%s has complete filter metadata", (_n, p) => {
    expect(SKILLS).toContain(p.skill);
    expect(p.techniques.length).toBeGreaterThan(0);
    p.techniques.forEach((t) => expect(TECHS).toContain(t));
    expect(p.fabricCount).toBeGreaterThan(0);
  });

  it.each(PATTERNS.map((p) => [p.name, p] as const))(
    "%s fabricCount matches its distinct block fabrics",
    (_n, p) => {
      const blockSections = p.sections.filter((s) => !NON_BLOCK.has(s.id));
      const distinct = new Set(blockSections.map((s) => s.defaultFabric)).size;
      expect(p.fabricCount).toBe(distinct);
    },
  );

  it("keeps precut badges on the two precut-friendly patterns", () => {
    const precut = PATTERNS.filter((p) => p.precut).map((p) => p.id).sort();
    expect(precut).toEqual(["rail-fence", "simple-squares"]);
  });
});

describe("fabricBucket", () => {
  it("counts shared fabrics once and excludes sashing, cornerstones and border", () => {
    expect(countBlockFabrics([
      { id: "center", label: "Centre", defaultFabric: "A" },
      { id: "arms", label: "Arms", defaultFabric: "B" },
      { id: "chainCenter", label: "Chain centre", defaultFabric: "A" },
      { id: "background", label: "Background", defaultFabric: "C" },
      { id: "sashing", label: "Sashing", defaultFabric: "D" },
      { id: "cornerstone", label: "Cornerstones", defaultFabric: "E" },
      { id: "border", label: "Border", defaultFabric: "F" },
    ])).toBe(3);
  });
  it("buckets counts", () => {
    expect(fabricBucket(1)).toBe("1-2");
    expect(fabricBucket(2)).toBe("1-2");
    expect(fabricBucket(3)).toBe("3");
    expect(fabricBucket(4)).toBe("4");
    expect(fabricBucket(5)).toBe("5+");
  });
});

describe("filterPatterns", () => {
  const f = (partial: Partial<FilterState>): FilterState => ({ ...EMPTY_FILTERS, ...partial });

  it("returns everything with no filters", () => {
    expect(filterPatterns(PATTERNS, EMPTY_FILTERS)).toHaveLength(PATTERNS.length);
  });

  it("searches by name, ignoring case and punctuation", () => {
    const res = filterPatterns(PATTERNS, f({ query: "clowns choice" }));
    expect(res.map((p) => p.id)).toEqual(["clowns-choice"]);
    expect(filterPatterns(PATTERNS, f({ query: "PINWHEEL" })).map((p) => p.id)).toContain("pinwheel");
  });

  it("returns nothing for a non-matching search", () => {
    expect(filterPatterns(PATTERNS, f({ query: "zzzz" }))).toHaveLength(0);
  });

  it("ORs within a group", () => {
    const beginner = filterPatterns(PATTERNS, f({ skills: ["beginner"] }));
    const advanced = filterPatterns(PATTERNS, f({ skills: ["advanced"] }));
    const both = filterPatterns(PATTERNS, f({ skills: ["beginner", "advanced"] }));
    expect(both).toHaveLength(beginner.length + advanced.length);
  });

  it("ANDs across groups", () => {
    const res = filterPatterns(PATTERNS, f({ skills: ["beginner"], techniques: ["hst"] }));
    res.forEach((p) => {
      expect(p.skill).toBe("beginner");
      expect(p.techniques).toContain("hst");
    });
    expect(res.length).toBeGreaterThan(0);
  });

  it("matches a pattern with ANY of the selected techniques", () => {
    const res = filterPatterns(PATTERNS, f({ techniques: ["geese", "strips"] }));
    res.forEach((p) =>
      expect(p.techniques.includes("geese") || p.techniques.includes("strips")).toBe(true),
    );
  });

  it("filters by fabric bucket", () => {
    filterPatterns(PATTERNS, f({ fabrics: ["1-2"] })).forEach((p) =>
      expect(p.fabricCount).toBeLessThanOrEqual(2),
    );
    filterPatterns(PATTERNS, f({ fabrics: ["4"] })).forEach((p) =>
      expect(p.fabricCount).toBe(4),
    );
  });

  it.each(["diamond-weave", "stepping-cubes"] as const)(
    "places %s in every specified skill, fabric and technique filter",
    (id) => {
      const pattern = getPattern(id);
      expect(pattern).toBeDefined();
      const matchingStates = [
        f({ skills: ["intermediate"] }),
        f({ fabrics: ["4"] }),
        f({ techniques: ["squares"] }),
        f({ techniques: ["hst"] }),
        f({ features: ["sashing"] }),
        f({ skills: ["intermediate"], fabrics: ["4"], techniques: ["squares", "hst"] }),
      ];
      matchingStates.forEach((state) => {
        expect(filterPatterns(PATTERNS, state).map((p) => p.id)).toContain(id);
      });
      const excludedStates = [
        f({ skills: ["beginner"] }),
        f({ fabrics: ["1-2"] }),
        f({ fabrics: ["3"] }),
        f({ techniques: ["geese"] }),
      ];
      excludedStates.forEach((state) => {
        expect(filterPatterns(PATTERNS, state).map((p) => p.id)).not.toContain(id);
      });
    },
  );

  it("counts all six X Marks the Chain fabrics across both blocks, not just the three in X", () => {
    const { a, b } = xChainDesigns();
    const fabrics = (design: typeof a) => Object.values(design.cells).flatMap(c => c.fabrics);
    expect(new Set(fabrics(a)).size).toBe(3);
    expect(new Set([...fabrics(a), ...fabrics(b)]).size).toBe(6);
    expect(getPattern("x-marks-the-chain")?.fabricCount).toBe(6);
    expect(filterPatterns(PATTERNS, f({ fabrics: ["3"] })).map(p => p.id)).not.toContain("x-marks-the-chain");
    expect(filterPatterns(PATTERNS, f({ fabrics: ["5+"] })).map(p => p.id)).toContain("x-marks-the-chain");
  });

  it("filters by features (all selected features must be present)", () => {
    const alt = filterPatterns(PATTERNS, f({ features: ["alternate"] }));
    expect(alt.length).toBeGreaterThan(0);
    alt.forEach((p) => expect(p.supportsAlternate).toBe(true));

    const precut = filterPatterns(PATTERNS, f({ features: ["precut"] }));
    expect(precut.map((p) => p.id).sort()).toEqual(["rail-fence", "simple-squares"]);

    const both = filterPatterns(PATTERNS, f({ features: ["precut", "alternate"] }));
    both.forEach((p) => {
      expect(p.precut).toBeTruthy();
      expect(p.supportsAlternate).toBe(true);
    });
  });

  it("sashing feature only keeps patterns with a sashing section", () => {
    filterPatterns(PATTERNS, f({ features: ["sashing"] })).forEach((p) =>
      expect(p.sections.some((s) => s.id === "sashing")).toBe(true),
    );
  });
});

describe("url encoding", () => {
  const state: FilterState = {
    query: "star",
    skills: ["beginner", "advanced"],
    fabrics: ["3"],
    techniques: ["hst", "geese"],
    features: ["alternate"],
    families: ["star"],
  };

  it("round-trips", () => {
    expect(decodeFilters(encodeFilters(state))).toEqual(state);
  });

  it("omits empty groups", () => {
    expect(encodeFilters(EMPTY_FILTERS).toString()).toBe("");
  });

  it("keeps the space typed after a word so a two-word search can be entered", () => {
    const typed = { ...EMPTY_FILTERS, query: "log " };
    expect(decodeFilters(encodeFilters(typed)).query).toBe("log ");
    const full = { ...EMPTY_FILTERS, query: "nine patch" };
    expect(decodeFilters(encodeFilters(full)).query).toBe("nine patch");
    expect(filterPatterns(PATTERNS, typed).map((p) => p.id)).toEqual(
      filterPatterns(PATTERNS, { ...EMPTY_FILTERS, query: "log" }).map((p) => p.id),
    );
    expect(encodeFilters({ ...EMPTY_FILTERS, query: "   " }).toString()).toBe("");
  });

  it("drops unknown values", () => {
    const params = new URLSearchParams("level=beginner,wizard&tech=nope&fabrics=3");
    expect(decodeFilters(params)).toEqual({
      query: "",
      skills: ["beginner"],
      fabrics: ["3"],
      techniques: [],
      features: [],
      families: [],
    });
  });
});

describe("helpers", () => {
  it("toggleValue adds and removes", () => {
    expect(toggleValue<string>([], "a")).toEqual(["a"]);
    expect(toggleValue(["a", "b"], "a")).toEqual(["b"]);
  });

  it("activeFilterCount ignores the query", () => {
    expect(activeFilterCount({ ...EMPTY_FILTERS, query: "star" })).toBe(0);
    expect(
      activeFilterCount({ ...EMPTY_FILTERS, skills: ["beginner"], features: ["precut"] }),
    ).toBe(2);
  });

  it("exposes stable option lists", () => {
    expect(FABRIC_OPTIONS).toHaveLength(4);
    expect(FEATURE_OPTIONS).toHaveLength(5);
  });
});
