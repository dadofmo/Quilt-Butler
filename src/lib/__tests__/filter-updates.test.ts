import { describe, expect, it } from "vitest";
import { PATTERNS } from "@/lib/patterns";
import { EMPTY_FILTERS, filterPatterns, decodeFilters, encodeFilters, hasTurnableLayout, hasNoTriangles, describeActiveFilters } from "@/lib/pattern-filters";
const ids = (partial: Partial<typeof EMPTY_FILTERS>) => filterPatterns(PATTERNS, { ...EMPTY_FILTERS, ...partial }).map((p) => p.id);

describe("approved filter updates", () => {
  it("QST/hourglass finds all reviewed quarter-triangle constructions", () => {
    expect(ids({ techniques: ["qst"] }).sort()).toEqual([
      "practical-orchard", "union-square", "pinwheel-parlor", "fancy-contrary-wife", "ohio-star",
      "card-trick", "twin-star", "checkerboard", "clowns-choice", "blazing-arrows", "alaska", "rattan-diamonds",
    ].sort());
    expect(ids({ techniques: ["hst"] })).not.toContain("ohio-star");
    expect(ids({ techniques: ["hst"] })).not.toContain("practical-orchard");
  });
  it("square-in-a-square is separated from other loose diagonal/template construction", () => {
    expect(ids({ techniques: ["sis"] })).toEqual(expect.arrayContaining([
      "sawtooth", "five-spot", "kansas-star", "bird-nest", "broken-wheel", "chocolate-cake",
      "california-quilt", "economy-block", "rolling-stone", "swing-in-the-center", "squares-on-point",
    ]));
    expect(ids({ techniques: ["onpoint"] })).not.toContain("kansas-star");
    expect(ids({ techniques: ["sis"] })).not.toContain("fifty-four-forty-or-fight");
    expect(ids({ techniques: ["hst"] })).not.toContain("fifty-four-forty-or-fight");
  });
  it("4 fabrics and 5+ fabrics are disjoint and preserve the old 4+ set", () => {
    const four = ids({ fabrics: ["4"] });
    const many = ids({ fabrics: ["5+"] });
    expect(four).toContain("stepping-cubes");
    expect(many).not.toContain("stepping-cubes");
    expect(many).toEqual(expect.arrayContaining(["double-nine-patch", "x-marks-the-chain", "pinwheel-parlor"]));
    expect(four.filter((id) => many.includes(id))).toEqual([]);
    expect([...four, ...many].sort()).toEqual(PATTERNS.filter((p) => p.fabricCount >= 4).map((p) => p.id).sort());
  });
  it("turnable means actual rotation settings, not just fabric reversal", () => {
    const turns = ids({ features: ["turnable"] });
    expect(turns).toEqual(expect.arrayContaining(["stepping-cubes", "diamond-weave", "wyoming-valley", "hst", "log-cabin", "flying-geese"]));
    expect(turns).not.toContain("union-square");
    expect(turns).not.toContain("twinkle-lattice");
    expect(turns).not.toContain("plus-block");
    expect(ids({ features: ["alternate"] })).toContain("plus-block");
    expect(PATTERNS.filter(hasTurnableLayout).map((p) => p.id)).toEqual(turns);
  });
  it("No triangles includes only square/strip construction, not deceptive pattern names", () => {
    const plain = ids({ features: ["no-triangles"] });
    expect(plain).toEqual(expect.arrayContaining(["nine-patch", "double-nine-patch", "irish-chain", "rail-fence", "log-cabin", "star-and-cross", "plus-block"]));
    for (const id of ["checkerboard", "bow-tie", "snowball-block", "ohio-star", "squares-on-point", "fifty-four-forty-or-fight", "album-cross", "stepping-cubes"]) expect(plain).not.toContain(id);
    expect(PATTERNS.filter(hasNoTriangles).map((p) => p.id)).toEqual(plain);
    expect(ids({ features: ["no-triangles"], techniques: ["qst"] })).toEqual([]);
  });
  it("search reads intros and construction technique names, including HST and hourglass", () => {
    expect(ids({ query: "quarter square triangles" })).toContain("ohio-star");
    expect(ids({ query: "hourglass" })).toContain("practical-orchard");
    expect(ids({ query: "HSTs" })).toContain("diamond-weave");
    expect(ids({ query: "square in a square" })).toContain("kansas-star");
    expect(ids({ query: "strip piecing" })).toContain("irish-chain");
    expect(ids({ query: "interlock across the center" })).toContain("diamond-weave");
  });
  it("block families combine with other groups and OR inside the family group", () => {
    expect(ids({ families: ["chain"] })).toEqual(expect.arrayContaining(["irish-chain", "x-marks-the-chain", "jacobs-ladder"]));
    expect(ids({ families: ["pinwheel"] })).toEqual(expect.arrayContaining(["pinwheel", "double-pinwheel", "pinwheel-parlor"]));
    expect(ids({ families: ["ninepatch"], features: ["no-triangles"], fabrics: ["1-2"] })).toEqual(expect.arrayContaining(["nine-patch", "disappearing-nine-patch"]));
    const either = ids({ families: ["star", "chain"] });
    expect(either).toContain("ohio-star");
    expect(either).toContain("irish-chain");
    expect(either).not.toContain("log-cabin");
  });
  it("Sashing friendly stays available and combines with new filters", () => {
    expect(ids({ features: ["sashing"], techniques: ["qst"] })).toContain("practical-orchard");
  });
  it("old shared 4+ URLs migrate to both buckets and are deduplicated", () => {
    const state = decodeFilters(new URLSearchParams("fabrics=4%2B,4&family=star,nope&tech=qst,sis&feat=turnable"));
    expect(state.fabrics).toEqual(["4", "5+"]);
    expect(state.families).toEqual(["star"]);
    expect(decodeFilters(encodeFilters(state))).toEqual(state);
    expect(describeActiveFilters(state).map((x) => x.label)).toEqual(expect.arrayContaining(["4 fabrics", "5+ fabrics", "Stars", "QST / hourglass", "Square-in-a-square", "Turnable layouts"]));
  });
});
