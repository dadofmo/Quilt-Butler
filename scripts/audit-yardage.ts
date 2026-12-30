/**
 * Holistic correctness audit for yardage math.
 * Tests calculator output against independent hand-calcs.
 */
import { calculateYardage, calculateMaterials, computePrecutPlan } from "/dev-server/src/lib/yardage";
import { farmersDaughterDimensions, farmersDaughterRulerFriendly, farmersDaughterStripSets, farmersDaughterPieceCount, farmersDaughterCutPieces } from "/dev-server/src/lib/farmers-daughter";
import { kissesAndRingsDimensions } from "/dev-server/src/lib/kisses-and-rings";
import { georgiaDimensions, georgiaRulerFriendly, GEORGIA_COUNTS } from "/dev-server/src/lib/georgia";
import { stringBlockDimensions, stringBlockRulerFriendly } from "/dev-server/src/lib/string-block";
import { rattanDiamondsDimensions } from "/dev-server/src/lib/rattan-diamonds";
import type { PlannerState, FabricKey } from "/dev-server/src/lib/planner-store";
import { rotateDesign, type CustomBlockDesign, type CustomCell } from "/dev-server/src/lib/custom-block";
import { checkPattern, planYardage, stashPlannerPatch, yardsToBuy } from "/dev-server/src/lib/stash-fit";
import { DEFAULT_PLANNER_STATE } from "/dev-server/src/lib/planner-store";

function base(): PlannerState {
  return {
    pattern: null,
    quiltWidth: 50, quiltHeight: 65, sizePreset: "throw",
    fabricWidth: 44, blockSize: 12, borderWidth: 0, sashingWidth: 0,
    cornerAccentSize: 0,
    assignments: {}, safetyBuffer: false,
    fabricNames: {}, fabricPhotos: {},
    patchworkFabricCount: 4, patchworkGrid: {},
    pricePerYard: "", itemPrices: {},
    fabricSource: "yardage", jellyRollStripCount: 40,
  };
}


function ceilQuarter(yards: number) { return Math.ceil(yards * 4) / 4; }

const failures: string[] = [];
function check(label: string, actual: number, expected: number, eps = 0.0001) {
  const ok = Math.abs(actual - expected) < eps;
  if (!ok) failures.push(`❌ ${label}: got ${actual}, expected ${expected}`);
  else console.log(`✓ ${label}: ${actual}`);
}

// =========================================================================
// SIMPLE SQUARES — patchwork mode is the default UX (slider min=2)
// =========================================================================
console.log("\n=== Simple Squares: 50×65, 12.5\" block, 4-fabric checkerboard ===");
{
  const s = { ...base(), pattern: "simple-squares" as const, blockSize: 12.5, patchworkFabricCount: 4 };
  // 4 across × 5 down = 20 blocks. Checkerboard splits 5/5/5/5.
  // Cut size 13. Per strip floor(42.5/13)=3. Strips per fab = ceil(5/3)=2. Inches=2*13=26.
  const r = calculateYardage(s);
  check("4 fabrics returned", r.fabrics.length, 4);
  for (const fab of ["A","B","C","D"] as FabricKey[]) {
    const f = r.fabrics.find(x => x.fabric === fab)!;
    check(`SS ${fab} count`, f.pieces[0].count, 5);
    check(`SS ${fab} cut size`, f.pieces[0].w, 13);
    check(`SS ${fab} strips`, f.strips[0].count, 2);
    check(`SS ${fab} inches`, f.totalInches, 26);
  }
}

// =========================================================================
// NINE PATCH
// =========================================================================
console.log("\n=== Nine Patch: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "nine-patch" as const, blockSize: 12, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // Between-blocks sashing math: block count is driven by quilt size / block size
  // (sashing is added BETWEEN blocks and grows the finished quilt).
  // across=floor(50/12)=4, down=floor(65/12)=5 → 20 blocks.
  // Patch=4. Cut=4.5. Per strip floor(42.5/4.5)=9.
  // A: 5*20=100 squares. Strips=ceil(100/9)=12. Inches=12*4.5=54.
  // B: 4*20=80 squares.  Strips=ceil(80/9)=9.   Inches=9*4.5=40.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("9P A count", a.pieces[0].count, 100);
  check("9P A strips", a.strips[0].count, 12);
  check("9P A inches", a.totalInches, 54);
  check("9P A yards", a.yards, ceilQuarter(54/36));
  check("9P B count", b.pieces[0].count, 80);
  check("9P B strips", b.strips[0].count, 9);
  check("9P B inches", b.totalInches, 40.5);
  // Sashing C (between blocks only, no cornerstones for Nine Patch):
  // vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("9P C sashing strip count", c.pieces[0].count, 31);
  check("9P no cornerstone D", r.fabrics.find(f => f.fabric === "D") ? 1 : 0, 0);
}

// =========================================================================
// NINE PATCH — sashing off (0" sashing, optional)
// =========================================================================
console.log("\n=== Nine Patch: 50×65, 12\" block, no border, NO sashing ===");
{
  const s = { ...base(), pattern: "nine-patch" as const, blockSize: 12, sashingWidth: 0 };
  // No sashing: across=floor(50/12)=4, down=floor(65/12)=5 → 20 blocks.
  // A: 5*20=100 squares. Cut=4.5. Per strip=9. Strips=ceil(100/9)=12.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("9P (no sash) A count", a.pieces[0].count, 100);
  check("9P (no sash) A strips", a.strips[0].count, 12);
  check("9P (no sash) no sashing C", r.fabrics.find(f => f.fabric === "C") ? 1 : 0, 0);
}

// =========================================================================
// HST
// =========================================================================
console.log("\n=== HST: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "hst" as const, blockSize: 12 };
  // 20 blocks. Cut=12.875. squaresEach=ceil(20/2)=10. Per strip floor(42.5/12.875)=3.
  // Strips=ceil(10/3)=4. Inches=4*12.875=51.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("HST A count", a.pieces[0].count, 10);
  check("HST A cut", a.pieces[0].w, 12.875);
  check("HST A strips", a.strips[0].count, 4);
  check("HST A inches", a.totalInches, 51.5);
  check("HST B mirrors A", b.totalInches, 51.5);
}

console.log("\n=== HST: ODD blocks (15) — must round up squaresEach ===");
{
  const s = { ...base(), pattern: "hst" as const, quiltWidth: 36, quiltHeight: 60, blockSize: 12 };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("HST odd count", a.pieces[0].count, 8); // ceil(15/2)
}

console.log("\n=== HST: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "hst" as const, blockSize: 12, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // across=floor(50/12)=4, down=floor(65/12)=5 → 20 blocks. Cut=12.875.
  // squaresEach=10. Per strip floor(42.5/12.875)=3. Strips=ceil(10/3)=4. Inches=4*12.875=51.5.
  // Sashing C: vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("HST(sash) A count", a.pieces[0].count, 10);
  check("HST(sash) A inches", a.totalInches, 51.5);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("HST(sash) C sashing strip count", c.pieces[0].count, 31);
  check("HST(sash) no cornerstone D", r.fabrics.find(f => f.fabric === "D") ? 1 : 0, 0);
}

// =========================================================================
// RAIL FENCE
// =========================================================================
console.log("\n=== Rail Fence: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "rail-fence" as const, blockSize: 12 };
  // 20 blocks × 3 rails = 20 per fabric.
  // railHeight=4.5, railLength=12.5. Per strip floor(42.5/12.5)=3.
  // Strips=ceil(20/3)=7. Inches=7*4.5=31.5.
  const r = calculateYardage(s);
  for (const fab of ["A","B","C"] as FabricKey[]) {
    const f = r.fabrics.find(x => x.fabric === fab)!;
    check(`RF ${fab} count`, f.pieces[0].count, 20);
    check(`RF ${fab} w (length)`, f.pieces[0].w, 12.5);
    check(`RF ${fab} h (height)`, f.pieces[0].h, 4.5);
    check(`RF ${fab} strips`, f.strips[0].count, 7);
    check(`RF ${fab} stripWidth`, f.strips[0].stripWidth, 4.5);
    check(`RF ${fab} inches`, f.totalInches, 31.5);
  }
}

console.log("\n=== Rail Fence: rail1 & rail3 share fabric A ===");
{
  const s = {
    ...base(), pattern: "rail-fence" as const, blockSize: 12,
    assignments: { rail1: "A" as FabricKey, rail2: "B" as FabricKey, rail3: "A" as FabricKey },
  };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("RF shared A count (40 rails)", a.pieces[0].count, 40);
  check("RF shared A strips", a.strips[0].count, 14); // ceil(40/3)
  check("RF shared A inches", a.totalInches, 63);
}

// =========================================================================
// LOG CABIN
// =========================================================================
console.log("\n=== Log Cabin: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "log-cabin" as const, blockSize: 12 };
  // 4×5 = 20 blocks. centerFinished=3, logFinished=1.5, 3 rounds = 12 logs/block.
  // Cuts (with +0.5 seam):
  //   center cut = 3.5"
  //   log cut width (height) = 2"
  //   dark log lengths (cut): 3.5, 5, 6.5, 8, 9.5, 11
  //   light log lengths (cut): 5, 6.5, 8, 9.5, 11, 12.5
  // Per-strip math (44" bolt → 42.5" usable):
  //   3.5  → floor(42.5/3.5)=12 → ceil(20/12)=2 strips × 2"   = 4"   (dark)
  //   5    → floor(42.5/5)=8    → ceil(20/8)=3   × 2"   = 6"
  //   6.5  → floor(42.5/6.5)=6  → ceil(20/6)=4   × 2"   = 8"
  //   8    → floor(42.5/8)=5    → ceil(20/5)=4   × 2"   = 8"
  //   9.5  → floor(42.5/9.5)=4  → ceil(20/4)=5   × 2"   = 10"
  //   11   → floor(42.5/11)=3   → ceil(20/3)=7   × 2"   = 14"
  //   12.5 → floor(42.5/12.5)=3 → ceil(20/3)=7   × 2"   = 14"  (light only)
  // Dark inches  = 4+6+8+8+10+14 = 50
  // Light inches = 6+8+8+10+14+14 = 60
  // Center A (cut 3.5): per strip floor(42.5/3.5)=12, strips=ceil(20/12)=2, inches=2*3.5=7.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("LC center A inches", a.totalInches, 7);
  check("LC center A pieces[0] count", a.pieces[0].count, 20);
  check("LC center A cut size", a.pieces[0].w, 3.5);
  check("LC light B inches", b.totalInches, 60);
  check("LC dark C inches", c.totalInches, 50);
  // 6 length buckets per log fabric (one per round-step).
  check("LC light B bucket count", b.pieces.length, 6);
  check("LC dark C bucket count", c.pieces.length, 6);
  for (const bk of b.pieces) check(`LC light bucket ${bk.w}" count`, bk.count, 20);
  for (const bk of c.pieces) check(`LC dark bucket ${bk.w}" count`, bk.count, 20);
  // Log cut height = blockSize/8 + 0.5 = 2.0
  check("LC log cut height", b.pieces[0].h, 2);
}

console.log("\n=== Log Cabin: light & dark share fabric A — buckets must merge ===");
{
  const s = {
    ...base(), pattern: "log-cabin" as const, blockSize: 12,
    assignments: { center: "D" as FabricKey, light: "A" as FabricKey, dark: "A" as FabricKey },
  };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  // Dark lengths: 3.5,5,6.5,8,9.5,11. Light lengths: 5,6.5,8,9.5,11,12.5.
  // Merged unique: 3.5,5,6.5,8,9.5,11,12.5 (7 buckets).
  check("LC merged A bucket count", a.pieces.length, 7);
  const total = a.pieces.reduce((acc, p) => acc + p.count, 0);
  // 12 logs/block × 20 blocks = 240
  check("LC merged A total logs", total, 240);
}

console.log("\n=== Log Cabin: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "log-cabin" as const, blockSize: 12, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing D (default): between blocks only.
  // vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const d = r.fabrics.find(f => f.fabric === "D")!;
  check("LC(sash) D sashing strip count", d.pieces[0].count, 31);
  check("LC(sash) D strip width", d.pieces[0].h, 2.5);
  check("LC(sash) D strip length", d.pieces[0].w, 12.5);
}

// =========================================================================
// OHIO STAR
// =========================================================================
console.log("\n=== Ohio Star: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "ohio-star" as const, blockSize: 12, borderWidth: 0 };
  // 50×65, no border, 12" block: 4×5 = 20 blocks.
  // unitFinished = 12/3 = 4. plainCut = 4.5. qstCut = 5.25.
  // Per block: 2 star QST squares + 2 bg QST squares + 4 bg corners + 1 center.
  // Star (A): 2*20 = 40 QST squares at 5.25". Per strip floor(42.5/5.25)=8.
  //          Strips=ceil(40/8)=5. Inches=5*5.25=26.25.
  // Bg (B):  2*20 = 40 QST squares at 5.25" (5 strips × 5.25 = 26.25)
  //        + 4*20 = 80 corner squares at 4.5". Per strip floor(42.5/4.5)=9.
  //          Strips=ceil(80/9)=9. Inches=9*4.5=40.5.
  //        Total B inches = 26.25 + 40.5 = 66.75.
  // Center (D): 1*20 = 20 squares at 4.5". Per strip 9. Strips=ceil(20/9)=3.
  //          Inches=3*4.5=13.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const d = r.fabrics.find(f => f.fabric === "D")!;
  check("OS A QST square count", a.pieces[0].count, 40);
  check("OS A QST cut size", a.pieces[0].w, 5.25);
  check("OS A strips", a.strips[0].count, 5);
  check("OS A inches", a.totalInches, 26.25);
  // Bg has TWO piece buckets (QST + corners)
  check("OS B bucket count", b.pieces.length, 2);
  check("OS B QST count", b.pieces[0].count, 40);
  check("OS B corner count", b.pieces[1].count, 80);
  check("OS B QST cut", b.pieces[0].w, 5.25);
  check("OS B corner cut", b.pieces[1].w, 4.5);
  check("OS B inches", b.totalInches, 66.75);
  check("OS D center count", d.pieces[0].count, 20);
  check("OS D center cut", d.pieces[0].w, 4.5);
  check("OS D strips", d.strips[0].count, 3);
  check("OS D inches", d.totalInches, 13.5);
  // Glossary should be attached (has sewing steps)
  check("OS basics glossary length", r.basics?.length ?? 0, 5);
}

console.log("\n=== Ohio Star: star & center share fabric A ===");
{
  const s = {
    ...base(), pattern: "ohio-star" as const, blockSize: 12, borderWidth: 0,
    assignments: { star: "A" as FabricKey, bg: "B" as FabricKey, center: "A" as FabricKey },
  };
  // A now holds 40 QST squares (5.25") + 20 center squares (4.5").
  // Two buckets — different cut sizes, never merged.
  // Star QST: 5 strips × 5.25 = 26.25. Center: 3 strips × 4.5 = 13.5. Total=39.75.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("OS shared A bucket count", a.pieces.length, 2);
  const totalA = a.pieces.reduce((acc, p) => acc + p.count, 0);
  check("OS shared A total pieces", totalA, 60); // 40 QST + 20 centers
  check("OS shared A inches", a.totalInches, 39.75);
}

console.log("\n=== Ohio Star: star & bg share fabric A — math still holds ===");
{
  const s = {
    ...base(), pattern: "ohio-star" as const, blockSize: 12, borderWidth: 0,
    assignments: { star: "A" as FabricKey, bg: "A" as FabricKey, center: "D" as FabricKey },
  };
  // Three buckets retained (intentional): star QST squares, bg QST squares,
  // and bg corner squares. Star + bg buckets share dimensions but stay
  // separately labeled so the cutting plan still tells the quilter what each
  // pile of squares is FOR. Strip count is the same either way because
  // packStrips runs per-bucket on the same dimensions.
  // Star QST: 40 at 5.25" → 5 strips × 5.25 = 26.25
  // Bg QST:   40 at 5.25" → 5 strips × 5.25 = 26.25
  // Corners:  80 at 4.5"  → 9 strips × 4.5  = 40.5
  // Total: 93.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("OS shared star+bg bucket count", a.pieces.length, 3);
  const totalPieces = a.pieces.reduce((acc, p) => acc + p.count, 0);
  check("OS shared star+bg total pieces", totalPieces, 160); // 40+40+80
  check("OS shared star+bg inches", a.totalInches, 93);
}

console.log("\n=== Ohio Star: odd block size 4.25\" — non-integer unit must still produce valid cuts ===");
{
  const s = { ...base(), pattern: "ohio-star" as const, quiltWidth: 17, quiltHeight: 17, blockSize: 4.25, borderWidth: 0 };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  // 4×4 = 16 blocks. Star QST = 32 squares.
  check("OS odd-unit A count", a.pieces[0].count, 32);
}

console.log("\n=== Ohio Star: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "ohio-star" as const, blockSize: 12, borderWidth: 0, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing C (default): between blocks only.
  // vSash=15, hSash=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("OS(sash) C sashing strip count", c.pieces[0].count, 31);
  check("OS(sash) C strip width", c.pieces[0].h, 2.5);
  check("OS(sash) C strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// FLYING GEESE
// =========================================================================
console.log("\n=== Flying Geese: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "flying-geese" as const, blockSize: 12, borderWidth: 0 };
  // 4×5 = 20 blocks. 2 geese/block → 40 geese.
  // Each large square yields 4 geese → ceil(40/4) = 10 large squares.
  // Each large square needs 4 small sky squares → 40 small sky squares.
  // largeCut = 12 + 1.25 = 13.25". smallCut = 6 + 0.875 = 6.875".
  // Goose A: 10 squares @ 13.25". Per strip floor(42.5/13.25)=3. Strips=ceil(10/3)=4.
  //          Inches=4*13.25=53.
  // Sky B: 40 squares @ 6.875". Per strip floor(42.5/6.875)=6. Strips=ceil(40/6)=7.
  //          Inches=7*6.875=48.125.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("FG A large goose count", a.pieces[0].count, 10);
  check("FG A large cut size", a.pieces[0].w, 13.25);
  check("FG A strips", a.strips[0].count, 4);
  check("FG A inches", a.totalInches, 53);
  check("FG B small sky count", b.pieces[0].count, 40);
  check("FG B small cut size", b.pieces[0].w, 6.875);
  check("FG B strips", b.strips[0].count, 7);
  check("FG B inches", b.totalInches, 48.125);
  // Glossary attached.
  check("FG basics glossary length", r.basics?.length ?? 0, 5);
}

console.log("\n=== Flying Geese: goose & sky share fabric A ===");
{
  const s = {
    ...base(), pattern: "flying-geese" as const, blockSize: 12, borderWidth: 0,
    assignments: { goose: "A" as FabricKey, sky: "A" as FabricKey },
  };
  // A holds 10 large (13.25") + 40 small (6.875") squares — different cuts,
  // 2 buckets retained so the cutting plan still labels each pile.
  // Inches: 53 (large) + 48.125 (small) = 101.125.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("FG shared A bucket count", a.pieces.length, 2);
  const totalPieces = a.pieces.reduce((acc, p) => acc + p.count, 0);
  check("FG shared A total pieces", totalPieces, 50);
  check("FG shared A inches", a.totalInches, 101.125);
}

console.log("\n=== Flying Geese: ODD block count (5) — must round up large squares ===");
{
  // 12×24 quilt with 12" block = 1×2 = 2 blocks → 4 geese → 1 large square.
  // 12×36 with 12" = 1×3 = 3 blocks → 6 geese → ceil(6/4) = 2 large squares (with 2 wasted geese).
  const s = { ...base(), pattern: "flying-geese" as const, quiltWidth: 12, quiltHeight: 36, blockSize: 12, borderWidth: 0 };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("FG odd-block large squares", a.pieces[0].count, 2);
  check("FG odd-block small squares", b.pieces[0].count, 8);
}

console.log("\n=== Flying Geese: non-integer block size 9\" ===");
{
  // gooseFinishedW=9, H=4.5. largeCut=10.25, smallCut=5.375.
  const s = { ...base(), pattern: "flying-geese" as const, quiltWidth: 18, quiltHeight: 18, blockSize: 9, borderWidth: 0 };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  // 2×2 = 4 blocks → 8 geese → 2 large squares.
  check("FG odd-unit A count", a.pieces[0].count, 2);
  check("FG odd-unit A cut size", a.pieces[0].w, 10.25);
}

console.log("\n=== Flying Geese: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "flying-geese" as const, blockSize: 12, borderWidth: 0, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing C (default): vSash=15, hSash=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("FG(sash) C sashing strip count", c.pieces[0].count, 31);
  check("FG(sash) C strip width", c.pieces[0].h, 2.5);
  check("FG(sash) C strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// PINWHEEL
// =========================================================================
console.log("\n=== Pinwheel: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "pinwheel" as const, blockSize: 12, borderWidth: 0 };
  // 4×5 = 20 blocks. halfFinished = 6. cut = 6.875.
  // hstUnits = 20*4 = 80. squaresEach = ceil(80/2) = 40.
  // Per strip floor(42.5/6.875) = 6. Strips = ceil(40/6) = 7.
  // Inches = 7 * 6.875 = 48.125.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("PW A blade squares count", a.pieces[0].count, 40);
  check("PW A cut size", a.pieces[0].w, 6.875);
  check("PW A strips", a.strips[0].count, 7);
  check("PW A inches", a.totalInches, 48.125);
  check("PW B mirrors A", b.totalInches, 48.125);
  check("PW basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Pinwheel: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "pinwheel" as const, blockSize: 12, borderWidth: 0, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing C (default): vSash=15, hSash=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("PW(sash) A blade squares count", a.pieces[0].count, 40);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("PW(sash) C sashing strip count", c.pieces[0].count, 31);
  check("PW(sash) C strip width", c.pieces[0].h, 2.5);
  check("PW(sash) C strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// ARKANSAS CROSSROADS
// =========================================================================
console.log("\n=== Attic Window: 48×48, 12\" block ===");
{
  const s = { ...base(), pattern: "fifty-four-forty-or-fight" as const, quiltWidth: 48, quiltHeight: 48, blockSize: 12, sashingWidth: 0, safetyBuffer: false };
  const r = calculateYardage(s);
  // 16 blocks: 160 2.5-inch squares (17 per strip => 10 strips),
  // 64 5-inch center blanks (8 per strip => 8 strips),
  // 128 5x3-inch side blanks (8 per strip => 16 strips).
  check("54-40 contrast square count", r.fabrics.find(f => f.fabric === "B")?.pieces[0].count ?? 0, 160);
  check("54-40 contrast inches", r.fabrics.find(f => f.fabric === "B")?.totalInches ?? 0, 25);
  check("54-40 background inches", r.fabrics.find(f => f.fabric === "C")?.totalInches ?? 0, 65);
  check("54-40 point blank count", r.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? 0, 128);
  check("54-40 point inches", r.fabrics.find(f => f.fabric === "A")?.totalInches ?? 0, 48);
}
{
  const s = { ...base(), pattern: "attic-window" as const, quiltWidth: 48, quiltHeight: 48, blockSize: 12, sashingWidth: 0 };
  // 16 panes @8.5: five/strip, four strips =34 inches.
  // Each shadow: 16 rectangles @8.5×4.5, five/strip, four strips =18 inches;
  // eight HST starting squares @4.875, eight/strip, one strip =4.875 inches.
  const r = calculateYardage(s);
  const pane = r.fabrics.find(f => f.fabric === "A");
  check("AW pane count", pane?.pieces[0].count ?? 0, 16);
  check("AW pane size", pane?.pieces[0].w ?? 0, 8.5);
  check("AW pane inches", pane?.totalInches ?? 0, 34);
  for (const key of ["B", "C"]) {
    const f = r.fabrics.find(f => f.fabric === key);
    check(`AW ${key} continuous shadows`, f?.pieces[0].count ?? 0, 16);
    check(`AW ${key} shadow length`, f?.pieces[0].w ?? 0, 8.5);
    check(`AW ${key} shadow width`, f?.pieces[0].h ?? 0, 4.5);
    check(`AW ${key} miter starting squares`, f?.pieces[1].count ?? 0, 8);
    check(`AW ${key} miter size`, f?.pieces[1].w ?? 0, 4.875);
    check(`AW ${key} inches`, f?.totalInches ?? 0, 22.875);
  }
  // 50-inch top with 2-inch sashing: floor(52/14)=3 per side, nine blocks,
  // six vertical + six horizontal sashing pieces; five HST pairs (one spare).
  const sash = calculateYardage({ ...s, quiltWidth: 50, quiltHeight: 50, sashingWidth: 2 });
  check("AW sashed pane count", sash.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? 0, 9);
  check("AW odd miter pairs", sash.fabrics.find(f => f.fabric === "B")?.pieces[1].count ?? 0, 5);
  check("AW sashing pieces", sash.fabrics.find(f => f.fabric === "D")?.pieces[0].count ?? 0, 12);
}

console.log("\n=== Contrary Wife: 48×48, 12-inch block ===");
console.log("\n=== Kansas Star: 9 × 12-inch blocks, each a 3×3 grid of 4-inch square-in-a-square units ===");
{
  const one = calculateYardage({ ...base(), pattern: "kansas-star", quiltWidth: 12, quiltHeight: 12 });
  const oa = one.fabrics.find(f => f.fabric === "A"), ob = one.fabrics.find(f => f.fabric === "B"), oc = one.fabrics.find(f => f.fabric === "C");
  check("KS per-block A centres", oa?.pieces[0].count ?? 0, 5);
  check("KS per-block B centres", ob?.pieces[0].count ?? 0, 4);
  check("KS per-block B triangles", (ob?.pieces[1].count ?? 0) * 2, 20);
  check("KS per-block C triangles", (oc?.pieces[0].count ?? 0) * 2, 16);
  const r = calculateYardage({ ...base(), pattern: "kansas-star", quiltWidth: 36, quiltHeight: 36 });
  const a = r.fabrics.find(f => f.fabric === "A"), b = r.fabrics.find(f => f.fabric === "B"), c = r.fabrics.find(f => f.fabric === "C");
  check("KS A centres", a?.pieces[0].count ?? 0, 45);
  check("KS C triangles", (c?.pieces[0].count ?? 0) * 2, 144);
  check("KS centre cut", a?.pieces[0].w ?? 0, 4 / Math.sqrt(2) + .5);
  check("KS corner starting cut", c?.pieces[0].w ?? 0, 2.875);
  // 42.5 usable inches: twelve centres or fourteen triangle blanks per strip.
  check("KS A length", a?.totalInches ?? 0, 4 * (4 / Math.sqrt(2) + .5));
  check("KS pooled B length", b?.totalInches ?? 0, 3 * (4 / Math.sqrt(2) + .5) + 7 * 2.875);
  check("KS C length", c?.totalInches ?? 0, 6 * 2.875);
  const sash = calculateYardage({ ...base(), pattern: "kansas-star", quiltWidth: 44, quiltHeight: 44, borderWidth: 2, sashingWidth: 2 });
  check("KS sashed A centres", sash.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? 0, 45);
  check("KS sashing segments", sash.fabrics.find(f => f.fabric === "D")?.pieces[0].count ?? 0, 12);
  check("KS sashing intersections", sash.fabrics.find(f => f.fabric === "D")?.pieces[1].count ?? 0, 4);
}
{
  const s = { ...base(), pattern: "contrary-wife" as const, quiltWidth: 54, quiltHeight: 54 };
  const result = calculateYardage(s);
  for (const [key, count, size, inches] of [["A",32,4.5,18],["B",48,4.5,27],["C",32,4.875,19.5],["D",32,4.875,19.5]] as const) {
    const f = result.fabrics.find(f => f.fabric === key);
    check(`CW ${key} count`, f?.pieces[0].count ?? 0, count);
    check(`CW ${key} cut`, f?.pieces[0].w ?? 0, size);
    check(`CW ${key} inches`, f?.totalInches ?? 0, inches);
  }
  const alt = calculateYardage({ ...s, blockLayout: "alternating" });
  check("CW rotation unchanged", JSON.stringify(alt.fabrics) === JSON.stringify(result.fabrics) ? 1 : 0, 1);
  const sash = calculateYardage({ ...s, quiltWidth: 50, quiltHeight: 50, sashingWidth: 2 });
  check("CW sashed blocks", (sash.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? 0) / 2, 9);
  check("CW sashing strips", sash.fabrics.find(f => f.fabric === "E")?.pieces[0].count ?? 0, 12);
  check("CW sashing intersections", sash.fabrics.find(f => f.fabric === "E")?.pieces[1].count ?? 0, 4);
}

console.log("\n=== Walls of Jericho: 42×42, 14-inch block (2-inch units) ===");
{
  const r = calculateYardage({ ...base(), pattern: "walls-of-jericho", quiltWidth: 42, quiltHeight: 42, blockSize: 14, borderWidth: 0, sashingWidth: 0 });
  const a = r.fabrics.find(f => f.fabric === "A"), b = r.fabrics.find(f => f.fabric === "B"), c = r.fabrics.find(f => f.fabric === "C");
  check("WJ cross arms", b?.pieces[0].count ?? 0, 36);
  check("WJ arm length", b?.pieces[0].w ?? 0, 6.5);
  // 42.5" usable: 6 arms per 2.5" strip → 6 strips.
  check("WJ B inches", b?.totalInches ?? 0, 15);
  check("WJ dark HST starters", c?.pieces[0].count ?? 0, 90);
  check("WJ C inches", c?.totalInches ?? 0, 7 * 2.875);
  // A: 36 rects (9/strip→4×2.5) + 81 squares (17/strip→5×2.5) + 90 starters (14/strip→7×2.875)
  check("WJ A inches", a?.totalInches ?? 0, 10 + 12.5 + 7 * 2.875);
}

console.log("\n=== Country Roads: 42×42, 14-inch block (2-inch units) ===");
{
  const r = calculateYardage({ ...base(), pattern: "country-roads", quiltWidth: 42, quiltHeight: 42, blockSize: 14, borderWidth: 0, sashingWidth: 0 });
  const inch = (f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? 0;
  // 42.5" usable. B: 36 bars 2.5×6.5 (6/strip → 6 × 2.5) + 72 starters 2.875 (14/strip → 6 strips).
  check("CR B inches", inch("B"), 15 + 6 * 2.875);
  // A: 144 squares 2.5 (17/strip → 9 strips) + 72 starters (6 strips).
  check("CR A inches", inch("A"), 22.5 + 6 * 2.875);
  check("CR C inches", inch("C"), 2.5);
  check("CR D inches", inch("D"), 7.5);
}

console.log("\n=== Duck and Duckling: 50×50, 15-inch block ===");
{
  const s = { ...base(), pattern: "duck-and-duckling" as const, quiltWidth: 50, quiltHeight: 50, blockSize: 15, borderWidth: 0, sashingWidth: 0 };
  // 9 blocks. Unit 3" → plain squares 3.5" (12/strip), small HST starters
  // 3.875" (10/strip), big-triangle starters 6.875" (6/strip). Per block:
  // 2 coral + 2 background big starters, 2 sage + 2 background small HST
  // starters, 5 ochre + 4 background plain squares.
  const r = calculateYardage(s);
  const f = (k: string) => r.fabrics.find(x => x.fabric === k)!;
  check("DD coral starters", f("E").pieces[0].count, 18);
  check("DD coral size", f("E").pieces[0].w, 6.875);
  check("DD coral inches", f("E").totalInches, 20.625);
  check("DD ochre squares", f("B").pieces[0].count, 45);
  check("DD ochre inches", f("B").totalInches, 14);
  check("DD sage HST starters", f("C").pieces[0].count, 18);
  check("DD sage size", f("C").pieces[0].w, 3.875);
  check("DD sage inches", f("C").totalInches, 7.75);
  check("DD bg big starters", f("A").pieces[0].count, 18);
  check("DD bg HST starters", f("A").pieces[1].count, 18);
  check("DD bg plain squares", f("A").pieces[2].count, 36);
  check("DD bg inches", f("A").totalInches, 20.625 + 7.75 + 10.5);
  const sash = calculateYardage({ ...s, quiltWidth: 50, quiltHeight: 50, sashingWidth: 2 });
  check("DD sashed blocks", f("E").pieces[0].count > 0 && (sash.fabrics.find(x => x.fabric === "E")?.pieces[0].count ?? 0), 18);
  check("DD sashing strips", sash.fabrics.find(x => x.fabric === "D")?.pieces[0].count ?? 0, 12);
  check("DD sashing intersections", sash.fabrics.find(x => x.fabric === "D")?.pieces[1].count ?? 0, 4);
}

console.log("\n=== Arkansas Crossroads: 48×48, 12\" block ===");
{
  const s = { ...base(), pattern: "arkansas-crossroads" as const, quiltWidth: 48, quiltHeight: 48, blockSize: 12, borderWidth: 0, sashingWidth: 0 };
  // 16 blocks. Unit 3" → squares 3.5", 12/strip; 64 squares → 6 strips = 21".
  // HSTs: 2 starting squares/block/fabric = 32 at 3.875", 10/strip → 4 strips = 15.5".
  const r = calculateYardage(s);
  const f = (k: string) => r.fabrics.find(x => x.fabric === k)!;
  for (const k of ["A", "B", "C"]) {
    check(`AC ${k} squares`, f(k).pieces[0].count, 64);
    check(`AC ${k} size`, f(k).pieces[0].w, 3.5);
    check(`AC ${k} inches`, f(k).totalInches, 21);
  }
  for (const k of ["D", "E"]) {
    check(`AC ${k} HST squares`, f(k).pieces[0].count, 32);
    check(`AC ${k} HST size`, f(k).pieces[0].w, 3.875);
    check(`AC ${k} inches`, f(k).totalInches, 15.5);
  }
  const alt = calculateYardage({ ...s, blockLayout: "alternating" as const });
  check("AC alternating same yardage", alt.fabrics.find(x => x.fabric === "A")!.totalInches, 21);
}

// =========================================================================
// DOMINO CHICKEN FOOT
// =========================================================================
console.log("\n=== Domino Chicken Foot: 45×45, 15\" block ===");
{
  const s = { ...base(), pattern: "domino-chicken-foot" as const, quiltWidth: 45, quiltHeight: 45, blockSize: 15, borderWidth: 0, sashingWidth: 0 };
  // 9 blocks, unit 3". A: 45 squares @3.5 (12/strip → 4 strips = 14") +
  // 36 HST @3.875 (10/strip → 4 strips = 15.5") = 29.5".
  // B: 18 squares (2 strips = 7") + 18 bars 9.5×3.5 (4/strip → 5 strips = 17.5") + 36 HST (15.5") = 40".
  // C: 36 HST = 15.5".
  const r = calculateYardage(s);
  const f = (k: string) => r.fabrics.find(x => x.fabric === k)!;
  const pc = (k: string, label: string) => f(k).pieces.find(p => p.label.startsWith(label))!;
  check("DCF A squares", pc("A", "Plain").count, 45);
  check("DCF A HST", pc("A", "HST").count, 36);
  check("DCF A inches", f("A").totalInches, 29.5);
  check("DCF B squares", pc("B", "Plain").count, 18);
  check("DCF B bars", pc("B", "Ring").count, 18);
  check("DCF B bar length", Math.max(pc("B", "Ring").w, pc("B", "Ring").h), 9.5);
  check("DCF B inches", f("B").totalInches, 40);
  check("DCF C HST", pc("C", "HST").count, 36);
  check("DCF C HST size", pc("C", "HST").w, 3.875);
  check("DCF C inches", f("C").totalInches, 15.5);
  const alt = calculateYardage({ ...s, blockLayout: "alternating" as const });
  check("DCF alternating same yardage", alt.fabrics.find(x => x.fabric === "B")!.totalInches, 40);
}

// =========================================================================
// DOUBLE PINWHEEL
// =========================================================================
console.log("\n=== Double Pinwheel: 48×60, 12\" block, no sashing ===");
{
  const s = { ...base(), pattern: "double-pinwheel" as const, quiltWidth: 48, quiltHeight: 60, blockSize: 12, borderWidth: 0, sashingWidth: 0 };
  // 4×5 = 20 blocks. 16 HSTs/block = 320 HSTs. Two-at-a-time means
  // 160 starting squares per fabric. Unit finishes 3", so cut size is 3.875".
  // floor(42.5/3.875)=10 per strip; 160 squares need 16 strips = 62".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("DoublePW A starting squares", a.pieces[0].count, 160);
  check("DoublePW A cut size", a.pieces[0].w, 3.875);
  check("DoublePW A strips", a.strips[0].count, 16);
  check("DoublePW A inches", a.totalInches, 62);
  check("DoublePW B mirrors A", b.totalInches, 62);
  check("DoublePW basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Double Pinwheel: 31×9 (3 × 1 blocks with sashing inside), 9\" block, 2\" sashing ===");
{
  const s = { ...base(), pattern: "double-pinwheel" as const, quiltWidth: 31, quiltHeight: 9, blockSize: 9, borderWidth: 0, sashingWidth: 2 };
  // 3×1 = 3 blocks. 24 starting squares per fabric at 3.125".
  // Two vertical sashes at 2.5" × 9.5".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("DoublePW(3) A starting squares", a.pieces[0].count, 24);
  check("DoublePW(3) A cut size", a.pieces[0].w, 3.125);
  check("DoublePW(sash) C count", c.pieces[0].count, 2);
  check("DoublePW(sash) C width", c.pieces[0].h, 2.5);
  check("DoublePW(sash) C length", c.pieces[0].w, 9.5);
}

// =========================================================================
// DISAPPEARING NINE PATCH
// =========================================================================
console.log("\n=== Disappearing Nine Patch: 50×65, 12\" finished block, no border ===");
{
  const s = { ...base(), pattern: "disappearing-nine-patch" as const, blockSize: 12, borderWidth: 0 };
  // 4×5 = 20 finished blocks. Starting block = 13" (12 + 1).
  // patchFinished = 13/3 ≈ 4.3333. cut = 4.8333.
  // A: 5*20 = 100 squares. Per strip floor(42.5/4.8333) = 8. Strips = ceil(100/8) = 13.
  //    Inches = 13 * 4.8333... = 62.8333...
  // B: 4*20 = 80 squares. Strips = ceil(80/8) = 10. Inches = 10 * 4.8333 = 48.333.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const expectedCut = 13/3 + 0.5;
  check("D9P A count", a.pieces[0].count, 100);
  check("D9P A cut size", a.pieces[0].w, expectedCut);
  check("D9P A strips", a.strips[0].count, 13);
  check("D9P A inches", a.totalInches, 13 * expectedCut, 0.001);
  check("D9P B count", b.pieces[0].count, 80);
  check("D9P B strips", b.strips[0].count, 10);
  check("D9P B inches", b.totalInches, 10 * expectedCut, 0.001);
  check("D9P basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Disappearing Nine Patch: starting block math (8\" final → 9\" starting) ===");
{
  const s = { ...base(), pattern: "disappearing-nine-patch" as const, quiltWidth: 32, quiltHeight: 32, blockSize: 8, borderWidth: 0 };
  // 4×4 = 16 blocks. Starting = 9", patch finished = 3", cut = 3.5".
  // A: 80 squares. Per strip floor(42.5/3.5)=12. Strips = ceil(80/12)=7. Inches=7*3.5=24.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("D9P 8\" cut size", a.pieces[0].w, 3.5);
  check("D9P 8\" A count", a.pieces[0].count, 80);
  check("D9P 8\" A strips", a.strips[0].count, 7);
  check("D9P 8\" A inches", a.totalInches, 24.5);
}

console.log("\n=== Disappearing Nine Patch: shared fabric on both sections ===");
{
  const s = {
    ...base(), pattern: "disappearing-nine-patch" as const, blockSize: 12, borderWidth: 0,
    assignments: { center: "A" as FabricKey, outer: "A" as FabricKey },
  };
  // All 9 squares per block are A. 9*20 = 180 squares — but addSquares is
  // called twice (5*20=100 then 4*20=80), so two buckets exist with the same
  // cut size, summing to 180 pieces and 23 strips total (13 + 10).
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const totalPieces = a.pieces.reduce((acc, p) => acc + p.count, 0);
  check("D9P shared A total pieces", totalPieces, 180);
  const totalStrips = a.strips.reduce((acc, sp) => acc + sp.count, 0);
  check("D9P shared A total strips", totalStrips, 23);
}

console.log("\n=== Disappearing Nine Patch: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "disappearing-nine-patch" as const, blockSize: 12, borderWidth: 0, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing C: vSash=15, hSash=16, total=31 at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("D9P(sash) C sashing strip count", c.pieces[0].count, 31);
  check("D9P(sash) C strip width", c.pieces[0].h, 2.5);
  check("D9P(sash) C strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// SQUARES ON POINT
// =========================================================================
console.log("\n=== Squares on Point: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "squares-on-point" as const, blockSize: 12, borderWidth: 0 };
  // 4×5 = 20 blocks.
  // centerCut = 12/√2 + 0.5 ≈ 8.9853. Per strip floor(42.5/8.9853)=4. Strips=ceil(20/4)=5.
  //   Inches = 5 * 8.9853 ≈ 44.9264.
  // cornerCut = 12/2 + 0.875 = 6.875. Count = 2*20 = 40.
  //   Per strip floor(42.5/6.875)=6. Strips=ceil(40/6)=7. Inches=7*6.875=48.125.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const expectedCenterCut = 12 / Math.SQRT2 + 0.5;
  check("SoP A on-point count", a.pieces[0].count, 20);
  check("SoP A center cut size", a.pieces[0].w, expectedCenterCut, 0.0001);
  check("SoP A strips", a.strips[0].count, 5);
  check("SoP A inches", a.totalInches, 5 * expectedCenterCut, 0.001);
  check("SoP B corner-square count", b.pieces[0].count, 40);
  check("SoP B corner cut size", b.pieces[0].w, 6.875);
  check("SoP B strips", b.strips[0].count, 7);
  check("SoP B inches", b.totalInches, 48.125);
  check("SoP basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Squares on Point: square & bg share fabric A ===");
{
  const s = {
    ...base(), pattern: "squares-on-point" as const, blockSize: 12, borderWidth: 0,
    assignments: { square: "A" as FabricKey, bg: "A" as FabricKey },
  };
  // A holds both buckets — different cut sizes, 2 buckets retained.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("SoP shared A bucket count", a.pieces.length, 2);
  const totalPieces = a.pieces.reduce((acc, p) => acc + p.count, 0);
  check("SoP shared A total pieces", totalPieces, 60); // 20 + 40
  const expectedCenterCut = 12 / Math.SQRT2 + 0.5;
  check("SoP shared A inches", a.totalInches, 5 * expectedCenterCut + 48.125, 0.001);
}

console.log("\n=== Squares on Point: 8\" block ===");
{
  const s = { ...base(), pattern: "squares-on-point" as const, quiltWidth: 32, quiltHeight: 32, blockSize: 8, borderWidth: 0 };
  // 4×4 = 16 blocks.
  // centerCut = 8/√2 + 0.5 ≈ 6.1569. Per strip floor(42.5/6.1569)=6. Strips=ceil(16/6)=3.
  // cornerCut = 4 + 0.875 = 4.875. Count = 32. Per strip floor(42.5/4.875)=8. Strips=ceil(32/8)=4. Inches=4*4.875=19.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SoP 8\" A count", a.pieces[0].count, 16);
  check("SoP 8\" A strips", a.strips[0].count, 3);
  check("SoP 8\" B count", b.pieces[0].count, 32);
  check("SoP 8\" B strips", b.strips[0].count, 4);
  check("SoP 8\" B inches", b.totalInches, 19.5);
}

console.log("\n=== Squares on Point: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "squares-on-point" as const, blockSize: 12, borderWidth: 0, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing C: vSash=15, hSash=16, total=31 at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("SoP(sash) C sashing strip count", c.pieces[0].count, 31);
  check("SoP(sash) C strip width", c.pieces[0].h, 2.5);
  check("SoP(sash) C strip length", c.pieces[0].w, 12.5);
}

console.log("\n=== Squares on Point: alternate (reversed) blocks ON ===");
{
  const s = {
    ...base(), pattern: "squares-on-point" as const, blockSize: 12, borderWidth: 0,
    alternateBlocks: true,
  };
  // 4 across × 5 down = 20 blocks → checkerboard split is 10 / 10.
  // A: 10 on-point squares + 2*10 = 20 corner squares.
  // B: 20 corner squares + 10 on-point squares.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SoP(alt) A on-point count", a.pieces[0].count, 10);
  check("SoP(alt) A corner count", a.pieces[1].count, 20);
  check("SoP(alt) B corner count", b.pieces[0].count, 20);
  check("SoP(alt) B on-point count", b.pieces[1].count, 10);
  const totalCenters =
    a.pieces.filter(p => p.label.includes("On-point")).reduce((n, p) => n + p.count, 0) +
    b.pieces.filter(p => p.label.includes("On-point")).reduce((n, p) => n + p.count, 0);
  check("SoP(alt) total on-point squares still 20", totalCenters, 20);
}



// =========================================================================
// PLUS BLOCK
// =========================================================================
console.log("\n=== Plus Block: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "plus-block" as const, blockSize: 12, borderWidth: 0 };
  // 4×5 = 20 blocks. unit = 12/3 = 4. cut = 4.5.
  // A: 5*20 = 100 squares. Per strip floor(42.5/4.5)=9. Strips=ceil(100/9)=12. Inches=12*4.5=54.
  // B: 4*20 = 80 squares. Strips=ceil(80/9)=9. Inches=9*4.5=40.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("PB A center strip count", a.pieces[0].count, 20);
  check("PB A center strip length", a.pieces[0].w, 12.5);
  check("PB A center strip width", a.pieces[0].h, 4.5);
  check("PB A arm square count", a.pieces[1].count, 40);
  check("PB A arm cut size", a.pieces[1].w, 4.5);
  check("PB A inches", a.totalInches, 54);
  check("PB B bg count", b.pieces[0].count, 80);
  check("PB B strips", b.strips[0].count, 9);
  check("PB B inches", b.totalInches, 40.5);
  check("PB basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Plus Block: plus & bg share fabric A — pooled into 1 bucket ===");
{
  const s = {
    ...base(), pattern: "plus-block" as const, blockSize: 12, borderWidth: 0,
    assignments: { plus: "A" as FabricKey, bg: "A" as FabricKey },
  };
  // Same fabric: 20 center strips + 120 arm/corner squares.
  // Center strips need 7 WOF strips; squares need 14: 21 × 4.5 = 94.5".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const totalPieces = a.pieces.reduce((acc, p) => acc + p.count, 0);
  check("PB shared A total pieces", totalPieces, 140);
  check("PB shared A center strips", a.pieces[0].count, 20);
  check("PB shared A remaining squares", a.pieces[1].count, 120);
  const totalStrips = a.strips.reduce((acc, sp) => acc + sp.count, 0);
  check("PB shared A total strips", totalStrips, 21);
  check("PB shared A inches", a.totalInches, 21 * 4.5);
}

console.log("\n=== Plus Block: 9\" block ===");
{
  const s = { ...base(), pattern: "plus-block" as const, quiltWidth: 27, quiltHeight: 36, blockSize: 9, borderWidth: 0 };
  // 3×4 = 12 blocks. unit=3, cut=3.5.
  // A: 5*12 = 60 squares. Per strip floor(42.5/3.5)=12. Strips=ceil(60/12)=5. Inches=5*3.5=17.5.
  // B: 4*12 = 48 squares. Strips=ceil(48/12)=4. Inches=4*3.5=14.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("PB 9\" A center count", a.pieces[0].count, 12);
  check("PB 9\" A center length", a.pieces[0].w, 9.5);
  check("PB 9\" A arm count", a.pieces[1].count, 24);
  check("PB 9\" A inches", a.totalInches, 17.5);
  check("PB 9\" B count", b.pieces[0].count, 48);
  check("PB 9\" B strips", b.strips[0].count, 4);
  check("PB 9\" B inches", b.totalInches, 14);
}

console.log("\n=== Plus Block: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "plus-block" as const, blockSize: 12, borderWidth: 0, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5 = 20 blocks. Sashing C (default): vSash=15, hSash=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("PB(sash) A center strip count", a.pieces[0].count, 20);
  check("PB(sash) A arm square count", a.pieces[1].count, 40);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("PB(sash) C sashing strip count", c.pieces[0].count, 31);
  check("PB(sash) C strip width", c.pieces[0].h, 2.5);
  check("PB(sash) C strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// BEAR PAW
// =========================================================================
console.log("\n=== Bear Paw: 54×68 (4 × 5 blocks with sashing inside), 12\" block, 2\" sashing, no border ===");
{
  const s = {
    ...base(),
    pattern: "bear-paw" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { pad: "A" as FabricKey, claws: "B" as FabricKey, bg: "C" as FabricKey, sashing: "F" as FabricKey, cornerstone: "G" as FabricKey },
  };
  // Between-blocks sashing: block count driven by quilt/block, sashing grows the quilt.
  // cols=floor(50/12)=4, rows=floor(65/12)=5 → 20 blocks.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("BP A pad count (20 blocks * 4)", a.pieces[0].count, 80);
  // Sashing F (between blocks only): vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31.
  const f = r.fabrics.find(x => x.fabric === "F")!;
  check("BP sashing strip count", f.pieces[0].count, 31);
  check("BP sashing cut length", f.pieces[0].w, 12.5);
  check("BP sashing cut width", f.pieces[0].h, 2.5);
  // Cornerstones G (interior intersections only): (4-1)*(5-1)=12 squares at 2.5"
  const g = r.fabrics.find(x => x.fabric === "G")!;
  check("BP cornerstone count", g.pieces[0].count, 12);
  check("BP cornerstone cut size", g.pieces[0].w, 2.5);
  check("BP basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Bear Paw: sashing & background share fabric C — totals must merge ===");
{
  const s = {
    ...base(),
    pattern: "bear-paw" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    // Default assignments: bg=C, sashing=C, cornerstone=C — all merge into Fabric C
    assignments: { pad: "A" as FabricKey, claws: "B" as FabricKey, bg: "C" as FabricKey, sashing: "C" as FabricKey, cornerstone: "C" as FabricKey },
  };
  const r = calculateYardage(s);
  // Sanity: only 3 fabric requirements (A pad, B claws+center, C bg+sashing+cornerstone).
  check("BP merged-C fabric requirement count", r.fabrics.length, 3);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  // Independent expected calc (20 blocks, between-blocks sashing):
  //   bg HST starting squares: 16 * 20 = 320
  //   bg corner squares:        4 * 20 = 80
  //   in-block sashing rects:   4 * 20 = 80
  //   perimeter sashing:        31  ((4-1)*5 + (5-1)*4)
  //   cornerstone squares:      12  ((4-1)*(5-1))
  // Total piece groups in C should be 5 (each addSquares/addRails appends one bucket).
  check("BP merged-C bucket count", c.pieces.length, 5);
  const total = c.pieces.reduce((acc, p) => acc + p.count, 0);
  check("BP merged-C total pieces (320+80+80+31+12)", total, 320 + 80 + 80 + 31 + 12);
  // totalInches must equal sum of each bucket's strip-pack contribution; just
  // assert it's > 0 and yards rounded up to 0.25.
  if (c.totalInches <= 0) failures.push("BP merged-C inches not positive");
  if ((c.yards * 4) % 1 !== 0) failures.push("BP merged-C yards not on a 0.25 boundary");
}

console.log("\n=== Bear Paw: 50×65, 12\" block, NO sashing (0\"), no border ===");
{
  const s = {
    ...base(),
    pattern: "bear-paw" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { pad: "A" as FabricKey, claws: "B" as FabricKey, bg: "C" as FabricKey },
  };
  // No sashing → cols=floor(50/12)=4, rows=floor(65/12)=5, blocks=20.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("BP-noSash A pad count (20*4)", a.pieces[0].count, 80);
  // No sashing/cornerstone buckets should exist on any fabric.
  // The in-block sashing rectangles between paws still exist (4 per block, on bg fabric).
  // What must NOT exist: perimeter sashing strips or cornerstone squares.
  const hasPerim = r.fabrics.some(f => f.pieces.some(p => /perimeter sashing/i.test(p.label)));
  const hasCornerBucket = r.fabrics.some(f => f.pieces.some(p => /cornerstone/i.test(p.label)));
  if (hasPerim) failures.push("BP-noSash should not produce perimeter sashing pieces");
  if (hasCornerBucket) failures.push("BP-noSash should not produce cornerstone pieces");
}
// =========================================================================
console.log("\n=== Border: 78×102 (6 × 8 blocks with sashing inside), 4\" border, 9P pattern, 2\" sashing ===");
{
  const s = {
    ...base(), pattern: "nine-patch" as const,
    quiltWidth: 78, quiltHeight: 102, borderWidth: 4, blockSize: 10,
    sashingWidth: 2,
    assignments: { center: "A" as FabricKey, outer: "B" as FabricKey, sashing: "F" as FabricKey, cornerstone: "G" as FabricKey, border: "C" as FabricKey },
  };
  // Inner before border = 70×94. Sashing fits inside the chosen size:
  // across=floor((70+2)/12)=6, down=floor((94+2)/12)=8 → 48 blocks.
  // Sashed inner finished = 6*10+(6-1)*2 = 70 wide, 8*10+(8-1)*2 = 94 tall.
  // Border: sides=2*94=188, topBot=2*(70+8)=156, total=344.
  // Strips=ceil(344/42.5)=9. Cut=4.5. Inches=9*4.5=40.5.
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  const borderLine = c.pieces.find(p => p.label === "Border strips")!;
  check("Border strip count", borderLine.count, 9);
  check("Border cut height", borderLine.h, 4.5);
  check("Border total inches", c.totalInches, 40.5);
}

// =========================================================================
// MATERIALS
// =========================================================================
console.log("\n=== Materials: 60×80 ===");
{
  const s = { ...base(), quiltWidth: 60, quiltHeight: 80 };
  const m = calculateMaterials(s);
  check("Backing W", m.backing.widthIn, 68);
  check("Backing H", m.backing.heightIn, 88);
  check("Backing widths", m.backing.widths, 2);
  check("Backing yards", m.backing.yards, 5.0);
  check("Batting yards", m.batting.yards, 2.5);
  check("Binding strips", m.binding.stripCount, 7);
  check("Binding yards", m.binding.yards, 0.5);
}

// =========================================================================
// SAFETY BUFFER
// =========================================================================
console.log("\n=== Safety buffer: +10% ===");
{
  const s = { ...base(), pattern: "nine-patch" as const, blockSize: 12, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68, safetyBuffer: true };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  // Sashed nine-patch (4×5=20 blocks): A inches=54. With buffer: 54*1.1=59.4, /36≈1.65, ceilQuarter=1.75
  check("9P A yards w/ buffer", a.yards, 1.75);
}

// =========================================================================
// EDGE: tiny quilt
// =========================================================================
console.log("\n=== Edge: 5\" quilt with 12\" block (subprime, but must produce 1 block) ===");
{
  const s = { ...base(), pattern: "nine-patch" as const, quiltWidth: 5, quiltHeight: 5, blockSize: 12 };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("Tiny: A count = 5*1", a.pieces[0].count, 5);
}

// =========================================================================
// CROSS-CHECK: Does the displayed "actualW × actualH" match block math?
// =========================================================================
console.log("\n=== Cross-check: actual size derived consistently ===");
{
  // 50×65 quilt, 12" block, 3" border:
  // innerW=44, innerH=59. blocksA=floor(44/12)=3, blocksD=floor(59/12)=4.
  // actualW=3*12+6=42, actualH=4*12+6=54
  const s = { ...base(), pattern: "nine-patch" as const, blockSize: 12, borderWidth: 3 };
  const innerW = s.quiltWidth - 2*s.borderWidth;
  const innerH = s.quiltHeight - 2*s.borderWidth;
  const ba = Math.max(1, Math.floor(innerW/s.blockSize));
  const bd = Math.max(1, Math.floor(innerH/s.blockSize));
  check("Block count A direction", ba, 3);
  check("Block count D direction", bd, 4);
  const actualW = ba*s.blockSize + 2*s.borderWidth;
  const actualH = bd*s.blockSize + 2*s.borderWidth;
  check("actualW", actualW, 42);
  check("actualH", actualH, 54);
  // Now the calculator should use the SAME 12 blocks (3*4):
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  // Center for 12 blocks = 5*12=60 squares. Cut=4.5. Per strip=9. Strips=ceil(60/9)=7.
  check("Calc uses 12 blocks (60 center)", a.pieces[0].count, 60);
  check("Calc strips", a.strips[0].count, 7);
}

// =========================================================================
// PER-STRIP COUNT consistency: sub-cut count on the LAST strip
// (results.tsx caps the last strip's sub-cuts to remaining; verify this never
// produces > perStripMax or < remainder)
// =========================================================================
console.log("\n=== UI/calc consistency: same selvage allowance everywhere ===");
{
  // Cut size 14.5 used to expose a real bug: yardage.ts allocated for 2/strip,
  // results.tsx drew 3/strip → user would be one strip short. Now both must
  // route through piecesPerStrip() / usableFabricWidth().
  const { piecesPerStrip, usableFabricWidth } = await import("/dev-server/src/lib/yardage");
  for (const cut of [4.5, 12.5, 13, 14.5, 21]) {
    const ppsNew = piecesPerStrip(cut, 44);
    const ppsOld = Math.max(1, Math.floor((44 - 0.5) / cut)); // the buggy local formula
    if (ppsNew !== ppsOld) {
      console.log(`  Cut ${cut}": shared=${ppsNew}/strip, old buggy local=${ppsOld}/strip — fix prevents divergence`);
    }
    check(`piecesPerStrip(${cut}, 44)`, ppsNew, Math.floor(42.5 / cut));
  }
  check("usableFabricWidth(44)", usableFabricWidth(44), 42.5);
}

// =========================================================================
// IRISH CHAIN — single chain, 2 fabrics, alternating chain + plain blocks
// =========================================================================
console.log("\n=== Irish Chain: 81×81, 9\" block, no border (matches the 81×81 reference quilt) ===");
{
  const s = { ...base(), pattern: "irish-chain" as const, quiltWidth: 81, quiltHeight: 81, blockSize: 9, borderWidth: 0 };
  // 9×9 = 81 blocks. chain = ceil(81/2)=41, plain = floor(81/2)=40.
  // smallCut = 9/3 + 0.5 = 3.5". plainCut = 9 + 0.5 = 9.5".
  // Chain (B): 5 * 41 = 205 small squares at 3.5". Per strip floor(42.5/3.5)=12.
  //   Strips = ceil(205/12) = 18. Inches = 18*3.5 = 63.
  // Background (A) small: 4 * 41 = 164 squares at 3.5". Strips = ceil(164/12)=14.
  //   Inches = 14*3.5 = 49.
  // Background (A) plain: 40 squares at 9.5". Per strip floor(42.5/9.5)=4.
  //   Strips = ceil(40/4) = 10. Inches = 10*9.5 = 95.
  // A total inches = 49 + 95 = 144.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("IC chain B count", b.pieces[0].count, 205);
  check("IC chain B cut", b.pieces[0].w, 3.5);
  check("IC chain B strips", b.strips[0].count, 18);
  check("IC chain B inches", b.totalInches, 63);
  check("IC bg A bucket count", a.pieces.length, 2);
  check("IC bg A small count", a.pieces[0].count, 164);
  check("IC bg A small cut", a.pieces[0].w, 3.5);
  check("IC bg A plain count", a.pieces[1].count, 40);
  check("IC bg A plain cut", a.pieces[1].w, 9.5);
  check("IC bg A inches", a.totalInches, 144);
  check("IC basics glossary attached", r.basics?.length ?? 0, 5);
}

console.log("\n=== Irish Chain: ODD count (3×3 = 9) — corner is chain ===");
{
  const s = { ...base(), pattern: "irish-chain" as const, quiltWidth: 27, quiltHeight: 27, blockSize: 9, borderWidth: 0 };
  // 3×3 = 9 blocks → chain = 5, plain = 4. Chain B: 25 small. Bg A: 20 small + 4 plain.
  const r = calculateYardage(s);
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("IC odd chain B count", b.pieces[0].count, 25);
  check("IC odd bg A small count", a.pieces[0].count, 20);
  check("IC odd bg A plain count", a.pieces[1].count, 4);
}

// =========================================================================
// SAWTOOTH STAR — 4×4 grid, 1 center + 4 corners + 8 HSTs per block
// =========================================================================
console.log("\n=== Sawtooth Star: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "sawtooth-star" as const, blockSize: 12 };
  // 4×5=20 blocks. u=3. centerCut=6.5, cornerCut=3.5, hstCut=3.875.
  // Star A: 20 centers @6.5 (per strip floor(42.5/6.5)=6, strips=ceil(20/6)=4, inches=26)
  //         + 160 HST squares @3.875 (per strip floor(42.5/3.875)=10, strips=16, inches=62) → 88
  // BG B:  80 corners @3.5 (per strip 12, strips=7, inches=24.5)
  //         + 160 HST squares @3.875 (strips=16, inches=62) → 86.5
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SS-star A pieces buckets", a.pieces.length, 2);
  check("SS-star A center count", a.pieces[0].count, 20);
  check("SS-star A center cut", a.pieces[0].w, 6.5);
  check("SS-star A HST count", a.pieces[1].count, 160);
  check("SS-star A HST cut", a.pieces[1].w, 3.875);
  check("SS-star A inches", a.totalInches, 88);
  check("SS-star B pieces buckets", b.pieces.length, 2);
  check("SS-star B corner count", b.pieces[0].count, 80);
  check("SS-star B corner cut", b.pieces[0].w, 3.5);
  check("SS-star B HST count", b.pieces[1].count, 160);
  check("SS-star B inches", b.totalInches, 86.5);
}

console.log("\n=== Sawtooth Star: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "sawtooth-star" as const, blockSize: 12, sashingWidth: 2, quiltWidth: 54, quiltHeight: 68 };
  // 4×5=20 blocks. Sashing C: vSash=15, hSash=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("SS-star(sash) C strip count", c.pieces[0].count, 31);
  check("SS-star(sash) C strip width", c.pieces[0].h, 2.5);
  check("SS-star(sash) C strip length", c.pieces[0].w, 12.5);
}

console.log("\n=== Sawtooth Star: 50×65, 12\" block, contrasting center fabric (C) ===");
{
  // Assigning a different fabric to the center square should move the 1 center
  // square per block to that fabric and leave the HST star squares on A.
  const s = {
    ...base(),
    pattern: "sawtooth-star" as const,
    blockSize: 12,
    assignments: { star: "A", center: "C", bg: "B" } as Record<string, FabricKey>,
  };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("SS-star(center) A buckets", a.pieces.length, 1);
  check("SS-star(center) A HST count", a.pieces[0].count, 160);
  check("SS-star(center) A HST cut", a.pieces[0].w, 3.875);
  check("SS-star(center) C buckets", c.pieces.length, 1);
  check("SS-star(center) C center count", c.pieces[0].count, 20);
  check("SS-star(center) C center cut", c.pieces[0].w, 6.5);
  check("SS-star(center) B corner count", b.pieces[0].count, 80);
  check("SS-star(center) B HST count", b.pieces[1].count, 160);
}

// =========================================================================
// CHURN DASH — 3×3 grid, 1 center + 4 HST corners + 4 bar units
// =========================================================================
console.log("\n=== Churn Dash: 50×65, 12\" block, no border ===");
{
  const s = { ...base(), pattern: "churn-dash" as const, blockSize: 12 };
  // 4×5=20 blocks. unit=4. centerCut=4.5, hstCut=4.875, barLong=4.5, barShort=2.5.
  // Default assignments (4 fabrics, per reference): corners=A, bg=B, bars=C, center=D.
  const r = calculateYardage(s);
  const f = (k: string) => r.fabrics.find(x => x.fabric === k)!;
  check("CD A bucket count", f("A").pieces.length, 1);
  check("CD A HST count", f("A").pieces[0].count, 40);
  check("CD A HST size", f("A").pieces[0].w, 4.875);
  check("CD B bucket count", f("B").pieces.length, 2);
  check("CD B HST count", f("B").pieces[0].count, 40);
  check("CD B bar count", f("B").pieces[1].count, 80);
  check("CD C bar count", f("C").pieces[0].count, 80);
  check("CD C bar long", f("C").pieces[0].w, 4.5);
  check("CD C bar short", f("C").pieces[0].h, 2.5);
  check("CD D center count", f("D").pieces[0].count, 20);
  check("CD D center size", f("D").pieces[0].w, 4.5);
}

console.log("\n=== Churn Dash: 50×65, 12\" block, no border, 2\" sashing ===");
{
  const s = { ...base(), pattern: "churn-dash" as const, blockSize: 12, sashingWidth: 2 };
  // 3×4 blocks fit: 17 segments and 6 same-fabric intersection squares.
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "E")!;
  check("CD(sash) E strip count", c.pieces[0].count, 17);
  check("CD(sash) E intersections", c.pieces[1].count, 6);
  check("CD(sash) C strip width", c.pieces[0].h, 2.5);
  check("CD(sash) C strip length", c.pieces[0].w, 12.5);
}



// =========================================================================
// FRIENDSHIP STAR — 3×3 block, 1 center + 4 corners + 4 HSTs (star points)
// =========================================================================
console.log("\n=== Friendship Star: 50×65, 12\" block, no border, no sashing, distinct A/B/C ===");
{
  const s = {
    ...base(),
    pattern: "friendship-star" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { center: "A", points: "B", bg: "C" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. u = 12/3 = 4. centerCut=4.5, hstCut=4.875, cornerCut=4.5.
  // A (center): 20 centers @4.5. Per strip floor(42.5/4.5)=9. Strips=ceil(20/9)=3. Inches=3*4.5=13.5.
  // B (points): 80 HST squares @4.875. Per strip floor(42.5/4.875)=8. Strips=ceil(80/8)=10. Inches=10*4.875=48.75.
  // C (bg): 80 corners @4.5 + 80 HSTs @4.875. corner strips=ceil(80/9)=9 → 9*4.5=40.5; hst strips=ceil(80/8)=10 → 10*4.875=48.75. Total inches=89.25.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("FS A center count", a.pieces[0].count, 20);
  check("FS A cut size", a.pieces[0].w, 4.5);
  check("FS A strips", a.strips[0].count, 3);
  check("FS A inches", a.totalInches, 13.5);
  check("FS B points count", b.pieces[0].count, 80);
  check("FS B cut size", b.pieces[0].w, 4.875);
  check("FS B strips", b.strips[0].count, 10);
  check("FS B inches", b.totalInches, 48.75);
  check("FS C bucket count", c.pieces.length, 2);
  check("FS C corner count", c.pieces[0].count, 80);
  check("FS C corner cut", c.pieces[0].w, 4.5);
  check("FS C HST count", c.pieces[1].count, 80);
  check("FS C HST cut", c.pieces[1].w, 4.875);
  check("FS C total inches", c.totalInches, 89.25);
  check("FS C yards", c.yards, ceilQuarter(89.25/36));
  check("FS no D (no border, no sashing)", r.fabrics.find(f => f.fabric === "D") ? 1 : 0, 0);
}

console.log("\n=== Friendship Star: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "friendship-star" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { center: "A", points: "B", bg: "C", sashing: "D" } as Record<string, FabricKey>,
  };
  // Sashing D: vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const d = r.fabrics.find(f => f.fabric === "D")!;
  check("FS(sash) D strip count", d.pieces[0].count, 31);
  check("FS(sash) D strip width", d.pieces[0].h, 2.5);
  check("FS(sash) D strip length", d.pieces[0].w, 12.5);
}

console.log("\n=== Friendship Star: two-fabric look (center === points = B) — verify pooling ===");
{
  const s = {
    ...base(),
    pattern: "friendship-star" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { center: "B", points: "B", bg: "C" } as Record<string, FabricKey>,
  };
  // B pools: 20 centers @4.5 + 80 HSTs @4.875.
  //   center strips = ceil(20/9)=3 → 3*4.5 = 13.5"
  //   hst strips    = ceil(80/8)=10 → 10*4.875 = 48.75"
  //   total = 62.25"  → yards = ceilQuarter((62.25)/36)
  const r = calculateYardage(s);
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("FS pool: B bucket count", b.pieces.length, 2);
  check("FS pool: B center count", b.pieces[0].count, 20);
  check("FS pool: B HST count", b.pieces[1].count, 80);
  check("FS pool: B total inches", b.totalInches, 62.25);
  check("FS pool: B yards (rounded once after pooling)", b.yards, ceilQuarter(62.25/36));
  check("FS pool: A absent", r.fabrics.find(f => f.fabric === "A") ? 1 : 0, 0);
}

console.log("\n=== Friendship Star: small 9\" block edge case (u=3) ===");
{
  const s = {
    ...base(),
    pattern: "friendship-star" as const,
    quiltWidth: 27, quiltHeight: 27,
    blockSize: 9,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { center: "A", points: "B", bg: "C" } as Record<string, FabricKey>,
  };
  // 3×3 = 9 blocks. u=3. centerCut=3.5, hstCut=3.875.
  // A: 9 centers @3.5. Per strip floor(42.5/3.5)=12. Strips=ceil(9/12)=1. Inches=3.5.
  // B: 36 HSTs @3.875. Per strip floor(42.5/3.875)=10. Strips=ceil(36/10)=4. Inches=4*3.875=15.5.
  // C: 36 corners @3.5 + 36 HSTs @3.875. corner strips=ceil(36/12)=3 → 10.5; hst strips=ceil(36/10)=4 → 15.5; total=26.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("FS9 A strips", a.strips[0].count, 1);
  check("FS9 A inches", a.totalInches, 3.5);
  check("FS9 B strips", b.strips[0].count, 4);
  check("FS9 B inches", b.totalInches, 15.5);
  check("FS9 C total inches", c.totalInches, 26);
}


// =========================================================================
// SNOWBALL BLOCK — permanent A/B checkerboard role-swap
// =========================================================================
console.log("\n=== Snowball Block: 50×65, 12\" block, 4\" corner, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "snowball-block" as const,
    blockSize: 12, cornerAccentSize: 4,
    borderWidth: 0, sashingWidth: 0,
    assignments: { mainA: "A", mainB: "B" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. even=10, odd=10. mainCut=12.5, cornerCut=4.5.
  // A: 10 mains @12.5 — per strip floor(42.5/12.5)=3 → 4 strips × 12.5 = 50.
  //    40 corners @4.5 — per strip floor(42.5/4.5)=9 → ceil(40/9)=5 × 4.5 = 22.5.
  //    Total A = 72.5.
  // B mirrors A → 72.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SB A bucket count", a.pieces.length, 2);
  check("SB A main count", a.pieces[0].count, 10);
  check("SB A corner count", a.pieces[1].count, 40);
  check("SB A inches", a.totalInches, 72.5);
  check("SB B mirrors A inches", b.totalInches, 72.5);
  check("SB no sashing C", r.fabrics.find(f => f.fabric === "C") ? 1 : 0, 0);
}

console.log("\n=== Snowball Block: 54×68 (4 × 5 blocks with sashing inside), 12\" block, 4\" corner, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "snowball-block" as const,
    blockSize: 12, cornerAccentSize: 4,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { mainA: "A", mainB: "B", sashing: "C" } as Record<string, FabricKey>,
  };
  // Sashing C: vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("SB(sash) C strip count", c.pieces[0].count, 31);
  check("SB(sash) C strip width", c.pieces[0].h, 2.5);
  check("SB(sash) C strip length", c.pieces[0].w, 12.5);
}

console.log("\n=== Snowball Block: 36×60, 12\" block, 4\" corner — ODD total blocks (3×5=15) ===");
{
  const s = {
    ...base(),
    pattern: "snowball-block" as const,
    quiltWidth: 36, quiltHeight: 60,
    blockSize: 12, cornerAccentSize: 4,
    borderWidth: 0, sashingWidth: 0,
    assignments: { mainA: "A", mainB: "B" } as Record<string, FabricKey>,
  };
  // 3×5 = 15 blocks. Walk grid: even=8, odd=7.
  // A: 8 main + 28 corners. B: 7 main + 32 corners.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SB odd: A main count", a.pieces[0].count, 8);
  check("SB odd: A corner count", a.pieces[1].count, 28);
  check("SB odd: B main count", b.pieces[0].count, 7);
  check("SB odd: B corner count", b.pieces[1].count, 32);
  // Total mains = 8+7=15 ✓ ; total corners = 28+32 = 60 = 15*4 ✓
}

console.log("\n=== Snowball Block: small 8\" block, 3\" corner, 24×24 (3×3=9) ===");
{
  const s = {
    ...base(),
    pattern: "snowball-block" as const,
    quiltWidth: 24, quiltHeight: 24,
    blockSize: 8, cornerAccentSize: 3,
    borderWidth: 0, sashingWidth: 0,
    assignments: { mainA: "A", mainB: "B" } as Record<string, FabricKey>,
  };
  // 3×3 = 9. even=5 (corners + center), odd=4.
  // mainCut=8.5, cornerCut=3.5.
  // A: 5 mains @8.5 — per strip floor(42.5/8.5)=5 → ceil(5/5)=1 strip × 8.5 = 8.5.
  //    16 corners @3.5 — per strip floor(42.5/3.5)=12 → ceil(16/12)=2 × 3.5 = 7.0.
  //    Total A = 15.5.
  // B: 4 mains @8.5 → 1 strip × 8.5 = 8.5. 20 corners @3.5 → ceil(20/12)=2 × 3.5 = 7.0. Total B = 15.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SB small: A main count", a.pieces[0].count, 5);
  check("SB small: A corner count", a.pieces[1].count, 16);
  check("SB small: A inches", a.totalInches, 15.5);
  check("SB small: B main count", b.pieces[0].count, 4);
  check("SB small: B corner count", b.pieces[1].count, 20);
  check("SB small: B inches", b.totalInches, 15.5);
}


// =========================================================================
// FOUR PATCH
// =========================================================================
console.log("\n=== Four Patch: 50×65, 12\" block, no border, no sashing, 4 distinct fabrics ===");
{
  const s = {
    ...base(),
    pattern: "four-patch" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { topLeft: "A", topRight: "B", bottomLeft: "D", bottomRight: "C" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. u=6, cut=6.5. Per strip floor(42.5/6.5)=6. Strips=ceil(20/6)=4.
  // Inches per fabric = 4*6.5 = 26.
  const r = calculateYardage(s);
  for (const fab of ["A","B","C","D"] as FabricKey[]) {
    const f = r.fabrics.find(x => x.fabric === fab)!;
    check(`4P ${fab} count`, f.pieces[0].count, 20);
    check(`4P ${fab} cut`, f.pieces[0].w, 6.5);
    check(`4P ${fab} strips`, f.strips[0].count, 4);
    check(`4P ${fab} inches`, f.totalInches, 26);
  }
}

console.log("\n=== Four Patch: shared fabric — A in two positions pools to 2× count ===");
{
  const s = {
    ...base(),
    pattern: "four-patch" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { topLeft: "A", topRight: "B", bottomLeft: "B", bottomRight: "A" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. A holds TL + BR = 2 positions → 40 squares. B holds TR + BL → 40.
  // cut 6.5. per strip 6. Strips=ceil(40/6)=7. Inches=7*6.5=45.5.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("4P shared A count", a.pieces[0].count, 40);
  check("4P shared A strips", a.strips[0].count, 7);
  check("4P shared A inches", a.totalInches, 45.5);
  check("4P shared B count", b.pieces[0].count, 40);
  check("4P shared B inches", b.totalInches, 45.5);
  check("4P shared no C", r.fabrics.find(f => f.fabric === "C") ? 1 : 0, 0);
  check("4P shared no D", r.fabrics.find(f => f.fabric === "D") ? 1 : 0, 0);
}

console.log("\n=== Four Patch: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "four-patch" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { topLeft: "A", topRight: "B", bottomLeft: "D", bottomRight: "C", sashing: "E" } as Record<string, FabricKey>,
  };
  // vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const e = r.fabrics.find(f => f.fabric === "E")!;
  check("4P(sash) E strip count", e.pieces[0].count, 31);
  check("4P(sash) E strip width", e.pieces[0].h, 2.5);
  check("4P(sash) E strip length", e.pieces[0].w, 12.5);
}


// =========================================================================
// AUTUMN TINTS — 4×4 grid of 16 plain squares. Per block: A=8, B=4, C=2, D=2.
// =========================================================================
console.log("\n=== Autumn Tints: 50×65, 12\" block, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "autumn-tints" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 4×5 = 20 blocks. u = 3, cut = 3.5. Per strip floor(42.5/3.5) = 12.
  // A (grid-optimized): two 2×2 corners per block → 2*20=40 large squares
  //   cut 2*3+0.5=6.5". perStrip floor(42.5/6.5)=6 → strips=7 → inches=45.5.
  // B: 4*20=80  squares → strips=ceil(80/12)=7   → inches=7*3.5=24.5.
  // C: 2*20=40  squares → strips=ceil(40/12)=4   → inches=4*3.5=14.
  // D: 2*20=40  squares → strips=ceil(40/12)=4   → inches=4*3.5=14.
  const r = calculateYardage(s);
  const expect: Record<string, [number, number, number]> = {
    A: [40, 7, 45.5],
    B: [80, 7, 24.5],
    C: [40, 4, 14],
    D: [40, 4, 14],
  };
  for (const fab of ["A", "B", "C", "D"] as FabricKey[]) {
    const f = r.fabrics.find((x) => x.fabric === fab)!;
    const [count, strips, inches] = expect[fab];
    check(`AT ${fab} count`, f.pieces[0].count, count);
    check(`AT ${fab} cut`, f.pieces[0].w, fab === "A" ? 6.5 : 3.5);
    check(`AT ${fab} strips`, f.strips[0].count, strips);
    check(`AT ${fab} inches`, f.totalInches, inches);
  }
}

console.log("\n=== Autumn Tints: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "autumn-tints" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: {
      dominant: "A",
      background: "B",
      accent1: "C",
      accent2: "D",
      sashing: "E",
    } as Record<string, FabricKey>,
  };
  // Same block math as above; sashing E: vSash=(4-1)*5=15, hSash=(5-1)*4=16,
  // total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const e = r.fabrics.find((f) => f.fabric === "E")!;
  check("AT(sash) E strip count", e.pieces[0].count, 31);
  check("AT(sash) E strip width", e.pieces[0].h, 2.5);
  check("AT(sash) E strip length", e.pieces[0].w, 12.5);
}

// =========================================================================
// STREAK OF LIGHTNING
// =========================================================================
console.log("\n=== Streak of Lightning: 50×65, 12\" block, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "streak-of-lightning" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { stripe: "A", bg: "B" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. u=6, cut=6.875. perStrip floor(42.5/6.875)=6.
  // Each fabric: 20*2 = 40 squares. strips=ceil(40/6)=7. inches=7*6.875=48.125.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SoL A count", a.pieces[0].count, 40);
  check("SoL A cut", a.pieces[0].w, 6.875);
  check("SoL A strips", a.strips[0].count, 7);
  check("SoL A inches", a.totalInches, 48.125);
  check("SoL B count", b.pieces[0].count, 40);
  check("SoL B inches", b.totalInches, 48.125);
}

console.log("\n=== Streak of Lightning: shared fabric — stripe and bg both A pools to 80 ===");
{
  const s = {
    ...base(),
    pattern: "streak-of-lightning" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { stripe: "A", bg: "A" } as Record<string, FabricKey>,
  };
  // 20 blocks * 4 = 80 squares of A, cut 6.875, perStrip 6 → strips ceil(80/6)=14.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("SoL shared A count", a.pieces[0].count, 80);
  check("SoL shared A strips", a.strips[0].count, 14);
  check("SoL shared no B", r.fabrics.find(f => f.fabric === "B") ? 1 : 0, 0);
}

console.log("\n=== Streak of Lightning: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "streak-of-lightning" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { stripe: "A", bg: "B", sashing: "D" } as Record<string, FabricKey>,
  };
  // vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const d = r.fabrics.find(f => f.fabric === "D")!;
  check("SoL(sash) D strip count", d.pieces[0].count, 31);
  check("SoL(sash) D strip width", d.pieces[0].h, 2.5);
  check("SoL(sash) D strip length", d.pieces[0].w, 12.5);
}


// =========================================================================
// BOW TIE
// =========================================================================
console.log("\n=== Bow Tie: 50×65, 12\" block, no border, no sashing, 3 distinct fabrics ===");
{
  const s = {
    ...base(),
    pattern: "bow-tie" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { mainA: "A", mainB: "B", knot: "D" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. u=6, mainCut=6.5. per strip floor(42.5/6.5)=6.
  // A: 2*20=40 mains. strips=ceil(40/6)=7. inches=7*6.5=45.5.
  // B: same as A → 45.5.
  // Knot: diag=12/2=6, side=6/√2≈4.2426, +0.5=4.7426 → ceil to 1/8 = 4.75.
  // perStrip=floor(42.5/4.75)=8. 20 knots → strips=ceil(20/8)=3. inches=3*4.75=14.25.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const d = r.fabrics.find(f => f.fabric === "D")!;
  check("BT A main count", a.pieces[0].count, 40);
  check("BT A cut", a.pieces[0].w, 6.5);
  check("BT A strips", a.strips[0].count, 7);
  check("BT A inches", a.totalInches, 45.5);
  check("BT B main count", b.pieces[0].count, 40);
  check("BT B inches", b.totalInches, 45.5);
  check("BT D knot count", d.pieces[0].count, 20);
  check("BT D knot cut", d.pieces[0].w, 4.75);
  check("BT D strips", d.strips[0].count, 3);
  check("BT D inches", d.totalInches, 14.25);
}

console.log("\n=== Bow Tie: shared fabric — mainA and mainB both A pools to 80 mains ===");
{
  const s = {
    ...base(),
    pattern: "bow-tie" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { mainA: "A", mainB: "A", knot: "D" } as Record<string, FabricKey>,
  };
  // 80 mains of A at 6.5". perStrip 6 → strips ceil(80/6)=14. inches=14*6.5=91.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("BT shared A count", a.pieces[0].count, 80);
  check("BT shared A strips", a.strips[0].count, 14);
  check("BT shared A inches", a.totalInches, 91);
  check("BT shared no B", r.fabrics.find(f => f.fabric === "B") ? 1 : 0, 0);
}

console.log("\n=== Bow Tie: 54×68 (4 × 5 blocks with sashing inside), 12\" block, no border, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "bow-tie" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { mainA: "A", mainB: "B", knot: "D", sashing: "C" } as Record<string, FabricKey>,
  };
  // vSash=15, hSash=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("BT(sash) C strip count", c.pieces[0].count, 31);
  check("BT(sash) C strip width", c.pieces[0].h, 2.5);
  check("BT(sash) C strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// SHOOFLY — 3×3 grid, 2 fabrics, HST corners pointing inward.
// Block size 12" → u=4" finished. Plain cut = 4.5", HST cut = 4.875".
// Per block: bg = 4 plain + 2 HST squares; accent = 1 center + 2 HST squares.
// =========================================================================
console.log("\n=== Shoofly baseline: 48×60 throw, no sashing, no border, no alt ===");
{
  const s = {
    ...base(),
    pattern: "shoofly" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    alternateBlocks: false,
    assignments: { bg: "A", accent: "B" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. bg: 80 plain @4.5", 40 HST @4.875". accent: 20 center @4.5", 40 HST @4.875".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const aPlain = a.pieces.find(p => /side squares/i.test(p.label))!;
  const aHst = a.pieces.find(p => /HST/i.test(p.label))!;
  const bCenter = b.pieces.find(p => /center/i.test(p.label))!;
  const bHst = b.pieces.find(p => /HST/i.test(p.label))!;
  check("Shoofly A side squares count", aPlain.count, 80);
  check("Shoofly A side squares size", aPlain.w, 4.5);
  check("Shoofly A HST count", aHst.count, 40);
  check("Shoofly A HST size", aHst.w, 4.875);
  check("Shoofly B center count", bCenter.count, 20);
  check("Shoofly B center size", bCenter.w, 4.5);
  check("Shoofly B HST count", bHst.count, 40);
  check("Shoofly B HST size", bHst.w, 4.875);
}

console.log("\n=== Shoofly alternate blocks: 4×5 grid = 10 even + 10 odd ===");
{
  const s = {
    ...base(),
    pattern: "shoofly" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    alternateBlocks: true,
    assignments: { bg: "A", accent: "B" } as Record<string, FabricKey>,
  };
  // Even (10 blocks): A=bg, B=accent → A: 40 plain + 20 HST; B: 10 center + 20 HST.
  // Odd  (10 blocks): B=bg, A=accent → B: 40 plain + 20 HST; A: 10 center + 20 HST.
  // Pooled: A: 40 plain + 10 center + (20+20)=40 HST; B: 40 plain + 10 center + 40 HST.
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const aHst = a.pieces.find(p => /HST/i.test(p.label))!;
  const bHst = b.pieces.find(p => /HST/i.test(p.label))!;
  check("Shoofly alt A HST total", aHst.count, 40);
  check("Shoofly alt B HST total", bHst.count, 40);
  // A has both plain side squares (bg role) AND center squares (flipped role).
  const aPlain = a.pieces.find(p => /side squares/i.test(p.label))!;
  const aCenter = a.pieces.find(p => /center/i.test(p.label))!;
  check("Shoofly alt A plain count", aPlain.count, 40);
  check("Shoofly alt A center count", aCenter.count, 10);
}

console.log("\n=== Shoofly with sashing: 4×5 grid, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "shoofly" as const,
    quiltWidth: 68,
    quiltHeight: 82,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2,
    assignments: { bg: "A", accent: "B", sashing: "C" } as Record<string, FabricKey>,
  };
  // 4 across, 5 down → vSash=3*5=15, hSash=4*4=16, total=31 at 2.5"×12.5".
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  // 60/12=5 across, 72/12=6 down → vSash=4*6=24, hSash=5*5=25, total=49.
  check("Shoofly sash strip count", c.pieces[0].count, 49);
  check("Shoofly sash strip width", c.pieces[0].h, 2.5);
  check("Shoofly sash strip length", c.pieces[0].w, 12.5);
}

// =========================================================================
// RAIL FENCE — JELLY ROLL PRECUT MODE
// railsPerStrip = floor(42 / 6.5) = 6.
// Block size locked to 6". Rails grouped by fabric (3 rail slots).
// =========================================================================
console.log("\n=== Rail Fence jelly roll: small (36×48) ===");
{
  // 36/6=6 across, 48/6=8 down → 48 blocks. 3 rail fabrics each need 48 rails.
  // Strips per fabric = ceil(48/6) = 8. Total strips = 24. Fits in 40-strip roll.
  const s = { ...base(), pattern: "rail-fence" as const, quiltWidth: 36, quiltHeight: 48, blockSize: 6, fabricSource: "jelly-roll" as const, jellyRollStripCount: 40 };
  const p = computePrecutPlan(s)!;
  check("JR small: 3 fabrics", p.fabrics.length, 3);
  check("JR small: A pieces", p.fabrics[0].piecesNeeded, 48);
  check("JR small: A strips", p.fabrics[0].stripsNeeded, 8);
  check("JR small: total strips", p.totalStripsNeeded, 24);
  check("JR small: feasible", p.feasible ? 1 : 0, 1);
  // Yardage calc should NOT include rails (jelly-roll mode skips them).
  const y = calculateYardage(s);
  check("JR small: no rail yardage", y.fabrics.length, 0);
}

console.log("\n=== Rail Fence jelly roll: throw (50×65, 2 fabrics overlap) ===");
{
  // 50/6=8 across, 65/6=10 down → 80 blocks. With rail2=A, rail3=B, rail1=A,
  // Fabric A gets 2×80=160 rails (ceil(160/6)=27 strips), B gets 80 (ceil(80/6)=14).
  // total = 41. Just over the 40-strip roll → infeasible.
  const s = {
    ...base(),
    pattern: "rail-fence" as const,
    quiltWidth: 50, quiltHeight: 65, blockSize: 6,
    fabricSource: "jelly-roll" as const, jellyRollStripCount: 40,
    assignments: { rail1: "A" as FabricKey, rail2: "A" as FabricKey, rail3: "B" as FabricKey },
  };
  const p = computePrecutPlan(s)!;
  check("JR throw: 2 fabrics", p.fabrics.length, 2);
  const a = p.fabrics.find(x => x.fabric === "A")!;
  const b = p.fabrics.find(x => x.fabric === "B")!;
  check("JR throw: A pieces", a.piecesNeeded, 160);
  check("JR throw: A strips", a.stripsNeeded, 27);
  check("JR throw: B pieces", b.piecesNeeded, 80);
  check("JR throw: B strips", b.stripsNeeded, 14);
  check("JR throw: total strips", p.totalStripsNeeded, 41);
  check("JR throw: infeasible vs 40", p.feasible ? 1 : 0, 0);
}

console.log("\n=== Rail Fence jelly roll: yardage mode unchanged ===");
{
  // Sanity: in yardage mode (default), rail yardage still flows through
  // calculateYardage exactly as before — no precut plan returned.
  const s = { ...base(), pattern: "rail-fence" as const, quiltWidth: 36, quiltHeight: 48, blockSize: 6 };
  const p = computePrecutPlan(s);
  check("JR yardage-mode: no precut plan", p === null ? 1 : 0, 1);
  const y = calculateYardage(s);
  // 48 rails × 3 fabrics. railCutLength=6.5, railCutHeight=2.5.
  // perStrip = floor(42.5/6.5)=6. strips per fab = ceil(48/6)=8. Inches=8*2.5=20.
  check("JR yardage-mode: 3 fabrics produced", y.fabrics.length, 3);
  check("JR yardage-mode: A inches", y.fabrics[0].totalInches, 20);
}


// =========================================================================
// JACOB'S LADDER — 6×6 grid: 5 four-patches + 4 HSTs. u = blockSize / 6.
// Per block: 10 A small + 10 B small @ (u+0.5)"; 2 B-HST + 2 C-HST @ (2u+0.875)".
// Block size 12" → u=2", small=2.5", HST=4.875".
// =========================================================================
console.log("\n=== Jacob's Ladder baseline: 48×60 throw, no sashing/border, alt off ===");
{
  const s = {
    ...base(),
    pattern: "jacobs-ladder" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    alternateBlocks: false,
    assignments: { dark: "A", light: "B", ladder: "D" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. A: 200 small @ 2.5". B: 200 small + 40 HST-start @ 4.875".
  // D: 40 HST-start @ 4.875".
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const d = r.fabrics.find(f => f.fabric === "D")!;
  const aSmall = a.pieces.find(p => /Four-patch dark/i.test(p.label))!;
  const bSmall = b.pieces.find(p => /Four-patch light/i.test(p.label))!;
  const bHst = b.pieces.find(p => /background/i.test(p.label))!;
  const dHst = d.pieces.find(p => /ladder accent/i.test(p.label))!;
  check("JL A small count", aSmall.count, 200);
  check("JL A small size", aSmall.w, 2.5);
  check("JL B small count", bSmall.count, 200);
  check("JL B small size", bSmall.w, 2.5);
  check("JL B HST count", bHst.count, 40);
  check("JL B HST size", bHst.w, 4.875);
  check("JL D HST count", dHst.count, 40);
  check("JL D HST size", dHst.w, 4.875);
}


console.log("\n=== Jacob's Ladder with sashing: 4×5 grid, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "jacobs-ladder" as const,
    quiltWidth: 68,
    quiltHeight: 82,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2,
    alternateBlocks: true,
    assignments: { dark: "A", light: "B", ladder: "D", sashing: "C" } as Record<string, FabricKey>,
  };
  // 60/12=5 across, 72/12=6 down → vSash=4*6=24, hSash=5*5=25, total=49.
  const r = calculateYardage(s);
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("JL sash strip count", c.pieces[0].count, 49);
  check("JL sash strip width", c.pieces[0].h, 2.5);
  check("JL sash strip length", c.pieces[0].w, 12.5);
}





// =========================================================================
// CARD TRICK — 3×3 grid: 4 corner HSTs + 4 edge QSTs + 1 center QST per block
// =========================================================================
console.log("\n=== Card Trick: 50×65, 12\" block, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "card-trick" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 4×5=20 blocks. u=4. hstCut=4.875, qstCut=5.25.
  // Per block:
  //   Bg(E): 4 HST + 4 QST → across 20 blocks: 80 HST + 80 QST
  //   Each card (A/B/C/D): 1 HST + 4 QST (3 edge quarters + 1 center)
  //     → across 20 blocks: 20 HST + 80 QST
  const r = calculateYardage(s);
  const e = r.fabrics.find(f => f.fabric === "E")!;
  check("CT E buckets", e.pieces.length, 2);
  check("CT E HST count", e.pieces[0].count, 80);
  check("CT E HST cut", e.pieces[0].w, 4.875);
  check("CT E QST count", e.pieces[1].count, 80);
  check("CT E QST cut", e.pieces[1].w, 5.25);
  for (const fab of ["A", "B", "C", "D"] as FabricKey[]) {
    const f = r.fabrics.find(x => x.fabric === fab)!;
    check(`CT ${fab} buckets`, f.pieces.length, 2);
    check(`CT ${fab} HST count`, f.pieces[0].count, 20);
    check(`CT ${fab} HST cut`, f.pieces[0].w, 4.875);
    check(`CT ${fab} QST count`, f.pieces[1].count, 80);
    check(`CT ${fab} QST cut`, f.pieces[1].w, 5.25);
  }
}

console.log("\n=== Card Trick: 54×68 (4 × 5 blocks with sashing inside), 12\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "card-trick" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { cardA: "A", cardB: "B", cardC: "C", cardD: "D", bg: "E", sashing: "F" } as Record<string, FabricKey>,
  };
  // vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const f = r.fabrics.find(x => x.fabric === "F")!;
  check("CT(sash) F strip count", f.pieces[0].count, 31);
  check("CT(sash) F strip width", f.pieces[0].h, 2.5);
  check("CT(sash) F strip length", f.pieces[0].w, 12.5);
}


// =========================================================================
// OH SUSANNAH — 4×4 grid: 12 plain outer squares + 4 HSTs in center 2×2
// =========================================================================
console.log("\n=== Oh Susannah: 50×65, 12\" block, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "oh-susannah" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 4×5=20 blocks. u=3, plainCut=3.5, hstCut=3.875.
  // Per block:
  //   A: 4 plain + 2 HST starters → 80 plain, 40 HST across 20 blocks
  //   B: 4 plain → 80 plain
  //   C: 4 plain + 2 HST starters → 80 plain, 40 HST
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  check("OS A buckets", A.pieces.length, 2);
  check("OS A plain count", A.pieces[0].count, 80);
  check("OS A plain cut", A.pieces[0].w, 3.5);
  check("OS A HST count", A.pieces[1].count, 40);
  check("OS A HST cut", A.pieces[1].w, 3.875);
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("OS B buckets", B.pieces.length, 1);
  check("OS B plain count", B.pieces[0].count, 80);
  const C = r.fabrics.find(f => f.fabric === "C")!;
  check("OS C plain count", C.pieces[0].count, 80);
  check("OS C HST count", C.pieces[1].count, 40);
  check("OS C HST cut", C.pieces[1].w, 3.875);
}

console.log("\n=== Oh Susannah: 54×68 (4 × 5 blocks with sashing inside), 12\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "oh-susannah" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { dominant: "A", secondary: "B", bg: "C", sashing: "D" } as Record<string, FabricKey>,
  };
  // 31 sashing strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const d = r.fabrics.find(x => x.fabric === "D")!;
  check("OS(sash) D strip count", d.pieces[0].count, 31);
  check("OS(sash) D strip width", d.pieces[0].h, 2.5);
  check("OS(sash) D strip length", d.pieces[0].w, 12.5);
}


// =========================================================================
// TWIN STAR — 3×3 grid: 5 plain bg squares + 4 large-star HSTs + 4 small B QSTs + 4 small D QSTs
// =========================================================================
console.log("\n=== Twin Star: 50×65, 12\" block, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "twin-star" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 4×5=20 blocks. u=4. plainCut=4.5, hstCut=4.875, qstCut=5.25.
  // Per block: A = 2 HST; B = 1 QST; D = 1 QST; C = 5 plain (NO QST — bg
  // never appears inside an edge unit any more).
  // Across 20 blocks: A = 40 HST; B = 20 QST; D = 20 QST; C = 100 plain.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  check("TS A buckets", A.pieces.length, 1);
  check("TS A HST count", A.pieces[0].count, 40);
  check("TS A HST cut", A.pieces[0].w, 4.875);
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("TS B buckets", B.pieces.length, 1);
  check("TS B QST count", B.pieces[0].count, 20);
  check("TS B QST cut", B.pieces[0].w, 5.25);
  const D = r.fabrics.find(f => f.fabric === "D")!;
  check("TS D buckets", D.pieces.length, 1);
  check("TS D QST count", D.pieces[0].count, 20);
  check("TS D QST cut", D.pieces[0].w, 5.25);
  const C = r.fabrics.find(f => f.fabric === "C")!;
  check("TS C buckets", C.pieces.length, 1);
  check("TS C plain count", C.pieces[0].count, 100);
  check("TS C plain cut", C.pieces[0].w, 4.5);
}

console.log("\n=== Twin Star: 54×68 (4 × 5 blocks with sashing inside), 12\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "twin-star" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { star: "A", point: "B", point2: "D", bg: "C", sashing: "E" } as Record<string, FabricKey>,
  };
  // 31 sashing strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const e = r.fabrics.find(x => x.fabric === "E")!;
  check("TS(sash) E strip count", e.pieces[0].count, 31);
  check("TS(sash) E strip width", e.pieces[0].h, 2.5);
  check("TS(sash) E strip length", e.pieces[0].w, 12.5);
}


// =========================================================================
// STAR & CROSS — 5×5 unit grid: rectangles + squares only, 4 fabrics.
// =========================================================================
console.log("\n=== Star & Cross: 50×65, 10\" block, no border, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "star-and-cross" as const,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 5×6 = 30 blocks. u = 2. sqCut = 2.5. rectLong = 4.5, rectShort = 2.5.
  // Per block: A = 4 rects + 4 squares; B = 4 squares; C = 4 rects; D = 1 square.
  // Across 30 blocks: A = 120 rects + 120 squares; B = 120 squares;
  //                   C = 120 rects; D = 30 squares.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  check("S&C A buckets", A.pieces.length, 2);
  // pieces are pushed in order: squares first, then rects.
  check("S&C A squares count", A.pieces[0].count, 120);
  check("S&C A squares cut", A.pieces[0].w, 2.5);
  check("S&C A rects count", A.pieces[1].count, 120);
  check("S&C A rects long", A.pieces[1].w, 4.5);
  check("S&C A rects short", A.pieces[1].h, 2.5);
  // 120 squares: 17 per 2.5" strip = 8 strips (20").
  // 120 rectangles: 9 per 2.5" strip = 14 strips (35").
  check("S&C A total inches", A.totalInches, 55);
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("S&C B buckets", B.pieces.length, 1);
  check("S&C B squares count", B.pieces[0].count, 120);
  check("S&C B squares cut", B.pieces[0].w, 2.5);
  const C = r.fabrics.find(f => f.fabric === "C")!;
  check("S&C C buckets", C.pieces.length, 1);
  check("S&C C rects count", C.pieces[0].count, 120);
  check("S&C C rects long", C.pieces[0].w, 4.5);
  check("S&C C total inches", C.totalInches, 35);
  const D = r.fabrics.find(f => f.fabric === "D")!;
  check("S&C D buckets", D.pieces.length, 1);
  check("S&C D center count", D.pieces[0].count, 30);
  check("S&C D center cut", D.pieces[0].w, 2.5);
}

console.log("\n=== Star & Cross: one 10\" block, all roles share Fabric A ===");
{
  const r = calculateYardage({
    ...base(),
    pattern: "star-and-cross" as const,
    quiltWidth: 10,
    quiltHeight: 10,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { bg: "A", accent: "A", cross: "A", center: "A" } as Record<string, FabricKey>,
  });
  const A = r.fabrics.find(f => f.fabric === "A")!;
  check("S&C shared A buckets", A.pieces.length, 2);
  check("S&C shared A square count", A.pieces[0].count, 9);
  check("S&C shared A rectangle count", A.pieces[1].count, 8);
  check("S&C shared A rectangle long", A.pieces[1].w, 4.5);
  check("S&C shared A rectangle short", A.pieces[1].h, 2.5);
}

console.log("\n=== Star & Cross: 58×70 (5 × 6 blocks with sashing inside), 10\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "star-and-cross" as const,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 58, quiltHeight: 70,
    assignments: { bg: "A", accent: "B", cross: "C", center: "D", sashing: "E" } as Record<string, FabricKey>,
  };
  // 5 across × 6 down = 30 blocks. Sashing strips = 4×6 + 5×5 = 24 + 25 = 49
  // at 2.5" × 10.5".
  const r = calculateYardage(s);
  const e = r.fabrics.find(x => x.fabric === "E")!;
  check("S&C(sash) E strip count", e.pieces[0].count, 49);
  check("S&C(sash) E strip width", e.pieces[0].h, 2.5);
  check("S&C(sash) E strip length", e.pieces[0].w, 10.5);
}

console.log("\n=== Idaho Beauty: 50×65, 10\" block, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "idaho-beauty" as const,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 5×6 = 30 blocks. 3×3 core + half-width ring: core = 2.5, ring = 1.25.
  // coreCut = 3, ringCut = 1.75, ring rectangles = 3 × 1.75.
  // Per block: A = 4 core squares + 4 ring squares + 12 ring rects;
  //            B = 32 ring squares; C = 5 core squares.
  // Across 30 blocks: A = 120 core + 120 ring + 360 rects; B = 960 ring; C = 150 core.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  check("IB A buckets", A.pieces.length, 3);
  check("IB A core count", A.pieces[0].count, 120);
  check("IB A core cut", A.pieces[0].w, 3);
  check("IB A ring square count", A.pieces[1].count, 120);
  check("IB A ring square cut", A.pieces[1].w, 1.75);
  check("IB A rects count", A.pieces[2].count, 360);
  check("IB A rects long", A.pieces[2].w, 3);
  check("IB A rects short", A.pieces[2].h, 1.75);
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("IB B buckets", B.pieces.length, 1);
  check("IB B ring square count", B.pieces[0].count, 960);
  check("IB B ring square cut", B.pieces[0].w, 1.75);
  const C = r.fabrics.find(f => f.fabric === "C")!;
  check("IB C buckets", C.pieces.length, 1);
  check("IB C core count", C.pieces[0].count, 150);
  check("IB C core cut", C.pieces[0].w, 3);
}

console.log("\n=== Idaho Beauty: 58×70 (5 × 6 blocks with sashing inside), 10\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "idaho-beauty" as const,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 58, quiltHeight: 70,
    assignments: { bg: "A", accent: "B", solid: "C", sashing: "D" } as Record<string, FabricKey>,
  };
  // 5×6 = 30 blocks. Sashing = 4×6 + 5×5 = 49 strips at 2.5" × 10.5".
  const r = calculateYardage(s);
  const d = r.fabrics.find(x => x.fabric === "D")!;
  check("IB(sash) D strip count", d.pieces[0].count, 49);
  check("IB(sash) D strip width", d.pieces[0].h, 2.5);
  check("IB(sash) D strip length", d.pieces[0].w, 10.5);
}

console.log("\n=== Checkerboard: 50×65, 12\" block, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "checkerboard" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
  };
  // 4×5=20 blocks. outerCut = 13.25. Inner is a 2×2 of plain squares set
  // on-point — each small square finished = 12·√2/4 ≈ 4.2426", cut ≈ 4.7426".
  // Per block: A=2 outer, B=2 outer, C=2 inner, D=2 inner.
  const innerCut = (12 * Math.SQRT2) / 4 + 0.5;
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  check("CB A count", A.pieces[0].count, 40);
  check("CB A cut", A.pieces[0].w, 13.25);
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("CB B count", B.pieces[0].count, 40);
  check("CB B cut", B.pieces[0].w, 13.25);
  const C = r.fabrics.find(f => f.fabric === "C")!;
  check("CB C count", C.pieces[0].count, 40);
  check("CB C cut", C.pieces[0].w, innerCut);
  const D = r.fabrics.find(f => f.fabric === "D")!;
  check("CB D count", D.pieces[0].count, 40);
  check("CB D cut", D.pieces[0].w, innerCut);
}

console.log("\n=== Checkerboard: 54×68 (4 × 5 blocks with sashing inside), 12\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "checkerboard" as const,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 54, quiltHeight: 68,
    assignments: { outerA: "A", outerB: "B", innerC: "C", innerD: "D", sashing: "E" } as Record<string, FabricKey>,
  };
  // 4×5=20 blocks. vSash=(4-1)*5=15, hSash=(5-1)*4=16, total=31 strips at 2.5"×12.5".
  const r = calculateYardage(s);
  const e = r.fabrics.find(x => x.fabric === "E")!;
  check("CB(sash) E strip count", e.pieces[0].count, 31);
  check("CB(sash) E strip width", e.pieces[0].h, 2.5);
  check("CB(sash) E strip length", e.pieces[0].w, 12.5);
}

console.log("\n=== Cabin in the Cotton: 50×65, 15\" block, no sashing/border ===");
{
  const s = {
    ...base(),
    pattern: "cabin-in-the-cotton" as const,
    blockSize: 15,
  };
  // 3×4 = 12 blocks. Even/odd: 6 each.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const D = r.fabrics.find(f => f.fabric === "D")!;
  const E = r.fabrics.find(f => f.fabric === "E")!;
  // A: 12 centers + 24 R2 short + 24 R2 tall = 60 pieces
  const aCount = A.pieces.reduce((n, p) => n + p.count, 0);
  check("Cabin A total piece count", aCount, 60);
  // B: 24 R1 short + 24 R1 tall = 48
  check("Cabin B total piece count", B.pieces.reduce((n, p) => n + p.count, 0), 48);
  // D and E: 12 short + 12 tall = 24 each (6 blocks × 4 strips)
  check("Cabin D total piece count", D.pieces.reduce((n, p) => n + p.count, 0), 24);
  check("Cabin E total piece count", E.pieces.reduce((n, p) => n + p.count, 0), 24);
}

console.log("\n=== Cabin in the Cotton: same block everywhere (alternateBlocks) ===");
{
  const s = {
    ...base(),
    pattern: "cabin-in-the-cotton" as const,
    blockSize: 15,
    alternateBlocks: true,
  };
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const D = r.fabrics.find(f => f.fabric === "D")!;
  const E = r.fabrics.find(f => f.fabric === "E");
  check("Cabin(uniform) A total piece count", A.pieces.reduce((n, p) => n + p.count, 0), 60);
  check("Cabin(uniform) B total piece count", B.pieces.reduce((n, p) => n + p.count, 0), 48);
  // All 12 blocks get a Fabric D outer ring: 24 short + 24 tall = 48.
  check("Cabin(uniform) D total piece count", D.pieces.reduce((n, p) => n + p.count, 0), 48);
  check("Cabin(uniform) E unused", E ? E.pieces.reduce((n, p) => n + p.count, 0) : 0, 0);
}

console.log("\n=== Fancy Stripe: 50×65, 12\" block, no sashing/border ===");
{
  const s = { ...base(), pattern: "fancy-stripe" as const, blockSize: 12 };
  // across=floor(50/12)=4, down=floor(65/12)=5 → 20 blocks.
  // Each block = 16 HSTs → 8 A squares + 8 B squares.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("Fancy Stripe A square count", A.pieces.reduce((n, p) => n + p.count, 0), 160);
  check("Fancy Stripe B square count", B.pieces.reduce((n, p) => n + p.count, 0), 160);
  check("Fancy Stripe A cut size", A.pieces[0].w, 3 + 0.875);
}



// =========================================================================
// ALASKA HOMESTEAD — 3×3 grid, 3 fabrics.
// Block 12" → u=4". HST cut = 4.875", centre cut = 4.5",
// edge rectangles = 4.5" × 2.5" (u/2 + 0.5 = 2.5").
// Per block: A = 2 HST squares + 4 rects; B = 2 HST squares;
//            C = 4 rects + 1 centre.
// =========================================================================
console.log("\n=== Alaska Homestead: 48×60, 12\" block, no sashing/border ===");
{
  const s = {
    ...base(),
    pattern: "alaska-homestead" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { bg: "A", points: "B", accent: "C" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const C = r.fabrics.find(f => f.fabric === "C")!;
  const aHst = A.pieces.find(p => /HST/i.test(p.label))!;
  const aRect = A.pieces.find(p => /inner halves/i.test(p.label))!;
  const bHst = B.pieces.find(p => /HST/i.test(p.label))!;
  const cRect = C.pieces.find(p => /outer bars/i.test(p.label))!;
  const cCentre = C.pieces.find(p => /centre/i.test(p.label))!;
  check("Alaska A HST count", aHst.count, 40);
  check("Alaska A HST cut", aHst.w, 4.875);
  check("Alaska A rect count", aRect.count, 80);
  check("Alaska A rect long", aRect.w, 4.5);
  check("Alaska A rect short", aRect.h, 2.5);
  check("Alaska B HST count", bHst.count, 40);
  check("Alaska B HST cut", bHst.w, 4.875);
  check("Alaska C rect count", cRect.count, 80);
  check("Alaska C centre count", cCentre.count, 20);
  check("Alaska C centre cut", cCentre.w, 4.5);
}

console.log("\n=== Alaska Homestead: 58×70 (5 × 6 blocks with sashing inside), 10\" block, 2\" sashing ===");
{
  const s = {
    ...base(),
    pattern: "alaska-homestead" as const,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 2, quiltWidth: 58, quiltHeight: 70,
    assignments: { bg: "A", points: "B", accent: "C", sashing: "D" } as Record<string, FabricKey>,
  };
  // across=floor(50/10)=5, down=floor(65/10)=6 → 30 blocks.
  // u=10/3 → HST cut = 3.3333+0.875 = 4.2083", centre = 3.8333",
  // rects 3.8333" × 2.1667". Sashing: v=(5-1)*6=24, h=(6-1)*5=25 → 49.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const D = r.fabrics.find(f => f.fabric === "D")!;
  const aHst = A.pieces.find(p => /HST/i.test(p.label))!;
  check("Alaska(sash) A HST count", aHst.count, 60);
  check("Alaska(sash) A HST cut", Math.round(aHst.w * 10000) / 10000, Math.round((10 / 3 + 0.875) * 10000) / 10000);
  check("Alaska(sash) D strip count", D.pieces[0].count, 49);
  check("Alaska(sash) D strip width", D.pieces[0].h, 2.5);
  check("Alaska(sash) D strip length", D.pieces[0].w, 10.5);
}


console.log("\n=== Blazing Arrows: 48×60, 12\" block, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "blazing-arrows" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { arrow: "A", bg: "B" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. u = 3".
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  // HSTs: 2 pairs per block → 40 starting squares per fabric at 3+0.875=3.875".
  check("Blazing A HST count", A.pieces.find(p => /HST/.test(p.label))!.count, 40);
  check("Blazing A HST cut", A.pieces.find(p => /HST/.test(p.label))!.w, 3.875);
  check("Blazing B HST count", B.pieces.find(p => /HST/.test(p.label))!.count, 40);
  // Geese: ceil(20/2) = 10 no-waste sets → 10 large squares at 7.25", 40 small at 3.875" per fabric.
  const aLarge = A.pieces.find(p => /top\/bottom arrows/.test(p.label))!;
  check("Blazing A goose large count", aLarge.count, 10);
  check("Blazing A goose large cut", aLarge.w, 7.25);
  check("Blazing A goose small count", A.pieces.find(p => /side-arrow sky/.test(p.label))!.count, 40);
  check("Blazing A goose small cut", A.pieces.find(p => /side-arrow sky/.test(p.label))!.w, 3.875);
  check("Blazing B goose large count", B.pieces.find(p => /side arrows/.test(p.label))!.count, 10);
  check("Blazing B goose large cut", B.pieces.find(p => /side arrows/.test(p.label))!.w, 7.25);
  check("Blazing B goose small count", B.pieces.find(p => /top\/bottom sky/.test(p.label))!.count, 40);
  // Hourglass: 10 pairs at 7.25" per fabric.
  check("Blazing A QST count", A.pieces.find(p => /Hourglass/.test(p.label))!.count, 10);
  check("Blazing A QST cut", A.pieces.find(p => /Hourglass/.test(p.label))!.w, 7.25);
  check("Blazing B QST count", B.pieces.find(p => /Hourglass/.test(p.label))!.count, 10);
  // No sashing: no C row.
  check("Blazing no sashing row", r.fabrics.some(f => f.fabric === "C"), false);
}

console.log("\n=== Blazing Arrows: 50×65, 10\" block, 2\" sashing, 5 blocks (odd count) ===");
{
  const s = {
    ...base(),
    pattern: "blazing-arrows" as const,
    quiltWidth: 30,
    quiltHeight: 10,
    blockSize: 10,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { arrow: "A", bg: "B" } as Record<string, FabricKey>,
  };
  // 3×1 = 3 blocks → goose sets = ceil(3/2) = 2, QST pairs = 2.
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  check("Blazing(3) A HST count", A.pieces.find(p => /HST/.test(p.label))!.count, 6);
  check("Blazing(3) A goose large count", A.pieces.find(p => /top\/bottom arrows/.test(p.label))!.count, 2);
  check("Blazing(3) A goose small count", A.pieces.find(p => /side-arrow sky/.test(p.label))!.count, 8);
  check("Blazing(3) A QST count", A.pieces.find(p => /Hourglass/.test(p.label))!.count, 2);
  check("Blazing(3) B goose large count", B.pieces.find(p => /side arrows/.test(p.label))!.count, 2);
  // u=2.5: HST cut 3.375, goose large 6.25, QST 6.25.
  check("Blazing(3) A HST cut", A.pieces.find(p => /HST/.test(p.label))!.w, 3.375);
  check("Blazing(3) A goose large cut", A.pieces.find(p => /top\/bottom arrows/.test(p.label))!.w, 6.25);
  check("Blazing(3) A QST cut", A.pieces.find(p => /Hourglass/.test(p.label))!.w, 6.25);

  const s2 = { ...s, quiltWidth: 34, sashingWidth: 2, assignments: { arrow: "A", bg: "B", sashing: "C" } as Record<string, FabricKey> };
  const r2 = calculateYardage(s2);
  const C = r2.fabrics.find(f => f.fabric === "C")!;
  // vertical = (3-1)*1 = 2, horizontal = (1-1)*3 = 0 → 2 strips at 2.5" × 10.5".
  check("Blazing(sash) C strip count", C.pieces[0].count, 2);
  check("Blazing(sash) C strip width", C.pieces[0].h, 2.5);
  check("Blazing(sash) C strip length", C.pieces[0].w, 10.5);
}

console.log("\n=== Apple Pie: 48×60, 12\" block, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "apple-pie" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { bg: "A", points: "B", bar: "C", centre: "D" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. u = 12/6 = 2".
  // Per block: 8 geese (2 no-waste sets) → 2 B squares at 2*2+1.25 = 5.25",
  // 8 A sky squares at 2+0.875 = 2.875"; 4 A + 4 C rectangles 4.5" × 2.5";
  // 1 D centre square at 4.5".
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const C = r.fabrics.find(f => f.fabric === "C")!;
  const D = r.fabrics.find(f => f.fabric === "D")!;
  const bLarge = B.pieces.find(p => /Large flying-geese/.test(p.label))!;
  check("ApplePie B goose large count", bLarge.count, 40);
  check("ApplePie B goose large cut", bLarge.w, 5.25);
  const aSky = A.pieces.find(p => /sky/.test(p.label))!;
  check("ApplePie A sky count", aSky.count, 160);
  check("ApplePie A sky cut", aSky.w, 2.875);
  const aRect = A.pieces.find(p => /edge rectangles/.test(p.label))!;
  check("ApplePie A edge rect count", aRect.count, 80);
  check("ApplePie A edge rect length", aRect.w, 4.5);
  check("ApplePie A edge rect height", aRect.h, 2.5);
  const cRect = C.pieces.find(p => /Bar rectangles/.test(p.label))!;
  check("ApplePie C bar count", cRect.count, 80);
  check("ApplePie C bar length", cRect.w, 4.5);
  check("ApplePie C bar height", cRect.h, 2.5);
  check("ApplePie D centre count", D.pieces[0].count, 20);
  check("ApplePie D centre cut", D.pieces[0].w, 4.5);
  check("ApplePie no sashing row", r.fabrics.some(f => f.fabric === "E"), false);
}

console.log("\n=== Apple Pie: 9\" block, odd block count, with sashing ===");
{
  const s = {
    ...base(),
    pattern: "apple-pie" as const,
    quiltWidth: 31,
    quiltHeight: 9,
    blockSize: 9,
    borderWidth: 0,
    sashingWidth: 2,
    assignments: { bg: "A", points: "B", bar: "C", centre: "D", sashing: "E" } as Record<string, FabricKey>,
  };
  // 3×1 = 3 blocks. u = 1.5" → goose large 4.25", sky 2.375", rects 3.5" × 2",
  // centre 3.5".
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const E = r.fabrics.find(f => f.fabric === "E")!;
  check("ApplePie(3) B goose large count", B.pieces[0].count, 6);
  check("ApplePie(3) B goose large cut", B.pieces[0].w, 4.25);
  check("ApplePie(3) A sky count", A.pieces.find(p => /sky/.test(p.label))!.count, 24);
  check("ApplePie(3) A sky cut", A.pieces.find(p => /sky/.test(p.label))!.w, 2.375);
  const aRect3 = A.pieces.find(p => /edge rectangles/.test(p.label))!;
  check("ApplePie(3) A edge rect count", aRect3.count, 12);
  check("ApplePie(3) A edge rect length", aRect3.w, 3.5);
  check("ApplePie(3) A edge rect height", aRect3.h, 2);
  // Sashing: vertical = (3-1)*1 = 2, horizontal = 0 → 2 strips at 2.5" × 9.5".
  check("ApplePie(sash) E strip count", E.pieces[0].count, 2);
  check("ApplePie(sash) E strip width", E.pieces[0].h, 2.5);
  check("ApplePie(sash) E strip length", E.pieces[0].w, 9.5);
}


console.log("\n=== Album Cross: 48×60, 12\" block, no sashing ===");
{
  const s = {
    ...base(),
    pattern: "album-cross" as const,
    quiltWidth: 48,
    quiltHeight: 60,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    assignments: { cross: "A", bg: "B", outer: "C", accent: "D" } as Record<string, FabricKey>,
  };
  // 4×5 = 20 blocks. Six-unit draft gives u=2": large cells cut 4.5",
  // accent squares cut 2.5", background triangle starts cut 2.875", and large outer triangle starts cut 4.875".
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const C = r.fabrics.find(f => f.fabric === "C")!;
  const D = r.fabrics.find(f => f.fabric === "D")!;
  check("AlbumCross A cross count", A.pieces[0].count, 80);
  check("AlbumCross A cross cut", A.pieces[0].w, 4.5);
  check("AlbumCross B centre count", B.pieces.find(p => /Centre/.test(p.label))!.count, 20);
  check("AlbumCross B centre cut", B.pieces.find(p => /Centre/.test(p.label))!.w, 4.5);
  check("AlbumCross B triangle starts", B.pieces.find(p => /triangle/.test(p.label))!.count, 80);
  check("AlbumCross B triangle cut", B.pieces.find(p => /triangle/.test(p.label))!.w, 2.875);
  check("AlbumCross C triangle starts", C.pieces.find(p => /triangle/.test(p.label))!.count, 40);
  check("AlbumCross C triangle cut", C.pieces.find(p => /triangle/.test(p.label))!.w, 4.875);
  check("AlbumCross D accent count", D.pieces[0].count, 80);
  check("AlbumCross D accent cut", D.pieces[0].w, 2.5);
  check("AlbumCross no sashing row", r.fabrics.some(f => f.fabric === "E"), false);
}

console.log("\n=== Album Cross: 9\" block, odd block count, with sashing ===");
{
  const s = {
    ...base(),
    pattern: "album-cross" as const,
    quiltWidth: 31,
    quiltHeight: 9,
    blockSize: 9,
    borderWidth: 0,
    sashingWidth: 2,
    assignments: { cross: "A", bg: "B", outer: "C", accent: "D", sashing: "E" } as Record<string, FabricKey>,
  };
  // 3×1 = 3 blocks. u=1.5": large squares 3.5", small squares 2",
  // background triangle starts 2.375", large outer starts 3.875". Two vertical sashes, each 2.5" × 9.5".
  const r = calculateYardage(s);
  const A = r.fabrics.find(f => f.fabric === "A")!;
  const B = r.fabrics.find(f => f.fabric === "B")!;
  const C = r.fabrics.find(f => f.fabric === "C")!;
  const D = r.fabrics.find(f => f.fabric === "D")!;
  const E = r.fabrics.find(f => f.fabric === "E")!;
  check("AlbumCross(3) A cross count", A.pieces[0].count, 12);
  check("AlbumCross(3) A cross cut", A.pieces[0].w, 3.5);
  check("AlbumCross(3) B triangle starts", B.pieces.find(p => /triangle/.test(p.label))!.count, 12);
  check("AlbumCross(3) B triangle cut", B.pieces.find(p => /triangle/.test(p.label))!.w, 2.375);
  check("AlbumCross(3) C triangle starts", C.pieces.find(p => /triangle/.test(p.label))!.count, 6);
  check("AlbumCross(3) C triangle cut", C.pieces.find(p => /triangle/.test(p.label))!.w, 3.875);
  check("AlbumCross(3) D accent count", D.pieces[0].count, 12);
  check("AlbumCross(3) D accent cut", D.pieces[0].w, 2);
  check("AlbumCross(sash) E strip count", E.pieces[0].count, 2);
  check("AlbumCross(sash) E strip width", E.pieces[0].h, 2.5);
  check("AlbumCross(sash) E strip length", E.pieces[0].w, 9.5);
}

console.log("\n=== Plus Block: alternate (reversed) blocks ===");
{
  const off = { ...base(), pattern: "plus-block" as const, blockSize: 10, borderWidth: 0, sashingWidth: 0 };
  // across=floor(50/10)=5, down=floor(65/10)=6 → 30 blocks (even split 15/15).
  const r0 = calculateYardage(off);
  const a0 = r0.fabrics.find(f => f.fabric === "A")!;
  const b0 = r0.fabrics.find(f => f.fabric === "B")!;
  check("Plus(off) A center strips", a0.pieces[0].count, 30);
  check("Plus(off) A arm squares", a0.pieces[1].count, 60);
  check("Plus(off) B corner squares", b0.pieces[0].count, 120);

  const on = { ...off, alternateBlocks: true };
  const r1 = calculateYardage(on);
  const a1 = r1.fabrics.find(f => f.fabric === "A")!;
  const b1 = r1.fabrics.find(f => f.fabric === "B")!;
  const aTot = a1.pieces.reduce((n, p) => n + p.count, 0);
  const bTot = b1.pieces.reduce((n, p) => n + p.count, 0);
  check("Plus(alt) A center strips", a1.pieces[0].count, 15);
  check("Plus(alt) A arm squares", a1.pieces[1].count, 30);
  check("Plus(alt) A corner squares", a1.pieces[2].count, 60);
  check("Plus(alt) B corner squares", b1.pieces[0].count, 60);
  check("Plus(alt) B center strips", b1.pieces[1].count, 15);
  check("Plus(alt) B arm squares", b1.pieces[2].count, 30);
  check("Plus(alt) A total cut pieces", aTot, 105);
  check("Plus(alt) B total cut pieces", bTot, 105);
  check("Plus(alt) total pieces (7 × 30)", aTot + bTot, 210);
  check("Plus(alt) square cut size", a1.pieces[1].w, 10 / 3 + 0.5);
  check("Plus(alt) center strip length", a1.pieces[0].w, 10.5);
}

console.log("\n=== Pinwheel: alternate blocks leaves cut counts unchanged ===");
{
  const off = { ...base(), pattern: "pinwheel" as const, blockSize: 10, borderWidth: 0, sashingWidth: 0 };
  const on = { ...off, alternateBlocks: true };
  const r0 = calculateYardage(off);
  const r1 = calculateYardage(on);
  const a0 = r0.fabrics.find(f => f.fabric === "A")!.pieces[0];
  const a1 = r1.fabrics.find(f => f.fabric === "A")!.pieces[0];
  const b1 = r1.fabrics.find(f => f.fabric === "B")!.pieces[0];
  check("Pinwheel(alt) A square count unchanged", a1.count, a0.count);
  check("Pinwheel(alt) A/B counts equal", a1.count, b1.count);
  check("Pinwheel(alt) A square count", a1.count, 60); // 30 blocks × 4 HST / 2
}

console.log("\n=== Corner Beam: alternate (reversed) blocks ===");
{
  const off = { ...base(), pattern: "corner-beam" as const, blockSize: 10, borderWidth: 0, sashingWidth: 0 };
  // across=floor(50/10)=5, down=floor(65/10)=6 → 30 blocks (even split 15/15).
  const r0 = calculateYardage(off);
  const a0 = r0.fabrics.find(f => f.fabric === "A")!;
  const b0 = r0.fabrics.find(f => f.fabric === "B")!;
  check("CB(off) A beam squares", a0.pieces[0].count, 120);      // 4 × 30
  check("CB(off) A beam cut", a0.pieces[0].w, 5.5);              // u=5, +0.5
  check("CB(off) B flip rects", b0.pieces[0].count, 240);        // 8 × 30
  check("CB(off) B flip rect long", b0.pieces[0].w, 5.5);
  check("CB(off) B flip rect short", b0.pieces[0].h, 3);         // u/2 + 0.5

  const on = { ...off, alternateBlocks: true };
  const r1 = calculateYardage(on);
  const a1 = r1.fabrics.find(f => f.fabric === "A")!;
  const b1 = r1.fabrics.find(f => f.fabric === "B")!;
  const aSq = a1.pieces.filter(p => /beam squares/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const aRe = a1.pieces.filter(p => /rectangles/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const bSq = b1.pieces.filter(p => /beam squares/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const bRe = b1.pieces.filter(p => /rectangles/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  check("CB(alt) A beam squares", aSq, 60);   // 4 × 15
  check("CB(alt) A flip rects", aRe, 120);    // 8 × 15
  check("CB(alt) B beam squares", bSq, 60);
  check("CB(alt) B flip rects", bRe, 120);
  check("CB(alt) total squares unchanged", aSq + bSq, 120);
  check("CB(alt) total rects unchanged", aRe + bRe, 240);
  check("CB(alt) beam cut unchanged", a1.pieces[0].w, 5.5);
}

console.log("\n=== Corner Beam: odd block count splits exactly + shared fabric pools ===");
{
  // 3 × 3 = 9 blocks → 5 primary / 4 reversed.
  const odd = {
    ...base(), pattern: "corner-beam" as const,
    quiltWidth: 30, quiltHeight: 30, blockSize: 10, borderWidth: 0, sashingWidth: 0,
    alternateBlocks: true,
  };
  const r = calculateYardage(odd);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const aSq = a.pieces.filter(p => /beam squares/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const bSq = b.pieces.filter(p => /beam squares/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const aRe = a.pieces.filter(p => /rectangles/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const bRe = b.pieces.filter(p => /rectangles/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  check("CB(odd alt) A beam squares", aSq, 20); // 4 × 5
  check("CB(odd alt) B beam squares", bSq, 16); // 4 × 4
  check("CB(odd alt) A flip rects", aRe, 32);   // 8 × 4
  check("CB(odd alt) B flip rects", bRe, 40);   // 8 × 5
  check("CB(odd alt) squares total", aSq + bSq, 36); // 4 × 9
  check("CB(odd alt) rects total", aRe + bRe, 72);   // 8 × 9

  const shared = {
    ...odd,
    assignments: { beam: "A" as FabricKey, bg: "A" as FabricKey },
  };
  const rs = calculateYardage(shared);
  const sa = rs.fabrics.find(f => f.fabric === "A")!;
  const sSq = sa.pieces.filter(p => /beam squares/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  const sRe = sa.pieces.filter(p => /rectangles/i.test(p.label)).reduce((n, p) => n + p.count, 0);
  check("CB(shared) pooled squares", sSq, 36);
  check("CB(shared) pooled rects", sRe, 72);
  check("CB(shared) one square pile", sa.pieces.filter(p => /beam squares/i.test(p.label)).length, 1);
}

console.log("\n=== Blazing Arrows: alternate (reversed) blocks change nothing ===");
{
  // 5 × 6 = 30 blocks. The block is self-complementary — each fabric already
  // plays both goose roles and shares the HSTs/hourglass equally — so the
  // cutting list must be byte-identical with the toggle on.
  const off = { ...base(), pattern: "blazing-arrows" as const, blockSize: 10, borderWidth: 0, sashingWidth: 0 };
  const r0 = calculateYardage(off);
  const r1 = calculateYardage({ ...off, alternateBlocks: true });
  const flatten = (r: ReturnType<typeof calculateYardage>) =>
    r.fabrics
      .flatMap(f => f.pieces.map(p => `${f.fabric}|${p.label}|${p.count}|${p.w}|${p.h}`))
      .sort()
      .join("\n");
  check("BA(alt) cutting list identical", flatten(r1) === flatten(r0) ? 1 : 0, 1);
  check(
    "BA(alt) reversal note present",
    r1.notes.some(n => /Reversed blocks are ON/.test(n) && /15 blocks/.test(n)) ? 1 : 0,
    1,
  );
  check(
    "BA(off) no reversal note",
    r0.notes.some(n => /Reversed blocks are ON/.test(n)) ? 1 : 0,
    0,
  );
}

// =========================================================================
// DESIGN YOUR OWN BLOCK — hand-calculated cases for the seven unit types
// =========================================================================

/** Build a design with every grid cell filled by the given unit factory. */
function fullDesign(size: number, make: (r: number, c: number) => CustomCell | null): CustomBlockDesign {
  const cells: Record<string, CustomCell> = {};
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = make(r, c);
      if (cell) cells[`${r},${c}`] = cell;
    }
  }
  return { size, cells };
}

// Shared fixture: 48×48 quilt, 12" block, 4×4 grid → unit = 3", 16 blocks.
// 44" bolt → 42.5" usable.
function customBase(design: CustomBlockDesign) {
  return {
    ...base(),
    pattern: "custom-block" as const,
    quiltWidth: 48,
    quiltHeight: 48,
    blockSize: 12,
    borderWidth: 0,
    sashingWidth: 0,
    customBlock: design,
  };
}

console.log("\n=== Custom block: Snipped corners, all 4 corners on ===");
{
  // Per block: 16 base squares (A) + 64 corner squares (B). ×16 blocks:
  // A: 256 at unit+0.5 = 3.5". Per strip floor(42.5/3.5)=12. Strips=ceil(256/12)=22. In=77.
  // B: 1024 at unit/2+0.5 = 2".  Per strip floor(42.5/2)=21.   Strips=ceil(1024/21)=49. In=98.
  const d = fullDesign(4, () => ({ kind: "cornered", rotation: 0, fabrics: ["A", "B"] as FabricKey[], corners: [true, true, true, true] }));
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("CSC A base count", a.pieces[0].count, 256);
  check("CSC A base cut", a.pieces[0].w, 3.5);
  check("CSC A strips", a.strips[0].count, 22);
  check("CSC A inches", a.totalInches, 77);
  check("CSC B corner count", b.pieces[0].count, 1024);
  check("CSC B corner cut", b.pieces[0].w, 2);
  check("CSC B strips", b.strips[0].count, 49);
  check("CSC B inches", b.totalInches, 98);
}

console.log("\n=== Custom block: Snipped corners, only 2 corners on ===");
{
  // Same base; corner count halves: B = 512. Strips=ceil(512/21)=25. In=50.
  const d = fullDesign(4, () => ({ kind: "cornered", rotation: 0, fabrics: ["A", "B"] as FabricKey[], corners: [true, true, false, false] }));
  const r = calculateYardage(customBase(d));
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("CSC-2 B corner count", b.pieces[0].count, 512);
  check("CSC-2 B strips", b.strips[0].count, 25);
  check("CSC-2 B inches", b.totalInches, 50);
}

console.log("\n=== Custom block: Square on point ===");
{
  // unit=3. centreCut = 3/√2 + 0.5 ≈ 2.6213 → round2 = 2.62.
  //   A: 256 at 2.62. Per strip floor(42.5/2.62)=16. Strips=16. In=41.92.
  // cornerCut = 3/2 + 7/8 = 2.375 → round2 = 2.38 (rounds half up).
  //   B: 4 tris/unit → 1024 tris → 512 squares at 2.38.
  //   Per strip floor(42.5/2.38)=17. Strips=ceil(512/17)=31. In=73.78.
  const d = fullDesign(4, () => ({ kind: "onpoint", rotation: 0, fabrics: ["A", "B"] as FabricKey[] }));
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("SoP-C A centre count", a.pieces[0].count, 256);
  check("SoP-C A centre cut", a.pieces[0].w, 2.62);
  check("SoP-C A strips", a.strips[0].count, 16);
  check("SoP-C A inches", a.totalInches, 41.92);
  check("SoP-C B corner squares", b.pieces[0].count, 512);
  check("SoP-C B corner cut", b.pieces[0].w, 2.38);
  check("SoP-C B strips", b.strips[0].count, 31);
  check("SoP-C B inches", b.totalInches, 73.78);
}

console.log("\n=== Custom block: Long triangles (2-cell HRT), horizontal ===");
{
  // 8 anchors per block (rows 0-3, cols 0 & 2). 16 blocks → 128 units.
  // rectsEach = 64 per fabric at (2u+1)=7" × (u+1)=4".
  // Per strip floor(42.5/7)=6. Strips=ceil(64/6)=11. In = 11×4 = 44.
  const d = fullDesign(4, (r, c) =>
    c % 2 === 0 ? { kind: "hrt", rotation: 0, fabrics: ["A", "B"] as FabricKey[] } : null,
  );
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("HRT A rect count", a.pieces[0].count, 64);
  check("HRT A rect length", a.pieces[0].w, 7);
  check("HRT A rect height", a.pieces[0].h, 4);
  check("HRT A strips", a.strips[0].count, 11);
  check("HRT A inches", a.totalInches, 44);
  check("HRT B mirrors A", b.totalInches, 44);
}

console.log("\n=== Custom block: Long triangles, vertical orientation ===");
{
  // Same counts — rotation 90 stacks the pair vertically; cutting math is identical.
  const d = fullDesign(4, (r, c) =>
    r % 2 === 0 ? { kind: "hrt", rotation: 90 as const, fabrics: ["A", "B"] as FabricKey[] } : null,
  );
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("HRT-90 A rect count", a.pieces[0].count, 64);
  check("HRT-90 A inches", a.totalInches, 44);
}

console.log("\n=== Custom block: Long triangles, mirrored (opposite lean) ===");
{
  // Mirroring flips the piece; the rectangles and yields are identical, so the
  // cutting list matches the un-mirrored case exactly.
  const d = fullDesign(4, (r, c) =>
    c % 2 === 0
      ? { kind: "hrt", rotation: 0, mirrored: true, fabrics: ["A", "B"] as FabricKey[] }
      : null,
  );
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("HRT-mirror A rect count", a.pieces[0].count, 64);
  check("HRT-mirror A rect length", a.pieces[0].w, 7);
  check("HRT-mirror A rect height", a.pieces[0].h, 4);
  check("HRT-mirror A strips", a.strips[0].count, 11);
  check("HRT-mirror A inches", a.totalInches, 44);
  check("HRT-mirror B mirrors A", b.totalInches, 44);
}

console.log("\n=== Custom block: Long triangles, both leans in one block ===");
{
  // Rows 0-1 mirrored, rows 2-3 not: 4 anchors of each lean per block →
  // 64 units per lean. rectsEach = 32 per fabric per lean, per strip 6,
  // strips = ceil(32/6) = 6 → 24" per lean, 48" per fabric in total. The two
  // leans are cut on opposite diagonals, so they round separately on purpose.
  const d = fullDesign(4, (r, c) =>
    c % 2 === 0
      ? { kind: "hrt", rotation: 0, mirrored: r < 2, fabrics: ["A", "B"] as FabricKey[] }
      : null,
  );
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("HRT-both A cut lines", a.pieces.length, 2);
  check("HRT-both A lean 1 count", a.pieces[0].count, 32);
  check("HRT-both A lean 2 count", a.pieces[1].count, 32);
  check("HRT-both A inches", a.totalInches, 48);
  check("HRT-both B mirrors A", b.totalInches, 48);
}


console.log("\n=== Custom block: Split in half ===");
{
  // Every row is 4 matching horizontal splits, so each row's top (and bottom)
  // halves merge into one strip: 4 per block → 64 at (4u+0.5)=12.5" × 2".
  // Per strip floor(42.5/12.5)=3. Strips=ceil(64/3)=22. In = 44 — the same as
  // 256 separate 3.5" halves (12/strip → 22 strips), so the merged cut is kept.
  const d = fullDesign(4, () => ({ kind: "split", rotation: 0, fabrics: ["A", "B"] as FabricKey[] }));
  const r = calculateYardage(customBase(d));
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  check("Split A half count", a.pieces[0].count, 64);
  check("Split A length", a.pieces[0].w, 12.5);
  check("Split A height", a.pieces[0].h, 2);
  check("Split A strips", a.strips[0].count, 22);
  check("Split A inches", a.totalInches, 44);
  check("Split B mirrors A", b.totalInches, 44);
}

console.log("\n=== Custom block: whole-block rotation never changes the cutting list ===");
{
  // Mixed design using every unit type, then rotated 90/180/270. Rotation only
  // rearranges cells — every piece count must be byte-identical.
  const mixed = fullDesign(4, (r, c) => {
    if (r === 0 && c % 2 === 0) return { kind: "hrt", rotation: 0, fabrics: ["A", "B"] as FabricKey[] };
    if (r === 0) return null;
    if (r === 1) return { kind: "cornered", rotation: 0, fabrics: ["A", "C"] as FabricKey[], corners: [true, false, true, false] };
    if (r === 2) return { kind: "onpoint", rotation: 0, fabrics: ["D", "E"] as FabricKey[] };
    if (c % 2 === 0) return { kind: "split", rotation: 90 as const, fabrics: ["A", "D"] as FabricKey[] };
    return { kind: "qst", rotation: 0, fabrics: ["A", "B", "C", "D"] as FabricKey[] };
  });
  const flatten = (res: ReturnType<typeof calculateYardage>) =>
    res.fabrics
      .flatMap(f => f.pieces.map(p => `${f.fabric}|${p.label}|${p.count}|${p.w}|${p.h}`))
      .sort()
      .join("\n");
  const r0 = flatten(calculateYardage(customBase(mixed)));
  for (const by of [90, 180, 270] as const) {
    const rr = flatten(calculateYardage(customBase(rotateDesign(mixed, by))));
    check(`Rotation ${by}° keeps cutting list identical`, rr === r0 ? 1 : 0, 1);
  }
}

console.log("\n=== Custom block: alternate-blocks fabric swap splits counts exactly ===");
{
  // Snipped-corner design, swap A↔B on odd blocks. 16 blocks → 8 as drawn,
  // 8 swapped. Even 8: 128 A bases + 512 B corners. Odd 8: 128 B bases + 512 A corners.
  const d = fullDesign(4, () => ({ kind: "cornered", rotation: 0, fabrics: ["A", "B"] as FabricKey[] }));
  const s = { ...customBase(d), alternateBlocks: true, customSwapPair: ["A", "B"] as [FabricKey, FabricKey] };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const b = r.fabrics.find(f => f.fabric === "B")!;
  const bucket = (f: typeof a, re: RegExp) =>
    f.pieces.filter(p => re.test(p.label)).reduce((n, p) => n + p.count, 0);
  check("CSC(alt) A base count", bucket(a, /base squares/i), 128);
  check("CSC(alt) A corner count", bucket(a, /Corner squares/i), 512);
  check("CSC(alt) B base count", bucket(b, /base squares/i), 128);
  check("CSC(alt) B corner count", bucket(b, /Corner squares/i), 512);
  check("CSC(alt) base total unchanged", bucket(a, /base/i) + bucket(b, /base/i), 256);
  check("CSC(alt) corner total unchanged", bucket(a, /^Corner squares/) + bucket(b, /^Corner squares/), 1024);
}

console.log("\n=== Custom block: Block B checkerboard alternation ===");
{
  // Block A = all plain squares of A; Block B = all plain squares of C.
  // 16 blocks → 8 each. A: 8×16 = 128 squares at 3.5". C: 128 at 3.5".
  const dA = fullDesign(4, () => ({ kind: "square", rotation: 0, fabrics: ["A"] as FabricKey[] }));
  const dB = fullDesign(4, () => ({ kind: "square", rotation: 0, fabrics: ["C"] as FabricKey[] }));
  const s = { ...customBase(dA), customBlockB: dB, useBlockB: true };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const c = r.fabrics.find(f => f.fabric === "C")!;
  check("BlockB A square count", a.pieces[0].count, 8);  // grid-optimized: one 12.5" square per solid block (37.5" vs 38.5" as 3.5" squares)
  check("BlockB C square count", c.pieces[0].count, 8);  // grid-optimized: one 12.5" square per solid block (37.5" vs 38.5" as 3.5" squares)
  check("BlockB no fabric B", r.fabrics.find(f => f.fabric === "B") ? 1 : 0, 0);
}

console.log("\n=== Custom block: two-block swap changes both designs ===");
{
  // Reproduces the reported case: A appears only in Block A and G appears
  // only in Block B. With the swap on, every A block becomes G and every G
  // block becomes A; no position is silently left in its original colours.
  const dA = fullDesign(4, () => ({ kind: "square", rotation: 0, fabrics: ["A"] as FabricKey[] }));
  const dB = fullDesign(4, () => ({ kind: "square", rotation: 0, fabrics: ["G"] as FabricKey[] }));
  const s = {
    ...customBase(dA),
    customBlockB: dB,
    useBlockB: true,
    alternateBlocks: true,
    customSwapPair: ["A", "G"] as [FabricKey, FabricKey],
  };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  const g = r.fabrics.find(f => f.fabric === "G")!;
  check("Two-block swap A count", a.pieces.reduce((n, p) => n + p.count * ((p.w - 0.5) * (p.h - 0.5)) / 9, 0), 128);
  check("Two-block swap G count", g.pieces.reduce((n, p) => n + p.count * ((p.w - 0.5) * (p.h - 0.5)) / 9, 0), 128);
  check("Two-block swap note covers both designs", r.notes.some(n => n.includes("both designs")) ? 1 : 0, 1);
}

console.log("\n=== Custom block: odd block count with swap (rounding safety) ===");
{
  // 36×36 quilt with 12" block → 9 blocks → 5 as drawn / 4 swapped.
  // HST design: 16 HST units/block. Even 5 blocks: 80 units A|B.
  // Odd 4 swapped: 64 units B|A (same pair). Total 144 units → 72 squares each.
  const d = fullDesign(4, () => ({ kind: "hst", rotation: 0, fabrics: ["A", "B"] as FabricKey[] }));
  const s = {
    ...customBase(d),
    quiltWidth: 36, quiltHeight: 36,
    alternateBlocks: true, customSwapPair: ["A", "B"] as [FabricKey, FabricKey],
  };
  const r = calculateYardage(s);
  const a = r.fabrics.find(f => f.fabric === "A")!;
  check("HST(alt odd) A starting squares", a.pieces[0].count, 72);
  check("HST(alt odd) A cut", a.pieces[0].w, 3.88); // round2(3 + 0.875)
}

console.log("\n=== Butler's Trellis: 32×32, 16\" block (4 blocks) ===");
{
  // u = 2. Per block: A 8 rects 4.5×2.5 + 4 sq; B 4 sq; C 4 rects; F 4 rects;
  // G 1 sq 4.5; 20 HSTs → 10 starting squares each of D and E at 2.875 → 2.88.
  const r = calculateYardage({
    ...base(),
    pattern: "butlers-trellis" as const,
    quiltWidth: 32, quiltHeight: 32, blockSize: 16, borderWidth: 0, sashingWidth: 0,
  });
  const g = (k: string) => r.fabrics.find(f => f.fabric === k)!;
  check("BT A rects", g("A").pieces[0].count, 32);
  check("BT A squares", g("A").pieces[1].count, 16);
  check("BT B squares", g("B").pieces[0].count, 16);
  check("BT C bars", g("C").pieces[0].count, 16);
  check("BT D HST starts", g("D").pieces[0].count, 40);
  check("BT E HST cut", g("E").pieces[0].w, 2.88);
  check("BT F bars", g("F").pieces[0].count, 16);
  check("BT G centre cut", g("G").pieces[0].w, 4.5);
}

console.log("\n=== Chocolate Cake: whole diamonds, four-at-a-time geese, continuous bars ===");
{
  const r = calculateYardage({ ...base(), pattern: "chocolate-cake", quiltWidth: 48, quiltHeight: 48 });
  const frame = r.fabrics.find(f => f.fabric === "A");
  const points = r.fabrics.find(f => f.fabric === "B");
  const center = r.fabrics.find(f => f.fabric === "C");
  const bg = r.fabrics.find(f => f.fabric === "D");
  if (!frame || !points || !center || !bg) throw new Error("Chocolate Cake fabric missing");
  // 16 blocks; 64 diamonds at 3.328427..., 64 bars at 4.5×2.5.
  // Diamond strips: ceil(64/12)=6. Bar strips: ceil(64/9)=8.
  check("Cake diamond count", frame.pieces[0].count, 64);
  check("Cake diamond size", frame.pieces[0].w, 3.32842712474619);
  check("Cake continuous bar count", frame.pieces[1].count, 64);
  check("Cake frame inches", frame.totalInches, 39.97056274847714);
  check("Cake goose large squares", points.pieces[0].count, 16);
  check("Cake goose cut", points.pieces[0].w, 5.25);
  check("Cake points inches", points.totalInches, 10.5);
  check("Cake centre count", center.pieces[0].count, 16);
  check("Cake centre inches", center.totalInches, 9);
  check("Cake triangle squares", bg.pieces[0].count, 128);
  check("Cake wing squares", bg.pieces[1].count, 64);
  check("Cake background inches", bg.totalInches, 43.125);
  const sashed = calculateYardage({ ...base(), pattern: "chocolate-cake", quiltWidth: 50, quiltHeight: 50, sashingWidth: 2 });
  check("Cake sashed centre count", sashed.fabrics.find(f => f.fabric === "C")?.pieces[0].count ?? -1, 9);
  check("Cake between-block sashing", sashed.fabrics.find(f => f.fabric === "E")?.pieces[0].count ?? -1, 12);
}

console.log("\n=== Alaska: separate central and outer triangle scales ===");
{
  const r = calculateYardage({ ...base(), pattern: "alaska", quiltWidth: 48, quiltHeight: 48 });
  check("Alaska solid central squares", r.fabrics.find(f => f.fabric === "C")?.pieces[0].count ?? -1, 64);
  check("Alaska central square cut", r.fabrics.find(f => f.fabric === "C")?.pieces[0].w ?? -1, 2.5);
  check("Alaska dark HST blanks", r.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? -1, 32);
  check("Alaska dark hourglass blanks", r.fabrics.find(f => f.fabric === "A")?.pieces[1].count ?? -1, 8);
  check("Alaska dark inches", r.fabrics.find(f => f.fabric === "A")?.totalInches ?? -1, 11.875);
  check("Alaska contrast inches", r.fabrics.find(f => f.fabric === "D")?.totalInches ?? -1, 31);
  check("Alaska diamond QST blanks", r.fabrics.find(f => f.fabric === "F")?.pieces[0].count ?? -1, 32);
  check("Alaska diamond inches", r.fabrics.find(f => f.fabric === "F")?.totalInches ?? -1, 17);
  const sash = calculateYardage({ ...base(), pattern: "alaska", quiltWidth: 44, quiltHeight: 44, borderWidth: 2, sashingWidth: 2 });
  check("Alaska sashed central squares", sash.fabrics.find(f => f.fabric === "C")?.pieces[0].count ?? -1, 36);
  check("Alaska between-block sash strips", sash.fabrics.find(f => f.fabric === "H")?.pieces[0].count ?? -1, 12);
  // 40-inch inner top: 2*40 + 2*44 = 168 inches, four 42.5-inch strips.
  check("Alaska border strips", sash.fabrics.find(f => f.fabric === "I")?.strips[0].count ?? -1, 4);
}

console.log("\n=== Album 5 Patch: straight-grain rails and setting triangles ===");
{
  const r = calculateYardage({ ...base(), pattern: "album-five-patch", quiltWidth: 48, quiltHeight: 48 });
  check("Album5 dark rail blanks", r.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? -1, 32);
  check("Album5 rail blank length", r.fabrics.find(f => f.fabric === "A")?.pieces[0].w ?? -1, 7.375);
  check("Album5 rail blank width", r.fabrics.find(f => f.fabric === "A")?.pieces[0].h ?? -1, 2.875);
  check("Album5 dark inches", r.fabrics.find(f => f.fabric === "A")?.totalInches ?? -1, 30.625);
  // light: 4 rail strips*2.875 + 3 HST strips*3.5 + 6 corner strips*3.375 + 2 cap strips*2.625.
  check("Album5 light inches", r.fabrics.find(f => f.fabric === "B")?.totalInches ?? -1, 47.5);
  check("Album5 continuous bar count", r.fabrics.find(f => f.fabric === "C")?.pieces[0].count ?? -1, 64);
  check("Album5 bar inches", r.fabrics.find(f => f.fabric === "C")?.totalInches ?? -1, 29.25);
  const sash = calculateYardage({ ...base(), pattern: "album-five-patch", quiltWidth: 44, quiltHeight: 44, borderWidth: 2, sashingWidth: 2 });
  check("Album5 sashed rail count", sash.fabrics.find(f => f.fabric === "A")?.pieces[0].count ?? -1, 18);
  check("Album5 between-block sash strips", sash.fabrics.find(f => f.fabric === "D")?.pieces[0].count ?? -1, 12);
  const large = calculateYardage({ ...base(), pattern: "album-five-patch", quiltWidth: 18, quiltHeight: 18, blockSize: 18 });
  check("Album5 eighteen-inch bar blank length", large.fabrics.find(f => f.fabric === "C")?.pieces[0].w ?? -1, 10.75);
  check("Album5 eighteen-inch bar blank width", large.fabrics.find(f => f.fabric === "C")?.pieces[0].h ?? -1, 3.125);
}

console.log("\n=== Art Square: 48-inch quilt, sixteen 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "art-square", quiltWidth: 48, quiltHeight: 48 });
  const center = r.fabrics.find(f => f.fabric === "A");
  const background = r.fabrics.find(f => f.fabric === "B");
  const corners = r.fabrics.find(f => f.fabric === "C");
  check("Art Square centre count", center?.pieces[0].count ?? -1, 16);
  check("Art Square centre blank", center?.pieces[0].w ?? -1, 9);
  check("Art Square centre length (four across)", center?.totalInches ?? -1, 36);
  check("Art Square background squares (eight triangles per block)", background?.pieces[0].count ?? -1, 64);
  check("Art Square background blank", background?.pieces[0].w ?? -1, 3.875);
  check("Art Square background length (ten across)", background?.totalInches ?? -1, 27.125);
  check("Art Square independent corner count", corners?.pieces[0].count ?? -1, 64);
  check("Art Square corner blank", corners?.pieces[0].w ?? -1, 3.5);
  check("Art Square corner length (twelve across)", corners?.totalInches ?? -1, 21);
}

console.log("\n=== X Marks the Chain: 48-inch quilt, sixteen 12-inch blocks (8 X + 8 chain) ===");
{
  const r = calculateYardage({ ...base(), pattern: "x-marks-the-chain", quiltWidth: 48, quiltHeight: 48 });
  const a = r.fabrics.find(f => f.fabric === "A");
  const b = r.fabrics.find(f => f.fabric === "B");
  const c = r.fabrics.find(f => f.fabric === "C");
  const d = r.fabrics.find(f => f.fabric === "D");
  const e = r.fabrics.find(f => f.fabric === "E");
  const f = r.fabrics.find(f => f.fabric === "F");
  check("XChain X-block merged centre count", a?.pieces[0].count ?? -1, 8);
  check("XChain X-block merged centre size", a?.pieces[0].w ?? -1, 6.5);
  check("XChain X-arm HST starting squares", b?.pieces[0].count ?? -1, 48);
  check("XChain X-arm HST blank", b?.pieces[0].w ?? -1, 3.88);
  check("XChain background HST starting squares", c?.pieces.find(p => p.w === 3.88)?.count ?? -1, 48);
  check("XChain chain merged centre count", d?.pieces[0].count ?? -1, 8);
  check("XChain chain merged centre size", d?.pieces[0].w ?? -1, 4.5);
  check("XChain chain accent squares", e?.pieces[0].count ?? -1, 32);
  check("XChain chain corner squares", f?.pieces[0].count ?? -1, 32);
  check("XChain chain background corner squares", c?.pieces.find(p => p.w === 2.5)?.count ?? -1, 64);
  check("XChain chain whole background macro squares", c?.pieces.find(p => p.w === 4.5)?.count ?? -1, 32);
  {
    const ww = calculateYardage({ ...base(), pattern: "whirlwind-waltz", quiltWidth: 48, quiltHeight: 48 });
    const wb = ww.fabrics.find(x => x.fabric === "B");
    check("Whirlwind background quadrant bars", wb?.pieces.find(p => p.w === 4.5 && p.h === 2.5)?.count ?? -1, 64);
    check("Whirlwind background squares", wb?.pieces.find(p => p.w === 2.5 && p.h === 2.5)?.count ?? -1, 64);
    check("Whirlwind background HST starters", wb?.pieces.filter(p => p.w === 2.88).reduce((n, p) => n + p.count, 0) ?? -1, 64);
  }
  const odd = calculateYardage({ ...base(), pattern: "x-marks-the-chain", quiltWidth: 36, quiltHeight: 60 });
  check("XChain odd split X blocks", odd.fabrics.find(x => x.fabric === "A")?.pieces[0].count ?? -1, 8);
  check("XChain odd split chain blocks", odd.fabrics.find(x => x.fabric === "D")?.pieces[0].count ?? -1, 7);
}

console.log("\n=== Bird Nest: one 15-inch block, straight-grain diamonds and whole dark fields ===");
{
  const r = calculateYardage({ ...base(), pattern: "bird-nest", blockSize: 15, quiltWidth: 15, quiltHeight: 15 });
  check("Bird Nest outer diamond squares", r.fabrics.find(f => f.fabric === "F")?.pieces[0].count ?? -1, 4);
  check("Bird Nest mint diamond squares", r.fabrics.find(f => f.fabric === "J")?.pieces[0].count ?? -1, 4);
  check("Bird Nest centre square", r.fabrics.find(f => f.fabric === "S")?.pieces[0].count ?? -1, 1);
  check("Bird Nest diamond cut side", r.fabrics.find(f => f.fabric === "F")?.pieces[0].w ?? -1, 3/Math.SQRT2+.5);
  check("Bird Nest setting starter squares", r.fabrics.find(f => f.fabric === "H")?.pieces[0].count ?? -1, 18);
  check("Bird Nest oversized diamond setting blank", r.fabrics.find(f => f.fabric === "H")?.pieces[0].w ?? -1, 2.375);
  check("Bird Nest peach HST starters", r.fabrics.find(f => f.fabric === "E")?.pieces[0].count ?? -1, 2);
  check("Bird Nest whole dark triangle starters", r.fabrics.find(f => f.fabric === "L")?.pieces[0].count ?? -1, 2);
  check("Bird Nest dark blank", r.fabrics.find(f => f.fabric === "L")?.pieces[0].w ?? -1, 6.875);
  check("Bird Nest setting total inches", r.fabrics.find(f => f.fabric === "H")?.totalInches ?? -1, 12.5);
}

console.log("\n=== Five Spot: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "five-spot", quiltWidth: 36, quiltHeight: 36, blockSize: 12, borderWidth: 0, sashingWidth: 0 });
  const inches: Record<string, number> = { A: 15, B: 18 + 4 / Math.SQRT2 + .5, C: 9, D: 6, E: 3 * (4 / Math.SQRT2 + .5) + 7.5 };
  for (const [fabric, expected] of Object.entries(inches)) check(`Five Spot ${fabric} bolt inches`, r.fabrics.find(f => f.fabric === fabric)?.totalInches ?? -1, expected);
  const finished = calculateYardage({ ...base(), pattern: "five-spot", quiltWidth: 46, quiltHeight: 46, blockSize: 12, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("Five Spot 12 sashes and four intersections: five 2.5-inch strips", finished.fabrics.find(f => f.fabric === "F")?.totalInches ?? -1, 12.5);
  check("Five Spot 40-inch inner top border: five 3.5-inch strips", finished.fabrics.find(f => f.fabric === "G")?.totalInches ?? -1, 17.5);
}

console.log("\n=== Fancy Contrary Wife: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "fancy-contrary-wife", quiltWidth: 36, quiltHeight: 36 });
  // A/B: 3×2.5-inch plain-square strips + 3×3-inch HST strips + 3×5.5-inch QST strips.
  for (const f of ["A", "B"]) check(`Fancy Contrary Wife ${f} bolt inches`, r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1, 33);
  check("Fancy Contrary Wife centre bolt inches", r.fabrics.find(x => x.fabric === "C")?.totalInches ?? -1, 4.5);
  const finished = calculateYardage({ ...base(), pattern: "fancy-contrary-wife", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("Fancy Contrary Wife sashing bolt inches", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("Fancy Contrary Wife border bolt inches", finished.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Double Nine Patch: nine blocks at 9, 12, 15 and 18 inches ===");
{
  // 44" bolt -> 42.5" usable. Small squares = block/9 + 0.5; large = block/3 + 0.5.
  // Per block: 4 A, 20 B, 16 C, 5 D, 4 E (49 pieces).
  const cases: [number, number, number][] = [[9, 1.5, 3.5], [12, 11 / 6, 4.5], [15, 13 / 6, 5.5], [18, 2.5, 6.5]];
  for (const [block, small, large] of cases) {
    const r = calculateYardage({ ...base(), pattern: "double-nine-patch", quiltWidth: block * 3, quiltHeight: block * 3, blockSize: block });
    const per = (cut: number) => Math.floor(42.5 / cut);
    const inches = (n: number, cut: number) => Math.ceil(n / per(cut)) * cut;
    const f = (k: string) => r.fabrics.find(x => x.fabric === k);
    check(`DNP ${block}" large squares count`, f("A")?.pieces[0].count ?? -1, 36);
    check(`DNP ${block}" large cut`, f("A")?.pieces[0].w ?? -1, large);
    check(`DNP ${block}" A bolt inches`, f("A")?.totalInches ?? -1, inches(36, large));
    for (const [k, n] of [["B", 180], ["C", 144], ["D", 45], ["E", 36]] as const) {
      check(`DNP ${block}" ${k} small count`, f(k)?.pieces[0].count ?? -1, n);
      check(`DNP ${block}" ${k} small cut`, f(k)?.pieces[0].w ?? -1, small);
      check(`DNP ${block}" ${k} bolt inches`, f(k)?.totalInches ?? -1, inches(n, small));
    }
    check(`DNP ${block}" total pieces`, r.fabrics.reduce((s, x) => s + x.pieces.reduce((t, p) => t + p.count, 0), 0), 441);
  }
  // 12-inch hand check: A 4 strips × 4.5 = 18; B 8 strips × 1.8333 = 14.6667.
  const r12 = calculateYardage({ ...base(), pattern: "double-nine-patch", quiltWidth: 36, quiltHeight: 36 });
  check("DNP 12-inch A hand check", r12.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 18);
  check("DNP 12-inch B hand check", r12.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 8 * 11 / 6);
  const finished = calculateYardage({ ...base(), pattern: "double-nine-patch", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("DNP sashing: 12 strips + 4 intersections in five 2.5-inch strips", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("DNP 40-inch inner border: five 3.5-inch strips", finished.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
}
console.log("\n=== The Practical Orchard: two-fabric nine-patch with hourglass centre ===");
{
  // 12-inch, nine blocks: 36 squares at 4.5 (9 per 42.5" strip -> 4 strips = 18) + 5 starters at 5.25 (8 per strip -> 1 strip) = 23.25 per fabric.
  const r = calculateYardage({ ...base(), pattern: "practical-orchard", quiltWidth: 36, quiltHeight: 36 });
  const f = (k: string) => r.fabrics.find(x => x.fabric === k);
  for (const k of ["A", "B"]) {
    check(`PO 12-inch ${k} plain squares`, f(k)?.pieces[0].count ?? -1, 36);
    check(`PO 12-inch ${k} square cut`, f(k)?.pieces[0].w ?? -1, 4.5);
    check(`PO 12-inch ${k} hourglass starters (ceil(9/2))`, f(k)?.pieces[1].count ?? -1, 5);
    check(`PO 12-inch ${k} hourglass starter cut (4 + 1.25)`, f(k)?.pieces[1].w ?? -1, 5.25);
    check(`PO 12-inch ${k} bolt inches`, f(k)?.totalInches ?? -1, 23.25);
  }
  // 10-inch: unit 3.3333 -> squares 3.8333 (11 per strip -> 4 strips) + starters 4.5833 rounded UP to 4.625 (9 per strip -> 1 strip).
  const ten = calculateYardage({ ...base(), pattern: "practical-orchard", quiltWidth: 30, quiltHeight: 30, blockSize: 10 });
  check("PO 10-inch starter rounds up to 4.625", ten.fabrics.find(x => x.fabric === "A")?.pieces[1].w ?? -1, 4.625);
  check("PO 10-inch A bolt inches", ten.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 4 * 23 / 6 + 4.625);
  // Twelve blocks -> six pairs, no spares.
  const twelve = calculateYardage({ ...base(), pattern: "practical-orchard", quiltWidth: 48, quiltHeight: 36 });
  check("PO twelve blocks: six starter pairs", twelve.fabrics.find(x => x.fabric === "B")?.pieces[1].count ?? -1, 6);
  const finished = calculateYardage({ ...base(), pattern: "practical-orchard", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("PO sashing: 12 strips + 4 intersections in five 2.5-inch strips", finished.fabrics.find(x => x.fabric === "C")?.totalInches ?? -1, 12.5);
  check("PO border: five 3.5-inch strips", finished.fabrics.find(x => x.fabric === "D")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Grecian Square: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "grecian-square", quiltWidth: 36, quiltHeight: 36 });
  // A: 18 HST starters at 5 (8 per strip -> 3 strips = 15) + 36 bars 2.5x4.5 (9 per strip -> 4 strips = 10).
  check("Grecian Square dark bolt inches", r.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 25);
  check("Grecian Square centre bolt inches", r.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 4.5);
  check("Grecian Square inner bars bolt inches", r.fabrics.find(x => x.fabric === "C")?.totalInches ?? -1, 10);
  check("Grecian Square corner bolt inches", r.fabrics.find(x => x.fabric === "D")?.totalInches ?? -1, 15);
}
console.log("\n=== Eccentric Star: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "eccentric-star", quiltWidth: 36, quiltHeight: 36 });
  check("Eccentric Star dark: one 4.5-inch centre strip + five 5-inch HST strips", r.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 29.5);
  for (const f of ["B", "C"]) check(`Eccentric Star ${f}: three 5-inch HST strips`, r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1, 15);
  const finished = calculateYardage({ ...base(), pattern: "eccentric-star", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("Eccentric Star sashing bolt inches", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("Eccentric Star border bolt inches", finished.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Indian Puzzle: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "indian-puzzle", quiltWidth: 36, quiltHeight: 36 });
  // A: two large-geese strips at 5.5 + three wing strips at 3 + two setting strips at 3.
  check("Indian Puzzle dark bolt inches", r.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 26);
  // B: three plain strips at 2.5 + three HST strips at 3 + geese 11+9 + one diamond strip at 3.3284.
  check("Indian Puzzle background bolt inches", r.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 39.82842712474619);
  check("Indian Puzzle accent bolt inches", r.fabrics.find(x => x.fabric === "E")?.totalInches ?? -1, 16.5);
  const finished = calculateYardage({ ...base(), pattern: "indian-puzzle", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("Indian Puzzle sashing bolt inches", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("Indian Puzzle border bolt inches", finished.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Hovering Hawks: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "hovering-hawks", quiltWidth: 36, quiltHeight: 36 });
  // A: five 3.5-inch plain-square strips + five 4-inch HST starter strips.
  check("Hovering Hawks background bolt inches", r.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 37.5);
  check("Hovering Hawks hawk bolt inches", r.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 12);
  check("Hovering Hawks accent bolt inches", r.fabrics.find(x => x.fabric === "C")?.totalInches ?? -1, 8);
  const turned = calculateYardage({ ...base(), pattern: "hovering-hawks", quiltWidth: 36, quiltHeight: 36, blockLayout: "alternating" });
  check("Hovering Hawks turning leaves background inches unchanged", turned.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 37.5);
  const finished = calculateYardage({ ...base(), pattern: "hovering-hawks", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("Hovering Hawks sashing bolt inches", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("Hovering Hawks border bolt inches", finished.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Stepping Cubes: nine 12-, 9- and 10-inch blocks ===");
{
  const inch = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const pieces = (r: ReturnType<typeof calculateYardage>, f: string, label: string) => r.fabrics.find(x => x.fabric === f)?.pieces.filter(p => p.label.startsWith(label)).reduce((n, p) => n + p.count, 0) ?? -1;
  const stripsAt = (r: ReturnType<typeof calculateYardage>, f: string, width: number) => r.fabrics.find(x => x.fabric === f)?.strips.filter(g => Math.abs(g.stripWidth - width) < 1e-6).reduce((n, g) => n + g.count, 0) ?? -1;
  // 12" block: unit 2", trim 2.5", large square 4.5", bar 4.5 x 2.5, rectangle 8.5 x 4.5, starter 3".
  // 42.5" usable -> 17 x 2.5", 14 x 3", 9 x 4.5" per strip.
  // Per block: A 4 starters; B 4 squares + 4 starters; C 2 large squares + 1 rectangle; D 1 bar + 2 squares + 4 starters.
  const r = calculateYardage({ ...base(), pattern: "stepping-cubes", quiltWidth: 36, quiltHeight: 36 });
  check("Stepping Cubes A starters (4/block)", pieces(r, "A", "HST starter"), 36);
  check("Stepping Cubes B starters (4/block)", pieces(r, "B", "HST starter"), 36);
  check("Stepping Cubes D starters (4/block)", pieces(r, "D", "HST starter"), 36);
  check("Stepping Cubes B single squares (4/block)", pieces(r, "B", "Single squares"), 36);
  check("Stepping Cubes D single squares (2/block)", pieces(r, "D", "Single squares"), 18);
  check("Stepping Cubes C large squares (2/block)", pieces(r, "C", "Large squares"), 18);
  check("Stepping Cubes C bottom rectangles (1/block)", pieces(r, "C", "Bottom rectangles"), 9);
  check("Stepping Cubes D top bars (1/block)", pieces(r, "D", "Top bars"), 9);
  check("Stepping Cubes accent inches (36 -> 3 strips x 3)", inch(r, "A"), 9);
  check("Stepping Cubes light inches (3 x 2.5 + 3 x 3)", inch(r, "B"), 16.5);
  check("Stepping Cubes field inches (2 x 4.5 + 1 x 8.5 strip sub-cut at 4.5)", inch(r, "C"), 17.5);
  check("Stepping Cubes field uses one 8.5-inch strip for the rectangles", stripsAt(r, "C", 8.5), 1);
  check("Stepping Cubes dark inches (85.5 inches of bars + squares -> 3 x 2.5, + 3 x 3)", inch(r, "D"), 16.5);
  check("Stepping Cubes dark bars and squares share three 2.5-inch strips", stripsAt(r, "D", 2.5), 3);
  const turned = calculateYardage({ ...base(), pattern: "stepping-cubes", quiltWidth: 36, quiltHeight: 36, blockLayout: "alternating" });
  check("Stepping Cubes turning leaves field inches unchanged", inch(turned, "C"), 17.5);
  check("Stepping Cubes turning leaves dark inches unchanged", inch(turned, "D"), 16.5);
  // 9" block: unit 1.5", trim 2", large square 3.5", bar 3.5 x 2, rectangle 6.5 x 3.5, starter 2.5".
  // 21 x 2", 17 x 2.5", 12 x 3.5" per strip. A: 36 -> 3 x 2.5 = 7.5. B: 36 sq -> 2 x 2 + 3 x 2.5 = 11.5.
  // C: 9 rectangles (58.5") + 18 squares (63") share 3.5" strips: 6 rect + 1 sq (42.5"), 3 rect + 6 sq (40.5"), 11 sq (38.5")
  //    -> 3 strips x 3.5 = 10.5, beating a separate 6.5" strip for the rectangles (2 x 3.5 + 6.5 = 13.5).
  // D: 9 bars (31.5") + 18 squares (36") = 67.5" on 2" strips -> 2 strips = 4; + 3 x 2.5 = 11.5.
  const nine = calculateYardage({ ...base(), pattern: "stepping-cubes", quiltWidth: 27, quiltHeight: 27, blockSize: 9 });
  check("Stepping Cubes 9-inch accent inches", inch(nine, "A"), 7.5);
  check("Stepping Cubes 9-inch light inches", inch(nine, "B"), 11.5);
  check("Stepping Cubes 9-inch field inches", inch(nine, "C"), 10.5);
  check("Stepping Cubes 9-inch field shares three 3.5-inch strips", stripsAt(nine, "C", 3.5), 3);
  check("Stepping Cubes 9-inch dark inches", inch(nine, "D"), 11.5);
  // 10" block: trim 2.1667 (19/strip), large square 3.8333 (11/strip), rectangle 7.1667 x 3.8333, starter 2.75 (15/strip).
  // A: 3 x 2.75 = 8.25. B: 2 x 2.1667 + 8.25 = 12.5833. C: 2 x 3.8333 + 1 x 7.1667 = 14.8333.
  // D: 9 bars (34.5") + 18 squares (39") = 73.5" -> 2 strips x 2.1667 + 8.25 = 12.5833.
  const ten = calculateYardage({ ...base(), pattern: "stepping-cubes", quiltWidth: 30, quiltHeight: 30, blockSize: 10 });
  check("Stepping Cubes 10-inch accent inches", inch(ten, "A"), 8.25);
  check("Stepping Cubes 10-inch light inches", inch(ten, "B"), 2 * (10 / 6 + 0.5) + 8.25);
  check("Stepping Cubes 10-inch field inches", inch(ten, "C"), 2 * (20 / 6 + 0.5) + (40 / 6 + 0.5));
  check("Stepping Cubes 10-inch dark inches", inch(ten, "D"), 2 * (10 / 6 + 0.5) + 8.25);
  // 12" blocks, 2" sashing, 3" border on 46": 12 rails 2.5 x 12.5 + 4 intersections = 12.5"; border 5 x 3.5".
  const finished = calculateYardage({ ...base(), pattern: "stepping-cubes", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Stepping Cubes sashing bolt inches", inch(finished, "E"), 12.5);
  check("Stepping Cubes border bolt inches", inch(finished, "F"), 17.5);
  check("Stepping Cubes sashed quilt keeps nine blocks of rectangles", pieces(finished, "C", "Bottom rectangles"), 9);
}
console.log("\n=== Lantern Weave: nine 12-inch and nine 9-inch blocks ===");
{
  const inch = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const pieces = (r: ReturnType<typeof calculateYardage>, f: string, label: string) => r.fabrics.find(x => x.fabric === f)?.pieces.filter(p => p.label.startsWith(label)).reduce((n, p) => n + p.count, 0) ?? -1;
  // 12" block: unit 2", trim 2.5", starter 3"; 42.5" usable -> 17 squares or 14 starters per strip.
  // Per block: 4 B + 4 C whole squares; starters 12 A, 6 B, 6 C, 4 D (pairs 4 B/A, 4 C/A, 4 D/A, 2 B/C).
  const r = calculateYardage({ ...base(), pattern: "diamond-weave", quiltWidth: 36, quiltHeight: 36 });
  check("Lantern Weave A starters (12/block)", pieces(r, "A", "HST starter"), 108);
  check("Lantern Weave B starters (6/block)", pieces(r, "B", "HST starter"), 54);
  check("Lantern Weave C starters (6/block)", pieces(r, "C", "HST starter"), 54);
  check("Lantern Weave D starters (4/block)", pieces(r, "D", "HST starter"), 36);
  check("Lantern Weave B whole squares (4/block)", pieces(r, "B", "Top ribbon squares"), 36);
  check("Lantern Weave C whole squares (4/block)", pieces(r, "C", "Under ribbon squares"), 36);
  check("Lantern Weave background inches (108 -> 8 strips x 3)", inch(r, "A"), 24);
  check("Lantern Weave top ribbon inches (3 x 2.5 + 4 x 3)", inch(r, "B"), 19.5);
  check("Lantern Weave under ribbon inches (3 x 2.5 + 4 x 3)", inch(r, "C"), 19.5);
  check("Lantern Weave accent inches (36 -> 3 strips x 3)", inch(r, "D"), 9);
  const turned = calculateYardage({ ...base(), pattern: "diamond-weave", quiltWidth: 36, quiltHeight: 36, blockLayout: "alternating" });
  check("Lantern Weave turning leaves background inches unchanged", inch(turned, "A"), 24);
  check("Lantern Weave turning leaves top ribbon inches unchanged", inch(turned, "B"), 19.5);
  // 9" block: unit 1.5", trim 2", starter 2.5" -> 21 squares or 17 starters per strip.
  const nine = calculateYardage({ ...base(), pattern: "diamond-weave", quiltWidth: 27, quiltHeight: 27, blockSize: 9 });
  check("Lantern Weave 9-inch background inches (108 -> 7 x 2.5)", inch(nine, "A"), 17.5);
  check("Lantern Weave 9-inch top ribbon inches (2 x 2 + 4 x 2.5)", inch(nine, "B"), 14);
  check("Lantern Weave 9-inch accent inches (36 -> 3 x 2.5)", inch(nine, "D"), 7.5);
  // 12" blocks, 2" sashing, 3" border on 46": 12 rails 2.5 x 12.5 + 4 intersections = 12.5"; border 5 x 3.5".
  const finished = calculateYardage({ ...base(), pattern: "diamond-weave", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Lantern Weave sashing bolt inches", inch(finished, "E"), 12.5);
  check("Lantern Weave border bolt inches", inch(finished, "F"), 17.5);
  check("Lantern Weave sashed quilt keeps nine blocks of A starters", pieces(finished, "A", "HST starter"), 108);
}
console.log("\n=== Twinkle Lattice: nine 12-, 8-, 10- and 16-inch blocks ===");
{
  const inch = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const starters = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.pieces.filter(p => p.label.startsWith("HST starter")).reduce((n, p) => n + p.count, 0) ?? -1;
  // 12" block: unit 3", trim 3.5", starter 4" -> 10 per 42.5" strip. Per block 2 A, 6 B, 6 C, 2 D.
  const r = calculateYardage({ ...base(), pattern: "twinkle-lattice", quiltWidth: 36, quiltHeight: 36 });
  check("Twinkle Lattice A starters (2/block)", starters(r, "A"), 18);
  check("Twinkle Lattice B starters (6/block)", starters(r, "B"), 54);
  check("Twinkle Lattice C starters (6/block)", starters(r, "C"), 54);
  check("Twinkle Lattice D starters (2/block)", starters(r, "D"), 18);
  check("Twinkle Lattice corner accent inches (18 -> 2 strips x 4)", inch(r, "A"), 8);
  check("Twinkle Lattice frame inches (54 -> 6 strips x 4)", inch(r, "B"), 24);
  check("Twinkle Lattice ring inches (54 -> 6 strips x 4)", inch(r, "C"), 24);
  check("Twinkle Lattice centre inches (18 -> 2 strips x 4)", inch(r, "D"), 8);
  // 8" block: unit 2", starter 3" -> 14 per strip.
  const eight = calculateYardage({ ...base(), pattern: "twinkle-lattice", quiltWidth: 24, quiltHeight: 24, blockSize: 8 });
  check("Twinkle Lattice 8-inch A inches (18 -> 2 x 3)", inch(eight, "A"), 6);
  check("Twinkle Lattice 8-inch B inches (54 -> 4 x 3)", inch(eight, "B"), 12);
  check("Twinkle Lattice 8-inch D inches (18 -> 2 x 3)", inch(eight, "D"), 6);
  // 10" block: unit 2.5", starter 3.5" -> 12 per strip.
  const ten = calculateYardage({ ...base(), pattern: "twinkle-lattice", quiltWidth: 30, quiltHeight: 30, blockSize: 10 });
  check("Twinkle Lattice 10-inch A inches (18 -> 2 x 3.5)", inch(ten, "A"), 7);
  check("Twinkle Lattice 10-inch C inches (54 -> 5 x 3.5)", inch(ten, "C"), 17.5);
  // 16" block: unit 4", starter 5" -> 8 per strip.
  const sixteen = calculateYardage({ ...base(), pattern: "twinkle-lattice", quiltWidth: 48, quiltHeight: 48, blockSize: 16 });
  check("Twinkle Lattice 16-inch A inches (18 -> 3 x 5)", inch(sixteen, "A"), 15);
  check("Twinkle Lattice 16-inch B inches (54 -> 7 x 5)", inch(sixteen, "B"), 35);
  // 12" blocks, 2" sashing, 3" border on 46": 12 rails 2.5 x 12.5 (3/strip -> 4 strips) + 4 intersections (1 strip) = 12.5"; border 5 x 3.5".
  const finished = calculateYardage({ ...base(), pattern: "twinkle-lattice", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Twinkle Lattice sashing bolt inches", inch(finished, "E"), 12.5);
  check("Twinkle Lattice border bolt inches", inch(finished, "F"), 17.5);
  check("Twinkle Lattice sashed quilt keeps nine blocks of B starters", starters(finished, "B"), 54);
}
console.log("\n=== Wyoming Valley: nine 12-inch and nine 9-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "wyoming-valley", quiltWidth: 36, quiltHeight: 36 });
  // Hand math, 42.5" usable. Unit 2", trim 2.5", starter 3".
  // A = 36 corner squares (17/strip -> 3 strips = 7.5") + 99 starters (14/strip -> 8 strips = 24").
  check("Wyoming Valley background bolt inches", r.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 31.5);
  // B = 72 starters (63 with A + 9 with D) -> 6 strips = 18"; C = 72 (36 with A + 36 with D) -> 18".
  check("Wyoming Valley dark star bolt inches", r.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 18);
  check("Wyoming Valley star points bolt inches", r.fabrics.find(x => x.fabric === "C")?.totalInches ?? -1, 18);
  // D = 45 starters (36 with C + 9 with B) -> 4 strips = 12".
  check("Wyoming Valley inner accent bolt inches", r.fabrics.find(x => x.fabric === "D")?.totalInches ?? -1, 12);
  const starters = (f: string) => r.fabrics.find(x => x.fabric === f)?.pieces.filter(p => p.label.startsWith("HST starter")).reduce((n, p) => n + p.count, 0) ?? -1;
  check("Wyoming Valley A starters (11/block)", starters("A"), 99);
  check("Wyoming Valley B starters (8/block)", starters("B"), 72);
  check("Wyoming Valley C starters (8/block)", starters("C"), 72);
  check("Wyoming Valley D starters (5/block)", starters("D"), 45);
  const turned = calculateYardage({ ...base(), pattern: "wyoming-valley", quiltWidth: 36, quiltHeight: 36, blockLayout: "alternating" });
  check("Wyoming Valley turning leaves background inches unchanged", turned.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 31.5);
  const nine = calculateYardage({ ...base(), pattern: "wyoming-valley", quiltWidth: 27, quiltHeight: 27, blockSize: 9 });
  // Unit 1.5", trim 2", starter 2.5": A = 36 (21/strip, 2 strips = 4") + 99 (17/strip, 6 strips = 15").
  check("Wyoming Valley 9-inch background inches", nine.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 19);
  check("Wyoming Valley 9-inch dark star inches", nine.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 12.5);
  check("Wyoming Valley 9-inch inner accent inches", nine.fabrics.find(x => x.fabric === "D")?.totalInches ?? -1, 7.5);
  const finished = calculateYardage({ ...base(), pattern: "wyoming-valley", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Wyoming Valley sashing bolt inches", finished.fabrics.find(x => x.fabric === "E")?.totalInches ?? -1, 12.5);
  check("Wyoming Valley border bolt inches", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Flying Dutchman: nine 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "flying-dutchman", quiltWidth: 36, quiltHeight: 36 });
  // Hand math, 42" usable: A = 36 plain 3.5" squares (12/strip -> 3 strips = 10.5") + 36 4" starters (10/strip -> 4 strips = 16").
  check("Flying Dutchman background bolt inches", r.fabrics.find(x => x.fabric === "A")?.totalInches ?? -1, 26.5);
  // B = 54 4" starters (36 wing + 18 star) -> 6 strips = 24"; C = 18 starters -> 2 strips = 8".
  check("Flying Dutchman main bolt inches", r.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 24);
  check("Flying Dutchman accent bolt inches", r.fabrics.find(x => x.fabric === "C")?.totalInches ?? -1, 8);
  const turned = calculateYardage({ ...base(), pattern: "flying-dutchman", quiltWidth: 36, quiltHeight: 36, blockLayout: "alternating" });
  check("Flying Dutchman turning leaves main inches unchanged", turned.fabrics.find(x => x.fabric === "B")?.totalInches ?? -1, 24);
  const finished = calculateYardage({ ...base(), pattern: "flying-dutchman", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2, assignments: { sashing: "F", border: "G" } });
  check("Flying Dutchman sashing bolt inches", finished.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("Flying Dutchman border bolt inches", finished.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
}
console.log("\n=== Union Square: nine and twelve 12-inch blocks ===");
for (const [height, n, a, b] of [[36,9,33,21],[48,12,41.5,28.5]]) {
  const r = calculateYardage({ ...base(), pattern: "union-square", quiltWidth: 36, quiltHeight: height });
  // 42.5 usable: 16 small squares/2.5-inch strip, 14 HST starters/3-inch
  // strip, 7 QST starters/5.5-inch strip, 9 centres/4.5-inch strip.
  check(`Union Square ${n} blocks background inches`,r.fabrics.find(f=>f.fabric==="A")?.totalInches ?? -1,a);
  check(`Union Square ${n} blocks main inches`,r.fabrics.find(f=>f.fabric==="B")?.totalInches ?? -1,b);
  for (const f of ["C","D"]) check(`Union Square ${n} blocks ${f} inches`,r.fabrics.find(x=>x.fabric===f)?.totalInches ?? -1,11);
}
{
  const r = calculateYardage({ ...base(), pattern: "union-square", quiltWidth: 46, quiltHeight: 46, sashingWidth: 2, borderWidth: 3 });
  check("Union Square sashing inches",r.fabrics.find(f=>f.fabric==="E")?.totalInches ?? -1,12.5);
  check("Union Square border inches",r.fabrics.find(f=>f.fabric==="F")?.totalInches ?? -1,17.5);
}
console.log("\n=== Pinwheel Garden: twelve 12-inch blocks, 8-, 10- and 16-inch, sashed ===");
{
  const inch = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const cutCount = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.pieces.reduce((n, p) => n + p.count, 0) ?? -1;
  const cutSize = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.pieces[0]?.w ?? -1;
  // Hand math, 44" WOF = 42.5" usable. 12" block: m 3", small squares 4", goose square 7.5".
  // Per block: A 8 (2 with B, 2 with D, 4 sky), B 2, D 2, C 1 -> 13 cuts, 8 HSTs, 4 geese.
  const r = calculateYardage({ ...base(), pattern: "pinwheel-garden", quiltWidth: 36, quiltHeight: 48 });
  check("Pinwheel Garden A squares (8/block x 12)", cutCount(r, "A"), 96);
  check("Pinwheel Garden B starters (2/block x 12)", cutCount(r, "B"), 24);
  check("Pinwheel Garden C goose squares (1/block x 12)", cutCount(r, "C"), 12);
  check("Pinwheel Garden D starters (2/block x 12)", cutCount(r, "D"), 24);
  check("Pinwheel Garden HSTs for the quilt", (cutCount(r, "B") + cutCount(r, "D")) * 2, 96);
  check("Pinwheel Garden geese for the quilt", cutCount(r, "C") * 4, 48);
  check("Pinwheel Garden small square size", cutSize(r, "A"), 4);
  check("Pinwheel Garden goose square size", cutSize(r, "C"), 7.5);
  check("Pinwheel Garden A inches (96 @ 10/strip -> 10 strips x 4)", inch(r, "A"), 40);
  check("Pinwheel Garden B inches (24 -> 3 strips x 4)", inch(r, "B"), 12);
  check("Pinwheel Garden D inches (24 -> 3 strips x 4)", inch(r, "D"), 12);
  check("Pinwheel Garden C inches (12 @ 5/strip -> 3 strips x 7.5)", inch(r, "C"), 22.5);

  // Nine blocks at every table size: [block, small square, goose square, A inches, B/D inches, C inches].
  // 8": 72 @ 14/strip -> 6 x 3 = 18; 18 -> 2 x 3 = 6; 9 @ 7/strip -> 2 x 5.5 = 11.
  // 10": 72 @ 12 -> 6 x 3.5 = 21; 18 -> 2 x 3.5 = 7; 9 @ 6 -> 2 x 6.5 = 13.
  // 12": 72 @ 10 -> 8 x 4 = 32; 18 -> 2 x 4 = 8; 9 @ 5 -> 2 x 7.5 = 15.
  // 16": 72 @ 8 -> 9 x 5 = 45; 18 -> 3 x 5 = 15; 9 @ 4 -> 3 x 9.5 = 28.5.
  for (const [block, small, large, a, bd, c] of [[8, 3, 5.5, 18, 6, 11], [10, 3.5, 6.5, 21, 7, 13], [12, 4, 7.5, 32, 8, 15], [16, 5, 9.5, 45, 15, 28.5]]) {
    const q = calculateYardage({ ...base(), pattern: "pinwheel-garden", quiltWidth: block * 3, quiltHeight: block * 3, blockSize: block });
    check(`Pinwheel Garden ${block}-inch A squares`, cutCount(q, "A"), 72);
    check(`Pinwheel Garden ${block}-inch B starters`, cutCount(q, "B"), 18);
    check(`Pinwheel Garden ${block}-inch C goose squares`, cutCount(q, "C"), 9);
    check(`Pinwheel Garden ${block}-inch D starters`, cutCount(q, "D"), 18);
    check(`Pinwheel Garden ${block}-inch small square size`, cutSize(q, "A"), small);
    check(`Pinwheel Garden ${block}-inch B square size`, cutSize(q, "B"), small);
    check(`Pinwheel Garden ${block}-inch D square size`, cutSize(q, "D"), small);
    check(`Pinwheel Garden ${block}-inch goose square size`, cutSize(q, "C"), large);
    check(`Pinwheel Garden ${block}-inch A inches`, inch(q, "A"), a);
    check(`Pinwheel Garden ${block}-inch B inches`, inch(q, "B"), bd);
    check(`Pinwheel Garden ${block}-inch D inches`, inch(q, "D"), bd);
    check(`Pinwheel Garden ${block}-inch C inches`, inch(q, "C"), c);
  }

  // Nine 12" blocks, 2" sashing, 3" border: 46 x 46. Sashing 12 strips 2.5 x 12.5 (3/strip -> 4)
  // + 4 squares -> 5 strips x 2.5 = 12.5; border 5 strips x 3.5 = 17.5.
  const finished = calculateYardage({ ...base(), pattern: "pinwheel-garden", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Pinwheel Garden sashed quilt keeps nine blocks of A squares", cutCount(finished, "A"), 72);
  check("Pinwheel Garden sashed A inches", inch(finished, "A"), 32);
  check("Pinwheel Garden sashing bolt inches", inch(finished, "E"), 12.5);
  check("Pinwheel Garden border bolt inches", inch(finished, "F"), 17.5);
}
console.log("\n=== Kisses and Rings: nine blocks at every table size, shared, reassigned, sashed ===");
{
  type Res = ReturnType<typeof calculateYardage>;
  const inch = (r: Res, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const line = (r: Res, f: string, size: number) => r.fabrics.find(x => x.fabric === f)?.strips.find(g => Math.abs(g.stripWidth - size) < 1e-6);
  const cutsAt = (r: Res, f: string, size: number) => line(r, f, size)?.pieces.reduce((n, p) => n + p.count, 0) ?? -1;
  const stripsAt = (r: Res, f: string, size: number) => line(r, f, size)?.count ?? -1;
  // Hand math, 44" WOF = 42.5" usable, nine blocks (3 x 3), no sashing or border.
  // Per block: A 2 starters; B 2 starters + 4 edge squares + 4 flip squares; C 1 centre + 12 flip squares.
  // Quilt: A 18 starters; B 18 starters, 36 edge, 36 flip; C 9 centre, 108 flip.
  // [block, unit, flip, unitTrim, starter, blockTrim, starter strips, B edge strips, B flip strips, C centre strips, C flip strips]
  //  6": starter 3 (14/strip) -> 2; edge 2.5 (17) -> 3; flip 1.5 (28) -> 2; centre -> 1; C flip 108/28 -> 4.
  //  9": starter 4 (10) -> 2; edge 3.5 (12) -> 3; flip 2 (21) -> 2; centre -> 1; C flip 108/21 -> 6.
  // 10": starter 4.375 (9) -> 2; edge 3.8333 (11) -> 4; flip 2.1667 (19) -> 2; centre -> 1; C flip 108/19 -> 6.
  // 12": starter 5 (8) -> 3; edge 4.5 (9) -> 4; flip 2.5 (17) -> 3; centre -> 1; C flip 108/17 -> 7.
  // 15": starter 6 (7) -> 3; edge 5.5 (7) -> 6; flip 3 (14) -> 3; centre 9/7 -> 2; C flip 108/14 -> 8.
  // 18": starter 7 (6) -> 3; edge 6.5 (6) -> 6; flip 3.5 (12) -> 3; centre 9/6 -> 2; C flip 108/12 -> 9.
  const table: number[][] = [
    [6, 1, 1.5, 2.5, 3, 6.5, 2, 3, 2, 1, 4],
    [9, 1.5, 2, 3.5, 4, 9.5, 2, 3, 2, 1, 6],
    [10, 10 / 6, 10 / 6 + 0.5, 20 / 6 + 0.5, 4.375, 10.5, 2, 4, 2, 1, 6],
    [12, 2, 2.5, 4.5, 5, 12.5, 3, 4, 3, 1, 7],
    [15, 2.5, 3, 5.5, 6, 15.5, 3, 6, 3, 2, 8],
    [18, 3, 3.5, 6.5, 7, 18.5, 3, 6, 3, 2, 9],
  ];
  for (const [block, unit, flip, unitTrim, starter, blockTrim, sStrips, eStrips, bfStrips, cStrips, cfStrips] of table) {
    const d = kissesAndRingsDimensions(block);
    check(`Kisses and Rings ${block}-inch unit`, d.unit, unit);
    check(`Kisses and Rings ${block}-inch flip square`, d.flipSquare, flip);
    check(`Kisses and Rings ${block}-inch unit trim`, d.unitTrim, unitTrim);
    check(`Kisses and Rings ${block}-inch HST starter`, d.hstStarter, starter);
    check(`Kisses and Rings ${block}-inch block trim`, d.blockTrim, blockTrim);
    check(`Kisses and Rings ${block}-inch row width`, d.rowTrim.w, blockTrim);
    check(`Kisses and Rings ${block}-inch row height`, d.rowTrim.h, unitTrim);
    check(`Kisses and Rings ${block}-inch three units less two seams`, 3 * d.unitTrim - 1, blockTrim);
    const q = calculateYardage({ ...base(), pattern: "kisses-and-rings", quiltWidth: block * 3, quiltHeight: block * 3, blockSize: block });
    check(`Kisses and Rings ${block}-inch A starters`, cutsAt(q, "A", starter), 18);
    check(`Kisses and Rings ${block}-inch A starter strips`, stripsAt(q, "A", starter), sStrips);
    check(`Kisses and Rings ${block}-inch B starters`, cutsAt(q, "B", starter), 18);
    check(`Kisses and Rings ${block}-inch B starter strips`, stripsAt(q, "B", starter), sStrips);
    check(`Kisses and Rings ${block}-inch B edge squares`, cutsAt(q, "B", unitTrim), 36);
    check(`Kisses and Rings ${block}-inch B edge strips`, stripsAt(q, "B", unitTrim), eStrips);
    check(`Kisses and Rings ${block}-inch B flip squares`, cutsAt(q, "B", flip), 36);
    check(`Kisses and Rings ${block}-inch B flip strips`, stripsAt(q, "B", flip), bfStrips);
    check(`Kisses and Rings ${block}-inch C centre squares`, cutsAt(q, "C", unitTrim), 9);
    check(`Kisses and Rings ${block}-inch C centre strips`, stripsAt(q, "C", unitTrim), cStrips);
    check(`Kisses and Rings ${block}-inch C flip squares`, cutsAt(q, "C", flip), 108);
    check(`Kisses and Rings ${block}-inch C flip strips`, stripsAt(q, "C", flip), cfStrips);
    check(`Kisses and Rings ${block}-inch A inches`, inch(q, "A"), sStrips * starter);
    check(`Kisses and Rings ${block}-inch B inches`, inch(q, "B"), sStrips * starter + eStrips * unitTrim + bfStrips * flip);
    check(`Kisses and Rings ${block}-inch C inches`, inch(q, "C"), cStrips * unitTrim + cfStrips * flip);
  }
  // The 12" base case as plain numbers: A 15", B 15 + 18 + 7.5 = 40.5", C 4.5 + 17.5 = 22".
  const twelve = calculateYardage({ ...base(), pattern: "kisses-and-rings", quiltWidth: 36, quiltHeight: 36 });
  check("Kisses and Rings 12-inch A inches (3 x 5)", inch(twelve, "A"), 15);
  check("Kisses and Rings 12-inch B inches (15 + 18 + 7.5)", inch(twelve, "B"), 40.5);
  check("Kisses and Rings 12-inch C inches (4.5 + 17.5)", inch(twelve, "C"), 22);
  check("Kisses and Rings 12-inch A yards", twelve.fabrics.find(x => x.fabric === "A")?.yards ?? -1, 0.5);
  check("Kisses and Rings 12-inch B yards", twelve.fabrics.find(x => x.fabric === "B")?.yards ?? -1, 1.25);
  check("Kisses and Rings 12-inch C yards", twelve.fabrics.find(x => x.fabric === "C")?.yards ?? -1, 0.75);
  // 10" exact widths: A 2 x 4.375 = 8.75; B 8.75 + 4 x 3.8333 + 2 x 2.1667 = 28.4167; C 3.8333 + 6 x 2.1667 = 16.8333.
  const ten = calculateYardage({ ...base(), pattern: "kisses-and-rings", quiltWidth: 30, quiltHeight: 30, blockSize: 10 });
  check("Kisses and Rings 10-inch A inches", inch(ten, "A"), 8.75);
  check("Kisses and Rings 10-inch B inches", inch(ten, "B"), 28.4167, 0.001);
  check("Kisses and Rings 10-inch C inches", inch(ten, "C"), 16.8333, 0.001);
  // Background + kisses on one fabric: 45 squares at 4.5" -> 5 strips; 144 at 2.5" -> 9 strips.
  const shared = calculateYardage({ ...base(), pattern: "kisses-and-rings", quiltWidth: 36, quiltHeight: 36, assignments: { kiss: "B" } });
  check("Kisses and Rings shared 4.5-inch squares", cutsAt(shared, "B", 4.5), 45);
  check("Kisses and Rings shared 4.5-inch strips", stripsAt(shared, "B", 4.5), 5);
  check("Kisses and Rings shared 2.5-inch squares", cutsAt(shared, "B", 2.5), 144);
  check("Kisses and Rings shared 2.5-inch strips", stripsAt(shared, "B", 2.5), 9);
  check("Kisses and Rings shared B inches (15 + 22.5 + 22.5)", inch(shared, "B"), 60);
  // Reassigned fabrics move intact.
  const moved = calculateYardage({ ...base(), pattern: "kisses-and-rings", quiltWidth: 36, quiltHeight: 36, assignments: { ring: "H", background: "I", kiss: "J" } });
  check("Kisses and Rings reassigned ring inches", inch(moved, "H"), 15);
  check("Kisses and Rings reassigned background inches", inch(moved, "I"), 40.5);
  check("Kisses and Rings reassigned kiss inches", inch(moved, "J"), 22);
  // Nine 12" blocks, 2" sashing, 3" border: 46 x 46. Sashing 12 strips 2.5 x 12.5 (3/strip -> 4)
  // + 4 squares -> 5 strips x 2.5 = 12.5; border 5 strips x 3.5 = 17.5.
  const finished = calculateYardage({ ...base(), pattern: "kisses-and-rings", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Kisses and Rings sashed A inches", inch(finished, "A"), 15);
  check("Kisses and Rings sashed B inches", inch(finished, "B"), 40.5);
  check("Kisses and Rings sashed C inches", inch(finished, "C"), 22);
  check("Kisses and Rings sashing bolt inches", inch(finished, "D"), 12.5);
  check("Kisses and Rings border bolt inches", inch(finished, "E"), 17.5);
}
console.log("\n=== Rattan Diamonds: dimensions, nine blocks at 12 and 10 inches, shared, reassigned, sashed ===");
{
  type Res = ReturnType<typeof calculateYardage>;
  const inch = (r: Res, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const line = (r: Res, f: string, size: number) => r.fabrics.find(x => x.fabric === f)?.strips.find(g => Math.abs(g.stripWidth - size) < 1e-6);
  const cutsAt = (r: Res, f: string, size: number) => line(r, f, size)?.pieces.reduce((n, p) => n + p.count, 0) ?? -1;
  const stripsAt = (r: Res, f: string, size: number) => line(r, f, size)?.count ?? -1;
  // unit = block / 3; unit trim = unit + 1/2; half square = unit + 1 1/4 and quarter square = unit + 1 1/2, both rounded UP to an eighth.
  // [block, unit, unitTrim, halfSquare, quarterSquare, blockTrim]
  const dims: number[][] = [[6, 2, 2.5, 3.25, 3.5, 6.5], [9, 3, 3.5, 4.25, 4.5, 9.5], [10, 10 / 3, 10 / 3 + .5, 4.625, 4.875, 10.5], [12, 4, 4.5, 5.25, 5.5, 12.5], [15, 5, 5.5, 6.25, 6.5, 15.5]];
  for (const [block, unit, unitTrim, half, quarter, blockTrim] of dims) {
    const d = rattanDiamondsDimensions(block);
    check(`Rattan Diamonds ${block}-inch unit`, d.unit, unit);
    check(`Rattan Diamonds ${block}-inch unit trim`, d.unitTrim, unitTrim);
    check(`Rattan Diamonds ${block}-inch half square`, d.halfSquare, half);
    check(`Rattan Diamonds ${block}-inch quarter square`, d.quarterSquare, quarter);
    check(`Rattan Diamonds ${block}-inch block trim`, d.blockTrim, blockTrim);
    check(`Rattan Diamonds ${block}-inch three units less two seams`, 3 * d.unitTrim - 1, blockTrim);
    check(`Rattan Diamonds ${block}-inch untrimmed unit is at least the trim size`, d.untrimmed >= d.unitTrim - 1e-9 ? 1 : 0, 1);
  }
  // 12" blocks, nine blocks, 42.5" usable: 7 squares at 5.5", 8 at 5.25", 9 at 4.5" per strip.
  // Per block: A 1 quarter square + 1 centre; B 2 quarter squares; C 2 half squares; D 1 quarter + 2 half squares.
  const twelve = calculateYardage({ ...base(), pattern: "rattan-diamonds", quiltWidth: 36, quiltHeight: 36 });
  check("Rattan Diamonds 12-inch A quarter squares", cutsAt(twelve, "A", 5.5), 9);
  check("Rattan Diamonds 12-inch A quarter strips (9 / 7)", stripsAt(twelve, "A", 5.5), 2);
  check("Rattan Diamonds 12-inch A centre squares", cutsAt(twelve, "A", 4.5), 9);
  check("Rattan Diamonds 12-inch A centre strips", stripsAt(twelve, "A", 4.5), 1);
  check("Rattan Diamonds 12-inch B quarter squares", cutsAt(twelve, "B", 5.5), 18);
  check("Rattan Diamonds 12-inch B quarter strips (18 / 7)", stripsAt(twelve, "B", 5.5), 3);
  check("Rattan Diamonds 12-inch C half squares", cutsAt(twelve, "C", 5.25), 18);
  check("Rattan Diamonds 12-inch C half strips (18 / 8)", stripsAt(twelve, "C", 5.25), 3);
  check("Rattan Diamonds 12-inch D quarter squares", cutsAt(twelve, "D", 5.5), 9);
  check("Rattan Diamonds 12-inch D quarter strips", stripsAt(twelve, "D", 5.5), 2);
  check("Rattan Diamonds 12-inch D half squares", cutsAt(twelve, "D", 5.25), 18);
  check("Rattan Diamonds 12-inch D half strips", stripsAt(twelve, "D", 5.25), 3);
  check("Rattan Diamonds 12-inch A inches (11 + 4.5)", inch(twelve, "A"), 15.5);
  check("Rattan Diamonds 12-inch B inches (3 x 5.5)", inch(twelve, "B"), 16.5);
  check("Rattan Diamonds 12-inch C inches (3 x 5.25)", inch(twelve, "C"), 15.75);
  check("Rattan Diamonds 12-inch D inches (11 + 15.75)", inch(twelve, "D"), 26.75);
  check("Rattan Diamonds 12-inch A yards", twelve.fabrics.find(x => x.fabric === "A")?.yards ?? -1, 0.5);
  check("Rattan Diamonds 12-inch B yards", twelve.fabrics.find(x => x.fabric === "B")?.yards ?? -1, 0.5);
  check("Rattan Diamonds 12-inch C yards", twelve.fabrics.find(x => x.fabric === "C")?.yards ?? -1, 0.5);
  check("Rattan Diamonds 12-inch D yards", twelve.fabrics.find(x => x.fabric === "D")?.yards ?? -1, 0.75);
  // 10" blocks: 42.5 / 4.875 = 8 per strip; / 4.625 = 9; / 3.8333 = 11.
  const ten = calculateYardage({ ...base(), pattern: "rattan-diamonds", quiltWidth: 30, quiltHeight: 30, blockSize: 10 });
  check("Rattan Diamonds 10-inch A inches (2 x 4.875 + 3.8333)", inch(ten, "A"), 2 * 4.875 + 10 / 3 + .5);
  check("Rattan Diamonds 10-inch B inches (3 x 4.875)", inch(ten, "B"), 14.625);
  check("Rattan Diamonds 10-inch C inches (2 x 4.625)", inch(ten, "C"), 9.25);
  check("Rattan Diamonds 10-inch D inches (9.75 + 9.25)", inch(ten, "D"), 19);
  // Corners + weave on one fabric: 36 half squares at 5.25" -> 5 strips; 9 quarter squares -> 2 strips.
  const shared = calculateYardage({ ...base(), pattern: "rattan-diamonds", quiltWidth: 36, quiltHeight: 36, assignments: { weave: "C" } });
  check("Rattan Diamonds shared half squares", cutsAt(shared, "C", 5.25), 36);
  check("Rattan Diamonds shared half strips (36 / 8)", stripsAt(shared, "C", 5.25), 5);
  check("Rattan Diamonds shared C inches (26.25 + 11)", inch(shared, "C"), 37.25);
  const moved = calculateYardage({ ...base(), pattern: "rattan-diamonds", quiltWidth: 36, quiltHeight: 36, assignments: { centre: "H", diamonds: "I", corners: "J", weave: "K" } });
  check("Rattan Diamonds reassigned centre inches", inch(moved, "H"), 15.5);
  check("Rattan Diamonds reassigned diamonds inches", inch(moved, "I"), 16.5);
  check("Rattan Diamonds reassigned corners inches", inch(moved, "J"), 15.75);
  check("Rattan Diamonds reassigned weave inches", inch(moved, "K"), 26.75);
  // Nine 12" blocks, 2" sashing, 3" border: 46 x 46. Sashing 12 strips 2.5 x 12.5 (3 per strip -> 4) + 4 squares -> 5 x 2.5; border 5 x 3.5.
  const finished = calculateYardage({ ...base(), pattern: "rattan-diamonds", quiltWidth: 46, quiltHeight: 46, borderWidth: 3, sashingWidth: 2 });
  check("Rattan Diamonds sashed A inches", inch(finished, "A"), 15.5);
  check("Rattan Diamonds sashed D inches", inch(finished, "D"), 26.75);
  check("Rattan Diamonds sashing bolt inches", inch(finished, "E"), 12.5);
  check("Rattan Diamonds border bolt inches", inch(finished, "F"), 17.5);
}
console.log("\n=== Georgia: dimension table, nine blocks at 10, 12 and 15 inches, shared, reassigned, sashed ===");
{
  type Res = ReturnType<typeof calculateYardage>;
  const inch = (r: Res, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const line = (r: Res, f: string, size: number) => r.fabrics.find(x => x.fabric === f)?.strips.find(g => Math.abs(g.stripWidth - size) < 1e-6);
  const cutsAt = (r: Res, f: string, size: number) => line(r, f, size)?.pieces.reduce((n, p) => n + p.count, 0) ?? -1;
  const stripsAt = (r: Res, f: string, size: number) => line(r, f, size)?.count ?? -1;
  // u = block / 5; square cut and HST trim = u + 1/2 (exact); starter = u + 1 rounded UP to an eighth;
  // untrimmed HST = starter - 3/8, so trim margin = starter - 3/8 - unit trim.
  // [block, u, unitTrim, hstStarter, blockTrim, trim margin, ruler friendly]
  const dims: number[][] = [[5, 1, 1.5, 2, 5.5, .125, 1], [7.5, 1.5, 2, 2.5, 8, .125, 1], [10, 2, 2.5, 3, 10.5, .125, 1], [12, 2.4, 2.9, 3.5, 12.5, .225, 0], [12.5, 2.5, 3, 3.5, 13, .125, 1], [15, 3, 3.5, 4, 15.5, .125, 1]];
  for (const [block, u, unitTrim, starter, blockTrim, margin, friendly] of dims) {
    const d = georgiaDimensions(block);
    check(`Georgia ${block}-inch unit`, d.unit, u);
    check(`Georgia ${block}-inch unit trim`, d.unitTrim, unitTrim);
    check(`Georgia ${block}-inch HST starter`, d.hstStarter, starter);
    check(`Georgia ${block}-inch block trim`, d.blockTrim, blockTrim);
    check(`Georgia ${block}-inch row width`, d.rowTrim.w, blockTrim);
    check(`Georgia ${block}-inch row height`, d.rowTrim.h, unitTrim);
    check(`Georgia ${block}-inch trim margin`, d.hstStarter - .375 - d.unitTrim, margin);
    check(`Georgia ${block}-inch five rows less four seams`, 5 * d.unitTrim - 2, blockTrim);
    check(`Georgia ${block}-inch ruler friendly`, georgiaRulerFriendly(block) ? 1 : 0, friendly);
  }
  check("Georgia area A", GEORGIA_COUNTS.squares.background, 8);
  check("Georgia area B (9 squares + 4 half triangles)", GEORGIA_COUNTS.squares.chevrons + 4 * .5, 11);
  check("Georgia area C (4 squares + 4 half triangles)", GEORGIA_COUNTS.squares.points + 4 * .5, 6);
  // Nine blocks, 44" WOF = 42.5" usable. Quilt: A 72 squares; B 81 squares + 18 starters; C 36 squares + 18 starters.
  // [block, unitTrim, per strip, starter, per strip, A strips, B strips, C strips, starter strips]
  // 10": 17 per strip -> 72/17 = 5, 81/17 = 5, 36/17 = 3; starters 3" 14 per strip -> 2.
  // 12": 2.9" 14 per strip -> 6, 6, 3; starters 3.5" 12 per strip -> 2.
  // 15": 3.5" 12 per strip -> 6, 7, 3; starters 4" 10 per strip -> 2.
  const cases: number[][] = [[10, 2.5, 3, 5, 5, 3, 2], [12, 2.9, 3.5, 6, 6, 3, 2], [15, 3.5, 4, 6, 7, 3, 2]];
  for (const [block, unitTrim, starter, aStrips, bStrips, cStrips, sStrips] of cases) {
    const q = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: block * 3, quiltHeight: block * 3, blockSize: block });
    check(`Georgia ${block}-inch A squares`, cutsAt(q, "A", unitTrim), 72);
    check(`Georgia ${block}-inch A strips`, stripsAt(q, "A", unitTrim), aStrips);
    check(`Georgia ${block}-inch B squares`, cutsAt(q, "B", unitTrim), 81);
    check(`Georgia ${block}-inch B strips`, stripsAt(q, "B", unitTrim), bStrips);
    check(`Georgia ${block}-inch B starters`, cutsAt(q, "B", starter), 18);
    check(`Georgia ${block}-inch B starter strips`, stripsAt(q, "B", starter), sStrips);
    check(`Georgia ${block}-inch C squares`, cutsAt(q, "C", unitTrim), 36);
    check(`Georgia ${block}-inch C strips`, stripsAt(q, "C", unitTrim), cStrips);
    check(`Georgia ${block}-inch C starters`, cutsAt(q, "C", starter), 18);
    check(`Georgia ${block}-inch C starter strips`, stripsAt(q, "C", starter), sStrips);
    check(`Georgia ${block}-inch A inches`, inch(q, "A"), aStrips * unitTrim);
    check(`Georgia ${block}-inch B inches`, inch(q, "B"), bStrips * unitTrim + sStrips * starter);
    check(`Georgia ${block}-inch C inches`, inch(q, "C"), cStrips * unitTrim + sStrips * starter);
  }
  // The three cases as plain numbers.
  const ten = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: 30, quiltHeight: 30, blockSize: 10 });
  check("Georgia 10-inch A inches", inch(ten, "A"), 12.5);
  check("Georgia 10-inch B inches (12.5 + 6)", inch(ten, "B"), 18.5);
  check("Georgia 10-inch C inches (7.5 + 6)", inch(ten, "C"), 13.5);
  check("Georgia 10-inch A yards", ten.fabrics.find(x => x.fabric === "A")?.yards ?? -1, 0.5);
  check("Georgia 10-inch B yards", ten.fabrics.find(x => x.fabric === "B")?.yards ?? -1, 0.75);
  check("Georgia 10-inch C yards", ten.fabrics.find(x => x.fabric === "C")?.yards ?? -1, 0.5);
  const twelve = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: 36, quiltHeight: 36, blockSize: 12 });
  check("Georgia 12-inch A inches (6 x 2.9)", inch(twelve, "A"), 17.4);
  check("Georgia 12-inch B inches (17.4 + 7)", inch(twelve, "B"), 24.4);
  check("Georgia 12-inch C inches (8.7 + 7)", inch(twelve, "C"), 15.7);
  check("Georgia 12-inch ruler tip shown", (twelve.notes ?? []).filter(n => n.startsWith("Ruler tip")).length, 1);
  check("Georgia 10-inch ruler tip hidden", (ten.notes ?? []).filter(n => n.startsWith("Ruler tip")).length, 0);
  const fifteen = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: 45, quiltHeight: 45, blockSize: 15 });
  check("Georgia 15-inch A inches (6 x 3.5)", inch(fifteen, "A"), 21);
  check("Georgia 15-inch B inches (24.5 + 8)", inch(fifteen, "B"), 32.5);
  check("Georgia 15-inch C inches (10.5 + 8)", inch(fifteen, "C"), 18.5);
  // Background + points on one fabric: 108 squares at 2.5" -> 7 strips (17.5"), one fewer than 5 + 3.
  const shared = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: 30, quiltHeight: 30, blockSize: 10, assignments: { points: "A" } });
  check("Georgia shared 2.5-inch squares", cutsAt(shared, "A", 2.5), 108);
  check("Georgia shared 2.5-inch strips", stripsAt(shared, "A", 2.5), 7);
  check("Georgia shared A inches (17.5 + 6)", inch(shared, "A"), 23.5);
  const moved = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: 30, quiltHeight: 30, blockSize: 10, assignments: { background: "H", chevrons: "I", points: "J" } });
  check("Georgia reassigned background inches", inch(moved, "H"), 12.5);
  check("Georgia reassigned chevrons inches", inch(moved, "I"), 18.5);
  check("Georgia reassigned points inches", inch(moved, "J"), 13.5);
  // Nine 10" blocks, 2" sashing, 3" border: 40 x 40. Sashing 12 strips 2.5 x 10.5 (4 per strip -> 3)
  // + 4 squares (1 strip) -> 4 x 2.5 = 10; border 148" of 3.5" strip -> 4 strips = 14.
  const finished = calculateYardage({ ...base(), pattern: "georgia", quiltWidth: 40, quiltHeight: 40, blockSize: 10, borderWidth: 3, sashingWidth: 2 });
  check("Georgia sashed A inches", inch(finished, "A"), 12.5);
  check("Georgia sashed B inches", inch(finished, "B"), 18.5);
  check("Georgia sashed C inches", inch(finished, "C"), 13.5);
  check("Georgia sashing bolt inches", inch(finished, "D"), 10);
  check("Georgia border bolt inches", inch(finished, "E"), 14);
}
console.log("\n=== String: dimension table, 12-inch 3x3, 10-inch 4x4, pooled, reassigned, sashed, all layouts ===");
{
  type Res = ReturnType<typeof calculateYardage>;
  const fab = (r: Res, f: string) => r.fabrics.find(x => x.fabric === f);
  const inch = (r: Res, f: string) => fab(r, f)?.totalInches ?? -1;
  const stripCount = (r: Res, f: string) => fab(r, f)?.strips.reduce((n, g) => n + g.count, 0) ?? -1;
  const pieceCount = (r: Res, f: string) => fab(r, f)?.pieces.reduce((n, p) => n + p.count, 0) ?? -1;
  const stripWidth = (r: Res, f: string) => fab(r, f)?.strips[0]?.stripWidth ?? -1;
  // w = S/8; cut widths = finished + 3/4 up to an eighth; corner leg = S(1 - 1/sqrt2); corner square = leg + 1 1/4 up to an eighth;
  // length = up-quarter((S + 1/2) x sqrt2 - 2 x max(0, d1 - 3/8) + 1), d1 = 0 (D, E), w (F), 2w (C, G), 3w (B, H).
  // [block, w, narrow, wide, leg, corner square, D/E, F, C/G, B/H, ruler friendly]
  const dims: number[][] = [
    [6, .75, 1.5, 2.25, 1.7574, 3.125, 10.25, 9.5, 8, 6.5, 1], [8, 1, 1.75, 2.75, 2.3431, 3.625, 13.25, 12, 10, 8, 1],
    [10, 1.25, 2, 3.25, 2.9289, 4.25, 16, 14.25, 11.75, 9.25, 1], [12, 1.5, 2.25, 3.75, 3.5147, 4.875, 18.75, 16.5, 13.5, 10.5, 1],
    [12.5, 1.5625, 2.375, 3.875, 3.6612, 5, 19.5, 17.25, 14, 11, 0], [16, 2, 2.75, 4.75, 4.6863, 6, 24.5, 21.25, 17.25, 13.25, 1],
  ];
  for (const [block, w, narrow, wide, leg, corner, de, f, cg, bh, friendly] of dims) {
    const d = stringBlockDimensions(block);
    check(`String ${block}-inch strip`, d.w, w);
    check(`String ${block}-inch narrow cut`, d.narrowCut, narrow);
    check(`String ${block}-inch wide cut`, d.wideCut, wide);
    check(`String ${block}-inch corner leg`, d.cornerLeg, leg, 0.00006);
    check(`String ${block}-inch corner square`, d.cornerSquare, corner);
    check(`String ${block}-inch D length`, d.stripLength.wideBand, de);
    check(`String ${block}-inch E length`, d.stripLength.highStrip1, de);
    check(`String ${block}-inch F length`, d.stripLength.highStrip2, f);
    check(`String ${block}-inch C length`, d.stripLength.lowStrip1, cg);
    check(`String ${block}-inch G length`, d.stripLength.highStrip3, cg);
    check(`String ${block}-inch B length`, d.stripLength.lowStrip2, bh);
    check(`String ${block}-inch H length`, d.stripLength.highStrip4, bh);
    check(`String ${block}-inch block trim`, d.blockTrim, block + .5);
    check(`String ${block}-inch foundation`, d.foundation, block + 1);
    check(`String ${block}-inch four edge steps + corner leg`, 4 * d.edgeStep + d.cornerLeg, block);
    check(`String ${block}-inch ruler friendly`, stringBlockRulerFriendly(block) ? 1 : 0, friendly);
  }
  // Case 1: nine 12" blocks, 42.5" usable. [fabric, pieces, cut width, strips, inches]
  const one = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 36, quiltHeight: 36, blockSize: 12 });
  const c1: [string, number, number, number, number][] = [["A", 5, 4.875, 1, 4.875], ["B", 9, 2.25, 3, 6.75], ["C", 9, 2.25, 3, 6.75], ["D", 9, 3.75, 5, 18.75], ["E", 9, 2.25, 5, 11.25], ["F", 9, 2.25, 5, 11.25], ["G", 9, 2.25, 3, 6.75], ["H", 9, 2.25, 3, 6.75], ["I", 5, 4.875, 1, 4.875]];
  for (const [f, n, width, strips, total] of c1) {
    check(`String 12-inch ${f} pieces`, pieceCount(one, f), n);
    check(`String 12-inch ${f} cut width`, stripWidth(one, f), width);
    check(`String 12-inch ${f} strips`, stripCount(one, f), strips);
    check(`String 12-inch ${f} inches`, inch(one, f), total);
  }
  check("String 12-inch spare triangle note", (one.notes ?? []).filter(n => n.includes("spare Fabric A")).length, 1);
  check("String 12-inch ruler tip hidden", (one.notes ?? []).filter(n => n.startsWith("Ruler tip")).length, 0);
  // Case 2: sixteen 10" blocks.
  const two = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 40, quiltHeight: 40, blockSize: 10 });
  const c2: [string, number, number, number, number][] = [["A", 8, 4.25, 1, 4.25], ["B", 16, 2, 4, 8], ["C", 16, 2, 6, 12], ["D", 16, 3.25, 8, 26], ["E", 16, 2, 8, 16], ["F", 16, 2, 8, 16], ["G", 16, 2, 6, 12], ["H", 16, 2, 4, 8], ["I", 8, 4.25, 1, 4.25]];
  for (const [f, n, width, strips, total] of c2) {
    check(`String 10-inch ${f} pieces`, pieceCount(two, f), n);
    check(`String 10-inch ${f} cut width`, stripWidth(two, f), width);
    check(`String 10-inch ${f} strips`, stripCount(two, f), strips);
    check(`String 10-inch ${f} inches`, inch(two, f), total);
  }
  check("String 10-inch no spare triangles", (two.notes ?? []).filter(n => n.startsWith("Corner triangles") && n.includes("spare")).length, 0);
  // Pooling. E + B: 9 x 18.75 + 9 x 10.5 = 263.25" of 2.25" strip -> 7 strips (15.75"), not 5 + 3.
  const eb = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 36, quiltHeight: 36, blockSize: 12, assignments: { highStrip1: "B" } });
  check("String pooled E+B pieces", pieceCount(eb, "B"), 18);
  check("String pooled E+B strips", stripCount(eb, "B"), 7);
  check("String pooled E+B inches", inch(eb, "B"), 15.75);
  check("String pooled E+B lower bound", Math.ceil(263.25 / 42.5), 7);
  const ai = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 36, quiltHeight: 36, blockSize: 12, assignments: { highCorner: "A" } });
  check("String pooled A+I corner squares", pieceCount(ai, "A"), 9);
  check("String pooled A+I inches (2 strips of 4.875)", inch(ai, "A"), 9.75);
  const cg = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 36, quiltHeight: 36, blockSize: 12, assignments: { highStrip3: "C" } });
  check("String pooled C+G pieces", pieceCount(cg, "C"), 18);
  check("String pooled C+G strips", stripCount(cg, "C"), 6);
  check("String pooled C+G inches", inch(cg, "C"), 13.5);
  const moved = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 36, quiltHeight: 36, blockSize: 12, assignments: { lowCorner: "L", wideBand: "A", highCorner: "D" } });
  check("String reassigned bottom corner inches", inch(moved, "L"), 4.875);
  check("String reassigned wide band inches", inch(moved, "A"), 18.75);
  check("String reassigned top corner inches", inch(moved, "D"), 4.875);
  // Nine 12" blocks, 2" sashing, 3" border: 46 x 46. Sashing 12 x (2.5 x 12.5), 3 per strip -> 4, + 4 squares -> 5 x 2.5 = 12.5; border 5 x 3.5 = 17.5.
  const finished = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 46, quiltHeight: 46, blockSize: 12, borderWidth: 3, sashingWidth: 2 });
  for (const [f, , , , total] of c1) check(`String sashed ${f} inches unchanged`, inch(finished, f), total);
  check("String sashing bolt inches", inch(finished, "J"), 12.5);
  check("String border bolt inches", inch(finished, "K"), 17.5);
  // Turning blocks never changes a cut.
  for (const blockLayout of ["diamonds", "diamonds-reversed", "chevron-rows", "chevron-columns", "crossroads", "concentric-diamonds"] as const) {
    const turned = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 40, quiltHeight: 40, blockSize: 10, blockLayout });
    check(`String ${blockLayout} cuts identical to straight`, JSON.stringify(turned.fabrics) === JSON.stringify(two.fabrics) ? 1 : 0, 1);
  }
  // 30" block: D/E 44.25" long exceeds 42.5" usable -> cut along the lengthwise grain.
  const big = calculateYardage({ ...base(), pattern: "string-block", quiltWidth: 60, quiltHeight: 60, blockSize: 30 });
  check("String 30-inch D length", stringBlockDimensions(30).stripLength.wideBand, 44.25);
  check("String 30-inch D bolt inches (lengthwise)", inch(big, "D"), 44.25);
  check("String 30-inch long-strip note", (big.notes ?? []).filter(n => n.startsWith("Long strips")).length, 1);
}

console.log("\n=== Dumbbell: 36×36, 12-inch block ===");
{
  const r = calculateYardage({ ...base(), pattern: "dumbbell", quiltWidth: 36, quiltHeight: 36, blockSize: 12, borderWidth: 0, sashingWidth: 0 });
  for (const f of r.fabrics) console.log(f.fabric, f.pieces.map(p => `${p.label.split("||")[0]} ${p.count}@${p.w}`).join("; "));
}

console.log("\n=== Broken Wheel: 36×36, 12-inch block ===");
{
  const r = calculateYardage({ ...base(), pattern: "broken-wheel", quiltWidth: 36, quiltHeight: 36, blockSize: 12, borderWidth: 0, sashingWidth: 0 });
  const f = (k: string) => r.fabrics.find(x => x.fabric === k)!;
  check("BW bg triangle squares", f("A").pieces[0].count, 54);
  check("BW ring bars", f("B").pieces[0].count, 36);
  check("BW centre squares", f("C").pieces[1].count, 9);
}

console.log("\n=== Fool's Square: 45×45, 15-inch block (3-inch units) ===");
{
  const r = calculateYardage({ ...base(), pattern: "fools-square", quiltWidth: 45, quiltHeight: 45, blockSize: 15, borderWidth: 0, sashingWidth: 0 });
  const f = (k: string) => r.fabrics.find(x => x.fabric === k)!;
  // 9 blocks. 3.5" squares 12/strip, 3.875" starters 11/strip (42.5" usable).
  check("FS bg squares", f("A").pieces[0].count, 36);
  check("FS bg starters", f("A").pieces[1].count, 54);
  check("FS accent squares", f("D").pieces[0].count, 9);
  check("FS accent starters", f("D").pieces[1].count, 18);
  check("FS cross inches", f("C").totalInches, 3 * 3.5);
}

console.log("\n=== Wedding Rings: 45×45, 15-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "wedding-rings", quiltWidth: 45, quiltHeight: 45, blockSize: 15, borderWidth: 0, sashingWidth: 0 });
  const a = r.fabrics.find(f => f.fabric === "A"), b = r.fabrics.find(f => f.fabric === "B"), c = r.fabrics.find(f => f.fabric === "C");
  check("WR field squares", a?.pieces[0].count ?? -1, 36);
  check("WR ring squares", b?.pieces[0].count ?? -1, 45);
  check("WR ring HST starters", b?.pieces[1].count ?? -1, 72);
  check("WR accent HST starters", c?.pieces[0].count ?? -1, 36);
  check("WR field inches", a?.totalInches ?? -1, 26);
  check("WR ring inches", b?.totalInches ?? -1, 45);
  check("WR accent inches", c?.totalInches ?? -1, 15.5);
}

console.log("\n=== Eight Hands Around: 36×36, 12-inch blocks ===");
{
  const r = calculateYardage({ ...base(), pattern: "eight-hands-around", quiltWidth: 36, quiltHeight: 36, blockSize: 12, borderWidth: 0, sashingWidth: 0 });
  const f = (k: string) => r.fabrics.find(x => x.fabric === k);
  check("EHA outer inches: 6 four-inch strips", f("A")?.totalInches ?? -1, 24);
  check("EHA background inches: 8 + 15 + 4.5 + 4", f("B")?.totalInches ?? -1, 31.5);
  check("EHA inner inches: 3 two-and-a-half-inch strips", f("C")?.totalInches ?? -1, 7.5);
  check("EHA centre inches: one three-and-a-half-inch strip", f("D")?.totalInches ?? -1, 3.5);
}

console.log("\n=== Sawtooth: nine 12-inch blocks, five on-point cells each ===");
{
  const r = calculateYardage({ ...base(), pattern: "sawtooth", quiltWidth: 36, quiltHeight: 36, blockSize: 12, borderWidth: 0, sashingWidth: 0 });
  const f = (k: string) => r.fabrics.find(x => x.fabric === k);
  const diamond = 4 / Math.SQRT2 + 0.5;
  check("ST outer HST starters", f("A")?.pieces[0].count ?? -1, 18);
  check("ST outer setting starters", f("A")?.pieces[1].count ?? -1, 54);
  check("ST inward HST starters", f("B")?.pieces[0].count ?? -1, 18);
  check("ST exact diamond count", f("C")?.pieces[0].count ?? -1, 45);
  check("ST exact diamond cut", f("C")?.pieces[0].w ?? -1, diamond);
  check("ST light setting starters", f("D")?.pieces[0].count ?? -1, 36);
  check("ST A inches: 3 HST + 4 setting strips", f("A")?.totalInches ?? -1, 3 * 4.875 + 4 * 2.875);
  check("ST B inches", f("B")?.totalInches ?? -1, 3 * 4.875);
  check("ST C inches: four exact-diamond strips", f("C")?.totalInches ?? -1, 4 * diamond);
  check("ST D inches", f("D")?.totalInches ?? -1, 3 * 2.875);
  const sash = calculateYardage({ ...base(), pattern: "sawtooth", quiltWidth: 46, quiltHeight: 46, blockSize: 12, sashingWidth: 2, borderWidth: 3 });
  check("ST sashed diamond count", sash.fabrics.find(x => x.fabric === "C")?.pieces[0].count ?? -1, 45);
  check("ST sashing strips", sash.fabrics.find(x => x.fabric === "E")?.pieces[0].count ?? -1, 12);
  check("ST sashing intersections", sash.fabrics.find(x => x.fabric === "E")?.pieces[1].count ?? -1, 4);
  check("ST sashing inches", sash.fabrics.find(x => x.fabric === "E")?.totalInches ?? -1, 12.5);
  check("ST border inches", sash.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 17.5);
  const ten = calculateYardage({ ...base(), pattern: "sawtooth", quiltWidth: 10, quiltHeight: 10, blockSize: 10 });
  check("ST 10-inch HST starter rounds up", ten.fabrics.find(x => x.fabric === "A")?.pieces[0].w ?? -1, 4.25);
  check("ST 10-inch setting starter rounds up", ten.fabrics.find(x => x.fabric === "D")?.pieces[0].w ?? -1, 2.625);
  check("ST 10-inch exact diamond", ten.fabrics.find(x => x.fabric === "C")?.pieces[0].w ?? -1, 10 / 3 / Math.SQRT2 + 0.5);
}

console.log("\n=== Dakota Gold: nine 12-inch blocks, pooled HST pairs and continuous cross ===");
{
  const r = calculateYardage({ ...base(), pattern: "dakota-gold", quiltWidth: 36, quiltHeight: 36, blockSize: 12, borderWidth: 0, sashingWidth: 0 });
  const f = (k: string) => r.fabrics.find(x => x.fabric === k);
  const total = (k: string) => f(k)?.pieces.reduce((sum, p) => sum + p.count, 0) ?? -1;
  check("DG dark starters: 18 dark/pale + 18 dark/teal pairs", f("A")?.pieces[0].count ?? -1, 36);
  check("DG pale starters: 18 dark/pale + 18 pale/teal pairs", f("D")?.pieces[0].count ?? -1, 36);
  check("DG teal starters: 18 dark/teal + 18 pale/teal pairs", f("C")?.pieces[0].count ?? -1, 36);
  check("DG plain squares", f("E")?.pieces[0].count ?? -1, 36);
  check("DG vertical bars", f("B")?.pieces[0].count ?? -1, 18);
  check("DG horizontal bars", f("B")?.pieces[1].count ?? -1, 9);
  check("DG vertical bar length", f("B")?.pieces[0].w ?? -1, 5.3);
  check("DG horizontal bar length", f("B")?.pieces[1].w ?? -1, 12.5);
  check("DG dark inches (36 at 3.375, 12 per strip -> 3 strips)", f("A")?.totalInches ?? -1, 10.125);
  check("DG pale inches", f("D")?.totalInches ?? -1, 10.125);
  check("DG teal inches", f("C")?.totalInches ?? -1, 10.125);
  check("DG square inches", f("E")?.totalInches ?? -1, 8.7);
  check("DG cross inches: three vertical + three horizontal strips", f("B")?.totalInches ?? -1, 17.4);
  const sash = calculateYardage({ ...base(), pattern: "dakota-gold", quiltWidth: 46, quiltHeight: 46, blockSize: 12, sashingWidth: 2, borderWidth: 3 });
  check("DG sashing strips", sash.fabrics.find(x => x.fabric === "F")?.pieces[0].count ?? -1, 12);
  check("DG sashing intersections", sash.fabrics.find(x => x.fabric === "F")?.pieces[1].count ?? -1, 4);
  check("DG sashing inches", sash.fabrics.find(x => x.fabric === "F")?.totalInches ?? -1, 12.5);
  check("DG border inches", sash.fabrics.find(x => x.fabric === "G")?.totalInches ?? -1, 17.5);
  const ten = calculateYardage({ ...base(), pattern: "dakota-gold", quiltWidth: 10, quiltHeight: 10, blockSize: 10 });
  check("DG 10-inch HST starter", ten.fabrics.find(x => x.fabric === "A")?.pieces[0].w ?? -1, 2.875);
  check("DG 10-inch vertical bar", ten.fabrics.find(x => x.fabric === "B")?.pieces[0].w ?? -1, 4.5);
  check("DG nine-block total cut pieces", total("A") + total("B") + total("C") + total("D") + total("E"), 171);
}

// Farmer's Daughter — independent hand-calculated dimensions, strip sets and pooled cuts.
console.log("\n=== Farmer's Daughter: dimensions, three quilts, merges, pressing and lengthwise guard ===");
{
  const inch = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.totalInches ?? -1;
  const strips = (r: ReturnType<typeof calculateYardage>, f: string) => r.fabrics.find(x => x.fabric === f)?.strips.reduce((n, g) => n + g.count, 0) ?? -1;
  for (const [block, u, cut, bar, trim, k, bonus, friendly] of [
    [7.5,1.5,2,5,8,21,1.25,1], [10,2,2.5,6.5,10.5,16,1.75,1],
    [12,2.4,2.9,7.7,12.5,14,2.125,0], [12.5,2.5,3,8,13,14,2.25,1], [15,3,3.5,9.5,15.5,12,2.75,1],
  ]) {
    const d = farmersDaughterDimensions(block);
    check(`FD ${block} unit`,d.unit,u); check(`FD ${block} cut`,d.cut,cut); check(`FD ${block} bar`,d.barLength,bar);
    check(`FD ${block} block trim`,d.blockTrim,trim); check(`FD ${block} set segments`,d.setSegments,k); check(`FD ${block} bonus HST trim`,d.bonusHstTrim,bonus);
    check(`FD ${block} ruler friendly`,farmersDaughterRulerFriendly(block)?1:0,friendly);
  }
  const make = (size: number, across: number, down: number, extra: Partial<PlannerState> = {}) => calculateYardage({...base(),pattern:"farmers-daughter",quiltWidth:size*across,quiltHeight:size*down,blockSize:size,blockLayout:"straight",...extra});
  for (const [size,cols,rows,b,d,e,bi,di,ei,n1,n2,last1,last2] of [
    [10,4,5,10,16,14,25,40,35,3,2,20.5,10.5],
    [12.5,3,3,6,9,8,18,27,24,2,1,12.5,27.5],
    [12,3,4,7,12,10,20.3,34.8,29,2,1,29.5,35.3],
  ]) {
    const q=make(size,cols,rows), sets=farmersDaughterStripSets(cols*rows,size);
    check(`FD ${size} B strips`,strips(q,"B"),b); check(`FD ${size} D strips`,strips(q,"D"),d); check(`FD ${size} E strips`,strips(q,"E"),e);
    check(`FD ${size} B inches`,inch(q,"B"),bi); check(`FD ${size} D inches`,inch(q,"D"),di); check(`FD ${size} E inches`,inch(q,"E"),ei);
    check(`FD ${size} set1 sets`,sets.set1.sets,n1); check(`FD ${size} set2 sets`,sets.set2.sets,n2);
    check(`FD ${size} set1 last length`,sets.set1.lastLength,last1); check(`FD ${size} set2 last length`,sets.set2.lastLength,last2);
    check(`FD ${size} set1 segments`,sets.set1.segments,2*cols*rows); check(`FD ${size} set2 segments`,sets.set2.segments,cols*rows);
    check(`FD ${size} Plan 1`,q.pressPlanMap?.flat().filter(p=>p===1).length??-1,Math.ceil(cols*rows/2));
    check(`FD ${size} Plan 2`,q.pressPlanMap?.flat().filter(p=>p===2).length??-1,Math.floor(cols*rows/2));
    check(`FD ${size} corners`,q.fabrics.find(f=>f.fabric==="B")?.pieces.filter(p=>p.label==="Corner squares").reduce((n,p)=>n+p.count,0)??-1,4*cols*rows);
    check(`FD ${size} flips`,q.fabrics.find(f=>f.fabric==="D")?.pieces.filter(p=>p.label==="Flip-corner squares").reduce((n,p)=>n+p.count,0)??-1,8*cols*rows);
    check(`FD ${size} rectangles`,q.fabrics.find(f=>f.fabric==="E")?.pieces[0].count??-1,4*cols*rows);
  }
  for(const [assignment,expected,model,count] of [
    [{accent:"D"},[["D",10,40],["E",8,24]],"centre",17],
    [{points:"D"},[["B",6,18],["D",11,33]],"sideUnit",17],
    [{points:"B"},[["B",13,39],["D",9,27]],"none",25],
    [{points:"D",accent:"D"},[["D",3,39]],"whole",1],
  ] as const) {
    const q=make(12.5,3,3,{assignments:assignment});
    for(const [f,n,i] of expected) { check(`FD ${model} ${f} strips`,strips(q,f),n); check(`FD ${model} ${f} inches`,inch(q,f),i); }
    check(`FD ${model} pieces`,farmersDaughterPieceCount(model),count);
    check(`FD ${model} area`,farmersDaughterCutPieces(model).reduce((n,p)=>n+p.area*p.perBlock,0),25);
    if(model==="centre"||model==="whole") check(`FD ${model} no strip sets`,q.fabrics.flatMap(f=>f.pieces).filter(p=>p.label.startsWith("Strip set")).length,0);
  }
  const moved=make(10,4,5,{assignments:{background:"K",points:"A",accent:"C"}});
  check("FD moved accent",inch(moved,"C"),25); check("FD moved background",inch(moved,"K"),40); check("FD moved points",inch(moved,"A"),35);
  const sash=make(12,3,4,{quiltWidth:46,quiltHeight:60,sashingWidth:2,borderWidth:3});
  check("FD sashed B block inches",inch(sash,"B"),20.3); check("FD sashed D block inches",inch(sash,"D"),34.8); check("FD sashed E block inches",inch(sash,"E"),29);
  check("FD sashed Plan1",sash.pressPlanMap?.flat().filter(p=>p===1).length??-1,12); check("FD sashed Plan2",sash.pressPlanMap?.flat().filter(p=>p===2).length??-1,0);
  check("FD sashing inches",inch(sash,"A"),17.5); check("FD border inches",inch(sash,"C"),17.5);
  const whole=make(50,1,1,{assignments:{points:"D",accent:"D"}}),centre=make(75,1,1,{assignments:{accent:"D"}});
  check("FD oversize whole lengthwise",inch(whole,"D"),50.5); check("FD oversize centre lengthwise plus singles",inch(centre,"D"),138.5);
}

console.log("\n=== Sashing fits inside the chosen size: Queen Nine Patch, 12\" blocks, 2\" sashing ===");
{
  // Queen 80×95. across=floor((80+2)/14)=5, down=floor((95+2)/14)=6 → 30 blocks
  // (the Size page and Results heading), not floor(80/12)×floor(95/12)=6×7=42.
  const r = calculateYardage({ ...base(), pattern: "nine-patch", quiltWidth: 80, quiltHeight: 95, sizePreset: "queen", blockSize: 12, sashingWidth: 2 });
  const f = (k: FabricKey) => r.fabrics.find(x => x.fabric === k)!;
  check("Queen 9P blocks across", r.grid?.blocksAcross ?? 0, 5);
  check("Queen 9P blocks down", r.grid?.blocksDown ?? 0, 6);
  // A: 5 squares × 30 = 150 at 4.5"; 9 per 42.5" strip → 17 strips × 4.5 = 76.5".
  check("Queen 9P A count", f("A").pieces[0].count, 150);
  check("Queen 9P A inches", f("A").totalInches, 76.5);
  // B: 4 × 30 = 120 → 14 strips × 4.5 = 63".
  check("Queen 9P B count", f("B").pieces[0].count, 120);
  check("Queen 9P B inches", f("B").totalInches, 63);
  // Sashing: 4×6 vertical + 5×5 horizontal = 49 at 2.5 × 12.5; 3 per strip → 17 strips × 2.5 = 42.5".
  check("Queen 9P sashing strips", f("C").pieces[0].count, 49);
  check("Queen 9P sashing inches", f("C").totalInches, 42.5);
  // Summer Winds used to ignore its sashing setting altogether.
  const sw = calculateYardage({ ...base(), pattern: "summer-winds", quiltWidth: 40, quiltHeight: 40, blockSize: 12, sashingWidth: 2 });
  check("Summer Winds sashed blocks", (sw.grid?.blocksAcross ?? 0) * (sw.grid?.blocksDown ?? 0), 9);
  check("Summer Winds sashing strips", sw.fabrics.find(x => x.fabric === "E")?.pieces.find(p => /Sashing/.test(p.label))?.count ?? 0, 12);
}

// =========================================================================
console.log("\n=== Stash check: Nine Patch from owned fabric (usable inches, no selvage taken off) ===");
{
  // 12" blocks, 4 1/2" squares, 42 1/2" usable -> 9 squares a strip.
  // Queen 6 x 7 = 42 blocks: A 210 squares = 24 strips = 108"; B 168 = 19 strips = 85 1/2".
  const fits = checkPattern("nine-patch", [{ key: "A", width: 42.5, length: 108 }, { key: "B", width: 42.5, length: 85.5 }])!;
  check("Stash 9P fits Queen", fits.fit?.sizeKey === "queen" ? 1 : 0, 1);
  check("Stash 9P Queen A need", fits.fit!.fabrics[0].need, 108);
  check("Stash 9P Queen B need", fits.fit!.fabrics[1].need, 85.5);
  // A quarter inch less of B: Twin (5 x 6 = 30 blocks; A 150 = 17 strips = 76 1/2", B 120 = 14 strips = 63").
  const short = checkPattern("nine-patch", [{ key: "A", width: 42.5, length: 108 }, { key: "B", width: 42.5, length: 85.25 }])!;
  check("Stash 9P quarter inch short fits Twin", short.fit?.sizeKey === "twin" ? 1 : 0, 1);
  check("Stash 9P Twin A need", short.fit!.fabrics[0].need, 76.5);
  check("Stash 9P Twin B need", short.fit!.fabrics[1].need, 63);
  check("Stash 9P Queen shortfall of B", short.almost!.fabrics[1].short, 0.25);
  // An 18" wide piece: 4 squares a strip, Twin's 120 B squares = 30 strips = 135".
  const narrow = checkPattern("nine-patch", [{ key: "A", width: 42.5, length: 76.5 }, { key: "B", width: 18, length: 135 }], undefined, { A: "A", B: "B" })!;
  check("Stash 9P 18in-wide B need", narrow.fit!.fabrics[1].need, 135);
  // A 4" wide piece cannot give a 4 1/2" square either way round.
  const tooNarrow = checkPattern("nine-patch", [{ key: "A", width: 4, length: 400 }, { key: "B", width: 42.5, length: 400 }])!;
  check("Stash 9P too narrow piece", tooNarrow.almost!.fabrics.find(f => f.fabric === "A")!.tooNarrowFor ?? 0, 4.5);

  // Opened in the planner: the same Twin cuts, from each piece at its own 42 1/2" (not the 44" bolt).
  const twinStash = [{ key: "A" as FabricKey, width: 42.5, length: 108 }, { key: "B" as FabricKey, width: 42.5, length: 85.25 }];
  const opened = { ...DEFAULT_PLANNER_STATE, ...stashPlannerPatch(short.fit!, "nine-patch", twinStash, {}, 0) };
  const plan = planYardage(opened);
  check("Stash planner Twin A inches", plan.fabrics.find(f => f.fabric === "A")!.totalInches, 76.5);
  check("Stash planner Twin B inches", plan.fabrics.find(f => f.fabric === "B")!.totalInches, 63);
  check("Stash planner Twin nothing to buy", yardsToBuy(plan.fabrics[0]) + yardsToBuy(plan.fabrics[1]), 0);
  // Enlarged to Queen in the planner: B needs 85 1/2" of an 85 1/4" piece -> 1/4 yd to buy, A none.
  const bigger = planYardage({ ...opened, sizePreset: "queen", quiltWidth: 80, quiltHeight: 95 });
  check("Stash planner Queen B to buy (yd)", yardsToBuy(bigger.fabrics.find(f => f.fabric === "B")!), 0.25);
  check("Stash planner Queen A to buy (yd)", yardsToBuy(bigger.fabrics.find(f => f.fabric === "A")!), 0);
  // Custom finished widths: Twin 60×80 with 4" borders leaves 52×72 inside.
  // 12" blocks + 1 1/2" sashing fit 3×5 = 15 blocks. A: 75 squares = 9 strips
  // (40 1/2") plus 22 sashing pieces = 8 strips of 2" (16") = 56 1/2".
  // B: 60 squares = 7 strips (31 1/2") plus 27" of 4 1/2" border = 58 1/2".
  const custom = checkPattern(
    "nine-patch",
    [{ key: "A", width: 42.5, length: 108 }, { key: "B", width: 42.5, length: 85.5 }],
    { sashingFabric: "A" as FabricKey, borderFabric: "B" as FabricKey, sashingWidth: 1.5, borderWidth: 4 },
    { A: "A", B: "B" },
  )!;
  check("Stash custom widths fit Twin", custom.fit?.sizeKey === "twin" ? 1 : 0, 1);
  check("Stash custom sashing width", custom.fit!.sashingWidth, 1.5);
  check("Stash custom border width", custom.fit!.borderWidth, 4);
  check("Stash custom blocks across", custom.fit!.blocksAcross, 3);
  check("Stash custom blocks down", custom.fit!.blocksDown, 5);
  check("Stash custom A inches", custom.fit!.fabrics.find(f => f.fabric === "A")!.need, 56.5);
  check("Stash custom B inches", custom.fit!.fabrics.find(f => f.fabric === "B")!.need, 58.5);
  const customOpened = { ...DEFAULT_PLANNER_STATE, ...stashPlannerPatch(custom.fit!, "nine-patch", twinStash, {}, 0) };
  check("Stash planner custom sashing width", customOpened.sashingWidth, 1.5);
  check("Stash planner custom border width", customOpened.borderWidth, 4);

  // A smaller fitting size is a real choice, with its own hand-calculated cuts:
  // Throw 50×65, 4×5 blocks = 20; A 100 squares = 12 strips = 54", B 80 = 9 strips = 40 1/2".
  const smaller = short.fittingSizes.find(size => size.sizeKey === "throw");
  check("Stash smaller fitting size offered", smaller ? 1 : 0, 1);
  if (smaller) {
    const smallerOpened = { ...DEFAULT_PLANNER_STATE, ...stashPlannerPatch(smaller, "nine-patch", twinStash, {}, 0) };
    check("Stash smaller planner size", smallerOpened.sizePreset === "throw" ? 1 : 0, 1);
    const smallerPlan = planYardage(smallerOpened);
    check("Stash smaller Throw A inches", smallerPlan.fabrics.find(f => f.fabric === "A")!.totalInches, 54);
    check("Stash smaller Throw B inches", smallerPlan.fabrics.find(f => f.fabric === "B")!.totalInches, 40.5);
  }

  // Without stash sizes the planner is the plain calculator.
  const plain = { ...opened, stash: null };
  check("Planner without stash equals calculator", JSON.stringify(planYardage(plain)) === JSON.stringify(calculateYardage(plain)) ? 1 : 0, 1);
}

if (failures.length === 0) {
  console.log("✅ ALL MATH CHECKS PASSED");
} else {
  console.log(`❌ ${failures.length} FAILURES:`);
  failures.forEach(f => console.log("  " + f));
  process.exit(1);
}
