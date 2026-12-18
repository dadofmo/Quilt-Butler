import { describe, expect, it } from "vitest";
import { PATTERNS, PATTERN_FAMILIES } from "@/lib/patterns";
import { FAMILY_OPTIONS, EMPTY_FILTERS, filterPatterns } from "@/lib/pattern-filters";
import { calculateYardage } from "@/lib/yardage";
import type { PlannerState } from "@/lib/planner-store";

// Reviewed construction expectations, fixed after comparing all cutting
// labels and pattern-specific directions (not inferred at test runtime).
// Evidence and review limits: .lovable/reviews/pattern-technique-audit.md.
const EXPECTED: Record<string, string[]> = {
  "farmers-daughter": ["squares", "flip", "strips"],
  "string-block": ["strips", "foundation"],
  "georgia": ["squares", "hst"],
  "rattan-diamonds": ["squares", "hst", "qst"],
  "kisses-and-rings": ["squares", "hst", "flip"],
  "pinwheel-garden": ["squares", "hst", "geese"],
  "stepping-cubes": ["squares", "hst"],
  "diamond-weave": ["squares", "hst"],
  "twinkle-lattice": ["squares", "hst"],
  "wyoming-valley": ["squares", "hst"],
  "practical-orchard": ["squares", "qst"],
  "double-nine-patch": ["squares"],
  "union-square": ["squares", "hst", "qst"],
  "flying-dutchman": ["squares", "hst"],
  "grecian-square": ["squares", "hst"],
  "pinwheel-parlor": ["squares", "hst", "qst", "sis", "strips"],
  "dakota-gold": ["squares", "hst"],
  "sawtooth": ["squares", "hst", "sis"],
  "hovering-hawks": ["squares", "hst"],
  "indian-puzzle": ["squares", "hst", "geese", "sis"],
  "eccentric-star": ["squares", "hst"],
  "fancy-contrary-wife": ["squares", "hst", "qst"],
  "five-spot": ["squares", "sis", "onpoint"],
  "eight-hands-around": ["squares", "hst", "geese"],
  "wedding-rings": ["squares", "hst"],
  "kansas-star": ["squares", "sis"],
  "bird-nest": ["squares", "hst", "sis", "onpoint"],
  "broken-wheel": ["squares", "sis"],
  "dumbbell": ["squares", "hst", "geese", "sis"],
  "fools-square": ["squares", "hst"],
  "country-roads": ["squares", "hst"],
  "walls-of-jericho": ["squares", "hst"],
  "contrary-wife": ["squares", "hst"],
  "duck-and-duckling": ["squares", "hst"],
  "nine-patch": ["squares", "strips"],
  "hst": ["hst"],
  "simple-squares": ["squares"],
  "rail-fence": ["strips"],
  "log-cabin": ["strips"],
  "ohio-star": ["squares", "qst"],
  "flying-geese": ["geese"],
  "disappearing-nine-patch": ["squares"],
  "squares-on-point": ["sis"],
  "pinwheel": ["hst"],
  "double-pinwheel": ["hst"],
  "plus-block": ["squares"],
  "churn-dash": ["hst", "squares"],
  "bear-paw": ["hst", "squares"],
  "irish-chain": ["squares", "strips"],
  "sawtooth-star": ["squares", "hst"],
  "friendship-star": ["hst", "squares"],
  "snowball-block": ["flip", "squares"],
  "four-patch": ["squares"],
  "streak-of-lightning": ["hst"],
  "bow-tie": ["squares", "onpoint"],
  "shoofly": ["hst", "squares"],
  "jacobs-ladder": ["hst", "squares"],
  "autumn-tints": ["squares"],
  "card-trick": ["hst", "qst"],
  "oh-susannah": ["hst", "squares"],
  "twin-star": ["squares", "qst"],
  "star-and-cross": ["squares"],
  "idaho-beauty": ["squares", "geese", "flip", "sis"],
  "checkerboard": ["squares", "qst", "onpoint"],
  "cabin-in-the-cotton": ["strips"],
  "fancy-stripe": ["hst"],
  "maple-star": ["squares", "geese", "flip"],
  "love-in-a-mist": ["squares", "hst", "flip", "sis"],
  "four-x-star": ["hst", "squares"],
  "antique-tile": ["squares"],
  "economy-block": ["squares", "sis"],
  "california-quilt": ["squares", "geese", "flip", "sis"],
  "clowns-choice": ["squares", "qst"],
  "corner-beam": ["flip", "squares"],
  "four-queens": ["hst", "geese", "flip", "squares"],
  "four-xs": ["onpoint", "squares"],
  "broken-dishes": ["hst"],
  "rolling-stone": ["squares", "sis"],
  "summer-winds": ["squares", "hst", "geese", "flip"],
  "swing-in-the-center": ["squares", "hst", "geese", "flip", "sis"],
  "tippecanoe-and-tyler-too": ["hst"],
  "tulip-lady-fingers": ["hst", "squares"],
  "weathervane": ["hst", "geese", "squares"],
  "wishing-ring": ["hst", "squares"],
  "alaska-homestead": ["hst", "squares"],
  "alaska": ["squares", "hst", "qst", "onpoint"],
  "blazing-arrows": ["hst", "qst", "geese"],
  "apple-pie": ["geese", "squares"],
  "art-square": ["squares", "sis", "onpoint"],
  "brick-work": ["squares", "onpoint"],
  "x-marks-the-chain": ["squares", "hst"],
  "whirlwind-waltz": ["squares", "hst"],
  "album-five-patch": ["strips", "hst", "onpoint"],
  "album-cross": ["squares", "onpoint"],
  "butlers-trellis": ["hst", "squares"],
  "arkansas-crossroads": ["hst", "squares"],
  "attic-window": ["squares", "hst"],
  "chocolate-cake": ["squares", "geese", "sis"],
  "fifty-four-forty-or-fight": ["squares", "onpoint"],
  "domino-chicken-foot": ["hst", "squares"],
};

describe("whole-library construction-tag audit", () => {
  it("covers every browsable pattern exactly once", () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(PATTERNS.map((p) => p.id).sort());
  });
  it.each(PATTERNS)("$name tags match its reviewed construction", (p) => {
    expect([...p.techniques].sort()).toEqual([...EXPECTED[p.id]].sort());
  });
  it.each(PATTERNS)("$name has a reviewed block family", (p) => {
    expect(Object.hasOwn(PATTERN_FAMILIES, p.id)).toBe(true);
    expect(p.families.length).toBeGreaterThan(0);
    for (const family of p.families) expect(FAMILY_OPTIONS.map((o) => o.value)).toContain(family);
  });
  it("Nine Patch strip guidance preserves its square counts and exact cut sizes", () => {
    const r = calculateYardage({ pattern: "nine-patch", quiltWidth: 36, quiltHeight: 36,
      sizePreset: "custom", fabricWidth: 44, blockSize: 12, borderWidth: 0, sashingWidth: 0,
      assignments: { center: "A", outer: "B" }, safetyBuffer: false, fabricNames: {}, fabricPhotos: {},
      patchworkFabricCount: 4, patchworkGrid: {}, fabricSource: "yardage", jellyRollStripCount: 40,
      cornerAccentSize: 0, pricePerYard: "", itemPrices: {},
      fatQuarterWidth: 18, fatQuarterHeight: 21, fatQuarterTrimMargin: .5, fatQuarterCount: 20,
      alternateBlocks: false, blockLayout: "straight", customBlock: null, customBlockB: null,
      useBlockB: false, customSwapPair: null,
    } as PlannerState);
    expect(r.fabrics.find((f) => f.fabric === "A")?.pieces[0]).toMatchObject({ count: 45, w: 4.5, h: 4.5 });
    expect(r.fabrics.find((f) => f.fabric === "B")?.pieces[0]).toMatchObject({ count: 36, w: 4.5, h: 4.5 });
    expect(r.notes?.some((n) => n.startsWith("Optional strip-piecing shortcut:"))).toBe(true);
    expect(filterPatterns(PATTERNS, { ...EMPTY_FILTERS, techniques: ["strips"] }).map((p) => p.id)).toEqual(
      expect.arrayContaining(["nine-patch", "irish-chain", "rail-fence", "log-cabin", "pinwheel-parlor"]));
  });
});
