import { describe, expect, it } from "vitest";
import { calculateYardage, type CalcResult } from "@/lib/yardage";
import { PATTERNS, patternHasSashingSection } from "@/lib/patterns";
import { DEFAULT_PLANNER_STATE, SIZE_PRESETS, type PlannerState } from "@/lib/planner-store";
import { defaultBlockSize } from "@/lib/default-block-sizes";

/**
 * Rule (owner decision, Dec 2026): the quilt stays the size the quilter
 * chose and sashing fits INSIDE it. Every pattern's yardage, cut counts and
 * sewing steps use the block count the Size page and Results heading show.
 */
const SIZES = ["baby", "throw", "twin", "queen", "king"] as const;
const SASH = 2;

const fit = (inner: number, block: number, sash: number) =>
  Math.max(1, Math.floor((inner + sash) / (block + sash)));

function settings(id: PlannerState["pattern"], over: Partial<PlannerState>): PlannerState {
  const blockSize = defaultBlockSize(id!);
  return {
    ...DEFAULT_PLANNER_STATE,
    pattern: id,
    blockSize,
    fabricWidth: 44,
    safetyBuffer: false,
    assignments: {},
    cornerAccentSize: id === "snowball-block" ? blockSize / 3 : 0,
    ...over,
  };
}

/** Every cut that belongs to the blocks themselves, pooled by cut size. */
function blockCuts(r: CalcResult): string {
  const totals: Record<string, number> = {};
  for (const f of r.fabrics) {
    for (const p of f.pieces) {
      if (/sash|cornerstone|intersection|border/i.test(p.label)) continue;
      const key = `${p.w}x${p.h}`;
      totals[key] = (totals[key] ?? 0) + p.count;
    }
  }
  return JSON.stringify(Object.entries(totals).sort());
}

const sashed = PATTERNS.filter((p) => p.id !== "custom-block" && patternHasSashingSection(p));

describe("sashing fits inside the chosen quilt size", () => {
  it("Queen Nine Patch, 12\" blocks, 2\" sashing is 5 × 6 = 30 blocks, not 42", () => {
    const q = SIZE_PRESETS.queen;
    const r = calculateYardage(settings("nine-patch", {
      blockSize: 12, quiltWidth: q.w, quiltHeight: q.h, sizePreset: "queen", sashingWidth: SASH,
    }));
    expect(r.grid).toEqual({ blocksAcross: 5, blocksDown: 6, sashWidth: 2 });
    expect(r.notes?.[0]).toMatch(/^5 × 6 = 30 blocks/);
    const count = (label: RegExp) =>
      r.fabrics.flatMap((f) => f.pieces).filter((p) => label.test(p.label)).reduce((n, p) => n + p.count, 0);
    expect(count(/Center & corner squares/)).toBe(5 * 30);
    expect(count(/Alternating squares/)).toBe(4 * 30);
    // 4 × 6 vertical + 5 × 5 horizontal.
    expect(count(/Sashing strips/)).toBe(49);
    expect((r.notes ?? []).some((n) => n.includes("Across all 30 blocks"))).toBe(true);
  });

  it("covers the whole sashed library", () => {
    expect(sashed.length).toBeGreaterThanOrEqual(99);
  });

  it.each(sashed.map((p) => [p.id] as const))("%s: block count, cuts and strips match the Size page", (id) => {
    const block = defaultBlockSize(id);
    for (const key of SIZES) {
      for (const border of [0, 3]) {
        const preset = SIZE_PRESETS[key];
        const across = fit(preset.w - 2 * border, block, SASH);
        const down = fit(preset.h - 2 * border, block, SASH);
        const r = calculateYardage(settings(id, {
          quiltWidth: preset.w, quiltHeight: preset.h, sizePreset: key, borderWidth: border, sashingWidth: SASH,
        }));
        const where = `${id} ${key} border ${border}`;
        expect(r.grid, where).toEqual({ blocksAcross: across, blocksDown: down, sashWidth: SASH });
        expect(r.notes?.[0], where).toMatch(new RegExp(`^${across} × ${down} = ${across * down} blocks`));
        // The sashed quilt never outgrows the size the quilter chose.
        expect(across * block + (across - 1) * SASH + 2 * border, where).toBeLessThanOrEqual(preset.w);
        expect(down * block + (down - 1) * SASH + 2 * border, where).toBeLessThanOrEqual(preset.h);

        const strips = r.fabrics.flatMap((f) => f.pieces)
          .filter((p) => /sashing strips/i.test(p.label)).reduce((n, p) => n + p.count, 0);
        expect(strips, where).toBe((across - 1) * down + (down - 1) * across);

        if (border === 0) {
          // The blocks themselves are cut exactly as for an unsashed quilt of
          // the same number of blocks.
          const plain = calculateYardage(settings(id, {
            quiltWidth: across * block, quiltHeight: down * block, sizePreset: "custom", sashingWidth: 0,
          }));
          expect(blockCuts(r), where).toBe(blockCuts(plain));
        }
      }
    }
  });
});
