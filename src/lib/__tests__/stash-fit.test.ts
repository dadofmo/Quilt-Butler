import { describe, it, expect, beforeEach } from "vitest";
import { calculateYardage, SELVAGE_TRIM } from "@/lib/yardage";
import { PATTERNS, getPattern } from "@/lib/patterns";
import { DEFAULT_PLANNER_STATE, type FabricKey, type PatternId } from "@/lib/planner-store";
import { defaultBlockSize } from "@/lib/default-block-sizes";
import {
  STASH_BORDER_WIDTH, STASH_SASHING_WIDTH, STASH_SIZE_KEYS, almostText, checkAllPatterns, checkPattern, checkSize, clearStashCache,
  planYardage, shortfallPhrases, stashPlannerPatch, stashQuiltSettings, yardsToBuy, type StashFabric, type StashOptions,
} from "@/lib/stash-fit";

const fab = (key: FabricKey, width: number, length: number): StashFabric => ({ key, width, length });
// Hand calculation, Nine Patch at 12" blocks (4 1/2" squares, 5 of Fabric A and 4 of Fabric B per block),
// on fabric with 42 1/2" usable: 9 squares per strip.
//   Queen 80 x 95 -> 6 x 7 = 42 blocks: A 210 squares = 24 strips = 108";  B 168 = 19 strips = 85 1/2".
//   Twin  60 x 80 -> 5 x 6 = 30 blocks: A 150 squares = 17 strips = 76 1/2"; B 120 = 14 strips = 63".
const QUEEN = [fab("A", 42.5, 108), fab("B", 42.5, 85.5)];

beforeEach(() => clearStashCache());

describe("stash check: fabric sizes", () => {
  it("treats the entered size as usable fabric and takes no selvage off it", () => {
    const check = checkPattern("nine-patch", QUEEN)!;
    expect(check.fit!.sizeKey).toBe("queen");
    const settings = stashQuiltSettings(getPattern("nine-patch")!, "queen", { sashingFabric: null, borderFabric: null }, 2);
    const bolt = calculateYardage({ ...settings, assignments: check.fit!.assignments, fabricWidth: 42.5 + SELVAGE_TRIM });
    expect(bolt.fabrics.find((f) => f.fabric === "A")!.totalInches).toBe(108);
    expect(check.fit!.fabrics.find((f) => f.fabric === "A")!.need).toBe(108);
  });

  it("compares exact inches, not yards rounded to a quarter", () => {
    expect(checkPattern("nine-patch", QUEEN)!.fit!.sizeKey).toBe("queen");
    const quarterInchShort = checkPattern("nine-patch", [fab("A", 42.5, 108), fab("B", 42.5, 85.25)])!;
    expect(quarterInchShort.fit!.sizeKey).toBe("twin");
    expect(almostText(quarterInchShort.almost!)).toBe('Queen almost: 1/4" (1/4 yd) short of Fabric B');
  });

  it("checks each fabric at its own width", () => {
    // Fabric B is only 18" wide: 4 squares per strip, so Twin's 120 squares need 30 strips = 135".
    const check = checkPattern("nine-patch", [fab("A", 42.5, 76.5), fab("B", 18, 135)], undefined, { A: "A", B: "B" })!;
    expect(check.fit!.sizeKey).toBe("twin");
    const b = check.fit!.fabrics.find((f) => f.fabric === "B")!;
    expect([b.across, b.need]).toEqual([18, 135]);
  });

  it("tries both cutting directions and keeps the better one", () => {
    const upright = checkPattern("nine-patch", [fab("A", 18, 21), fab("B", 18, 21)])!;
    const turned = checkPattern("nine-patch", [fab("A", 21, 18), fab("B", 21, 18)])!;
    expect(turned.almost!.fabrics.map((f) => [f.across, f.along, f.short]))
      .toEqual(upright.almost!.fabrics.map((f) => [f.across, f.along, f.short]));
    // 108" x 42 1/2": cutting 24-square strips across the long side needs far less length.
    const b = checkPattern("nine-patch", [fab("A", 42.5, 85.5), fab("B", 108, 42.5)])!.fit!.fabrics.find((f) => f.fabric === "B")!;
    expect(b.across).toBe(108);
  });

  it("says plainly when a fabric is too narrow for a piece", () => {
    const check = checkPattern("nine-patch", [fab("A", 4, 400), fab("B", 42.5, 400)])!;
    expect(check.status).toBe("almost");
    expect(shortfallPhrases(check.almost!)).toEqual(['Fabric A is too narrow for the 4 1/2" pieces this colour needs']);
  });

  it("joins border strips end to end instead of calling the fabric too narrow", () => {
    const check = checkPattern("nine-patch", [fab("A", 42.5, 400), fab("B", 42.5, 400), fab("C", 10, 400)], { sashingFabric: null, borderFabric: "C" })!;
    const c = check.fit!.fabrics.find((f) => f.fabric === "C")!;
    expect(check.fit!.borderWidth).toBe(STASH_BORDER_WIDTH);
    expect(c.joinedBorder).toBe(true);
    expect(c.tooNarrowFor).toBeUndefined();
  });
});

describe("stash check: pairing fabrics with colours", () => {
  it("gives the largest fabric to the colour that uses the most", () => {
    // Fabric A (5 squares a block) is the hungrier colour; the bigger piece is entered second.
    const check = checkPattern("nine-patch", [fab("A", 42.5, 85.5), fab("B", 42.5, 108)])!;
    expect(check.fit!.sizeKey).toBe("queen");
    expect(check.fit!.pairing).toEqual({ A: "B", B: "A" });
  });

  it("honours a swap the quilter asks for", () => {
    const swapped = checkPattern("nine-patch", QUEEN, undefined, { A: "B", B: "A" })!;
    expect(swapped.fit!.pairing).toEqual({ A: "B", B: "A" });
    expect(swapped.fit!.assignments["sashing"] ?? null).not.toBe("Z");
    // The smaller piece now has to cover the hungrier colour.
    expect(swapped.fit!.fabrics.find((f) => f.fabric === "B")!.need).toBeGreaterThan(swapped.fit!.fabrics.find((f) => f.fabric === "A")!.need);
  });

  it("leaves out patterns that need more colours than there are fabrics", () => {
    const all = checkAllPatterns([fab("A", 42.5, 400), fab("B", 42.5, 400)]);
    for (const c of all) {
      if (c.colours.length > 2) expect(c.status).toBe("too-many-colours");
      else expect(c.status).not.toBe("too-many-colours");
    }
    expect(all.some((c) => c.status === "too-many-colours")).toBe(true);
    // Nothing shown is ordered after something left out.
    const firstLeftOut = all.findIndex((c) => c.status === "too-many-colours");
    expect(all.slice(firstLeftOut).every((c) => c.status !== "fits" && c.status !== "almost")).toBe(true);
  });
});

describe("stash check: sizes", () => {
  it("reports the largest standard size that fits and the next one up as almost", () => {
    const check = checkPattern("nine-patch", [fab("A", 42.5, 76.5), fab("B", 42.5, 63)], undefined, { A: "A", B: "B" })!;
    expect(check.fit!.label).toBe("Twin");
    expect([check.fit!.blocksAcross, check.fit!.blocksDown]).toEqual([5, 6]);
    expect(check.almost!.label).toBe("Queen");
    // Queen is closest with both pieces turned. A across 76 1/2": 17 squares a strip, 210 squares = 13 strips
    // = 58 1/2" against 42 1/2" -> 16" short. B across 63": 14 a strip, 168 squares = 12 strips = 54" -> 11 1/2" short.
    expect(almostText(check.almost!)).toBe('Queen almost: 16" (1/2 yd) short of Fabric A; 11 1/2" (1/2 yd) short of Fabric B');
  });

  it("offers every standard size that fits, checking each size independently", () => {
    const check = checkPattern("nine-patch", QUEEN, undefined, { A: "A", B: "B" })!;
    expect(check.fit!.sizeKey).toBe("queen");
    expect(check.fittingSizes.length).toBeGreaterThan(1);
    expect(check.fittingSizes.map((size) => size.sizeKey)).toContain("baby");
    const colours: FabricKey[] = ["A", "B"];
    const expected = STASH_SIZE_KEYS.filter((key) => {
      const size = checkSize(
        getPattern("nine-patch")!, key, { sashingFabric: null, borderFabric: null }, QUEEN, colours, { A: "A", B: "B" },
      );
      return size?.fits === true;
    });
    expect(check.fittingSizes.map((size) => size.sizeKey)).toEqual(expected);
  });

  it("checks every pattern at its own default block size", () => {
    const big = Array.from("ABCDEFGHIJKL").map((k) => fab(k as FabricKey, 42.5, 2000));
    for (const c of checkAllPatterns(big)) {
      if (c.fit) expect(c.fit.blockSize, c.name).toBe(defaultBlockSize(c.pattern));
    }
  });

  it("leaves sashing and border off unless asked, then adds 2\" sashing and a 3\" border", () => {
    const plain = checkPattern("nine-patch", [fab("A", 42.5, 400), fab("B", 42.5, 400)])!.fit!;
    expect([plain.sashingWidth, plain.borderWidth]).toEqual([0, 0]);
    const extras = checkPattern("nine-patch", [fab("A", 42.5, 400), fab("B", 42.5, 400)], { sashingFabric: "A", borderFabric: "B" })!.fit!;
    expect([extras.sashingWidth, extras.borderWidth]).toEqual([STASH_SASHING_WIDTH, STASH_BORDER_WIDTH]);
    expect(extras.assignments["sashing"]).toBe("A");
    expect(extras.assignments["border"]).toBe("B");
  });

  it("uses the quilter's custom sashing and border widths", () => {
    const check = checkPattern(
      "nine-patch",
      [fab("A", 42.5, 400), fab("B", 42.5, 400)],
      { sashingFabric: "A", borderFabric: "B", sashingWidth: 1.5, borderWidth: 4.25 },
    )!;
    expect(check.fit!.sashingWidth).toBe(1.5);
    expect(check.fit!.borderWidth).toBe(4.25);
  });

  it("adds no sashing to a pattern that is set without it", () => {
    const noSash = PATTERNS.find((p) => p.hasMath && !p.sections.some((s) => s.id === "sashing"))!;
    const big = Array.from("ABCDEFGHIJKL").map((k) => fab(k as FabricKey, 42.5, 2000));
    const check = checkPattern(noSash.id, big, { sashingFabric: "A", borderFabric: null })!;
    expect((check.fit ?? check.almost)!.sashingWidth).toBe(0);
  });
});

describe("stash check: every result is what the calculator itself says", () => {
  const stashes: StashFabric[][] = [
    [fab("A", 18, 21), fab("B", 18, 21)],
    [fab("A", 42.5, 108), fab("B", 42.5, 72), fab("C", 18, 21), fab("D", 60, 36)],
    Array.from("ABCDEF").map((k, i) => fab(k as FabricKey, 42.5, 180 - i * 20)),
  ];
  it.each(stashes.map((s, i) => [i, s] as const))("stash %i: fits need no more than the piece, misses need more", (_i, stash) => {
    const byKey = new Map(stash.map((f) => [f.key, f]));
    for (const c of checkAllPatterns(stash, { sashingFabric: null, borderFabric: null })) {
      for (const size of [...c.fittingSizes, c.almost]) {
        if (!size) continue;
        const settings = stashQuiltSettings(getPattern(c.pattern)!, size.sizeKey, { sashingFabric: null, borderFabric: null }, stash.length);
        for (const f of size.fabrics) {
          const own = byKey.get(f.fabric)!;
          expect([own.width, own.length]).toContain(f.across);
          if (c.pattern !== "farmers-daughter") {
            const direct = calculateYardage({ ...settings, assignments: size.assignments, fabricWidth: f.across + SELVAGE_TRIM });
            expect(f.need, `${c.name} ${f.fabric}`).toBe(direct.fabrics.find((r) => r.fabric === f.fabric)!.totalInches);
          }
          if (size.fits) expect(f.need).toBeLessThanOrEqual(f.along + 1e-6);
        }
        if (!size.fits) expect(size.fabrics.some((f) => f.short > 0 || f.tooNarrowFor)).toBe(true);
      }
      if (c.fit && c.almost) expect(c.almost.fits).toBe(false);
    }
  });

  it("checks the whole library quickly", () => {
    const start = performance.now();
    checkAllPatterns(stashes[1]);
    expect(performance.now() - start).toBeLessThan(3000);
  });
});

describe("default block sizes", () => {
  const cuts = (id: PatternId) => {
    const p = getPattern(id)!;
    const bs = defaultBlockSize(id);
    const assignments: Record<string, FabricKey> = {};
    p.sections.forEach((s) => { if (s.id !== "border") assignments[s.id] = s.defaultFabric; });
    const r = calculateYardage({ ...DEFAULT_PLANNER_STATE, pattern: id, quiltWidth: bs * 4, quiltHeight: bs * 4, blockSize: bs, borderWidth: 0, sashingWidth: 0, fabricWidth: 44, safetyBuffer: false, assignments });
    return r.fabrics.flatMap((f) => f.pieces.flatMap((pc) => [pc.w, pc.h]));
  };
  it.each([
    ["disappearing-nine-patch", 12.5],
    ["cabin-in-the-cotton", 15],
    ["x-marks-the-chain", 10.5],
  ] as const)("%s at %s\" cuts on eighth-inch ruler marks", (id, size) => {
    expect(defaultBlockSize(id)).toBe(size);
    const all = cuts(id);
    expect(all.length).toBeGreaterThan(0);
    for (const v of all) expect(Math.abs(v * 8 - Math.round(v * 8)), `${id} ${v}`).toBeLessThan(1e-6);
  });
});

describe("opening a stash result in the planner", () => {
  const TWIN = [fab("A", 42.5, 108), fab("B", 42.5, 85.25)];
  const open = (stash = TWIN, options: StashOptions = { sashingFabric: null, borderFabric: null }) => {
    const check = checkPattern("nine-patch", stash, options)!;
    return { check, patch: stashPlannerPatch(check.fit!, "nine-patch", stash, { A: "data:image/jpeg;base64,AAAA" }, 0) };
  };

  it("leaves an ordinary quilt exactly as the calculator gives it", () => {
    for (const id of ["nine-patch", "farmers-daughter"] as PatternId[]) {
      const assignments: Record<string, FabricKey> = {};
      getPattern(id)!.sections.forEach((sec) => { assignments[sec.id] = sec.defaultFabric; });
      const s = { ...DEFAULT_PLANNER_STATE, pattern: id, quiltWidth: 60, quiltHeight: 80, blockSize: 10, fabricWidth: 44, borderWidth: 3, assignments };
      expect(planYardage(s)).toEqual(calculateYardage(s));
      expect(planYardage({ ...s, stash: {} })).toEqual(calculateYardage(s));
    }
  });

  it("fills in the pattern, size, block size, fabric choices, piece sizes and pictures", () => {
    const { check, patch } = open();
    expect(check.fit!.sizeKey).toBe("twin");
    expect(patch).toMatchObject({
      pattern: "nine-patch", sizePreset: "twin", quiltWidth: 60, quiltHeight: 80, blockSize: 12,
      sashingWidth: 0, borderWidth: 0, safetyBuffer: false, fabricSource: "yardage", fabricWidth: 44,
      assignments: check.fit!.assignments,
      fabricPhotos: { A: "data:image/jpeg;base64,AAAA" },
      stash: { A: { width: 42.5, length: 108 }, B: { width: 42.5, length: 85.25 } },
    });
  });

  it("can open a smaller fitting size with its own settings and assignments", () => {
    const { check } = open();
    const smaller = check.fittingSizes.find((size) => size.sizeKey === "throw");
    expect(smaller).toBeDefined();
    const patch = stashPlannerPatch(smaller!, "nine-patch", TWIN, {}, 0);
    expect(patch).toMatchObject({
      sizePreset: "throw", quiltWidth: 50, quiltHeight: 65, blockSize: 12,
      assignments: smaller!.assignments,
    });
  });

  it("carries custom sashing and border widths with their fabrics", () => {
    const big = [fab("A", 42.5, 400), fab("B", 42.5, 400)];
    const { patch } = open(big, { sashingFabric: "A", borderFabric: "B", sashingWidth: 1.5, borderWidth: 4.25 });
    expect(patch.sashingWidth).toBe(1.5);
    expect(patch.borderWidth).toBe(4.25);
    expect(patch.assignments).toMatchObject({ sashing: "A", border: "B" });
  });

  it("cuts each fabric from its own piece, with nothing to buy when it fits", () => {
    const { patch } = open();
    const plan = planYardage({ ...DEFAULT_PLANNER_STATE, ...patch });
    const a = plan.fabrics.find((f) => f.fabric === "A")!;
    const b = plan.fabrics.find((f) => f.fabric === "B")!;
    // Twin: A 17 strips of 4 1/2" = 76 1/2"; B 14 strips = 63" — at the piece's 42 1/2", not the 44" bolt.
    expect(a.totalInches).toBe(76.5);
    expect(b.totalInches).toBe(63);
    expect(a.stash).toMatchObject({ width: 42.5, length: 108, across: 42.5, along: 108, short: 0 });
    expect(yardsToBuy(a)).toBe(0);
    expect(yardsToBuy(b)).toBe(0);
  });

  it("cuts every piece in the direction the stash check chose", () => {
    const stash = [fab("A", 42.5, 85.5), fab("B", 108, 42.5)];
    const { check, patch } = open(stash);
    const plan = planYardage({ ...DEFAULT_PLANNER_STATE, ...patch });
    for (const f of check.fit!.fabrics) {
      const req = plan.fabrics.find((r) => r.fabric === f.fabric)!;
      expect(req.stash).toMatchObject({ across: f.across, along: f.along, short: 0 });
      expect(req.totalInches).toBe(f.need);
    }
    expect(plan.fabrics.find((r) => r.fabric === "B")!.stash!.across).toBe(108);
  });

  it("charges only for the shortfall when the quilter makes the quilt bigger", () => {
    const { patch } = open();
    const plan = planYardage({ ...DEFAULT_PLANNER_STATE, ...patch, sizePreset: "queen", quiltWidth: 80, quiltHeight: 95 });
    const a = plan.fabrics.find((f) => f.fabric === "A")!;
    const b = plan.fabrics.find((f) => f.fabric === "B")!;
    expect(a.stash!.short).toBe(0);
    expect(b.stash!.short).toBeCloseTo(0.25, 6); // Queen needs 85 1/2", the piece is 85 1/4"
    expect(yardsToBuy(a)).toBe(0);
    expect(yardsToBuy(b)).toBe(0.25);
  });

  it("buys the whole amount off the bolt when a piece is too narrow", () => {
    const { patch } = open();
    const s = { ...DEFAULT_PLANNER_STATE, ...patch, stash: { A: { width: 42.5, length: 108 }, B: { width: 4, length: 400 } } };
    const b = planYardage(s).fabrics.find((f) => f.fabric === "B")!;
    expect(b.stash!.tooNarrowFor).toBe(4.5);
    expect(yardsToBuy(b)).toBe(calculateYardage({ ...s, stash: null }).fabrics.find((f) => f.fabric === "B")!.yards);
  });

  it("uses bolt yardage for a fabric the quilter did not enter", () => {
    const { patch } = open();
    const s = { ...DEFAULT_PLANNER_STATE, ...patch, assignments: { ...patch.assignments!, border: "C" as FabricKey }, borderWidth: 3 };
    const c = planYardage(s).fabrics.find((f) => f.fabric === "C")!;
    expect(c.stash).toBeUndefined();
    expect(yardsToBuy(c)).toBe(c.yards);
  });
});
