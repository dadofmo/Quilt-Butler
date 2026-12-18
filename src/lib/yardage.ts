import { UNION_SQUARE_COUNTS, unionSquareDimensions } from "./union-square";
import { DAKOTA_GOLD_CELLS, DAKOTA_GOLD_COUNTS, DAKOTA_GOLD_PAIR_ROLES, dakotaGoldDimensions, dakotaGoldPairCounts } from "./dakota-gold";
import { SAWTOOTH_COUNTS, sawtoothDimensions } from "./sawtooth";
import { HOVERING_HAWKS_CELLS, HOVERING_HAWKS_COUNTS, hoveringHawksDimensions } from "./hovering-hawks";
import { indianPuzzleDimensions } from "./indian-puzzle";
import { PINWHEEL_PARLOR_COUNTS, pinwheelParlorDimensions } from "./pinwheel-parlor";
import { FLYING_DUTCHMAN_CELLS, FLYING_DUTCHMAN_COUNTS, OPPOSITE_CORNER, flyingDutchmanDimensions, seamFor } from "./flying-dutchman";
import { DOUBLE_NINE_PATCH_COUNTS, doubleNinePatchDimensions, doubleNinePatchRulerFriendly, type DoubleNinePatchRole } from "./double-nine-patch";
import { FARMERS_DAUGHTER_COUNTS, FARMERS_DAUGHTER_PRESSING, farmersDaughterDimensions, farmersDaughterMerge, farmersDaughterPlanCounts, farmersDaughterPlanMap, farmersDaughterRulerFriendly, farmersDaughterStripSets } from "./farmers-daughter";
import { GEORGIA_CELLS, GEORGIA_COUNTS, describeGeorgiaCell, georgiaDimensions, georgiaRulerFriendly, type GeorgiaRole } from "./georgia";
import { RATTAN_DIAMONDS_COUNTS, rattanDiamondsDimensions, rattanDiamondsUnitLayout, type RattanDiamondsRole } from "./rattan-diamonds";
import { KISSES_AND_RINGS_COUNTS, kissesAndRingsDimensions, type KissesAndRingsRole } from "./kisses-and-rings";
import { PINWHEEL_GARDEN_COUNTS, describePinwheelGardenHst, pinwheelGardenDimensions, pinwheelGardenHstAt, type PinwheelGardenRole } from "./pinwheel-garden";
import { STEPPING_CUBES_CELLS, STEPPING_CUBES_COUNTS, STEPPING_CUBES_PAIR_ROLES, describeSteppingCubesCell, steppingCubesDimensions, type SteppingCubesPair, type SteppingCubesRole } from "./stepping-cubes";
import { DIAMOND_WEAVE_CELLS, DIAMOND_WEAVE_COUNTS, DIAMOND_WEAVE_PAIR_ROLES, describeDiamondWeaveCell, diamondWeaveDimensions, type DiamondWeavePair, type DiamondWeaveRole } from "./diamond-weave";
import { TWINKLE_LATTICE_CELLS, TWINKLE_LATTICE_COUNTS, TWINKLE_LATTICE_PAIR_ROLES, describeTwinkleLatticeCell, twinkleLatticeDimensions, type TwinkleLatticePair, type TwinkleLatticeRole } from "./twinkle-lattice";
import { WYOMING_VALLEY_CELLS, WYOMING_VALLEY_COUNTS, WYOMING_VALLEY_PAIR_ROLES, describeWyomingValleyCell, wyomingValleyDimensions, type WyomingValleyPair, type WyomingValleyRole } from "./wyoming-valley";
import { PRACTICAL_ORCHARD_COUNTS, practicalOrchardDimensions, practicalOrchardQstPairs } from "./practical-orchard";
import { GRECIAN_SQUARE_CORNERS, GRECIAN_SQUARE_COUNTS, GRECIAN_SQUARE_SIDES, grecianSquareDimensions } from "./grecian-square";
import { ECCENTRIC_STAR_CELLS, ECCENTRIC_STAR_COUNTS, eccentricStarDimensions } from "./eccentric-star";
import { fancyContraryDimensions } from "./fancy-contrary-wife";
import { fiveSpotDimensions, FIVE_SPOT_COUNTS } from "./five-spot";
import { churnDimensions } from "./churn-dash";
import { ALL_FABRIC_KEYS, type FabricKey, type PlannerState } from "./planner-store";
import { getPattern, getEffectiveBorderDefault } from "./patterns";
import { layoutAssemblyNote, layoutTurnMap, TURN_CORNER } from "./block-layouts";
import { STRING_CORNER_ROLES, STRING_ROLES, STRING_STRIP_ROLES, stringBlockDimensions, stringBlockRulerFriendly, stringCornerSquares, type StringRole } from "./string-block";
import {
  fabricsUsed,
  mergeTallies,
  resolveSwapPair,
  customCellVariant,
  scaleTally,
  swapFabrics,
  unitTally,
  plainSquareGrid,
  splitHalfRuns,
  type CustomBlockDesign,
} from "./custom-block";
import { optimizeGrid, detectFrames, type GridPiece } from "./grid-optimizer";
import { albumFivePatchDimensions } from "./album-five-patch";
import { artSquareDimensions } from "./art-square";
import { brickWorkDimensions } from "./brick-work";
import { studioPair } from "./studio-pairs";
import { CONTRARY_WIFE_CELLS } from "./contrary-wife";
import { jerichoCounts } from "./walls-of-jericho";
import { COUNTRY_ROADS_COUNTS } from "./country-roads";
import { foolsCounts } from "./fools-square";
import { WEDDING_ROWS, weddingCounts } from "./wedding-rings";
import { eightHandsDimensions, EIGHT_HANDS_COUNTS } from "./eight-hands-around";
import { DUMBBELL_COUNTS, dumbbellDimensions } from "./dumbbell";
import { BROKEN_WHEEL_COUNTS, brokenWheelDimensions, rulerMark } from "./broken-wheel";
import { BIRD_NEST_DIAMONDS, birdNestDimensions } from "./bird-nest";
import { duckAndDucklingDimensions } from "./duck-and-duckling";
import { kansasCounts, kansasDimensions } from "./kansas-star";

/** Round an inch measurement to 2dp so cut sizes stay tidy. */
const round2 = (n: number) => Math.round(n * 100) / 100;

export interface FabricRequirement {
  fabric: FabricKey;
  pieces: { label: string; count: number; w: number; h: number }[];
  // Strips to cut from a fabric-width bolt
  strips: {
    stripWidth: number;
    count: number;
    pieces: { w: number; h: number; count: number }[];
    /** Caption for this strip group (falls back to the matching pieces entry). */
    label?: string;
  }[];
  totalInches: number; // length down the bolt
  yards: number; // rounded up to 0.25
}

/**
 * Single source of truth for describing a sub-cut piece's shape.
 *
 * Any UI surface (cutting diagram, shopping list, print legend, future
 * patterns) MUST use this helper instead of reimplementing the
 * square-vs-rectangle check, so a Rail-Fence-style mismatch can't recur.
 *
 * Pass a piece's cut width and height in inches.
 */
/** Noun for a group of cut pieces: "pieces" when squares and rectangles mix. */
export function describePieceSet(pieces: { w: number; h: number }[], precision = 2) {
  const first = pieces[0] ? describePieceShape(pieces[0].w, pieces[0].h, precision) : describePieceShape(0, 0, precision);
  const mixed = pieces.some(p => describePieceShape(p.w, p.h, precision).isSquare !== first.isSquare);
  return mixed ? { ...first, noun: "piece", nounPlural: "pieces" } : first;
}

export function describePieceShape(w: number, h: number, precision = 2) {
  const isSquare = Math.abs(w - h) < 0.01;
  const noun = isSquare ? "square" : "rectangle";
  // For rectangles we show H × W (height first) because rails are typically
  // cut from a strip H tall, sub-cut every W along the bolt — matching how
  // the user actually cuts it.
  const sizeLabel = isSquare
    ? `${w.toFixed(precision)}" × ${w.toFixed(precision)}"`
    : `${h.toFixed(precision)}" × ${w.toFixed(precision)}"`;
  return {
    isSquare,
    noun,
    nounPlural: isSquare ? "squares" : "rectangles",
    sizeLabel,
  };
}

const SEAM = 0.5; // 1/4" seam allowance per side -> +0.5" total
const HST_EXTRA = 0.875; // extra for HST squares: finished + 7/8"
/**
 * Selvage allowance: real bolts are not perfectly the labeled width once you
 * trim selvages and account for crooked grain. We subtract 1.5" from the bolt
 * width when calculating how many pieces fit per strip — so a "44-inch" bolt
 * provides about 42.5" of usable fabric.
 *
 * EXPORTED so every UI surface (cutting diagram, leftover labels, copy text)
 * uses the same number. Reimplementing this constant locally caused a real
 * bug where the diagram drew 3 squares per strip while the calculator
 * allocated fabric for only 2 — leaving the quilter short.
 */
export const SELVAGE_TRIM = 1.5;

/** Usable bolt width after trimming selvage on both sides. */
export function usableFabricWidth(fabricWidth: number): number {
  return fabricWidth - SELVAGE_TRIM;
}

/** How many pieces of `cutSize` fit across a strip of usable fabric width. */
export function piecesPerStrip(cutSize: number, fabricWidth: number): number {
  return Math.max(1, Math.floor(usableFabricWidth(fabricWidth) / cutSize));
}

export const SEAM_ALLOWANCE_DESC =
  "1/4 inch seam allowance on every side (the strip of fabric hidden inside the seam when two pieces are sewn together — 0.25\" per side adds 0.5\" total to each cut)";

function roundUpQuarter(yards: number): number {
  return Math.ceil(yards * 4) / 4;
}

function inchesToYards(inches: number, buffer: boolean): number {
  const withBuffer = buffer ? inches * 1.1 : inches;
  return roundUpQuarter(withBuffer / 36);
}

// Pack same-width pieces into strips of fabricWidth.
// Returns rows needed (each row = 1 strip of stripWidth tall).
function packStrips(
  cutSize: number,
  count: number,
  fabricWidth: number,
): { stripWidth: number; stripCount: number } {
  const usable = fabricWidth - SELVAGE_TRIM;
  const perStrip = Math.max(1, Math.floor(usable / cutSize));
  const stripCount = Math.ceil(count / perStrip);
  return { stripWidth: cutSize, stripCount };
}

// Border length needed (down the bolt, cut as long strips across width-of-fabric and pieced)
function borderInches(quiltW: number, quiltH: number, borderW: number, fabricWidth: number) {
  if (borderW <= 0) return { stripWidth: 0, stripCount: 0, inches: 0 };
  const sides = 2 * quiltH;
  const topBot = 2 * (quiltW + 2 * borderW);
  const totalLength = sides + topBot;
  const usable = fabricWidth - SELVAGE_TRIM;
  const stripsNeeded = Math.ceil(totalLength / usable);
  return { stripWidth: borderW + SEAM, stripCount: stripsNeeded, inches: stripsNeeded * (borderW + SEAM) };
}

export interface MaterialsRequirement {
  backing: {
    widthIn: number;
    heightIn: number;
    widths: number;
    yards: number;
    overhang: number;
  };
  batting: {
    widthIn: number;
    heightIn: number;
    presetLabel: string;
    yards: number;
  };
  binding: {
    perimeterIn: number;
    stripWidthIn: number;
    stripCount: number;
    bindingLengthIn: number;
    yards: number;
  };
}

interface CalcResult {
  fabrics: FabricRequirement[];
  unsupported?: boolean;
  notes?: string[];
  /** Beginner-friendly glossary of techniques the sewing notes lean on.
   *  Rendered above the per-pattern notes so the same terms only need to
   *  be explained once. Each entry is { term, explanation }. */
  basics?: { term: string; explanation: string }[];
  materials?: MaterialsRequirement;
  /** Clockwise turn of every block, [row][col]; set for patterns that show a layout map. */
  turnMap?: number[][];
  /** Farmer's Daughter: pressing plan (1 or 2) of every block, [row][col]. */
  pressPlanMap?: number[][];
}

export function calculateYardage(s: PlannerState): CalcResult {
  const pattern = getPattern(s.pattern);
  if (!pattern) return { fabrics: [] };
  if (!pattern.hasMath) return { fabrics: [], unsupported: true, materials: calculateMaterials(s) };

  const reqs: Record<FabricKey, FabricRequirement> = ALL_FABRIC_KEYS.reduce(
    (acc, k) => {
      acc[k] = blank(k);
      return acc;
    },
    {} as Record<FabricKey, FabricRequirement>,
  );

  const isBearPaw = s.pattern === "bear-paw";
  const isNinePatch = s.pattern === "nine-patch";
  const isHst = s.pattern === "hst";
  const isSimpleSquares = s.pattern === "simple-squares";
  const isRailFence = s.pattern === "rail-fence";
  const isLogCabin = s.pattern === "log-cabin";
  const isOhioStar = s.pattern === "ohio-star";
  const isFlyingGeese = s.pattern === "flying-geese";
  const isD9P = s.pattern === "disappearing-nine-patch";
  const isSquaresOnPoint = s.pattern === "squares-on-point";
  const isPinwheel = s.pattern === "pinwheel";
  const isDoublePinwheel = s.pattern === "double-pinwheel";
  const isPlusBlock = s.pattern === "plus-block";
  const isChurnDash = s.pattern === "churn-dash";
  const isSawtooth = s.pattern === "sawtooth";
  const isSawtoothStar = s.pattern === "sawtooth-star";
  const isFriendshipStar = s.pattern === "friendship-star";
  const isSnowball = s.pattern === "snowball-block";
  const isFourPatch = s.pattern === "four-patch";
  const isStreak = s.pattern === "streak-of-lightning";
  const isBowTie = s.pattern === "bow-tie";
  const isShoofly = s.pattern === "shoofly";
  const isJacobsLadder = s.pattern === "jacobs-ladder";
  const isAutumnTints = s.pattern === "autumn-tints";
  const isCardTrick = s.pattern === "card-trick";
  const isOhSusannah = s.pattern === "oh-susannah";
  const isTwinStar = s.pattern === "twin-star";
  const isStarAndCross = s.pattern === "star-and-cross";
  const isIdahoBeauty = s.pattern === "idaho-beauty";
  const isCheckerboard = s.pattern === "checkerboard";
  const isCabinInTheCotton = s.pattern === "cabin-in-the-cotton";
  const isFancyStripe = s.pattern === "fancy-stripe";
  const isMapleStar = s.pattern === "maple-star";
  const isLoveInAMist = s.pattern === "love-in-a-mist";
  const isFourXStar = s.pattern === "four-x-star";
  const isAntiqueTile = s.pattern === "antique-tile";
  const isEconomyBlock = s.pattern === "economy-block";
  const isCaliforniaQuilt = s.pattern === "california-quilt";
  const isClownsChoice = s.pattern === "clowns-choice";
  const isCornerBeam = s.pattern === "corner-beam";
  const isFourQueens = s.pattern === "four-queens";
  const isFourXs = s.pattern === "four-xs";
  const isBrokenDishes = s.pattern === "broken-dishes";
  const isRollingStone = s.pattern === "rolling-stone";
  const isSwingInTheCenter = s.pattern === "swing-in-the-center";
  const isTippecanoe = s.pattern === "tippecanoe-and-tyler-too";
  const isTulipLadyFingers = s.pattern === "tulip-lady-fingers";
  const isWeathervane = s.pattern === "weathervane";
  const isWishingRing = s.pattern === "wishing-ring";
  const isArtSquare = s.pattern === "art-square" || s.pattern === "brick-work" || s.pattern === "bird-nest";
  const isAlbumFivePatch = s.pattern === "album-five-patch";
  const isAlaska = s.pattern === "alaska";
  const isAlaskaHomestead = s.pattern === "alaska-homestead";
  const isBlazingArrows = s.pattern === "blazing-arrows";
  const isApplePie = s.pattern === "apple-pie";
  const isAlbumCross = s.pattern === "album-cross";
  const isButlersTrellis = s.pattern === "butlers-trellis";
  const isContraryWife = s.pattern === "contrary-wife";
  const isJericho = s.pattern === "farmers-daughter" || s.pattern === "string-block" || s.pattern === "georgia" || s.pattern === "rattan-diamonds" || s.pattern === "kisses-and-rings" || s.pattern === "pinwheel-garden" || s.pattern === "stepping-cubes" || s.pattern === "diamond-weave" || s.pattern === "twinkle-lattice" || s.pattern === "wyoming-valley" || s.pattern === "practical-orchard" || s.pattern === "double-nine-patch" || s.pattern === "union-square" || s.pattern === "flying-dutchman" || s.pattern === "grecian-square" || s.pattern === "pinwheel-parlor" || s.pattern === "dakota-gold" || s.pattern === "hovering-hawks" || s.pattern === "indian-puzzle" || s.pattern === "eccentric-star" || s.pattern === "fancy-contrary-wife" || s.pattern === "five-spot" || s.pattern === "eight-hands-around" || s.pattern === "wedding-rings" || s.pattern === "walls-of-jericho" || s.pattern === "country-roads" || s.pattern === "fools-square" || s.pattern === "dumbbell" || s.pattern === "broken-wheel";
  const isDuckAndDuckling = s.pattern === "duck-and-duckling" || s.pattern === "kansas-star";
  const isArkansasCrossroads = s.pattern === "arkansas-crossroads";
  const isAtticWindow = s.pattern === "attic-window";
  const isFiftyFourForty = s.pattern === "fifty-four-forty-or-fight";
  const isChocolateCake = s.pattern === "chocolate-cake";
  const isDominoChickenFoot = s.pattern === "domino-chicken-foot";
  const isCustomBlock = s.pattern === "custom-block";
  const isXChain = !!studioPair(s.pattern);
  // Sashing is optional across all patterns that support it — a user-entered 0
  // means "no sashing" and the math collapses to plain blocks.
  const sashWidth = (isSawtooth || isJericho || isContraryWife || isDuckAndDuckling || isArtSquare || isXChain || isAlbumFivePatch || isAlaska || isChocolateCake || isFiftyFourForty || isAtticWindow || isCustomBlock || isButlersTrellis || isArkansasCrossroads || isDominoChickenFoot || isAlbumCross || isApplePie || isAlaskaHomestead || isBlazingArrows || isWishingRing || isBearPaw || isNinePatch || isHst || isSimpleSquares || isRailFence || isLogCabin || isOhioStar || isFlyingGeese || isD9P || isSquaresOnPoint || isPinwheel || isDoublePinwheel || isPlusBlock || isChurnDash || isSawtoothStar || isFriendshipStar || isSnowball || isFourPatch || isStreak || isBowTie || isShoofly || isJacobsLadder || isAutumnTints || isCardTrick || isOhSusannah || isTwinStar || isStarAndCross || isIdahoBeauty || isCheckerboard || isCabinInTheCotton || isFancyStripe || isMapleStar || isLoveInAMist || isFourXStar || isAntiqueTile || isEconomyBlock || isCaliforniaQuilt || isClownsChoice || isCornerBeam || isFourQueens || isFourXs || isBrokenDishes || isRollingStone || isSwingInTheCenter || isTippecanoe || isTulipLadyFingers || isWeathervane)
    ? Math.max(0, s.sashingWidth || 0)
    : 0;
  const isSashed = sashWidth > 0;
  const innerW = s.quiltWidth - 2 * s.borderWidth;
  const innerH = s.quiltHeight - 2 * s.borderWidth;
  // Attic Window fits optional between-block sashing inside the requested top,
  // matching the shared Size, Fabrics, and Results page grid calculation.
  const windowSash = (isSawtooth || s.pattern === "hovering-hawks" || isChurnDash || isJericho || isContraryWife || isDuckAndDuckling || isArtSquare || isAlbumFivePatch || isAlaska || isAtticWindow || isFiftyFourForty || isChocolateCake) ? Math.max(0, s.sashingWidth || 0) : 0;
  const blocksAcross = Math.max(1, Math.floor((innerW + windowSash) / (s.blockSize + windowSash)));
  const blocksDown = Math.max(1, Math.floor((innerH + windowSash) / (s.blockSize + windowSash)));
  const blockCount = blocksAcross * blocksDown;
  let turnMap: number[][] | undefined;
  let pressPlanMap: number[][] | undefined;
  const notes: string[] = [
    `${blocksAcross} × ${blocksDown} = ${blockCount} blocks (${s.blockSize}" finished)`,
    `Cut sizes include a ${SEAM_ALLOWANCE_DESC}.`,
  ];

  // Beginner-friendly glossary. The per-pattern sewing notes below lean
  // on these terms so we only have to explain them once. Simple Squares has
  // no assembly notes, so we only attach the glossary to results when at
  // least one pattern-specific sewing step references it.
  const basics: { term: string; explanation: string }[] = [
    {
      term: "Right sides together (RST)",
      explanation:
        "\"Right sides together\" — abbreviated RST throughout these instructions — means laying two pieces of fabric so their printed (pretty) sides are touching each other. The plain backs of the fabric will be facing you on both the top and the bottom. This is how almost every quilting seam starts: you sew along the matched edge, then unfold so the two pieces lie flat side by side, printed sides up. Anytime you see \"RST\" later in this guide, it's shorthand for this same step.",
    },
    {
      term: '1/4" seam',
      explanation:
        "Sew a straight line of stitches exactly 1/4 inch from the edge you're joining. Most machines have a foot or a marked line to help you keep this consistent — it's the standard for every cut size in this plan.",
    },
    {
      term: "Lining up an edge",
      explanation:
        "When the steps say \"line up the right edge,\" match just those two edges exactly before sewing. The rest of the piece can hang off the side — only the edge you're sewing has to align. A pin or two through the matched edge keeps things from shifting.",
    },
    {
      term: "Unfold (or \"open it up\")",
      explanation:
        "After sewing two pieces right sides together (RST), lift the top piece and fold it back along the new seam so both pieces lie flat side by side, printed sides up. The seam becomes a hinge between them.",
    },
    {
      term: "Press the seam",
      explanation:
        "Set an iron on the seam and press straight down — don't slide back and forth. The little flap of fabric on the back is the \"seam allowance.\" In Log Cabin and Rail Fence, press it toward the most recently added piece (or toward the darker fabric) so the block stays flat as you add more.",
    },
  ];

  if (s.pattern === "simple-squares") {
    const cut = s.blockSize + SEAM;
    // Skip block-fabric yardage when sourcing from fat quarters — the FQ
    // planner handles the squares. Sashing/border math below still runs
    // because those come from yardage bolts.
    const fromFatQuarter = s.fabricSource === "fat-quarter";
    // Patchwork mode: split block count across the user's chosen palette
    // (2–12 fabrics) using the per-cell mix from the preview grid.
    const mix = computePatchworkMix(s);
    if (mix) {
      const lines: string[] = [];
      for (const fab of ALL_FABRIC_KEYS) {
        const pct = mix[fab];
        if (!pct || pct <= 0) continue;
        const count = Math.ceil(blockCount * pct);
        if (!fromFatQuarter) {
          addSquares(reqs[fab], `Squares (Fabric ${fab})`, count, cut, s.fabricWidth);
        }
        lines.push(`Fabric ${fab}: ${count} squares (${Math.round(pct * 100)}% of layout)`);
      }
      notes.push(`Cut ${blockCount} squares total at ${cut}" (finished ${s.blockSize}" + 1/2" for seam allowance), split across your fabrics:`);
      lines.forEach((l) => notes.push(l));
    } else {
      const squareFab = (s.assignments["squares"] ?? "A") as FabricKey;
      if (!fromFatQuarter) {
        addSquares(reqs[squareFab], "Squares", blockCount, cut, s.fabricWidth);
      }
      notes.push(
        `Cut ${blockCount} squares of Fabric ${squareFab} at ${cut}" (finished ${s.blockSize}" + 1/2" for seam allowance).`,
      );
    }


    // Optional sashing between blocks (Simple Squares).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "B") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Simple Squares Assembly Tip — full quilt: lay your squares out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the squares without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "nine-patch") {
    const patchFinished = s.blockSize / 3;
    const cut = patchFinished + SEAM;
    const centerCount = 5 * blockCount;
    const outerCount = 4 * blockCount;
    const centerFab = (s.assignments["center"] ?? "A") as FabricKey;
    const outerFab = (s.assignments["outer"] ?? "B") as FabricKey;
    addSquares(reqs[centerFab], "Center & corner squares", centerCount, cut, s.fabricWidth);
    addSquares(reqs[outerFab], "Alternating squares", outerCount, cut, s.fabricWidth);
    notes.push(
      `Each block uses 5 corner/center squares + 4 alternating squares (${cut}" cut size).`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${centerCount} squares of Fabric ${centerFab} (5 × ${blockCount}) and ${outerCount} squares of Fabric ${outerFab} (4 × ${blockCount}).`,
    );

    notes.push(
      `Optional strip-piecing shortcut: instead of subcutting the listed strips into individual ${cut.toFixed(4)}" squares first, sew three strips cut ${cut.toFixed(4)}" wide into Fabric ${centerFab} / Fabric ${outerFab} / Fabric ${centerFab} and Fabric ${outerFab} / Fabric ${centerFab} / Fabric ${outerFab} strip sets with 1/4" seams. Press toward the darker fabric; subcut the sets every ${cut.toFixed(4)}" for ready-sewn rows. Each block uses two first-type rows and one second-type row. The cutting list and yardage remain the individual-square plan; check your strip-set yield and any end-squaring allowance before choosing this optional shortcut.`,
    );

    // Optional sashing between blocks only (no cornerstones for Nine Patch).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Nine Patch Assembly Tip — full quilt: STAGE 1 (block). Sew each 3×3 nine-patch by joining the 9 small squares into 3 rows of 3, then joining the rows. Press seams toward the darker fabric so they nest. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    } else {
      notes.push(
        `Nine Patch Assembly Tip: Sew each 3×3 nine-patch by joining the 9 small squares into 3 rows of 3, then joining the rows. Press seams toward the darker fabric so they nest. Then lay your blocks out in the ${blocksAcross} × ${blocksDown} grid and join row by row to form the quilt top.`,
      );
    }
  } else if (s.pattern === "hst") {
    const cut = s.blockSize + HST_EXTRA;
    const squaresEach = Math.ceil(blockCount / 2);
    const t1 = (s.assignments["tri1"] ?? "A") as FabricKey;
    const t2 = (s.assignments["tri2"] ?? "B") as FabricKey;
    addSquares(reqs[t1], "Triangle A squares", squaresEach, cut, s.fabricWidth);
    addSquares(reqs[t2], "Triangle B squares", squaresEach, cut, s.fabricWidth);
    notes.push(
      `Cut ${squaresEach} squares of Fabric ${t1} and ${squaresEach} squares of Fabric ${t2}, all at ${cut}" × ${cut}" (finished ${s.blockSize}" + 7/8" extra for the diagonal seam).`,
    );
    notes.push(
      `To turn the squares into triangle blocks: take one Fabric ${t1} square and one Fabric ${t2} square and place them right sides together (RST). On the back of the top square, use a pencil or fabric marker to draw a straight line from one corner to the opposite corner (a diagonal).`,
    );
    notes.push(
      `Sew a 1/4" seam down the LEFT side of that drawn line, then a second 1/4" seam down the RIGHT side. You'll end up with two parallel lines of stitching with the drawn line running between them.`,
    );
    notes.push(
      `Now cut along the drawn line in the middle (the line itself, not the stitches). You'll get two pieces, each with a Fabric ${t1} triangle and a Fabric ${t2} triangle already sewn together along the diagonal. Unfold each piece and press the seam toward the darker fabric. Each pair of squares makes 2 finished half-square triangle blocks, for ${blockCount} blocks total.`,
    );

    // Optional sashing between blocks only (no cornerstones for HST).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `HST Assembly Tip — full quilt: STAGE 1 (block). Make all ${blockCount} HST blocks following the cut-and-sew steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid, all rotated the same direction (or arranged to make your chosen secondary pattern). Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "pinwheel") {
    // Pinwheel = 2×2 grid of HST units per block. The HST cut size is based
    // on the HALF-block (each HST finishes at blockSize/2) plus 7/8" for
    // the diagonal seam.
    const halfFinished = s.blockSize / 2;
    const cut = halfFinished + HST_EXTRA;
    const hstUnits = blockCount * 4; // 4 HSTs per Pinwheel block
    const squaresEach = Math.ceil(hstUnits / 2); // 1 square pair → 2 HSTs
    const blades = (s.assignments["blades"] ?? "A") as FabricKey;
    const bg = (s.assignments["bg"] ?? "B") as FabricKey;
    addSquares(reqs[blades], "Blade squares", squaresEach, cut, s.fabricWidth);
    addSquares(reqs[bg], "Background squares", squaresEach, cut, s.fabricWidth);
    notes.push(
      `Each Pinwheel block = 4 Half Square Triangle units arranged in a 2×2 grid so the blades spin around the center. Across all ${blockCount} blocks: ${hstUnits} HST units total.`,
    );
    notes.push(
      `Cut ${squaresEach} squares of Fabric ${blades} (blades) and ${squaresEach} squares of Fabric ${bg} (background), all at ${cut}" × ${cut}" (each HST finishes at ${halfFinished.toFixed(2)}" — half the block size — plus 7/8" extra for the diagonal seam).`,
    );
    notes.push(
      `To make the HST units: take one Fabric ${blades} square and one Fabric ${bg} square and place them right sides together (RST). On the back of the top square, draw a straight diagonal line from one corner to the opposite corner.`,
    );
    notes.push(
      `Sew a 1/4" seam down the LEFT side of the drawn line, then a second 1/4" seam down the RIGHT side. Cut along the drawn line in the middle (the line itself, not the stitches). Each pair of squares yields 2 finished HST units. Press the seam toward the darker fabric.`,
    );
    notes.push(
      `Trim each finished HST unit to ${(halfFinished + SEAM).toFixed(2)}" square so it finishes at ${halfFinished.toFixed(2)}" once sewn into the block.`,
    );
    notes.push(
      `Pinwheel assembly: lay out 4 trimmed HST units in a 2×2 grid. Rotate each unit so the blade triangles all point the same rotational direction (clockwise) around the center. Sew the top pair together, sew the bottom pair together, then join the two rows. Press the final center seams open to reduce bulk where all 4 points meet — this helps the block lie flat.`,
    );
    if (s.alternateBlocks) {
      // Reversed blocks are purely a layout/orientation choice for Pinwheel:
      // every pair of starting squares already yields one HST with the blade
      // on each fabric, so the cut counts are identical either way.
      notes.push(
        `Reversed blocks are ON: each pair of squares you sew and cut gives you TWO HSTs that are mirror images — one with a Fabric ${blades} blade, one with a Fabric ${bg} blade. Build half your blocks (${Math.ceil(blockCount / 2)}) with Fabric ${blades} blades and half (${Math.floor(blockCount / 2)}) with Fabric ${bg} blades, then set them in a checkerboard so no two touching pinwheels are the same. Your cutting list does not change — you already cut equal amounts of both fabrics.`,
      );
    }


    // Optional sashing between blocks (Pinwheel).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Pinwheel Assembly Tip — full quilt: STAGE 1 (block). Make all ${blockCount} pinwheel blocks following the HST steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid, all rotated so the blades spin the same direction (clockwise). Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "double-pinwheel") {
    // Double Pinwheel = 4×4 grid of 16 equal HSTs. Two-at-a-time HST
    // construction needs 8 matched square pairs per block.
    const unitFinished = s.blockSize / 4;
    const cut = unitFinished + HST_EXTRA;
    const hstUnits = blockCount * 16;
    const squaresEach = blockCount * 8;
    const pinwheel = (s.assignments["pinwheel"] ?? "A") as FabricKey;
    const bg = (s.assignments["bg"] ?? "B") as FabricKey;
    addSquares(reqs[pinwheel], "Pinwheel HST starting squares", squaresEach, cut, s.fabricWidth);
    addSquares(reqs[bg], "Background HST starting squares", squaresEach, cut, s.fabricWidth);
    notes.push(
      `Each Double Pinwheel block contains 16 Half Square Triangle units in a 4 × 4 grid. Across all ${blockCount} blocks you will make ${hstUnits} HST units.`,
      `Cut ${squaresEach} squares of Fabric ${pinwheel} (pinwheel) and ${squaresEach} squares of Fabric ${bg} (background), all ${cut.toFixed(3)}\" × ${cut.toFixed(3)}\". Each unit finishes at ${unitFinished.toFixed(3)}\"; the extra 7/8\" allows for the diagonal seams.`,
      `Make the HSTs two at a time: pair one Fabric ${pinwheel} square with one Fabric ${bg} square, right sides together. Draw one diagonal line, sew 1/4\" on both sides of it, then cut on the drawn line. Open and press toward the darker fabric. Each pair makes 2 HSTs.`,
      `Trim every HST to ${(unitFinished + SEAM).toFixed(3)}\" square. Make sure the diagonal runs exactly from corner to corner before assembling the block.`,
      `Lay out 16 HSTs in four rows before sewing. Using the Fabric ${pinwheel} triangle as the pointer, place its right-angle corner as follows: Row 1 — top right, top right, bottom right, bottom right. Row 2 — top right, bottom left, top left, bottom right. Row 3 — top left, bottom right, top right, bottom left. Row 4 — top left, top left, bottom left, bottom left.`,
      `Sew four HSTs into each row. Press the seams in Rows 1 and 3 to the right and Rows 2 and 4 to the left so the seams nest. Join the four rows, pinning at every intersection so the centre pinwheel and the larger surrounding pinwheel stay sharp. Press the row seams open, then square the block to ${(s.blockSize + SEAM).toFixed(2)}\" unfinished.`,
    );
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing: cut ${totalSash} strips at ${sashCutW.toFixed(2)}\" × ${sashCutL.toFixed(2)}\" from Fabric ${sashFab} — ${vSash} vertical and ${hSash} horizontal. Sew strips only between blocks, then add the optional outer border last.`,
      );
    }
  } else if (s.pattern === "dakota-gold") {
    const d = dakotaGoldDimensions(s.blockSize), c = DAKOTA_GOLD_COUNTS, n = blockCount;
    const pairs = dakotaGoldPairCounts(n);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Dakota Gold section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const cross = fabric("cross"), dark = fabric("dark"), teal = fabric("teal"), pale = fabric("pale"), squares = fabric("squares");
    const darkStarters = pairs.darkPale + pairs.darkTeal;
    const paleStarters = pairs.darkPale + pairs.paleTeal;
    const tealStarters = pairs.darkTeal + pairs.paleTeal;
    addSquares(reqs[dark], `Dark HST starting squares||${pairs.darkPale} dark/pale pairs + ${pairs.darkTeal} dark/teal pairs`, darkStarters, d.hstStarter, s.fabricWidth);
    addSquares(reqs[pale], `Pale HST starting squares||${pairs.darkPale} dark/pale pairs + ${pairs.paleTeal} pale/teal pairs`, paleStarters, d.hstStarter, s.fabricWidth);
    addSquares(reqs[teal], `Teal HST starting squares||${pairs.darkTeal} dark/teal pairs + ${pairs.paleTeal} pale/teal pairs`, tealStarters, d.hstStarter, s.fabricWidth);
    addSquares(reqs[squares], "Plain inner squares||four per block", c.plainSquares * n, d.square, s.fabricWidth);
    addRails(reqs[cross], "Upper & lower vertical cross bars||continuous 1×2 bars; two per block", c.verticalBars * n, d.verticalBarLength, d.barWidth, s.fabricWidth);
    addRails(reqs[cross], "Full-width centre cross bar||continuous 5×1 bar; one per block", c.horizontalBars * n, d.horizontalBarLength, d.barWidth, s.fabricWidth);
    const exact = (value: number) => {
      const mark = rulerMark(value);
      return `${value.toFixed(4)}" (${mark.relation} ${mark.label} ruler mark)`;
    };
    const cellAt = (row: number, col: number) => {
      const cell = DAKOTA_GOLD_CELLS.find(cell => cell.row === row && cell.col === col);
      if (!cell) throw new Error(`Missing Dakota Gold cell ${row},${col}`);
      return cell;
    };
    const describeCell = (row: number, col: number) => {
      const cell = cellAt(row, col);
      if (cell.kind === "square") return `Fabric ${squares} square`;
      if (cell.kind !== "hst") throw new Error("A cross bar cannot be sewn as a corner-unit cell");
      const [first, second] = DAKOTA_GOLD_PAIR_ROLES[cell.pair];
      const roleFabric = { dark, teal, pale };
      return `Fabric ${roleFabric[first]}/${roleFabric[second]} HST with Fabric ${roleFabric[first]} at ${cell.firstCorner}`;
    };
    const cornerNote = (name: string, cells: readonly (readonly [number, number])[]) =>
      `${name}: top row — ${describeCell(cells[0][0], cells[0][1])}; ${describeCell(cells[1][0], cells[1][1])}. Bottom row — ${describeCell(cells[2][0], cells[2][1])}; ${describeCell(cells[3][0], cells[3][1])}.`;
    const spareNote = "Each pairing has four HSTs per block, so two-at-a-time sewing uses complete pairs with no spares at any block count.";
    notes.push(
      `Dakota Gold: each ${s.blockSize}" block is a 5 × 5 grid of ${d.unit.toFixed(4)}" finished cells: three Fabric ${cross} cross bars, four Fabric ${squares} plain squares and twelve HSTs — four dark/pale, four dark/teal and four pale/teal. The white reference lines are construction guides, not fabric or extra strips.`,
      `Cutting totals for ${n} ${n === 1 ? "block" : "blocks"}: ${darkStarters} Fabric ${dark}, ${paleStarters} Fabric ${pale} and ${tealStarters} Fabric ${teal} HST starting squares at ${d.hstStarter.toFixed(4)}"; ${c.plainSquares * n} Fabric ${squares} plain squares at ${exact(d.square)}. Starters are rounded UP to an eighth for trimming; final squares and bars retain their exact size.`,
      `Cross cutting per block: two Fabric ${cross} vertical bars at ${exact(d.barWidth)} × ${exact(d.verticalBarLength)}, and one full-width centre bar at ${exact(d.barWidth)} × ${exact(d.horizontalBarLength)}. Do not cut the cross bars into squares. All three are continuous straight-grain rectangles.`,
      `Make HSTs two at a time, pooling pairs across all ${n} blocks: ${pairs.darkPale} Fabric ${dark}/${pale} pairs make ${pairs.darkPaleMade} HSTs for the ${c.darkPaleHsts * n} needed; ${pairs.darkTeal} Fabric ${dark}/${teal} pairs make ${pairs.darkTealMade} for ${c.darkTealHsts * n}; ${pairs.paleTeal} Fabric ${pale}/${teal} pairs make ${pairs.paleTealMade} for ${c.paleTealHsts * n}. ${spareNote}`,
      `For each pair, place squares right sides together, draw one diagonal, sew an accurate 1/4" on both sides, cut on the drawn line and press gently without stretching the bias. Trim every HST to ${d.square.toFixed(4)}" square unfinished with its diagonal exactly corner to corner.`,
      cornerNote("Top-left corner unit", [[0, 0], [0, 1], [1, 0], [1, 1]]),
      cornerNote("Top-right corner unit", [[0, 3], [0, 4], [1, 3], [1, 4]]),
      cornerNote("Bottom-left corner unit", [[3, 0], [3, 1], [4, 0], [4, 1]]),
      cornerNote("Bottom-right corner unit", [[3, 3], [3, 4], [4, 3], [4, 4]]),
      `Sew each 2 × 2 corner unit in two rows of two, pressing the row seams in opposite directions before joining them. Sew the top-left unit, upper vertical cross bar and top-right unit into a ${d.blockTrim.toFixed(4)}" × ${d.verticalBarLength.toFixed(4)}" top band; repeat with the bottom-left unit, lower vertical bar and bottom-right unit. Join the full-width centre bar between the top and bottom bands with straight 1/4" seams. Pin every corner-unit intersection, press gently, and square the block to ${d.blockTrim.toFixed(4)}" unfinished (${s.blockSize}" finished). No Y-seams or templates.`,
    );
    if (windowSash > 0) {
      const sash = fabric("sashing");
      const vertical = Math.max(0, blocksAcross - 1) * blocksDown, horizontal = Math.max(0, blocksDown - 1) * blocksAcross;
      const intersections = Math.max(0, blocksAcross - 1) * Math.max(0, blocksDown - 1);
      if (vertical + horizontal > 0) addRails(reqs[sash], "Sashing strips between blocks", vertical + horizontal, d.blockTrim, windowSash + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, windowSash + SEAM, s.fabricWidth);
      notes.push(`Optional sashing: cut ${vertical + horizontal} Fabric ${sash} strips at ${(windowSash + SEAM).toFixed(4)}" × ${d.blockTrim.toFixed(4)}" and ${intersections} intersection squares at ${(windowSash + SEAM).toFixed(4)}". Join vertical strips between blocks; piece horizontal sashing rows with the intersection squares. Add the optional border last.`);
    } else notes.push(`Set all ${n} blocks the same way up and join them edge to edge for the multi-block reference layout. Add the optional border last.`);
  } else if (s.pattern === "sawtooth") {
    const d = sawtoothDimensions(s.blockSize), c = SAWTOOTH_COUNTS;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Sawtooth section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const outer = fabric("outer"), inward = fabric("inward"), diamonds = fabric("diamonds"), light = fabric("light");
    addSquares(reqs[outer], "Outer-corner HST starting squares||pair with inward triangles; two HSTs per pair", c.outerHstStarters * blockCount, d.hstStarter, s.fabricWidth);
    addSquares(reqs[inward], "Inward HST starting squares||pair with outer corners; two HSTs per pair", c.inwardHstStarters * blockCount, d.hstStarter, s.fabricWidth);
    addSquares(reqs[diamonds], "On-point centre diamond squares||five per block; exact cut — do not round down", c.diamondSquares * blockCount, d.diamondCut, s.fabricWidth);
    addSquares(reqs[outer], "Outer setting-triangle starting squares||cut each ONCE diagonally; twelve triangles per block", c.outerSettingStarters * blockCount, d.settingStarter, s.fabricWidth);
    addSquares(reqs[light], "Light setting-triangle starting squares||cut each ONCE diagonally; eight triangles per block", c.lightSettingStarters * blockCount, d.settingStarter, s.fabricWidth);
    notes.push(
      `Sawtooth: each ${s.blockSize}" block is a 3 × 3 grid of ${d.unit.toFixed(4)}" finished cells: four Fabric ${outer}/Fabric ${inward} HST corners and five Fabric ${diamonds} square-in-a-square diamonds. Per block: ${c.hstUnits} HSTs, ${c.diamondSquares} whole diamond squares, ${c.outerSettingTriangles} Fabric ${outer} setting triangles and ${c.lightSettingTriangles} Fabric ${light} setting triangles. The white reference lines are construction guides, not fabric or extra pieces.`,
      `Cutting per block: ${c.outerHstStarters} Fabric ${outer} and ${c.inwardHstStarters} Fabric ${inward} HST starting squares at ${d.hstStarter.toFixed(4)}"; ${c.diamondSquares} Fabric ${diamonds} diamond squares at the EXACT ${d.diamondCut.toFixed(4)}"; ${c.outerSettingStarters} Fabric ${outer} and ${c.lightSettingStarters} Fabric ${light} setting-triangle starters at ${d.settingStarter.toFixed(4)}". Cut each setting starter ONCE diagonally for two triangles. HST and setting starters are rounded UP to an eighth for trimming; the diamond cut is unit ÷ √2 + 1/2" and must not be rounded down. Use a decimal-inch ruler for the exact diamond measurement.`,
      `Make two Fabric ${outer}/Fabric ${inward} two-at-a-time HST pairs per block. Place one square of each right sides together, draw one diagonal, sew 1/4" on both sides, cut on the drawn line and press. Each pair yields two HSTs. Trim all four to ${d.unitTrim.toFixed(4)}" square unfinished with the diagonal corner to corner.`,
      `Place the corner HSTs with Fabric ${outer} at the block's outer corner and Fabric ${inward} inward: top-left ${outer} TL / ${inward} BR; top-right ${outer} TR / ${inward} BL; bottom-left ${outer} BL / ${inward} TR; bottom-right ${outer} BR / ${inward} TL.`,
      `Make five on-point cells. For each, match midpoints and sew the TL and BR setting triangles to two opposite diamond sides; press outward gently, then sew the TR and BL triangles to the remaining opposite sides. Let dog ears overhang and do not stretch the bias. Corner order is clockwise TL, TR, BR, BL: top middle ${outer}/${outer}/${light}/${light}; middle left ${outer}/${light}/${light}/${outer}; centre ${outer}/${outer}/${outer}/${outer}; middle right ${light}/${outer}/${outer}/${light}; bottom middle ${light}/${light}/${outer}/${outer}. Trim every cell to ${d.unitTrim.toFixed(4)}" unfinished, centring the diamond and keeping 1/4" beyond every point.`,
      `Lay out the exact 3 × 3 map. Sew each row of three cells, pressing row seams in alternating directions, then join the rows and pin every cell intersection. Square the block to ${d.blockTrim.toFixed(4)}" unfinished; it finishes at ${s.blockSize}". Make and measure one test block before chain-piecing all ${blockCount} blocks.`,
    );
    if (windowSash > 0) {
      const sash = fabric("sashing");
      const vertical = Math.max(0, blocksAcross - 1) * blocksDown, horizontal = Math.max(0, blocksDown - 1) * blocksAcross;
      const intersections = Math.max(0, blocksAcross - 1) * Math.max(0, blocksDown - 1);
      if (vertical + horizontal > 0) addRails(reqs[sash], "Sashing strips between blocks", vertical + horizontal, d.blockTrim, windowSash + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, windowSash + SEAM, s.fabricWidth);
      notes.push(`Optional sashing: cut ${vertical + horizontal} Fabric ${sash} strips at ${(windowSash + SEAM).toFixed(3)}" × ${d.blockTrim.toFixed(3)}" and ${intersections} intersection squares at ${(windowSash + SEAM).toFixed(3)}". Join vertical strips between blocks; piece horizontal sashing rows with the intersection squares. Add the optional border last.`);
    } else notes.push(`Set all ${blockCount} identical blocks the same way up and join them edge to edge. Add the optional border last.`);
  } else if (s.pattern === "kansas-star") {
    const blockCount = blocksDown * blocksAcross;
    const d = kansasDimensions(s.blockSize), counts = kansasCounts(blockCount);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Kansas Star section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const navy = fabric("navy"), ochre = fabric("ochre"), sage = fabric("sage");
    const unitIn = d.unit.toFixed(3);
    addSquares(reqs[navy], "Corner & centre unit diamond squares||5 per block (colorway A units)", counts.a, d.centerCut, s.fabricWidth);
    addSquares(reqs[ochre], "Side unit diamond squares||4 per block (colorway B units)", counts.b, d.centerCut, s.fabricWidth);
    addSquares(reqs[ochre], "Colorway A corner triangle squares||cut each ONCE diagonally; 10 squares → 20 triangles per block", 2 * counts.a, d.triangleStarter, s.fabricWidth);
    addSquares(reqs[sage], "Colorway B corner triangle squares||cut each ONCE diagonally; 8 squares → 16 triangles per block", 2 * counts.b, d.triangleStarter, s.fabricWidth);
    notes.push(
      `Kansas Star: each ${s.blockSize}" block is a 3 × 3 grid of nine ${unitIn}" square-in-a-square units. Five colorway A units (Fabric ${navy} diamond, Fabric ${ochre} corners) sit at the four corners and the centre; four colorway B units (Fabric ${ochre} diamond, Fabric ${sage} corners) sit on the four sides. ${blockCount} blocks = ${counts.a} A units and ${counts.b} B units.`,
      `Cut ${counts.a} Fabric ${navy} and ${counts.b} Fabric ${ochre} centre squares at ${d.centerCut.toFixed(4)}" (5 and 4 per block). The centre's finished side is the unit size ÷ √2 (${d.centerFinished.toFixed(4)}"), plus 1/2" seam allowance. Preserve this measurement rather than rounding it up to an eighth; use a decimal-inch ruler or mark the precise size. Make a test unit first.`,
      `Cut ${2 * counts.a} Fabric ${ochre} and ${2 * counts.b} Fabric ${sage} corner starting squares at ${d.triangleStarter.toFixed(3)}" (10 and 8 per block), then cut each ONCE diagonally: ${counts.ochreTriangles} Fabric ${ochre} and ${counts.sageTriangles} Fabric ${sage} triangles. Starting squares are half the finished unit + 7/8", rounded UP to an eighth for trimming allowance; do not sew these as two-at-a-time HSTs.`,
      `Piece each unit: crease the midpoint of each centre-square side and each triangle's long edge. Match midpoints right sides together; the triangle tips overhang. Sew a 1/4" seam on two opposite sides, open and press toward the corners, then add the remaining two triangles. All four corners of a unit use the same fabric; no Y-seams or templates. Square each unit to ${d.unitUnfinished.toFixed(3)}" UNFINISHED, leaving 1/4" beyond every diamond point.`,
      `Assemble each block in three rows of three units: top row A–B–A, middle row B–A–B, bottom row A–B–A. Diamond points meet at every unit seam, so pin at the points. Press row seams in alternating directions, then join the rows. The block measures ${d.unfinished.toFixed(3)}" unfinished and finishes at ${s.blockSize}".`,
      `Set all ${blockCount} blocks the same way up in a ${blocksAcross} × ${blocksDown} grid; every block is identical, so colorway A corner units meet where blocks touch.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (vertical + horizontal > 0) addRails(reqs[sash], "Sashing strips between blocks", vertical + horizontal, d.unfinished, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Optional sashing: cut ${vertical + horizontal} Fabric ${sash} strips at ${(sashWidth + SEAM).toFixed(3)}" × ${d.unfinished.toFixed(3)}" and ${intersections} intersection squares at ${(sashWidth + SEAM).toFixed(3)}". Sew ${vertical} vertical strips between blocks in each row; join ${horizontal} horizontal segments with the intersection squares into sashing rows. Add the optional border last.`);
    } else notes.push("Join Kansas Star blocks edge to edge without sashing; the reference's white lines are seam guides, not fabric. Add the optional border last.");
  } else if (s.pattern === "duck-and-duckling") {
    const d = duckAndDucklingDimensions(s.blockSize);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Duck and Duckling section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const coral = fabric("coral"), bg = fabric("background");
    const ochre = fabric("ochre"), sage = fabric("sage");
    // Per block: 2 coral + 2 background big-triangle starters (each cut once
    // diagonally → 4 large HSTs), 2 sage + 2 background small HST starters
    // (two-at-a-time → 4 small HSTs), 5 ochre and 4 background plain squares.
    addSquares(reqs[coral], "Large triangle starting squares||cut ONCE diagonally; two starters make four large triangles per block", 2 * blockCount, d.bigTriangleStarter, s.fabricWidth);
    addSquares(reqs[bg], "Large triangle starting squares||cut ONCE diagonally; two starters make four large triangles per block", 2 * blockCount, d.bigTriangleStarter, s.fabricWidth);
    addSquares(reqs[sage], "Corner HST starting squares||pair with background; two HSTs per pair", 2 * blockCount, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "Corner HST starting squares||pair with sage; two HSTs per pair", 2 * blockCount, d.hstStarter, s.fabricWidth);
    addSquares(reqs[ochre], "Cross and centre squares||four cross ends plus the solid centre per block", 5 * blockCount, d.unitUnfinished, s.fabricWidth);
    addSquares(reqs[bg], "Cross spacer squares||four pale squares between the cross arms per block", 4 * blockCount, d.unitUnfinished, s.fabricWidth);
    notes.push(
      `Duck and Duckling: a 5 × 5 draft with ${d.unit.toFixed(4)}" finished cells. Each corner is a 2 × 2 unit: one large Fabric ${coral}/Fabric ${bg} half-square triangle with a small Fabric ${sage}/Fabric ${bg} triangle square at the outer corner. A Fabric ${ochre} cross runs through the middle around a solid centre square. Cream lines in the reference mark seams, not extra fabric. All assembly uses straight seams; no Y-seams or templates.`,
      `Cutting per block: 2 Fabric ${coral} and 2 Fabric ${bg} squares at ${d.bigTriangleStarter.toFixed(4)}" (each cut ONCE diagonally for four large triangles of each fabric); 2 Fabric ${sage} and 2 Fabric ${bg} HST starting squares at ${d.hstStarter.toFixed(4)}"; 5 Fabric ${ochre} and 4 Fabric ${bg} plain squares at ${d.unitUnfinished.toFixed(4)}". These are starter-square counts, not finished triangle counts.`,
      `Large corner HSTs: pair each Fabric ${coral} starter with a Fabric ${bg} starter, right sides together. Draw one diagonal, sew 1/4" on both sides, cut on the line, open and press without stretching the bias. Each pair makes two large HSTs; two pairs make the four per block. Trim each to ${(2 * d.unit + 0.5).toFixed(4)}" UNFINISHED square with the seam exactly corner to corner.`,
      `Small corner HSTs: pair each Fabric ${sage} starter with a Fabric ${bg} starter the same way. Each pair makes two small HSTs; two pairs make the four per block. Trim each to ${d.unitUnfinished.toFixed(4)}" UNFINISHED square.`,
      `Corner units: sew one small HST to each large HST at the outer corner — the small HST's Fabric ${bg} half continues the large triangle's Fabric ${bg} field, and Fabric ${sage} sits at the block's outer corner with its right angle pointing inward. Join with straight 1/4" seams. Rotate the four units so each large Fabric ${coral} triangle faces the block centre.`,
      `Lay out the full 5 × 5 grid: corner units at the corners; the cross cells alternate Fabric ${ochre} and Fabric ${bg}, with Fabric ${ochre} at both ends of each arm and at the centre. Sew the five rows, then join the rows, matching the cross seams.`,
      `Check the block is ${(s.blockSize + 0.5).toFixed(4)}" UNFINISHED and ${s.blockSize}" finished. Make and measure one test block before chain-piecing.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: join block rows with ${vertical} vertical Fabric ${sash} strips, then piece ${horizontal} horizontal strips with ${intersections} intersection squares into full-width rows. Strips are ${(sashWidth + 0.5).toFixed(4)}" × ${(s.blockSize + 0.5).toFixed(4)}"; intersection squares are ${(sashWidth + 0.5).toFixed(4)}". Add sashing only between blocks, then the optional border last.`);
    } else notes.push("Join Duck and Duckling blocks edge to edge, keeping the reference orientation. Add the optional outer border last.");
  } else if (s.pattern === "bird-nest") {
    const d = birdNestDimensions(s.blockSize);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Bird Nest section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), peach = fabric("peach"), dark = fabric("dark");
    const diamondCounts = new Map<FabricKey, number>();
    for (const diamond of BIRD_NEST_DIAMONDS) {
      const f = fabric(diamond.role);
      diamondCounts.set(f, (diamondCounts.get(f) ?? 0) + blockCount);
    }
    for (const [f,count] of diamondCounts) addSquares(reqs[f], "Whole diamond squares||cut straight grain; turn on point during assembly", count, d.diamondCut, s.fabricWidth);
    addSquares(reqs[bg], "Diamond setting triangle starters||cut ONCE diagonally; 36 triangles per block", 2*BIRD_NEST_DIAMONDS.length*blockCount, d.diamondTriangleStarter, s.fabricWidth);
    addSquares(reqs[bg], "Corner HST starting squares||pair with peach; two HSTs per pair", 2*blockCount, d.hstStarter, s.fabricWidth);
    addSquares(reqs[peach], "Corner HST starting squares||pair with setting fabric; two HSTs per pair", 2*blockCount, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "Outer setting triangle starters||cut ONCE diagonally; eight triangles per block", 4*blockCount, d.settingTriangleStarter, s.fabricWidth);
    addSquares(reqs[dark], "Large diagonal triangle starters||cut ONCE diagonally; four whole triangles per block", 2*blockCount, d.darkTriangleStarter, s.fabricWidth);
    notes.push(
      `Bird Nest: a 5 × 5 draft with ${d.unit.toFixed(4)}" finished cells. Nine whole diamonds form a cross: four Fabric ${fabric("turquoise")} outer diamonds, four Fabric ${fabric("mint")} inner diamonds and one Fabric ${fabric("center")} centre. Four continuous Fabric ${dark} triangles fill the diagonal fields. Cream lines in the reference mark seams, not additional narrow strips. All assembly uses straight seams; no Y-seams or templates.`,
      `Diamond units: cut the nine straight-grain centre squares at ${d.diamondCut.toFixed(4)}" square (do not round this measurement down). Cut 18 Fabric ${bg} setting squares per block at ${d.diamondTriangleStarter}" and cut each once diagonally for 36 loose triangles. Sew two triangles to opposite centre-square edges, matching midpoints, then add the other two. Let dog ears overhang; press without stretching. Trim each unit to ${d.unitUnfinished.toFixed(4)}" UNFINISHED square, preserving 1/4" beyond every diamond point. Rounded-up setting blanks include trimming waste.`,
      `Corner HSTs: per block pair two Fabric ${bg} and two Fabric ${peach} starting squares at ${d.hstStarter.toFixed(4)}". Draw a diagonal, sew 1/4" on both sides, cut on the line and press. Two pairs make four HSTs. Trim each to ${d.unitUnfinished.toFixed(4)}" unfinished.`,
      `Pieced corner units: cut four Fabric ${bg} squares at ${d.settingTriangleStarter.toFixed(4)}" once diagonally for eight triangles. Place each HST at the outer block corner with Fabric ${bg} at the outside right angle and Fabric ${peach} facing inward. Sew one setting triangle to each of the HST's two inward-facing edges in sequence, making a large right triangle. The two setting triangles touch only at the peach point on its long diagonal; do not sew a set-in seam.`,
      `Cut two Fabric ${dark} squares at ${d.darkTriangleStarter.toFixed(4)}" once diagonally for four large triangles. Sew one to each pieced corner unit along its full long diagonal. Align seam intersections and leave 1/4" beyond the peach point. Trim the four corner units to ${d.cornerUnfinished.toFixed(4)}" unfinished square. Rotate the units so the peach HST is at each outside block corner and the dark half faces the centre. Keep each dark field as one unpieced triangle.`,
      `Top band: join the top Fabric ${fabric("turquoise")} diamond above a Fabric ${fabric("mint")} diamond into a two-unit column. Sew the top-left and top-right corner units to its sides. Middle band, left to right: Fabric ${fabric("turquoise")}, ${fabric("mint")}, ${fabric("center")}, ${fabric("mint")}, ${fabric("turquoise")} diamond units. Bottom band: join a Fabric ${fabric("mint")} diamond above the bottom Fabric ${fabric("turquoise")} diamond; sew the lower corner units to its sides.`,
      `Join the three bands with 1/4" seams, pinning the diamond points and matching the centre-column seams. Press seam allowances to reduce bulk without stretching bias edges. Check the block is ${(s.blockSize+.5).toFixed(4)}" UNFINISHED and ${s.blockSize}" finished. Make and measure one test block before chain-piecing.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: join block rows with ${vertical} vertical Fabric ${sash} strips, then piece ${horizontal} horizontal strips with ${intersections} intersection squares into full-width rows. Strips are ${(sashWidth+.5).toFixed(4)}" × ${(s.blockSize+.5).toFixed(4)}"; intersection squares are ${(sashWidth+.5).toFixed(4)}". Add sashing only between blocks, then the optional border last.`);
    } else notes.push("Join Bird Nest blocks edge to edge, keeping the reference orientation. Add the optional outer border last.");
  } else if (s.pattern === "broken-wheel") {
    // 3×3 macro layout: square-in-a-square corners, two-bar sides, plain centre.
    const d = brokenWheelDimensions(s.blockSize), c = BROKEN_WHEEL_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Broken Wheel section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), ring = fabric("ring"), dark = fabric("dark");
    const f3 = (x: number) => x.toFixed(3);
    addSquares(reqs[dark], "Corner diamond squares", c.diamonds * n, d.diamondCut, s.fabricWidth);
    addSquares(reqs[dark], "Centre squares", c.centres * n, d.centre, s.fabricWidth);
    addRails(reqs[dark], "Outer side bars", c.darkBars * n, d.barLength, d.barWidth, s.fabricWidth);
    addRails(reqs[ring], "Inner side bars", c.ringBars * n, d.barLength, d.barWidth, s.fabricWidth);
    addSquares(reqs[ring], "Ring triangle squares||cut each ONCE diagonally; 1 square → 2 triangles", c.ringTriangleSquares * n, d.triangleStarter, s.fabricWidth);
    addSquares(reqs[bg], "Corner triangle squares||cut each ONCE diagonally; 1 square → 2 triangles", c.backgroundTriangleSquares * n, d.triangleStarter, s.fabricWidth);
    notes.push(
      `Broken Wheel: each ${s.blockSize}" block is a 3 × 3 layout of ${f3(d.unit)}" finished units (${f3(d.unitUnfinished)}" unfinished): four square-in-a-square corner units, four two-bar side units and one centre square.`,
      `Cutting per block — Fabric ${dark}: 4 diamond squares at ${d.diamondCut.toFixed(4)}" (on your ruler: ${(() => { const r = rulerMark(d.diamondCut); return r.relation === "exactly" ? `exactly ${r.label}` : `${r.relation} ${r.label}`; })()}; cut at the decimal size where you can and do not round down), 1 centre square at ${f3(d.centre)}" and 4 outer bars at ${f3(d.barWidth)}" × ${f3(d.barLength)}". Fabric ${ring}: 4 inner bars at ${f3(d.barWidth)}" × ${f3(d.barLength)}" and 2 squares at ${f3(d.triangleStarter)}" cut once diagonally (4 triangles). Fabric ${bg}: 6 squares at ${f3(d.triangleStarter)}" cut once diagonally (12 triangles).`,
      `Corner units: the diamond's finished side is ${d.diamondFinished.toFixed(4)}". Sew a Fabric ${bg} triangle to two opposite sides of a diamond square, press out, then add one Fabric ${bg} and one Fabric ${ring} triangle to the remaining sides. Trim to ${f3(d.unitUnfinished)}", centring the diamond; at the exact cut size each point keeps 1/4" beyond it.${(() => { const r = rulerMark(d.diamondCut); const up = Math.ceil(d.diamondCut * 16 - 1e-6) / 16; const loss = (up - d.diamondCut) / Math.SQRT2; return loss > 0.002 ? ` If you round the diamond up to the next 1/16" mark (${rulerMark(up).label}), each point loses about ${loss.toFixed(3)}" when trimmed, which won't show once sewn; never round down.` : ""; })()} Make four; place each so its Fabric ${ring} triangle points to the block centre.`,
      `Side units: sew a Fabric ${dark} bar to a Fabric ${ring} bar along the long edge; the unit measures ${f3(d.unitUnfinished)}" square. Make four, with the Fabric ${dark} bar on the outer edge of the block and the Fabric ${ring} bar against the centre.`,
      `Assemble three rows: corner – side – corner; side – centre – side; corner – side – corner. Press rows in alternate directions so seams nest, pin at the diamond points and the ring seams, then join rows. The block measures ${f3(s.blockSize + SEAM)}" unfinished. Straight seams only — no Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${f3(sashWidth + SEAM)}" × ${f3(s.blockSize + SEAM)}" and ${intersections} intersection squares at ${f3(sashWidth + SEAM)}". Join blocks into rows with vertical strips, sew full-width sashing rows between block rows, then add the optional border last.`);
    } else notes.push("Join Broken Wheel blocks edge to edge. Add the optional outer border last.");
  } else if (s.pattern === "dumbbell") {
    // 3×3 macro layout of 2×2 units; geese four-at-a-time, HSTs two-at-a-time.
    const d = dumbbellDimensions(s.blockSize), c = DUMBBELL_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Dumbbell section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), main = fabric("main"), acc = fabric("accent");
    addSquares(reqs[main], "Corner squares", c.mainSquares * n, d.square, s.fabricWidth);
    addSquares(reqs[main], "HST starting squares||two matched starter squares make two HST units", (c.cornerHst / 2) * n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "HST starting squares||two matched starter squares make two HST units", (c.cornerHst / 2) * n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[main], "Flying geese large squares||one large + four small squares make four geese", n, d.geeseLarge, s.fabricWidth);
    addSquares(reqs[bg], "Flying geese small squares||wings for the inner geese", 4 * n, d.geeseSmall, s.fabricWidth);
    addSquares(reqs[bg], "Flying geese large squares||one large + four small squares make four geese", n, d.geeseLarge, s.fabricWidth);
    addSquares(reqs[acc], "Flying geese small squares||wings for the outer geese", 4 * n, d.geeseSmall, s.fabricWidth);
    addSquares(reqs[main], "Centre diamond squares", n, d.centreCut, s.fabricWidth);
    addSquares(reqs[bg], "Centre setting triangle squares||cut each ONCE diagonally; 2 squares → 4 triangles", c.settingStarters * n, d.settingStarter, s.fabricWidth);
    const f3 = (x: number) => x.toFixed(3);
    notes.push(
      `Dumbbell: each ${s.blockSize}" block is a 6 × 6 grid of ${f3(d.unit)}" finished units, assembled as a 3 × 3 layout of ${f3(2 * d.unit)}" units: four corner units, four side units and one centre diamond.`,
      `Cutting per block — Fabric ${main}: 4 corner squares at ${f3(d.square)}", 6 HST starting squares at ${f3(d.hstStarter)}", 1 flying-geese large square at ${f3(d.geeseLarge)}" and 1 centre square at ${d.centreCut.toFixed(4)}". Fabric ${bg}: 6 HST starting squares at ${f3(d.hstStarter)}", 4 small geese squares at ${f3(d.geeseSmall)}", 1 large geese square at ${f3(d.geeseLarge)}" and 2 setting squares at ${f3(d.settingStarter)}" cut once diagonally. Fabric ${acc}: 4 small geese squares at ${f3(d.geeseSmall)}".`,
      `Corner HSTs (12 per block): pair each Fabric ${main} starter with a Fabric ${bg} starter, draw one diagonal, sew 1/4" on both sides, cut apart and trim to ${f3(d.square)}". Six pairs make 12 HSTs.`,
      `Flying geese, four at a time: lay two small squares on opposite corners of the large square, diagonals lined up; sew 1/4" each side of the line and cut apart. Press, add a small square to the remaining corner of each piece, sew, cut and press. Trim each goose to ${f3(2 * d.unit + 0.5)}" × ${f3(d.square)}". Use Fabric ${main} large + Fabric ${bg} small for the 4 inner geese, and Fabric ${bg} large + Fabric ${acc} small for the 4 outer geese.`,
      `Centre: the diamond's finished side is ${d.centreFinished.toFixed(4)}"; cut it at the decimal size above rather than rounding. Sew Fabric ${bg} triangles to two opposite sides, press out, then the other two. Trim to ${f3(d.unitUnfinished)}", leaving 1/4" beyond each point.`,
      `Corner units: row 1 — Fabric ${main} square, then an HST with its Fabric ${main} triangle at the lower-left; row 2 — HST with Fabric ${main} at the upper-right, HST with Fabric ${main} at the upper-left. All four ${main} triangles meet at the unit's centre. Make four, turning each so its solid square sits at a block corner.`,
      `Side units: sew an outer goose (Fabric ${bg} body, Fabric ${acc} wings) to an inner goose (Fabric ${main} body); both point to the block centre and the outer goose sits on the block edge. Make four.`,
      `Assemble three rows: corner – side – corner; side – centre – side; corner – side – corner. Press rows in alternate directions so seams nest, pin at the goose and diamond points, then join rows. The block measures ${f3(s.blockSize + SEAM)}" unfinished. Straight seams only — no Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${f3(sashWidth + SEAM)}" × ${f3(s.blockSize + SEAM)}" and ${intersections} intersection squares at ${f3(sashWidth + SEAM)}". Join blocks into rows with vertical strips, sew full-width sashing rows between block rows, then add the optional border last.`);
    } else notes.push("Join Dumbbell blocks edge to edge. Add the optional outer border last.");
  } else if (s.pattern === "eight-hands-around") {
    const d = eightHandsDimensions(s.blockSize), c = EIGHT_HANDS_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Eight Hands Around section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const outer = fabric("outer"), bg = fabric("background"), inner = fabric("inner"), center = fabric("center");
    addSquares(reqs[outer], "Corner HST starting squares||two matched squares make two HSTs", c.cornerHsts / 2 * n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "Corner HST starting squares||two matched squares make two HSTs", c.cornerHsts / 2 * n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "Outer geese large squares||one large + four small squares make four geese", c.outerGeese / 4 * n, d.outerLarge, s.fabricWidth);
    addSquares(reqs[outer], "Outer geese wing squares||four small squares per large square", c.outerGeese * n, d.outerSmall, s.fabricWidth);
    addSquares(reqs[bg], "Inner geese large squares||one large + four small squares make four geese", c.innerGeese / 4 * n, d.innerLarge, s.fabricWidth);
    addSquares(reqs[inner], "Inner geese wing squares||four small squares per large square", c.innerGeese * n, d.innerSmall, s.fabricWidth);
    addSquares(reqs[bg], "Small background squares", c.smallSquares * n, d.smallSquare, s.fabricWidth);
    addSquares(reqs[center], "Whole centre squares", c.centers * n, d.center, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Eight Hands Around: an 8 × 8 draft with ${d.u.toFixed(4)}" finished small cells. Assemble 2 + 4 + 2 cell bands: four large corner HSTs, four large inward-pointing flying geese and a central nine-patch with four small background squares, four small inward-pointing geese and one whole centre. No narrow strips, curved seams, Y-seams or templates.`,
      `Cutting per block: Fabric ${outer} — 2 corner HST starters at ${d.hstStarter.toFixed(3)}" and 4 outer wing squares at ${d.outerSmall.toFixed(3)}". Fabric ${bg} — 2 corner HST starters at ${d.hstStarter.toFixed(3)}", 1 outer geese large square at ${d.outerLarge.toFixed(3)}", 1 inner geese large square at ${d.innerLarge.toFixed(3)}", and 4 small squares at ${exact(d.smallSquare)}. Fabric ${inner} — 4 inner wing squares at ${d.innerSmall.toFixed(3)}". Fabric ${center} — 1 whole centre square at ${exact(d.center)}.`,
      `Cut plain squares at the exact decimal size; the nearby ruler mark is only a guide if between marks. Starters are deliberately oversized and rounded up for trimming. Final unit sizes are not rounded: rounding each small cell changes the block size. Make and measure one test block before chain-piecing.`,
      `Corner HSTs: pair each Fabric ${outer} starter with Fabric ${bg}, right sides together. Draw a diagonal; sew an accurate 1/4" on both sides, cut on the line and press open gently without stretching bias edges. Two pairs make four HSTs. Trim to ${exact(d.corner)} square with the seam corner to corner. Place Fabric ${outer} at the outer right-angle corner of each block corner; the background half faces the centre.`,
      `Flying geese, four at a time: use the Fabric ${bg} outer large square with four Fabric ${outer} wing squares; repeat with the Fabric ${bg} inner large square and four Fabric ${inner} wing squares. For each set draw a diagonal on all four small squares. Place two small squares on opposite corners of the large square, RST, with drawn lines aligned and overlapping in the middle. Sew 1/4" either side, cut on the line and press wings outward. Place one remaining small square on the unsewn corner of each half, sew both sides, cut and press outward again. Each set makes four geese; do not split the continuous background body into HSTs.`,
      `Trim the four outer geese to ${exact(d.outerWidth)} × ${exact(d.outerHeight)}, and four inner geese to ${exact(d.innerWidth)} × ${exact(d.innerHeight)}. Centre each background triangle, keep 1/4" beyond its apex and align the diagonal seams with the two opposite raw corners. Do not trim away the point allowance or stretch a unit to fit.`,
      `Central nine-patch: top row — small background square, small goose pointing down, small background square. Middle row — small goose pointing right, whole centre square, small goose pointing left. Bottom row — small background square, small goose pointing up, small background square. The background goose bodies point toward the centre; the Fabric ${inner} wings frame it. Sew each row with 1/4" seams, press row joins open, pin matching seams and join rows. The central unit measures ${exact(d.middle)} square unfinished.`,
      `Outer assembly: top band — top-left HST, large goose pointing down, top-right HST. Middle band — large goose pointing right, central nine-patch, large goose pointing left. Bottom band — bottom-left HST, large goose pointing up, bottom-right HST. Sew units within bands, press joins open to reduce bulk, then pin intersections and join the bands. Check ${exact(d.unfinished)} square unfinished (${s.blockSize}" finished). All background triangle bodies point inward; compare with the diagram before joining.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips; piece full-width sashing rows using horizontal strips and intersections. Sashing sits only between blocks. Add the optional border last.`);
    } else notes.push("Join Eight Hands Around blocks edge to edge, with the reference orientation. Add the optional border last.");
  } else if (s.pattern === "wedding-rings") {
    const unit = s.blockSize / 5, square = unit + SEAM;
    // Round starters UP to an eighth, never the final unit's trim target.
    const starter = Math.ceil((unit + HST_EXTRA) * 8 - 1e-9) / 8;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Wedding Rings section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const ring = fabric("ring"), field = fabric("field"), accent = fabric("accent");
    const c = weddingCounts();
    const squares = new Map<FabricKey, number>(), starters = new Map<FabricKey, number>();
    for (const [f, count] of [[ring, c.ringSquares], [field, c.fieldSquares]] as const)
      squares.set(f, (squares.get(f) ?? 0) + count * blockCount);
    for (const [f, count] of [[ring, (c.fieldHst + c.accentHst) / 2], [field, c.fieldHst / 2], [accent, c.accentHst / 2]] as const)
      starters.set(f, (starters.get(f) ?? 0) + count * blockCount);
    for (const [f, count] of squares) addSquares(reqs[f], "Plain squares", count, square, s.fabricWidth);
    for (const [f, count] of starters) addSquares(reqs[f], "HST starting squares||pair, sew both sides of diagonal, cut and trim; two units per pair", count, starter, s.fabricWidth);
    const mark = rulerMark(square);
    const cut = `${square.toFixed(4)}" (${mark.relation} ${mark.label} ruler mark)`;
    notes.push(
      `Wedding Rings: each ${s.blockSize}" block is a 5 × 5 grid of ${unit.toFixed(4)}" finished units: 5 Fabric ${ring} squares, 4 Fabric ${field} squares, 8 Fabric ${ring}/${field} HSTs and 8 Fabric ${ring}/${accent} HSTs. This reference is straight-seam piecing, not curved double-wedding-ring construction.`,
      `Cutting per block: 5 Fabric ${ring} and 4 Fabric ${field} plain squares at ${cut}. HST starting squares: 8 Fabric ${ring}, 4 Fabric ${field}, 4 Fabric ${accent}, all at ${starter.toFixed(3)}". Starters are rounded up to the next 1/8" for trimming; plain squares and final trim targets retain the exact size. The ruler mark is approximate if the exact cut falls between marks; do not round individual units and expect the same finished block size.`,
      `Make HSTs two at a time: pair 4 Fabric ${ring} starters with 4 Fabric ${field} starters, and 4 Fabric ${ring} starters with 4 Fabric ${accent} starters. Place each pair right sides together, draw one diagonal, sew an accurate 1/4" on both sides, cut on the line and gently press open without stretching the bias. Trim each of the 16 HSTs to ${cut}, with the diagonal seam corner to corner.`,
      ...WEDDING_ROWS.map((row, i) => `Row ${i + 1}, left to right: ${row.map(cell => cell.kind === "square" ? `Fabric ${fabric(cell.role)} square` : `Fabric ${ring}/${fabric(cell.partner)} HST (Fabric ${ring} at ${cell.ringCorner})`).join("; ")}.`),
      `Check all triangle orientations against the block diagram before joining. Sew five units into each row with accurate 1/4" seams. Each row measures ${(s.blockSize + SEAM).toFixed(4)}" × ${square.toFixed(4)}" unfinished. Press row seams open to reduce bulk at HST joins, pin matching intersections and join the five rows. Press gently; the block measures ${(s.blockSize + SEAM).toFixed(4)}" unfinished, ${s.blockSize}" finished. No curved seams, Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${(sashWidth + SEAM).toFixed(3)}" × ${(s.blockSize + SEAM).toFixed(3)}" (${vertical} vertical, ${horizontal} horizontal) and ${intersections} same-fabric intersection squares at ${(sashWidth + SEAM).toFixed(3)}". Join block rows with vertical strips; assemble full-width sashing rows with intersection squares between their horizontal strips. Join rows, then add the optional border last.`);
    } else notes.push("Join Wedding Rings blocks edge to edge, all facing the same way. Add the optional outer border last.");
  } else if (s.pattern === "fools-square") {
    // 5×5 grid sewn in five rows: 13 plain squares and 12 HSTs made two at a time.
    const unit = s.blockSize / 5;
    const sq = unit + SEAM, hstCut = unit + HST_EXTRA;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Fool's Square section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), pts = fabric("points"), cross = fabric("cross"), acc = fabric("accent");
    const c = foolsCounts();
    const squares = new Map<FabricKey, number>();
    for (const [f, n] of [[bg, c.backgroundSquares], [pts, c.pointSquares], [cross, c.crossSquares], [acc, c.accentSquares]] as const)
      squares.set(f, (squares.get(f) ?? 0) + n * blockCount);
    for (const [f, n] of squares) addSquares(reqs[f], "Plain squares", n, sq, s.fabricWidth);
    const starters = new Map<FabricKey, number>();
    for (const [f, n] of [[bg, c.pointHst / 2], [pts, c.pointHst / 2], [bg, c.accentHst / 2], [acc, c.accentHst / 2]] as const)
      starters.set(f, (starters.get(f) ?? 0) + n * blockCount);
    for (const [f, n] of starters) addSquares(reqs[f], "HST starting squares||two matched starter squares make two HST units", n, hstCut, s.fabricWidth);
    const sq3 = sq.toFixed(3), h3 = hstCut.toFixed(3);
    notes.push(
      `Fool's Square: each block is a 5 × 5 grid of ${unit.toFixed(3)}" finished units — a Fabric ${acc} centre framed by four Fabric ${cross} cross squares, four Fabric ${pts} inner corner squares, eight Fabric ${pts}/${bg} star-point HSTs and four Fabric ${acc}/${bg} corner HSTs.`,
      `Cutting per block (all squares ${sq3}"): 4 Fabric ${bg}, 4 Fabric ${pts}, 4 Fabric ${cross} and 1 Fabric ${acc}. HST starting squares at ${h3}": 6 Fabric ${bg} (4 for star points, 2 for corners), 4 Fabric ${pts} and 2 Fabric ${acc}.`,
      `Make HSTs two at a time: pair a Fabric ${bg} starter with a Fabric ${pts} starter (4 pairs → 8 star-point HSTs) or with a Fabric ${acc} starter (2 pairs → 4 corner HSTs). Draw one diagonal, sew 1/4" on both sides, cut on the line, press toward the darker fabric and trim each HST to ${sq3}".`,
      `Lay out five rows (each star-point triangle touches the neighbouring inner corner square; each corner tip points to the block corner): row 1 — corner HST, star-point HST, Fabric ${bg} square, star-point HST, corner HST; row 2 — star-point HST, Fabric ${pts} square, Fabric ${cross} square, Fabric ${pts} square, star-point HST; row 3 — Fabric ${bg}, Fabric ${cross}, Fabric ${acc} centre, Fabric ${cross}, Fabric ${bg}; rows 4 and 5 mirror rows 2 and 1.`,
      `Sew each row, pressing alternate rows in opposite directions so seams nest, then join the five rows. Check the block measures ${(s.blockSize + SEAM).toFixed(3)}" unfinished and ${s.blockSize}" finished. Straight seams only — no Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${(sashWidth + SEAM).toFixed(3)}" × ${(s.blockSize + SEAM).toFixed(3)}" and ${intersections} intersection squares at ${(sashWidth + SEAM).toFixed(3)}". Join blocks into rows with vertical strips, sew full-width sashing rows between block rows, then add the optional border last.`);
    } else notes.push("Join Fool's Square blocks edge to edge. Add the optional outer border last.");
  } else if (s.pattern === "hovering-hawks") {
    const d = hoveringHawksDimensions(s.blockSize), c = HOVERING_HAWKS_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Hovering Hawks section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), hawks = fabric("hawks"), accent = fabric("accent");
    addSquares(reqs[bg], "Background plain squares", c.backgroundSquares*n, d.unitTrim, s.fabricWidth);
    addSquares(reqs[bg], "Background HST starter squares||three hawk pairs and two accent pairs per block", c.backgroundStarters*n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[hawks], "Hawk HST starter squares||three two-at-a-time pairs per block", c.hawkStarters*n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[accent], "Accent HST starter squares||two two-at-a-time pairs per block", c.accentStarters*n, d.hstStarter, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Hovering Hawks: a 4 × 4 grid of ${exact(d.unit)} finished units. Each block has six whole Fabric ${bg} squares, six Fabric ${hawks}/${bg} HSTs and four Fabric ${accent}/${bg} HSTs. The pale lines in the reference are construction seams, not extra fabric strips.`,
      `Cutting per block: Fabric ${bg} — 6 plain squares at ${exact(d.unitTrim)} and 5 HST starters at ${d.hstStarter.toFixed(3)}"; Fabric ${hawks} — 3 HST starters at ${d.hstStarter.toFixed(3)}"; Fabric ${accent} — 2 HST starters at ${d.hstStarter.toFixed(3)}". Starter counts are squares, not finished HST counts. Plain cuts and final trim targets are exact; nearby ruler marks are guides, not permission to round down. Starters are oversized and rounded UP to an eighth for trimming. Make one test block before chain-piecing.`,
      `Make ten HSTs two at a time: pair the three Fabric ${hawks} starters with three Fabric ${bg} starters (three pairs yield six hawk HSTs), then pair the two Fabric ${accent} starters with the remaining two Fabric ${bg} starters (two pairs yield four accent HSTs). Place each pair right sides together, draw one diagonal, sew 1/4" on both sides and cut on the drawn line. Open and press gently toward the darker fabric or open to reduce bulk; avoid stretching the bias edges. Trim all ten HSTs to ${exact(d.unitTrim)} UNFINISHED square with the diagonal seam exactly corner to corner.`,
      ...[0,1,2,3].map(row => `Hovering Hawks row ${row+1}, left to right: ` + HOVERING_HAWKS_CELLS.filter(cell => cell.row === row).map(cell => cell.role === "background" ? `whole Fabric ${bg} square` : `HST with Fabric ${fabric(cell.role)} at the ${cell.corner} right-angle corner and Fabric ${bg} opposite; diagonal seam top-left to bottom-right`).join("; ") + "."),
      `Sew the four units in each row with accurate 1/4" seams, preserving every orientation listed above. Press rows 1 and 3 one direction and rows 2 and 4 the opposite direction, or press open where bulky. Pin intersections, join the four rows and press. Check ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Straight seams only; no Y-seams, templates, extra seams in whole squares or guide-line strips.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Hovering Hawks blocks edge to edge in the selected straight or alternating-turn setting; add the optional border last.");
  } else if (s.pattern === "indian-puzzle") {
    const d = indianPuzzleDimensions(s.blockSize), n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Indian Puzzle section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), bg = fabric("background"), accent = fabric("accent");
    for (const f of [bg, accent]) {
      addSquares(reqs[f], "Corner plain squares", 4*n, d.smallCut, s.fabricWidth);
      addSquares(reqs[f], "Corner HST starter squares||four background/accent pairs make eight HSTs per block", 4*n, d.hstStarter, s.fabricWidth);
    }
    for (const f of [bg, dark]) {
      addSquares(reqs[f], "Flying-geese large squares||one large plus four opposite-fabric small squares makes four geese", n, d.geeseLarge, s.fabricWidth);
      addSquares(reqs[f], "Flying-geese wing squares||four per opposite-fabric large square", 4*n, d.geeseSmall, s.fabricWidth);
    }
    addSquares(reqs[bg], "Whole centre diamond squares||straight-grain squares turned on point", n, d.diamondCut, s.fabricWidth);
    addSquares(reqs[dark], "Centre setting-triangle starter squares||cut each ONCE diagonally; four loose triangles per block", 2*n, d.settingStarter, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Indian Puzzle: a 6 × 6 draft assembled as a 3 × 3 layout of ${exact(d.unit)} finished square units. Four mirrored corner four-patches, four paired-geese side units and one whole centre diamond. Reference white lines are seams, not fabric strips.`,
      `Cutting per block: Fabric ${accent} — 4 plain squares at ${exact(d.smallCut)} and 4 HST starters at ${d.hstStarter.toFixed(3)}". Fabric ${bg} — 4 plain squares at ${exact(d.smallCut)}, 4 HST starters at ${d.hstStarter.toFixed(3)}", 1 geese large square at ${d.geeseLarge.toFixed(3)}", 4 wing squares at ${d.geeseSmall.toFixed(3)}", and 1 whole centre diamond at ${exact(d.diamondCut)}. Fabric ${dark} — 1 geese large square at ${d.geeseLarge.toFixed(3)}", 4 wing squares at ${d.geeseSmall.toFixed(3)}", and 2 centre setting starters at ${d.settingStarter.toFixed(3)}" cut ONCE diagonally for four loose triangles. Starter counts are not finished-unit counts.`,
      `Cut plain squares and the diamond at their exact decimal sizes; nearby ruler marks are guides if between marks. Starters are oversized and rounded UP to an eighth for trimming, but final trim targets are not rounded. Make and measure one test block before chain-piecing. Use accurate 1/4" seams and avoid stretching bias edges.`,
      `Corner HSTs: pair the four Fabric ${accent} starters with the four Fabric ${bg} starters, right sides together. Draw a diagonal, sew 1/4" on both sides and cut on the drawn line. Press gently, then trim eight HSTs to ${exact(d.smallCut)} square with the seam corner to corner.`,
      `Top-left corner: top row — Fabric ${bg} square, HST with Fabric ${accent} at the bottom-left right-angle corner; bottom row — HST with Fabric ${accent} at the top-right right-angle corner, Fabric ${accent} square. Both accent triangles touch the inner accent square. Sew the pairs, press toward the plain squares, nest and join; check ${exact(d.unitTrim)} square unfinished. Make four: mirror left-to-right for top-right, top-to-bottom for bottom-left, and both ways for bottom-right, so each background square is at the outer block corner and each accent square is inward.`,
      `Flying geese, four at a time: use the Fabric ${bg} large square with four Fabric ${dark} wing squares to make four background-bodied geese; reverse fabrics for four dark-bodied geese. Draw diagonals on the small squares. Place two on opposite corners of a large square, right sides together, diagonals aligned and overlapping at the centre. Sew 1/4" each side, cut on the line and press wings outward. Add one remaining small square at the unsewn corner of each half, sew both sides of its line, cut and press. Trim each of the eight geese to ${exact(d.geeseWidth)} wide × ${exact(d.geeseHeight)} high, centring the body triangle and retaining 1/4" beyond its apex; align diagonal seams to the opposite raw corners. Do not split the continuous geese bodies into HSTs.`,
      `Side units: sew a background-bodied goose to a dark-bodied goose along their full-width bases, with the background apex pointing OUTWARD and the dark apex pointing INWARD. Top side: background apex up on the outer row, dark apex down on the inner row. The two bodies share the middle base seam and point away from it. Make four units at ${exact(d.unitTrim)} square unfinished; rotate for right (background right, dark left), bottom (background down, dark up), and left (background left, dark right).`,
      `Centre diamond: cut the Fabric ${dark} setting starters once diagonally. Sew a triangle to each of two opposite sides of the whole Fabric ${bg} diamond, matching midpoints and letting dog ears overhang; press outward gently, then add the remaining two triangles to the other opposite sides. Trim to ${exact(d.unitTrim)} square unfinished, centring the diamond and keeping 1/4" beyond every point. The diamond's exact finished side is ${(d.unit/Math.SQRT2).toFixed(4)}"; never round its cut down or trim off point allowances.`,
      `Assemble three rows: corner – paired geese – corner; paired geese – centre diamond – paired geese; corner – paired geese – corner. Compare every unit with the block diagram. Sew each row, press row joins open where bulky, pin matching seams and points, then join rows. Check ${exact(d.blockTrim)} square unfinished (${s.blockSize}" finished). No Y-seams, templates, curved seams or added guide-line strips.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips; piece full-width horizontal sashing rows with intersections. Sashing is only between blocks; add the optional border last.`);
    } else notes.push("Join Indian Puzzle blocks edge to edge in the reference orientation; add the optional border last.");
  } else if (s.pattern === "pinwheel-parlor") {
    const d = pinwheelParlorDimensions(s.blockSize), c = PINWHEEL_PARLOR_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Pinwheel Parlor section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), bg = fabric("background"), sky = fabric("sky"), acc = fabric("accent"), coral = fabric("coral"), frame = fabric("frame"), pale = fabric("pale");
    const ex = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const st = (v: number) => `${v.toFixed(3)}"`;
    addSquares(reqs[dark], "Whole corner squares", c.darkCornerSquares*n, d.cornerSquare, s.fabricWidth);
    addSquares(reqs[sky], "HST starter squares||pair with background; two HSTs per pair", c.skyHstStarters*n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "HST starter squares||pair with sky; two HSTs per pair", c.backgroundHstStarters*n, d.hstStarter, s.fabricWidth);
    addRails(reqs[bg], "Inner edge bars", c.backgroundBars*n, d.barLength, d.barWidth, s.fabricWidth);
    addRails(reqs[frame], "Outer edge bars", c.frameBars*n, d.barLength, d.barWidth, s.fabricWidth);
    addSquares(reqs[bg], "On-point edge diamond squares", c.backgroundDiamonds*n, d.diamondCut, s.fabricWidth);
    addSquares(reqs[pale], "On-point corner diamond squares", c.paleDiamonds*n, d.diamondCut, s.fabricWidth);
    addSquares(reqs[acc], "Setting triangle squares||cut once diagonally; corner-diamond triangles", c.accentSettingSquares*n, d.settingSquare, s.fabricWidth);
    addSquares(reqs[coral], "Setting triangle squares||cut once diagonally; edge-diamond triangles", c.coralSettingSquares*n, d.settingSquare, s.fabricWidth);
    for (const f of [dark, sky, acc, pale]) addSquares(reqs[f], "Pinwheel quarter-triangle squares||cut twice diagonally; four quarters, one per centre unit", c.qstSquaresPerFabric*n, d.qstSquare, s.fabricWidth);
    notes.push(
      `Pinwheel Parlor: drafted on a 6 × 6 grid (${ex(d.cell)} finished squares); the outer and inner edge bars are half a square wide (${ex(d.u)} finished). Nine ${ex(d.macro)} finished units in three rows: four corner units, four edge units and one pinwheel centre. Every small unit finishes ${ex(d.cell)} and trims to ${ex(d.cellTrim)} unfinished. Fabric ${acc} (corner-diamond triangles) and Fabric ${coral} (edge-diamond triangles) are separate roles.`,
      `Cutting per block: Fabric ${dark}: 4 corner squares at ${ex(d.cornerSquare)} and 1 square at ${st(d.qstSquare)} cut twice diagonally. Fabric ${sky}: 4 HST starters at ${st(d.hstStarter)} and 1 square at ${st(d.qstSquare)} cut twice diagonally. Fabric ${bg}: 4 HST starters at ${st(d.hstStarter)}, 4 bars at ${ex(d.barWidth)} × ${ex(d.barLength)} and 8 diamond squares at ${ex(d.diamondCut)}. Fabric ${acc}: 8 squares at ${st(d.settingSquare)} cut once diagonally (16 triangles) and 1 square at ${st(d.qstSquare)} cut twice diagonally. Fabric ${coral}: 16 squares at ${st(d.settingSquare)} cut once diagonally (32 triangles). Fabric ${frame}: 4 bars at ${ex(d.barWidth)} × ${ex(d.barLength)}. Fabric ${pale}: 4 diamond squares at ${ex(d.diamondCut)} and 1 square at ${st(d.qstSquare)} cut twice diagonally. Starters and triangle squares are rounded UP to an eighth so units can be trimmed; diamond cuts and trim sizes are exact — ruler marks are guides, never permission to round down. Make one test block first.`,
      `HSTs (8): pair each Fabric ${sky} starter with a Fabric ${bg} starter, draw one diagonal, sew 1/4" on both sides, cut on the line and press. Four pairs make exactly eight. Trim each to ${ex(d.cellTrim)} with the seam corner to corner.`,
      `Square-in-a-square units: sew Fabric ${acc} triangles to opposite sides of a Fabric ${pale} diamond, press, then add the other two sides (4 corner units). Make 8 edge units the same way with Fabric ${bg} diamonds and Fabric ${coral} triangles. Trim each to ${ex(d.cellTrim)}, keeping 1/4" beyond every diamond point, centred.`,
      `Pinwheel centre (4 quarter-square units): for each unit sew one Fabric ${pale} quarter to one Fabric ${acc} quarter, and one Fabric ${sky} quarter to one Fabric ${dark} quarter, then join the halves matching the centre point. Trim to ${ex(d.cellTrim)}. Lay out the top-left unit with ${pale} at the top, ${acc} at the right, ${dark} at the bottom and ${sky} at the left; turn the other three a quarter-turn each clockwise around the block centre so the ${acc} and ${dark} blades spin and the outer edges alternate ${pale} and ${sky}. Sew as a four-patch, nesting seams.`,
      `Corner units (4): sew a two-by-two of whole Fabric ${dark} square (outer corner), two HSTs and one corner square-in-a-square (toward the block centre). Each HST has its Fabric ${sky} half touching the dark square and the block's outside edge, and its Fabric ${bg} half facing the centre, so the background halves form one large triangle aimed inward. Mirror this for each corner.`,
      `Edge units (4): sew a Fabric ${frame} bar to a Fabric ${bg} bar along the long edge (a strip set is fine); join two edge square-in-a-squares side by side; sew the bar pair to them with Fabric ${frame} on the block's outside edge and Fabric ${bg} touching the diamonds. Each unit measures ${ex(d.macroTrim)} unfinished.`,
      `Block: row 1 = corner / top edge / corner; row 2 = left edge / pinwheel centre / right edge (edge units turned so the ${frame} bar is on the outside); row 3 = corner / bottom edge / corner. Pin intersections, press rows in alternating directions, join rows. Check ${ex(d.blockTrim)} square unfinished (${s.blockSize}" finished). Straight seams only; no Y-seams.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${ex(sashWidth+SEAM)} × ${ex(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${ex(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last.`);
    } else notes.push("Join Pinwheel Parlor blocks edge to edge, all in the same orientation; add the optional border last.");
  } else if (s.pattern === "union-square") {
    const d = unionSquareDimensions(s.blockSize), c = UNION_SQUARE_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Union Square section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), main = fabric("main"), accent = fabric("accent"), outer = fabric("outer");
    // Pool identical cuts by actual assigned fabric, preserving the use breakdown.
    const groups = new Map<string, { fabric: FabricKey; label: string; size: number; count: number; uses: string[] }>();
    const add = (f: FabricKey, label: string, count: number, size: number, use: string) => {
      const key = `${f}:${size}`;
      const e = groups.get(key) ?? { fabric: f, label, size, count: 0, uses: [] };
      e.count += count*n; e.uses.push(`${count} per block: ${use}`); groups.set(key,e);
    };
    add(bg,"Small corner squares",c.backgroundSquares,d.smallCut,"inner background squares");
    add(main,"Small corner squares",c.mainSquares,d.smallCut,"outer corner accents");
    add(main,"Whole centre squares",c.centreSquares,d.unitTrim,"uncut centre square");
    add(bg,"Corner HST starter squares",c.backgroundHstStarters,d.hstStarter,`pair with Fabric ${main}`);
    add(main,"Corner HST starter squares",c.mainHstStarters,d.hstStarter,`pair with Fabric ${bg}`);
    add(bg,"Side QST starter squares",c.backgroundQstStarters,d.qstStarter,`one paired with Fabric ${accent}, one with Fabric ${outer}`);
    add(accent,"Side QST starter squares",c.accentQstStarters,d.qstStarter,`pair with Fabric ${bg}`);
    add(outer,"Side QST starter squares",c.outerQstStarters,d.qstStarter,`pair with Fabric ${bg}`);
    for (const e of groups.values()) addSquares(reqs[e.fabric],`${e.label}||${e.uses.join("; ")}`,e.count,e.size,s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Union Square: a 3 × 3 macro layout on a 6 × 6 grid. Small units finish at ${exact(d.small)}; macro units finish at ${exact(d.unit)}. Four corner four-patches, four hourglass QST sides and one whole Fabric ${main} centre. Reference pale lines are seams, not extra strips.`,
      `Cutting per block: Fabric ${bg} — 4 small squares at ${exact(d.smallCut)}, 4 corner HST starter squares at ${d.hstStarter.toFixed(3)}", and 2 side QST starter squares at ${d.qstStarter.toFixed(3)}"; Fabric ${main} — 4 small squares at ${exact(d.smallCut)}, 4 corner HST starters at ${d.hstStarter.toFixed(3)}", and 1 whole centre square at ${exact(d.unitTrim)}; Fabric ${accent} and Fabric ${outer} — 1 side QST starter square each at ${d.qstStarter.toFixed(3)}". Starter counts are cut squares, not finished units. Oversized starters round UP to an eighth; plain cuts and trim targets are exact, not rounded down to ruler marks. Allowance for trimming is intentional. Make a test block before chain-piecing.`,
      `Corner HSTs (8 per block): pair each of the 4 Fabric ${bg} HST starters with a Fabric ${main} HST starter right sides together. Mark one diagonal, sew 1/4" on both sides, cut on the marked line, open and press toward Fabric ${main}. Four pairs yield eight HSTs. Trim to ${exact(d.smallCut)} square UNFINISHED, keeping the seam corner to corner.`,
      `Side QSTs, stage 1: pair ONE Fabric ${bg} QST starter with ONE Fabric ${accent} QST starter and the other Fabric ${bg} starter with ONE Fabric ${outer} starter. Mark one diagonal on each pair, sew 1/4" either side, cut on the line and press toward the non-background fabric. This makes TWO ${bg}/${accent} intermediate HSTs and TWO ${bg}/${outer} intermediate HSTs. Trim all four to ${exact(d.qstIntermediate)} square with diagonal seams corner to corner.`,
      `Side QSTs, stage 2: put one ${bg}/${accent} intermediate HST right sides together with one ${bg}/${outer} intermediate HST. Align their diagonal seams and rotate one so the Fabric ${bg} halves lie on opposite sides of that seam; nest and pin. Mark the OTHER diagonal (perpendicular to the first seam), sew 1/4" on both sides and cut on that marked line. Repeat with the remaining intermediates. Two second-stage pairs yield exactly FOUR hourglass QST units, not eight; each has two opposite Fabric ${bg} triangles and opposite Fabric ${accent}/${outer} triangles. Press the final seams open to reduce bulk, without stretching bias. Trim each to ${exact(d.unitTrim)} square UNFINISHED, centring the four-triangle intersection and aligning both diagonal seams with the corners.`,
      `Corner four-patches: top-left, row 1 = Fabric ${main} square / HST with Fabric ${main} in the top-right half; row 2 = HST with Fabric ${main} in the bottom-left half / Fabric ${bg} square. Sew each pair, press the pair seams in opposite directions, nest and join. Make four units; rotate this unit 90° clockwise for top-right, 180° for bottom-right, and 270° for bottom-left. The whole Fabric ${main} square always sits at the block's outer corner; the Fabric ${bg} square is nearest the centre. Each corner trims/checks at ${exact(d.unitTrim)} square UNFINISHED.`,
      `Orient the four QST units: Fabric ${accent} always points inward, touching the centre square along its full base; Fabric ${outer} lies along the block perimeter; Fabric ${bg} forms both flanks. Top side = ${outer} top / ${accent} bottom; right side = ${outer} right / ${accent} left; bottom side = ${outer} bottom / ${accent} top; left side = ${outer} left / ${accent} right.`,
      `Union Square row 1: top-left corner / top QST / top-right corner. Row 2: left QST / whole Fabric ${main} centre / right QST. Row 3: bottom-left corner / bottom QST / bottom-right corner. Sew the three units in each row with accurate 1/4" seams; press rows 1 and 3 toward the corners and row 2 toward the centre so seams nest. Pin intersections and preserve 1/4" beyond triangle points, join rows and press open. Check ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Straight seams only; no Y-seams or templates.`,
      `Union Square block setting — straight set: keep every block facing the same way as the block diagram. The block has fourfold rotational symmetry, so a quarter turn does not create a different patchwork layout.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips; piece horizontal sashing rows with intersections. No outer sashing frame. Add the optional border last.`);
    } else notes.push("Join Union Square blocks edge to edge in straight set, all facing the same way; add the optional border last.");
  } else if (s.pattern === "string-block") {
    const d = stringBlockDimensions(s.blockSize), n = blockCount, w = d.w;
    const section = (id: string) => {
      const found = pattern.sections.find(sec => sec.id === id);
      if (!found) throw new Error(`Missing String section: ${id}`);
      return found;
    };
    const fabric = (id: string): FabricKey => s.assignments[id] ?? section(id).defaultFabric;
    const f = (role: StringRole) => fabric(role);
    const [fA, fB, fC, fD, fE, fF, fG, fH, fI] = STRING_ROLES.map(f);
    const friendly = stringBlockRulerFriendly(s.blockSize);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const plain = (v: number) => `${+v.toFixed(4)}"`;
    /** Distances drawn on the foundation: a ruler fraction on whole-inch blocks, the decimal otherwise. */
    const mark = (v: number) => friendly ? rulerMark(v).label : plain(v);
    const usable = usableFabricWidth(s.fabricWidth);
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    const blockFabrics = [...new Set(STRING_ROLES.map(f))];
    const lengthwise: string[] = [];
    const spare: string[] = [];
    for (const fab of blockFabrics) {
      const req = reqs[fab];
      // Corner triangles: one square cut once diagonally gives two, pooled per fabric.
      const corners = STRING_CORNER_ROLES.filter(role => f(role) === fab);
      if (corners.length) {
        const triangles = corners.length * n, squares = stringCornerSquares(triangles);
        if (triangles % 2) spare.push(fab);
        addSquares(req, `Corner squares||cut once diagonally into ${triangles} ${corners.map(role => section(role).label.toLowerCase()).join(" and ")} triangles${triangles % 2 ? " (one spare)" : ""}`, squares, d.cornerSquare, s.fabricWidth);
      }
      // Strips: same cut width + same fabric pool; mixed lengths pack into shared strips.
      for (const width of [d.wideCut, d.narrowCut]) {
        const roles = STRING_STRIP_ROLES.filter(role => f(role) === fab && d.stripWidth(role) === width);
        const items: { len: number; count: number; label: string }[] = [];
        for (const role of roles) {
          const len = d.stripLength[role], name = `${section(role).label} strips`;
          const item = items.find(it => Math.abs(it.len - len) < 1e-6);
          if (item) { item.count += n; item.label += ` + ${name}`; } else items.push({ len, count: n, label: name });
        }
        // A strip longer than the usable width is cut along the lengthwise grain instead.
        const long = items.filter(it => it.len > usable + 1e-9), across = items.filter(it => it.len <= usable + 1e-9);
        for (const it of long) {
          lengthwise.push(`Fabric ${fab} ${it.label.toLowerCase()} (${plain(it.len)} long)`);
          addRails(req, `${it.label}||cut along the lengthwise grain, parallel to the selvage`, it.count, width, it.len, s.fabricWidth);
        }
        if (across.length === 1) addRails(req, across[0].label, across[0].count, across[0].len, width, s.fabricWidth);
        else if (across.length > 1) addSharedStrips(req, across, width, s.fabricWidth);
      }
    }
    const stripLines = blockFabrics.map(fab => `Fabric ${fab} — ` + reqs[fab].strips.map(g => {
      const parts = g.pieces.map(p => Math.abs(p.w - p.h) < 0.01 ? `${plural(p.count, "square")}` : p.h > usable ? `${plural(p.count, "strip")} ${plain(p.w)} wide` : `${plural(p.count, "piece")} ${plain(p.w)} long`);
      return `${plural(g.count, "strip")} cut ${exact(g.stripWidth)} wide, sub-cut into ${parts.join(" and ")}`;
    }).join("; "));
    const perBlock = STRING_ROLES.map(role => STRING_CORNER_ROLES.includes(role)
      ? `Fabric ${f(role)} — 1 ${section(role).label.toLowerCase()} triangle (half of a ${exact(d.cornerSquare)} square cut once diagonally)`
      : `Fabric ${f(role)} — 1 strip ${exact(d.stripWidth(role))} × ${plain(d.stripLength[role])} for ${role === "wideBand" ? "the wide band" : section(role).label.toLowerCase()}`);
    const cornerSquares = stringCornerSquares(n);
    const stripList = [fB, fC, `${fD} (the wide band)`, fE, fF, fG, fH];
    const cornerLine = fA === fI
      ? `two Fabric ${fA} corner triangles (cut ${stringCornerSquares(2 * n)} squares, once diagonally)`
      : `one Fabric ${fA} and one Fabric ${fI} corner triangle (cut ${cornerSquares} squares of each, once diagonally)`;
    notes.push(
      `String: a foundation-pieced string block. Seven parallel strips and two corner triangles are sewn at 45° across a square foundation, one seam at a time from the centre diagonal outward. The narrow strips finish ${exact(w)} wide (block ÷ 8) and the wide band finishes ${exact(2 * w)}. Every outer edge of this block is on the bias, so it is sewn the experienced quilter's way: on a foundation with drawn lines. The foundation keeps the edges from stretching and the lines keep every strip the same width. One section, all seams parallel; no sub-units, templates or Y-seams. The foundation can be removable paper (assumed below) or a lightweight stay-in muslin or sew-in interfacing.`,
      `9 pieces per block: one strip each of Fabrics ${stripList.slice(0, -1).join(", ")} and ${stripList[stripList.length - 1]}, plus ${cornerLine}. For the quilt: ${7 * n} strips and ${2 * n} corner triangles for ${n} blocks.`,
      `Cutting per block, from the bottom-left corner to the top-right corner: ${perBlock.join(". ")}. Strips are cut 3/4" wider than they finish (3/8" beyond each sewing line) and long enough to overhang the trimmed block by 1/2" at each end; after every seam the allowance is trimmed back to 1/4". Corner squares are the finished corner (${plain(d.cornerLeg)}) + 1 1/4", rounded UP to an eighth. Never cut any piece smaller.`,
      `Strip cutting, as counted in the cutting guide (${plain(usable)} usable fabric width): ${stripLines.join(". ")}. Cut strips across the width of the fabric at the piece's cut width, then sub-cut each strip at the piece's length. Pieces of the same width and fabric share strips.`,
      ...(lengthwise.length ? [`Long strips: ${lengthwise.join("; ")} ${lengthwise.length === 1 ? "is" : "are"} longer than the ${plain(usable)} usable width, so cut ${lengthwise.length === 1 ? "it" : "them"} along the lengthwise grain (parallel to the selvage); the yardage is counted that way.`] : []),
      `Corner triangles: cut each ${exact(d.cornerSquare)} corner square once diagonally into two identical triangles. The two short sides are on the straight grain and become the block's corner edges, which helps keep the corners square; the long side is sewn to the last strip.${spare.length ? ` With ${n} blocks there is one spare Fabric ${spare.join(" and one spare Fabric ")} triangle.` : ""}`,
      `Materials — foundation: ${n} foundation squares at ${exact(d.foundation)} (finished block + 1"), in foundation paper, or lightweight muslin or sew-in interfacing if you prefer a foundation that stays in.${d.foundation > 8.5 ? ` Blocks over 7 1/2" need foundation paper on a roll, taped sheets, or the tiled full-size foundation printout.` : ""} Use the "Download full-size foundation" button below these steps to print the foundation at actual size with every line, fabric letter and sewing order marked.`,
      ...(friendly ? [] : [`Ruler tip: a ${s.blockSize}" block gives ${plain(w)} strips, which fall between eighth-inch ruler lines. Print the full-size foundation, or pick a whole-inch block size such as 8", 10" or 12" to draw every line with your ruler.`]),
      `Foundation step 1 — cut each foundation square at ${exact(d.foundation)}. On it, draw the finished square (${plain(s.blockSize)}) centred, and the trim line 1/4" outside it at ${exact(d.blockTrim)}.`,
      `Foundation step 2 — draw the centre diagonal of the finished square from the top-left corner to the bottom-right corner. This is sewing line 0.`,
      `Foundation step 3 — draw the parallel sewing lines: four on the top-right side of the diagonal, at ${mark(w)}, ${mark(2 * w)}, ${mark(3 * w)} and ${mark(4 * w)} from it, and three on the bottom-left side, at ${mark(2 * w)}, ${mark(3 * w)} and ${mark(4 * w)} (the first space on that side is the wide band, so there is no line at ${mark(w)}). Lay the ruler's ${mark(w)} line on the previous line to draw each new one, and extend every line to the trim line. Check: each line crosses the finished edges about ${rulerMark(d.edgeStep).label} (${plain(d.edgeStep)}) further from the top-left or bottom-right corner than the one before, and the last line on each side cuts off a corner triangle with ${plain(d.cornerLeg)} legs.`,
      `Foundation step 4 — label each zone with its fabric letter, from the bottom-left corner to the top-right corner: ${STRING_ROLES.map(f).join(", ")}. The drawn side is the side you sew on; the fabric goes on the blank side.`,
      `Piecing step 1 — place the Fabric ${fD} wide strip right side up on the blank side, covering the wide-band zone and overlapping line 0 by at least 3/8". Hold the foundation to a light to check, then pin or glue-baste.`,
      `Piecing step 2 — lay the Fabric ${fE} strip on it, right sides together, raw edges matched along line 0. Turn the foundation over and sew on line 0 from the drawn side with a short stitch (1.5 mm, 18–20 per inch), starting and stopping 1/4" beyond the trim line.`,
      `Piecing step 3 — fold the paper back on the next line and trim the seam allowance to 1/4" (an Add-a-Quarter ruler is ideal). Unfold and press Fabric ${fE} open with a dry iron; steam curls paper.`,
      `Piecing step 4 — repeat outward on the top-right side, trimming and pressing after every seam: Fabric ${fF} on the ${mark(w)} line, Fabric ${fG} on the ${mark(2 * w)} line, Fabric ${fH} on the ${mark(3 * w)} line, then the Fabric ${fI} corner triangle on the ${mark(4 * w)} line with its long edge along the line and its right angle pointing into the corner.`,
      `Piecing step 5 — repeat on the bottom-left side: Fabric ${fC} on the ${mark(2 * w)} line beyond the wide band, Fabric ${fB} on the ${mark(3 * w)} line, then the Fabric ${fA} corner triangle on the ${mark(4 * w)} line.`,
      `Piecing step 6 — press, then trim on the trim line. Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
      `Piecing step 7 — stay-stitch a scant 1/8" from the edge all around. Leave the paper in until the rows are joined; it keeps the bias edges from stretching.`,
      `Sewing order on the foundation: 1 = Fabric ${fD} and Fabric ${fE} on line 0; 2–5 = Fabrics ${fF}, ${fG}, ${fH} and the Fabric ${fI} corner up the top-right side; 6–8 = Fabrics ${fC}, ${fB} and the Fabric ${fA} corner down the bottom-left side.`,
      `Mirror check: the block you see from the fabric side is the mirror image of the drawn side. For String a mirror image is the same block turned a quarter turn, so nothing needs reversing; turn the finished block until Fabric ${fI} sits where the layout calls for it.`,
      `Pressing: press each piece open toward the piece just added (outward), as in standard foundation piecing. Press block-to-block and row seams open: several diagonal seams converge at the block corners, and open seams keep the diamond points flat.`,
      `Matching points: strip seams meet each block edge at multiples of ${plain(d.edgeStep)} (about ${rulerMark(d.edgeStep).label}) measured from the block corners. Wherever two neighbouring blocks are mirror images, which happens in every turned layout, these seams meet exactly; pin at each one so the rings and chevrons stay continuous. In the straight set the stripes step at the block edges by design, so only the block corners need matching.`,
      `Paper removal: after the rows are joined, tear the paper away from the corners toward the centre diagonal, holding each seam with a thumbnail as you go.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Sashing separates the rings and chevrons of the turned layouts, so each block reads on its own.`);
    } else notes.push(`Quilt top, edge to edge: lay the blocks out as the layout map shows, join them in rows, then join the rows, pressing these seams open, and add the optional border last.`);
    const layout = pattern.layouts?.includes(s.blockLayout) ? s.blockLayout : "straight";
    if (layout === "straight") notes.push(`Block setting — Straight set: piece every block the same way and set them all facing the same way, with the Fabric ${fI} corner top-right. The stripes run diagonally across the quilt and step at the block edges by design.`);
    turnMap = layoutTurnMap("string-block", layout, blocksAcross, blocksDown);
  } else if (s.pattern === "farmers-daughter") {
    const d = farmersDaughterDimensions(s.blockSize, s.fabricWidth), n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Farmer's Daughter section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), pts = fabric("points"), acc = fabric("accent");
    const merge = farmersDaughterMerge({ background: bg, points: pts, accent: acc });
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const plain = (v: number) => `${+v.toFixed(4)}"`;
    const usable = usableFabricWidth(s.fabricWidth);
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    const sashed = sashWidth > 0;
    const plans = farmersDaughterPlanCounts(blocksAcross, blocksDown, sashed);
    const sets = farmersDaughterStripSets(n, s.blockSize, s.fabricWidth);
    const blockFabrics = [...new Set([acc, pts, bg])];
    const oversize: string[] = [], lengthwise: string[] = [];
    // A merged single square (centre or whole block) too wide for the fabric is counted one per length.
    const addBig = (fab: FabricKey, label: string, count: number, size: number) => {
      if (size > usable + 1e-9) {
        oversize.push(`Fabric ${fab} ${label.toLowerCase()} (${plain(size)} square)`);
        addSquares(reqs[fab], `${label}||cut along the lengthwise grain, one per ${plain(size)} length of fabric`, count, size, s.fabricWidth);
      } else addSquares(reqs[fab], label, count, size, s.fabricWidth);
    };
    // Everything else is cut from strips one width (d.cut) wide. Per fabric, the
    // strip-set strips go in at their exact lengths and the single squares and
    // rectangles fill their remnants (first-fit decreasing, via addSharedStrips).
    type Item = { len: number; count: number; label: string; set?: boolean };
    const pool = new Map<FabricKey, Item[]>();
    const add = (fab: FabricKey, len: number, count: number, label: string, set = false) => {
      if (count <= 0) return;
      const list = pool.get(fab) ?? [];
      pool.set(fab, list);
      const same = set ? undefined : list.find(it => !it.set && Math.abs(it.len - len) < 1e-6);
      if (same) { same.count += count; same.label += ` + ${label}`; } else list.push({ len, count, label, set });
    };
    if (merge === "whole") addBig(bg, "Whole-block squares", n, d.blockTrim);
    else {
      if (merge !== "centre") {
        const setStrips = (plan: typeof sets.set1, name: string, perSet: { background: number; accent: number }) => {
          const full = plan.sets - 1;
          for (const [fab, per] of [[bg, perSet.background], [acc, perSet.accent]] as const) {
            add(fab, plan.fullLength, full * per, `${name} strips`, true);
            add(fab, plan.lastLength, per, full > 0 ? `${name} strips (last set)` : `${name} strips`, true);
          }
        };
        setStrips(sets.set1, "Strip set 1", FARMERS_DAUGHTER_COUNTS.stripsPerSet.set1);
        setStrips(sets.set2, "Strip set 2", FARMERS_DAUGHTER_COUNTS.stripsPerSet.set2);
      } else addBig(bg, "Centre squares", n, d.barLength);
      add(acc, d.cut, FARMERS_DAUGHTER_COUNTS.cornerSquares * n, "Corner squares");
      if (merge === "sideUnit") add(bg, d.barLength, FARMERS_DAUGHTER_COUNTS.sideUnits * n, "Side rectangles");
      else {
        add(pts, d.barLength, FARMERS_DAUGHTER_COUNTS.starPointRectangles * n, "Star-point rectangles");
        add(bg, d.cut, FARMERS_DAUGHTER_COUNTS.flipSquares * n, "Flip-corner squares");
      }
      for (const fab of blockFabrics) {
        const items = pool.get(fab) ?? [];
        const long = items.filter(it => it.len > usable + 1e-9), across = items.filter(it => it.len <= usable + 1e-9);
        for (const it of long) {
          lengthwise.push(`Fabric ${fab} ${it.label.toLowerCase()} (${plain(it.len)} long)`);
          addRails(reqs[fab], `${it.label}||cut along the lengthwise grain, parallel to the selvage`, it.count, d.cut, it.len, s.fabricWidth);
        }
        if (across.length === 1) addRails(reqs[fab], across[0].label, across[0].count, across[0].len, d.cut, s.fabricWidth);
        else if (across.length > 1) addSharedStrips(reqs[fab], across.map(({ len, count, label }) => ({ len, count, label })), d.cut, s.fabricWidth);
      }
    }
    pressPlanMap = farmersDaughterPlanMap(blocksAcross, blocksDown, sashed);
    const stripLines = blockFabrics.filter(fab => reqs[fab].strips.length).map(fab => `Fabric ${fab} — ` + reqs[fab].strips.map(g => {
      const parts = g.pieces.map(p => Math.abs(p.w - p.h) < 0.01 ? plural(p.count, "square") : `${plural(p.count, "piece")} ${plain(Math.max(p.w, p.h))} long`);
      return `${plural(g.count, "strip")} cut ${exact(g.stripWidth)} wide, sub-cut into ${parts.join(" and ")}`;
    }).join("; "));
    const sizeUnit = `${exact(d.cut)} × ${exact(d.barLength)}`;
    if (merge === "whole") {
      notes.push(
        `Farmer's Daughter with Background, Star points and Corners & cross all in Fabric ${bg}: every piece merges, so each block is 1 piece — one plain Fabric ${bg} square cut at ${exact(d.blockTrim)} (${s.blockSize}" finished). There is nothing to piece inside the block. Give at least two of the three roles different fabrics to see the star.`,
        `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}.`,
      );
    } else {
      const countLine = merge === "none"
        ? `25 pieces per block: 4 Fabric ${acc} corner squares, 4 Fabric ${pts} star-point rectangles with 8 Fabric ${bg} flip-corner squares, and a centre nine-patch strip-pieced from Fabric ${bg} and Fabric ${acc} (5 ${bg} and 4 ${acc} squares).${pts === acc ? ` Star points and Corners & cross share Fabric ${acc}: nothing merges, because the star points touch the corner squares only at a point and the cross squares only along part of an edge, but their same-width cuts come from the same strips.` : ""}`
        : merge === "centre"
        ? `17 pieces per block: 4 Fabric ${acc} corner squares, 4 Fabric ${pts} star-point rectangles with 8 Fabric ${bg} flip-corner squares, and 1 Fabric ${bg} centre square. Background and Corners & cross share Fabric ${bg}, so the nine-patch merges into one square and there are no strip sets. The corner squares and flip-corner squares stay separate pieces, because merging them would need set-in seams.`
        : `17 pieces per block: 4 Fabric ${acc} corner squares, 4 plain Fabric ${bg} side rectangles, and a centre nine-patch strip-pieced from Fabric ${bg} and Fabric ${acc} (5 ${bg} and 4 ${acc} squares). Star points and Background share Fabric ${bg}, so each side unit merges into one plain rectangle with no flip corners.`;
      const perBlock = [
        `Fabric ${acc} — 4 corner squares at ${exact(d.cut)}`,
        merge === "sideUnit" ? `Fabric ${bg} — 4 side rectangles at ${sizeUnit}` : `Fabric ${pts} — 4 star-point rectangles at ${sizeUnit}; Fabric ${bg} — 8 flip-corner squares at ${exact(d.cut)}`,
        merge === "centre" ? `Fabric ${bg} — 1 centre square at ${exact(d.barLength)}` : `centre nine-patch — cut in strip sets from ${exact(d.cut)} strips, not as single squares (5 Fabric ${bg} and 4 Fabric ${acc} squares' worth)`,
      ];
      const setLine = (plan: typeof sets.set1, name: string, order: string, perSet: { background: number; accent: number }) => {
        const full = plan.sets - 1;
        const lengths = full > 0
          ? `${plural(full, "full set")} with strips ${plain(plan.fullLength)} long (${sets.setSegments} segments each) and a last set with strips only ${plain(plan.lastLength)} long (${plural(plan.lastSegments, "segment")})`
          : `1 set with strips ${plain(plan.lastLength)} long (${plural(plan.lastSegments, "segment")})`;
        return `${name} (${order}): ${plural(plan.segments, "segment")} from ${plural(plan.sets, "strip set")} — ${lengths}. Each set uses ${plural(perSet.background, `Fabric ${bg} strip`)} and ${plural(perSet.accent, `Fabric ${acc} strip`)}.`;
      };
      notes.push(
        `Farmer's Daughter: a traditional five-patch star drafted on a 5 × 5 grid of ${exact(d.unit)} finished cells, sewn the experienced quilter's way as an uneven nine-patch in three straight-seam rows: four corner squares, four identical star-point side units and one centre. Straight seams only; no templates, Y-seams or partial seams.`,
        countLine,
        `Cutting per block: ${perBlock.join(". ")}. Every size is exact; never round a cut down.${merge === "centre" ? "" : ` Nearly everything comes from one strip width, ${exact(d.cut)}.`}`,
      );
      if (merge !== "centre") notes.push(
        `Strip sets for the nine-patch (cut every strip ${exact(d.cut)} wide; a full ${plain(usable)} strip set gives ${sets.setSegments} segments, keeping 1/2" to square up its end): ${setLine(sets.set1, "Strip set 1", `Fabric ${bg} – ${acc} – ${bg}`, FARMERS_DAUGHTER_COUNTS.stripsPerSet.set1)} ${setLine(sets.set2, "Strip set 2", `Fabric ${acc} – ${bg} – ${acc}`, FARMERS_DAUGHTER_COUNTS.stripsPerSet.set2)} Cut the last set's strips only as long as stated; the rest of each strip goes back into that fabric's ${plain(d.cut)} strips for squares and rectangles, and the cutting guide counts it that way.`,
      );
      notes.push(`Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}. Cut strips across the width of the fabric; cut the strip-set strips first, then sub-cut squares and rectangles from what is left.`);
      if (!farmersDaughterRulerFriendly(s.blockSize)) notes.push(`Ruler tip: a ${s.blockSize}" block gives ${plain(d.cut)} squares, which fall between eighth-inch ruler lines. Block sizes divisible by 5/8", such as 7 1/2", 10", 12 1/2" or 15", cut every piece on an exact eighth-inch line.`);
      if (merge === "centre") notes.push(`Centre: Background and Corners & cross share Fabric ${bg}, so the centre is one plain square cut at ${exact(d.barLength)} UNFINISHED. No strip sets and no nine-patch seams.`);
      else notes.push(
        `Centre nine-patch, step 1 — strip set 1: sew a Fabric ${acc} strip between two Fabric ${bg} strips. Press both seams toward Fabric ${acc}, the centre strip.`,
        `Centre nine-patch, step 2 — strip set 2: sew a Fabric ${bg} strip between two Fabric ${acc} strips. Press both seams toward Fabric ${acc}, the outer strips.`,
        `Centre nine-patch, step 3 — square up one end of each strip set and cross-cut every ${plain(d.cut)}. You need ${2 * n} set-1 segments and ${n} set-2 segments. Each segment measures ${plain(d.cut)} × ${plain(d.barLength)}.`,
        `Centre nine-patch, step 4 — sew a set-1, a set-2 and a set-1 segment together. The seams nest because they are pressed opposite ways. Press the two row seams toward the centre row. Check: ${exact(d.barLength)} UNFINISHED square. Make ${n}.`,
      );
      if (merge === "sideUnit") notes.push(`Side units: Star points and Background share Fabric ${bg}, so each side unit is one plain Fabric ${bg} rectangle, ${sizeUnit} UNFINISHED. Cut ${4 * n}; there are no flip corners to sew.`);
      else notes.push(
        `Star-point side units (make ${4 * n}, chain-pieced), step 1 — draw a diagonal line on the wrong side of each of the ${8 * n} Fabric ${bg} flip-corner squares.`,
        `Star-point side units, step 2 — lay a flip square right sides together on one end of a Fabric ${pts} rectangle, square to the corner. Turn it so the drawn line runs from the corner on the rectangle's OUTER long edge to the inner long edge. Sew on the line. Repeat at the other end. The two lines splay outward like a V, and the Fabric ${bg} triangles end up on the two corners of the INNER edge, the edge that faces the block centre.`,
        `Star-point side units, step 3 — trim 1/4" outside each seam and press toward the corner triangle. Tip: if a dark Fabric ${pts} shadows through Fabric ${bg}, press that seam toward Fabric ${pts} instead. It does not affect any other seam.`,
        `Star-point side units, step 4 — check: ${sizeUnit} UNFINISHED. The Fabric ${pts} piece is one continuous trapezoid; its finished inner edge is exactly ${plain(d.unit)} wide, the same as one nine-patch square.`,
        ...(d.bonusHstTrim >= 1 ? [`Optional bonus half-square triangles (not counted in the yardage; they use no extra fabric): before trimming, sew a second line 1/2" outside the first, toward the corner, then cut between the two lines. Each block gives 8 bonus Fabric ${bg}/${pts} triangle squares, ${8 * n} for the quilt. Trim them to ${plain(d.bonusHstTrim)}.`] : []),
      );
      const centreName = merge === "centre" ? "centre square" : "nine-patch", sideName = merge === "sideUnit" ? "side rectangle" : "side unit";
      const light = merge === "sideUnit" ? "" : ` The side unit's Fabric ${bg} triangles face the block centre, so they sit on the bottom edge of the top row and the top edge of the bottom row.`;
      notes.push(
        `Block assembly, three rows — top and bottom rows: corner square + ${sideName} + corner square.${light} Each measures ${plain(d.blockTrim)} × ${plain(d.cut)} UNFINISHED.`,
        `Block assembly — middle row: left ${sideName} + ${centreName} + right ${sideName}${merge === "sideUnit" ? "" : `, with the Fabric ${bg} triangles touching the ${centreName}`}. It measures ${plain(d.blockTrim)} × ${plain(d.barLength)} UNFINISHED.`,
        ...(merge === "none" ? [`Match points: each flip-triangle diagonal meets the nine-patch at a nine-patch seam, ${plain(d.unit)} (finished) from each end of the side unit. Pin through those points, and stitch just on the seam-allowance side of the point so the star-point tips stay sharp.`]
          : merge === "centre" ? [`Match points: each flip-triangle diagonal ends ${plain(d.unit)} (finished) from each end of the side unit. Stitch just on the seam-allowance side of those points so the star-point tips stay sharp.`] : []),
        `Block assembly — join the three rows, pinning where the corner-square seams cross. Check: block ${exact(d.blockTrim)} UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
      );
      const p1 = FARMERS_DAUGHTER_PRESSING[1], p2 = FARMERS_DAUGHTER_PRESSING[2];
      const planText = (p: typeof p1, num: number) => `Plan ${num}, "${p.name}" — top and bottom rows ${p.outerRows}; middle row ${num === 1 ? p.middleRow : `toward the ${centreName}`}; row-joining seams ${p.rowJoins}; every seam at the block edge points ${p.edge}`;
      if (sashed) notes.push(`Pressing plan — with sashing, press all ${n} blocks the same way. ${planText(p1, 1)}. Inside the block the corner-square seams of the outer rows and the middle row are pressed opposite ways, so they nest when the rows are joined. Press the block-to-sashing seams toward the sashing. Pressing never changes cuts or yardage.`);
      else notes.push(
        `Pressing plan — two plans set as a checkerboard, so every seam that reaches a block edge meets one pressed the other way and nests. ${planText(p1, 1)}. ${planText(p2, 2)}. Inside each plan the corner-square seams of the outer rows and the middle row are pressed opposite ways, so they nest when the rows are joined.`,
        `Pressing plan counts: make ${plural(plans.plan1, "block")} with Plan 1 and ${plural(plans.plan2, "block")} with Plan 2. Plan 1 goes where row + column is even (the top-left block is Plan 1) and Plan 2 where it is odd, as the pressing map shows. Pressing never changes cuts or yardage.`,
      );
    }
    if (oversize.length) notes.push(`Wider than the fabric: ${oversize.join("; ")} ${oversize.length === 1 ? "is" : "are"} larger than the ${plain(usable)} usable width. The yardage counts one square per length of fabric, cut along the lengthwise grain. That needs fabric at least that wide, such as wide backing fabric; with ${s.fabricWidth}" fabric, piece the square from two lengths or choose a smaller block.`);
    if (lengthwise.length) notes.push(`Longer than the fabric is wide: ${lengthwise.join("; ")}. Cut these along the lengthwise grain, parallel to the selvage; the yardage counts them that way.`);
    if (sashed) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Sashing keeps each block separate, so the large Fabric ${acc} squares and long Fabric ${pts} hexagons of the edge-to-edge setting do not form.`);
    } else if (merge === "whole") notes.push(`Quilt top, straight set edge to edge: join the squares in rows, pressing the seams of alternate rows in opposite directions so they nest, then join the rows and add the optional border last.`);
    else notes.push(
      `Quilt top, straight set edge to edge: lay out the Plan 1 and Plan 2 blocks as a checkerboard. Join the blocks in rows, pressing the block-joining seams in alternate directions row by row (row 1 to the right, row 2 to the left, and so on) so they nest where four corner squares meet. Join the rows and press the row seams in one direction. Pin at every corner-square seam and every star-point tip on the block edges. Add the optional border last.`,
      `Edge to edge: wherever four blocks meet, their Fabric ${acc} corner squares join into one larger ${plain(2 * d.unit)} square. The Fabric ${pts} star points of neighbouring blocks join into long hexagons, each running from the middle of one large Fabric ${acc} square to the middle of the next, so the blocks link into a lattice around each nine-patch centre. Sashing would break this up.`,
    );
    notes.push("Block setting — straight set only: Farmer's Daughter looks the same at every quarter turn and in a mirror, so turning blocks would not change the quilt.");
  } else if (s.pattern === "georgia") {
    const d = georgiaDimensions(s.blockSize), c = GEORGIA_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Georgia section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: GeorgiaRole) => fabric(role);
    const bg = f("background"), chev = f("chevrons"), pts = f("points");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const plain = (v: number) => `${+v.toFixed(4)}"`;
    const usable = usableFabricWidth(s.fabricWidth);
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    // Every cut is a square. Same-size squares pool into one cutting line when
    // roles share a fabric; each line goes through addSquares.
    type Kind = "square" | "starter";
    const cutLines: { fab: FabricKey; kind: Kind; size: number; count: number; uses: string[] }[] = [];
    const addCut = (fab: FabricKey, kind: Kind, cutSize: number, perBlock: number, use: string) => {
      if (perBlock <= 0) return;
      let line = cutLines.find(l => l.fab === fab && l.kind === kind);
      if (!line) { line = { fab, kind, size: cutSize, count: 0, uses: [] }; cutLines.push(line); }
      line.count += perBlock * n; line.uses.push(`${perBlock} per block ${use}`);
    };
    addCut(bg, "square", d.unitTrim, c.squares.background, "for the four corners and the four squares around the centre");
    addCut(chev, "square", d.unitTrim, c.squares.chevrons, "for the centre and the eight chevron squares");
    addCut(chev, "starter", d.hstStarter, c.starterSquares.chevrons, `paired with Fabric ${pts}`);
    addCut(pts, "square", d.unitTrim, c.squares.points, "for the middle of each side");
    addCut(pts, "starter", d.hstStarter, c.starterSquares.points, `paired with Fabric ${chev}`);
    const starterHow = `two at a time: draw a diagonal, sew 1/4" each side, cut apart, trim to ${plain(d.unitTrim)}`;
    for (const l of cutLines) addSquares(reqs[l.fab], l.kind === "square" ? `Squares||${l.uses.join("; ")}` : `HST starter squares||${l.uses.join("; ")}; ${starterHow}`, l.count, l.size, s.fabricWidth);
    const stripLines = [...new Set(cutLines.map(l => l.fab))].map(fab => `Fabric ${fab} — ` + cutLines.filter(l => l.fab === fab).map(l => {
      const per = piecesPerStrip(l.size, s.fabricWidth);
      return `${plural(Math.ceil(l.count / per), "strip")} cut ${exact(l.size)} wide, sub-cut into ${l.count} ${l.kind === "square" ? "squares" : "starter squares"} (up to ${per} per strip)`;
    }).join("; "));
    const rowSize = `${exact(d.rowTrim.w)} × ${exact(d.rowTrim.h)}`;
    const hstCells = GEORGIA_CELLS.flatMap((cells, row) => cells.flatMap((cell, col) => cell.kind === "hst" ? [`Row ${row+1}, square ${col+1}: ${describeGeorgiaCell(cell, f).replace("triangle square, ", "")}`] : []));
    const rowPress = [
      `Press toward the centre Fabric ${pts} square: the two outer seams toward Fabric ${chev} (away from the Fabric ${bg} corners), the two inner seams toward Fabric ${pts}.`,
      `Press the two inner seams toward the triangle squares (away from Fabric ${bg}); press the two outer seams open — they are Fabric ${chev} against Fabric ${chev}.`,
      `Press away from the Fabric ${bg} squares: the two outer seams toward the Fabric ${pts} squares, the two inner seams toward the Fabric ${chev} centre.`,
    ];
    notes.push(
      `Georgia: a traditional five-patch drafted on a 5 × 5 grid of ${exact(d.unit)} finished cells — ${c.plainSquares} plain squares and ${c.hsts} half-square triangles (triangle squares) made two at a time, sewn the experienced quilter's way in five rows of five patches. Every patch is ${exact(d.unitTrim)} square UNFINISHED and every square and triangle-square edge is on the straight grain. Straight seams only; no templates, Y-seams or partial seams.`,
      `${c.totalCutPieces} pieces per block: ${c.squares.background} Fabric ${bg} squares, ${c.squares.chevrons} Fabric ${chev} squares, ${c.squares.points} Fabric ${pts} squares and ${c.starterPairs} Fabric ${chev}/${pts} starter pairs for ${c.hsts} triangle squares, with no spares. For the quilt: ${c.plainSquares*n} plain squares and ${c.hsts*n} triangle squares from ${c.starterPairs*n} starter pairs.`,
      `Cutting per block: Fabric ${bg} — ${c.squares.background} squares at ${exact(d.unitTrim)}. Fabric ${chev} — ${c.squares.chevrons} squares at ${exact(d.unitTrim)} and ${c.starterSquares.chevrons} starter squares at ${exact(d.hstStarter)}. Fabric ${pts} — ${c.squares.points} squares at ${exact(d.unitTrim)} and ${c.starterSquares.points} starter squares at ${exact(d.hstStarter)}. Plain squares are cut at their exact size. Starter squares are oversized (finished cell + 1", rounded UP to an eighth) so every triangle square can be trimmed to exactly ${exact(d.unitTrim)}; starter counts are squares, not finished triangle squares. Never round a cut or trim size down.`,
      `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}. Cut strips across the width of the fabric, then sub-cut squares from each strip.`,
      ...(georgiaRulerFriendly(s.blockSize) ? [] : [`Ruler tip: a ${s.blockSize}" block gives ${plain(d.unitTrim)} squares, which fall between eighth-inch ruler lines. Block sizes divisible by 5/8", such as 7 1/2", 10", 12 1/2" or 15", cut every piece on an exact eighth-inch line.`]),
      `Step 1 — mark the starters: on the wrong side of each Fabric ${chev} starter square, draw one diagonal line from corner to corner.`,
      `Step 2 — sew two at a time: place each marked Fabric ${chev} starter right sides together with a Fabric ${pts} starter. Sew a scant 1/4" on both sides of the line, then cut on the line. Each pair gives 2 triangle squares — ${c.hsts} per block from ${c.starterPairs} pairs, ${c.hsts*n} for the quilt from ${c.starterPairs*n} pairs, with no spares. Two at a time keeps all four outer edges of every triangle square on the straight grain, so the rows do not stretch.`,
      `Step 3 — press the triangle squares toward Fabric ${pts} (the points fabric, normally the darker of the two) so it does not shadow through Fabric ${chev}. Press, do not iron back and forth, so the diagonal seam stays straight.`,
      `Step 4 — trim every triangle square to ${exact(d.unitTrim)} UNFINISHED: lay the ruler's 45° line on the seam, trim two sides, rotate the unit and trim the other two. The seam must run exactly corner to corner. Untrimmed, each triangle square measures about ${exact(d.hstStarter - 0.375)}, so there is ${exact(d.hstStarter - 0.375 - d.unitTrim)} to trim away.`,
      `Step 5 — lay out all 25 patches as the diagram shows before sewing anything. Placing the triangle squares — ${hstCells.join(". ")}. All four are the same unit turned a quarter turn into place.`,
      `Check: the Fabric ${pts} half of every triangle square points toward the centre square. If a Fabric ${pts} triangle points to the block corner, turn it before sewing — a triangle square turned the wrong way is the most common mistake on this block.`,
      `Step 6 — sew each row's five patches together with a 1/4" seam. Each row measures ${rowSize} UNFINISHED.`,
      ...GEORGIA_CELLS.map((cells, row) => `Georgia row ${row+1}, left to right: ` + cells.map(cell => describeGeorgiaCell(cell, f)).join("; ") + `. ${rowPress[row === 0 || row === 4 ? 0 : row === 2 ? 2 : 1]}`),
      `Step 7 — join the rows: Row 1 to Row 2, then Rows 3, 4 and 5 in order, pinning at every seam intersection. At the two inner seam lines the row seams alternate direction and nest; at the two outer seam lines an open seam meets a pressed seam, which lies flat with a pin. Press all four row-joining seams open, so no dark seam allowance sits under a Fabric ${bg} square and the triangle-square points stay flat.`,
      `Step 8 — check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished): five ${exact(d.unitTrim)} rows less four 1/2" of seam allowance. Make one test block before chain-piecing all ${n}.`,
      `Points to match and pin: (1) both ends of every triangle-square seam — each diagonal must land exactly in the corner where it meets the neighbouring squares, 1/4" in from the raw edges before joining; (2) the four corners of the centre Fabric ${chev} square; (3) the Fabric ${pts} side squares at the block edge, which pair with the next block's Fabric ${pts} squares to form bars, so their seams must line up across blocks.`,
      `Pressing plan, so seams nest and dark seam allowances never sit under the Fabric ${bg} background: triangle squares toward Fabric ${pts}; Rows 1 and 5 toward the centre Fabric ${pts} square (outer seams toward Fabric ${chev}, inner seams toward Fabric ${pts}); Row 3 away from Fabric ${bg} (outer seams toward Fabric ${pts}, inner seams toward the Fabric ${chev} centre); Rows 2 and 4 inner seams toward the triangle squares and outer seams open; all row joins open.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Step 9 — quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Sashing keeps each block separate, so the large Fabric ${bg} squares and Fabric ${pts} bars of the edge-to-edge setting do not form.`);
    } else notes.push(`Step 9 — quilt top, straight set edge to edge: join the blocks in rows, then join the rows, and add the optional border last. Tip: where four blocks meet, their Fabric ${bg} corner squares join into one large square framed by Fabric ${chev}, and the Fabric ${pts} side squares of neighbouring blocks pair into bars. Pin those four-way intersections and the bar seams first, and press the block-joining seams open to spread the bulk.`);
    notes.push("Block setting — straight set only: Georgia looks the same at every quarter turn and in a mirror, so turning blocks would not change the quilt.");
  } else if (s.pattern === "rattan-diamonds") {
    const d = rattanDiamondsDimensions(s.blockSize), c = RATTAN_DIAMONDS_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Rattan Diamonds section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: RattanDiamondsRole) => fabric(role);
    const centre = f("centre"), dia = f("diamonds"), corner = f("corners"), weave = f("weave");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const size = (w: number, h: number) => `${exact(w)} × ${exact(h)}`;
    const usable = usableFabricWidth(s.fabricWidth);
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    // Every cut is a square. Same-kind, same-size squares pool into one cutting
    // line when roles share a fabric; each line goes through addSquares.
    type Kind = "quarter" | "half" | "centre";
    const KIND = {
      quarter: { label: "Quarter-square triangle squares", how: "cut twice diagonally; 4 quarters each" },
      half: { label: "Half-square triangle squares", how: "cut once diagonally; 2 halves each" },
      centre: { label: "Centre squares", how: "used whole" },
    } as const;
    const cutLines: { fab: FabricKey; kind: Kind; size: number; count: number; uses: string[] }[] = [];
    const addCut = (fab: FabricKey, kind: Kind, cutSize: number, perBlock: number, use: string) => {
      if (perBlock <= 0) return;
      let line = cutLines.find(l => l.fab === fab && l.kind === kind);
      if (!line) { line = { fab, kind, size: cutSize, count: 0, uses: [] }; cutLines.push(line); }
      line.count += perBlock * n; line.uses.push(`${perBlock} per block ${use}`);
    };
    addCut(centre, "quarter", d.quarterSquare, c.quarterSquares.centre, "for the edge units");
    addCut(centre, "centre", d.unitTrim, c.centreSquares, "for the block centre");
    addCut(dia, "quarter", d.quarterSquare, c.quarterSquares.diamonds, "for the corner and edge units");
    addCut(corner, "half", d.halfSquare, c.halfSquares.corners, "for the corner units");
    addCut(weave, "quarter", d.quarterSquare, c.quarterSquares.weave, "for the corner units");
    addCut(weave, "half", d.halfSquare, c.halfSquares.weave, "for the edge units");
    for (const l of cutLines) addSquares(reqs[l.fab], `${KIND[l.kind].label}||${KIND[l.kind].how}; ${l.uses.join(", ")}`, l.count, l.size, s.fabricWidth);
    const stripLines = [...new Set(cutLines.map(l => l.fab))].map(fab => `Fabric ${fab} — ` + cutLines.filter(l => l.fab === fab).map(l => {
      const per = piecesPerStrip(l.size, s.fabricWidth);
      return `${plural(Math.ceil(l.count / per), "strip")} cut ${exact(l.size)} wide, sub-cut into ${l.count} squares (up to ${per} per strip; ${KIND[l.kind].how.split(";")[0]})`;
    }).join("; "));
    const perFabric = new Map<FabricKey, number>();
    for (const role of ["centre", "diamonds", "corners", "weave"] as const) perFabric.set(f(role), (perFabric.get(f(role)) ?? 0) + c.squaresByRole[role]);
    const pieceCount = [...perFabric].map(([fab, k]) => `${k} Fabric ${fab}`).join(", ");
    // Orientation wording comes from the shared geometry, so it follows the drawn block.
    const lay = (unit: "corner" | "edge", turn: number) => {
      const u = rattanDiamondsUnitLayout(unit, turn);
      return `Fabric ${f(u.half.role)} half ${u.half.at}, Fabric ${f(u.quarters[0].role)} quarter on the ${u.quarters[0].at}, Fabric ${f(u.quarters[1].role)} quarter on the ${u.quarters[1].at}`;
    };
    const unitAt = (unit: "corner" | "edge", turn: number) => `${rattanDiamondsUnitLayout(unit, turn).spot} ${unit} unit (${lay(unit, turn)})`;
    const row = size(d.rowTrim.w, d.rowTrim.h);
    notes.push(
      `Rattan Diamonds: drafted on a 6 × 6 grid of ${exact(d.cell)} finished cells and built the way an experienced quilter would — as a nine-patch of ${exact(d.unit)} finished units, each ${exact(d.unitTrim)} square UNFINISHED: 4 corner units and 4 edge units, each a three-triangle unit (one half-square triangle sewn to two quarter-square triangles), around 1 whole Fabric ${centre} centre square. Each Fabric ${corner} corner triangle and the centre square stay in one piece — the grid lines in a drafted diagram are not seams. Straight seams only; no templates, Y-seams or partial seams.`,
      `${c.cutSquares} squares per block (${pieceCount}), cut into ${c.patches} pieces with no spare triangles. They make ${c.cornerUnits} corner units, ${c.edgeUnits} edge units and ${c.centres} centre per block — ${c.cornerUnits*n} corner units, ${c.edgeUnits*n} edge units and ${c.centres*n} ${n === 1 ? "centre" : "centres"} for the quilt.`,
      `Cutting per block: Fabric ${centre} — ${c.centreSquares} centre square at ${exact(d.unitTrim)} (used whole) and ${c.quarterSquares.centre} square at ${exact(d.quarterSquare)} cut twice diagonally (4 quarters). Fabric ${dia} — ${c.quarterSquares.diamonds} squares at ${exact(d.quarterSquare)} cut twice diagonally (8 quarters). Fabric ${corner} — ${c.halfSquares.corners} squares at ${exact(d.halfSquare)} cut once diagonally (4 halves). Fabric ${weave} — ${c.quarterSquares.weave} square at ${exact(d.quarterSquare)} cut twice diagonally (4 quarters) and ${c.halfSquares.weave} squares at ${exact(d.halfSquare)} cut once diagonally (4 halves). Counts are squares, not triangles. The two triangle squares are oversized (finished unit + 1 1/4" for halves and + 1 1/2" for quarters, rounded UP to an eighth) so every unit can be squared up exactly; the centre square is cut at its exact size. Never round a cut or trim size down.`,
      `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}.`,
      `Grain: a half-square triangle (square cut once) has straight grain on its two short sides; a quarter-square triangle (square cut twice) has straight grain on its long side. Built this way, every outer edge of every unit is on the straight grain and every stretchy bias edge is sewn inside the unit — that is why the units are cut like this.`,
      `Mirror-image warning: these units are chiral. If the two quarters swap places you get a mirror-image unit that cannot be turned to fit — the most common mistake on this block. Lay out each unit exactly as described before sewing, and make all four units of each type the same way round. The quick "HST + square" shortcut for three-triangle units is not used here because it always makes one unit plus its mirror image.`,
      `Step 1 — cut the triangles: cut each ${exact(d.quarterSquare)} square twice, on both diagonals (4 quarters each), and each ${exact(d.halfSquare)} square once, on one diagonal (2 halves each). Handle the bias edges gently and do not pull them; starch the squares before cutting if you like.`,
      `Step 2 — quarter pairs (${c.cornerUnits} Fabric ${dia}/${weave} and ${c.edgeUnits} Fabric ${dia}/${centre} per block; ${c.cornerUnits*n} and ${c.edgeUnits*n} for the quilt): for each corner unit, lay a Fabric ${dia} quarter and a Fabric ${weave} quarter as they sit in the top-left corner unit — Fabric ${dia} on the right, Fabric ${weave} on the bottom, long sides outward. Flip Fabric ${dia} onto Fabric ${weave}, right sides together, and sew the short side where they touch, starting at the square (right-angle) corner. For each edge unit, do the same with a Fabric ${dia} quarter and a Fabric ${centre} quarter as they sit in the top edge unit — Fabric ${dia} on the left, Fabric ${centre} on the bottom. Press these seams open (recommended) or toward Fabric ${dia}. Each pair is now one large triangle with straight grain on both short sides.`,
      `Step 3 — add the half triangle: sew each Fabric ${dia}/${weave} triangle to a Fabric ${corner} half along the long side, and each Fabric ${dia}/${centre} triangle to a Fabric ${weave} half. Fold both pieces to find the centre of the long edge and match centres; the half triangle is slightly larger, so its points extend evenly as dog ears at both ends. Sew with the pieced triangle on top so you can see the quarter seam, and do not stretch the bias. Press toward the half triangle (Fabric ${corner} in corner units, Fabric ${weave} in edge units).`,
      `Step 4 — square up every unit to ${exact(d.unitTrim)} UNFINISHED: lay a square ruler with its 45° line on the long seam so that seam runs exactly corner to corner, and with the short quarter seam running exactly into the opposite corner — the two seams cross at the ${exact(d.unitTrim/2)} mark both ways. Trim two sides, rotate the unit, then trim the other two. Check every unit against the layout before moving on: each corner unit reads ${lay("corner", 0)}; each edge unit reads ${lay("edge", 0)}.`,
      `Step 5 — row 1: ${unitAt("corner", 0)} + ${unitAt("edge", 0)} + ${unitAt("corner", 1)}. Every unit is the top-left corner unit or the top edge unit given quarter turns clockwise. Pin the two halves of the Fabric ${dia} diamond where the top-left corner unit meets the edge unit, at the raw edge and at the inner end. Press both seams toward the corner units. The row measures ${row}.`,
      `Step 6 — row 2: ${unitAt("edge", 3)} + Fabric ${centre} centre square + ${unitAt("edge", 1)}. Press both seams toward the centre square. The row measures ${row}.`,
      `Step 7 — row 3: ${unitAt("corner", 3)} + ${unitAt("edge", 2)} + ${unitAt("corner", 2)}. Pin the two halves of the Fabric ${dia} diamond where the edge unit meets the bottom-right corner unit. Press both seams toward the corner units. The row measures ${row}.`,
      `Step 8 — join the rows: Row 1 to Row 2, then Row 3. The vertical seams nest at both joins (rows 1 and 3 are pressed outward, row 2 inward). Pin the nested seams, the four junctions at the corners of the centre square, and the two halves of the Fabric ${dia} diamonds on the right (Row 1 to Row 2) and on the left (Row 2 to Row 3). Press the two long seams open (recommended — three diagonal seams and a four-way junction meet at each inner corner of the centre square) or toward Row 2. Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
      `Points to match and pin: (1) the four inner junctions at the corners of the centre square, where a Fabric ${dia} diamond tip, a Fabric ${centre} quarter tip and the four-way seam all meet; (2) along each seam that crosses a Fabric ${dia} diamond, its two halves, which must line up at the block edge and at the inner junction; (3) the Fabric ${dia} tip at the block edge, which must sit exactly 1/4" in from the raw edge so it is not cut off when blocks are joined.`,
      `Pressing plan, so seams nest: quarter seams open (or toward Fabric ${dia}); long seams toward the half triangle (Fabric ${corner} in corner units, Fabric ${weave} in edge units); rows 1 and 3 toward the corner units; row 2 toward the centre square; row joins open, or toward Row 2.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Step 9 — quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Keep every block the same way up. Sashing keeps each block separate, so the on-point Fabric ${corner} squares of the edge-to-edge setting do not form.`);
    } else notes.push(`Step 9 — quilt top, straight set edge to edge: keep every block the same way up, join the blocks in rows, then join the rows, and add the optional border last. Tip: where four blocks meet, the four Fabric ${corner} corner triangles form one on-point square. Pin those four-way corner intersections first so the square's points stay sharp, and press the block-joining seams open to spread the bulk.`);
    notes.push("Block setting — straight set only: Rattan Diamonds looks the same at every quarter turn, so turning blocks would not change the quilt. Never flip or mirror a block — the diamonds spin one way only.");
  } else if (s.pattern === "kisses-and-rings") {
    const d = kissesAndRingsDimensions(s.blockSize), c = KISSES_AND_RINGS_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Kisses and Rings section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: KissesAndRingsRole) => fabric(role);
    const ring = f("ring"), bg = f("background"), kiss = f("kiss");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const size = (w: number, h: number) => `${exact(w)} × ${exact(h)}`;
    const usable = usableFabricWidth(s.fabricWidth);
    // Collect every cut per fabric, then let the packer pool same-size squares
    // (edge and centre squares are one size, as are all flip squares) when
    // roles share a fabric. Every cut is a square routed through the helpers.
    const cutList = new Map<FabricKey, FlexibleCut[]>();
    const addCut = (fab: FabricKey, cut: FlexibleCut) => { cutList.set(fab, [...(cutList.get(fab) ?? []), cut]); };
    const trimTo = `trim to ${d.unitTrim.toFixed(4)}"`;
    addCut(ring, { label: "Large HST starter squares", detail: `${c.ringStarters} per block paired with Fabric ${bg}; two corner-unit HSTs per pair, ${trimTo}`, count: c.ringStarters*n, w: d.hstStarter, h: d.hstStarter });
    addCut(bg, { label: "Large HST starter squares", detail: `${c.backgroundStarters} per block paired with Fabric ${ring}; two corner-unit HSTs per pair, ${trimTo}`, count: c.backgroundStarters*n, w: d.hstStarter, h: d.hstStarter });
    addCut(bg, { label: "Edge squares", detail: `${c.backgroundEdgeSquares} per block; each becomes an edge unit with two flipped corners`, count: c.backgroundEdgeSquares*n, w: d.unitTrim, h: d.unitTrim });
    addCut(bg, { label: "Corner flip squares", detail: `${c.backgroundFlipSquares} per block; stitch-and-flip on the outer corner of each corner unit`, count: c.backgroundFlipSquares*n, w: d.flipSquare, h: d.flipSquare });
    addCut(kiss, { label: "Centre squares", detail: `${c.kissCentreSquares} per block; used whole`, count: c.kissCentreSquares*n, w: d.unitTrim, h: d.unitTrim });
    addCut(kiss, { label: "Flip squares", detail: `${c.kissFlipSquares} per block; ${c.kissEdgeFlipSquares} for the edge units and ${c.kissCornerFlipSquares} for the inner corner of the corner units`, count: c.kissFlipSquares*n, w: d.flipSquare, h: d.flipSquare });
    // Describe the strip plan from what the packer actually counted.
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    const stripLines: string[] = [];
    for (const [fab, list] of cutList) {
      const before = reqs[fab].strips.length;
      addFlexibleCuts(reqs[fab], list, s.fabricWidth);
      const heights = new Map<number, { strips: number; parts: Map<number, number> }>();
      for (const g of reqs[fab].strips.slice(before)) {
        const key = Math.round(g.stripWidth*1e4)/1e4, entry = heights.get(key) ?? { strips: 0, parts: new Map<number, number>() };
        entry.strips += g.count;
        for (const p of g.pieces) { const w = Math.round(p.w*1e4)/1e4; entry.parts.set(w, (entry.parts.get(w) ?? 0) + p.count); }
        heights.set(key, entry);
      }
      if (!heights.size) throw new Error("Kisses and Rings strip plan is missing a cut");
      stripLines.push(`Fabric ${fab} — ` + [...heights].map(([height, e]) =>
        `${plural(e.strips, "strip")} cut ${exact(height)} wide, sub-cut into ${[...e.parts].map(([w, k]) => `${k} at ${exact(w)}${Math.abs(w-height) < 1e-6 ? " square" : ""} (up to ${Math.max(1, Math.floor(usable/w + 1e-9))} per strip)`).join(" and ")}`).join("; "));
    }
    // Cut pieces per fabric letter, merged when roles share a fabric.
    const perFabric = new Map<FabricKey, number>();
    for (const role of ["ring", "background", "kiss"] as const) perFabric.set(f(role), (perFabric.get(f(role)) ?? 0) + c.cutsByRole[role]);
    const pieceCount = [...perFabric].map(([fab, k]) => `${k} Fabric ${fab}`).join(", ");
    const cornerTurn = `its small Fabric ${bg} corner triangle at the block's outer corner and its Fabric ${kiss} tip toward the block centre`;
    notes.push(
      `Kisses and Rings: drafted on a 6 × 6 grid of ${exact(d.unit)} finished units and built the way an experienced quilter would — as a nine-patch of three kinds of unit, each ${exact(d.unitTrim)} square UNFINISHED: 4 corner units (one large half-square triangle (HST) with two stitch-and-flip corners), 4 edge units (one square with two stitch-and-flip corners) and 1 whole centre square. Every Fabric ${ring} ring band, every Fabric ${bg} edge field and the Fabric ${kiss} centre stays in one piece — the grid lines in a drafted diagram are not seams. Straight seams only; no templates or Y-seams.`,
      `${c.cutPieces} cut pieces per block: ${pieceCount}. They make ${c.largeHsts} large HSTs, ${c.cornerUnits} corner units, ${c.edgeUnits} edge units and ${c.centres} centre per block — ${c.largeHsts*n} large HSTs (${c.hstPairs*n} pairs), ${c.cornerUnits*n} corner units, ${c.edgeUnits*n} edge units and ${c.centres*n} ${n === 1 ? "centre" : "centres"} for the quilt.`,
      `Cutting per block: Fabric ${ring} — ${c.ringStarters} large HST starter squares at ${exact(d.hstStarter)}. Fabric ${bg} — ${c.backgroundStarters} large HST starter squares at ${exact(d.hstStarter)}, ${c.backgroundEdgeSquares} edge squares at ${exact(d.unitTrim)} and ${c.backgroundFlipSquares} corner flip squares at ${exact(d.flipSquare)}. Fabric ${kiss} — ${c.kissCentreSquares} centre square at ${exact(d.unitTrim)} and ${c.kissFlipSquares} flip squares at ${exact(d.flipSquare)} (${c.kissEdgeFlipSquares} for the edge units, ${c.kissCornerFlipSquares} for the corner units). Counts are squares, not finished units. Only the HST starter is oversized (two units + 1", rounded UP to an eighth) so each HST can be trimmed exactly; edge, centre and flip squares are cut at their exact size. Never round a cut or trim size down.`,
      `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}.`,
      `Step 1 — large HSTs (2 Fabric ${ring}/${bg} pairs per block — exactly 4 large HSTs, no spares; ${c.hstPairs*n} pairs for the quilt): draw one diagonal on the wrong side of each Fabric ${bg} starter square, place it right sides together with a Fabric ${ring} starter, sew 1/4" on both sides of the line and cut on the line. Each pair makes 2 HSTs. Press toward Fabric ${bg}. Trim every HST to ${exact(d.unitTrim)} square UNFINISHED with the seam on the ruler's 45° line, running exactly corner to corner.`,
      `Step 2 — corner units (${c.cornerUnits} per block): draw one diagonal on the wrong side of every flip square. Lay a large HST right side up. Place a Fabric ${bg} flip square right sides together on the Fabric ${ring} corner, and a Fabric ${kiss} flip square on the opposite (Fabric ${bg}) corner, raw edges even with the unit's corner. Turn both flip squares so their drawn lines run parallel to the HST seam. Work one corner at a time: sew a thread's width on the corner side of the line, trim 1/4" beyond the stitching and press toward the corner, then add the second flip square. The unit runs corner to corner: small Fabric ${bg} triangle, Fabric ${ring} band, Fabric ${bg} field, Fabric ${kiss} tip. Check that it is still ${exact(d.unitTrim)} square and that the Fabric ${ring} band is an even width all the way across — it is one continuous piece with no seam through it.`,
      `Step 3 — edge units (${c.edgeUnits} per block): place a Fabric ${kiss} flip square right sides together on two neighbouring corners of a Fabric ${bg} edge square — the two corners that will face the centre square. Turn them so the two drawn lines form a V that opens toward the far edge; the flip squares overlap by 1/2" at the middle of the side, so work one corner at a time. Sew a thread's width on the corner side of the line, trim 1/4" beyond the stitching and press toward the corner, then add the second flip square. The two Fabric ${kiss} tips meet exactly 1/4" in from the raw edge at the midpoint of that side, leaving a sharp Fabric ${bg} point. Check the unit at ${exact(d.unitTrim)} square.`,
      `Step 4 — row 1: corner unit + top edge unit (V opening UP, Fabric ${kiss} tips toward the bottom) + corner unit. Turn each corner unit with ${cornerTurn}. Pin where the Fabric ${kiss} tip of each corner unit meets the Fabric ${kiss} tip of the edge unit. Press both seams toward the corner units. The row measures ${size(d.rowTrim.w, d.rowTrim.h)}.`,
      `Step 5 — row 2: left edge unit (Fabric ${kiss} tips toward the right) + Fabric ${kiss} centre square + right edge unit (Fabric ${kiss} tips toward the left). Sew with the edge unit on top so you can see the point where its two flip seams cross, and stitch exactly through it so the Fabric ${bg} point lands on the seam line. Press both seams toward the centre square. The row measures ${size(d.rowTrim.w, d.rowTrim.h)}.`,
      `Step 6 — row 3: corner unit + bottom edge unit (Fabric ${kiss} tips toward the top) + corner unit, each corner unit with ${cornerTurn}. Pin the Fabric ${kiss} tips as in row 1. Press both seams toward the corner units. The row measures ${size(d.rowTrim.w, d.rowTrim.h)}.`,
      `Step 7 — join the rows: Row 1 to Row 2, then Row 3. The vertical seams nest at both joins (rows 1 and 3 are pressed outward, row 2 inward). Pin the nested seams, the four remaining Fabric ${kiss} tip matches and the Fabric ${bg} points above and below the centre square. Sew with Row 1, then Row 3, on top so you can stitch exactly through the crossing of the two flip seams at each of those points. Press the two long seams toward Row 2, or press them open to flatten the points where several seams meet. Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
      `Points to match and pin: the eight "kiss" tips — where the Fabric ${kiss} tip of a corner unit meets the Fabric ${kiss} tip of an edge unit across a seam — and the Fabric ${bg} point at the midpoint of each side of the centre square, which must land exactly on the seam line. Nothing else crosses an intersection.`,
      `Pressing plan, so seams nest: large HSTs toward Fabric ${bg}; flipped corners toward the corner (the flipped fabric); rows 1 and 3 toward the corner units; row 2 toward the centre square; row joins toward Row 2, or open.`,
      `Optional tip (not in the counts or yardage): before trimming a flipped corner, sew a second seam 1/2" outside the first, toward the corner, and cut between the two seams — each trimmed corner becomes a bonus mini-HST for another project.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Step 8 — quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Sashing keeps each block separate, so the on-point rings of the edge-to-edge setting do not form.`);
    } else notes.push(`Step 8 — quilt top, straight set edge to edge: join the blocks in rows, then join the rows, and add the optional border last. Tip: where four blocks meet, the four small Fabric ${bg} corner triangles form a small on-point square and the four Fabric ${ring} bands join into a continuous on-point ring around it. Pin those four-way corner intersections first so the ring seams line up, and press the block-joining seams open to spread the bulk.`);
    notes.push("Block setting — straight set only: Kisses and Rings looks the same at every turn and flip, so turning blocks would not change the quilt.");
  } else if (s.pattern === "pinwheel-garden") {
    const d = pinwheelGardenDimensions(s.blockSize), c = PINWHEEL_GARDEN_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Pinwheel Garden section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: PinwheelGardenRole) => fabric(role);
    const bg = f("background"), pin = f("pinwheel"), goose = f("geese"), cor = f("corners");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const size = (w: number, h: number) => `${exact(w)} × ${exact(h)}`;
    const usable = usableFabricWidth(s.fabricWidth);
    // Collect every cut per fabric, then let the packer pool same-size squares
    // (HST starters and goose sky squares are one size) and share strips.
    const cutList = new Map<FabricKey, FlexibleCut[]>();
    const addCut = (fab: FabricKey, cut: FlexibleCut) => { cutList.set(fab, [...(cutList.get(fab) ?? []), cut]); };
    const b = c.backgroundSquares;
    addCut(bg, { label: "HST starter squares", detail: `${b.pinwheelPairs} per block paired with Fabric ${pin} for the centre pinwheel; ${b.cornerPairs} per block paired with Fabric ${cor} for the corners; two HSTs per pair, trim to ${d.hstTrim.toFixed(4)}"`, count: (b.pinwheelPairs+b.cornerPairs)*n, w: d.starter, h: d.starter });
    addCut(bg, { label: "Flying-geese sky squares", detail: `${b.gooseSky} per block for one no-waste set of four geese`, count: b.gooseSky*n, w: d.starter, h: d.starter });
    addCut(pin, { label: "HST starter squares", detail: `${c.pinwheelStarters} per block paired with Fabric ${bg} for the centre pinwheel; two HSTs per pair, trim to ${d.hstTrim.toFixed(4)}"`, count: c.pinwheelStarters*n, w: d.starter, h: d.starter });
    addCut(cor, { label: "HST starter squares", detail: `${c.cornerStarters} per block paired with Fabric ${bg} for the corners; two HSTs per pair, trim to ${d.hstTrim.toFixed(4)}"`, count: c.cornerStarters*n, w: d.starter, h: d.starter });
    addCut(goose, { label: "Flying-geese large squares", detail: `${c.geeseLargeSquares} per block; each makes four geese, trim to ${d.geeseTrim.w.toFixed(4)}" × ${d.geeseTrim.h.toFixed(4)}"`, count: c.geeseLargeSquares*n, w: d.geeseLarge, h: d.geeseLarge });
    // Describe the strip plan from what the packer actually counted.
    const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    const stripLines: string[] = [];
    for (const [fab, list] of cutList) {
      const before = reqs[fab].strips.length;
      addFlexibleCuts(reqs[fab], list, s.fabricWidth);
      const heights = new Map<number, { strips: number; parts: Map<number, number> }>();
      for (const g of reqs[fab].strips.slice(before)) {
        const key = Math.round(g.stripWidth*1e4)/1e4, entry = heights.get(key) ?? { strips: 0, parts: new Map<number, number>() };
        entry.strips += g.count;
        for (const p of g.pieces) { const w = Math.round(p.w*1e4)/1e4; entry.parts.set(w, (entry.parts.get(w) ?? 0) + p.count); }
        heights.set(key, entry);
      }
      if (!heights.size) throw new Error("Pinwheel Garden strip plan is missing a cut");
      stripLines.push(`Fabric ${fab} — ` + [...heights].map(([height, e]) =>
        `${plural(e.strips, "strip")} cut ${exact(height)} wide, sub-cut into ${[...e.parts].map(([w, k]) => `${k} at ${exact(w)}${Math.abs(w-height) < 1e-6 ? " square" : ""} (up to ${Math.max(1, Math.floor(usable/w + 1e-9))} per strip)`).join(" and ")}`).join("; "));
    }
    const hst = (row: number, col: number) => describePinwheelGardenHst(pinwheelGardenHstAt(row, col), f);
    notes.push(
      `Pinwheel Garden: a 4 × 4 layout of ${exact(d.m)} finished units, built the way an experienced quilter would — 4 corner half-square triangles (HSTs), 4 flying geese (each two units wide) pointing at the centre, and a centre pinwheel of 4 HSTs. HSTs are made two at a time and the geese four at a time by the no-waste method, all oversized and trimmed. Straight seams only; no templates or Y-seams.`,
      `${c.cutPieces} cut pieces per block make ${c.hsts} HSTs and ${c.geese} flying geese (${c.patches} finished patches). The background-to-background seams between the corners, geese and pinwheel are kept on purpose: joining those triangles into one piece would need set-in seams.`,
      `Cutting per block: Fabric ${bg} — ${b.total} squares at ${exact(d.starter)} (${b.pinwheelPairs} pair with Fabric ${pin}, ${b.cornerPairs} pair with Fabric ${cor}, ${b.gooseSky} are flying-geese sky squares); Fabric ${pin} — ${c.pinwheelStarters} squares at ${exact(d.starter)}; Fabric ${cor} — ${c.cornerStarters} squares at ${exact(d.starter)}; Fabric ${goose} — ${c.geeseLargeSquares} large square at ${exact(d.geeseLarge)}. Counts are squares, not finished units. Every square is oversized so each unit can be trimmed exactly (small squares are unit + 1", rounded UP to an eighth; the large square is twice the small square less 1/2"); never round a trim size down.`,
      `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): ${stripLines.join(". ")}.`,
      `Step 1 — HSTs (${b.cornerPairs} Fabric ${cor}/${bg} pairs and ${b.pinwheelPairs} Fabric ${pin}/${bg} pairs per block; ${b.cornerPairs*n} and ${b.pinwheelPairs*n} pairs for the quilt): draw a diagonal on the wrong side of each Fabric ${bg} square, place it right sides together with its partner, stitch 1/4" on both sides of the line, cut on the line and press toward Fabric ${pin} or Fabric ${cor} (away from the background). Each pair makes two HSTs — exactly ${c.hsts} per block, no spares. Trim every HST to ${exact(d.hstTrim)} UNFINISHED with the seam on the ruler's 45° line, exactly corner to corner.`,
      `Step 2 — flying geese, no-waste four at a time (1 set per block; ${n} sets for the quilt): draw a diagonal on the wrong side of the 4 Fabric ${bg} sky squares. Lay the large Fabric ${goose} square right side up and place two sky squares right side down on opposite corners, overlapping in the middle, so the drawn lines form one line from corner to corner. Stitch 1/4" on both sides of the line, cut on the line and press toward Fabric ${bg}. On each half, place one more sky square on the remaining Fabric ${goose} corner with its line running from that corner to between the two triangles; stitch 1/4" on both sides, cut on the line and press toward Fabric ${bg} — 4 geese. Trim each to ${size(d.geeseTrim.w, d.geeseTrim.h)} UNFINISHED, centring the tip and keeping exactly 1/4" of Fabric ${bg} above it.`,
      `Step 3 — pinwheel centre: lay out the four Fabric ${pin}/${bg} HSTs — top left: ${hst(1, 1)}; top right: ${hst(1, 2)}; bottom left: ${hst(2, 1)}; bottom right: ${hst(2, 2)}. Every diagonal seam runs through the centre. Sew the top pair and press that seam to the left; sew the bottom pair and press to the right so the seams nest. Join the pairs, then spin (swirl) the centre seam allowance and press it flat to remove bulk. The centre measures ${exact(d.centreTrim)} square UNFINISHED.`,
      `Step 4 — row 1: top-left corner (${hst(0, 0)}) + top goose with its tip pointing DOWN + top-right corner (${hst(0, 3)}). In every corner the Fabric ${cor} triangle sits against the goose that comes next going clockwise, and its diagonal points at the block centre. Press both seams toward the corners. The row measures ${size(d.blockTrim, d.hstTrim)}.`,
      `Step 5 — row 2: left goose with its tip pointing RIGHT + pinwheel centre + right goose with its tip pointing LEFT. Sew each seam with the goose on top so you can stitch exactly through the X of threads at its tip; that tip lines up with the centre's horizontal seam. Press both seams toward the centre. The row measures ${size(d.blockTrim, d.centreTrim)}.`,
      `Step 6 — row 3: bottom-left corner (${hst(3, 0)}) + bottom goose with its tip pointing UP + bottom-right corner (${hst(3, 3)}). Press both seams toward the corners. The row measures ${size(d.blockTrim, d.hstTrim)}.`,
      `Step 7 — join the rows: the vertical seams nest (outer rows are pressed outward, the middle row inward). Pin where the top and bottom goose tips meet the centre's vertical seam, sew with the goose on top and stitch through the X at each tip. Press the two long seams toward the middle row, away from the goose tips, or open. Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Step 8 — quilt top with sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Keep every block facing the same way, join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame. Sashing keeps each block separate, so the secondary pinwheels and on-point squares of the edge-to-edge setting do not form.`);
    } else notes.push(`Step 8 — quilt top, straight set edge to edge: keep every block facing the same way and add the optional border last. Tip: where four blocks meet, the Fabric ${cor} corner triangles form secondary pinwheels, and where two blocks meet side by side the geese form Fabric ${goose} on-point squares. Pin those four-way intersections and the goose-to-goose seams first, and press the block-joining seams open to spread the bulk.`);
    notes.push("Block setting — straight set only: Pinwheel Garden looks the same at every quarter turn, so turning blocks would not change the quilt.");
  } else if (s.pattern === "stepping-cubes") {
    const d = steppingCubesDimensions(s.blockSize), c = STEPPING_CUBES_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Stepping Cubes section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: SteppingCubesRole) => fabric(role);
    const acc = f("accent"), light = f("light"), field = f("field"), dark = f("dark");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const starter = `${d.hstStarter.toFixed(3)}"`;
    const usable = usableFabricWidth(s.fabricWidth);
    // Collect every cut per fabric, then let the packer pool same-size cuts,
    // share strips of one height and turn rectangles whichever way saves fabric.
    const cutList = new Map<FabricKey, FlexibleCut[]>();
    const addCut = (fab: FabricKey, cut: FlexibleCut) => { cutList.set(fab, [...(cutList.get(fab) ?? []), cut]); };
    addCut(light, { label: "Single squares", detail: `${c.singleSquares.light} per block in rows 1 and 4 (columns 2 and 5)`, count: c.singleSquares.light*n, w: d.unitTrim, h: d.unitTrim });
    addCut(dark, { label: "Single squares", detail: `${c.singleSquares.dark} per block at both ends of row 5`, count: c.singleSquares.dark*n, w: d.unitTrim, h: d.unitTrim });
    addCut(dark, { label: "Top bars", detail: `${c.topBars} per block: row 2, columns 3–4, cut as one continuous piece`, count: c.topBars*n, w: d.twoByOne.w, h: d.twoByOne.h });
    addCut(field, { label: "Large squares", detail: `${c.largeSquares} per block: rows 2–3 on each side of the centre, each cut as one continuous piece`, count: c.largeSquares*n, w: d.twoSquare, h: d.twoSquare });
    addCut(field, { label: "Bottom rectangles", detail: `${c.bottomRectangles} per block: rows 5–6, columns 2–5, cut as one continuous piece`, count: c.bottomRectangles*n, w: d.fourByTwo.w, h: d.fourByTwo.h });
    const pairUse: Record<SteppingCubesPair, string> = {
      accentLight: "the outer top corners and the lower half of the diamond",
      lightDark: "the top chevron point and the tops of the side columns",
      accentDark: "the upper half of the diamond and the outer bottom corners",
    };
    for (const pair of Object.keys(STEPPING_CUBES_PAIR_ROLES) as SteppingCubesPair[]) {
      const [x, y] = STEPPING_CUBES_PAIR_ROLES[pair], per = c.starterPairs[pair];
      for (const [mine, partner] of [[x, y], [y, x]] as const)
        addCut(f(mine), { label: "HST starter squares", detail: `${per} per block paired with Fabric ${f(partner)} for ${pairUse[pair]}`, count: per*n, w: d.hstStarter, h: d.hstStarter });
    }
    for (const [fab, list] of cutList) {
      const starters = list.filter(cut => cut.label === "HST starter squares");
      if (starters.length) starters[starters.length-1].detail += `; two HSTs per pair, trim to ${d.unitTrim.toFixed(4)}"`;
      addFlexibleCuts(reqs[fab], list, s.fabricWidth);
    }
    // Describe the strip plan from what the packer actually counted.
    const same = (a: number, b: number) => Math.abs(a-b) < 1e-6;
    const stripPlan = (fab: FabricKey, w: number, h: number) => {
      const groups = reqs[fab].strips.filter(g => g.pieces.some(p => (same(p.w, w) && same(p.h, h)) || (same(p.w, h) && same(p.h, w))));
      const piece = groups[0]?.pieces.find(p => (same(p.w, w) && same(p.h, h)) || (same(p.w, h) && same(p.h, w)));
      if (!groups.length || !piece) throw new Error("Stepping Cubes strip plan is missing a cut");
      const height = groups[0].stripWidth;
      const all = reqs[fab].strips.filter(g => same(g.stripWidth, height));
      const strips = all.reduce((sum, g) => sum+g.count, 0);
      const shared = all.some(g => g.pieces.some(p => !(same(p.w, piece.w) && same(p.h, piece.h))));
      return { height, subcut: piece.w, strips, shared, perStrip: Math.max(1, Math.floor(usable/piece.w + 1e-9)) };
    };
    const plural = (k: number) => `${k} strip${k === 1 ? "" : "s"}`;
    const rectPlan = stripPlan(field, d.fourByTwo.w, d.fourByTwo.h), barPlan = stripPlan(dark, d.twoByOne.w, d.twoByOne.h);
    const rectLine = rectPlan.shared
      ? `the ${n} bottom rectangles share ${plural(rectPlan.strips)} cut ${exact(rectPlan.height)} wide with the other Fabric ${field} cuts of that width (sub-cut the rectangles every ${exact(rectPlan.subcut)})`
      : `cut ${plural(rectPlan.strips)} ${exact(rectPlan.height)} wide across the fabric for the ${n} bottom rectangles and sub-cut every ${exact(rectPlan.subcut)} (up to ${rectPlan.perStrip} per strip)${same(rectPlan.height, d.fourByTwo.w) ? " — the wider strip sub-cut at the short side wastes less than cutting the rectangles end to end" : ""}`;
    const barLine = barPlan.shared
      ? `the ${n} top bars come off the same ${plural(barPlan.strips)} cut ${exact(barPlan.height)} wide as the other Fabric ${dark} cuts of that width (sub-cut the bars every ${exact(barPlan.subcut)} first, then the squares)`
      : `cut ${plural(barPlan.strips)} ${exact(barPlan.height)} wide for the ${n} top bars and sub-cut every ${exact(barPlan.subcut)} (up to ${barPlan.perStrip} per strip)`;
    const size = (w: number, h: number) => `${exact(w)} × ${exact(h)}`;
    const rowExtra: Record<number, string> = {
      1: ` Columns 1–2 and 5–6 are the top halves of the two large Fabric ${field} squares; columns 3–4 are the one continuous Fabric ${dark} top bar.`,
      2: ` Columns 1–2 and 5–6 are the bottom halves of the two large Fabric ${field} squares; the Fabric ${acc} halves in columns 3–4 form the top of the diamond.`,
      3: ` The Fabric ${acc} halves in columns 3–4 form the bottom of the diamond.`,
      4: ` Columns 2–5 are the top half of the one continuous Fabric ${field} bottom rectangle.`,
      5: ` Columns 2–5 are the bottom half of the Fabric ${field} bottom rectangle.`,
    };
    notes.push(
      `Stepping Cubes: a 6 × 6 grid of ${exact(d.unit)} finished units, built the way an experienced quilter would — same-fabric units that sit together in one sewing section are cut as one continuous piece, and the 12 half-square triangles (HSTs) are made two at a time, oversized and trimmed. Straight seams only; no templates or Y-seams.`,
      `${c.cutPieces} cut pieces per block: 4 Fabric ${acc}, 8 Fabric ${light}, 3 Fabric ${field}, 7 Fabric ${dark}. ${c.patches} finished patches per block: 8 Fabric ${acc}, 12 Fabric ${light}, 3 Fabric ${field}, 11 Fabric ${dark}.`,
      `Cutting per block: Fabric ${acc} — 4 HST starter squares at ${starter} (2 paired with Fabric ${light}, 2 with Fabric ${dark}); Fabric ${light} — 4 single squares at ${exact(d.unitTrim)} and 4 starters at ${starter} (2 with Fabric ${acc}, 2 with Fabric ${dark}); Fabric ${field} — 2 large squares at ${exact(d.twoSquare)} and 1 bottom rectangle at ${size(d.fourByTwo.w, d.fourByTwo.h)}; Fabric ${dark} — 1 top bar at ${size(d.twoByOne.w, d.twoByOne.h)}, 2 single squares at ${exact(d.unitTrim)} and 4 starters at ${starter} (2 with Fabric ${light}, 2 with Fabric ${acc}). Starter counts are squares, not finished HSTs. Starters are oversized (unit + 1", rounded UP to an eighth) so every HST can be trimmed; never round a plain cut or trim size down.`,
      `Strip cutting, as counted in the cutting guide (${exact(usable)} usable fabric width): Fabric ${field} — ${rectLine}. Fabric ${dark} — ${barLine}.`,
      `Make the HSTs: place each starter right sides together with its partner, draw one diagonal on the lighter square, sew 1/4" on both sides, cut on the line and press toward the darker fabric (with the standard fabrics: A/B toward B, B/D toward D, A/D toward D). 2 A/B, 2 B/D, 2 A/D pairs per block — exactly 12 HSTs, no spares${acc === "A" && light === "B" && dark === "D" ? "" : ` (here A/B is Fabric ${acc}/${light}, B/D is Fabric ${light}/${dark} and A/D is Fabric ${acc}/${dark})`}. Across the quilt that is ${2*n} pairs of each pairing, with every starter used. Trim every HST to ${exact(d.unitTrim)} UNFINISHED with the seam exactly corner to corner; handle bias edges gently.`,
      `Lay out the block exactly as below before sewing (rows top to bottom, units left to right) and check every HST direction against the block diagram.`,
      ...STEPPING_CUBES_CELLS.map((cells, row) => `Stepping Cubes row ${row+1}: ` + cells.map(cell => describeSteppingCubesCell(cell, f)).join("; ") + "." + (rowExtra[row] ?? "")),
      `Section 1 — row 1: sew the six units left to right as mapped. Press the seams toward the single Fabric ${light} squares (columns 2 and 5) and press the centre seam between the two chevron HSTs open so the point lies flat. The strip measures ${size(d.blockTrim, d.unitTrim)}.`,
      `Section 2 — band 2–3: (a) sew the row 3 column 3 and column 4 HSTs together so the Fabric ${acc} halves form the top of the diamond; press that seam to the left. (b) Sew the Fabric ${dark} top bar across the top of the pair and press toward the bar; the centre unit measures ${exact(d.twoSquare)} square. (c) Sew a large Fabric ${field} square to each side and press both long seams toward the centre unit. The band measures ${size(d.blockTrim, d.twoSquare)}.`,
      `Section 3 — row 4: sew the six units left to right as mapped; the Fabric ${acc} halves in columns 3–4 form the bottom of the diamond. Press toward the single Fabric ${light} squares (columns 2 and 5) and press the centre seam to the right so it nests with the band 2–3 HST seam above. The strip measures ${size(d.blockTrim, d.unitTrim)}.`,
      `Section 4 — band 5–6: (a) left column: sew a single Fabric ${dark} square on top of the row 6 column 1 HST; (b) right column: sew a single Fabric ${dark} square on top of the row 6 column 6 HST; press both toward the plain square. (c) Sew left column + Fabric ${field} bottom rectangle + right column and press the seams toward the outer Fabric ${dark} columns. The band measures ${size(d.blockTrim, d.twoSquare)}.`,
      `Join the sections top to bottom: row 1, band 2–3, row 4, band 5–6. The vertical seams nest at columns 2|3 and 4|5 (rows 1 and 4 against band 2–3) and at columns 1|2 and 5|6 (row 4 against band 5–6). Pin and match these points first: the chevron apex at the centre of the top edge, the diamond's top point where the Fabric ${dark} bar meets the HST pair, its two side points on the row 3 / row 4 seam, and its bottom point where row 4 meets band 5–6 on the centre line. Press the three long seams toward the bands (away from the HST rows) or open.`,
      `Check each block at ${exact(d.blockTrim)} UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Stepping Cubes blocks edge to edge in the selected straight or alternating-turn setting; add the optional border last.");
    // The shared layout note covers the alternating turn; only straight set needs its own line.
    if (s.blockLayout === "straight" || !pattern.layouts?.includes(s.blockLayout)) notes.push("Block setting — straight set: keep every Stepping Cubes block facing the same way as the block diagram.");
  } else if (s.pattern === "diamond-weave") {
    const d = diamondWeaveDimensions(s.blockSize), c = DIAMOND_WEAVE_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Lantern Weave section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: DiamondWeaveRole) => fabric(role);
    const bg = f("background"), top = f("primaryRibbon"), under = f("secondaryRibbon"), accent = f("accentPoints");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const starter = `${d.hstStarter.toFixed(3)}"`;
    // Whole ribbon squares sit corner to corner on the diagonals, so none can merge into a bar.
    if (top === under) addSquares(reqs[top], "Ribbon squares||8 per block (4 top ribbon + 4 under ribbon) along both diagonals", (c.plainSquares.primaryRibbon + c.plainSquares.secondaryRibbon)*n, d.unitTrim, s.fabricWidth);
    else {
      addSquares(reqs[top], "Top ribbon squares||4 per block along the top-left to bottom-right diagonal", c.plainSquares.primaryRibbon*n, d.unitTrim, s.fabricWidth);
      addSquares(reqs[under], "Under ribbon squares||4 per block along the top-right to bottom-left diagonal", c.plainSquares.secondaryRibbon*n, d.unitTrim, s.fabricWidth);
    }
    // Every starter is the same size, so all of one fabric's starters share strips.
    const pairUse: Record<DiamondWeavePair, string> = {
      primaryBackground: "top ribbon edge HSTs",
      secondaryBackground: "under ribbon edge HSTs",
      accentBackground: "edge chevron HSTs",
      ribbonCross: "ribbon crossing HSTs",
    };
    const starters = new Map<FabricKey, { count: number; uses: string[] }>();
    for (const pair of Object.keys(DIAMOND_WEAVE_PAIR_ROLES) as DiamondWeavePair[]) {
      const [x, y] = DIAMOND_WEAVE_PAIR_ROLES[pair], per = c.starterPairs[pair];
      for (const [mine, partner] of [[x, y], [y, x]] as const) {
        const entry = starters.get(f(mine)) ?? { count: 0, uses: [] };
        entry.count += per*n; entry.uses.push(`${per} per block paired with Fabric ${f(partner)} for ${pairUse[pair]}`);
        starters.set(f(mine), entry);
      }
    }
    for (const [fab, e] of starters) addSquares(reqs[fab], `HST starter squares||${e.uses.join("; ")}; two HSTs per pair, trim to ${d.unitTrim.toFixed(4)}"`, e.count, d.hstStarter, s.fabricWidth);
    notes.push(
      `Lantern Weave: a 6 × 6 grid of ${exact(d.unit)} finished units — 8 whole squares (4 Fabric ${top}, 4 Fabric ${under}) and 28 two-at-a-time HSTs (64 pieces per block: 24 Fabric ${bg}, 16 Fabric ${top}, 16 Fabric ${under}, 8 Fabric ${accent}). The Fabric ${top} ribbon runs top-left to bottom-right and crosses over the Fabric ${under} ribbon at the centre; one Fabric ${accent} chevron sits at the middle of each edge. Straight seams only; no templates or Y-seams.`,
      `Cutting per block: Fabric ${top} — 4 whole squares at ${exact(d.unitTrim)} and 6 HST starters at ${starter} (4 paired with Fabric ${bg}, 2 with Fabric ${under}); Fabric ${under} — 4 whole squares at ${exact(d.unitTrim)} and 6 starters (4 with Fabric ${bg}, 2 with Fabric ${top}); Fabric ${bg} — 12 starters (4 with Fabric ${top}, 4 with Fabric ${under}, 4 with Fabric ${accent}); Fabric ${accent} — 4 starters (all with Fabric ${bg}). Starter counts are squares, not finished HSTs. Starters are oversized (unit + 1", rounded UP to an eighth) so every HST can be trimmed; never round a plain cut or trim size down. The whole ribbon squares touch only at their corners, so each is cut separately.`,
      `Make the HSTs: place each starter right sides together with its partner, draw one diagonal on the lighter square, sew 1/4" on both sides, cut on the line and press toward the darker fabric. 4 Fabric ${top}/${bg} pairs make 8 top ribbon edge HSTs, 4 Fabric ${under}/${bg} pairs make 8 under ribbon edge HSTs, 4 Fabric ${accent}/${bg} pairs make 8 edge chevron HSTs, and 2 Fabric ${top}/${under} pairs make the 4 ribbon crossing HSTs (one in the top-left and bottom-right block corners, two beside the centre) — exactly 28, no spares. Trim every HST to ${exact(d.unitTrim)} UNFINISHED with the seam exactly corner to corner; handle bias edges gently.`,
      `Lay out all 36 units exactly as below before sewing. Each ribbon's HST seams line up into one straight diagonal edge, and each edge chevron is two HSTs side by side (or stacked) with the Fabric ${accent} triangles meeting in a point — check every seam direction against the block diagram.`,
      ...DIAMOND_WEAVE_CELLS.map((cells, row) => `Lantern Weave row ${row+1}, left to right: ` + cells.map(cell => describeDiamondWeaveCell(cell, f)).join("; ") + "."),
      `Sew six rows of six units with accurate 1/4" seams. Press odd rows to the left and even rows to the right so every row seam nests. Join rows 1–2, 3–4 and 5–6, then join the three pairs, pinning at every intersection so the ribbon edges and chevron points meet; pin the block centre first, where the two crossing HSTs meet two whole Fabric ${top} squares. Press the long row seams open or to one side.`,
      `Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Lantern Weave blocks edge to edge in the selected straight or alternating-turn setting; add the optional border last.");
    // The shared layout note covers the alternating turn; only straight set needs its own line.
    if (s.blockLayout === "straight" || !pattern.layouts?.includes(s.blockLayout)) notes.push("Block setting — straight set: keep every Lantern Weave block facing the same way as the block diagram.");
  } else if (s.pattern === "twinkle-lattice") {
    const d = twinkleLatticeDimensions(s.blockSize), c = TWINKLE_LATTICE_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Twinkle Lattice section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: TwinkleLatticeRole) => fabric(role);
    const corner = f("cornerAccents"), frame = f("latticeFrame"), ring = f("latticeRing"), centre = f("twinkleCenter");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const starter = `${d.hstStarter.toFixed(3)}"`;
    // Every starter is the same size, so all of one fabric's starters share strips.
    const pairUse: Record<TwinkleLatticePair, string> = {
      cornerFrame: "outer corner HSTs",
      frameRing: "edge lattice HSTs",
      ringCenter: "centre diamond HSTs",
    };
    const starters = new Map<FabricKey, { count: number; uses: string[] }>();
    for (const pair of Object.keys(TWINKLE_LATTICE_PAIR_ROLES) as TwinkleLatticePair[]) {
      const [x, y] = TWINKLE_LATTICE_PAIR_ROLES[pair], per = c.starterPairs[pair];
      for (const [mine, partner] of [[x, y], [y, x]] as const) {
        const entry = starters.get(f(mine)) ?? { count: 0, uses: [] };
        entry.count += per*n; entry.uses.push(`${per} per block paired with Fabric ${f(partner)} for ${pairUse[pair]}`);
        starters.set(f(mine), entry);
      }
    }
    for (const [fab, e] of starters) addSquares(reqs[fab], `HST starter squares||${e.uses.join("; ")}; two HSTs per pair, trim to ${d.unitTrim.toFixed(4)}"`, e.count, d.hstStarter, s.fabricWidth);
    const quadrant = [0, 1].map(dr => [0, 1].map(dc => describeTwinkleLatticeCell(TWINKLE_LATTICE_CELLS[dr][dc], f)).join(" | ")).join(" over ");
    notes.push(
      `Twinkle Lattice: a 4 × 4 grid of ${exact(d.unit)} finished units, every one a two-at-a-time HST — 16 HSTs, 32 triangles per block (4 Fabric ${corner}, 12 Fabric ${frame}, 12 Fabric ${ring}, 4 Fabric ${centre}). Straight seams only; no templates or Y-seams.`,
      `Cutting per block: HST starter squares at ${starter} — Fabric ${corner}: 2 (paired with Fabric ${frame}); Fabric ${frame}: 6 (2 with Fabric ${corner}, 4 with Fabric ${ring}); Fabric ${ring}: 6 (4 with Fabric ${frame}, 2 with Fabric ${centre}); Fabric ${centre}: 2 (with Fabric ${ring}). 16 starter squares = 8 pairs. Starter counts are squares, not finished HSTs. Starters are oversized (unit + 1", rounded UP to an eighth) so every HST can be trimmed; never round a trim size down.`,
      `Make the HSTs: place each starter right sides together with its partner, draw one diagonal on the lighter square, sew 1/4" on both sides of the line, cut on the line and press toward the darker fabric (or open). 2 Fabric ${corner}/${frame} pairs make the 4 outer corner HSTs, 4 Fabric ${frame}/${ring} pairs make the 8 edge HSTs, and 2 Fabric ${ring}/${centre} pairs make the 4 centre HSTs — exactly 16, no spares. Trim every HST to ${exact(d.unitTrim)} UNFINISHED with the seam exactly corner to corner; handle bias edges gently.`,
      `Optional Magic 8 for the 8 Fabric ${frame}/${ring} HSTs: instead of 4 pairs, cut 1 Fabric ${frame} and 1 Fabric ${ring} square at ${exact(d.magicEightSquare)} per block (2 × unit + 1 3/4"), draw both diagonals on the lighter square, sew 1/4" on both sides of both lines, then cut horizontally, vertically and on both diagonals to get 8 HSTs. That size is exact with no trimming room; for room to trim, cut ${exact(d.magicEightSquare + 0.25)} instead. Magic 8 HSTs have bias outer edges, so press with care. The cutting list and yardage above use the two-at-a-time method.`,
      `Quadrants (make 4, all alike): sew each 2 × 2 quadrant as two pairs, pressing the pairs in opposite directions so the centre seam nests, then join the pairs. Top-left quadrant as drawn: ${quadrant}. Fabric ${corner} sits at the block's outer corner and Fabric ${centre} points to the block centre. Each quadrant measures ${exact(d.quadrantTrim)} unfinished.`,
      `Block assembly — four-patch of quadrants: place the top-left quadrant as drawn, turn the next a quarter turn clockwise for the top-right, a half turn for the bottom-right and three quarters for the bottom-left, so every Fabric ${centre} triangle meets at the centre to form the on-point diamond. Sew the top pair and bottom pair, pressing them in opposite directions, then join them matching the centre point. Swirl (spin) the centre seam allowance where the four Fabric ${centre} points meet and press it flat to remove bulk.`,
      ...TWINKLE_LATTICE_CELLS.map((cells, row) => `Twinkle Lattice row ${row+1}, left to right: ` + cells.map(cell => describeTwinkleLatticeCell(cell, f)).join("; ") + "."),
      `Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Twinkle Lattice blocks edge to edge in straight set, all facing the same way; add the optional border last.");
    notes.push("Block setting — straight set only: Twinkle Lattice looks the same at every quarter turn, so turning blocks would not change the quilt.");
  } else if (s.pattern === "wyoming-valley") {
    const d = wyomingValleyDimensions(s.blockSize), c = WYOMING_VALLEY_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Wyoming Valley section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const f = (role: WyomingValleyRole) => fabric(role);
    const bg = f("background"), dark = f("darkStar"), points = f("starPoints"), accent = f("innerAccent");
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const starter = `${d.hstStarter.toFixed(3)}"`;
    addSquares(reqs[bg], "Background corner squares||4 per block, one in each outer corner", c.plainSquares*n, d.unitTrim, s.fabricWidth);
    // Every starter is the same size, so all of one fabric's starters share strips.
    const pairUse: Record<WyomingValleyPair, string> = {
      darkBackground: "corner-unit and centre HSTs",
      coralBackground: "outer chevron HSTs",
      coralTeal: "inner chevron HSTs",
      darkTeal: "centre pinwheel HSTs",
    };
    const starters = new Map<FabricKey, { count: number; uses: string[] }>();
    for (const pair of Object.keys(WYOMING_VALLEY_PAIR_ROLES) as WyomingValleyPair[]) {
      const [x, y] = WYOMING_VALLEY_PAIR_ROLES[pair], per = c.starterPairs[pair];
      for (const [mine, partner] of [[x, y], [y, x]] as const) {
        const entry = starters.get(f(mine)) ?? { count: 0, uses: [] };
        entry.count += per*n; entry.uses.push(`${per} per block paired with Fabric ${f(partner)} for ${pairUse[pair]}`);
        starters.set(f(mine), entry);
      }
    }
    for (const [fab, e] of starters) addSquares(reqs[fab], `HST starter squares||${e.uses.join("; ")}; two HSTs per pair, trim to ${d.unitTrim.toFixed(4)}"`, e.count, d.hstStarter, s.fabricWidth);
    const unitRows = (r0: number, c0: number) => [0, 1].map(dr => [0, 1].map(dc => describeWyomingValleyCell(WYOMING_VALLEY_CELLS[r0+dr][c0+dc], f)).join(" | ")).join(" over ");
    notes.push(
      `Wyoming Valley: a 6 × 6 grid of ${exact(d.unit)} finished units — 4 whole Fabric ${bg} corner squares and 32 two-at-a-time HSTs (68 pieces per block: 26 Fabric ${bg}, 16 Fabric ${dark}, 16 Fabric ${points}, 10 Fabric ${accent}). Straight seams only; no templates or Y-seams.`,
      `Cutting per block: Fabric ${bg} — 4 corner squares at ${exact(d.unitTrim)} and 11 HST starters at ${starter} (7 paired with Fabric ${dark}, 4 with Fabric ${points}); Fabric ${dark} — 8 starters (7 with Fabric ${bg}, 1 with Fabric ${accent}); Fabric ${points} — 8 starters (4 with Fabric ${bg}, 4 with Fabric ${accent}); Fabric ${accent} — 5 starters (4 with Fabric ${points}, 1 with Fabric ${dark}). Starter counts are squares, not finished HSTs. Starters are oversized (unit + 1", rounded UP to an eighth) so every HST can be trimmed; never round a plain cut or trim size down.`,
      `Make the HSTs: place each starter right sides together with its partner, draw one diagonal on the lighter square, sew 1/4" on both sides, cut on the line and press toward the darker fabric. 7 Fabric ${bg}/${dark} pairs make 14 (12 corner-unit + 2 centre), 4 Fabric ${bg}/${points} pairs make 8 outer chevron HSTs, 4 Fabric ${points}/${accent} pairs make 8 inner chevron HSTs, and 1 Fabric ${dark}/${accent} pair makes the 2 centre pinwheel HSTs — exactly 32, no spares. Trim every HST to ${exact(d.unitTrim)} UNFINISHED with the seam exactly corner to corner; handle bias edges gently.`,
      `Method 1 (recommended) — nine-patch of 2 × 2 units. Corner units (make 4, all alike, each turned so its whole Fabric ${bg} square sits at the block's outside corner). Top-left as drawn: ${unitRows(0, 0)}.`,
      `Edge chevron units (make 4, all alike, each turned so the chevron points to the centre). Top edge as drawn: ${unitRows(0, 2)}. The Fabric ${points} triangles form one continuous V with Fabric ${accent} inside it.`,
      `Centre star unit (make 1): ${unitRows(2, 2)}. The four Fabric ${dark} triangles spin as a pinwheel around alternating Fabric ${bg} and Fabric ${accent}.`,
      `Sew each 2 × 2 unit as two pairs, pressing the pairs in opposite directions so the centre seam nests; join the pairs and twirl (spin) the centre seam allowance so it lies flat. Each unit measures ${exact(d.unitTrim*2-0.5)} unfinished. Lay out corner / top edge / corner, left edge / centre / right edge, corner / bottom edge / corner; sew three rows, pressing rows 1 and 3 one way and row 2 the other, then join rows matching every point.`,
      `Method 2 — row by row. Lay out the 36 units exactly as below, sew six rows of six, press odd rows to the left and even rows to the right so seams nest, join the rows pinning every intersection, and twirl the seam allowance at the block centre.`,
      ...WYOMING_VALLEY_CELLS.map((cells, row) => `Wyoming Valley row ${row+1}, left to right: ` + cells.map(cell => describeWyomingValleyCell(cell, f)).join("; ") + "."),
      `Check each block at ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Make one test block before chain-piecing all ${n}.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Wyoming Valley blocks edge to edge in the selected straight or alternating-turn setting; add the optional border last.");
    if (s.blockLayout === "straight" || !pattern.layouts?.includes(s.blockLayout)) notes.push("Block setting — straight set: keep every Wyoming Valley block facing the same way as the block diagram.");
  } else if (s.pattern === "flying-dutchman") {
    const d = flyingDutchmanDimensions(s.blockSize), c = FLYING_DUTCHMAN_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Flying Dutchman section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), main = fabric("main"), accent = fabric("accent");
    addSquares(reqs[bg], "Background plain squares", c.backgroundSquares*n, d.unitTrim, s.fabricWidth);
    // Same-size starters for one fabric are cut together so they share strips.
    const starters = new Map<FabricKey, { count: number; uses: string[] }>();
    const addStarter = (f: FabricKey, count: number, use: string) => {
      const entry = starters.get(f) ?? { count: 0, uses: [] };
      entry.count += count; entry.uses.push(use); starters.set(f, entry);
    };
    addStarter(bg, c.backgroundStarters*n, `${c.backgroundStarters} per block, paired with Fabric ${main} for wing HSTs`);
    addStarter(main, c.mainWingStarters*n, `${c.mainWingStarters} per block, paired with Fabric ${bg} for wing HSTs`);
    addStarter(main, c.mainStarStarters*n, `${c.mainStarStarters} per block, paired with Fabric ${accent} for centre-star HSTs`);
    addStarter(accent, c.accentStarters*n, `${c.accentStarters} per block, paired with Fabric ${main} for centre-star HSTs`);
    for (const [f, e] of starters) addSquares(reqs[f], `HST starter squares||${e.uses.join("; ")}; two HSTs per pair`, e.count, d.hstStarter, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const describe = (cell: (typeof FLYING_DUTCHMAN_CELLS)[number]) => cell.kind === "square"
      ? `whole Fabric ${bg} square`
      : `${cell.kind === "wing" ? "wing" : "centre-star"} HST with Fabric ${main} at the ${cell.dark} right-angle corner and Fabric ${cell.kind === "wing" ? bg : accent} at the ${OPPOSITE_CORNER[cell.dark]}; seam ${seamFor(cell.dark)}`;
    notes.push(
      `Flying Dutchman: a 4 × 4 grid of ${exact(d.unit)} finished units. Each block has four whole Fabric ${bg} squares, eight Fabric ${main}/${bg} wing HSTs and four Fabric ${main}/${accent} centre-star HSTs. Reference seam lines are construction guides, not extra fabric.`,
      `Cutting per block: Fabric ${bg} — 4 plain squares at ${exact(d.unitTrim)} and 4 HST starters at ${d.hstStarter.toFixed(3)}"; Fabric ${main} — 6 HST starters at ${d.hstStarter.toFixed(3)}" (4 for wings, 2 for the centre star); Fabric ${accent} — 2 HST starters at ${d.hstStarter.toFixed(3)}". Starter counts are squares, not finished HST counts. Starters are oversized and rounded UP to an eighth for trimming; plain cuts and trim targets are exact — ruler marks are guides, never permission to round down. Make one test block before chain-piecing.`,
      `Wing HSTs (8 per block): pair each of the four Fabric ${main} wing starters with a Fabric ${bg} starter, right sides together. Draw one diagonal, sew 1/4" on both sides, cut on the line, open and press toward Fabric ${main}. Four pairs make exactly eight.`,
      `Centre-star HSTs (4 per block): pair each of the two remaining Fabric ${main} starters with a Fabric ${accent} starter and sew the same way. Two pairs make exactly four. Trim all twelve HSTs to ${exact(d.unitTrim)} UNFINISHED square with the diagonal seam exactly corner to corner; handle bias edges gently.`,
      ...[0,1,2,3].map(row => `Flying Dutchman row ${row+1}, left to right: ` + FLYING_DUTCHMAN_CELLS.filter(cell => cell.row === row).map(describe).join("; ") + "."),
      `Sew the four units in each row with accurate 1/4" seams, keeping every orientation listed above. Press rows 1 and 3 to the left and rows 2 and 4 to the right (or press open) so seams nest; pin intersections, especially the four centre-star points, then join the four rows and press. Check ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Straight seams only; no Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Flying Dutchman blocks edge to edge in the selected straight or alternating-turn setting; add the optional border last.");
    if (s.blockLayout === "straight" || !pattern.layouts?.includes(s.blockLayout)) notes.push("Block setting — straight set: keep every Flying Dutchman block facing the same way as the block diagram.");
  } else if (s.pattern === "double-nine-patch") {
    const d = doubleNinePatchDimensions(s.blockSize), c = DOUBLE_NINE_PATCH_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Double Nine Patch section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const solid = fabric("solid"), cp = fabric("cornerPrimary"), cs = fabric("cornerSecondary"), mp = fabric("centerPrimary"), ms = fabric("centerSecondary");
    const smallLabels: Record<Exclude<DoubleNinePatchRole, "solid">, string> = {
      cornerPrimary: "corner nine-patch corners & centres",
      cornerSecondary: "corner nine-patch edges",
      centerPrimary: "centre nine-patch corners & centre",
      centerSecondary: "centre nine-patch edges",
    };
    addSquares(reqs[solid], "Large setting squares||4 per block, one between each pair of nine-patches", c.solid*n, d.largeCut, s.fabricWidth);
    // Small squares share one cut size, so roles sharing a fabric share strips.
    const small = new Map<FabricKey, { count: number; labels: string[] }>();
    for (const role of ["cornerPrimary", "cornerSecondary", "centerPrimary", "centerSecondary"] as const) {
      const f = fabric(role), entry = small.get(f) ?? { count: 0, labels: [] };
      entry.count += c[role]*n; entry.labels.push(smallLabels[role]); small.set(f, entry);
    }
    for (const [f, entry] of small) addSquares(reqs[f], `Small nine-patch squares||${entry.labels.join(" + ")}`, entry.count, d.smallCut, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return m.relation === "exactly" ? `${m.label}` : `${v.toFixed(4)}" (${m.relation} the ${m.label} ruler mark)`; };
    notes.push(
      `Double Nine Patch: a 9 × 9 grid sewn as a 3 × 3 layout of ${exact(d.unit)} finished units — four corner nine-patches (Fabric ${cp} corners and centre, Fabric ${cs} edges), one centre nine-patch (Fabric ${mp} corners and centre, Fabric ${ms} edges) and four whole Fabric ${solid} setting squares. Small squares finish at ${exact(d.cell)}. 49 pieces per block: 4 large + 45 small squares.`,
      `Cutting per block: Fabric ${solid}, 4 large squares at ${exact(d.largeCut)}; Fabric ${cp}, 20 small squares; Fabric ${cs}, 16 small squares; Fabric ${mp}, 5 small squares; Fabric ${ms}, 4 small squares — every small square cut at ${exact(d.smallCut)}. Cut sizes are exact (finished size + 1/2" for two 1/4" seams); ruler marks are guides, never permission to round down. Make one test block first.`,
      ...(doubleNinePatchRulerFriendly(s.blockSize) ? [] : [`Ruler tip: a ${s.blockSize}" block gives small-square cuts that fall between eighth-inch ruler lines. Block sizes divisible by 1 1/8" — such as 9", 13 1/2" or 18" — cut every piece on an exact eighth-inch line.`]),
      `Corner nine-patches (4): lay out each as row 1 = ${cp} / ${cs} / ${cp}, row 2 = ${cs} / ${cp} / ${cs}, row 3 = ${cp} / ${cs} / ${cp} (Fabric letters). Sew each row; press rows 1 and 3 toward the Fabric ${cp} corner squares (outward) and row 2 toward the Fabric ${cp} centre square (inward), so the seams nest when the rows meet. Pin at each nested intersection, join the rows and press the two row seams in one direction. Each unit measures ${exact(d.unitTrim)} square unfinished.`,
      `Centre nine-patch (1): row 1 = ${mp} / ${ms} / ${mp}, row 2 = ${ms} / ${mp} / ${ms}, row 3 = ${mp} / ${ms} / ${mp}. Press rows 1 and 3 toward the Fabric ${mp} corners and row 2 toward the Fabric ${mp} centre so seams nest; join rows. Check ${exact(d.unitTrim)} square unfinished.`,
      `Block: row 1 = top-left nine-patch / Fabric ${solid} square / top-right nine-patch; row 2 = Fabric ${solid} square / centre nine-patch / Fabric ${solid} square; row 3 = bottom-left nine-patch / Fabric ${solid} square / bottom-right nine-patch. Press Row 1 and Row 3 seams toward the Fabric ${solid} square (inward); press Row 2 seams outward toward the Fabric ${solid} squares, so every vertical intersection nests flat without bulk. Pin those intersections, join the rows and press the two long seams toward Row 2. Check ${exact(d.blockTrim)} square unfinished (${s.blockSize}" finished). Straight seams only; no triangles, templates or Y-seams.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Double Nine Patch blocks edge to edge, all in the same orientation; add the optional border last.");
  } else if (s.pattern === "practical-orchard") {
    const d = practicalOrchardDimensions(s.blockSize), c = PRACTICAL_ORCHARD_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing The Practical Orchard section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const a = fabric("corners"), b = fabric("edges"), q = practicalOrchardQstPairs(n);
    // Pool identical cuts by the actual assigned fabric so one fabric never splits a strip.
    const groups = new Map<string, { fabric: FabricKey; label: string; size: number; count: number; uses: string[] }>();
    const add = (f: FabricKey, label: string, count: number, size: number, use: string) => {
      const key = `${f}:${label}`;
      const e = groups.get(key) ?? { fabric: f, label, size, count: 0, uses: [] };
      e.count += count; e.uses.push(use); groups.set(key, e);
    };
    add(a, "Plain squares", c.cornerSquares*n, d.unitTrim, `${c.cornerSquares} per block: corner squares`);
    add(b, "Plain squares", c.edgeSquares*n, d.unitTrim, `${c.edgeSquares} per block: top, bottom, left and right edge squares`);
    add(a, "Hourglass QST starter squares", q.pairs, d.qstStarter, `pair with Fabric ${b}; one pair makes two hourglass units`);
    add(b, "Hourglass QST starter squares", q.pairs, d.qstStarter, `pair with Fabric ${a}; one pair makes two hourglass units`);
    for (const e of groups.values()) addSquares(reqs[e.fabric], `${e.label}||${e.uses.join("; ")}`, e.count, e.size, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const rounded = d.qstStarter - (d.unit + 1.25) > 1e-9;
    notes.push(
      `The Practical Orchard: a 3 × 3 nine-patch of ${exact(d.unit)} finished units — four whole Fabric ${a} corner squares, four whole Fabric ${b} edge squares and one hourglass (quarter-square triangle, QST) centre with Fabric ${a} triangles on the left and right and Fabric ${b} triangles on the top and bottom. Reference white lines are seams, not fabric strips.`,
      `Cutting per block: Fabric ${a} — 4 corner squares at ${exact(d.unitTrim)}; Fabric ${b} — 4 edge squares at ${exact(d.unitTrim)}. Hourglass centres for the whole quilt: ${q.pairs} Fabric ${a} and ${q.pairs} Fabric ${b} starter squares at ${d.qstStarter.toFixed(3)}" (finished unit + 1 1/4"${rounded ? ", rounded UP to the next 1/8\"" : ""}). Each ${a}/${b} pair makes two hourglass units, so ${q.pairs} pair${q.pairs === 1 ? "" : "s"} make${q.pairs === 1 ? "s" : ""} ${q.units} for ${n} block${n === 1 ? "" : "s"}${q.spare ? ` (${q.spare} spare)` : ""}. Plain-square cuts are exact — ruler marks are guides, never permission to round down. Make one test block before chain-piecing.`,
      `Hourglass stage 1: place one Fabric ${a} starter and one Fabric ${b} starter right sides together (RST). Draw one diagonal on the lighter square, sew 1/4" on both sides of the line, cut on the line and open. Press both seams toward Fabric ${b}. You now have two ${a}/${b} half-square triangles (HSTs). Do NOT trim them — the 1 1/4" formula only works with the full-size HSTs.`,
      `Hourglass stage 2: lay the two HSTs RST with Fabric ${a} facing Fabric ${b} so the diagonal seams line up and nest (they were pressed the same way, so they butt together). Pin at the centre. Draw the other diagonal, corner to corner and perpendicular to that seam, sew 1/4" on both sides, cut on the line and open. This makes two identical hourglass units, each with Fabric ${a} opposite Fabric ${a} and Fabric ${b} opposite Fabric ${b}. Press the final seam open to spread the bulk where all four triangles meet; handle the bias edges gently.`,
      `Square up each hourglass to ${exact(d.unitTrim)} UNFINISHED${rounded ? " (it starts a little oversized because the starter was rounded up)" : " — it should already measure this; trim only slivers if needed"}, keeping the centre crossing exactly in the middle and both diagonal seams running into the corners.`,
      `Row 1 (top): Fabric ${a} corner square / Fabric ${b} edge square / Fabric ${a} corner square. Row 2 (middle): Fabric ${b} edge square / hourglass turned so its Fabric ${a} triangles sit on the left and right sides and its Fabric ${b} triangles on the top and bottom / Fabric ${b} edge square. Row 3 (bottom): same as row 1. Sew each row with accurate 1/4" seams. Press rows 1 and 3 toward the Fabric ${b} centre square and row 2 outward toward the Fabric ${b} edge squares, away from the hourglass, so every seam nests.`,
      `Join row 1 to row 2 and row 2 to row 3, nesting seams and pinning at each intersection. With the hourglass on top, sew through the point where its diagonal seams cross the 1/4" line so its four corners stay sharp. Press both row seams away from the middle row. Check ${exact(d.blockTrim)} square unfinished (${s.blockSize}" finished). Straight seams only; no templates or Y-seams.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last.`);
    } else notes.push("Join The Practical Orchard blocks edge to edge, all facing the same way as the block diagram; add the optional border last.");
  } else if (s.pattern === "grecian-square") {
    const d = grecianSquareDimensions(s.blockSize), c = GRECIAN_SQUARE_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Grecian Square section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), corner = fabric("corners"), light = fabric("light"), centre = fabric("centre");
    addSquares(reqs[dark], "Dark HST starter squares||pair with corner fabric; two HSTs per pair", c.darkStarters*n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[corner], "Corner HST starter squares||pair with dark; two HSTs per pair", c.cornerStarters*n, d.hstStarter, s.fabricWidth);
    addRails(reqs[dark], "Outer side bars", c.darkBars*n, d.barLength, d.barWidth, s.fabricWidth);
    addRails(reqs[light], "Inner side bars", c.lightBars*n, d.barLength, d.barWidth, s.fabricWidth);
    addSquares(reqs[centre], "Whole centre squares", c.centre*n, d.unitTrim, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    const cornerText = GRECIAN_SQUARE_CORNERS.map(k => `${k.outer} corner: Fabric ${corner} triangle in the ${k.outer} half, Fabric ${dark} toward the centre`).join("; ");
    const sideText = GRECIAN_SQUARE_SIDES.map(k => `${k.outside} side: Fabric ${dark} bar on the ${k.outside} (outside) edge, Fabric ${light} bar against the centre`).join("; ");
    notes.push(
      `Grecian Square: a 3 × 3 nine-patch of ${exact(d.unit)} finished units: four Fabric ${dark}/${corner} corner HSTs, four side units of two half-width bars (Fabric ${dark} outside, Fabric ${light} inside) and one whole Fabric ${centre} centre square. Reference white lines are seams, not fabric strips.`,
      `Cutting per block: Fabric ${dark}, 2 HST starter squares at ${d.hstStarter.toFixed(3)}" and 4 outer bars at ${exact(d.barWidth)} × ${exact(d.barLength)}; Fabric ${corner}, 2 HST starter squares at ${d.hstStarter.toFixed(3)}"; Fabric ${light}, 4 inner bars at ${exact(d.barWidth)} × ${exact(d.barLength)}; Fabric ${centre}, 1 centre square at ${exact(d.unitTrim)}. Starters are oversized and rounded UP to an eighth for trimming; bar and centre cuts are exact — ruler marks are guides, never permission to round down. Shortcut: sew a ${exact(d.barWidth)} Fabric ${dark} strip to a ${exact(d.barWidth)} Fabric ${light} strip and cross-cut ${exact(d.barLength)} segments. Make one test block first.`,
      `HSTs (4): pair each Fabric ${dark} starter with a Fabric ${corner} starter right sides together, draw one diagonal, sew 1/4" on both sides, cut on the line and press toward Fabric ${dark}. Two pairs make exactly four. Trim each to ${exact(d.unitTrim)} with the seam corner to corner.`,
      `Side units (4): sew one Fabric ${dark} bar to one Fabric ${light} bar along the long edge; press toward Fabric ${dark}. Each unit measures ${exact(d.unitTrim)} square unfinished.`,
      `Layout — ${cornerText}. ${sideText}.`,
      `Block: row 1 = top-left HST / top side unit / top-right HST; row 2 = left side unit / Fabric ${centre} centre / right side unit; row 3 = bottom-left HST / bottom side unit / bottom-right HST. Press rows 1 and 3 toward the side units and row 2 toward the centre so seams nest; pin intersections and join rows. Check ${exact(d.blockTrim)} square unfinished (${s.blockSize}" finished). Straight seams only; no Y-seams.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last.`);
    } else notes.push("Join Grecian Square blocks edge to edge, all in the same orientation; add the optional border last.");
  } else if (s.pattern === "eccentric-star") {
    const d = eccentricStarDimensions(s.blockSize), c = ECCENTRIC_STAR_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Eccentric Star section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), bg = fabric("background"), pts = fabric("points");
    addSquares(reqs[dark], "Whole centre squares", c.centre*n, d.unitTrim, s.fabricWidth);
    addSquares(reqs[dark], "Dark HST starter squares||two background pairs and two star-point pairs per block", c.darkStarters*n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[bg], "Background HST starter squares||two-at-a-time corner units", c.backgroundStarters*n, d.hstStarter, s.fabricWidth);
    addSquares(reqs[pts], "Star-point HST starter squares||two-at-a-time side units", c.pointStarters*n, d.hstStarter, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Eccentric Star: a 3 × 3 grid of ${exact(d.unit)} finished units: four Fabric ${dark}/${bg} corner HSTs, four Fabric ${dark}/${pts} side HSTs, and one whole Fabric ${dark} centre square. Reference white lines are seams, not fabric strips.`,
      `Cutting per block: Fabric ${dark}, one centre square at ${exact(d.unitTrim)} and four HST starter squares at ${d.hstStarter.toFixed(3)}"; Fabric ${bg}, two HST starters at ${d.hstStarter.toFixed(3)}"; Fabric ${pts}, two HST starters at ${d.hstStarter.toFixed(3)}". All cuts are squares; starter counts are not finished HST counts. Starters are oversized and rounded UP to an eighth for trimming. Centre cuts and final trim targets are exact; nearby ruler marks are guides, not permission to round down. Make one test block before chain-piecing.`,
      `Make eight HSTs two at a time: pair two Fabric ${dark} starters with two Fabric ${bg} starters (two pairs yield four corner HSTs), and the remaining two Fabric ${dark} starters with two Fabric ${pts} starters (two pairs yield four side HSTs). Place each pair right sides together, draw one diagonal, sew 1/4" on both sides and cut on the drawn line. Open, press gently toward the darker fabric or open to reduce bulk; avoid stretching bias edges. Trim all eight HSTs to ${exact(d.unitTrim)} UNFINISHED square, with the diagonal seam running exactly corner to corner. Keep the centre a single uncut square of the same size.`,
      ...[0,1,2].map(row => `Eccentric Star row ${row+1}, left to right: ` + ECCENTRIC_STAR_CELLS.filter(cell => cell.row === row).map(cell => "role" in cell ? `whole Fabric ${dark} centre square` : `HST with Fabric ${dark} at the ${cell.darkCorner} right-angle corner and Fabric ${fabric(cell.opposite)} opposite (seam ${cell.darkCorner === "top-right" || cell.darkCorner === "bottom-left" ? "top-left to bottom-right" : "top-right to bottom-left"})`).join("; ") + "."),
      `Sew the three units in each row with accurate 1/4" seams, preserving every triangle orientation shown. Press rows 1 and 3 one direction and row 2 the opposite direction, or press open where bulky. Pin intersections, join the three rows and press. Check ${exact(d.blockTrim)} square UNFINISHED (${s.blockSize}" finished). Straight seams only; no Y-seams, templates, extra centre seams or guide-line strips.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersections, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Eccentric Star blocks edge to edge in the reference orientation; add the optional border last.");
  } else if (s.pattern === "fancy-contrary-wife") {
    const d = fancyContraryDimensions(s.blockSize), n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Fancy Contrary Wife section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), bg = fabric("background"), centre = fabric("centre");
    for (const f of [dark, bg]) {
      addSquares(reqs[f], "Corner plain squares", 4*n, d.smallCut, s.fabricWidth);
      addSquares(reqs[f], "Corner HST starter squares||pair dark/background; two HSTs per pair", 4*n, d.hstStarter, s.fabricWidth);
      addSquares(reqs[f], "Hourglass QST starter squares||two stages; two hourglasses per dark/background pair", 2*n, d.qstStarter, s.fabricWidth);
    }
    addSquares(reqs[centre], "Whole centre squares", n, d.unitTrim, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Fancy Contrary Wife: a 3 × 3 layout of ${exact(d.unit)} finished macro units, drafted on a 6 × 6 small-cell grid. Four corner four-patches, four two-colour hourglasses and one whole Fabric ${centre} centre. Reference lines are seams, not fabric strips.`,
      `Cutting per block: each of Fabric ${dark} and Fabric ${bg} needs 4 plain squares at ${exact(d.smallCut)}, 4 HST starters at ${d.hstStarter.toFixed(3)}" square and 2 QST/hourglass starters at ${d.qstStarter.toFixed(3)}" square. Fabric ${centre}: 1 whole square at ${exact(d.unitTrim)}. Starter counts are squares, not finished units. Final plain-square cuts and trim targets are exact; nearby ruler marks are guides, not permission to round down. Starters are oversized and rounded UP to an eighth for trimming. Make one test block before chain-piecing.`,
      `Corner HSTs: pair the four small Fabric ${dark} starters with four Fabric ${bg} starters, right sides together. Draw a diagonal, sew 1/4" on both sides, cut on the line, open and press gently. Four pairs make eight HSTs. Trim to ${exact(d.smallCut)} unfinished square with the diagonal seam exactly corner to corner.`,
      `Corner four-patches, listed left to right in each small row: top-left = background square / HST dark lower-left; HST dark upper-right / dark square. Top-right = HST dark lower-right / background square; dark square / HST dark upper-left. Bottom-left = HST dark lower-right / dark square; background square / HST dark upper-left. Bottom-right = dark square / HST dark upper-right; HST dark lower-left / background square. All background squares sit at the block's outside corners, and all dark plain squares face the centre. Sew each pair with 1/4" seams, press the two rows in opposite directions, nest and join. Each corner unit measures ${exact(d.unitTrim)} square unfinished.`,
      `Hourglasses (quarter-square triangles, not four small HSTs): pair one large Fabric ${dark} starter with one large Fabric ${bg} starter. Make two oversized HSTs by sewing 1/4" either side of a drawn diagonal and cutting on it. Trim these intermediate HSTs to ${exact(d.qstIntermediate)} square. Place the two HSTs right sides together with dark touching background and their diagonal seams nested. Draw the other diagonal PERPENDICULAR to the first seam; sew 1/4" either side and cut on that line. Open to yield two hourglasses. Repeat with the second large pair to make four. Press gently without stretching bias; trim each to ${exact(d.unitTrim)} square with the intersection centred ${exact(d.unitTrim/2)} from each raw edge and all four seam ends at the corners. The first-stage and final trims include a trimming margin; do not substitute corner-HST starter sizes.`,
      `Arrange the top and bottom hourglasses with Fabric ${dark} triangles on the LEFT and RIGHT; arrange the left and right hourglasses with Fabric ${dark} triangles on the TOP and BOTTOM. Keep the centre a single uncut Fabric ${centre} square. Lay out: top-left corner / horizontal-dark hourglass / top-right corner; vertical-dark hourglass / centre / vertical-dark hourglass; bottom-left corner / horizontal-dark hourglass / bottom-right corner.`,
      `Sew the three macro units in each row using accurate 1/4" seams. Press row joins in alternating directions or open if bulky, pin intersections and join the three rows. Check ${exact(d.blockTrim)} square unfinished (${s.blockSize}" finished). Straight seams only; no Y-seams, templates, extra centre seams or strips along reference guide lines.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips, piece full-width horizontal sashing rows with intersection squares, then add the optional border last. No outer sashing frame.`);
    } else notes.push("Join Fancy Contrary Wife blocks edge to edge in the reference orientation; add the optional border last.");
  } else if (s.pattern === "five-spot") {
    const d = fiveSpotDimensions(s.blockSize), c = FIVE_SPOT_COUNTS, n = blockCount;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Five Spot section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), bg = fabric("background"), spots = fabric("spots"), inner = fabric("inner"), centre = fabric("centreCorners");
    addSquares(reqs[spots], "Side diamond squares||whole straight-grain squares, turned on point", c.spotDiamonds*n, d.diamondCut, s.fabricWidth);
    addSquares(reqs[bg], "Centre diamond squares||whole straight-grain squares, turned on point", c.backgroundDiamonds*n, d.diamondCut, s.fabricWidth);
    addSquares(reqs[spots], "Outer corner squares", c.cornerSquares*n, d.smallSquare, s.fabricWidth);
    addSquares(reqs[bg], "Background triangle starters||cut each ONCE diagonally: 8 side and 8 corner triangles per block", c.backgroundStarters*n, d.settingStarter, s.fabricWidth);
    addSquares(reqs[inner], "Inner side triangle starters||cut each ONCE diagonally: 8 triangles per block", c.innerStarters*n, d.settingStarter, s.fabricWidth);
    addSquares(reqs[centre], "Centre framing triangle starters||cut each ONCE diagonally: 4 triangles per block", c.centreCornerStarters*n, d.settingStarter, s.fabricWidth);
    addSquares(reqs[dark], "Large corner triangle starters||cut each ONCE diagonally: 4 continuous triangles per block", c.darkStarters*n, d.darkStarter, s.fabricWidth);
    const exact = (v: number) => { const m = rulerMark(v); return `${v.toFixed(4)}" (${m.relation} ${m.label} ruler mark)`; };
    notes.push(
      `Five Spot: a 3 × 3 layout of ${exact(d.unit)} finished square units, mapped to a 6 × 6 half-unit grid. Five whole diamonds form a cross; four pieced corner units complete the block. White reference lines are seams, not strips.`,
      `Cutting per block: Fabric ${spots} — 4 diamond squares at ${exact(d.diamondCut)} and 4 outer corner squares at ${exact(d.smallSquare)}. Fabric ${bg} — 1 centre diamond at ${exact(d.diamondCut)} and 8 triangle starter squares at ${d.settingStarter.toFixed(3)}". Fabric ${inner} — 4 triangle starter squares at ${d.settingStarter.toFixed(3)}". Fabric ${centre} — 2 triangle starter squares at ${d.settingStarter.toFixed(3)}". Fabric ${dark} — 2 large triangle starter squares at ${d.darkStarter.toFixed(3)}". Cut every triangle starter ONCE diagonally; these are loose triangles, not two-at-a-time HSTs.`,
      `Cut the five diamonds and four plain squares at the exact decimal sizes. The nearby ruler mark is only a guide when the cut falls between marks. Triangle starters are deliberately oversized and rounded UP to an eighth for trimming. Do not round final units or stretch them to fit; make and measure one test block before chain-piecing.`,
      `Side diamond units: each whole Fabric ${spots} diamond receives two Fabric ${bg} triangles on its outward-facing adjacent sides and two Fabric ${inner} triangles on its inward-facing adjacent sides. Sew triangles to two opposite diamond edges first, then the remaining opposite edges, matching midpoints and letting dog ears overhang. Use accurate 1/4" seams; press outward gently without stretching bias. Make four units, rotating them so the two ${inner} triangles face the block centre.`,
      `Centre diamond: sew four Fabric ${centre} triangles around the whole Fabric ${bg} diamond, two opposite sides first, then the other two. Trim all five diamond units to ${exact(d.unfinished)} square, centring the diamonds and preserving 1/4" beyond each point. Trim excess setting fabric, not the diamond points.`,
      `Corner units: start with a Fabric ${spots} square. Sew a small Fabric ${bg} triangle to each of its two adjacent inward-facing edges, one seam at a time, with triangle right-angle corners at the square's inward corner and dog ears extending beyond the square. This makes a pieced large triangle with the square at its outside right-angle corner. Before joining the dark triangle, leave 1/4" measured perpendicular to the long diagonal beyond the square's inward point; do not put that point on the raw diagonal edge. Sew one continuous Fabric ${dark} large triangle along the full diagonal, matching seam lines and the square's inward point at the seam midpoint rather than oversized raw tips. Press the small joins toward the background and the long join toward the dark triangle, or open if bulky. Trim to ${exact(d.unfinished)} square, aligning the corner square's two outside raw edges with the ruler and its inward seam intersection ${exact(d.unit/2+.25)} from each outside raw edge. Make four; rotate so the square is at the block's outside corner and the dark triangle faces inward. Do not split the large dark triangle into HSTs.`,
      `Lay out three rows: corner – side diamond – corner; side diamond – centre diamond – side diamond; corner – side diamond – corner. Match the diagram before sewing; Fabric ${inner} triangles surround the centre's framing triangles. Sew units into rows with 1/4" seams, press joins open to reduce bulk at points, pin matching intersections and join rows. Each row is ${exact(d.blockUnfinished)} long; the block measures ${exact(d.blockUnfinished)} square unfinished (${s.blockSize}" finished). No Y-seams, curved seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing"), vertical = (blocksAcross-1)*blocksDown, horizontal = (blocksDown-1)*blocksAcross;
      const count = vertical+horizontal, intersections = (blocksAcross-1)*(blocksDown-1);
      if (count>0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize+SEAM, sashWidth+SEAM, s.fabricWidth);
      if (intersections>0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth+SEAM, s.fabricWidth);
      notes.push(`Sashing: ${count} Fabric ${sash} strips at ${exact(sashWidth+SEAM)} × ${exact(s.blockSize+SEAM)} (${vertical} vertical, ${horizontal} horizontal), plus ${intersections} same-fabric intersection squares at ${exact(sashWidth+SEAM)}. Join block rows with vertical strips; piece full-width sashing rows from horizontal strips and intersections. Sashing is only between blocks; add the optional border last.`);
    } else notes.push("Join Five Spot blocks edge to edge in the reference orientation. Add the optional outer border last.");
  } else if (s.pattern === "country-roads") {
    // 7×7 grid: four continuous 1×3 bars, one centre square, four corner
    // nine-patches (16 two-at-a-time HSTs, 16 dark squares, 4 corner squares).
    const unit = s.blockSize / 7;
    const sq = unit + SEAM, hstCut = unit + HST_EXTRA, bar = 3 * unit + SEAM;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Country Roads section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const main = fabric("main"), light = fabric("light"), centre = fabric("centre"), corner = fabric("corners");
    const c = COUNTRY_ROADS_COUNTS;
    addRails(reqs[light], "Road bars", c.bars * blockCount, bar, sq, s.fabricWidth);
    addSquares(reqs[centre], "Centre squares", c.centre * blockCount, sq, s.fabricWidth);
    addSquares(reqs[corner], "Block corner squares", c.cornerSquares * blockCount, sq, s.fabricWidth);
    addSquares(reqs[main], "Corner-unit squares", c.mainSquares * blockCount, sq, s.fabricWidth);
    const starters = new Map<FabricKey, number>();
    for (const f of [main, light]) starters.set(f, (starters.get(f) ?? 0) + c.hstStarterPairs * blockCount);
    for (const [f, count] of starters) addSquares(reqs[f], "HST starting squares||two matched starter squares make two HST units", count, hstCut, s.fabricWidth);
    const u3 = unit.toFixed(3), sq3 = sq.toFixed(3), bar3 = bar.toFixed(3);
    notes.push(
      `Country Roads: each block is a 7 × 7 grid of ${u3}" finished units — four continuous Fabric ${light} bars (1 × 3 units) meeting at a Fabric ${centre} centre square, and a 3 × 3 corner unit in each quarter made of four Fabric ${main} squares, four Fabric ${main}/${light} half-square triangles and one Fabric ${corner} square at the block's outer corner.`,
      `Cutting per block: 4 Fabric ${light} bars at ${sq3}" × ${bar3}"; 1 Fabric ${centre} square at ${sq3}"; 4 Fabric ${corner} squares at ${sq3}"; 16 Fabric ${main} squares at ${sq3}"; 8 Fabric ${main} and 8 Fabric ${light} HST starting squares at ${hstCut.toFixed(3)}".`,
      `Make 16 HSTs per block, two at a time: pair one Fabric ${main} and one Fabric ${light} starting square right sides together, draw one diagonal, sew 1/4" on both sides, cut on the line and press toward the Fabric ${main}. Trim each HST to ${sq3}" unfinished with the seam exactly corner to corner.`,
      `Top-left corner unit, sewn in three rows: row 1 — Fabric ${corner} square, HST with Fabric ${main} toward the top-right, Fabric ${main} square; row 2 — HST with Fabric ${main} toward the bottom-left, Fabric ${main} square, HST with Fabric ${main} toward the top-right; row 3 — Fabric ${main} square, HST with Fabric ${main} toward the bottom-left, Fabric ${main} square. The light halves of all four HSTs touch the middle square. Press row seams in alternate directions, join the rows nesting seams; the unit measures ${bar3}" unfinished.`,
      `Make the other three corner units as mirror images: top-right mirrors left-to-right, bottom-left mirrors top-to-bottom, bottom-right mirrors both, so the Fabric ${corner} square always sits at the block's outer corner and the light triangle halves always face that unit's middle square.`,
      `Assemble in three bands with straight seams: top band = top-left unit, vertical bar, top-right unit; middle band = horizontal bar, Fabric ${centre} centre square, horizontal bar; bottom band = bottom-left unit, vertical bar, bottom-right unit. Press toward the bars, join the bands matching the centre seams. The block measures ${(s.blockSize + SEAM).toFixed(3)}" unfinished and ${s.blockSize}" finished. No Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${(sashWidth + SEAM).toFixed(3)}" × ${(s.blockSize + SEAM).toFixed(3)}" (${vertical} vertical, ${horizontal} horizontal) and ${intersections} intersection squares at ${(sashWidth + SEAM).toFixed(3)}". Join blocks into rows with vertical strips, sew full-width sashing rows between block rows, then add the optional border last.`);
    } else notes.push("Join Country Roads blocks edge to edge, all facing the same way. Add the optional outer border last.");
  } else if (s.pattern === "walls-of-jericho") {
    // 7×7 grid: four continuous 1×3 cross arms, 20 HSTs (two at a time), and
    // background squares with each corner's outer-row pair cut as one 1×2 rect.
    const unit = s.blockSize / 7;
    const sq = unit + SEAM, hstCut = unit + HST_EXTRA;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Walls of Jericho section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bg = fabric("background"), cross = fabric("cross"), dark = fabric("triangles");
    const c = jerichoCounts();
    addRails(reqs[cross], "Cross arm rectangles", c.crossArms * blockCount, 3 * unit + SEAM, sq, s.fabricWidth);
    addRails(reqs[bg], "Corner outer-row background rectangles", c.backgroundRects * blockCount, 2 * unit + SEAM, sq, s.fabricWidth);
    addSquares(reqs[bg], "Background squares", c.backgroundSquares * blockCount, sq, s.fabricWidth);
    const starters = new Map<FabricKey, number>();
    for (const f of [bg, dark]) starters.set(f, (starters.get(f) ?? 0) + c.hstStarterPairs * blockCount);
    for (const [f, count] of starters) addSquares(reqs[f], "HST starting squares||two matched starter squares make two HST units", count, hstCut, s.fabricWidth);
    const u3 = unit.toFixed(3), sq3 = sq.toFixed(3);
    notes.push(
      `Walls of Jericho: each block is a 7 × 7 grid of ${u3}" finished units — a Fabric ${cross} cross of four 1 × 3 arms around a Fabric ${bg} centre square, and a diagonal band of five Fabric ${dark}/${bg} half-square triangles in each 3 × 3 corner (20 HSTs per block).`,
      `Cutting per block: 4 Fabric ${cross} cross arms at ${sq3}" × ${(3 * unit + SEAM).toFixed(3)}"; 4 Fabric ${bg} rectangles at ${sq3}" × ${(2 * unit + SEAM).toFixed(3)}" and 9 Fabric ${bg} squares at ${sq3}" (2 per corner plus the centre); 10 Fabric ${bg} and 10 Fabric ${dark} HST starting squares at ${hstCut.toFixed(3)}".`,
      `Make 20 HSTs per block, two at a time: pair one Fabric ${bg} and one Fabric ${dark} starting square right sides together, draw one diagonal, sew 1/4" on both sides, cut on the line and press toward the dark. Trim each HST to ${sq3}" unfinished with the seam exactly corner to corner.`,
      `Top-left corner unit, sewn in three rows (the other three corners are mirror images, so the dark band always runs parallel to the nearest cross arm): row 1 — the ${sq3}" × ${(2 * unit + SEAM).toFixed(3)}" background rectangle along the outer edge, then an HST with Fabric ${dark} toward the bottom-right; row 2 — a background square, an HST dark toward the bottom-right, an HST dark toward the top-left; row 3 — an HST dark toward the bottom-right, an HST dark toward the top-left, a background square. The triangles form one continuous two-triangle-wide band from the block's outer corner side to the cross. Join the rows, nesting seams; each corner unit measures ${(3 * unit + SEAM).toFixed(3)}" unfinished.`,
      `Top-right, bottom-left and bottom-right corners: mirror the top-left layout left-to-right and/or top-to-bottom so the background rectangle always sits on the block's outer edge and every band points toward the cross arm beside it.`,
      `Assemble in three bands with straight seams: top band = top-left corner, vertical cross arm, top-right corner; middle band = horizontal arm, ${sq3}" Fabric ${bg} centre square, horizontal arm; bottom band = bottom-left corner, vertical arm, bottom-right corner. Join the bands, matching the cross arm seams. Check the block measures ${(s.blockSize + SEAM).toFixed(3)}" unfinished and ${s.blockSize}" finished. No Y-seams or templates.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown, horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal, intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${(sashWidth + SEAM).toFixed(3)}" × ${(s.blockSize + SEAM).toFixed(3)}" (${vertical} vertical, ${horizontal} horizontal) and ${intersections} intersection squares at ${(sashWidth + SEAM).toFixed(3)}". Join blocks into rows with vertical strips, sew full-width sashing rows between block rows, then add the optional border last.`);
    } else notes.push("Join Walls of Jericho blocks edge to edge, all facing the same way. Add the optional outer border last.");
  } else if (s.pattern === "contrary-wife") {
    const unit = s.blockSize / 3;
    const squareCut = unit + SEAM, hstCut = unit + HST_EXTRA;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Contrary Wife section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const corners = fabric("corners"), squares = fabric("squares");
    const light = fabric("light"), dark = fabric("dark");
    const counts = new Map<FabricKey, number>();
    for (const cell of CONTRARY_WIFE_CELLS) {
      if ("role" in cell) {
        const f = fabric(cell.role);
        counts.set(f, (counts.get(f) ?? 0) + blockCount);
      }
    }
    for (const [f, count] of counts) addSquares(reqs[f], "Plain squares", count, squareCut, s.fabricWidth);
    const starters = new Map<FabricKey, number>();
    for (const f of [light, dark]) starters.set(f, (starters.get(f) ?? 0) + 2 * blockCount);
    for (const [f, count] of starters) addSquares(reqs[f], "HST starting squares||two matched starter squares make two HST units", count, hstCut, s.fabricWidth);
    notes.push(
      `Contrary Wife: each block is a 3 × 3 grid of ${unit.toFixed(3)}" finished units: 2 Fabric ${corners} corner squares, 3 Fabric ${squares} centre/diagonal squares and 4 Fabric ${light}/${dark} half-square triangle units.`,
      `Cutting per block: 2 Fabric ${corners} and 3 Fabric ${squares} plain squares at ${squareCut.toFixed(3)}" square; 2 Fabric ${light} and 2 Fabric ${dark} HST starting squares at ${hstCut.toFixed(3)}" square. These are starter-square counts, not finished triangle counts.`,
      `Make four HSTs per block, two at a time: pair a Fabric ${light} starter square with a Fabric ${dark} starter square, right sides together. Draw one diagonal, sew 1/4" on both sides, cut on the line, open and press without stretching. Each pair makes two HSTs; use two pairs per block. Trim each HST to ${squareCut.toFixed(3)}" UNFINISHED square, with its seam exactly corner to corner; it finishes at ${unit.toFixed(3)}" after joining.`,
      ...[0, 1, 2].map(row => `Contrary Wife row ${row + 1}, left to right: ` + CONTRARY_WIFE_CELLS.filter(cell => cell.row === row).map(cell => "role" in cell ? `Fabric ${fabric(cell.role)} plain square` : `HST with Fabric ${dark} at the ${cell.darkCorner} right-angle corner and Fabric ${light} opposite (seam top-right to bottom-left)`).join("; ") + "."),
      `Sew the three units in each row with 1/4" seams, keeping the HSTs in the positions shown. Press rows 1 and 3 one way and row 2 the opposite way so seams nest; join the three rows, pinning intersections, and press the row seams open. Check each block measures ${(s.blockSize + SEAM).toFixed(3)}" UNFINISHED and ${s.blockSize}" finished. No Y-seams or templates are needed.`,
    );
    if (sashWidth > 0) {
      const sash = fabric("sashing");
      const vertical = (blocksAcross - 1) * blocksDown;
      const horizontal = (blocksDown - 1) * blocksAcross;
      const count = vertical + horizontal;
      if (count > 0) addRails(reqs[sash], "Sashing strips between blocks", count, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      const intersections = (blocksAcross - 1) * (blocksDown - 1);
      if (intersections > 0) addSquares(reqs[sash], "Sashing intersection squares", intersections, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${count} Fabric ${sash} strips at ${(sashWidth + SEAM).toFixed(3)}" × ${(s.blockSize + SEAM).toFixed(3)}" (${vertical} vertical and ${horizontal} horizontal). Join blocks into rows with vertical sashing. Piece the horizontal strips into full-width sashing rows, adding a ${(sashWidth + SEAM).toFixed(3)}" square at each intersection; cut those intersection squares as listed below. Sew these between block rows, with no outer sashing frame. Add the optional border last.`);
    }
    if (s.blockLayout === "straight" || !pattern.layouts?.includes(s.blockLayout)) notes.push("Block setting — straight set: keep all Contrary Wife blocks facing the same direction as the block diagram before joining the quilt rows.");
  } else if (s.pattern === "arkansas-crossroads") {
    // 4×4 grid of equal units: 12 plain squares (4 diag A, 4 light B, 4 dark C)
    // and 4 HSTs (D/E) made two at a time. Four 2×2 quadrants, straight seams.
    // No same-fabric cells share a sewn unit, so nothing merges into strips.
    const unitFinished = s.blockSize / 4;
    const sqCut = unitFinished + SEAM;
    const hstCut = unitFinished + HST_EXTRA;
    const fa = (s.assignments["diag"] ?? "A") as FabricKey;
    const fb = (s.assignments["patchLight"] ?? "B") as FabricKey;
    const fc = (s.assignments["patchDark"] ?? "C") as FabricKey;
    const fd = (s.assignments["point"] ?? "D") as FabricKey;
    const fe = (s.assignments["hstBg"] ?? "E") as FabricKey;
    const sq: Partial<Record<FabricKey, number>> = {};
    for (const f of [fa, fb, fc]) sq[f] = (sq[f] ?? 0) + blockCount * 4;
    for (const f of ALL_FABRIC_KEYS) {
      if (sq[f]) addSquares(reqs[f], "Plain squares", sq[f]!, sqCut, s.fabricWidth);
    }
    const hst: Partial<Record<FabricKey, number>> = {};
    for (const f of [fd, fe]) hst[f] = (hst[f] ?? 0) + blockCount * 2;
    for (const f of ALL_FABRIC_KEYS) {
      if (hst[f]) addSquares(reqs[f], "HST starting squares", hst[f]!, hstCut, s.fabricWidth);
    }
    const sz = sqCut.toFixed(2);
    notes.push(
      `Each Arkansas Crossroads block is a 4 × 4 grid of ${unitFinished.toFixed(2)}" finished units, built as four 2 × 2 quadrants: two four-patches (top-right and bottom-left) and two triangle quadrants (top-left and bottom-right).`,
      `Cutting per block: 4 Fabric ${fa} squares, 4 Fabric ${fb} squares and 4 Fabric ${fc} squares, all ${sz}" × ${sz}"; plus 2 Fabric ${fd} and 2 Fabric ${fe} squares at ${hstCut.toFixed(3)}" for the half-square triangles. Across all ${blockCount} blocks that is ${blockCount * 4} squares of each plain fabric and ${blockCount * 2} triangle starting squares of each triangle fabric.`,
      `Half-square triangles (4 per block, made two at a time): pair one Fabric ${fd} square with one Fabric ${fe} square right sides together, draw a diagonal line on the lighter square, sew 1/4" on both sides, cut on the line, press toward the darker fabric and trim each to ${sz}" square.`,
      `Four-patch quadrants (make 2 per block): sew a Fabric ${fb} square to a Fabric ${fc} square, and a Fabric ${fc} square to a Fabric ${fb} square. Press toward Fabric ${fc}, then stack the pairs so the colours alternate (${fb}|${fc} on top, ${fc}|${fb} below), nest the seams and sew.`,
      `Triangle quadrants (make 2 per block): every triangle seam runs from top-left to bottom-right, with the Fabric ${fe} half next to the Fabric ${fa} squares. Top row: Fabric ${fa} square, then a triangle with Fabric ${fd} in its top-right. Bottom row: a triangle with Fabric ${fd} in its bottom-left, then a Fabric ${fa} square. Sew each row, press toward the ${fa} squares, then join the rows.`,
      `Block assembly: lay out the quadrants as triangle quadrant | four-patch on top and four-patch | triangle quadrant on the bottom, so the Fabric ${fa} squares run in one unbroken diagonal from top-left to bottom-right. Sew the top pair and the bottom pair, then join them, pinning at the centre. Every finished block should measure ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "F") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      notes.push(`Sashing: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" from Fabric ${sashFab} — ${vSash} vertical and ${hSash} horizontal. Sew strips only between blocks; add the optional border last. Leave sashing at 0" if you want the secondary star to form where blocks meet.`);
    }
  } else if (s.pattern === "art-square") {
    const d = artSquareDimensions(s.blockSize);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Art Square section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const center = fabric("center"), background = fabric("background"), corners = fabric("corners");
    addSquares(reqs[center], "On-point centre square blank||trim with the full-size centre template", blockCount, d.centerBlank, s.fabricWidth);
    addSquares(reqs[corners], "Corner square blanks||trim with the full-size corner template", 4 * blockCount, d.cornerBlank, s.fabricWidth);
    addSquares(reqs[background], "Background triangle starting squares||cut ONCE diagonally; eight triangles per block", 4 * blockCount, d.backgroundBlank, s.fabricWidth);
    notes.push(
      `Art Square: one continuous Fabric ${center} centre diamond, eight Fabric ${background} background triangles and four Fabric ${corners} corner squares per block. Cut the centre square on straight grain and turn it on point during assembly; do not split the diamond or cut it on bias. All seams are straight; no Y-seams, partial seams or stitch-and-flip offcuts.`,
      `Download the full-size Art Square cutting templates. Print Actual size / 100%, never Fit, and check the 1-inch calibration square. Large blocks may need a larger sheet or tiled/poster printing at 100%. Solid outlines include a true 1/4-inch seam allowance; dashed lines are finished seams. Mark seam endpoints. Rounded-up eighth-inch blanks include trimming waste: trim before sewing, rather than treating the rounded blank as the exact cut size.`,
      `Per block: cut one Fabric ${center} square blank at ${d.centerBlank}" and trim with the centre template to ${(d.center+SEAM).toFixed(4)}" square. Cut four Fabric ${corners} blanks at ${d.cornerBlank}" and trim to ${(d.corner+SEAM).toFixed(4)}" square. Cut four Fabric ${background} starting squares at ${d.backgroundBlank}"; cut each ONCE diagonally to make eight loose triangles, not sewn HST squares.`,
      `Make four pieced setting triangles. For each, place a corner square at the outside right-angle corner. Sew one background triangle to its right edge, with the triangle's right-angle corner at the top of that edge and its tip at the square's inner bottom-right corner. Press, then sew a second triangle to the square's bottom edge, its right-angle corner at the left and tip at the same inner corner. The triangles meet only at a point on the unit's long outside diagonal, not along a seam: there is no set-in junction. Match seam endpoints, not raw triangle tips; let dog ears overhang.`,
      `Trim each sewn setting triangle with the full-size setting-unit template. Align the dashed right-angle legs with the square's outside finished seam lines and its marked inner corner with the midpoint of the dashed hypotenuse. The finished unit has legs ${(s.blockSize/2).toFixed(4)}" and a diagonal ${(d.center).toFixed(4)}". Preserve 1/4 inch beyond the corner square's inner point on that diagonal.`,
      `Final assembly: fold and mark the centre of every centre-square edge and each setting triangle's long diagonal. Sew the long diagonals of two opposite setting units to opposite centre-square edges, matching midpoints and finished seam endpoints. Press toward the centre. Add the remaining two setting units to the other opposite sides with two full straight seams. Corner squares face outward; keep the diamond unpieced. Handle bias triangle edges gently, without pulling or sliding the iron.`,
      `Square up to ${(s.blockSize+SEAM).toFixed(4)}" unfinished, keeping the diamond's four points at the side midpoints with 1/4 inch beyond each point. Make and measure one test block before chain-piecing the quilt. Use a consistent quarter-inch seam.`,
    );
    if (windowSash > 0) {
      const count = Math.max(0, blocksAcross-1)*blocksDown + Math.max(0, blocksDown-1)*blocksAcross;
      if (count) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", count, s.blockSize+SEAM, windowSash+SEAM, s.fabricWidth);
      notes.push(`Join blocks with Fabric ${fabric("sashing")} strips only BETWEEN blocks. Piece horizontal runs from the listed strips; no outer sashing frame. Add the optional border last.`);
    } else notes.push("Join Art Square blocks edge to edge; the third-fabric corner squares form four-patches where blocks meet. Add the optional border last.");
  } else if (s.pattern === "brick-work") {
    const d = brickWorkDimensions(s.blockSize);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Brick Work section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const bars = fabric("bars"), squares = fabric("squares"), bg = fabric("background");
    const ex = (v: number) => v.toFixed(3);
    addRails(reqs[bars], "Brick bars (cut as one continuous rectangle)||trim to exact size before sewing", 4 * blockCount, d.barBlankLength, d.squareBlank, s.fabricWidth);
    addSquares(reqs[squares], "Accent squares||trim to exact size before sewing", 8 * blockCount, d.squareBlank, s.fabricWidth);
    addRails(reqs[bg], "Centre background bar (one continuous rectangle)||trim to exact size before sewing", blockCount, d.barBlankLength, d.squareBlank, s.fabricWidth);
    addSquares(reqs[bg], "Centre background squares||trim to exact size before sewing", 2 * blockCount, d.squareBlank, s.fabricWidth);
    addSquares(reqs[bg], "Setting triangle squares||cut TWICE diagonally; twelve triangles per block", 3 * blockCount, d.settingBlank, s.fabricWidth);
    addSquares(reqs[bg], "Corner triangle squares||cut ONCE diagonally; four triangles per block", 2 * blockCount, d.cornerBlank, s.fabricWidth);
    notes.push(
      `Brick Work is sewn on point: per block four continuous Fabric ${bars} brick bars, eight Fabric ${squares} accent squares, one continuous Fabric ${bg} centre bar, two Fabric ${bg} centre squares, twelve setting triangles and four corner triangles. Bars are cut as single rectangles, never pieced from squares. All seams are straight; no Y-seams.`,
      `Per block: cut four Fabric ${bars} bars and one Fabric ${bg} centre bar at ${d.squareBlank}" × ${d.barBlankLength}", trimming each to exactly ${ex(d.squareExact)}" × ${ex(d.barExactLength)}". Cut eight Fabric ${squares} and two Fabric ${bg} squares at ${d.squareBlank}", trimmed to ${ex(d.squareExact)}". The finished small square is ${ex(d.unit)}" (block ÷ 4√2), so the rounded blanks are a hair oversize on purpose.`,
      `Setting and corner triangles: cut three Fabric ${bg} squares at ${d.settingBlank}" TWICE diagonally for twelve setting triangles, and two at ${d.cornerBlank}" ONCE diagonally for four corner triangles. Both keep the straight grain on the outside edge of the block, so the block will not stretch. They are cut generously; you trim the block at the end.`,
      `Centre: sew a Fabric ${squares} square to each side of a Fabric ${bg} square (accent / background / accent). Make two. Sew one to each long side of the Fabric ${bg} centre bar, with the bar running the full height. Press toward the bar. This is the centre diamond.`,
      `Middle band: sew a corner triangle to the outer edge of each accent tip square. For the two side columns, sew a setting triangle above and below a tip square (corner triangle facing out). Join, in order: side column, brick bar, centre diamond, brick bar, side column, with the bars running the full height of the centre. Press toward the bars.`,
      `Top and bottom sections (make two): row 1 is setting triangle / tip square (corner triangle facing out) / setting triangle; row 2 is setting triangle / brick bar / setting triangle. Sew the rows, press, then join row 1 to row 2, centring the tip on the bar.`,
      `Sew the top and bottom sections to the long edges of the middle band, matching the bar ends. Square up to ${(s.blockSize + SEAM).toFixed(2)}" unfinished, leaving 1/4 inch beyond the tip and bar points. Make and measure one test block before chain-piecing.`,
    );
    if (windowSash > 0) {
      const count = Math.max(0, blocksAcross - 1) * blocksDown + Math.max(0, blocksDown - 1) * blocksAcross;
      if (count) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", count, s.blockSize + SEAM, windowSash + SEAM, s.fabricWidth);
      notes.push(`Join blocks with Fabric ${fabric("sashing")} strips only BETWEEN blocks; no outer sashing frame. Add the optional border last.`);
    } else notes.push("Join Brick Work blocks edge to edge; the accent tips meet at block edges and form a secondary diamond where four blocks meet. Add the optional border last.");
  } else if (s.pattern === "album-five-patch") {
    const d = albumFivePatchDimensions(s.blockSize);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Album 5 Patch section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), light = fabric("light"), bars = fabric("bars");
    addRails(reqs[dark], "Centre rail oversized blanks||trim with the full-size rail template", 2 * blockCount, d.railBlankLength, d.railBlankWidth, s.fabricWidth);
    addRails(reqs[light], "Centre rail oversized blanks||trim with the full-size rail template", blockCount, d.railBlankLength, d.railBlankWidth, s.fabricWidth);
    addRails(reqs[bars], "Continuous accent bar oversized blanks||trim with the full-size bar template", 4 * blockCount, d.barBlankLength, d.barBlankWidth, s.fabricWidth);
    for (const f of [dark, light]) addSquares(reqs[f], "Corner two-at-a-time HST starting squares", 2 * blockCount, d.hstBlank, s.fabricWidth);
    addSquares(reqs[light], "Corner setting triangle squares||cut ONCE diagonally; eight triangles per block", 4 * blockCount, d.cornerTriangleBlank, s.fabricWidth);
    addSquares(reqs[light], "Bar-end setting triangle squares||cut ONCE diagonally; four triangles per block", 2 * blockCount, d.capBlank, s.fabricWidth);
    const exact = (v: number) => v.toFixed(4);
    notes.push(
      `Album 5 Patch is a three-rail square set on point. Long rails and bars are rectangular, cut on straight grain, NOT bias strips or mitered pieces. The block uses three centre rails, four continuous accent bars, four corner HSTs, eight corner-setting triangles and four smaller bar-end triangles. All seams are straight; no Y-seams or partial seams.`,
      `Download the full-size cutting templates. Print at Actual size / 100%, never Fit, and measure the 1-inch calibration square. Large blocks may require a larger sheet or the printer's tiled/poster mode at 100%. Solid outlines include a true 1/4-inch allowance; dashed lines are finished seam lines. Mark their endpoints. Rounded-up eighth-inch rectangle blanks include trimming waste; do not sew them at the listed blank widths without trimming, because the on-point geometry uses square roots.`,
      `Per block: cut two Fabric ${dark} and one Fabric ${light} centre-rail blanks at ${d.railBlankWidth}" × ${d.railBlankLength}", and four Fabric ${bars} accent-bar blanks at ${d.barBlankWidth}" × ${d.barBlankLength}". Trim with the templates. Exact rail cuts are ${exact(d.rail + SEAM)}" × ${exact(d.panel + SEAM)}"; exact bar cuts are ${exact(d.bar + SEAM)}" × ${exact(d.panel + SEAM)}". Align the long edges with the fabric grain.`,
      `Centre: sew the three rails along their long edges, dark / light / dark, with accurate 1/4-inch seams. Press toward the dark rails without sliding the iron. The centre square measures ${exact(d.panel + SEAM)}" unfinished. Turn it on point so the middle rail runs from bottom-left to top-right, as in the preview. Its orientation, not bias cutting, creates the diagonal strips.`,
      `Corner HSTs: pair two Fabric ${dark} and two Fabric ${light} squares at ${d.hstBlank}" per block. Mark a diagonal, sew 1/4 inch on both sides, cut on the marked line, and press. Trim the four HSTs with the corner-HST template to ${exact(d.corner + SEAM)}" unfinished. The dark half points toward the centre of the block; the light half occupies the outside corner.`,
      `Cut four Fabric ${light} squares at ${d.cornerTriangleBlank}" ONCE diagonally for eight corner-setting triangles. Sew one triangle to each of the two HST edges adjoining its dark triangle: add the first, press, then add the second. Match the finished seam endpoints, allowing triangle tips to overhang; do not match raw points. Each assembly is a large right triangle with the HST at its right-angle corner. Trim with the pieced-corner-triangle template, aligning its dashed ${exact(2 * d.corner)}" legs with the outside finished edges and preserving 1/4 inch beyond the dark point on its long edge.`,
      `Sew one pieced corner triangle's long diagonal edge to the OUTER long edge of each accent bar, matching midpoints and seam endpoints. Press toward the bar. Make four corner/bar units; the dark corner triangles face the bars. Keep the bars continuous.`,
      `Cut two Fabric ${light} squares at ${d.capBlank}" ONCE diagonally for four bar-end setting triangles; trim with their template. These have finished short legs ${exact(d.bar)}" and a finished hypotenuse ${exact(d.corner)}". Add one cap to BOTH short ends of two opposite corner/bar units. Each cap's SHORT LEG joins a bar end; its hypotenuse becomes part of the outside block edge. Leave the other two corner/bar units uncapped. Trim capped assemblies with the extended-corner-triangle template; finished outside legs are ${exact(3 * d.corner)}".`,
      `Final assembly: join the two UNCAPPED corner/bar units to the top-left and bottom-right sides of the centre square first. Their bar inner long edges match the centre-square edges. Then join the two CAPPED units to the remaining top-right and bottom-left sides, making two uninterrupted straight seams across the full edges. Match seam-line endpoints and pin bar intersections; triangle points overhang the raw edges until sewn. Press bulky seams open. Handle diagonal edges gently, starch before cutting if desired, and never pull bias edges to fit.`,
      `Check the finished Album 5 Patch block measures ${(s.blockSize + SEAM).toFixed(3)}" square unfinished, with 1/4 inch beyond each outer design point. Make and measure one test block before chain-piecing the quilt; use the same accurate quarter-inch seam throughout.`,
    );
    if (windowSash > 0) {
      const count = Math.max(0, blocksAcross - 1) * blocksDown + Math.max(0, blocksDown - 1) * blocksAcross;
      if (count) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", count, s.blockSize + SEAM, windowSash + SEAM, s.fabricWidth);
      notes.push(`Join blocks with Fabric ${fabric("sashing")} strips only BETWEEN blocks. Piece horizontal runs from the listed strips; no outer sashing frame. Add the optional border last.`);
    } else notes.push("Join Album 5 Patch blocks edge to edge in the same orientation, then add the optional border.");
  } else if (s.pattern === "alaska") {
    const inner = s.blockSize / 6;
    const outer = s.blockSize / 4;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Alaska section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const dark = fabric("dark"), light = fabric("light"), cross = fabric("cross");
    const peach = fabric("peach"), coral = fabric("coral"), diamond = fabric("diamond"), edge = fabric("edge");
    addSquares(reqs[cross], "Central cross squares", 4 * blockCount, inner + SEAM, s.fabricWidth);
    for (const f of [dark, light]) {
      addSquares(reqs[f], "Inner two-at-a-time HST starting squares", 2 * blockCount, inner + HST_EXTRA, s.fabricWidth);
      // Cut triangle blanks directly so an odd block count never underbuys.
      addSquares(reqs[f], "Centre hourglass quarter-square triangle blanks||cut TWICE diagonally; use two triangles per block", Math.ceil(blockCount / 2), inner + 1.25, s.fabricWidth);
    }
    for (const f of [peach, coral]) {
      addSquares(reqs[f], "Outer two-at-a-time HST starting squares", 2 * blockCount, outer + HST_EXTRA, s.fabricWidth);
      addSquares(reqs[f], "Outer side half-square triangle blanks||cut ONCE diagonally; four triangles per block", 2 * blockCount, outer + HST_EXTRA, s.fabricWidth);
    }
    for (const f of [diamond, edge])
      addSquares(reqs[f], "Outer side quarter-square triangle blanks||cut TWICE diagonally; eight triangles per block", 2 * blockCount, outer + 1.25, s.fabricWidth);
    notes.push(
      `Alaska is distinct from Alaska Homestead. The central nine-patch occupies half the block: its cells finish ${inner.toFixed(3)}". The outer corner and split-triangle units finish ${outer.toFixed(3)}". Use straight 1/4" seams throughout; no Y-seams are needed.`,
      `Central panel: pair two Fabric ${dark} and two Fabric ${light} HST starting squares per block at ${(inner + HST_EXTRA).toFixed(3)}". Mark a diagonal, sew 1/4" either side, cut on the line, press and trim the four HSTs to ${(inner + SEAM).toFixed(3)}". Arrange dark triangles toward the top in both top corners and toward the bottom in both bottom corners, matching the preview.`,
      `Centre hourglass: cut the listed Fabric ${dark} and ${light} squares at ${(inner + 1.25).toFixed(3)}" TWICE diagonally. Each blank gives four quarter-square triangles; use two of each fabric per block and keep any spare pair from an odd block count. Join one dark and one light triangle on a short edge twice, then join those pairs along their long edges. Trim to ${(inner + SEAM).toFixed(3)}" with the intersection centred: dark triangles LEFT and RIGHT, light triangles TOP and BOTTOM.`,
      `Sew the central panel in three rows: HST / Fabric ${cross} solid square / HST; solid square / hourglass / solid square; HST / solid square / HST. The four solid squares are cut at ${(inner + SEAM).toFixed(3)}". Press adjacent rows in opposite directions and join, keeping 1/4" beyond triangle points. The panel measures ${(s.blockSize / 2 + SEAM).toFixed(3)}" unfinished.`,
      `Outer corners: pair the Fabric ${peach} and ${coral} HST starting squares at ${(outer + HST_EXTRA).toFixed(3)}"; make four HSTs per block and trim to ${(outer + SEAM).toFixed(3)}". In the top-left and bottom-right corners the seam runs top-left to bottom-right; in the other corners it runs top-right to bottom-left. Fabric ${peach} is above the diagonal in the left corners and below it in the right corners.`,
      `Outer side units: cut the separate Fabric ${peach}/${coral} half-square blanks ONCE diagonally (four large triangles of each per block). Cut the Fabric ${diamond}/${edge} blanks at ${(outer + 1.25).toFixed(3)}" TWICE diagonally (eight small triangles of each per block). Join one diamond triangle and one edge triangle along a short edge to form a half-square triangle, then join to one large contrast triangle along the long diagonal. Make four units with each contrast, eight total, and trim to ${(outer + SEAM).toFixed(3)}". These are three-triangle squares, not ordinary HSTs.`,
      `Pair two side units so their Fabric ${diamond} triangles meet to form a diamond and the Fabric ${edge} triangles lie along the outside edge. For the top pair, Fabric ${peach} is bottom-left and Fabric ${coral} bottom-right; rotate that pair clockwise for the right, bottom and left sides. Each pair measures ${(s.blockSize / 2 + SEAM).toFixed(3)}" × ${(outer + SEAM).toFixed(3)}".`,
      `Join the left and right side pairs to the central panel. Sew the top band as corner / top side pair / corner and the bottom band the same way. Join the three bands, pinning the diamond tips and all intersections. Press bulky seams open and avoid stretching exposed bias edges. The completed Alaska block measures ${(s.blockSize + SEAM).toFixed(3)}" unfinished.`,
    );
    if (windowSash > 0) {
      const count = Math.max(0, blocksAcross - 1) * blocksDown + Math.max(0, blocksDown - 1) * blocksAcross;
      if (count) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", count, s.blockSize + SEAM, windowSash + SEAM, s.fabricWidth);
      notes.push(`Join Alaska blocks with Fabric ${fabric("sashing")} strips only BETWEEN blocks. Piece horizontal runs from the listed strips; do not add an outer sashing frame. Add the optional border last.`);
    } else notes.push("Join Alaska blocks edge to edge in the same orientation, then add the optional border. Do not rotate the central hourglass away from its dark left/right orientation.");
  } else if (s.pattern === "chocolate-cake") {
    const u = s.blockSize / 6;
    const unitCut = 2 * u + SEAM;
    const railHeight = u + SEAM;
    const diamondCut = 2 * u / Math.SQRT2 + SEAM;
    const triangleCut = u + HST_EXTRA;
    const gooseLarge = 2 * u + 1.25;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Chocolate Cake section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const frame = fabric("frame"), points = fabric("points"), center = fabric("center"), bg = fabric("background");
    addSquares(reqs[center], "Centre squares", blockCount, unitCut, s.fabricWidth);
    addSquares(reqs[frame], "Corner diamond squares", 4 * blockCount, diamondCut, s.fabricWidth);
    addRails(reqs[frame], "Continuous framing bars", 4 * blockCount, unitCut, railHeight, s.fabricWidth);
    addSquares(reqs[bg], "Diamond corner triangle squares||cut each ONCE diagonally to yield two triangles", 8 * blockCount, triangleCut, s.fabricWidth);
    addSquares(reqs[points], "Four-at-a-time flying-geese large squares", blockCount, gooseLarge, s.fabricWidth);
    addSquares(reqs[bg], "Four-at-a-time flying-geese wing squares", 4 * blockCount, triangleCut, s.fabricWidth);
    notes.push(
      `Chocolate Cake uses a 6×6 design assembled as nine square units: four square-in-a-square corners, four flying-geese-and-bar side units, and one centre square. Each unit finishes ${(2 * u).toFixed(3)}" square. Keep the diamonds and framing bars unpieced; no Y-seams are needed.`,
      `Per block, cut one Fabric ${center} centre square at ${unitCut.toFixed(3)}"; four Fabric ${frame} diamond squares at ${diamondCut.toFixed(3)}" and four continuous bars at ${railHeight.toFixed(3)}" × ${unitCut.toFixed(3)}". The diamond square size is (block size ÷ 3 ÷ √2) + 1/2"; keep this precision rather than rounding down.`,
      `Corner units: cut eight Fabric ${bg} squares per block at ${triangleCut.toFixed(3)}" and cut each ONCE diagonally to make sixteen triangles. Mark midpoints of the diamond square edges and triangle long edges. Match midpoints right sides together; sew triangles to two opposite sides with 1/4" seams, press outward, then add the other two. Do not stretch the bias edges. Trim each of the four units to ${unitCut.toFixed(3)}" square, keeping 1/4" beyond all four diamond tips.`,
      `Flying geese — four at a time with no discarded stitch-and-flip corners: use one Fabric ${points} large square at ${gooseLarge.toFixed(3)}" and four Fabric ${bg} small squares at ${triangleCut.toFixed(3)}" per block. Draw one diagonal on every small square. Place two on opposite corners of the large square, right sides together, with the marked lines aligned and small squares overlapping at the middle. Sew 1/4" on each side of the line, cut on the line and press the wings outward.`,
      `Place one remaining small square on the unfilled corner of each resulting unit. Sew 1/4" on both sides of its diagonal, cut on the line and press outward. This yields four geese. Remove dog ears and check each measures ${unitCut.toFixed(3)}" × ${railHeight.toFixed(3)}", with 1/4" beyond the triangle tip. These standard starting sizes require accurate scant 1/4" seams; check one set before chain-piecing the rest.`,
      `Side units: sew the long base of each goose to one continuous framing bar, with the triangle pointing AWAY from the bar. Press toward the bar. Each side unit measures ${unitCut.toFixed(3)}" square unfinished.`,
      `Arrange three rows: diamond corner / top side unit / diamond corner; left side unit / centre square / right side unit; diamond corner / bottom side unit / diamond corner. Rotate side units so all geese point toward the OUTSIDE block edges and all bars face the centre. Sew units into rows, press the top and bottom row seams toward the corners and the middle row seams toward the centre, then nest and pin intersections before joining rows. Press row seams open to reduce bulk. Check the block measures ${(s.blockSize + SEAM).toFixed(3)}" square unfinished.`,
    );
    if (windowSash > 0) {
      const count = Math.max(0, blocksAcross - 1) * blocksDown + Math.max(0, blocksDown - 1) * blocksAcross;
      if (count) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", count, s.blockSize + SEAM, windowSash + SEAM, s.fabricWidth);
      notes.push(`Join blocks with Fabric ${fabric("sashing")} sashing only between blocks. Piece horizontal sashing runs from the listed block-length strips; there is no outer sashing frame. Add the optional border last.`);
    } else notes.push("Join Chocolate Cake blocks edge to edge in the same orientation, protecting the diamond and goose points. Add the optional border last.");
  } else if (s.pattern === "fifty-four-forty-or-fight") {
    const u = s.blockSize / 3;
    const patch = s.blockSize / 6 + SEAM;
    const blank = u + 1;
    const sideWidth = u / 2 + 1;
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing 54-40 or Fight section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const points = fabric("points"), accent = fabric("accent"), background = fabric("background");
    addSquares(reqs[accent], "Four-patch contrast squares", 10 * blockCount, patch, s.fabricWidth);
    addSquares(reqs[background], "Four-patch background squares", 10 * blockCount, patch, s.fabricWidth);
    addSquares(reqs[background], "V-block center template blanks", 4 * blockCount, blank, s.fabricWidth);
    addRails(reqs[points], "V-block side template blanks", 8 * blockCount, blank, sideWidth, s.fabricWidth);
    notes.push(
      `Each 54-40 or Fight block uses five four-patches and four triangle-in-a-square (V-block) units. These narrow triangles are NOT HSTs: do not use the two-at-a-time HST method or cut the side blanks corner to corner.`,
      `Cut ten Fabric ${accent} and ten Fabric ${background} squares per block at ${patch.toFixed(3)}". Cut four Fabric ${background} center blanks at ${blank.toFixed(3)}" square and eight Fabric ${points} side blanks at ${sideWidth.toFixed(3)}" × ${blank.toFixed(3)}" per block. Each blank yields ONE template triangle; yardage includes the offcuts.`,
      `Download the full-size V-block templates below. Print at 100% / Actual size, never Fit to page, and verify the 1" test square. Templates include 1/4" seam allowances and clipped dog ears. A finished V-block is ${u.toFixed(3)}" square; trim assembled units to ${(u + SEAM).toFixed(3)}" unfinished.`,
      `Cut center triangles with the base on straight grain. Stack side blanks in pairs right sides together and cut with ONE side template to obtain mirrored left and right triangles; or cut four of each handed template per block. Match template seam-line endpoints, not raw tips. Sew the first side to the center with a 1/4" seam, press toward the side, then sew and press the second side. Preserve 1/4" beyond the center point when trimming.`,
      `Make five four-patches from two contrast and two background squares each. Sew pairs, press toward contrast, then join pairs with seams nested. Each unit measures ${(u + SEAM).toFixed(3)}" unfinished. In the top-left, center and bottom-right units, background occupies the top-left and bottom-right squares; reverse this in the top-right and bottom-left units.`,
      `Arrange three rows: four-patch / V-block / four-patch; V-block / four-patch / V-block; four-patch / V-block / four-patch. Rotate the V-blocks so the background triangle tips all point toward the center four-patch. Join units into rows, then join rows with a 1/4" seam, pinning intersections and protecting triangle points. Square to ${(s.blockSize + SEAM).toFixed(3)}" unfinished. Keep every block in the same orientation for the secondary lattice.`,
    );
    if (windowSash > 0) {
      const count = Math.max(0, blocksAcross - 1) * blocksDown + Math.max(0, blocksDown - 1) * blocksAcross;
      if (count) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", count, s.blockSize + SEAM, windowSash + SEAM, s.fabricWidth);
      notes.push(`Sew Fabric ${fabric("sashing")} strips between blocks, then piece the horizontal sashing runs from the same block-length strips and join rows. No outer sashing frame. Add the optional border last.`);
    } else notes.push("Join blocks edge to edge for the secondary lattice; add the optional outer border last.");
  } else if (s.pattern === "attic-window") {
    // Reference exploded view: upper pane/casing row, lower HST/sill row.
    // Odd block counts need one extra two-at-a-time HST, never half a square.
    const u = s.blockSize / 3;
    const paneCut = 2 * u + SEAM;
    const shadowCut = u + SEAM;
    const hstCut = u + HST_EXTRA;
    const pairs = Math.ceil(blockCount / 2);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(section => section.id === id);
      if (!section) throw new Error(`Missing Attic Window section: ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const pane = fabric("pane"), casing = fabric("casing"), sill = fabric("sill");
    addSquares(reqs[pane], "Pane squares", blockCount, paneCut, s.fabricWidth);
    addRails(reqs[casing], "Left casing rectangles", blockCount, paneCut, shadowCut, s.fabricWidth);
    addRails(reqs[sill], "Bottom sill rectangles", blockCount, paneCut, shadowCut, s.fabricWidth);
    addSquares(reqs[casing], "Miter HST starting squares", pairs, hstCut, s.fabricWidth);
    addSquares(reqs[sill], "Miter HST starting squares", pairs, hstCut, s.fabricWidth);
    notes.push(
      `Each Attic Window block has one pane square, one left casing rectangle, one bottom sill rectangle and one half-square-triangle miter. The pane finishes at ${(2 * u).toFixed(2)}\" square; the shadows finish ${(u).toFixed(2)}\" wide. This matches the reference using straight seams, with no Y-seams.`,
      `Cutting per block: one Fabric ${pane} pane square at ${paneCut.toFixed(2)}\"; one Fabric ${casing} casing and one Fabric ${sill} sill rectangle, each ${shadowCut.toFixed(2)}\" × ${paneCut.toFixed(2)}\". Keep each rectangle continuous — do not sub-cut it into smaller squares.`,
      `Miter corners: cut ${pairs} starting squares each of Fabrics ${casing} and ${sill} at ${hstCut.toFixed(3)}\". Pair one of each right sides together, mark a diagonal, sew 1/4\" on both sides, then cut on the marked line. Open, press toward the darker fabric and trim to ${shadowCut.toFixed(2)}\" square. Make ${pairs * 2} HSTs; use ${blockCount}${blockCount % 2 ? " and set aside the one spare" : ""}.`,
      `Upper row: place the casing rectangle vertically to the LEFT of the pane square. Sew their matching ${paneCut.toFixed(2)}\" edges with a 1/4\" seam and press toward the casing. The row measures ${(s.blockSize + SEAM).toFixed(2)}\" wide × ${paneCut.toFixed(2)}\" tall.`,
      `Lower row: orient the miter HST with Fabric ${casing} in its upper-left triangle and Fabric ${sill} in its lower-right triangle, so its diagonal rises from the block's bottom-left toward the pane. Sew the HST to the LEFT end of the horizontal sill rectangle. Press toward the sill.`,
      `Join the lower row beneath the upper row. Pin where the pane/casing seam meets the HST/sill seam; the two shadow fabrics should meet cleanly at the pane corner. Press the joining seam open and square the block to ${(s.blockSize + SEAM).toFixed(2)}\" unfinished (${s.blockSize}\" finished). Keep all blocks facing the same way, with panes top-right.`,
      `Quilt layout: ${sashWidth > 0 ? "place sashing only between windows" : "sew the windows edge to edge for the repeating shadowbox effect"}. Add the optional outer border last.`,
    );
    if (sashWidth > 0) {
      const totalSash = Math.max(0, blocksAcross - 1) * blocksDown + Math.max(0, blocksDown - 1) * blocksAcross;
      if (totalSash > 0) addRails(reqs[fabric("sashing")], "Sashing strips between blocks", totalSash, s.blockSize + SEAM, sashWidth + SEAM, s.fabricWidth);
      notes.push(`Sashing: cut ${totalSash} rectangles of Fabric ${fabric("sashing")} at ${(sashWidth + SEAM).toFixed(2)}\" × ${(s.blockSize + SEAM).toFixed(2)}\". Sew vertical strips between blocks in each row; join horizontal strips into rows with seams aligned to block edges, then sew them between block rows. No outer sashing frame.`);
    }
  } else if (s.pattern === "domino-chicken-foot") {
    // 5×5 grid: 12 HSTs (4 A/B, 4 A/C, 4 B/C, all two at a time), 5 plain A
    // squares, and a B ring around the centre. Rows 1 and 3 hold three B cells
    // side by side, so each is cut as one continuous 1×3 strip (fewer seams,
    // flatter block); row 2 keeps its two B squares.
    const unitFinished = s.blockSize / 5;
    const sqCut = unitFinished + SEAM;
    const barCut = 3 * unitFinished + SEAM;
    const hstCut = unitFinished + HST_EXTRA;
    const fa = (s.assignments["bg"] ?? "A") as FabricKey;
    const fb = (s.assignments["primary"] ?? "B") as FabricKey;
    const fc = (s.assignments["accent"] ?? "C") as FabricKey;
    const sq: Partial<Record<FabricKey, number>> = {};
    sq[fa] = (sq[fa] ?? 0) + blockCount * 5;
    sq[fb] = (sq[fb] ?? 0) + blockCount * 2;
    for (const f of ALL_FABRIC_KEYS) {
      if (sq[f]) addSquares(reqs[f], "Plain squares", sq[f]!, sqCut, s.fabricWidth);
    }
    addRails(reqs[fb], "Ring bars (continuous 1×3)", blockCount * 2, barCut, sqCut, s.fabricWidth);
    const hst: Partial<Record<FabricKey, number>> = {};
    for (const f of [fa, fb, fc]) hst[f] = (hst[f] ?? 0) + blockCount * 4;
    for (const f of ALL_FABRIC_KEYS) {
      if (hst[f]) addSquares(reqs[f], "HST starting squares", hst[f]!, hstCut, s.fabricWidth);
    }
    const sz = sqCut.toFixed(2);
    notes.push(
      `Each Domino Chicken Foot block is a 5 × 5 grid of ${unitFinished.toFixed(2)}" finished units: a Fabric ${fb} ring around a Fabric ${fa} centre, Fabric ${fa} squares at the middle of each edge, and 12 half-square triangles around the outside.`,
      `Cutting per block: 5 Fabric ${fa} squares and 2 Fabric ${fb} squares at ${sz}" × ${sz}"; 2 Fabric ${fb} bars at ${sz}" × ${barCut.toFixed(2)}" (keep these in one piece — do not cut them into squares); and 4 triangle starting squares each of Fabrics ${fa}, ${fb} and ${fc} at ${hstCut.toFixed(3)}".`,
      `Half-square triangles (12 per block, made two at a time): pair the starting squares right sides together as 2 × Fabric ${fa}/${fb}, 2 × Fabric ${fa}/${fc} and 2 × Fabric ${fb}/${fc}. Draw a diagonal on the lighter square, sew 1/4" on both sides, cut on the line, press toward the darker fabric and trim each to ${sz}" square. You get 4 triangles of each pairing.`,
      `Lay out the rows (Fabric ${fc} always points out toward the block edges). Top row: ${fb}/${fc} corner, ${fa}/${fb} triangle, ${fa} square, ${fa}/${fb} triangle, ${fb}/${fc} corner — the ${fb} halves of the two middle triangles sit next to the bar below. Row 2: ${fa}/${fc} triangle, ${fb} bar, ${fa}/${fc} triangle. Row 3: ${fa}, ${fb}, ${fa}, ${fb}, ${fa} squares. Rows 4 and 5 mirror rows 2 and 1 (turn the layout of the top half upside down).`,
      `Sew each row, pressing rows 1, 3 and 5 to the right and rows 2 and 4 to the left so the seams nest, then join the rows pinning at each seam. Every finished block should measure ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      notes.push(`Sashing: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" from Fabric ${sashFab} — ${vSash} vertical and ${hSash} horizontal. Sew strips only between blocks; add the optional border last.`);
    }
  } else if (s.pattern === "rail-fence") {
    // Each block = 3 rails. Each rail finishes at (blockSize/3) tall × blockSize wide.
    // Cut size: (blockSize/3 + 0.5)" tall × (blockSize + 0.5)" long.
    // We cut full-fabric-width strips at the rail-cut height, then sub-cut
    // them into block-length rails — the most efficient way to piece rails.
    const railFinished = s.blockSize / 3;
    const railCutHeight = railFinished + SEAM;
    const railCutLength = s.blockSize + SEAM;
    const r1 = (s.assignments["rail1"] ?? "A") as FabricKey;
    const r2 = (s.assignments["rail2"] ?? "B") as FabricKey;
    const r3 = (s.assignments["rail3"] ?? "C") as FabricKey;
    // Group rails by fabric so two rails sharing a fabric share strips.
    const railFabrics: Record<FabricKey, number> = {} as Record<FabricKey, number>;
    for (const f of [r1, r2, r3] as FabricKey[]) {
      railFabrics[f] = (railFabrics[f] ?? 0) + blockCount;
    }
    // Skip rail yardage entirely when the user is sourcing block fabric from
    // a jelly roll — the precut planner handles rails. Sashing/border math
    // below still runs because those come from yardage bolts.
    const fromJellyRoll = s.fabricSource === "jelly-roll";
    if (!fromJellyRoll) {
      for (const fab of ALL_FABRIC_KEYS) {
        const railsNeeded = railFabrics[fab];
        if (!railsNeeded) continue;
        addRails(
          reqs[fab],
          `${railsNeeded} rails (Fabric ${fab})`,
          railsNeeded,
          railCutLength,
          railCutHeight,
          s.fabricWidth,
        );
      }
    }
    const railsPerStrip = Math.max(
      1,
      Math.floor((s.fabricWidth - SELVAGE_TRIM) / railCutLength),
    );
    notes.push(
      `Each block = 3 rails. Cut each rail at ${railCutHeight.toFixed(2)}" tall × ${railCutLength.toFixed(2)}" long (finished ${railFinished.toFixed(2)}" × ${s.blockSize}" + 1/2" for seam allowance).`,
    );
    notes.push(
      `Cutting strategy: cut full-width strips ${railCutHeight.toFixed(2)}" tall across the bolt, then sub-cut each strip into ${railsPerStrip} rails of ${railCutLength.toFixed(2)}" long.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${blockCount} rails of Fabric ${r1} (top), ${blockCount} of Fabric ${r2} (middle), ${blockCount} of Fabric ${r3} (bottom).`,
    );
    notes.push(
      `To sew one block: place the top rail and the middle rail right sides together (RST), lining up one long edge. Sew that edge with a 1/4" seam, then unfold and press the seam toward the middle rail. Now place the bottom rail on top of the middle rail RST, line up the long edge, sew, unfold, and press toward the bottom rail. You now have one finished block with three stripes.`,
    );
    notes.push(
      `Layout tip: rotate every other block 90° (alternating horizontal and vertical) when arranging — that's what gives Rail Fence its classic woven look.`,
    );

    // Optional sashing between blocks (Rail Fence).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Rail Fence Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} 3-rail blocks following the steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid, rotating every other block 90° for the woven look. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. Add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "log-cabin") {
    // Log Cabin construction (traditional spiral, light/dark diagonal split):
    //   centerFinished = blockSize / 4   (the small "hearth" square)
    //   logFinished    = blockSize / 8   (every log is the same width)
    //   3 rounds of 4 logs = 12 logs per block
    //   block size after 3 rounds = c + 6w = blockSize/4 + 3*blockSize/4 = blockSize ✓
    //
    // Logs go around in a spiral (right, top, left, bottom, then repeat).
    // They come in equal-length pairs — one DARK, one LIGHT — with length
    // stepping +logFinished between successive pairs:
    //   Dark  lengths (finished): c, c+w, c+2w, c+3w, c+4w, c+5w  (6 logs/block)
    //   Light lengths (finished): c+w, c+2w, c+3w, c+4w, c+5w, c+6w  (6 logs/block)
    // Two adjacent sides end up dark, the opposite two end up light — the
    // classic Log Cabin diagonal.
    const centerFinished = s.blockSize / 4;
    const logFinished = s.blockSize / 8;
    const ROUNDS = 3;
    const logCount = 4 * ROUNDS; // 12 logs per block
    const logCutWidth = logFinished + SEAM;
    const centerCut = centerFinished + SEAM;

    const centerFab = (s.assignments["center"] ?? "A") as FabricKey;
    const lightFab = (s.assignments["light"] ?? "B") as FabricKey;
    const darkFab = (s.assignments["dark"] ?? "C") as FabricKey;

    // 1 center square per block.
    addSquares(reqs[centerFab], "Center 'hearth' squares", blockCount, centerCut, s.fabricWidth);

    // Build the per-fabric list of log lengths (finished). Steps i = 0..5 for
    // dark, 1..6 for light — equivalent to "stepCount" logs per fabric.
    const stepCount = 2 * ROUNDS; // 6 logs per fabric per block
    type Bucket = { lenCut: number; lenFinished: number; count: number };
    const bucketize = (offsetW: number): Bucket[] => {
      const buckets: Bucket[] = [];
      for (let i = 0; i < stepCount; i++) {
        const lenFinished = centerFinished + (i + offsetW) * logFinished;
        const lenCut = lenFinished + SEAM;
        buckets.push({ lenFinished, lenCut, count: blockCount });
      }
      return buckets;
    };
    // Dark starts at c (offset 0), Light starts at c+w (offset 1).
    const fabricLogs: Partial<Record<FabricKey, Bucket[]>> = {};
    const addToFabric = (fab: FabricKey, more: Bucket[]) => {
      const existing = fabricLogs[fab] ?? [];
      // Merge by length (in case dark & light share a fabric, or center === log).
      for (const b of more) {
        const hit = existing.find((e) => Math.abs(e.lenCut - b.lenCut) < 0.001);
        if (hit) hit.count += b.count;
        else existing.push({ ...b });
      }
      fabricLogs[fab] = existing;
    };
    addToFabric(darkFab, bucketize(0));
    addToFabric(lightFab, bucketize(1));

    // For each fabric, sort buckets longest → shortest (helps cutters work
    // through the strip in a predictable order) and add as rectangular cuts.
    for (const fab of ALL_FABRIC_KEYS) {
      const buckets = fabricLogs[fab];
      if (!buckets || buckets.length === 0) continue;
      buckets.sort((a, b) => b.lenCut - a.lenCut);
      for (const bk of buckets) {
        addRails(
          reqs[fab],
          `${bk.count} logs at ${bk.lenCut.toFixed(2)}"`,
          bk.count,
          bk.lenCut,
          logCutWidth,
          s.fabricWidth,
        );
      }
    }

    notes.push(
      `Each block = 1 center square (${centerCut.toFixed(2)}" cut, finished ${centerFinished.toFixed(2)}") + ${logCount} logs (${logCutWidth.toFixed(2)}" tall, lengths ${(centerFinished + SEAM).toFixed(2)}"–${(centerFinished + 6 * logFinished + SEAM).toFixed(2)}").`,
    );
    notes.push(
      `Cutting strategy: cut full-width strips ${logCutWidth.toFixed(2)}" tall and sub-cut into logs at each length your shopping list shows. Cut the center squares from a separate ${centerCut.toFixed(2)}"-tall strip.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${blockCount} centers (Fabric ${centerFab}), ${6 * blockCount} dark logs (Fabric ${darkFab}), ${6 * blockCount} light logs (Fabric ${lightFab}).`,
    );
    notes.push(
      `How to sew one block (the spiral): place the center "hearth" square in front of you, printed side up. Pick up log 1 (dark, ${centerCut.toFixed(2)}" long — the same length as the center). Lay it directly over the center square right sides together (RST), with both right-hand edges lined up exactly. The log will completely cover the center because they're the same length — that's expected; you'll unfold it after sewing. Sew a 1/4" seam along that lined-up right edge only. Unfold the log to the right so it lies flat next to the center (printed sides up). Press the seam toward the new log.`,
    );
    notes.push(
      `Rotate the whole piece a quarter-turn counter-clockwise so what was the top edge is now the right edge. Pick up log 2 (dark, ${(centerFinished + logFinished + SEAM).toFixed(2)}" long — slightly longer because it now needs to span the center plus the first log). Lay it RST along the new right edge, line up that edge, sew a 1/4" seam, unfold, and press toward log 2. Repeat with log 3 (light, ${(centerFinished + logFinished + SEAM).toFixed(2)}") and log 4 (light, ${(centerFinished + 2 * logFinished + SEAM).toFixed(2)}"), each time rotating a quarter-turn first. That's one round of the spiral done. Do two more rounds (8 more logs) the same way to finish the block — always rotate, then add the next log along the current right edge.`,
    );
    notes.push(
      `Color-placement tip: keep the dark logs on the SAME two adjacent sides every round (e.g. top + right) and the light logs on the OTHER two sides (bottom + left). That's what creates the iconic diagonal split — half the finished block looks dark, the other half looks light.`,
    );
    notes.push(
      `Layout tip: arranging the finished blocks so all the dark corners point the same direction creates classic Log Cabin layouts called "Straight Furrows" or "Sunshine and Shadow." Try a few orientations on the floor (or a bed) before sewing the blocks together.`,
    );

    // Optional sashing between blocks only (no cornerstones for Log Cabin).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Log Cabin Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} Log Cabin blocks following the spiral steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid, all rotated the same direction (or arranged into a Straight Furrows / Sunshine and Shadow layout). Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "ohio-star") {
    // Ohio Star construction:
    //   Each block = a 3×3 grid of "units", where unitFinished = blockSize / 3.
    //     - 4 corner units: plain background squares (cut = unitFinished + 0.5")
    //     - 4 edge units:   pieced quarter-square triangles (QSTs) — each has
    //                       2 star triangles on one diagonal + 2 background
    //                       triangles on the other, forming the 8 star points.
    //     - 1 center unit:  plain center square (cut = unitFinished + 0.5")
    //
    // QST construction (standard quilting technique):
    //   To make 4 QST units per block, pair 2 star squares with 2 background
    //   squares — both cut at unitFinished + 1.25" (the "quarter-square trim",
    //   1.25" extra to absorb the bias-cut diagonals on both axes).
    //   Pair RST → draw diagonal → sew 1/4" each side → cut on line → 2 HSTs.
    //   Two HSTs paired with seams nesting opposite → draw the OTHER diagonal
    //   → sew 1/4" each side → cut → 2 QSTs.
    //   Net per block: 2 star + 2 bg "QST squares" yield 4 finished QST units. ✓
    const unitFinished = s.blockSize / 3;
    const plainCut = unitFinished + SEAM;       // corner & center squares
    const qstCut = unitFinished + 1.25;          // bigger square for QST trim

    const starFab = (s.assignments["star"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;
    const centerFab = (s.assignments["center"] ?? "D") as FabricKey;

    // Per-block piece counts:
    const qstStarSquaresPerBlock = 2;
    const qstBgSquaresPerBlock = 2;
    const cornerBgPerBlock = 4;
    const centerPerBlock = 1;

    addSquares(
      reqs[starFab],
      "QST squares (star fabric)",
      qstStarSquaresPerBlock * blockCount,
      qstCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[bgFab],
      "QST squares (background)",
      qstBgSquaresPerBlock * blockCount,
      qstCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[bgFab],
      "Corner squares (background)",
      cornerBgPerBlock * blockCount,
      plainCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[centerFab],
      "Center squares",
      centerPerBlock * blockCount,
      plainCut,
      s.fabricWidth,
    );

    notes.push(
      `Each block = 3×3 grid of units, finished ${unitFinished.toFixed(2)}" each. 4 corners + 1 center are plain squares; 4 edge units are pieced quarter-square triangles (QSTs) that form the 8 star points.`,
    );
    notes.push(
      `Per block, cut: 2 star squares + 2 background squares at ${qstCut.toFixed(2)}" (these become the 4 QST units), 4 background squares at ${plainCut.toFixed(2)}" (corners), and 1 center square at ${plainCut.toFixed(2)}". The QST squares are cut larger to absorb the diagonal bias trim.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${qstStarSquaresPerBlock * blockCount} star QST squares (Fabric ${starFab}), ${qstBgSquaresPerBlock * blockCount} background QST squares + ${cornerBgPerBlock * blockCount} background corners (Fabric ${bgFab}), and ${centerPerBlock * blockCount} center squares (Fabric ${centerFab}).`,
    );
    notes.push(
      `How to make ONE QST unit (you'll repeat this 4 times per block): take one star QST square and one background QST square (both ${qstCut.toFixed(2)}"), place them right sides together (RST), and on the back of the lighter square draw a diagonal line corner-to-corner. Sew a 1/4" seam down the LEFT side of the line, then a second 1/4" seam down the RIGHT side. Cut along the drawn line — you now have 2 half-square triangle (HST) units.`,
    );
    notes.push(
      `Press both HSTs open (seam toward the darker fabric). Now stack the 2 HSTs RST so the star triangle of one sits on the background triangle of the other, and the seams "nest" together (run them under your finger — when they lock into each other you've got it). On the back of the top HST, draw a NEW diagonal line — this one runs perpendicular to the first seam (corner-to-corner across the seam, not along it). Sew 1/4" each side of this new line, cut on the drawn line, unfold, and press. You now have 2 finished QST units, each showing 4 little triangles meeting in the middle: 2 star triangles forming a "bowtie" along one diagonal and 2 background triangles along the other. Trim each QST to ${(unitFinished + SEAM).toFixed(2)}" square.`,
    );
    notes.push(
      `Assemble the block as a 3×3 grid: row 1 = background corner, QST, background corner. Row 2 = QST, center square, QST. Row 3 = background corner, QST, background corner. Turn every QST so its two star triangles sit on the sides that touch the neighbouring corner squares, with background triangles on the outer edge and against the center square — the points then aim outward and the background frames the center. Sew each row across, press, then sew the 3 rows together — the 8 star points should meet cleanly at the center square.`,
    );

    // Optional sashing between blocks only (no cornerstones for Ohio Star).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Ohio Star Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} Ohio Star blocks following the QST + 3×3 steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the stars without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }

  } else if (s.pattern === "flying-geese") {
    // Flying Geese construction (No-Waste 4-at-a-Time method):
    //   Each "goose" finishes 2:1 — twice as wide as it is tall. We stack
    //   2 geese vertically per block, so:
    //     gooseFinishedW = blockSize           (full block width)
    //     gooseFinishedH = blockSize / 2       (half the block height)
    //   That gives 2 geese per block.
    //
    // The No-Waste method makes 4 finished geese units from:
    //     1 LARGE goose square at (gooseFinishedW + 1.25")
    //     4 SMALL sky squares  at (gooseFinishedH + 0.875")
    //   Pair the 4 small sky squares to opposite corners of the large square,
    //   draw diagonals, sew 1/4" each side, cut, press → 4 finished geese.
    //   This is the standard beginner-friendly method and wastes no fabric.
    //
    // Per block we need 2 geese, so 2 blocks share 1 large square set:
    //   geeseSetsPerBlock = 0.5 → ceil(2 * blockCount / 4) large squares
    //   smallSkyPerBlock  = 4 small squares per LARGE square (also pooled).
    const gooseFinishedW = s.blockSize;
    const gooseFinishedH = s.blockSize / 2;
    const largeCut = gooseFinishedW + 1.25;
    const smallCut = gooseFinishedH + 0.875;

    const gooseFab = (s.assignments["goose"] ?? "A") as FabricKey;
    const skyFab = (s.assignments["sky"] ?? "B") as FabricKey;

    // 2 geese per block. Each large square yields 4 finished geese.
    const totalGeese = 2 * blockCount;
    const largeSquaresNeeded = Math.ceil(totalGeese / 4);
    // 4 small sky squares per large square (one per corner).
    const smallSquaresNeeded = largeSquaresNeeded * 4;

    addSquares(
      reqs[gooseFab],
      "Large goose squares",
      largeSquaresNeeded,
      largeCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[skyFab],
      "Small sky squares",
      smallSquaresNeeded,
      smallCut,
      s.fabricWidth,
    );

    notes.push(
      `Each block = 2 geese stacked vertically. Each goose finishes ${gooseFinishedW}" wide × ${gooseFinishedH}" tall (the classic 2:1 ratio).`,
    );
    notes.push(
      `We use the "No-Waste 4-at-a-Time" method: 1 large goose square + 4 small sky squares yields 4 finished geese with zero waste. Across all ${blockCount} blocks you need ${totalGeese} geese, so cut ${largeSquaresNeeded} large goose squares (Fabric ${gooseFab}) at ${largeCut.toFixed(2)}" and ${smallSquaresNeeded} small sky squares (Fabric ${skyFab}) at ${smallCut.toFixed(2)}".`,
    );
    notes.push(
      `How to make 4 geese from one set: lay the LARGE goose square on the table printed side up. Take 2 small sky squares and place them in OPPOSITE corners of the large square, right sides together (RST) — they'll overlap a little in the middle. On the back of each small square, draw a diagonal line from corner to corner so the two drawn lines form one continuous line across the large square. Sew a 1/4" seam down the LEFT side of the line and a second 1/4" seam down the RIGHT side, then cut along the drawn line. You now have 2 heart-shaped pieces.`,
    );
    notes.push(
      `Press each heart open (seam toward the small sky triangles). Take the remaining 2 small sky squares and place one in the empty corner of each heart, RST. Draw a diagonal from the inner corner of the small square out to the point. Sew 1/4" each side of the line, cut along the line, press open. You now have 4 finished geese units, each ${(gooseFinishedW + SEAM).toFixed(2)}" × ${(gooseFinishedH + SEAM).toFixed(2)}" (unfinished cut size).`,
    );
    notes.push(
      `Assemble each block: stack 2 geese on top of each other with all the points facing the SAME direction (traditionally up). Sew the bottom edge of the top goose to the top edge of the bottom goose RST with a 1/4" seam, press toward the bottom goose. Do this for all ${blockCount} blocks.`,
    );
    notes.push(
      `Layout tip: arrange every block with the geese all flying the same direction for the classic "flock" look, OR alternate rows pointing up/down for a chevron pattern. Try a few orientations on the floor before sewing the rows together.`,
    );

    // Optional sashing between blocks only (no cornerstones for Flying Geese).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Flying Geese Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} blocks following the no-waste geese steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid with all geese flying the same direction (or your chosen layout). Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "disappearing-nine-patch") {
    // Disappearing Nine Patch construction:
    //   Sew a standard 3×3 nine-patch, then slice it in half horizontally
    //   AND vertically (2 extra seams). Rotate each of the 4 quarter-blocks
    //   180° and sew back together → a pinwheel/chain block from 2 fabrics.
    //
    // KEY MATH: the 2 extra seams shrink the finished block by 1" total
    // (1/2" per new cut — 1/4" seam allowance on each side). To make the
    // user's chosen blockSize the FINAL finished size, we start with a
    // 9-patch whose patches finish at (blockSize + 1) / 3 — so the original
    // 9-patch finishes at blockSize + 1, then loses 1" to the new seams.
    //
    // Per starting block: 5 center/corner squares + 4 alternating squares
    // (identical piece counts to a regular Nine Patch).
    const finalBlock = s.blockSize;
    const startingBlock = finalBlock + 1; // before the slice-and-rotate
    const patchFinished = startingBlock / 3;
    const cut = patchFinished + SEAM;
    const centerCount = 5 * blockCount;
    const outerCount = 4 * blockCount;
    const centerFab = (s.assignments["center"] ?? "A") as FabricKey;
    const outerFab = (s.assignments["outer"] ?? "B") as FabricKey;
    addSquares(reqs[centerFab], "Center & corner squares", centerCount, cut, s.fabricWidth);
    addSquares(reqs[outerFab], "Alternating squares", outerCount, cut, s.fabricWidth);

    notes.push(
      `Each finished Disappearing Nine Patch block is ${finalBlock}" — but you start by sewing a slightly LARGER ${startingBlock}" nine-patch (each small square finishes at ${patchFinished.toFixed(2)}", cut at ${cut.toFixed(2)}"). The two extra seams from slicing the block in half horizontally and vertically eat up exactly 1" total, leaving the final block at ${finalBlock}".`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${centerCount} squares of Fabric ${centerFab} (5 × ${blockCount}, the corner+center squares of each starting nine-patch) and ${outerCount} squares of Fabric ${outerFab} (4 × ${blockCount}, the alternating squares).`,
    );
    notes.push(
      `Step 1 — Sew the nine-patch: arrange 9 squares in a 3×3 grid for each block, with Fabric ${centerFab} in the 4 corners + center and Fabric ${outerFab} in the 4 alternating positions (a checkerboard). Sew each row of 3 squares together with a 1/4" seam, then sew the 3 rows together. Press all seams toward the darker fabric. You should have a flat ${startingBlock}"-finished nine-patch block.`,
    );
    notes.push(
      `Step 2 — Slice it: lay the nine-patch flat on a cutting mat. Find the exact horizontal midpoint and cut straight across with a rotary cutter — right through the middle row of squares. Then find the exact vertical midpoint and cut straight down through the middle column. You'll end up with 4 quarter-blocks, each containing pieces of both fabrics. Don't worry about cutting "through" the middle squares — that's the whole point of the technique.`,
    );
    notes.push(
      `Step 3 — Rotate & rearrange: rotate each of the 4 quarter-blocks 180° (a half-turn). The original CORNER squares of the nine-patch (Fabric ${centerFab}) now meet in the MIDDLE of the new block, forming a chain. The original CENTER square gets split across all 4 quarters and ends up at the new corners. Sew the 4 quarter-blocks back together — top two RST first, bottom two RST, then join the two halves — with 1/4" seams. Press the seams open or to one side. Your finished D9P block is now ${finalBlock}".`,
    );
    notes.push(
      `Layout tip: D9P blocks look great in a straight grid (the chains line up across the whole quilt) OR rotated so every other block is turned 90° for a more scattered look. Try both on the floor before sewing the rows together.`,
    );

    // Optional sashing between blocks only.
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Disappearing Nine Patch Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} D9P blocks following the slice-and-rotate steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "squares-on-point") {
    // Squares on Point construction (classic "square-in-a-square" unit):
    //   The on-point square's POINTS touch the midpoints of each block edge,
    //   so its diagonal = blockSize. Side = blockSize / √2.
    //   Center on-point square cut size = (blockSize / √2) + 0.5"
    //     (finished side + 1/2" seam allowance, like any straight-edge cut).
    //   Corner triangles: 2 squares cut at (blockSize / 2) + 0.875" per block,
    //     each cut once on the diagonal → 4 triangles per block (one per
    //     corner). The +7/8" matches the standard HST formula since two of
    //     the triangle's edges become diagonal-cut and need extra room.
    //
    // Per block: 1 on-point center square + 2 corner squares (yielding 4
    // corner triangles).
    const SQRT2 = Math.SQRT2;
    const centerCut = s.blockSize / SQRT2 + SEAM;
    const cornerCut = s.blockSize / 2 + HST_EXTRA;

    const sqFab = (s.assignments["square"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;

    // `alternateBlocks` (Step 2 toggle): every other block reverses the two
    // fabrics — diamond becomes the background fabric and the corners become
    // the diamond fabric. Walk the real grid so odd totals split exactly, and
    // because the flip is driven by (row + col) % 2 the reversal holds both
    // across each row and down each column.
    let sopEven = 0;
    let sopOdd = 0;
    for (let r = 0; r < blocksDown; r++) {
      for (let c = 0; c < blocksAcross; c++) {
        if ((r + c) % 2 === 0) sopEven++;
        else sopOdd++;
      }
    }
    const sopAlt = !!s.alternateBlocks;
    const sopPrimary = sopAlt ? sopEven : blockCount;
    const sopFlipped = sopAlt ? sopOdd : 0;

    const centerCount = blockCount;       // 1 on-point square per block
    const cornerSqCount = 2 * blockCount; // 2 corner squares per block (→ 4 triangles)

    if (!sopAlt || sqFab === bgFab) {
      addSquares(reqs[sqFab], "On-point center squares", centerCount, centerCut, s.fabricWidth);
      addSquares(reqs[bgFab], "Corner-triangle squares", cornerSqCount, cornerCut, s.fabricWidth);
    } else {
      // Fabric sqFab: diamonds on primary blocks + corner triangles on flipped blocks.
      addSquares(reqs[sqFab], "On-point center squares", sopPrimary, centerCut, s.fabricWidth);
      addSquares(reqs[sqFab], "Corner-triangle squares (reversed blocks)", 2 * sopFlipped, cornerCut, s.fabricWidth);
      // Fabric bgFab: corner triangles on primary blocks + diamonds on flipped blocks.
      addSquares(reqs[bgFab], "Corner-triangle squares", 2 * sopPrimary, cornerCut, s.fabricWidth);
      addSquares(reqs[bgFab], "On-point center squares (reversed blocks)", sopFlipped, centerCut, s.fabricWidth);
    }


    notes.push(
      `Each block = 1 on-point square (cut ${centerCut.toFixed(2)}") framed by 4 background corner triangles. The on-point square's points touch the midpoints of each block edge, so its finished side = ${(s.blockSize / SQRT2).toFixed(2)}".`,
    );
    notes.push(
      `For the 4 corner triangles, cut 2 background squares at ${cornerCut.toFixed(2)}" per block — each square gets cut once on the diagonal to make 2 triangles. The +7/8" extra matches the standard half-square-triangle formula because two of each triangle's edges end up on the bias.`,
    );
    if (sopAlt) {
      notes.push(
        `Reverse every other block is ON: ${sopPrimary} blocks have a Fabric ${sqFab} diamond on Fabric ${bgFab} corners, and ${sopFlipped} blocks reverse that (Fabric ${bgFab} diamond on Fabric ${sqFab} corners). Because the flip follows a checkerboard, every block is the reverse of the block beside it in its row AND the block above/below it in its column.`,
      );
      notes.push(
        `Totals across all ${blockCount} blocks: Fabric ${sqFab} = ${sopPrimary} on-point squares + ${2 * sopFlipped} corner-triangle squares; Fabric ${bgFab} = ${sopFlipped} on-point squares + ${2 * sopPrimary} corner-triangle squares. Sew the two orientations in separate batches and label them so you don't mix them up while laying out the top.`,
      );
    } else {
      notes.push(
        `Across all ${blockCount} blocks: ${centerCount} on-point squares (Fabric ${sqFab}) and ${cornerSqCount} corner-triangle squares (Fabric ${bgFab}, which yield ${4 * blockCount} triangles).`,
      );
    }
    notes.push(
      `How to sew ONE block (square-in-a-square): take the 2 corner-triangle squares for this block and cut each one once corner-to-corner on the diagonal — you'll have 4 right triangles. Lay the on-point center square in front of you printed side up, oriented as a regular square (not yet rotated).`,
    );
    notes.push(
      `Take one corner triangle and place it on the TOP edge of the center square right sides together (RST), with the triangle's long edge (the diagonal cut you just made) lined up exactly along the top edge of the center square. The triangle's point will sit centered above the square. Sew a 1/4" seam along that lined-up edge, then unfold the triangle up and away. Press the seam toward the triangle.`,
    );
    notes.push(
      `Repeat with a second triangle on the BOTTOM edge of the center square (RST, long edge lined up with the bottom edge, sew, unfold, press). Now do the LEFT and RIGHT edges the same way. After all 4 triangles are attached and pressed, the center square will appear rotated 45° inside a larger square. Trim the block to ${(s.blockSize + SEAM).toFixed(2)}" — the corner triangles are cut slightly oversized on purpose so you have room to true up the block.`,
    );
    notes.push(
      `Layout tip: Squares on Point looks great as a straight grid (every diamond facing the same way) or alternating with plain background squares for a "diamonds floating in a sky" effect. Try a few layouts before sewing the rows together.`,
    );

    // Optional sashing between blocks only.
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Squares on Point Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} square-in-a-square blocks following the steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the diamonds without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "plus-block") {
    // Plus Block construction:
    //   Three columns avoid inset seams: the center column is one continuous
    //   1×3 strip; each outer column is background + plus arm + background.
    //     unitFinished = blockSize / 3
    //     squareCut = unitFinished + 0.5"
    //     centerStripCut = squareCut × (blockSize + 0.5")
    //   Per block: 1 plus strip + 2 plus-arm squares + 4 background squares.
    const unitFinished = s.blockSize / 3;
    const squareCut = unitFinished + SEAM;
    const centerStripCut = s.blockSize + SEAM;
    const plusFab = (s.assignments["plus"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;

    // "Alternate blocks" toggle (gated by supportsAlternate): the plus and
    // background fabrics trade roles on every other block, alternating both
    // across rows and down columns. Walk the real grid so odd totals split
    // exactly — even cells keep the primary orientation (same convention as
    // Shoofly / Squares on Point).
    const plusAlt = !!s.alternateBlocks;
    let plusEven = 0;
    let plusOdd = 0;
    for (let r = 0; r < blocksDown; r++) {
      for (let c = 0; c < blocksAcross; c++) {
        if ((r + c) % 2 === 0) plusEven++;
        else plusOdd++;
      }
    }
    const primaryPlusBlocks = plusAlt ? plusEven : blockCount;
    const flippedPlusBlocks = plusAlt ? plusOdd : 0;

    // Fabric totals: a fabric playing the plus role needs one center strip and
    // two arm squares per block; the background role needs four corner squares.
    const plusFab_strips = primaryPlusBlocks;
    const plusFab_arms = 2 * primaryPlusBlocks;
    const plusFab_corners = 4 * flippedPlusBlocks;
    const bgFab_corners = 4 * primaryPlusBlocks;
    const bgFab_strips = flippedPlusBlocks;
    const bgFab_arms = 2 * flippedPlusBlocks;

    if (plusFab === bgFab) {
      // Keep the rectangular center strips distinct, but pool all same-size
      // arm and corner squares into one cutting entry.
      addRails(reqs[plusFab], "Continuous center-column strips", blockCount, centerStripCut, squareCut, s.fabricWidth);
      addSquares(reqs[plusFab], "Arm and corner squares", 6 * blockCount, squareCut, s.fabricWidth);
    } else {
      if (plusFab_strips > 0)
        addRails(reqs[plusFab], "Continuous center-column strips", plusFab_strips, centerStripCut, squareCut, s.fabricWidth);
      if (plusFab_arms > 0)
        addSquares(reqs[plusFab], "Cross-arm squares", plusFab_arms, squareCut, s.fabricWidth);
      if (plusFab_corners > 0)
        addSquares(reqs[plusFab], "Background corner squares (reversed blocks)", plusFab_corners, squareCut, s.fabricWidth);
      if (bgFab_corners > 0)
        addSquares(reqs[bgFab], "Background corner squares", bgFab_corners, squareCut, s.fabricWidth);
      if (bgFab_strips > 0)
        addRails(reqs[bgFab], "Continuous center-column strips (reversed blocks)", bgFab_strips, centerStripCut, squareCut, s.fabricWidth);
      if (bgFab_arms > 0)
        addSquares(reqs[bgFab], "Cross-arm squares (reversed blocks)", bgFab_arms, squareCut, s.fabricWidth);
    }

    notes.push(
      `Each block is sewn as 3 columns with no inset seams. Cut ONE continuous center-column strip from the plus fabric at ${squareCut.toFixed(2)}" wide × ${centerStripCut.toFixed(2)}" long. Also cut 2 plus-fabric arm squares and 4 background corner squares at ${squareCut.toFixed(2)}" × ${squareCut.toFixed(2)}".`,
    );
    if (plusAlt) {
      notes.push(
        `Reversed blocks are ON: ${primaryPlusBlocks} blocks have a Fabric ${plusFab} "+" on Fabric ${bgFab} corners, and ${flippedPlusBlocks} blocks are the reverse (Fabric ${bgFab} "+" on Fabric ${plusFab} corners). Lay them out in a checkerboard so no two touching blocks match — alternating side-to-side across every row AND up-and-down every column. Start the top-left block with the Fabric ${plusFab} "+".`,
      );
      notes.push(
        `Across all ${blockCount} blocks: Fabric ${plusFab} — ${plusFab_strips} center strips + ${plusFab_arms} arm squares + ${plusFab_corners} corner squares; Fabric ${bgFab} — ${bgFab_strips} center strips + ${bgFab_arms} arm squares + ${bgFab_corners} corner squares.`,
      );
    } else {
      notes.push(
        `Across all ${blockCount} blocks: ${blockCount} center strips and ${2 * blockCount} arm squares of Fabric ${plusFab}, plus ${4 * blockCount} corner squares of Fabric ${bgFab}.`,
      );
    }
    notes.push(
      `How to sew ONE block: lay out 3 columns. Column 1 is background corner, plus arm, background corner. Column 2 is the single continuous plus-fabric strip. Column 3 is background corner, plus arm, background corner.`,
    );
    notes.push(
      `Build each outer column first: sew one background corner to the top of one plus-arm square RST with a 1/4" seam, then sew the second background corner below it. Press both seams toward the background. Repeat for the other outer column.`,
    );
    notes.push(
      `Sew Column 1 to one long edge of the continuous center strip RST, then sew Column 3 to the other long edge. Match each arm square's top and bottom seams to the one-third marks on the center strip so the cross stays square. Press the long seams toward the center strip, then square the block to ${centerStripCut.toFixed(2)}" unfinished.`,
    );
    notes.push(
      plusAlt
        ? `Layout tip: with reversed blocks on, press the seams of the two block types in opposite directions — the seams then nest perfectly when you join the rows, and the positive/negative plus shapes line up crisply.`
        : `Layout tip: Plus Blocks look striking sewn edge-to-edge in a straight grid (every "+" facing the same direction) so the plus shapes float on a sea of background. For a more scattered look, turn on "Reverse the fabrics on every other block" on the fabrics step.`,
    );

    // Optional sashing between blocks (Plus Block).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Plus Block Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} plus blocks following the three-column steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "churn-dash") {
    // Two HST pairs yield four corners; each side uses two continuous bars.
    const { unit: unitFinished, square: centerCut, hst: hstCut, barLength: barCutLong, barWidth: barCutShort } = churnDimensions(s.blockSize);
    const fabric = (id: string): FabricKey => {
      const section = pattern.sections.find(sec => sec.id === id);
      if (!section) throw new Error(`Missing Churn Dash section ${id}`);
      return s.assignments[id] ?? section.defaultFabric;
    };
    const centerFab = fabric("center");
    const cornerFab = fabric("corners");
    const barFab = fabric("bars");
    const bgFab = fabric("bg");

    // Counts per block: center 1, HST starting squares 2 dark + 2 bg
    // (each pair → 2 HSTs, 2 pairs → 4 corners), bar rectangles 4 dark + 4 bg.
    const centerCount = blockCount;
    const hstSquaresEach = 2 * blockCount;
    const barRectEach = 4 * blockCount;

    addSquares(reqs[centerFab], "Center squares", centerCount, centerCut, s.fabricWidth);
    addSquares(reqs[cornerFab], "HST corner starting squares (triangle fabric)", hstSquaresEach, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST corner starting squares (background)", hstSquaresEach, hstCut, s.fabricWidth);
    addRails(reqs[barFab], "Side bar rectangles (bar fabric)", barRectEach, barCutLong, barCutShort, s.fabricWidth);
    addRails(reqs[bgFab], "Side bar rectangles (background)", barRectEach, barCutLong, barCutShort, s.fabricWidth);

    notes.push(
      `Each block uses 1 center square (${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}"), 4 HST corner units (starting squares ${hstCut.toFixed(2)}" × ${hstCut.toFixed(2)}"), and 4 side bar units — each made of 1 bar-fabric + 1 background rectangle cut ${barCutShort.toFixed(2)}" × ${barCutLong.toFixed(2)}".`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${centerCount} center squares of Fabric ${centerFab}; ${hstSquaresEach} starting squares each of Fabric ${cornerFab} (corners) and Fabric ${bgFab} (background) for the HSTs (each pair yields 2 HST units → 4 corners per block); ${barRectEach} side-bar rectangles of Fabric ${barFab} and ${barRectEach} background rectangles of Fabric ${bgFab}.`,
    );
    notes.push(
      `To make the HST corners: pair one Fabric ${cornerFab} square with one Fabric ${bgFab} square right sides together (RST). On the back of the top square, draw a diagonal from corner to corner. Sew a 1/4" seam down each side of the line, then cut on the line. Each pair yields 2 HST units. Press toward Fabric ${cornerFab} and trim each unit to ${(unitFinished + SEAM).toFixed(2)}" square.`,
    );
    notes.push(
      `To make the side bars: pair one Fabric ${barFab} and one Fabric ${bgFab} rectangle right sides together along their long edge. Sew a 1/4" seam, unfold, and press toward Fabric ${barFab}. Each finished bar should measure ${(unitFinished + SEAM).toFixed(2)}" square (unfinished). Turn each bar so the Fabric ${barFab} half sits on the INSIDE, against the center square, and the Fabric ${bgFab} half is on the outer edge of the block.`,
    );
    notes.push(
      `Block assembly: lay out the 9 units in a 3×3 grid — corner HST, top bar, corner HST across the top row; left bar, center square, right bar in the middle; corner HST, bottom bar, corner HST on the bottom. Turn each corner so its Fabric ${cornerFab} triangle is on the inner side (right angle pointing toward the center, background at the outer block corner), and each bar so its Fabric ${barFab} half touches the Fabric ${centerFab} center square. Sew each row, then sew the rows together. Press the top and bottom row seams toward the side units and the middle row seams away from the center so they nest; pin the intersections and press the row-joining seams open. Check the block measures ${(s.blockSize + SEAM).toFixed(4)}" unfinished.`,
    );
    notes.push(`For fractional block sizes, cut from the exact formulas: unit = block size / 3; center and HST trim = unit + 1/2; HST starter = unit + 7/8; bar width = unit / 2 + 1/2 and length = unit + 1/2. Decimal labels in cutting pictures are rounded for display, not alternative cutting targets. Make and measure one test block first; do not ease a mismatched bar unit or stretch the HST bias edges.`);

    // Optional sashing between blocks (Churn Dash).
    if (sashWidth > 0) {
      const sashFab = fabric("sashing");
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      const intersections = Math.max(0, blocksAcross - 1) * Math.max(0, blocksDown - 1);
      if (intersections > 0) addSquares(reqs[sashFab], "Sashing intersection squares", intersections, sashCutW, s.fabricWidth);
      notes.push(
        `Sashing intersections: cut ${intersections} squares of Fabric ${sashFab} at ${sashCutW.toFixed(2)}". Join each horizontal row of ${blocksAcross} sashing segments with ${Math.max(0, blocksAcross - 1)} of these same-fabric squares. This fills the gaps between the vertical strips without adding a contrasting cornerstone.`,
      );
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Churn Dash Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} Churn Dash blocks following the 3×3 unit steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the blocks without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "bear-paw") {
    // Traditional Bear Paw construction (4 paw units + center sq + sashing).
    //
    // Base measurements for finished block size B:
    //   sashing finished width  s = B / 8         (rounded to 1/8")
    //   small unit finished     u = (B - s) / 6   (rounded to 1/16")
    //
    // Cut sizes (all add 0.5" total seam allowance to finished):
    //   pad         = (2u) + 0.5"             (one per paw, 4 per block)
    //   bg corner   = u + 0.5"                (one per paw, 4 per block)
    //   sashing rect= (s + 0.5") × (3u + 0.5")(4 per block)
    //   center      = s + 0.5"                (1 per block, claw fabric)
    //   HST start   = u + 0.875"              (16 claw + 16 bg per block)
    const roundTo = (v: number, step: number) => Math.round(v / step) * step;
    const sFinished = roundTo(s.blockSize / 8, 0.125);
    const uFinished = roundTo((s.blockSize - sFinished) / 6, 0.0625);

    const padCut = 2 * uFinished + SEAM;
    const cornerCut = uFinished + SEAM;
    const hstCut = uFinished + HST_EXTRA;
    const sashShort = sFinished + SEAM;
    const sashLong = 3 * uFinished + SEAM;
    const centerCut = sFinished + SEAM;

    const padFab = (s.assignments["pad"] ?? "A") as FabricKey;
    const clawFab = (s.assignments["claws"] ?? "B") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "C") as FabricKey;

    const padCount = 4 * blockCount;
    const hstClawCount = 16 * blockCount;
    const centerCount = blockCount;
    const hstBgCount = 16 * blockCount;
    const cornerCount = 4 * blockCount;
    const sashCount = 4 * blockCount;

    addSquares(reqs[padFab], "Paw pad squares", padCount, padCut, s.fabricWidth);
    addSquares(reqs[clawFab], "Claw HST starting squares", hstClawCount, hstCut, s.fabricWidth);
    addSquares(reqs[clawFab], "Center squares", centerCount, centerCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Background HST starting squares", hstBgCount, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Background corner squares", cornerCount, cornerCut, s.fabricWidth);
    addRails(reqs[bgFab], "Sashing rectangles", sashCount, sashLong, sashShort, s.fabricWidth);

    notes.push(
      `Each block contains 4 paw units, each with 1 large pad, 4 HST claw units, and 1 background corner square, plus 4 sashing rectangles and 1 center square. Small unit u = ${uFinished.toFixed(4)}" finished, sashing s = ${sFinished.toFixed(3)}" finished.`,
    );
    notes.push(
      `Each block uses: 4 pad squares at ${padCut.toFixed(2)}" × ${padCut.toFixed(2)}", 16 claw HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}", 1 center square at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}", 16 background HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}", 4 background corner squares at ${cornerCut.toFixed(2)}" × ${cornerCut.toFixed(2)}", and 4 sashing rectangles at ${sashShort.toFixed(2)}" × ${sashLong.toFixed(2)}".`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${padCount} pad squares (Fabric ${padFab}); ${hstClawCount} claw HST starting squares + ${centerCount} center squares (Fabric ${clawFab}); ${hstBgCount} background HST starting squares + ${cornerCount} background corner squares + ${sashCount} sashing rectangles (Fabric ${bgFab}).`,
    );
    notes.push(
      `HST construction: pair one Fabric ${clawFab} starting square with one Fabric ${bgFab} starting square right sides together (RST). Draw a diagonal corner-to-corner on the back of the lighter square. Sew a scant 1/4" each side of the line, cut on the line, press toward the claw fabric, and trim each unit to ${(uFinished + SEAM).toFixed(4)}" square (finished ${uFinished.toFixed(4)}"). Each pair yields 2 HST units.`,
    );
    // Combined assembly tip — block construction AND quilt-top setting in one
    // tip box so the quilter sees the whole story end-to-end.
    // (Filled in below after sashing variables are computed.)
    // Sashing between blocks + interior cornerstones — only when sashing > 0.
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const cornerFabKey = (s.assignments["cornerstone"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      const cornerCutSize = sashWidth + SEAM;
      const totalCorners = Math.max(0, blocksAcross - 1) * Math.max(0, blocksDown - 1);
      if (totalCorners > 0) {
        addSquares(reqs[cornerFabKey], "Cornerstone squares", totalCorners, cornerCutSize, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the quilt perimeter.`,
      );
      notes.push(
        `Cornerstone squares: cut ${totalCorners} squares at ${cornerCutSize.toFixed(2)}" × ${cornerCutSize.toFixed(2)}" (Fabric ${cornerFabKey}) — placed only at the interior sashing intersections ((${Math.max(0, blocksAcross - 1)}) × (${Math.max(0, blocksDown - 1)}) grid).`,
      );
      notes.push(
        `Bear Paw Assembly Tip — full quilt: STAGE 1 (block). Build all four paw units first. For each paw: sew two HST units side by side, orienting each HST so the background triangle sits in the outer corner and the claw triangle is tucked against the pad side — this makes the claws appear to fan outward — and attach to the side of your pad square that faces the block center. Sew two more HST units in a column the same way — background triangle at the outer end, claw triangle against the pad — then cap the outer end with your background corner square and attach to the other inner-facing side of your pad. Press seams toward the pad. Then arrange the four paws so the pad in each paw sits against the center, with the small sashing rectangles between paws and the center square in the middle; sew into three rows then join the rows. STAGE 2 (quilt top). After finishing all your Bear Paw blocks, lay them out in your ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing between blocks within each row, place cornerstone squares only where horizontal and vertical sashing cross inside the quilt, then sew horizontal sashing rows between the block rows. The outside edge stays block-to-border unless you add a separate border.`,
      );
    } else {
      notes.push(
        `Bear Paw Assembly Tip — full quilt: STAGE 1 (block). Build all four paw units first. For each paw: sew two HST units side by side, orienting each HST so the background triangle sits in the outer corner and the claw triangle is tucked against the pad side, and attach to the side of your pad square that faces the block center. Sew two more HST units in a column the same way, then cap the outer end with your background corner square and attach to the other inner-facing side of your pad. Press seams toward the pad. Arrange the four paws around the center square with the small in-block sashing rectangles between paws; sew into three rows then join the rows. STAGE 2 (quilt top). Lay out all ${blockCount} blocks on the floor in your ${blocksAcross} × ${blocksDown} grid with NO sashing between them. Sew the blocks into rows, then sew the rows together — pressing seams in opposite directions on alternating rows so they nest. The border is added last.`,
      );
    }
  } else if (s.pattern === "irish-chain") {
    // Single Irish Chain: alternating chain blocks (3×3 9-patch with 5
    // contrasting corner+center squares + 4 background squares) and plain
    // background blocks of the same finished size, arranged in a checkerboard.
    // The corner cell (0,0) is a chain block — that gives ceil(N/2) chain
    // blocks and floor(N/2) plain blocks across the whole quilt.
    const total = blockCount;
    const chainBlocks = Math.ceil(total / 2);
    const plainBlocks = Math.floor(total / 2);
    const smallFinished = s.blockSize / 3;
    const smallCut = smallFinished + SEAM;
    const plainCut = s.blockSize + SEAM;

    const bgFab = (s.assignments["background"] ?? "A") as FabricKey;
    const chainFab = (s.assignments["chain"] ?? "B") as FabricKey;

    const chainSmallCount = 5 * chainBlocks;
    const bgSmallCount = 4 * chainBlocks;

    addSquares(
      reqs[chainFab],
      "Chain (contrasting) small squares",
      chainSmallCount,
      smallCut,
      s.fabricWidth,
    );
    if (bgSmallCount > 0) {
      addSquares(
        reqs[bgFab],
        "Background small squares (inside chain blocks)",
        bgSmallCount,
        smallCut,
        s.fabricWidth,
      );
    }
    if (plainBlocks > 0) {
      addSquares(
        reqs[bgFab],
        "Plain background blocks",
        plainBlocks,
        plainCut,
        s.fabricWidth,
      );
    }

    notes.push(
      `Each ${s.blockSize}" finished block is one of two types: a CHAIN block (3×3 grid with 5 contrasting corner+center squares + 4 background squares between them) or a PLAIN background block (one solid square). They alternate in a checkerboard so the contrasting squares connect into long diagonal chains across the quilt.`,
    );
    notes.push(
      `${blocksAcross} × ${blocksDown} = ${total} blocks total: ${chainBlocks} chain blocks (corner cell is a chain block) and ${plainBlocks} plain background blocks.`,
    );
    notes.push(
      `Cut sizes: small squares (chain blocks) at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}" (finished ${smallFinished.toFixed(2)}" + 1/2" seam allowance); plain blocks at ${plainCut.toFixed(2)}" × ${plainCut.toFixed(2)}" (finished ${s.blockSize}" + 1/2" seam allowance).`,
    );
    notes.push(
      `Across all chain blocks: ${chainSmallCount} small squares of Fabric ${chainFab} (5 × ${chainBlocks}, the corner+center "chain" squares) and ${bgSmallCount} small squares of Fabric ${bgFab} (4 × ${chainBlocks}, the alternating squares). Plus ${plainBlocks} plain blocks of Fabric ${bgFab} at ${plainCut.toFixed(2)}".`,
    );
    notes.push(
      `Strip-pieced shortcut (faster than cutting individual squares): instead of cutting all the small squares one at a time, cut full-width strips ${smallCut.toFixed(2)}" tall and sew them into "strip sets" of three strips each. Type 1 strip set = chain-background-chain (CBC). Type 2 strip set = background-chain-background (BCB). Sub-cut each finished strip set every ${smallCut.toFixed(2)}" across — each cut yields one pre-sewn 3-square row. Build each chain block by sewing together 2 CBC rows + 1 BCB row (CBC / BCB / CBC).`,
    );
    notes.push(
      `How to sew ONE chain block: stack 2 CBC rows + 1 BCB row in the order CBC – BCB – CBC. Place the top CBC row on top of the BCB row right sides together (RST), lining up the bottom edge of the first row with the top edge of the second — the vertical seams between squares should match exactly (a pin through each seam intersection helps). Sew a 1/4" seam across, unfold, and press the seam toward the BCB row. Add the third CBC row to the bottom the same way. The 5 contrasting squares should now sit in the 4 corners + center, with the 4 background squares in the alternating positions.`,
    );
    notes.push(
      `Quilt assembly: lay all the blocks out in your ${blocksAcross} × ${blocksDown} grid, alternating chain block, plain block, chain block, plain block, … so the corner is a chain block. Sew each row of blocks together with 1/4" seams (press seam allowances toward the plain blocks so they don't show through), then sew the rows together. The contrasting corner squares of adjacent chain blocks will meet at the row seams and form long diagonal chains running across the entire quilt — that's the Irish Chain.`,
    );
  } else if (s.pattern === "sawtooth-star") {
    // Sawtooth Star: 4×4 grid of equal units (u = blockSize / 4).
    //   - 1 large star center square: 2u × 2u finished, cut (2u + 0.5)".
    //   - 4 background corner squares: u × u finished, cut (u + 0.5)".
    //   - 8 HST units forming the star points. Standard HST math: cut starting
    //     squares at (u + 0.875)", pair one star + one bg → 2 HSTs per pair.
    //     Per spec: 8 star + 8 bg starting squares per block (pooled across
    //     blocks for cutting efficiency).
    const u = s.blockSize / 4;
    const centerCut = 2 * u + SEAM;
    const cornerCut = u + SEAM;
    const hstCut = u + HST_EXTRA;

    const starFab = (s.assignments["star"] ?? "A") as FabricKey;
    // Center square can be the same as the star points (traditional 2-color
    // look) or a different fabric for a contrasting center. Falls back to the
    // star fabric so older sessions without a `center` assignment stay
    // identical to the previous output.
    const centerFab = (s.assignments["center"] ?? starFab) as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;

    const centerCount = blockCount;
    const cornerCount = 4 * blockCount;
    const hstStarCount = 8 * blockCount;
    const hstBgCount = 8 * blockCount;

    addSquares(reqs[centerFab], "Star center squares", centerCount, centerCut, s.fabricWidth);
    addSquares(reqs[starFab], "HST starting squares (star points)", hstStarCount, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Background corner squares", cornerCount, cornerCut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST starting squares (background)", hstBgCount, hstCut, s.fabricWidth);

    notes.push(
      `Each block uses a 4×4 grid where each small unit = ${u.toFixed(2)}" finished.`,
    );
    const centerNote = centerFab === starFab
      ? `Each block uses: 1 center square at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}" (star fabric), 8 HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (star fabric), 4 corner squares at ${cornerCut.toFixed(2)}" × ${cornerCut.toFixed(2)}" (background), and 8 HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (background).`
      : `Each block uses: 1 center square at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}" (Fabric ${centerFab} — center), 8 HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (Fabric ${starFab} — star points), 4 corner squares at ${cornerCut.toFixed(2)}" × ${cornerCut.toFixed(2)}" (Fabric ${bgFab} — background), and 8 HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (Fabric ${bgFab} — background).`;
    notes.push(centerNote);
    const totalsNote = centerFab === starFab
      ? `Across all ${blockCount} blocks: ${centerCount} center squares and ${hstStarCount} HST starting squares of Fabric ${starFab} (star); ${cornerCount} corner squares and ${hstBgCount} HST starting squares of Fabric ${bgFab} (background).`
      : `Across all ${blockCount} blocks: ${centerCount} center squares of Fabric ${centerFab} (center); ${hstStarCount} HST starting squares of Fabric ${starFab} (star points); ${cornerCount} corner squares and ${hstBgCount} HST starting squares of Fabric ${bgFab} (background).`;
    notes.push(totalsNote);
    notes.push(
      `HST construction: pair one star starting square with one background starting square right sides together. Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line to yield 2 HST units. Press open and trim each unit to ${(u + SEAM).toFixed(3)}" square (finished ${u.toFixed(2)}"). Each block needs 8 HST units — 4 pairs yield exactly 8.`,
    );
    notes.push(
      `Sawtooth Star Assembly Tip: Make all your HST units first. Pair each star starting square with a background starting square, draw the diagonal on the lighter fabric, sew 1/4" on each side of the line, cut apart, press open, and trim to ${(u + SEAM).toFixed(3)}" square. Each pair yields 2 HSTs so you need 4 pairs per block yielding exactly 8 units. Then lay out your 4×4 grid — large center square, 8 HST units with star triangles all pointing inward, 4 background corner squares. Sew into four rows of four units then join the rows. Press seams in alternating directions so they nest at the intersections for a perfectly flat block.`,
    );

    // Optional sashing between blocks (Sawtooth Star).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Sawtooth Star Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} Sawtooth Star blocks following the 4×4 grid steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the stars without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "friendship-star") {
    // Friendship Star: 3×3 grid of equal units (u = blockSize / 3).
    //   - 1 center square per block: cut (u + 0.5)" (center fabric)
    //   - 4 background corner squares per block: cut (u + 0.5)"
    //   - 4 HST units per block (the 4 star points). Standard HST math:
    //     cut starting squares at (u + 0.875)" — 4 star + 4 bg per block,
    //     pair RST and yield 8 HSTs (exactly enough; we only need 4 per
    //     block but each pair yields 2 HSTs so 4 pairs per block = 8 HSTs;
    //     we use the "extra" by trimming both halves so the math stays
    //     simple and the per-piece counts match the spec: 4 star + 4 bg
    //     starting squares per block).
    const u = s.blockSize / 3;
    const centerCut = u + SEAM;
    const cornerCut = u + SEAM;
    const hstCut = u + HST_EXTRA;

    const centerFab = (s.assignments["center"] ?? "A") as FabricKey;
    const pointsFab = (s.assignments["points"] ?? "B") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "C") as FabricKey;

    const centerCount = blockCount;
    const cornerCount = 4 * blockCount;
    const hstPointsCount = 4 * blockCount;
    const hstBgCount = 4 * blockCount;

    addSquares(reqs[centerFab], "Center squares", centerCount, centerCut, s.fabricWidth);
    addSquares(reqs[pointsFab], "HST starting squares (star points)", hstPointsCount, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Background corner squares", cornerCount, cornerCut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST starting squares (background)", hstBgCount, hstCut, s.fabricWidth);

    notes.push(
      `Each block uses a 3×3 grid where each small unit = ${u.toFixed(2)}" finished.`,
    );
    notes.push(
      `Each block uses: 1 center square at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}", 4 star point HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}", 4 corner squares at ${cornerCut.toFixed(2)}" × ${cornerCut.toFixed(2)}", and 4 background HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}".`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${centerCount} center squares of Fabric ${centerFab}, ${hstPointsCount} HST starting squares of Fabric ${pointsFab} (star points), ${cornerCount} corner squares and ${hstBgCount} HST starting squares of Fabric ${bgFab} (background).`,
    );
    notes.push(
      `HST construction: pair one star points starting square with one background starting square right sides together. Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line to yield 2 HST units. Press open and trim each unit to ${(u + SEAM).toFixed(3)}" square (finished ${u.toFixed(2)}"). Each block needs 4 HST units — 2 pairs yield exactly 4.`,
    );
    notes.push(
      `Friendship Star Assembly Tip: Make your 4 HST units first by pairing star points and background squares — draw the diagonal on the lighter fabric, sew 1/4" on each side of the line, cut apart, press open, and trim to ${(u + SEAM).toFixed(3)}" square. Lay out your 3×3 grid before sewing — corner squares, HST units with star points facing inward toward the center, and your center square in the middle. Sew into three rows then join. Try a bold accent fabric for just the center square to make your star pop even more.`,
    );

    // Optional sashing between blocks (Friendship Star).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
      notes.push(
        `Friendship Star Assembly Tip — full quilt: STAGE 1 (block). Sew all ${blockCount} Friendship Star blocks following the 3×3 grid steps above. STAGE 2 (quilt top). Lay your blocks out in the ${blocksAcross} × ${blocksDown} grid. Sew vertical sashing strips between blocks within each row, then sew horizontal sashing rows between the finished block rows. This separates the stars without adding a sashing frame around the outside edge; add the outer border last if you're using one.`,
      );
    }
  } else if (s.pattern === "snowball-block") {
    // Snowball Block: each block is one large square with 4 small corner
    // accent squares stitched-and-flipped onto the corners. Two fabrics
    // alternate roles every other block in a checkerboard to create the
    // diamond pattern at the seams.
    const corner = Math.max(0, s.cornerAccentSize || 0);
    const mainCut = s.blockSize + SEAM;
    const cornerCut = corner + SEAM;
    const fabA = (s.assignments["mainA"] ?? "A") as FabricKey;
    const fabB = (s.assignments["mainB"] ?? "B") as FabricKey;

    // Walk the real grid so odd totals split exactly (not a flat 50/50).
    let evenBlocks = 0;
    let oddBlocks = 0;
    for (let r = 0; r < blocksDown; r++) {
      for (let c = 0; c < blocksAcross; c++) {
        if ((r + c) % 2 === 0) evenBlocks++;
        else oddBlocks++;
      }
    }

    // Fabric A:  evenBlocks main squares + oddBlocks × 4 corner squares.
    // Fabric B:  oddBlocks  main squares + evenBlocks × 4 corner squares.
    const aMain = evenBlocks;
    const aCorner = oddBlocks * 4;
    const bMain = oddBlocks;
    const bCorner = evenBlocks * 4;

    if (aMain > 0) addSquares(reqs[fabA], "Fabric A main squares", aMain, mainCut, s.fabricWidth);
    if (corner > 0 && aCorner > 0) addSquares(reqs[fabA], "Fabric A corner accent squares", aCorner, cornerCut, s.fabricWidth);
    if (bMain > 0) addSquares(reqs[fabB], "Fabric B main squares", bMain, mainCut, s.fabricWidth);
    if (corner > 0 && bCorner > 0) addSquares(reqs[fabB], "Fabric B corner accent squares", bCorner, cornerCut, s.fabricWidth);

    notes.push(
      `Cut sizes include 1/4" seam allowance.`,
    );
    notes.push(
      `Each block uses 1 main square at ${mainCut.toFixed(2)}" × ${mainCut.toFixed(2)}" and 4 corner accent squares at ${cornerCut.toFixed(2)}" × ${cornerCut.toFixed(2)}" — fabrics swap which role they play every other block.`,
    );
    notes.push(
      `Corner construction: place one corner accent square right sides together on a corner of the main square. Sew diagonally corner to corner. Trim 1/4" beyond the stitch line. Press open to reveal the clipped corner. Repeat on all four corners.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${aMain} main squares and ${aCorner} corner squares of Fabric ${fabA}; ${bMain} main squares and ${bCorner} corner squares of Fabric ${fabB}.`,
    );

    // Optional sashing between blocks (Snowball Block).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }

    notes.push(
      `Snowball Block Assembly Tip: Sew all four corner accent squares onto each main square before joining blocks together — work in batches, since you'll have two block types (A-main and B-main) alternating. Lay out your full quilt grid before sewing rows so you can confirm the alternating pattern looks right — it should create a checkerboard of diamonds at the seams between blocks.`,
    );
  } else if (s.pattern === "four-patch") {
    // Four Patch: the simplest block in quilting — 2×2 grid of equal squares.
    // Each position can take its own fabric. We pool the per-position
    // assignments by fabric letter so two positions sharing a fabric share
    // one labeled pile of squares.
    const u = s.blockSize / 2;
    const cut = u + SEAM;
    const POSITIONS = ["topLeft", "topRight", "bottomLeft", "bottomRight"] as const;
    const POSITION_LABELS: Record<typeof POSITIONS[number], string> = {
      topLeft: "top-left",
      topRight: "top-right",
      bottomLeft: "bottom-left",
      bottomRight: "bottom-right",
    };
    const FALLBACK: Record<typeof POSITIONS[number], FabricKey> = {
      topLeft: "A",
      topRight: "B",
      bottomLeft: "D",
      bottomRight: "C",
    };
    const fabricPositions: Partial<Record<FabricKey, string[]>> = {};
    for (const pos of POSITIONS) {
      const fab = (s.assignments[pos] ?? FALLBACK[pos]) as FabricKey;
      (fabricPositions[fab] ??= []).push(POSITION_LABELS[pos]);
    }
    for (const fab of ALL_FABRIC_KEYS) {
      const posList = fabricPositions[fab];
      if (!posList || posList.length === 0) continue;
      const count = posList.length * blockCount;
      const labelJoin = posList.length === 1
        ? `${posList[0]} squares`
        : `${posList.join(" & ")} squares`;
      addSquares(reqs[fab], labelJoin, count, cut, s.fabricWidth);
    }

    notes.push(
      `Each block uses 4 equal squares at ${cut.toFixed(2)}" × ${cut.toFixed(2)}" — one per position.`,
    );
    const breakdownParts: string[] = [];
    for (const fab of ALL_FABRIC_KEYS) {
      const posList = fabricPositions[fab];
      if (!posList || posList.length === 0) continue;
      const count = posList.length * blockCount;
      breakdownParts.push(`${count} squares of Fabric ${fab} for ${posList.join(" & ")}`);
    }
    notes.push(
      `Across all ${blockCount} blocks: ${breakdownParts.join(", ")}.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }

    notes.push(
      `Four Patch Assembly Tip: This is one of the simplest blocks in all of quilting — perfect for a very first project. Sew your top-left and top-right squares together to make the top row. Sew your bottom-left and bottom-right squares together to make the bottom row. Press the seam on each row in opposite directions, then join the two rows — the seams will nest together perfectly at the center for a flat block.`,
    );
  } else if (s.pattern === "streak-of-lightning") {
    // Streak of Lightning: 2×2 grid of HSTs, all facing the SAME direction.
    // One pair of starting squares (1 stripe + 1 background) sewn on the
    // diagonal yields 2 HST units that already share the same direction.
    // Each block needs 4 same-direction HSTs → 2 pairs → 2 stripe starting
    // squares + 2 background starting squares per block.
    const u = s.blockSize / 2;
    const cut = u + HST_EXTRA;
    const stripeFab = (s.assignments["stripe"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;
    // Pool by fabric letter so two roles sharing a fabric share one labeled pile.
    const counts: Partial<Record<FabricKey, { stripe: number; bg: number }>> = {};
    const perBlockStripe = 2;
    const perBlockBg = 2;
    counts[stripeFab] = { stripe: (counts[stripeFab]?.stripe ?? 0) + blockCount * perBlockStripe, bg: counts[stripeFab]?.bg ?? 0 };
    counts[bgFab] = { stripe: counts[bgFab]?.stripe ?? 0, bg: (counts[bgFab]?.bg ?? 0) + blockCount * perBlockBg };
    for (const fab of ALL_FABRIC_KEYS) {
      const c = counts[fab];
      if (!c) continue;
      const total = c.stripe + c.bg;
      if (total <= 0) continue;
      const roles: string[] = [];
      if (c.stripe > 0) roles.push("stripe");
      if (c.bg > 0) roles.push("background");
      const label = `${roles.join(" & ")} starting squares`;
      addSquares(reqs[fab], label.charAt(0).toUpperCase() + label.slice(1), total, cut, s.fabricWidth);
    }

    notes.push(
      `Each block = 4 Half Square Triangle units, all facing the same direction. Across all ${blockCount} blocks: ${blockCount * 4} HST units total.`,
    );
    notes.push(
      `Each block uses 2 stripe starting squares and 2 background starting squares, each at ${cut.toFixed(2)}" × ${cut.toFixed(2)}" (finished ${u.toFixed(2)}" + 7/8" extra for the diagonal seam).`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${blockCount * perBlockStripe} starting squares of Fabric ${stripeFab} (stripe) and ${blockCount * perBlockBg} starting squares of Fabric ${bgFab} (background)${stripeFab === bgFab ? ` — pooled into ${blockCount * (perBlockStripe + perBlockBg)} squares of Fabric ${stripeFab} total` : ""}.`,
    );
    notes.push(
      `HST construction: pair one Fabric ${stripeFab} starting square with one Fabric ${bgFab} starting square right sides together (RST). Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line — this yields 2 HST units, and because both came from the same diagonal cut they already face the same direction. Press open and trim each unit to ${(u + SEAM).toFixed(2)}" square.`,
    );
    notes.push(
      `Important: when laying out your block, make sure all four HST units face the SAME direction — orient them so the stripe fabric runs consistently from one corner to the opposite corner across the whole block.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge. Heads up: sashing will interrupt the continuous zigzag effect at every seam — skip sashing for an uninterrupted lightning streak.`,
      );
    }

    notes.push(
      `Streak of Lightning Assembly Tip: Keep your HST units oriented consistently as you sew — every diagonal in every block should run the same direction. Before joining blocks into rows, lay out your full quilt top on the floor or a design wall and double check the zigzag lines connect cleanly from block to block. For the most striking continuous effect, skip sashing between blocks so the diagonals flow uninterrupted across the whole quilt.`,
    );
  } else if (s.pattern === "bow-tie") {
    // Bow Tie: 2×2 grid of plain main squares + 1 small on-point center
    // "knot" square per block. Fabric A fills the TL+BR diagonal (2 mains),
    // Fabric B fills the TR+BL diagonal (2 mains), Fabric C (knot) is one
    // small square per block appliquéd on-point over the center seam
    // intersection. Pool by fabric letter so sharing a fabric collapses
    // into a single labeled pile of squares.
    const u = s.blockSize / 2;
    const mainCut = u + SEAM;
    // Knot finished diagonal = blockSize / 2 so the on-point diamond's four
    // corners land at the midpoint of each inner patch edge — exactly at the
    // center seam intersection (this is the geometry the reference shows).
    // Cut size = diagonal / √2 (the square's side) + seam allowance, then
    // rounded UP to the nearest 1/8" so rotary-cutting marks are usable.
    const knotDiag = s.blockSize / 2;
    const knotSide = knotDiag / Math.SQRT2;
    const knotCut = Math.ceil((knotSide + SEAM) * 8) / 8;
    const fabA = (s.assignments["mainA"] ?? "A") as FabricKey;
    const fabB = (s.assignments["mainB"] ?? "B") as FabricKey;
    const fabK = (s.assignments["knot"] ?? "D") as FabricKey;

    // Pool main squares by fabric letter (handles A=B or A=knot sharing).
    const mainCounts: Partial<Record<FabricKey, { roles: string[]; count: number }>> = {};
    const addMain = (fab: FabricKey, role: string, perBlock: number) => {
      const entry = (mainCounts[fab] ??= { roles: [], count: 0 });
      entry.roles.push(role);
      entry.count += perBlock * blockCount;
    };
    addMain(fabA, "TL+BR diagonal", 2);
    addMain(fabB, "TR+BL diagonal", 2);
    for (const fab of ALL_FABRIC_KEYS) {
      const entry = mainCounts[fab];
      if (!entry || entry.count <= 0) continue;
      const label = `Main squares (${entry.roles.join(" & ")})`;
      addSquares(reqs[fab], label, entry.count, mainCut, s.fabricWidth);
    }
    // Knot squares — separate bucket because of the different cut size,
    // even if the user picks the same fabric letter as a main.
    addSquares(reqs[fabK], "Knot squares (center, sewn on-point)", blockCount, knotCut, s.fabricWidth);

    notes.push(
      `Each block uses 4 main squares at ${mainCut.toFixed(2)}" × ${mainCut.toFixed(2)}" — two of Fabric ${fabA} on the top-left + bottom-right diagonal, two of Fabric ${fabB} on the top-right + bottom-left diagonal — plus 1 knot square at ${knotCut.toFixed(2)}" × ${knotCut.toFixed(2)}" (Fabric ${fabK}) sewn on-point over the center seam intersection.`,
    );
    const breakdown: string[] = [];
    for (const fab of ALL_FABRIC_KEYS) {
      const entry = mainCounts[fab];
      if (!entry || entry.count <= 0) continue;
      breakdown.push(`${entry.count} main squares of Fabric ${fab}`);
    }
    breakdown.push(`${blockCount} knot squares of Fabric ${fabK}`);
    notes.push(
      `Across all ${blockCount} blocks: ${breakdown.join(", ")}.`,
    );
    notes.push(
      `Cutting the knot: cut each Fabric ${fabK} square at ${knotCut.toFixed(2)}" × ${knotCut.toFixed(2)}". When you place it on the block you'll rotate it 45° so it sits as an on-point diamond — its finished diagonal will be about ${knotDiag.toFixed(2)}" across, with the four corners touching the center seam intersection.`,
    );
    notes.push(
      `Assembly: STAGE 1 — sew each block as a 4-patch. Join the TL Fabric ${fabA} square to the TR Fabric ${fabB} square to make the top row; join the BL Fabric ${fabB} square to the BR Fabric ${fabA} square to make the bottom row; press seams in opposite directions and join the two rows. STAGE 2 — center one Fabric ${fabK} knot square on-point over the seam intersection (one corner pointing up, one down, one left, one right). Either turn the raw edges under 1/4" and hand- or machine-appliqué it down, or use fusible web for raw-edge appliqué. The four main squares stay full and uncut — the knot is purely on top.`,
    );

    // Optional sashing between blocks (Bow Tie).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "shoofly") {
    // Shoofly: classic 2-fabric 3×3 grid block.
    //   - Fabric A (background): 4 plain side squares per block + background
    //     halves of the 4 corner HST units.
    //   - Fabric B (accent): 1 center square per block + accent halves of
    //     the 4 corner HST units.
    // HST construction (2 pairs per block → 4 HSTs, no waste): pair one
    // bg-starting square + one accent-starting square RST, draw diagonal,
    // sew 1/4" both sides of the line, cut apart → 2 HSTs. Each block needs
    // 4 HSTs → 2 pairs → 2 bg-starting + 2 accent-starting squares per block.
    //
    // `alternateBlocks` (Step 2 toggle, gated by supportsAlternate on the
    // pattern) swaps which fabric plays which role on every other block —
    // even cells keep the primary orientation, odd cells flip. When an odd
    // block count means one side has one extra, that extra block uses the
    // primary orientation (matches how Snowball resolves odd totals).
    const u = s.blockSize / 3;
    const plainCut = u + SEAM;
    const hstCut = u + HST_EXTRA;
    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "B") as FabricKey;

    // Walk the real grid so odd totals split exactly.
    let evenBlocks = 0;
    let oddBlocks = 0;
    for (let r = 0; r < blocksDown; r++) {
      for (let c = 0; c < blocksAcross; c++) {
        if ((r + c) % 2 === 0) evenBlocks++;
        else oddBlocks++;
      }
    }
    const alt = !!s.alternateBlocks;
    // Primary-orientation blocks use bgFab as background, accentFab as accent.
    // Flipped blocks (only when alt is on) use accentFab as background, bgFab as accent.
    const primaryBlocks = alt ? evenBlocks : blockCount;
    const flippedBlocks = alt ? oddBlocks : 0;

    // Per-block piece counts (per role):
    //   background role: 4 plain side squares + 2 HST starting squares
    //   accent role:     1 center square      + 2 HST starting squares
    const bgPlainPrimary = 4 * primaryBlocks;
    const bgHstPrimary = 2 * primaryBlocks;
    const acCenterPrimary = 1 * primaryBlocks;
    const acHstPrimary = 2 * primaryBlocks;

    const bgPlainFlipped = 4 * flippedBlocks; // uses accentFab
    const bgHstFlipped = 2 * flippedBlocks;   // uses accentFab
    const acCenterFlipped = 1 * flippedBlocks; // uses bgFab
    const acHstFlipped = 2 * flippedBlocks;   // uses bgFab

    // Pool by fabric letter so if the user picks A === B (unlikely but valid),
    // one labeled pile appears instead of two of the same fabric.
    // Fabric bgFab totals (as background on primary + as accent on flipped):
    const bgFab_plain = bgPlainPrimary;
    const bgFab_hst = bgHstPrimary + acHstFlipped;
    const bgFab_center = acCenterFlipped;
    // Fabric accentFab totals (as accent on primary + as background on flipped):
    const acFab_center = acCenterPrimary;
    const acFab_hst = acHstPrimary + bgHstFlipped;
    const acFab_plain = bgPlainFlipped;

    if (bgFab === accentFab) {
      // Same fabric plays every role — pool everything into one bucket.
      const plain = bgFab_plain + acFab_plain;
      const center = bgFab_center + acFab_center;
      const hst = bgFab_hst + acFab_hst;
      if (plain > 0) addSquares(reqs[bgFab], "Side squares", plain, plainCut, s.fabricWidth);
      if (center > 0) addSquares(reqs[bgFab], "Center squares", center, plainCut, s.fabricWidth);
      if (hst > 0) addSquares(reqs[bgFab], "HST starting squares (corners)", hst, hstCut, s.fabricWidth);
    } else {
      if (bgFab_plain > 0) addSquares(reqs[bgFab], "Side squares (background role)", bgFab_plain, plainCut, s.fabricWidth);
      if (bgFab_center > 0) addSquares(reqs[bgFab], "Center squares (accent role on flipped blocks)", bgFab_center, plainCut, s.fabricWidth);
      if (bgFab_hst > 0) addSquares(reqs[bgFab], "HST starting squares (corners)", bgFab_hst, hstCut, s.fabricWidth);
      if (acFab_center > 0) addSquares(reqs[accentFab], "Center squares (accent role)", acFab_center, plainCut, s.fabricWidth);
      if (acFab_plain > 0) addSquares(reqs[accentFab], "Side squares (background role on flipped blocks)", acFab_plain, plainCut, s.fabricWidth);
      if (acFab_hst > 0) addSquares(reqs[accentFab], "HST starting squares (corners)", acFab_hst, hstCut, s.fabricWidth);
    }

    notes.push(
      `Each block is a 3×3 grid where each small unit = ${u.toFixed(2)}" finished. Cut sizes: plain squares at ${plainCut.toFixed(2)}" × ${plainCut.toFixed(2)}", HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (finished + 7/8" for the diagonal seam).`,
    );
    if (alt) {
      notes.push(
        `Alternate blocks is ON: ${evenBlocks} blocks use Fabric ${bgFab} as background + Fabric ${accentFab} as accent, and ${oddBlocks} blocks swap those roles — creating a checkerboard across the finished quilt.`,
      );
    } else {
      notes.push(
        `Across all ${blockCount} blocks: Fabric ${bgFab} = ${4 * blockCount} side squares + ${2 * blockCount} HST starting squares; Fabric ${accentFab} = ${blockCount} center squares + ${2 * blockCount} HST starting squares.`,
      );
    }
    notes.push(
      `HST construction: pair one Fabric ${bgFab} HST starting square with one Fabric ${accentFab} HST starting square right sides together (RST). Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line to yield 2 HST units. Press open and trim each unit to ${(u + SEAM).toFixed(3)}" square (finished ${u.toFixed(2)}"). Each block needs 4 corner HSTs — 2 pairs yield exactly 4.`,
    );
    notes.push(
      `Shoofly Assembly Tip: Orient each corner HST so the accent triangle points INWARD toward the center square — when the block is finished you should see the 4 accent triangles + the center accent square form a loose diamond/cross shape in the middle. Lay out the 3×3 grid before sewing (accent corners inward, background sides, center accent), then sew into 3 rows and join the rows.${alt ? " Because Alternate blocks is on, sew both orientations in matching batches, then arrange them in a checkerboard across the quilt." : ""}`,
    );

    // Optional sashing between blocks (Shoofly).
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "jacobs-ladder") {
    // Jacob's Ladder: classic 3×3 nine-patch of nine sub-blocks —
    //   5 four-patches at (0,0),(0,2),(1,1),(2,0),(2,2) + 4 HSTs at
    //   (0,1),(1,0),(1,2),(2,1). Sub-block = 2u × 2u where u = blockSize/6.
    //
    // Per block:
    //   Fabric A (dark FP squares):        10 small squares @ (u + 0.5)"
    //   Fabric B (light FP + HST bg):      10 small squares @ (u + 0.5)"
    //                                       + 2 HST starting squares @ (2u + 0.875)"
    //   Fabric C (ladder HST accent):      2 HST starting squares @ (2u + 0.875)"
    // 2 pairs (C-start + B-start) yield 4 HST units — exactly the 4 needed.
    //
    // `alternateBlocks` only rotates blocks 90° in the layout preview; piece
    // counts and cut sizes are identical whether it's on or off.
    const u = s.blockSize / 6;
    const smallCut = u + SEAM;
    const hstCut = 2 * u + HST_EXTRA;
    const darkFab = (s.assignments["dark"] ?? "A") as FabricKey;
    const lightFab = (s.assignments["light"] ?? "B") as FabricKey;
    const ladderFab = (s.assignments["ladder"] ?? "D") as FabricKey;

    const darkSmallCount = 10 * blockCount;
    const lightSmallCount = 10 * blockCount;
    const lightHstCount = 2 * blockCount;
    const ladderHstCount = 2 * blockCount;

    addSquares(reqs[darkFab], "Four-patch dark squares", darkSmallCount, smallCut, s.fabricWidth);
    addSquares(reqs[lightFab], "Four-patch light squares", lightSmallCount, smallCut, s.fabricWidth);
    addSquares(reqs[lightFab], "HST starting squares (background)", lightHstCount, hstCut, s.fabricWidth);
    addSquares(reqs[ladderFab], "HST starting squares (ladder accent)", ladderHstCount, hstCut, s.fabricWidth);

    notes.push(
      `Each block is a 3×3 arrangement of nine 2u × 2u sub-blocks (u = ${u.toFixed(3)}" finished, 6u = ${s.blockSize}" finished block): FIVE four-patches at the four corners + the center, and FOUR half-square-triangle units on the edges. Each four-patch = 2 dark squares + 2 light squares alternating. Each HST = one large ladder-accent triangle + one background triangle sharing a diagonal.`,
    );
    notes.push(
      `Each block uses: 10 dark small squares (Fabric ${darkFab}) at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}", 10 light small squares (Fabric ${lightFab}) at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}", 2 background HST starting squares (Fabric ${lightFab}) at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}", and 2 ladder-accent HST starting squares (Fabric ${ladderFab}) at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}".`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${darkFab} = ${darkSmallCount} small squares. Fabric ${lightFab} = ${lightSmallCount} small squares + ${lightHstCount} HST starting squares. Fabric ${ladderFab} = ${ladderHstCount} HST starting squares.`,
    );
    notes.push(
      `HST construction: pair one Fabric ${lightFab} HST starting square with one Fabric ${ladderFab} HST starting square right sides together (RST). Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line to yield 2 HST units. Press open and trim each unit to ${(2 * u + SEAM).toFixed(3)}" square (finished ${(2 * u).toFixed(3)}"). Each block needs 4 HSTs — 2 pairs yield exactly 4.`,
    );
    notes.push(
      `Four-patch construction: for each of the 5 four-patches in every block, sew 2 dark squares and 2 light squares into a 2×2 grid, alternating dark/light on the diagonal so dark ends up in opposite corners of the four-patch. Press seams toward the darker fabric so they nest.`,
    );
    notes.push(
      `Jacob's Ladder Assembly Tip: build all ${5 * blockCount} four-patches and all ${4 * blockCount} HST units first. Then lay each block out in a 3×3 arrangement — four-patches at the four corners + the center, HSTs on the four edges. Rotate each HST so its ladder-accent triangle sits on the block's corner-to-corner diagonal side (all 4 HSTs oriented the same way). Sew each block into 3 rows of 3 sub-blocks, then join the rows. Once every block is finished, arrange them in your ${blocksAcross} × ${blocksDown} grid on the floor — for the classic diamond secondary pattern, rotate every other block 90° in a checkerboard so the ladder diagonals from neighboring blocks meet up and form the on-point diamonds. Sew the blocks into rows, then join the rows.`,
    );

    // Optional sashing between blocks (Jacob's Ladder). Note that the classic
    // effect only reads with 0" sashing so the ladders connect — we still
    // support user-chosen sashing but the tip above already recommends 0".
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Note: sashing separates the blocks and will interrupt the diagonal ladder effect — the classic look uses 0" sashing.`,
      );
    }
  } else if (s.pattern === "autumn-tints") {
    // Autumn Tints: 4×4 grid of plain cells (u = blockSize/4). Layout:
    //   dom dom bg  a2
    //   dom dom a1  bg
    //   bg  a1  dom dom
    //   a2  bg  dom dom
    // The grid optimizer merges each solid 2×2 dominant corner into ONE
    // square cut at (2u + 0.5)", saving internal seams and fabric. If the
    // user assigns the same fabric to neighbouring roles, it merges those too.
    const u = s.blockSize / 4;
    const cut = u + SEAM;
    const domFab = (s.assignments["dominant"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["background"] ?? "B") as FabricKey;
    const acc1Fab = (s.assignments["accent1"] ?? "C") as FabricKey;
    const acc2Fab = (s.assignments["accent2"] ?? "D") as FabricKey;
    const grid: FabricKey[][] = [
      [domFab, domFab, bgFab, acc2Fab],
      [domFab, domFab, acc1Fab, bgFab],
      [bgFab, acc1Fab, domFab, domFab],
      [acc2Fab, bgFab, domFab, domFab],
    ];
    const gridPieces = optimizeGrid(grid, u);
    const roleName: Partial<Record<FabricKey, string>> = {};
    for (const [fab, role] of [
      [domFab, "dominant"],
      [bgFab, "background"],
      [acc1Fab, "first accent"],
      [acc2Fab, "second accent"],
    ] as Array<[FabricKey, string]>) {
      roleName[fab] = roleName[fab] ? `${roleName[fab]} & ${role}` : role;
    }
    const labelFor = (p: GridPiece) => {
      const role = roleName[p.fabric] ?? "";
      const cap = role.charAt(0).toUpperCase() + role.slice(1);
      if (p.cellsW === 1 && p.cellsH === 1) return `${cap} squares`;
      if (p.cellsW === p.cellsH) return `${cap} large squares (${p.cellsW}×${p.cellsH} cells)`;
      return `${cap} rectangles (${p.cellsW}×${p.cellsH} cells)`;
    };
    addOptimizedGridPieces(reqs, gridPieces, blockCount, s.fabricWidth, labelFor);

    notes.push(
      `Each block is a 4×4 grid finishing at ${u.toFixed(2)}" per cell. Small squares are cut at ${cut.toFixed(2)}" × ${cut.toFixed(2)}". Fabric ${domFab}'s two solid 2×2 corners are each cut as ONE large square at ${(2 * u + SEAM).toFixed(2)}" × ${(2 * u + SEAM).toFixed(2)}" — fewer seams and less fabric than four small squares. No triangles, no diagonals.`,
    );
    const breakdown = gridPieces.map((p) => {
      const n = p.count * blockCount;
      return `${n} Fabric ${p.fabric} piece${n === 1 ? "" : "s"} at ${p.cutW.toFixed(2)}" × ${p.cutH.toFixed(2)}"`;
    });
    notes.push(`Across all ${blockCount} blocks: ${breakdown.join(", ")}.`);
    notes.push(
      `Autumn Tints Assembly Tip: sew the block as two halves. Top half: sew the small squares into a 2×2 four-patch (Fabric ${bgFab}, ${acc2Fab} over ${acc1Fab}, ${bgFab} — see diagram), then sew it to the right side of the large Fabric ${domFab} square. Bottom half: make the mirror four-patch (${bgFab}, ${acc1Fab} over ${acc2Fab}, ${bgFab}) and sew it to the left side of the second large Fabric ${domFab} square. Join the two halves. Press seams toward the large squares so they nest. Keep every block in the same orientation — the block's 180° rotational symmetry creates the diagonal chain of Fabric ${domFab} across the quilt.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Note: sashing separates the blocks and will interrupt the diagonal chain effect — the classic look uses 0" sashing.`,
      );
    }
  } else if (s.pattern === "card-trick") {
    // Card Trick: 3×3 grid (u = blockSize / 3). Per block:
    //   4 corner HSTs (one per card + background) — 1 HST unit needed per
    //     card, one starter pair (u+0.875) yields 2 HSTs (use 1, waste 1).
    //     → 1 HST starter of each card fabric + 4 HST starters of bg.
    //   4 edge QST units (4-triangle): each cell needs 1 bg quarter + 3 card
    //     quarters (2 from the card that lies "on top" in that cell, 1 from
    //     its neighbor). Convention: 1 QST starter (u+1.25) per needed
    //     quarter, discard excess.
    //     → 4 bg QST starters + 3 QST starters per card across the edges
    //       (2 in its "double" cell + 1 in its neighbor's cell).
    //   1 center QST unit: 4 quarters, one per card.
    //     → 1 QST starter per card.
    //   Per-card QST total: 3 (edges) + 1 (center) = 4 QST starters.
    const u = s.blockSize / 3;
    const hstCut = u + HST_EXTRA;
    const qstCut = u + 1.25;

    const cA = (s.assignments["cardA"] ?? "A") as FabricKey;
    const cB = (s.assignments["cardB"] ?? "B") as FabricKey;
    const cC = (s.assignments["cardC"] ?? "C") as FabricKey;
    const cD = (s.assignments["cardD"] ?? "D") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "E") as FabricKey;
    const cardFabs: FabricKey[] = [cA, cB, cC, cD];
    const cardLabels = ["A", "B", "C", "D"];

    addSquares(reqs[bgFab], "HST starting squares (background corners)", 4 * blockCount, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "QST starting squares (edge backgrounds)", 4 * blockCount, qstCut, s.fabricWidth);
    cardFabs.forEach((fab, i) => {
      addSquares(reqs[fab], `HST starting squares (Card ${cardLabels[i]} corner)`, blockCount, hstCut, s.fabricWidth);
      addSquares(reqs[fab], `QST starting squares (Card ${cardLabels[i]} — 3 edge + 1 center)`, 4 * blockCount, qstCut, s.fabricWidth);
    });

    notes.push(
      `Each block is a 3×3 grid where each cell = ${u.toFixed(2)}" finished. The four corners are HSTs (background + one card), the four edge cells are 4-triangle QST units (1 background quarter + 3 card quarters — the card that lies "on top" in that cell contributes 2, its neighbor 1), and the center cell is a 4-triangle QST where all four cards meet.`,
    );
    notes.push(
      `Per block, cut: 4 background HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (Fabric ${bgFab}), 4 background QST starting squares at ${qstCut.toFixed(2)}" × ${qstCut.toFixed(2)}" (Fabric ${bgFab}), and for EACH card 1 HST starting square at ${hstCut.toFixed(3)}" + 4 QST starting squares at ${qstCut.toFixed(2)}" (cards A=${cA}, B=${cB}, C=${cC}, D=${cD}). QST squares are cut larger to absorb the diagonal bias trim on both axes.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${4 * blockCount} background HST squares and ${4 * blockCount} background QST squares (Fabric ${bgFab}); for each card, ${blockCount} HST square + ${4 * blockCount} QST squares (Fabrics ${cA}, ${cB}, ${cC}, ${cD}).`,
    );
    notes.push(
      `HST construction (corner units): pair one card HST starting square with one background HST starting square RST. Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line to yield 2 HST units — use one for this corner and set the extra aside (or use it in another project). Trim each unit to ${(u + SEAM).toFixed(3)}" square. Repeat for each of the 4 corners so every card fabric has its own HST corner.`,
    );
    notes.push(
      `QST construction (edge + center units): cut each QST starting square at ${qstCut.toFixed(2)}", then slice each square across BOTH diagonals — you'll get 4 quarter-triangles per starting square. For each of the 4 edge cells, combine 1 background quarter (on the outside edge) with 3 card quarters: 2 from the card that lies "on top" in that cell and 1 from its neighboring card. For the 1 center cell, combine 1 quarter from EACH of the four cards so all four card fabrics meet at the block's center point. Sew the quarters into square units, trimming to ${(u + SEAM).toFixed(3)}" finished.`,
    );
    notes.push(
      `Card Trick Assembly Tip: build the 9 units first (4 HST corners + 5 QST units — 4 edges and 1 center), then arrange them in the 3×3 grid so each 'card' diamond is centered on one of the four internal grid intersections. The Top Left Card occupies the top-left quadrant, the Top Right Card the top-right, the Bottom Right Card the bottom-right, and the Bottom Left Card the bottom-left — all four cards meet at the exact center of the block. Sew each row of 3 units together with a scant 1/4" seam, then join the 3 rows. Keep every block in the same orientation across the quilt so the four card colors line up consistently.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "F") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "oh-susannah") {
    // Oh Susannah: 4×4 grid, u = blockSize/4. Per block:
    //   Fabric A (dominant): 4 plain squares (outer ring) + 2 HST starter
    //                        squares (2 pairs → 4 HST units, one per center cell)
    //   Fabric B (secondary): 4 plain squares (outer ring) — no HSTs
    //   Fabric C (background): 4 plain squares (block corners) + 2 HST starter
    //                          squares (paired with A to form the 4 center HSTs)
    // Every plain square finishes at u"; HST starter squares are u+0.875".
    const u = s.blockSize / 4;
    const plainCut = u + SEAM;
    const hstCut = u + HST_EXTRA;
    const domFab = (s.assignments["dominant"] ?? "A") as FabricKey;
    const secFab = (s.assignments["secondary"] ?? "B") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "C") as FabricKey;

    const domPlain = 4 * blockCount;
    const domHst = 2 * blockCount;
    const secPlain = 4 * blockCount;
    const bgPlain = 4 * blockCount;
    const bgHst = 2 * blockCount;

    // Pool per fabric letter so shared letters (e.g. A === C) collapse to one
    // pile, matching how the other multi-role patterns handle pooling.
    type Bucket = { plain: number; hst: number };
    const buckets: Partial<Record<FabricKey, Bucket>> = {};
    const add = (fab: FabricKey, plain: number, hst: number) => {
      const b = (buckets[fab] ??= { plain: 0, hst: 0 });
      b.plain += plain; b.hst += hst;
    };
    add(domFab, domPlain, domHst);
    add(secFab, secPlain, 0);
    add(bgFab, bgPlain, bgHst);
    for (const fab of ALL_FABRIC_KEYS) {
      const b = buckets[fab];
      if (!b) continue;
      if (b.plain > 0) addSquares(reqs[fab], "Plain squares", b.plain, plainCut, s.fabricWidth);
      if (b.hst > 0) addSquares(reqs[fab], "HST starting squares (center 2×2)", b.hst, hstCut, s.fabricWidth);
    }

    notes.push(
      `Each block is a 4×4 grid where each cell finishes at ${u.toFixed(2)}". The 12 outer-ring cells are plain squares; the center 2×2 is 4 Half Square Triangle units. Plain squares cut at ${plainCut.toFixed(2)}" × ${plainCut.toFixed(2)}"; HST starting squares cut at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" (finished + 7/8" for the diagonal seam).`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${domFab} = ${domPlain} plain squares + ${domHst} HST starting squares; Fabric ${secFab} = ${secPlain} plain squares; Fabric ${bgFab} = ${bgPlain} plain squares (block corners) + ${bgHst} HST starting squares.`,
    );
    notes.push(
      `HST construction (center 2×2): pair one Fabric ${domFab} HST starting square with one Fabric ${bgFab} HST starting square right sides together (RST). Draw a diagonal line corner to corner on the lighter square. Sew a scant 1/4" on each side of the line. Cut apart on the line to yield 2 HST units. Press open and trim each unit to ${(u + SEAM).toFixed(3)}" square (finished ${u.toFixed(2)}"). Each block needs 4 center HSTs — 2 pairs yield exactly 4.`,
    );
    notes.push(
      `Oh Susannah Assembly Tip: lay out each block in the 4×4 grid — Fabric ${bgFab} in the 4 outer corners, Fabric ${domFab} in the 4 "cross-arm" positions at (top-mid-left), (mid-left-top?), etc. and Fabric ${secFab} in the OTHER 4 outer-ring cells. Rotate each center HST so the Fabric ${domFab} triangle sits at the OUTER corner of its cell and the Fabric ${bgFab} triangle points toward the block CENTER — the 4 background triangles will meet to form a diamond in the middle. Sew each row of 4 units together with a scant 1/4" seam, pressing seams in alternating directions row by row so they nest. Then join the 4 rows. Keep every block in the same orientation across the quilt so the center diamonds line up cleanly.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "twin-star") {
    // Twin Star: 3×3 grid, u = blockSize/3. Per block:
    //   Fabric C (bg): 5 plain squares (4 corners + center) ONLY — never
    //                  appears inside any edge unit.
    //   Fabric A (large star): 2 HST starter squares (cut on ONE diagonal only
    //                          → 4 half-triangles, one per edge cell).
    //   Fabric B (small point): 1 QST starter (4 quarter-triangles, one per
    //                           edge cell).
    //   Fabric D (second point): 1 QST starter (4 quarter-triangles, one per
    //                            edge cell) — a fully distinct fabric from bg.
    // Plain cut u+SEAM; HST cut u+0.875; QST cut u+1.25.
    const u = s.blockSize / 3;
    const plainCut = u + SEAM;
    const hstCut = u + HST_EXTRA;
    const qstCut = u + 1.25;
    const starFab = (s.assignments["star"] ?? "A") as FabricKey;
    const pointFab = (s.assignments["point"] ?? "B") as FabricKey;
    const point2Fab = (s.assignments["point2"] ?? "D") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "C") as FabricKey;

    // Pool by fabric letter so shared letters collapse.
    type Bucket = { plain: number; hst: number; qst: number };
    const buckets: Partial<Record<FabricKey, Bucket>> = {};
    const add = (fab: FabricKey, plain: number, hst: number, qst: number) => {
      const b = (buckets[fab] ??= { plain: 0, hst: 0, qst: 0 });
      b.plain += plain; b.hst += hst; b.qst += qst;
    };
    add(bgFab, 5 * blockCount, 0, 0);
    add(starFab, 0, 2 * blockCount, 0);
    add(pointFab, 0, 0, 1 * blockCount);
    add(point2Fab, 0, 0, 1 * blockCount);
    for (const fab of ALL_FABRIC_KEYS) {
      const b = buckets[fab];
      if (!b) continue;
      if (b.plain > 0) addSquares(reqs[fab], "Plain squares (background corners + center)", b.plain, plainCut, s.fabricWidth);
      if (b.hst > 0) addSquares(reqs[fab], "HST starting squares (large star triangles)", b.hst, hstCut, s.fabricWidth);
      if (b.qst > 0) addSquares(reqs[fab], "QST starting squares (small triangles)", b.qst, qstCut, s.fabricWidth);
    }

    notes.push(
      `Each block is a 3×3 grid where each cell finishes at ${u.toFixed(2)}". The 4 corners and center cell are plain background squares (Fabric ${bgFab}); the 4 edge cells are 3-triangle units (1 large Fabric ${starFab} triangle + 1 small Fabric ${pointFab} triangle + 1 small Fabric ${point2Fab} triangle) rotated 90° around the block. Fabric ${bgFab} never appears inside an edge unit.`,
    );
    notes.push(
      `Per block, cut: 5 background plain squares at ${plainCut.toFixed(2)}" × ${plainCut.toFixed(2)}" (Fabric ${bgFab}); 2 HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}" of Fabric ${starFab}; 1 QST starting square at ${qstCut.toFixed(2)}" × ${qstCut.toFixed(2)}" of Fabric ${pointFab}; and 1 QST starting square at ${qstCut.toFixed(2)}" × ${qstCut.toFixed(2)}" of Fabric ${point2Fab}.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${bgFab} = ${5 * blockCount} plain squares; Fabric ${starFab} = ${2 * blockCount} HST starting squares; Fabric ${pointFab} = ${blockCount} QST starting squares; Fabric ${point2Fab} = ${blockCount} QST starting squares.`,
    );
    notes.push(
      `HST construction (large star triangles): cut each Fabric ${starFab} HST starting square once corner-to-corner on the diagonal to yield 2 large half-triangles. Each starter square produces 2 large star triangles; each block needs 4, so 2 starter squares per block.`,
    );
    notes.push(
      `QST construction (small triangles): cut each QST starting square across BOTH diagonals to yield 4 quarter-triangles per square. Each block needs 4 small Fabric ${pointFab} quarters (one per edge cell) and 4 small Fabric ${point2Fab} quarters (one per edge cell) — so 1 QST square of each fabric per block covers it exactly.`,
    );
    notes.push(
      `Twin Star Assembly Tip: build each edge cell by sewing the small Fabric ${pointFab} + Fabric ${point2Fab} quarter-triangles together along their short edges into a triangle unit, then sew that unit onto the large Fabric ${starFab} half-triangle along the cell's diagonal. Trim to ${(u + SEAM).toFixed(3)}" square. Rotate the 4 edge units 90° around the block (top-center → middle-right → bottom-center → middle-left) so all 4 large Fabric ${starFab} triangles spin the same direction — this is what makes the two nested stars appear. Sew each row of 3 units together with a scant 1/4" seam, then join the 3 rows. Keep every block in the same orientation across the quilt so the stars line up consistently.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "star-and-cross") {
    // Star & Cross: 5×5 unit grid, u = blockSize/5. Rectangles + squares only.
    // Per block:
    //   Fabric A (bg):     4 large 2u×u rectangles (top/bottom of each corner
    //                      unit) + 4 small u×u squares (outer-diagonal square
    //                      of each corner unit).
    //   Fabric B (accent): 4 small u×u squares (inner square of each corner
    //                      unit, always next to the cross).
    //   Fabric C (cross):  4 large 2u×u rectangles (top/bottom/left/right arms).
    //                      The vertical arms are cut u×2u — same 2u×u piece
    //                      shape, just rotated when assembling.
    //   Fabric D (center): 1 small u×u square.
    const u = s.blockSize / 5;
    const sqCut = u + SEAM;
    const rectLong = 2 * u + SEAM;
    const rectShort = u + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const crossFab = (s.assignments["cross"] ?? "C") as FabricKey;
    const centerFab = (s.assignments["center"] ?? "D") as FabricKey;

    // Pool by fabric letter and shape so shared assignments pack together
    // without losing the real construction role of each piece.
    type Bucket = {
      bgSquares: number;
      accentSquares: number;
      centerSquares: number;
      bgRects: number;
      crossRects: number;
    };
    const buckets: Partial<Record<FabricKey, Bucket>> = {};
    const add = (fab: FabricKey, values: Partial<Bucket>) => {
      const b = (buckets[fab] ??= {
        bgSquares: 0,
        accentSquares: 0,
        centerSquares: 0,
        bgRects: 0,
        crossRects: 0,
      });
      for (const key of Object.keys(values) as Array<keyof Bucket>) {
        b[key] += values[key] ?? 0;
      }
    };
    add(bgFab, { bgSquares: 4 * blockCount, bgRects: 4 * blockCount });
    add(accFab, { accentSquares: 4 * blockCount });
    add(crossFab, { crossRects: 4 * blockCount });
    add(centerFab, { centerSquares: blockCount });
    for (const fab of ALL_FABRIC_KEYS) {
      const b = buckets[fab];
      if (!b) continue;
      const squareCount = b.bgSquares + b.accentSquares + b.centerSquares;
      const rectCount = b.bgRects + b.crossRects;
      const squareRoles = [
        b.bgSquares > 0 ? "corner background" : "",
        b.accentSquares > 0 ? "corner accent" : "",
        b.centerSquares > 0 ? "center" : "",
      ].filter(Boolean).join(" + ");
      const rectRoles = [
        b.bgRects > 0 ? "corner background runs" : "",
        b.crossRects > 0 ? "cross arms" : "",
      ].filter(Boolean).join(" + ");
      if (squareCount > 0) {
        addSquares(reqs[fab], `${squareRoles} squares (${u.toFixed(2)}" finished)`, squareCount, sqCut, s.fabricWidth);
      }
      if (rectCount > 0) {
        addRails(reqs[fab], `Continuous 1×2 ${rectRoles} (${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" finished)`, rectCount, rectLong, rectShort, s.fabricWidth);
      }
    }

    notes.push(
      `Each block is based on a 5×5 grid where each unit finishes at ${u.toFixed(2)}". Cut 4 continuous 1×2 background rectangles at ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}" (Fabric ${bgFab}), 4 separate background squares at ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}" (Fabric ${bgFab}), 4 accent squares at ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}" (Fabric ${accFab}), 4 continuous 1×2 cross-arm rectangles at ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}" (Fabric ${crossFab}), and 1 separate center square at ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}" (Fabric ${centerFab}). Do not sub-cut either type of 1×2 rectangle into unit squares.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${bgFab} = ${4 * blockCount} rectangles + ${4 * blockCount} squares; Fabric ${accFab} = ${4 * blockCount} squares; Fabric ${crossFab} = ${4 * blockCount} rectangles; Fabric ${centerFab} = ${blockCount} squares.`,
    );
    notes.push(
      `Star & Cross Assembly Tip: make 4 corner units first. For each corner, sew 1 background square to 1 accent square, keeping the accent toward the block center; then sew that pair to the long edge of 1 continuous background rectangle. The rectangle forms the corner unit's outer row, so all 4 corner units use the same horizontal-pair construction and require only straight seams. Arrange the finished units as a 3×3 layout: top row = corner | vertical cross arm | corner; middle row = horizontal cross arm | center square | horizontal cross arm; bottom row = corner | vertical cross arm | corner. Rotate the corner units so every accent square points inward, then join the 3 sections. Keep every cross arm as one continuous rectangle—do not piece it from two squares.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "idaho-beauty") {
    // Idaho Beauty: 3×3 core surrounded by a half-width outer ring.
    // In finished sizes: core = blockSize / 4, outer ring = core / 2.
    // Per block:
    //   Fabric A: 4 small outer-corner squares, 4 core diamond-base squares,
    //     and 12 half-width rectangles (4 plain outer middles + 8 goose bases).
    //   Fabric B: 32 small corner squares (16 for diamonds + 16 for geese).
    //   Fabric C: 5 plain core squares in the X pattern.
    const core = s.blockSize / 4;
    const ring = core / 2;
    const coreCut = core + SEAM;
    const ringCut = ring + SEAM;
    const ringRectLong = core + SEAM;
    const ringRectShort = ring + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const solidFab = (s.assignments["solid"] ?? "C") as FabricKey;

    // Pool by fabric letter so shared letters collapse into one pile per
    // shape/size bucket.
    type Bucket = {
      coreSquares: number; // (core + SEAM) squares
      ringSquares: number; // (ring + SEAM) squares
      ringRects: number;   // (core + SEAM) × (ring + SEAM) rectangles
    };
    const buckets: Partial<Record<FabricKey, Bucket>> = {};
    const add = (fab: FabricKey, coreSq: number, ringSq: number, ringRect: number) => {
      const b = (buckets[fab] ??= { coreSquares: 0, ringSquares: 0, ringRects: 0 });
      b.coreSquares += coreSq;
      b.ringSquares += ringSq;
      b.ringRects += ringRect;
    };
    // Fabric A: 4 diamond bases, 4 small true-corner squares, 12 half-width rectangles.
    add(bgFab, 4 * blockCount, 4 * blockCount, 12 * blockCount);
    // Fabric B: 16 diamond corner squares + 16 goose corner squares.
    add(accFab, 0, 32 * blockCount, 0);
    // Fabric C: 5 core squares only — never used in any triangle.
    add(solidFab, 5 * blockCount, 0, 0);

    for (const fab of ALL_FABRIC_KEYS) {
      const b = buckets[fab];
      if (!b) continue;
      if (b.coreSquares > 0) {
        addSquares(reqs[fab], `Core squares (${core.toFixed(2)}" finished)`, b.coreSquares, coreCut, s.fabricWidth);
      }
      if (b.ringSquares > 0) {
        addSquares(reqs[fab], `Small outer-ring/corner squares (${ring.toFixed(2)}" finished)`, b.ringSquares, ringCut, s.fabricWidth);
      }
      if (b.ringRects > 0) {
        addRails(reqs[fab], `Half-width outer-ring rectangles (${core.toFixed(2)}" × ${ring.toFixed(2)}" finished)`, b.ringRects, ringRectLong, ringRectShort, s.fabricWidth);
      }
    }

    notes.push(
      `Each Idaho Beauty block is a 3×3 core surrounded by a half-width outer ring. The 3×3 core cells finish at ${core.toFixed(2)}"; the outside ring finishes at ${ring.toFixed(2)}" wide. Per block cut: 4 Fabric ${bgFab} core diamond-base squares + 5 Fabric ${solidFab} solid core squares at ${coreCut.toFixed(2)}" × ${coreCut.toFixed(2)}"; 4 Fabric ${bgFab} small corner squares at ${ringCut.toFixed(2)}" × ${ringCut.toFixed(2)}"; 12 Fabric ${bgFab} half-width rectangles at ${ringRectLong.toFixed(2)}" × ${ringRectShort.toFixed(2)}"; and 32 Fabric ${accFab} small corner squares at ${ringCut.toFixed(2)}" × ${ringCut.toFixed(2)}" for the diamond and goose triangles.`,
    );
    notes.push(
      `Fabric ${solidFab} only appears as plain, uncut core squares — never inside a triangle. The outside ring is intentionally half the width of the core cells, matching the reference block proportions.`,
    );
    notes.push(
      `Diamond units (4 per block): use the stitch-and-flip corner method. Place a Fabric ${accFab} ${ringCut.toFixed(2)}" corner square RST on a corner of a Fabric ${bgFab} ${coreCut.toFixed(2)}" base square. Draw a diagonal on the small square from the outer corner to the inner corner. Sew on the line, trim the outer corner ~1/4" beyond the seam, press the small triangle open. Repeat on all 4 corners — Fabric ${bgFab} becomes the on-point diamond and Fabric ${accFab} fills the 4 corner triangles. Trim to ${coreCut.toFixed(2)}" square if needed.`,
    );
    notes.push(
      `Outer-ring geese units (8 per block, 2 per side): start with one Fabric ${bgFab} ${ringRectLong.toFixed(2)}" × ${ringRectShort.toFixed(2)}" rectangle and two Fabric ${accFab} ${ringCut.toFixed(2)}" corner squares. Stitch-and-flip one accent square onto each end so the Fabric ${bgFab} triangle points inward toward the block center and the Fabric ${accFab} triangles stay in the outside corners. Rotate these half-width units around the block just like the reference image.`,
    );
    notes.push(
      `Idaho Beauty Assembly Tip: build a half-width outer ring around the 3×3 core. Top and bottom rows are: small Fabric ${bgFab} square | goose | Fabric ${bgFab} rectangle | goose | small Fabric ${bgFab} square. The 3×3 core is: ${solidFab} | diamond | ${solidFab}; diamond | ${solidFab} | diamond; ${solidFab} | diamond | ${solidFab}. The left and right ring sides are goose | Fabric ${bgFab} rectangle | goose, with every Fabric ${bgFab} goose triangle pointing inward.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "checkerboard") {
    // Checkerboard: nested block. Outer is a full-block QST hourglass
    // (Fabric A top+bottom, Fabric B left+right). Inner is an on-point
    // square filling the middle — pieced as a plain 2×2 of smaller squares
    // (Fabric C in the top+bottom positions, Fabric D in left+right), then
    // set on-point into the outer hourglass.
    //
    // Inner geometry (from a 400-unit block, diamond points at edge
    // midpoints): the inner on-point square has finished DIAGONAL = S, so
    // finished side = S · √2 / 2. That inner square is built from a 2×2 of
    // small squares, each with finished side = S · √2 / 4 (≈ 0.3536 · S),
    // cut at (S · √2 / 4) + 0.5" for a standard 1/4" seam allowance.
    const S = s.blockSize;
    const outerCut = S + 1.25;
    const innerSquareFinished = (S * Math.SQRT2) / 4;
    const innerSquareCut = innerSquareFinished + SEAM;
    const aFab = (s.assignments["outerA"] ?? "A") as FabricKey;
    const bFab = (s.assignments["outerB"] ?? "B") as FabricKey;
    const cFab = (s.assignments["innerC"] ?? "C") as FabricKey;
    const dFab = (s.assignments["innerD"] ?? "D") as FabricKey;

    addSquares(reqs[aFab], "Outer QST starting squares (top + bottom)", 2 * blockCount, outerCut, s.fabricWidth);
    addSquares(reqs[bFab], "Outer QST starting squares (left + right)", 2 * blockCount, outerCut, s.fabricWidth);
    addSquares(reqs[cFab], "Inner small squares (top + bottom positions)", 2 * blockCount, innerSquareCut, s.fabricWidth);
    addSquares(reqs[dFab], "Inner small squares (left + right positions)", 2 * blockCount, innerSquareCut, s.fabricWidth);

    notes.push(
      `Each block is a nested design: 4 large outer QST quarter-triangles (2 Fabric ${aFab} top+bottom + 2 Fabric ${bFab} left+right) form the outer hourglass, and inside them sits an on-point square pieced from a 2×2 of 4 small plain squares (2 Fabric ${cFab} in the top+bottom positions + 2 Fabric ${dFab} in the left+right positions). All four fabrics meet at the exact block center.`,
    );
    notes.push(
      `Per block, cut: 2 Fabric ${aFab} + 2 Fabric ${bFab} outer QST starting squares at ${outerCut.toFixed(2)}" × ${outerCut.toFixed(2)}" (finished ${S}" + 1.25" for two diagonal seams), and 2 Fabric ${cFab} + 2 Fabric ${dFab} inner plain squares at ${innerSquareCut.toFixed(2)}" × ${innerSquareCut.toFixed(2)}" (finished ${innerSquareFinished.toFixed(2)}" + 1/2" for seam allowance).`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${2 * blockCount} outer QST squares each of Fabrics ${aFab} and ${bFab}; ${2 * blockCount} inner plain squares each of Fabrics ${cFab} and ${dFab}.`,
    );
    notes.push(
      `Outer hourglass construction: slice each outer QST starting square across BOTH diagonals to yield 4 quarter-triangles per starter. Combine 2 Fabric ${aFab} + 2 Fabric ${bFab} quarters into one full-block hourglass unit (Fabric ${aFab} at top and bottom, Fabric ${bFab} at left and right).`,
    );
    notes.push(
      `Inner on-point square: arrange the 4 small squares in a 2×2 grid — Fabric ${cFab} in the top-left and bottom-right positions, Fabric ${dFab} in the top-right and bottom-left positions (a simple checkerboard 2×2). Sew each row of 2, then join the rows to make one small pieced square. Rotate that pieced square 45° so it sits on-point — its 4 corners now point up/down/left/right, with Fabric ${cFab} landing at the top and bottom positions and Fabric ${dFab} at the left and right.`,
    );
    notes.push(
      `Checkerboard Assembly Tip: build the 2×2 inner square first and set it on-point at the block center, then piece it into the outer hourglass so all four fabric points meet cleanly at the true center. Keep every block in the same orientation across the quilt so the outer top/bottom and left/right fabrics line up consistently.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "cabin-in-the-cotton") {
    // Courthouse Steps log cabin in a 300-unit drafting space:
    //   center 60×60, ring strip width 40. Three rounds, each added in
    //   opposite pairs (top+bottom, then left+right). Round 3 alternates
    //   between Fabric D and Fabric E by (row+col) parity.
    //
    // In finished inches for block size S:
    //   center finished side = S/5
    //   ring strip finished width = 2S/15
    //   Round 1: short = S/5,       tall = 7S/15
    //   Round 2: short = 7S/15,     tall = 11S/15
    //   Round 3: short = 11S/15,    tall = S
    //
    // Per block:
    //   Fabric A (center + Round 2): 1 center square + 2 R2-short + 2 R2-tall
    //   Fabric B (Round 1):          2 R1-short + 2 R1-tall
    //   Fabric D or E (Round 3):     2 R3-short + 2 R3-tall  (whichever fabric this block uses)
    const S = s.blockSize;
    const stripFin = (2 * S) / 15;
    const stripCut = stripFin + SEAM;
    const centerCut = S / 5 + SEAM;
    const r1Short = S / 5 + SEAM;
    const r1Tall = (7 * S) / 15 + SEAM;
    const r2Short = (7 * S) / 15 + SEAM;
    const r2Tall = (11 * S) / 15 + SEAM;
    const r3Short = (11 * S) / 15 + SEAM;
    const r3Tall = S + SEAM;

    const centerFab = (s.assignments["center"] ?? "A") as FabricKey;
    const r1Fab = (s.assignments["round1"] ?? "B") as FabricKey;
    const dFab = (s.assignments["round3Even"] ?? "D") as FabricKey;
    const eFab = (s.assignments["round3Odd"] ?? "E") as FabricKey;

    // Count blocks per outer-ring fabric by (row+col) parity. When the
    // "same block everywhere" toggle is on (alternateBlocks), every block
    // uses the Fabric D outer ring instead and Fabric E drops out entirely.
    const uniformOuter = !!s.alternateBlocks;
    let evenBlocks = 0;
    for (let j = 0; j < blocksDown; j++) {
      for (let i = 0; i < blocksAcross; i++) {
        if ((i + j) % 2 === 0) evenBlocks++;
      }
    }
    if (uniformOuter) evenBlocks = blockCount;
    const oddBlocks = blockCount - evenBlocks;

    // Fabric A: centers + Round 2 strips
    addSquares(reqs[centerFab], "Center squares", blockCount, centerCut, s.fabricWidth);
    addRails(reqs[centerFab], `Round 2 top + bottom strips (${r2Short.toFixed(2)}" × ${stripCut.toFixed(2)}")`, 2 * blockCount, r2Short, stripCut, s.fabricWidth);
    addRails(reqs[centerFab], `Round 2 left + right strips (${r2Tall.toFixed(2)}" × ${stripCut.toFixed(2)}")`, 2 * blockCount, r2Tall, stripCut, s.fabricWidth);

    // Fabric B: Round 1 strips
    addRails(reqs[r1Fab], `Round 1 top + bottom strips (${r1Short.toFixed(2)}" × ${stripCut.toFixed(2)}")`, 2 * blockCount, r1Short, stripCut, s.fabricWidth);
    addRails(reqs[r1Fab], `Round 1 left + right strips (${r1Tall.toFixed(2)}" × ${stripCut.toFixed(2)}")`, 2 * blockCount, r1Tall, stripCut, s.fabricWidth);

    // Fabric D (+ E when the outer ring alternates): Round 3 (outer ring)
    const evenTag = uniformOuter ? "" : ` — "even" blocks`;
    if (evenBlocks > 0) {
      addRails(reqs[dFab], `Round 3 top + bottom strips (${r3Short.toFixed(2)}" × ${stripCut.toFixed(2)}")${evenTag}`, 2 * evenBlocks, r3Short, stripCut, s.fabricWidth);
      addRails(reqs[dFab], `Round 3 left + right strips (${r3Tall.toFixed(2)}" × ${stripCut.toFixed(2)}")${evenTag}`, 2 * evenBlocks, r3Tall, stripCut, s.fabricWidth);
    }
    if (oddBlocks > 0) {
      addRails(reqs[eFab], `Round 3 top + bottom strips (${r3Short.toFixed(2)}" × ${stripCut.toFixed(2)}") — "odd" blocks`, 2 * oddBlocks, r3Short, stripCut, s.fabricWidth);
      addRails(reqs[eFab], `Round 3 left + right strips (${r3Tall.toFixed(2)}" × ${stripCut.toFixed(2)}") — "odd" blocks`, 2 * oddBlocks, r3Tall, stripCut, s.fabricWidth);
    }

    notes.push(
      uniformOuter
        ? `Cabin in the Cotton is a Courthouse Steps log cabin: a ${(S / 5).toFixed(2)}" center square (Fabric ${centerFab}), then three rings of ${stripFin.toFixed(2)}"-wide strips added in opposite pairs — Round 1 (Fabric ${r1Fab}), Round 2 (Fabric ${centerFab} again), and Round 3 outer ring (Fabric ${dFab}). Every block is pieced identically, so the whole quilt repeats one block.`
        : `Cabin in the Cotton is a Courthouse Steps log cabin: a ${(S / 5).toFixed(2)}" center square (Fabric ${centerFab}), then three rings of ${stripFin.toFixed(2)}"-wide strips added in opposite pairs — Round 1 (Fabric ${r1Fab}), Round 2 (Fabric ${centerFab} again), and Round 3 outer ring which alternates by block position between Fabric ${dFab} and Fabric ${eFab}.`,
    );
    notes.push(
      uniformOuter
        ? `Per block, cut: 1 center at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}" (Fabric ${centerFab}); 2 Round-1 short strips at ${r1Short.toFixed(2)}" × ${stripCut.toFixed(2)}" + 2 Round-1 tall strips at ${r1Tall.toFixed(2)}" × ${stripCut.toFixed(2)}" (Fabric ${r1Fab}); 2 Round-2 short at ${r2Short.toFixed(2)}" × ${stripCut.toFixed(2)}" + 2 Round-2 tall at ${r2Tall.toFixed(2)}" × ${stripCut.toFixed(2)}" (Fabric ${centerFab}); and 2 Round-3 short at ${r3Short.toFixed(2)}" × ${stripCut.toFixed(2)}" + 2 Round-3 tall at ${r3Tall.toFixed(2)}" × ${stripCut.toFixed(2)}" (Fabric ${dFab}).`
        : `Per block, cut: 1 center at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}" (Fabric ${centerFab}); 2 Round-1 short strips at ${r1Short.toFixed(2)}" × ${stripCut.toFixed(2)}" + 2 Round-1 tall strips at ${r1Tall.toFixed(2)}" × ${stripCut.toFixed(2)}" (Fabric ${r1Fab}); 2 Round-2 short at ${r2Short.toFixed(2)}" × ${stripCut.toFixed(2)}" + 2 Round-2 tall at ${r2Tall.toFixed(2)}" × ${stripCut.toFixed(2)}" (Fabric ${centerFab}); and 2 Round-3 short at ${r3Short.toFixed(2)}" × ${stripCut.toFixed(2)}" + 2 Round-3 tall at ${r3Tall.toFixed(2)}" × ${stripCut.toFixed(2)}" from Fabric ${dFab} OR Fabric ${eFab} depending on the block's position.`,
    );
    notes.push(
      uniformOuter
        ? `Across all ${blockCount} blocks: every block uses Fabric ${dFab} for the outer ring, so all ${blockCount} blocks are identical. (Fabric ${eFab} isn't used in this setting.)`
        : `Across all ${blockCount} blocks: ${evenBlocks} blocks use Fabric ${dFab} for the outer ring and ${oddBlocks} blocks use Fabric ${eFab}, forming a checkerboard of outer rings across the finished quilt.`,
    );
    notes.push(
      uniformOuter
        ? `How to sew each block (Courthouse Steps): place the center square in front of you. Sew Round 1's TOP strip and BOTTOM strip on first (both are the short length — they match the center's width). Press outward. Now sew Round 1's LEFT and RIGHT strips (the tall length — they span the center + both just-added strips). Press outward. Repeat for Round 2 with Fabric ${centerFab} (top+bottom first, then left+right) and Round 3 with Fabric ${dFab}. Every block is made exactly the same way.`
        : `How to sew each block (Courthouse Steps): place the center square in front of you. Sew Round 1's TOP strip and BOTTOM strip on first (both are the short length — they match the center's width). Press outward. Now sew Round 1's LEFT and RIGHT strips (the tall length — they span the center + both just-added strips). Press outward. Repeat for Round 2 with Fabric ${centerFab} (top+bottom first, then left+right), and Round 3 with either Fabric ${dFab} or Fabric ${eFab} depending on the block's grid position.`,
    );
    notes.push(
      uniformOuter
        ? `Layout tip: all ${blockCount} blocks are identical, so you can chain-piece every round in one go and lay the ${blocksAcross} × ${blocksDown} grid out in any order.`
        : `Layout tip: before sewing Round 3, lay out your ${blocksAcross} × ${blocksDown} grid and mark each block as "even" (Fabric ${dFab}) or "odd" (Fabric ${eFab}) — the top-left block is "even" and it alternates in a checkerboard from there. Sew all "even" blocks with Fabric ${dFab} outer rings and all "odd" blocks with Fabric ${eFab} outer rings, then assemble the quilt to reveal the two-tone border effect.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "F") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Note: sashing separates the outer rings of neighboring blocks, so the checkerboard border effect is strongest when sashing is 0".`,
      );
    }
  } else if (s.pattern === "fancy-stripe") {
    // Fancy Stripe = 16 identical HST units per block arranged as a 4×4 HST
    // grid. Each HST finishes at blockSize/4. Two fabrics share every HST,
    // and each pair of squares (one A + one B) yields 2 finished HSTs — so
    // per block we need 8 A squares + 8 B squares, all cut the same size.
    const hstFinished = s.blockSize / 4;
    const cut = hstFinished + HST_EXTRA;
    const hstUnits = blockCount * 16;
    const squaresA = 8 * blockCount;
    const squaresB = 8 * blockCount;
    const fA = (s.assignments["fabA"] ?? "A") as FabricKey;
    const fB = (s.assignments["fabB"] ?? "B") as FabricKey;
    addSquares(reqs[fA], "HST starting squares (Fabric A)", squaresA, cut, s.fabricWidth);
    addSquares(reqs[fB], "HST starting squares (Fabric B)", squaresB, cut, s.fabricWidth);
    notes.push(
      `Each Fancy Stripe block = 16 Half Square Triangle units arranged as a strict 4×4 HST grid (four 2×2 stripe quadrants). Across all ${blockCount} blocks: ${hstUnits} HST units total.`,
    );
    notes.push(
      `Cut ${squaresA} squares of Fabric ${fA} and ${squaresB} squares of Fabric ${fB}, all at ${cut}" × ${cut}" (each HST finishes at ${hstFinished.toFixed(2)}" — one quarter of the ${s.blockSize}" block — plus 7/8" extra for the diagonal seam).`,
    );
    notes.push(
      `To make the HST units: place one Fabric ${fA} square and one Fabric ${fB} square right sides together (RST). On the back of the top square, draw a diagonal from corner to corner. Sew a 1/4" seam on the LEFT of the line and another on the RIGHT, then cut along the drawn line. Each pair of squares yields 2 finished HST units — press seams toward the darker fabric and trim each to ${(hstFinished + SEAM).toFixed(2)}" square.`,
    );
    notes.push(
      `Fancy Stripe assembly: lay 16 trimmed HSTs into a 4×4 grid. The top-left 2×2 quadrant uses anti-diagonal HSTs in all four cells: Fabric ${fA} in the upper-left and lower-right cells, Fabric ${fB} in the other two. Mirror that quadrant horizontally for the top-right, vertically for the bottom-left, and both directions for the bottom-right so Fabric ${fA} forms the diagonal stripe bands shown in the block preview. Sew the 4 rows of 4 HSTs, press row seams in alternating directions so they nest, then sew the 4 rows together.`,
    );
    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge. Note: the diamond lattice reads strongest with sashing set to 0" so neighboring blocks meet edge-to-edge.`,
      );
    }
  } else if (s.pattern === "maple-star") {
    // Maple Star: unequal 5×5 grid with track sizes [s, s, C, s, s], where
    // C = 2s. All piecing is squares and rectangles — the 4 side flying-geese
    // caps are made with stitch-and-flip corners, not pre-cut triangles.
    // Per block:
    //   Fabric A (bg): 4 small squares (s×s) + 8 rectangles (s×C). Four of
    //                  those rectangles are outer background pieces; four are
    //                  flying-geese cap bases.
    //   Fabric B (accent): 12 small squares (s×s). Four are inner-ring squares;
    //                      eight are stitch-and-flip corners for the 4 caps.
    //   Fabric C (frame): 4 rectangles (s×C) forming the shafts/frame.
    //   Fabric D (center): 1 large square C×C (2s × 2s).
    const s6 = s.blockSize / 6;   // 1 sub-unit (finished)
    const sCut = s6 + SEAM;        // small square / short side cut
    const CCut = 2 * s6 + SEAM;    // large square / long side cut
    const rectLong = 2 * s6 + SEAM;
    const rectShort = s6 + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const framFab = (s.assignments["points"] ?? "C") as FabricKey;
    const centFab = (s.assignments["center"] ?? "D") as FabricKey;

    type Bucket = { sq_s: number; sq_C: number; rect: number };
    const buckets: Partial<Record<FabricKey, Bucket>> = {};
    const add = (fab: FabricKey, sq_s: number, sq_C: number, rect: number) => {
      const b = (buckets[fab] ??= { sq_s: 0, sq_C: 0, rect: 0 });
      b.sq_s += sq_s;
      b.sq_C += sq_C;
      b.rect += rect;
    };
    // Per block:
    //   A: 4 small squares (s × s) + 8 rectangles (C × s): 4 outer background
    //      rectangles and 4 flying-geese cap bases.
    //   B: 12 small squares (s × s): 4 inner-ring squares + 8 cap flip corners.
    //   C: 4 frame/shaft rectangles (C × s).
    //   D: 1 center large square (C × C).
    add(bgFab, 4 * blockCount, 0, 8 * blockCount);
    add(accFab, 12 * blockCount, 0, 0);
    add(framFab, 0, 0, 4 * blockCount);
    add(centFab, 0, 1 * blockCount, 0);

    for (const fab of ALL_FABRIC_KEYS) {
      const b = buckets[fab];
      if (!b) continue;
      if (b.sq_s > 0) {
        addSquares(reqs[fab], `Small squares (${s6.toFixed(2)}" finished)`, b.sq_s, sCut, s.fabricWidth);
      }
      if (b.sq_C > 0) {
        addSquares(reqs[fab], `Large square (${(2 * s6).toFixed(2)}" finished)`, b.sq_C, CCut, s.fabricWidth);
      }
      if (b.rect > 0) {
        addRails(reqs[fab], `Rectangles (${(2 * s6).toFixed(2)}" × ${s6.toFixed(2)}" finished)`, b.rect, rectLong, rectShort, s.fabricWidth);
      }
    }

    notes.push(
      `Each Maple Star block uses an unequal 5×5 grid with track sizes s, s, C, s, s (C = 2s). The side points are 4 identical units rotated around the center: each unit has 1 Fabric ${bgFab} rectangle cap, 2 Fabric ${accFab} stitch-and-flip corner squares, and 1 Fabric ${framFab} shaft rectangle. Per block cut: 4 Fabric ${bgFab} small squares at ${sCut.toFixed(2)}" × ${sCut.toFixed(2)}"; 8 Fabric ${bgFab} rectangles at ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}" (4 outer background rectangles + 4 goose cap bases); 12 Fabric ${accFab} small squares at ${sCut.toFixed(2)}" × ${sCut.toFixed(2)}" (4 inner squares + 8 flip corners); 4 Fabric ${framFab} frame/shaft rectangles at ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}"; 1 Fabric ${centFab} hearth at ${CCut.toFixed(2)}" × ${CCut.toFixed(2)}".`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${bgFab} = ${4 * blockCount} small squares + ${8 * blockCount} rectangles; Fabric ${accFab} = ${12 * blockCount} small squares; Fabric ${framFab} = ${4 * blockCount} rectangles; Fabric ${centFab} = ${blockCount} large square.`,
    );
    notes.push(
      `Flying-geese caps (stitch-and-flip): each of the 4 caps per block = 1 Fabric ${bgFab} rectangle + 2 Fabric ${accFab} small squares. Draw a diagonal on the back of each Fabric ${accFab} square, place one square right-sides-together over each end of the Fabric ${bgFab} rectangle, sew ON the marked lines so the two seams meet at the middle of the inner edge, trim the outer corners to 1/4" seams, and press the Fabric ${accFab} triangles open. The top cap has a Fabric ${bgFab} triangle pointing down between two Fabric ${accFab} triangles; rotate that same cap for the right, bottom, and left sides.`,
    );
    notes.push(
      `Maple Star assembly: arrange the pieces in 5 rows: row 1 = Fabric ${bgFab} rectangle, top flying-geese cap, Fabric ${bgFab} rectangle; row 2 = Fabric ${bgFab} square, Fabric ${accFab} square, Fabric ${framFab} rectangle, Fabric ${accFab} square, Fabric ${bgFab} square; row 3 = left rotated cap, Fabric ${framFab} rectangle, Fabric ${centFab} square, Fabric ${framFab} rectangle, right rotated cap; row 4 repeats row 2; row 5 = Fabric ${bgFab} rectangle, bottom rotated cap, Fabric ${bgFab} rectangle. Sew each row, then join the 5 rows together.`,
    );



    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "love-in-a-mist") {
    // Love in a Mist: 3×3 nine-patch on a 6-unit grid (u = blockSize/6).
    // Each macro cell = 2u × 2u; corner cells subdivide into 2×2 sub-cells of u × u.
    //
    // Per block:
    //   Edge-middle s-i-s units (4). Each unit:
    //     - 1 Fabric B diamond square, 2u × 2u finished
    //     - 2 Fabric C stitch-and-flip corners on the block's OUTER edge
    //     - 2 Fabric A stitch-and-flip corners on the inward side
    //   Center cell:
    //     - 1 plain Fabric A square, 2u × 2u finished
    //   Corner 4-patches (4). Each unit:
    //     - 1 plain Fabric C square, u × u finished (outer corner)
    //     - 1 plain Fabric B square, u × u finished (inner corner)
    //     - 2 HST units (Fabric C + Fabric B). 1 C-start + 1 B-start square
    //       yield exactly 2 HSTs. Each starting square is (u + 7/8)".
    //
    // Totals per block:
    //   Fabric A: 8 flip corners at (u + 1/2)" + 1 center square at (2u + 1/2)".
    //   Fabric B: 4 diamond squares at (2u + 1/2)" + 4 plain small squares
    //             at (u + 1/2)" + 4 HST starting squares at (u + 7/8)".
    //   Fabric C: 8 flip corners at (u + 1/2)" + 4 plain small squares at
    //             (u + 1/2)" + 4 HST starting squares at (u + 7/8)".
    const u = s.blockSize / 6;
    const smallCut = u + SEAM;
    const largeCut = 2 * u + SEAM;
    const hstCut = u + HST_EXTRA;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const outerFab = (s.assignments["outer"] ?? "C") as FabricKey;

    addSquares(reqs[bgFab], `Stitch-and-flip corner squares (${u.toFixed(2)}" finished) — inward corners of the 4 edge diamond units`, 8 * blockCount, smallCut, s.fabricWidth);
    addSquares(reqs[bgFab], `Plain center squares (${(2 * u).toFixed(2)}" finished)`, blockCount, largeCut, s.fabricWidth);
    addSquares(reqs[accentFab], `Diamond squares (${(2 * u).toFixed(2)}" finished) — 4 edge units`, 4 * blockCount, largeCut, s.fabricWidth);
    addSquares(reqs[accentFab], `Plain accent squares (${u.toFixed(2)}" finished) — inner corner of each four-patch`, 4 * blockCount, smallCut, s.fabricWidth);
    addSquares(reqs[accentFab], `HST starting squares (accent half) — ${u.toFixed(2)}" finished`, 4 * blockCount, hstCut, s.fabricWidth);
    addSquares(reqs[outerFab], `Stitch-and-flip corner squares (${u.toFixed(2)}" finished) — outer corners of the 4 edge diamond units`, 8 * blockCount, smallCut, s.fabricWidth);
    addSquares(reqs[outerFab], `Plain outer corner squares (${u.toFixed(2)}" finished) — 4 block corners`, 4 * blockCount, smallCut, s.fabricWidth);
    addSquares(reqs[outerFab], `HST starting squares (outer half) — ${u.toFixed(2)}" finished`, 4 * blockCount, hstCut, s.fabricWidth);

    notes.push(
      `Each Love in a Mist block is a 3×3 nine-patch on a 6-unit drafting grid (u = ${u.toFixed(2)}"). Cut per block: 8 Fabric ${bgFab} stitch-and-flip squares at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; 1 Fabric ${bgFab} center square at ${largeCut.toFixed(2)}" × ${largeCut.toFixed(2)}"; 4 Fabric ${accentFab} diamond squares at ${largeCut.toFixed(2)}" × ${largeCut.toFixed(2)}"; 4 Fabric ${accentFab} plain small squares at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; 8 Fabric ${outerFab} stitch-and-flip squares at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; 4 Fabric ${outerFab} plain small squares at ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; and 4 Fabric ${accentFab} + 4 Fabric ${outerFab} HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}".`,
    );
    notes.push(
      `Square-in-a-square units (4 per block — edge-middle cells only): take one Fabric ${accentFab} ${largeCut.toFixed(2)}" square. Draw a diagonal on the back of 2 Fabric ${outerFab} and 2 Fabric ${bgFab} ${smallCut.toFixed(2)}" squares. Place the 2 Fabric ${outerFab} squares on the two corners that will face the OUTSIDE edge of the block, and the 2 Fabric ${bgFab} squares on the two corners facing the block center. Sew ON each marked line, trim the outer corner to a 1/4" seam allowance, and press the triangles open. The finished unit reads as a Fabric ${accentFab} diamond on point with Fabric ${outerFab} points on the outside of the block and Fabric ${bgFab} points toward the center. The center cell is one plain Fabric ${bgFab} square, not a diamond.`,
    );
    notes.push(
      `Corner four-patches (4 per block): pair one Fabric ${outerFab} HST starting square with one Fabric ${accentFab} HST starting square right sides together, draw the diagonal on the lighter square, sew a scant 1/4" on each side, cut on the line, press open, and trim each HST to ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}". One pair yields exactly the 2 HSTs needed for one corner. Arrange each corner four-patch as: outer-outer sub-cell (touching the block corner) = plain Fabric ${outerFab} square; inner-inner sub-cell (touching the block center) = plain Fabric ${accentFab} square; the two remaining sub-cells (the outside edges of the block) = HSTs with the Fabric ${outerFab} half on the outer edge and the Fabric ${accentFab} triangle pointing toward the 4-patch center. Rotate the same unit 90°/180°/270° for the other three corners.`,
    );
    notes.push(
      `Love in a Mist Assembly Tip: lay the 9 finished units out in a 3×3 grid (corner 4-patches at the 4 corners, square-in-a-square units at the 4 edge middles, and a plain background square in the center). Sew each row of 3 units, then join the 3 rows. Across all ${blockCount} blocks: Fabric ${bgFab} = ${8 * blockCount} flip squares + ${blockCount} center squares; Fabric ${accentFab} = ${4 * blockCount} diamond squares + ${4 * blockCount} plain small squares + ${4 * blockCount} HST starting squares; Fabric ${outerFab} = ${8 * blockCount} flip squares + ${4 * blockCount} plain small squares + ${4 * blockCount} HST starting squares.`,
    );



    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "four-x-star") {
    // Four X Star: strict 5×5 grid of 25 equal cells (u = blockSize / 5).
    //
    // Per block:
    //   Fabric A (bg)     : 8 plain squares (4 block corners + 4 around center)
    //                       + the background half of all 8 HST units
    //   Fabric B (accent) : the accent half of all 8 HST units
    //   Fabric C (squares): 4 plain squares set diagonally around the center
    //   Fabric D (dark)   : 5 plain squares forming the X (center + 4 edge middles)
    //
    // HSTs are made two-at-a-time: 1 Fabric A start square + 1 Fabric B start
    // square = 2 finished HSTs, so 8 HSTs need 4 + 4 starting squares.
    const u = s.blockSize / 5;
    const sqCut = u + SEAM;
    const hstCut = u + HST_EXTRA;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const sqFab = (s.assignments["squares"] ?? "C") as FabricKey;
    const darkFab = (s.assignments["dark"] ?? "D") as FabricKey;

    addSquares(reqs[bgFab], `Plain background squares (${u.toFixed(2)}" finished) — 4 block corners + 4 around the center`, 8 * blockCount, sqCut, s.fabricWidth);
    addSquares(reqs[bgFab], `HST starting squares (background half) — ${u.toFixed(2)}" finished`, 4 * blockCount, hstCut, s.fabricWidth);
    addSquares(reqs[accFab], `HST starting squares (star-point half) — ${u.toFixed(2)}" finished`, 4 * blockCount, hstCut, s.fabricWidth);
    addSquares(reqs[sqFab], `Inner accent squares (${u.toFixed(2)}" finished) — 4 per block`, 4 * blockCount, sqCut, s.fabricWidth);
    addSquares(reqs[darkFab], `X squares (${u.toFixed(2)}" finished) — center + 4 edge middles`, 5 * blockCount, sqCut, s.fabricWidth);

    notes.push(
      `Each Four X Star block is a 5×5 grid of 25 equal cells (each ${u.toFixed(2)}" finished). Cut per block: 8 Fabric ${bgFab} squares at ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}"; 4 Fabric ${sqFab} squares at ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}"; 5 Fabric ${darkFab} squares at ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}"; and 4 Fabric ${bgFab} + 4 Fabric ${accFab} HST starting squares at ${hstCut.toFixed(3)}" × ${hstCut.toFixed(3)}".`,
    );
    notes.push(
      `Half-square triangles (8 per block): pair one Fabric ${bgFab} and one Fabric ${accFab} ${hstCut.toFixed(3)}" square right sides together, draw a diagonal on the back of the lighter square, sew a scant 1/4" on both sides of the line, cut on the line, press open, and trim each unit to ${sqCut.toFixed(2)}" × ${sqCut.toFixed(2)}". Each pair yields 2 HSTs, so 4 pairs give the 8 units one block needs.`,
    );
    notes.push(
      `Four X Star layout — build it row by row (positions are column 1–5, left to right):\n` +
        `Row 1: Fabric ${bgFab} square · HST (Fabric ${accFab} triangle in the BOTTOM-LEFT corner) · Fabric ${darkFab} square · HST (Fabric ${accFab} in the BOTTOM-RIGHT) · Fabric ${bgFab} square.\n` +
        `Row 2: HST (Fabric ${accFab} in the TOP-RIGHT) · Fabric ${sqFab} square · Fabric ${bgFab} square · Fabric ${sqFab} square · HST (Fabric ${accFab} in the TOP-LEFT).\n` +
        `Row 3: Fabric ${darkFab} · Fabric ${bgFab} · Fabric ${darkFab} · Fabric ${bgFab} · Fabric ${darkFab}.\n` +
        `Row 4: HST (Fabric ${accFab} in the BOTTOM-RIGHT) · Fabric ${sqFab} · Fabric ${bgFab} · Fabric ${sqFab} · HST (Fabric ${accFab} in the BOTTOM-LEFT).\n` +
        `Row 5: Fabric ${bgFab} square · HST (Fabric ${accFab} in the TOP-LEFT) · Fabric ${darkFab} square · HST (Fabric ${accFab} in the TOP-RIGHT) · Fabric ${bgFab} square.\n` +
        `Check as you go: the two accent triangles nearest each Fabric ${sqFab} square should point at that square's OUTER corner, forming one arm of the X. The whole block has 90° rotational symmetry — rotate it a quarter turn and it looks identical.`,
    );
    notes.push(
      `Four X Star Assembly Tip: sew each row of 5 units together pressing seams in alternating directions row to row, then join the 5 rows and press. Across all ${blockCount} blocks: Fabric ${bgFab} = ${8 * blockCount} plain squares + ${4 * blockCount} HST starting squares; Fabric ${accFab} = ${4 * blockCount} HST starting squares; Fabric ${sqFab} = ${4 * blockCount} squares; Fabric ${darkFab} = ${5 * blockCount} squares.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "antique-tile") {
    // Antique Tile: straight seams only — no triangles anywhere.
    // 6-unit drafting grid with 1-1-2-1-1 row/column tracks (u = blockSize / 6).
    //
    // Per block:
    //   Fabric A (corner): 4 rectangles 2u × 1u + 4 squares 1u × 1u
    //   Fabric B (edge)  : 4 rectangles 2u × 1u (outer edge middles)
    //   Fabric C (accent): 4 squares 1u × 1u
    //   Fabric D (frame) : 4 rectangles 2u × 1u (around the centre square)
    //   Fabric E (center): 1 square 2u × 2u
    const u = s.blockSize / 6;
    const smallCut = u + SEAM;
    const longCut = 2 * u + SEAM;
    const centerCut = 2 * u + SEAM;

    const cornerFab = (s.assignments["corner"] ?? "A") as FabricKey;
    const edgeFab = (s.assignments["edge"] ?? "B") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "C") as FabricKey;
    const frameFab = (s.assignments["frame"] ?? "D") as FabricKey;
    const centerFab = (s.assignments["center"] ?? "E") as FabricKey;

    addRails(
      reqs[cornerFab],
      `Corner rectangles (${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" finished) — 4 per block`,
      4 * blockCount,
      longCut,
      smallCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[cornerFab],
      `Corner squares (${u.toFixed(2)}" finished) — 4 per block`,
      4 * blockCount,
      smallCut,
      s.fabricWidth,
    );
    addRails(
      reqs[edgeFab],
      `Outer edge rectangles (${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" finished) — 4 per block`,
      4 * blockCount,
      longCut,
      smallCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[accentFab],
      `Small accent squares (${u.toFixed(2)}" finished) — 4 per block`,
      4 * blockCount,
      smallCut,
      s.fabricWidth,
    );
    addRails(
      reqs[frameFab],
      `Centre frame rectangles (${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" finished) — 4 per block`,
      4 * blockCount,
      longCut,
      smallCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[centerFab],
      `Centre squares (${(2 * u).toFixed(2)}" finished) — 1 per block`,
      1 * blockCount,
      centerCut,
      s.fabricWidth,
    );

    notes.push(
      `Each Antique Tile block is drafted on a 6-unit grid (u = ${u.toFixed(2)}" finished) with row and column tracks of 1-1-2-1-1, so the middle row and middle column are ${(2 * u).toFixed(2)}" while the others are ${u.toFixed(2)}". Every piece is a square or a rectangle — there are no triangles and no diagonal cuts in this block.`,
    );
    notes.push(
      `Cut per block (all measurements include the 1/4" seam allowance): Fabric ${cornerFab} — 4 rectangles ${longCut.toFixed(2)}" × ${smallCut.toFixed(2)}" and 4 squares ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; Fabric ${edgeFab} — 4 rectangles ${longCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; Fabric ${accentFab} — 4 squares ${smallCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; Fabric ${frameFab} — 4 rectangles ${longCut.toFixed(2)}" × ${smallCut.toFixed(2)}"; Fabric ${centerFab} — 1 square ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}".`,
    );
    notes.push(
      `Antique Tile layout — build it in 5 rows (left to right). Rows 1, 2, 4 and 5 finish ${u.toFixed(2)}" tall; row 3 finishes ${(2 * u).toFixed(2)}" tall.\n` +
        `Row 1: Fabric ${cornerFab} rectangle (laid horizontally) · Fabric ${edgeFab} rectangle (horizontal) · Fabric ${cornerFab} rectangle (horizontal).\n` +
        `Row 2: Fabric ${cornerFab} square · Fabric ${accentFab} square · Fabric ${frameFab} rectangle (horizontal) · Fabric ${accentFab} square · Fabric ${cornerFab} square.\n` +
        `Row 3: Fabric ${edgeFab} rectangle (turned VERTICALLY) · Fabric ${frameFab} rectangle (vertical) · Fabric ${centerFab} centre square · Fabric ${frameFab} rectangle (vertical) · Fabric ${edgeFab} rectangle (vertical).\n` +
        `Row 4: same as row 2.\n` +
        `Row 5: same as row 1.\n` +
        `Check as you go: the block has 90° rotational symmetry — turn it a quarter turn and it should look identical.`,
    );
    notes.push(
      `Antique Tile Assembly Tip: press the seams in each row in alternating directions so the joins nest when you sew the rows together, then press the row seams away from the tall middle row. Across all ${blockCount} blocks: Fabric ${cornerFab} = ${4 * blockCount} rectangles + ${4 * blockCount} squares; Fabric ${edgeFab} = ${4 * blockCount} rectangles; Fabric ${accentFab} = ${4 * blockCount} squares; Fabric ${frameFab} = ${4 * blockCount} rectangles; Fabric ${centerFab} = ${blockCount} centre squares.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "F") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "economy-block") {
    // Economy Block (double square-in-a-square).
    //
    // Geometry, working outward from the middle:
    //   Round 2 (outer corner triangles) frame an on-point square whose
    //   points touch the midpoints of the block edges → that unit's finished
    //   side = blockSize / √2.
    //   Round 1 (first triangles) frame the centre square the same way inside
    //   that unit → centre finished side = (blockSize / √2) / √2 = blockSize / 2.
    //   Two 45° rotations = 90°, so the centre square ends up straight (not
    //   on point), exactly as in the reference diagram.
    //
    // Cutting per block:
    //   Centre square: (blockSize / 2) + 1/2" seam allowance.
    //   Round 1: 2 squares at (finished side of the round-1 unit) / 2 + 7/8",
    //            i.e. (blockSize / √2) / 2 + 7/8", each cut once on the
    //            diagonal → 4 triangles.
    //   Round 2: 2 squares at (blockSize / 2) + 7/8", each cut once on the
    //            diagonal → 4 triangles.
    const SQRT2 = Math.SQRT2;
    const centerFinished = s.blockSize / 2;
    const round1UnitFinished = s.blockSize / SQRT2;
    const centerCut = centerFinished + SEAM;
    const round1Cut = round1UnitFinished / 2 + HST_EXTRA;
    const round2Cut = s.blockSize / 2 + HST_EXTRA;

    const centerFab = (s.assignments["center"] ?? "A") as FabricKey;
    const r1Fab = (s.assignments["round1"] ?? "B") as FabricKey;
    const r2Fab = (s.assignments["round2"] ?? "C") as FabricKey;

    const centerCount = blockCount;
    const r1SqCount = 2 * blockCount;
    const r2SqCount = 2 * blockCount;

    addSquares(reqs[centerFab], "Centre squares", centerCount, centerCut, s.fabricWidth);
    addSquares(reqs[r1Fab], "Round 1 triangle squares||then cut each square ONCE corner-to-corner on the diagonal", r1SqCount, round1Cut, s.fabricWidth);
    addSquares(reqs[r2Fab], "Round 2 corner triangle squares||then cut each square ONCE corner-to-corner on the diagonal", r2SqCount, round2Cut, s.fabricWidth);

    notes.push(
      `Each Economy Block = 1 centre square + 4 round-1 triangles + 4 outer corner triangles. Finished sizes inside a ${s.blockSize}" block: centre square ${centerFinished.toFixed(2)}" (it sits STRAIGHT, not on point), round-1 unit ${round1UnitFinished.toFixed(2)}" measured on point.`,
    );
    notes.push(
      `Cutting per block — Fabric ${centerFab}: 1 square at ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}". Fabric ${r1Fab}: 2 squares at ${round1Cut.toFixed(2)}", each cut ONCE corner-to-corner on the diagonal → 4 triangles. Fabric ${r2Fab}: 2 squares at ${round2Cut.toFixed(2)}", each cut ONCE on the diagonal → 4 triangles. The +7/8" on the triangle squares is the standard half-square-triangle allowance, because two edges of every triangle land on the bias.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${centerCount} centre squares (Fabric ${centerFab}), ${r1SqCount} round-1 squares (Fabric ${r1Fab}, yielding ${4 * blockCount} triangles) and ${r2SqCount} corner squares (Fabric ${r2Fab}, yielding ${4 * blockCount} triangles).`,
    );
    notes.push(
      `How to sew ONE block — ROUND 1. Fold each round-1 triangle in half along its long (bias) edge and finger-press to mark its centre; fold the centre square in half both ways and crease the midpoints too. Place one triangle on the TOP edge of the centre square right sides together, long edge along the square's edge, creases matched — the triangle's tips will hang past each corner by about 3/8". Sew a 1/4" seam, unfold, press toward the triangle. Repeat on the BOTTOM edge, then the LEFT, then the RIGHT (opposite sides first keeps the unit square).`,
    );
    notes.push(
      `ROUND 1 TRIM. You now have a square with the centre sitting on point. Trim it to ${(round1UnitFinished + SEAM).toFixed(2)}" square, keeping exactly 1/4" of fabric beyond each point of the centre square on all four sides — that 1/4" is the seam allowance that stops the points getting chopped off later. Do not skip this trim.`,
    );
    notes.push(
      `ROUND 2. Repeat the exact same process with the 4 Fabric ${r2Fab} triangles: crease-mark centres, add the triangles to opposite sides first (top, bottom, then left, right), press outward each time. Trim the finished block to ${(s.blockSize + SEAM).toFixed(2)}" square with 1/4" beyond the points of the round-1 square on every side. Finished size in the quilt: ${s.blockSize}".`,
    );
    notes.push(
      `Economy Block tips: (1) The triangle squares are cut generously on purpose — trimming twice is what keeps every point crisp. (2) Press seams toward the triangles after each round so the bulk falls away from the points. (3) Handle the long bias edges gently and avoid tugging while sewing, or the block will bow. (4) Starch or spray-size the triangle fabric before cutting to tame the bias. (5) Chain-piece all your "top and bottom" triangles across every block first, then all the sides — it's much faster and more consistent.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "california-quilt") {
    // California Quilt — a nine-patch drafted on a 6-unit grid (u = blockSize / 6),
    // so every macro cell finishes 2u × 2u.
    //
    // Per block:
    //   Fabric A (bg)    : 8 rectangles 2u × 1u — two stacked in each corner
    //                      cell; the inner one of each pair gets a 1u accent
    //                      stitch-and-flip corner.
    //   Fabric B (geese) : 4 outer edge rectangles 2u × 1u + 4 goose
    //                      rectangles 2u × 1u (same cut size = 8 total).
    //   Fabric C (accent): 12 stitch-and-flip squares 1u (4 corner tips +
    //                      8 goose sides) + 2 squares cut once on the diagonal
    //                      → the 4 triangles framing the centre diamond.
    //   Fabric D (center): 1 square set on point, finished side 2u / √2.
    const u = s.blockSize / 6;
    const rectCutW = 2 * u + SEAM;
    const rectCutH = u + SEAM;
    const flipCut = u + SEAM;
    const centerCut = (2 * u) / Math.SQRT2 + SEAM;
    const centerTriCut = u + HST_EXTRA;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const geeseFab = (s.assignments["geese"] ?? "B") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "C") as FabricKey;
    const centerFab = (s.assignments["center"] ?? "D") as FabricKey;

    const bgRects = 8 * blockCount;
    const geeseRects = 8 * blockCount;
    const flipSquares = 12 * blockCount;
    const centerTriSquares = 2 * blockCount;
    const centerSquares = blockCount;

    addRails(reqs[bgFab], "Background rectangles (corner units)", bgRects, rectCutW, rectCutH, s.fabricWidth);
    addRails(reqs[geeseFab], "Edge & goose rectangles", geeseRects, rectCutW, rectCutH, s.fabricWidth);
    addSquares(reqs[accentFab], "Accent stitch-and-flip squares", flipSquares, flipCut, s.fabricWidth);
    addSquares(
      reqs[accentFab],
      "Centre frame triangle squares||then cut each square ONCE corner-to-corner on the diagonal",
      centerTriSquares,
      centerTriCut,
      s.fabricWidth,
    );
    addSquares(reqs[centerFab], "Centre diamond squares", centerSquares, centerCut, s.fabricWidth);

    notes.push(
      `Each California Quilt block is a 3×3 nine-patch drafted on a 6-unit grid (u = ${u.toFixed(2)}" finished), so each of the nine cells finishes ${(2 * u).toFixed(2)}" square: 4 plain background corners tipped with an accent triangle, 4 flying-geese edge units pointing in at the middle, and a square-in-a-square centre.`,
    );
    notes.push(
      `Cut per block (all sizes include the 1/4" seam allowance): Fabric ${bgFab} — 8 rectangles ${rectCutH.toFixed(2)}" × ${rectCutW.toFixed(2)}". Fabric ${geeseFab} — 8 rectangles ${rectCutH.toFixed(2)}" × ${rectCutW.toFixed(2)}". Fabric ${accentFab} — 12 squares ${flipCut.toFixed(2)}" × ${flipCut.toFixed(2)}" plus 2 squares ${centerTriCut.toFixed(2)}" × ${centerTriCut.toFixed(2)}" cut ONCE corner-to-corner on the diagonal (4 triangles). Fabric ${centerFab} — 1 square ${centerCut.toFixed(2)}" × ${centerCut.toFixed(2)}".`,
    );
    notes.push(
      `Corner units (make 4). Draw a diagonal line corner to corner on the back of 4 of the Fabric ${accentFab} ${flipCut.toFixed(2)}" squares. Place one on ONE END of a Fabric ${bgFab} rectangle, right sides together, corners matched; sew ON the drawn line, trim the outer corner away leaving 1/4", and press the little accent triangle open. Sew that unit UNDER a plain Fabric ${bgFab} rectangle so the accent tip ends up at the inner corner of the 2u square — the tip must point at the middle of the block.`,
    );
    notes.push(
      `Flying-geese units (make 4). Take a Fabric ${geeseFab} rectangle and two marked Fabric ${accentFab} ${flipCut.toFixed(2)}" squares. Sew one square on the LEFT end on the drawn line, trim, press open; repeat on the RIGHT end. You get a ${geeseFab} triangle pointing to one long edge with an accent triangle either side. Sew a plain Fabric ${geeseFab} rectangle to the FLAT side so the goose points inward. The unit finishes ${(2 * u).toFixed(2)}" square.`,
    );
    notes.push(
      `Centre unit (make 1). Crease the midpoints of the Fabric ${centerFab} square and the long edge of each Fabric ${accentFab} triangle. Add a triangle to the top and bottom edges first, press outward, then the left and right — opposite sides first keeps it square. Trim the finished unit to ${(2 * u + SEAM).toFixed(2)}" square, leaving exactly 1/4" beyond each point of the centre diamond.`,
    );
    notes.push(
      `Block assembly — sew in 3 rows: Row 1 = corner unit · geese unit (goose pointing DOWN) · corner unit. Row 2 = geese unit (goose pointing RIGHT) · centre unit · geese unit (goose pointing LEFT). Row 3 = corner unit · geese unit (goose pointing UP) · corner unit. Rotate each corner unit so its accent tip faces the centre. Press row seams in alternating directions so they nest, then join the rows. The block has 90° rotational symmetry — give it a quarter turn to check.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${bgFab} = ${bgRects} rectangles; Fabric ${geeseFab} = ${geeseRects} rectangles; Fabric ${accentFab} = ${flipSquares} flip squares + ${centerTriSquares} triangle squares (${4 * blockCount} triangles); Fabric ${centerFab} = ${centerSquares} centre squares. Tip: chain-piece all the stitch-and-flip corners in one pass, and save the trimmed-off corners — sewn a second time 1/2" from the line they become bonus half-square triangles.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "clowns-choice") {
    // Clown's Choice — 3×3 grid of thirds (u = blockSize / 3).
    // Per block:
    //   5 hourglass (QST) units — 4 corners + centre. Each unit = 2 accent
    //     quarter-triangles (left + right) + 2 background quarters (top +
    //     bottom).
    //   4 plain accent squares — the edge cells.
    // QST construction: one accent square + one background square, both cut
    // at u + 1.25", yield TWO finished hourglass units. So the accent and
    // background QST starting squares are each ceil(units / 2).
    const u = s.blockSize / 3;
    const qstCut = u + 1.25;
    const plainCut = u + SEAM;

    const accentFab = (s.assignments["accent"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;

    const hourglassUnits = 5 * blockCount;
    const qstPairs = Math.ceil(hourglassUnits / 2);
    const plainSquares = 4 * blockCount;

    addSquares(reqs[accentFab], "QST starting squares (hourglass units)", qstPairs, qstCut, s.fabricWidth);
    addSquares(reqs[accentFab], "Plain edge squares", plainSquares, plainCut, s.fabricWidth);
    addSquares(reqs[bgFab], "QST starting squares (hourglass units)", qstPairs, qstCut, s.fabricWidth);

    notes.push(
      `Each Clown's Choice block is a 3×3 grid of ${u.toFixed(2)}" finished cells: hourglass (quarter-square-triangle) units in the four corners and the centre, and plain Fabric ${accentFab} squares in the four edge cells. Every hourglass faces the same way — background triangles top and bottom, accent triangles left and right.`,
    );
    notes.push(
      `Cut per block (sizes include the 1/4" seam allowance where noted): 4 Fabric ${accentFab} squares at ${plainCut.toFixed(2)}" (the edge cells). For the 5 hourglass units you need 3 Fabric ${accentFab} squares and 3 Fabric ${bgFab} squares at ${qstCut.toFixed(2)}" — each accent/background pair yields 2 finished hourglasses, so 3 pairs give 6 and you'll have one spare per block (bank the extras for a scrappy backing). Across all ${blockCount} blocks that's ${qstPairs} accent and ${qstPairs} background QST starting squares plus ${plainSquares} plain accent squares.`,
    );
    notes.push(
      `How to make the hourglass units: pair one accent and one background ${qstCut.toFixed(2)}" square right sides together (RST). Draw a diagonal line corner to corner on the back of the lighter square, sew a 1/4" seam down each side of the line, then cut on the line — that's 2 half-square-triangle (HST) units. Press seams toward the accent. Stack 2 HSTs RST with opposite fabrics facing each other and the centre seams nested, draw a NEW diagonal line perpendicular to the existing seam, sew 1/4" each side, cut on the line and press. You now have 2 hourglass units, each with 4 triangles meeting dead centre. Trim every unit to ${(u + SEAM).toFixed(2)}" square, keeping the centre point exactly on the diagonal.`,
    );
    notes.push(
      `Assemble the block: Row 1 = hourglass, plain accent square, hourglass. Row 2 = plain accent square, hourglass, plain accent square. Row 3 = hourglass, plain accent square, hourglass. Rotate every hourglass so the BACKGROUND triangles sit at the top and bottom and the ACCENT triangles at the left and right — all five units match. Sew each row across, press row seams in alternating directions so they nest, then join the three rows. The finished block should measure ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Clown's Choice tips: (1) The QST squares are cut 1 1/4" oversized on purpose — trimming after piecing is what keeps the four-triangle centres sharp. (2) Starch the fabric before cutting; the hourglass units are all bias on the outer edges and stretch easily. (3) Keep every block in the same orientation across the quilt so the bowties line up row to row.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "corner-beam") {
    // Corner Beam — four identical quadrant units per block (u = blockSize / 2).
    // Each quadrant = one beam square with two background stitch-and-flip
    // rectangles sewn across two adjacent corners, which trims the beam back
    // into a wedge springing from the quadrant's outer corner.
    const u = s.blockSize / 2;
    const beamCut = u + SEAM;
    const flipLong = u + SEAM;
    const flipShort = u / 2 + SEAM;

    const beamFab = (s.assignments["beam"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;

    // "Alternate blocks" toggle (gated by supportsAlternate): the beam and
    // background fabrics trade roles on every other block, alternating both
    // across rows and down columns. Walk the real grid so odd totals split
    // exactly — even cells keep the primary orientation (same convention as
    // Plus Block / Squares on Point).
    const cbAlt = !!s.alternateBlocks;
    let cbEven = 0;
    let cbOdd = 0;
    for (let r = 0; r < blocksDown; r++) {
      for (let c = 0; c < blocksAcross; c++) {
        if ((r + c) % 2 === 0) cbEven++;
        else cbOdd++;
      }
    }
    const primaryCbBlocks = cbAlt ? cbEven : blockCount;
    const flippedCbBlocks = cbAlt ? cbOdd : 0;

    const beamSquares = 4 * blockCount;
    const flipRects = 8 * blockCount;

    // Per orientation: 4 beam squares of the "beam" fabric + 8 flip
    // rectangles of the "background" fabric — reversed on flipped blocks.
    const beamFab_squares = 4 * primaryCbBlocks;
    const beamFab_rects = 8 * flippedCbBlocks;
    const bgFab_rects = 8 * primaryCbBlocks;
    const bgFab_squares = 4 * flippedCbBlocks;

    if (beamFab === bgFab) {
      // Same fabric plays both roles — pool into one pile per shape.
      addSquares(reqs[beamFab], "Quadrant beam squares", beamSquares, beamCut, s.fabricWidth);
      addRails(
        reqs[beamFab],
        "Background stitch-and-flip rectangles",
        flipRects,
        flipLong,
        flipShort,
        s.fabricWidth,
      );
    } else {
      if (beamFab_squares > 0)
        addSquares(reqs[beamFab], "Quadrant beam squares", beamFab_squares, beamCut, s.fabricWidth);
      if (bgFab_squares > 0)
        addSquares(
          reqs[bgFab],
          "Quadrant beam squares (reversed blocks)",
          bgFab_squares,
          beamCut,
          s.fabricWidth,
        );
      if (bgFab_rects > 0)
        addRails(
          reqs[bgFab],
          "Background stitch-and-flip rectangles",
          bgFab_rects,
          flipLong,
          flipShort,
          s.fabricWidth,
        );
      if (beamFab_rects > 0)
        addRails(
          reqs[beamFab],
          "Background stitch-and-flip rectangles (reversed blocks)",
          beamFab_rects,
          flipLong,
          flipShort,
          s.fabricWidth,
        );
    }

    notes.push(
      `Each Corner Beam block is made from 4 identical quadrant units, each ${u.toFixed(2)}" finished square. A quadrant is a Fabric ${beamFab} square with two Fabric ${bgFab} rectangles stitched and flipped across two adjacent corners, leaving a wide beam of Fabric ${beamFab} radiating out of the remaining corner.`,
    );
    if (cbAlt) {
      notes.push(
        `Reversed blocks are ON: ${primaryCbBlocks} blocks have a Fabric ${beamFab} star on a Fabric ${bgFab} background, and ${flippedCbBlocks} blocks are the exact reverse (Fabric ${bgFab} star on Fabric ${beamFab} background). Both block types are pieced identically — you simply swap which fabric is cut as the squares and which as the flip rectangles. Lay them out in a checkerboard so no two touching blocks match, alternating side-to-side across every row AND up-and-down every column; start the top-left block with the Fabric ${beamFab} star.`,
      );
      notes.push(
        `Cut per block (sizes include the 1/4" seam allowance): 4 squares at ${beamCut.toFixed(2)}" and 8 rectangles at ${flipShort.toFixed(2)}" × ${flipLong.toFixed(2)}". Across all ${blockCount} blocks: Fabric ${beamFab} — ${beamFab_squares} beam squares + ${beamFab_rects} flip rectangles; Fabric ${bgFab} — ${bgFab_squares} beam squares + ${bgFab_rects} flip rectangles. Totals are unchanged overall (${beamSquares} squares and ${flipRects} rectangles), just split between the two fabrics.`,
      );
    } else {
      notes.push(
        `Cut per block (sizes include the 1/4" seam allowance): 4 Fabric ${beamFab} squares at ${beamCut.toFixed(2)}" and 8 Fabric ${bgFab} rectangles at ${flipShort.toFixed(2)}" × ${flipLong.toFixed(2)}". Across all ${blockCount} blocks that's ${beamSquares} beam squares and ${flipRects} background rectangles.`,
      );
    }
    notes.push(
      `Make one quadrant: lay a Fabric ${bgFab} rectangle right sides together (RST) on the beam square with its ${flipLong.toFixed(2)}" edge along the TOP edge of the square, so it covers the top ${flipShort.toFixed(2)}". Sew corner to corner across that rectangle — from the square's top-left corner down to the rectangle's lower-right corner. Trim 1/4" outside the stitching, flip the rectangle open and press. Repeat with the second rectangle on the LEFT edge, this time sewing from the same top-left corner down to the rectangle's lower-right corner on that side. Both diagonals start at the same corner, and the beam fabric left showing is the wedge. Trim the unit back to ${beamCut.toFixed(2)}" square.`,
    );
    notes.push(
      `Assemble the block: make 4 identical quadrants, then rotate them so each beam's narrow point sits at an OUTER corner of the block and all four beams widen toward the centre — the top-left quadrant as sewn, the top-right rotated 90° clockwise, the bottom-right 180°, the bottom-left 270°. Sew the top pair together, sew the bottom pair together, press the two seams in opposite directions so they nest, then join the halves matching the centre point. The finished block should measure ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      cbAlt
        ? `Corner Beam tips (reversed blocks on): (1) Piece the two block types in separate batches — chain-piece all ${primaryCbBlocks} Fabric ${beamFab}-star blocks first, then all ${flippedCbBlocks} Fabric ${bgFab}-star blocks — so you never mix up which fabric is the square and which is the flip rectangle. (2) Draw the sewing line on the wrong side of every flip rectangle; the diagonal is not 45°, so eyeballing it drifts. (3) Press the two block types in opposite directions so the seams nest when you join them. (4) Set the blocks edge to edge with no sashing so the reversed backgrounds meet and the light/dark stars checkerboard cleanly.`
        : `Corner Beam tips: (1) Draw the sewing line on the wrong side of each background rectangle first — the diagonal is not 45°, so eyeballing it drifts. (2) Don't trim the excess until you've pressed and checked the flipped corner lines up with the square's edges. (3) Set the blocks edge to edge with no sashing if you want the background wedges from neighbouring blocks to join into the secondary diamonds between the stars. (4) For a light/dark checkerboard of stars, turn on "Reverse the fabrics on every other block" on the fabrics step.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "four-queens") {
    // Four Queens — 7×7 unit grid (u = blockSize / 7).
    // Per block:
    //   4 corner quadrants, each = 1 plain bg square (u) + 4 claw HSTs (u)
    //     + one 2u "queen" square (big queen/accent HST with a queen
    //     stitch-and-flip tip on the accent corner).
    //   4 arms, each = 1 plain bg square (u) + an outward accent goose
    //     (u × u/2, bg sides) sewn under a plain bg rectangle (u × u/2),
    //     plus an inward accent goose (queen sides) and a bg goose
    //     (queen sides) that make the centre diamond point.
    //   1 plain bg centre square (u).
    const u = s.blockSize / 7;
    const plainCut = u + SEAM;                 // 1u squares
    const hstCut = u + HST_EXTRA;              // claw HST starting squares
    const queenCut = 2 * u + HST_EXTRA;        // queen-square HST starting squares
    const gooseLong = u + SEAM;                // goose / arm rectangle length
    const gooseShort = u / 2 + SEAM;           // goose / arm rectangle height
    const smallFlip = u / 2 + SEAM;            // goose corner flip squares

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const queenFab = (s.assignments["queen"] ?? "C") as FabricKey;

    const bgPlain = 5 * blockCount;            // 4 arm-end squares + 1 centre
    const bgCorners = 4 * blockCount;          // quadrant outer corners
    const clawPairs = 4 * blockCount;          // per fabric: 4 squares → 8 HSTs
    const queenPairs = 2 * blockCount;         // per fabric: 2 squares → 4 HSTs
    const queenTips = 4 * blockCount;          // 1u stitch-and-flip tips
    const bgRects = 8 * blockCount;            // 4 plain arm rects + 4 bg geese
    const accentGeese = 8 * blockCount;        // 4 outward + 4 inward geese
    const bgFlips = 8 * blockCount;            // sides of the outward geese
    const queenFlips = 16 * blockCount;        // sides of the inner geese

    addSquares(reqs[bgFab], "Plain background squares (corners, arm ends & centre)", bgPlain + bgCorners, plainCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Claw HST starting squares", clawPairs, hstCut, s.fabricWidth);
    addRails(reqs[bgFab], "Arm rectangles & background geese", bgRects, gooseLong, gooseShort, s.fabricWidth);
    addSquares(reqs[bgFab], "Goose corner flip squares", bgFlips, smallFlip, s.fabricWidth);

    addSquares(reqs[accentFab], "Claw HST starting squares", clawPairs, hstCut, s.fabricWidth);
    addSquares(reqs[accentFab], "Queen-square HST starting squares", queenPairs, queenCut, s.fabricWidth);
    addRails(reqs[accentFab], "Accent goose rectangles", accentGeese, gooseLong, gooseShort, s.fabricWidth);

    addSquares(reqs[queenFab], "Queen-square HST starting squares", queenPairs, queenCut, s.fabricWidth);
    addSquares(reqs[queenFab], "Queen tip flip squares", queenTips, plainCut, s.fabricWidth);
    addSquares(reqs[queenFab], "Goose corner flip squares", queenFlips, smallFlip, s.fabricWidth);

    notes.push(
      `Each Four Queens block is drafted on a 7×7 unit grid (u = ${u.toFixed(2)}" finished). The four corners hold a 3u × 3u "queen" quadrant — a ${(2 * u).toFixed(2)}" queen square banded with accent, ringed by four claw HSTs along the two outer edges, with a plain background square in the very corner. Between the quadrants run four 1u-wide arms, and a plain background square sits dead centre.`,
    );
    notes.push(
      `Cut per block (all sizes include the 1/4" seam allowance where noted): Fabric ${bgFab} — 9 squares ${plainCut.toFixed(2)}" (4 quadrant corners, 4 arm ends, 1 centre), 4 squares ${hstCut.toFixed(2)}" (claw HSTs), 8 rectangles ${gooseLong.toFixed(2)}" × ${gooseShort.toFixed(2)}" (4 plain arm rectangles + 4 goose rectangles), 8 squares ${smallFlip.toFixed(2)}" (goose corners). Fabric ${accentFab} — 4 squares ${hstCut.toFixed(2)}" (claw HSTs), 2 squares ${queenCut.toFixed(2)}" (queen bands), 8 rectangles ${gooseLong.toFixed(2)}" × ${gooseShort.toFixed(2)}" (geese). Fabric ${queenFab} — 2 squares ${queenCut.toFixed(2)}" (queen squares), 4 squares ${plainCut.toFixed(2)}" (queen tips), 16 squares ${smallFlip.toFixed(2)}" (goose corners).`,
    );
    notes.push(
      `Claw HSTs (make 8 per block — 2 on each of the two outer edges of every quadrant): pair each Fabric ${bgFab} ${hstCut.toFixed(2)}" square with a Fabric ${accentFab} square of the same size, right sides together. Draw a diagonal on the back of the lighter square, sew 1/4" either side of the line, cut on the line and press toward the accent. Each pair yields 2 HSTs; 4 pairs give the 8 claws one block needs. Trim every HST to ${plainCut.toFixed(2)}" square.`,
    );
    notes.push(
      `Queen squares (make 4 per block): pair a Fabric ${queenFab} ${queenCut.toFixed(2)}" square with a Fabric ${accentFab} square of the same size and make 2 big HSTs exactly as above — 2 pairs give the 4 you need. Trim each to ${(2 * u + SEAM).toFixed(2)}" square. Now draw a diagonal on the back of a Fabric ${queenFab} ${plainCut.toFixed(2)}" square, lay it right sides together on the ACCENT corner of the HST (the square corner of the accent triangle), sew on the line, trim 1/4" outside and press open. That little queen tip is what makes the accent read as a band rather than a plain half.`,
    );
    notes.push(
      `Arm units (make 4 per block): each arm is a 1u × 3u strip. (1) Outer end: one plain Fabric ${bgFab} ${plainCut.toFixed(2)}" square. (2) Outward goose: take a Fabric ${accentFab} ${gooseLong.toFixed(2)}" × ${gooseShort.toFixed(2)}" rectangle and stitch-and-flip a Fabric ${bgFab} ${smallFlip.toFixed(2)}" square on each end — sew on the drawn diagonal, trim, press. Sew a plain Fabric ${bgFab} rectangle above it so the accent point faces OUT toward the block edge. (3) Inward goose: another Fabric ${accentFab} rectangle with two Fabric ${queenFab} ${smallFlip.toFixed(2)}" flip squares, this one pointing IN. (4) Centre-diamond goose: a Fabric ${bgFab} rectangle with two Fabric ${queenFab} flip squares, pointing OUT. Sew (3) and (4) point to point so the accent diamond sits between the two queen triangles, then join to (2) and (1).`,
    );
    notes.push(
      `Block assembly — sew in 3 rows: Row 1 = top-left quadrant · top arm · top-right quadrant. Row 2 = left arm · plain Fabric ${bgFab} centre square · right arm. Row 3 = bottom-left quadrant · bottom arm · bottom-right quadrant. Rotate each quadrant so its plain background square is at the OUTER corner, the claws run along the two outer edges and the accent band of the queen square faces the middle. Rotate each arm so the accent diamond points outward and the background goose points at the centre — the four background geese plus the centre square form the big diamond in the middle. Press row seams in alternating directions so they nest.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: Fabric ${bgFab} = ${bgPlain + bgCorners} plain squares + ${clawPairs} claw squares + ${bgRects} rectangles + ${bgFlips} flip squares; Fabric ${accentFab} = ${clawPairs} claw squares + ${queenPairs} queen squares + ${accentGeese} goose rectangles; Fabric ${queenFab} = ${queenPairs} queen squares + ${queenTips} tip squares + ${queenFlips} flip squares.`,
    );
    notes.push(
      `Four Queens tips: (1) Starch everything — the HSTs and geese are all bias-edged and this block has a lot of them. (2) Chain-piece by unit type (all claws, then all geese) and keep them in labelled piles; each block needs 8 claws, 4 queen squares and 12 geese. (3) Check the block is square after every row: with a 7-unit grid, a scant seam that drifts shows up fast at the arms.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "four-xs") {
    // Four X's — an ON-POINT block of plain squares.
    // Four steps of the on-point grid reach each block corner, so the
    // finished square size is blockSize / (4 * sqrt(2)).
    //
    // Per block:
    //   4 coloured X's × 5 squares          = 20 squares (5 per fabric)
    //   1 background X in the centre        =  5 squares
    //   12 side setting triangles           =  3 QST squares (4 triangles each)
    //   4 corner triangles                  =  2 HST squares (2 triangles each)
    // Rows: 1, 3, 5, 7, 5, 3, 1 squares on the diagonal = 25 squares. ✓
    const sq = s.blockSize / (4 * Math.SQRT2);
    const sqCut = sq + SEAM;
    const sideTriCut = sq * Math.SQRT2 + 1.25; // quarter-square setting triangles
    const cornerTriCut = sq / Math.SQRT2 + 0.875; // half-square corner triangles

    const x1Fab = (s.assignments["x1"] ?? "A") as FabricKey;
    const x2Fab = (s.assignments["x2"] ?? "B") as FabricKey;
    const x3Fab = (s.assignments["x3"] ?? "C") as FabricKey;
    const x4Fab = (s.assignments["x4"] ?? "D") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "E") as FabricKey;

    const perX = 5 * blockCount;
    const bgSquares = 5 * blockCount;
    const sideTriSquares = 3 * blockCount;
    const cornerTriSquares = 2 * blockCount;

    addSquares(reqs[x1Fab], "X squares (top-left X)", perX, sqCut, s.fabricWidth);
    addSquares(reqs[x2Fab], "X squares (top-right X)", perX, sqCut, s.fabricWidth);
    addSquares(reqs[x3Fab], "X squares (bottom-left X)", perX, sqCut, s.fabricWidth);
    addSquares(reqs[x4Fab], "X squares (bottom-right X)", perX, sqCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Background squares (centre X)", bgSquares, sqCut, s.fabricWidth);
    addSquares(
      reqs[bgFab],
      "Side setting triangle squares||then cut each square TWICE corner-to-corner on both diagonals",
      sideTriSquares,
      sideTriCut,
      s.fabricWidth,
    );
    addSquares(
      reqs[bgFab],
      "Corner triangle squares||then cut each square ONCE corner-to-corner on the diagonal",
      cornerTriSquares,
      cornerTriCut,
      s.fabricWidth,
    );

    notes.push(
      `Four X's is set ON POINT: every patch is a plain square turned 45° to the block edges. For a ${s.blockSize}" finished block each little square finishes at ${sq.toFixed(2)}" (cut ${sqCut.toFixed(2)}"). One X = 5 squares — a centre square plus one on each of its four sides — and the block has four coloured X's (one per quadrant) around a fifth X made from the background fabric.`,
    );
    notes.push(
      `Cut per block (sizes include the 1/4" seam allowance): 5 squares at ${sqCut.toFixed(2)}" from EACH of Fabric ${x1Fab}, ${x2Fab}, ${x3Fab} and ${x4Fab}; 5 squares at ${sqCut.toFixed(2)}" from Fabric ${bgFab}; 3 Fabric ${bgFab} squares at ${sideTriCut.toFixed(2)}" cut TWICE on both diagonals (12 side setting triangles); and 2 Fabric ${bgFab} squares at ${cornerTriCut.toFixed(2)}" cut ONCE on the diagonal (4 corner triangles). Across all ${blockCount} blocks: ${perX} squares per X fabric, ${bgSquares} background squares, ${sideTriSquares} setting-triangle squares and ${cornerTriSquares} corner-triangle squares.`,
    );
    notes.push(
      `Why two different triangle squares: the side setting triangles are cut on BOTH diagonals so the long edge that lands on the outside of the block is on the straight grain (that's the +1 1/4" formula). The corner triangles are cut on ONE diagonal so their two short edges are on grain (the +7/8" formula). Mixing them up leaves stretchy bias all around the block.`,
    );
    notes.push(
      `Assemble one block in diagonal rows. Lay the block out on point first: 7 rows running corner to corner with 1, 3, 5, 7, 5, 3 and 1 squares. Sew a side setting triangle to each end of the six shorter rows (12 in total), press the seams in alternating directions row to row so they nest, then join the rows. Add the four corner triangles last — one to each corner — and trim the block to ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished, keeping 1/4" of background beyond every X point.`,
    );
    notes.push(
      `Placement inside the block: the four X centres sit in the middle of each quadrant, and the fifth (background) X sits dead centre. Nothing crosses a quadrant line, so no X is ever cut in half by a block seam.`,
    );
    notes.push(
      `THE ROTATION VARIATION: because each X lives entirely inside its own quadrant, turning a block 90° simply moves the four colours around the block. Piece every block identically, then play with rotation on your design wall. Two layouts to try: (1) All blocks the same way up — the colours stack into vertical columns. (2) Rotate every other block 90° (and every other row 180°) — the same four fabrics fall into long diagonal ribbons of colour running across the whole quilt, exactly like a two-colour row alternating with the other two. Take a photo of the layout before you sew: once the blocks are joined the rotation is locked in.`,
    );
    notes.push(
      `Four X's tips: (1) Starch and handle the setting triangles gently — their cut edges are bias until they're sewn in. (2) Because the squares are on point, a scant 1/4" seam matters: check one finished row against the ${(s.blockSize * Math.SQRT2).toFixed(2)}" block diagonal before piecing all of them. (3) Chain-piece the rows in colour order and pin the seam intersections so the X points stay sharp.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "F") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge. Leave sashing at 0" if you want the rotation variation to read as unbroken diagonal ribbons.`,
      );
    }
  } else if (s.pattern === "broken-dishes") {
    // Broken Dishes — a 2×2 grid of half-square-triangle units.
    // Each HST finishes at blockSize / 2. Per block: 2 accent1/background
    // HSTs (inner corners, on the TL–BR diagonal) and 2 accent2/background
    // HSTs (outer corners, on the TR–BL diagonal).
    // One accent square + one background square = 2 finished HSTs, so each
    // block needs exactly 1 accent1 pair and 1 accent2 pair.
    const half = s.blockSize / 2;
    const cut = half + HST_EXTRA;

    const a1 = (s.assignments["accent1"] ?? "A") as FabricKey;
    const a2 = (s.assignments["accent2"] ?? "B") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "C") as FabricKey;

    const a1Squares = blockCount; // 1 pair per block → 2 HSTs
    const a2Squares = blockCount;
    const bgSquares = 2 * blockCount;

    addSquares(reqs[a1], "HST starting squares (inner triangles)", a1Squares, cut, s.fabricWidth);
    addSquares(reqs[a2], "HST starting squares (outer triangles)", a2Squares, cut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST starting squares (background)", bgSquares, cut, s.fabricWidth);

    notes.push(
      `Each Broken Dishes block is a 2×2 grid of half-square-triangle (HST) units, every one finishing at ${half.toFixed(2)}". Two units pair Fabric ${a1} with the background and two pair Fabric ${a2} with the background — ${4 * blockCount} HST units across all ${blockCount} blocks.`,
    );
    notes.push(
      `Cut ${a1Squares} squares of Fabric ${a1}, ${a2Squares} squares of Fabric ${a2}, and ${bgSquares} squares of Fabric ${bgFab}, all at ${cut.toFixed(2)}" × ${cut.toFixed(2)}" (the ${half.toFixed(2)}" finished HST plus 7/8" for the diagonal seam). That's 1 Fabric ${a1} square, 1 Fabric ${a2} square and 2 background squares per block — no leftovers.`,
    );
    notes.push(
      `Make the HST units: place one accent square and one background square right sides together (RST). On the back of the lighter square draw a straight diagonal line corner to corner. Sew a 1/4" seam down the LEFT side of the line, then a second 1/4" seam down the RIGHT side. Cut along the drawn line (the line itself, not the stitches) and press each half open toward the accent — one pair of squares yields 2 finished HSTs. Trim every unit to ${(half + SEAM).toFixed(2)}" square so it finishes at ${half.toFixed(2)}".`,
    );
    notes.push(
      `Assemble the block: lay the four units in a 2×2 grid. TOP-LEFT — Fabric ${a1} HST turned so its accent triangle points IN toward the block centre (accent fills the lower-right half). TOP-RIGHT — Fabric ${a2} HST turned so its accent triangle sits on the OUTER top-right corner. BOTTOM-LEFT — Fabric ${a2} HST with its accent on the OUTER bottom-left corner. BOTTOM-RIGHT — Fabric ${a1} HST with its accent pointing IN (accent fills the upper-left half). The two Fabric ${a1} triangles should touch tip to tip at the block centre and the two Fabric ${a2} triangles sit on opposite corners. Sew the top pair, sew the bottom pair, press the seams in opposite directions so they nest, then join the two rows. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Setting the quilt — this is where Broken Dishes earns its name: give EVERY OTHER block a quarter turn (90°) as you lay out the ${blocksAcross} × ${blocksDown} grid, like a checkerboard — block (1,1) unturned, its neighbours turned, and so on. Where four blocks meet, the Fabric ${a2} triangles join into a large on-point diamond and the Fabric ${a1} triangles join into a four-pointed burst, with background diamonds floating between them. Lay the whole top out on the floor and check the alternation before you sew a single row — a block turned the wrong way is the one mistake that shows.`,
    );
    notes.push(
      `Broken Dishes tips: (1) The long edge of every HST is bias — starch before cutting and handle the trimmed units gently. (2) Trim all ${4 * blockCount} units to the same size in one session; consistent HSTs are the whole game in a block this simple. (3) Press the four centre seams open so the point where all four units meet lies flat. (4) Keep two labelled stacks (Fabric ${a1} units and Fabric ${a2} units) so you never grab the wrong one at the machine.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge. Leave sashing at 0" if you want the diamonds and bursts to form across neighbouring blocks.`,
      );
    }
  } else if (s.pattern === "rolling-stone") {
    // The Rolling Stone — a 3×3 grid (u = blockSize / 3).
    //  • 4 corner cells: square-in-a-square (accent1 on-point centre inside
    //    4 background corner triangles).
    //  • 4 edge cells: split in half into two rectangles, accent1 on the
    //    OUTER half, accent2 on the INNER half.
    //  • 1 centre cell: a plain accent1 square.
    const u = s.blockSize / 3;
    const a1 = (s.assignments["accent1"] ?? "A") as FabricKey;
    const a2 = (s.assignments["accent2"] ?? "B") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "C") as FabricKey;

    const centreCut = u + SEAM;                   // plain centre square
    const diamondCut = u / Math.SQRT2 + SEAM;     // on-point square in a square
    const cornerTriCut = u / 2 + HST_EXTRA;       // 2 per corner unit → 4 triangles
    const rectLong = u + SEAM;                    // rectangle length
    const rectShort = u / 2 + SEAM;               // rectangle height

    const diamondCount = 4 * blockCount;
    const cornerTriSquares = 8 * blockCount;      // 2 per corner unit × 4 corners
    const rectCount = 4 * blockCount;             // per fabric

    addSquares(reqs[a1], "Corner square-in-a-square centres (on point)", diamondCount, diamondCut, s.fabricWidth);
    addSquares(reqs[a1], "Block centre squares", blockCount, centreCut, s.fabricWidth);
    addRails(reqs[a1], "Edge-unit rectangles (outer halves)", rectCount, rectLong, rectShort, s.fabricWidth);
    addRails(reqs[a2], "Edge-unit rectangles (inner halves)", rectCount, rectLong, rectShort, s.fabricWidth);
    addSquares(
      reqs[bgFab],
      "Corner triangle squares||then cut each square ONCE corner-to-corner on the diagonal",
      cornerTriSquares,
      cornerTriCut,
      s.fabricWidth,
    );

    notes.push(
      `Each Rolling Stone block is a 3×3 grid of units, every unit finishing at ${u.toFixed(2)}" square. The four CORNERS are square-in-a-square units (a Fabric ${a1} square set on point inside four Fabric ${bgFab} triangles). The four EDGE units are each two rectangles — Fabric ${a1} on the outer half, Fabric ${a2} on the inner half. The CENTRE is one plain Fabric ${a1} square.`,
    );
    notes.push(
      `Cut per block (all sizes include the 1/4" seam allowance): Fabric ${a1} — 4 squares at ${diamondCut.toFixed(2)}" (the on-point corner centres), 1 square at ${centreCut.toFixed(2)}" (block centre), and 4 rectangles ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}". Fabric ${a2} — 4 rectangles ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}". Fabric ${bgFab} — 8 squares at ${cornerTriCut.toFixed(2)}", each cut ONCE corner-to-corner on the diagonal for 16 corner triangles (4 per corner unit). Across all ${blockCount} blocks: ${diamondCount} on-point squares, ${blockCount} centre squares, ${rectCount} rectangles per accent and ${cornerTriSquares} background triangle squares.`,
    );
    notes.push(
      `Make the 4 corner units (square-in-a-square): lay one Fabric ${a1} ${diamondCut.toFixed(2)}" square in front of you as a normal square. Centre a background triangle on the LEFT edge with its long (bias) edge along the square, right sides together (RST) — fold both pieces to find the middles and match them. Sew a 1/4" seam and press the triangle open. Repeat on the RIGHT edge, then the TOP, then the BOTTOM. The square is now on point with a triangle on each side. Trim the unit to ${(u + SEAM).toFixed(2)}" square, leaving a 1/4" of background beyond every point of the diamond so the points survive the block seams.`,
    );
    notes.push(
      `Make the 4 edge units: sew one Fabric ${a1} rectangle to one Fabric ${a2} rectangle along their long ${rectLong.toFixed(2)}" edges, RST. Press toward Fabric ${a1}. Each unit should measure ${(u + SEAM).toFixed(2)}" square. Make 4 identical units per block — the ORIENTATION is what matters, not the piecing.`,
    );
    notes.push(
      `Assemble the block in 3 rows. ROW 1 — corner unit, edge unit turned so the Fabric ${a1} half is at the TOP (Fabric ${a2} facing in toward the centre), corner unit. ROW 2 — edge unit turned so Fabric ${a1} is on the LEFT, the plain Fabric ${a1} centre square, edge unit turned so Fabric ${a1} is on the RIGHT. ROW 3 — corner unit, edge unit turned so Fabric ${a1} is at the BOTTOM, corner unit. In every edge unit the darker Fabric ${a1} half sits on the OUTSIDE of the block and the lighter Fabric ${a2} half rings the centre — that light ring is the "rolling" halo the block is named for. Sew each row, press row seams in alternating directions so they nest, then join the three rows. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Rolling Stone tips: (1) The corner-unit triangles are cut on the bias along their long edge — starch the background before cutting and don't tug the units while pressing. (2) Chain-piece all ${cornerTriSquares / 2 * 1} corner units in one sitting and trim them all to the same size before you touch the rows. (3) Pin where the diamond points meet the seam line so you keep a crisp point rather than a chopped tip. (4) Set blocks edge to edge (no sashing) and the Fabric ${a1} diamonds of four neighbouring blocks meet to make a secondary square at every block intersection.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "summer-winds") {
    // Summer Winds — a nine-patch drafted on a 6-unit grid (u = blockSize / 6),
    // so every macro cell finishes 2u x 2u.
    //
    // Per block:
    //   12 half-square triangles (1u finished) — 3 in each corner unit, their
    //      accent halves facing the inner corner.
    //    4 plain dark squares (1u) — the inner corner of each corner unit.
    //    4 flying-geese units (2u x 1u finished) pointing OUTWARD, made
    //      stitch-and-flip from a goose rectangle + 2 background squares.
    //    4 plain background rectangles (2u x 1u) — the outer half of each
    //      edge cell.
    //    1 plain accent centre square (2u).
    const u = s.blockSize / 6;
    const hstCut = u + HST_EXTRA;
    const darkCut = u + SEAM;
    const flipCut = u + SEAM;
    const rectLong = 2 * u + SEAM;
    const rectShort = u + SEAM;
    const centreCut = 2 * u + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "B") as FabricKey;
    const darkFab = (s.assignments["dark"] ?? "C") as FabricKey;
    const geeseFab = (s.assignments["geese"] ?? "D") as FabricKey;

    // 12 HSTs per block; each pair of squares (1 bg + 1 accent) yields 2 HSTs.
    const hstPairs = 6 * blockCount;
    const darkSquares = 4 * blockCount;
    const flipSquares = 8 * blockCount;
    const bgRects = 4 * blockCount;
    const geeseRects = 4 * blockCount;
    const centreSquares = blockCount;

    addSquares(reqs[bgFab], "HST squares (pair with the accent squares)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[accentFab], "HST squares (pair with the background squares)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Goose stitch-and-flip squares", flipSquares, flipCut, s.fabricWidth);
    addRails(reqs[bgFab], "Plain outer edge rectangles", bgRects, rectLong, rectShort, s.fabricWidth);
    addRails(reqs[geeseFab], "Flying-geese rectangles", geeseRects, rectLong, rectShort, s.fabricWidth);
    addSquares(reqs[darkFab], "Corner-unit squares", darkSquares, darkCut, s.fabricWidth);
    addSquares(reqs[accentFab], "Block centre squares", centreSquares, centreCut, s.fabricWidth);

    notes.push(
      `Each Summer Winds block is a 3x3 nine-patch drafted on a 6-unit grid (u = ${u.toFixed(2)}" finished), so each of the nine cells finishes ${(2 * u).toFixed(2)}" square: 4 corner units (three half-square triangles plus one solid square), 4 flying-geese edge units pointing OUT toward the block edges, and a plain centre square.`,
    );
    notes.push(
      `Cut per block (all sizes include the 1/4" seam allowance): Fabric ${bgFab} — 6 squares ${hstCut.toFixed(2)}" (for the HSTs), 8 squares ${flipCut.toFixed(2)}" (goose corners) and 4 rectangles ${rectShort.toFixed(2)}" x ${rectLong.toFixed(2)}". Fabric ${accentFab} — 6 squares ${hstCut.toFixed(2)}" (for the HSTs) and 1 square ${centreCut.toFixed(2)}" (block centre). Fabric ${darkFab} — 4 squares ${darkCut.toFixed(2)}". Fabric ${geeseFab} — 4 rectangles ${rectShort.toFixed(2)}" x ${rectLong.toFixed(2)}".`,
    );
    notes.push(
      `Half-square triangles (make 12 per block). Draw a diagonal line corner to corner on the back of each Fabric ${accentFab} ${hstCut.toFixed(2)}" square. Pair it right sides together with a Fabric ${bgFab} square of the same size, sew a 1/4" seam on BOTH sides of the drawn line, then cut apart ON the line. Press toward the accent and trim each unit to ${(u + SEAM).toFixed(2)}" square. Every pair of squares makes 2 HSTs, so 6 pairs give the 12 you need.`,
    );
    notes.push(
      `Corner units (make 4 per block). Each is a little four-patch: put the plain Fabric ${darkFab} square in ONE corner and three HSTs in the other three cells, every accent triangle touching that same corner — the three accent triangles and the dark square read as one solid wedge. Sew the top two units together, the bottom two together, press in opposite directions and join. Each corner unit finishes ${(2 * u).toFixed(2)}" square. When you set the block together, rotate each corner unit so the dark square points at the MIDDLE of the block.`,
    );
    notes.push(
      `Flying-geese edge units (make 4 per block). Draw a diagonal on the back of the Fabric ${bgFab} ${flipCut.toFixed(2)}" squares. Lay one on the LEFT end of a Fabric ${geeseFab} rectangle, right sides together, sew ON the line, trim 1/4" beyond the seam and press open; repeat on the RIGHT end. You now have a ${geeseFab} triangle with a background triangle either side. Sew a plain Fabric ${bgFab} rectangle to the goose's BASE (flat) edge so the point aims AWAY from it — in the finished block that point faces the outer edge of the block and the plain rectangle sits on the outside. The unit finishes ${(2 * u).toFixed(2)}" square.`,
    );
    notes.push(
      `Block assembly — sew in 3 rows. Row 1 = corner unit (dark square bottom-right) - edge unit with the goose pointing UP - corner unit (dark square bottom-left). Row 2 = edge unit with the goose pointing LEFT - the plain Fabric ${accentFab} centre square - edge unit with the goose pointing RIGHT. Row 3 = corner unit (dark square top-right) - edge unit with the goose pointing DOWN - corner unit (dark square top-left). Press row seams in alternating directions so they nest, then join the rows. The block has 90-degree rotational symmetry — give it a quarter turn to double-check before you sew.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${hstPairs} HST square pairs (${12 * blockCount} finished HSTs), ${darkSquares} dark corner squares, ${geeseRects} goose rectangles with ${flipSquares} flip squares, ${bgRects} plain background rectangles and ${centreSquares} centre squares. Tips: (1) Chain-piece all the HSTs in one pass and trim them all before building any corner units — consistent HSTs are what keep the block square. (2) Save the corners trimmed off the geese; sewn a second time 1/2" from the line they become bonus little HSTs. (3) Starch the background before cutting so the bias edges behave. (4) Set the blocks edge to edge and the goose points of neighbouring blocks meet nose to nose across the quilt.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" x ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} x ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} x ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "swing-in-the-center") {
    // Swing in the Center — drafted on a 6-unit grid with 1-1-2-1-1 tracks
    // (u = blockSize / 6), read as a 5×5 block whose middle row/column is
    // double width.
    //
    // Per block:
    //   4 corner units (2u square) = 1 plain dark square (1u) at the OUTER
    //     corner + 3 half-square triangles (1u) whose dark halves all lean
    //     toward that corner, so the four pieces read as one dark arrowhead.
    //   4 double flying-geese edge units (2u × 2u), each two stacked geese
    //     (2u × 1u finished) pointing IN at the centre: the outer goose is
    //     background on an accent field, the inner goose is accent on a
    //     background field.
    //   1 square-in-a-square centre (2u) — a dark square set on point inside
    //     four background triangles.
    const u = s.blockSize / 6;
    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const darkFab = (s.assignments["dark"] ?? "B") as FabricKey;
    const geeseFab = (s.assignments["geese"] ?? "C") as FabricKey;

    const hstCut = u + HST_EXTRA;
    const darkCut = u + SEAM;
    const flipCut = u + SEAM;
    const rectLong = 2 * u + SEAM;
    const rectShort = u + SEAM;
    const diamondCut = (2 * u) / Math.SQRT2 + SEAM;
    const centreTriCut = u + HST_EXTRA; // 2 squares → 4 corner triangles

    const hstPairs = 6 * blockCount;          // 6 pairs → 12 HSTs per block
    const cornerSquares = 4 * blockCount;
    const geeseRects = 4 * blockCount;        // accent geese (inner)
    const bgRects = 4 * blockCount;           // background geese (outer)
    const bgFlips = 8 * blockCount;           // corners of the accent geese
    const accentFlips = 8 * blockCount;       // corners of the background geese
    const centreTriSquares = 2 * blockCount;

    addSquares(reqs[bgFab], "HST squares (pair with the dark squares)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[darkFab], "HST squares (pair with the background squares)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[darkFab], "Corner-unit squares", cornerSquares, darkCut, s.fabricWidth);
    addRails(reqs[geeseFab], "Inner flying-geese rectangles", geeseRects, rectLong, rectShort, s.fabricWidth);
    addRails(reqs[bgFab], "Outer flying-geese rectangles", bgRects, rectLong, rectShort, s.fabricWidth);
    addSquares(reqs[bgFab], "Stitch-and-flip squares (inner geese corners)", bgFlips, flipCut, s.fabricWidth);
    addSquares(reqs[geeseFab], "Stitch-and-flip squares (outer geese corners)", accentFlips, flipCut, s.fabricWidth);
    addSquares(reqs[darkFab], "Centre square-in-a-square (on point)", blockCount, diamondCut, s.fabricWidth);
    addSquares(
      reqs[bgFab],
      "Centre corner triangle squares||then cut each square ONCE corner-to-corner on the diagonal",
      centreTriSquares,
      centreTriCut,
      s.fabricWidth,
    );

    notes.push(
      `Each Swing in the Center block is drafted on a 6-unit grid (u = ${u.toFixed(2)}" finished) laid out 1-1-2-1-1 across and down: four ${(2 * u).toFixed(2)}" corner units, four ${(2 * u).toFixed(2)}" double flying-geese edge units pointing IN at the middle, and a ${(2 * u).toFixed(2)}" square-in-a-square centre.`,
    );
    notes.push(
      `Cut per block (all sizes include the 1/4" seam allowance): Fabric ${bgFab} — 6 squares at ${hstCut.toFixed(2)}" (HSTs), 4 rectangles ${rectShort.toFixed(2)}" × ${rectLong.toFixed(2)}" (outer geese), 8 squares at ${flipCut.toFixed(2)}" (inner-geese corners) and 2 squares at ${centreTriCut.toFixed(2)}" cut ONCE on the diagonal (centre triangles). Fabric ${darkFab} — 6 squares at ${hstCut.toFixed(2)}" (HSTs), 4 squares at ${darkCut.toFixed(2)}" (corner squares) and 1 square at ${diamondCut.toFixed(2)}" (centre diamond). Fabric ${geeseFab} — 4 rectangles ${rectShort.toFixed(2)}" × ${rectLong.toFixed(2)}" (inner geese) and 8 squares at ${flipCut.toFixed(2)}" (outer-geese corners).`,
    );
    notes.push(
      `Half-square triangles (make 12 per block). Draw a diagonal corner to corner on the back of each Fabric ${bgFab} ${hstCut.toFixed(2)}" square, pair it right sides together (RST) with a Fabric ${darkFab} square the same size, sew 1/4" on BOTH sides of the line and cut apart ON the line. Press toward the dark and trim each unit to ${(u + SEAM).toFixed(2)}" square. Six pairs give you the 12 HSTs a block needs.`,
    );
    notes.push(
      `Corner units (make 4 per block). Each is a little four-patch ${(2 * u).toFixed(2)}" finished: the plain Fabric ${darkFab} square goes in the OUTER corner of the block, and the three HSTs fill the other three cells with every dark triangle touching that same outer corner. Sew the top pair together, the bottom pair together, press in opposite directions so the seams nest, then join. The four pieces read as one solid dark arrowhead aiming at the block centre.`,
    );
    notes.push(
      `Double flying-geese edge units (make 4 per block). Each is two geese stacked, both points aiming at the block CENTRE. Inner goose: draw a diagonal on the back of two Fabric ${bgFab} ${flipCut.toFixed(2)}" squares, lay one on the LEFT end of a Fabric ${geeseFab} rectangle RST, sew ON the line, trim 1/4" beyond the seam and press open; repeat on the RIGHT end. Outer goose: the same steps but reversed — Fabric ${geeseFab} squares on the ends of a Fabric ${bgFab} rectangle. Sew the OUTER goose above the INNER goose (both points down toward the centre) to make a ${(2 * u).toFixed(2)}" square unit. Rotate a copy for each side of the block.`,
    );
    notes.push(
      `Centre square-in-a-square. Lay the Fabric ${darkFab} ${diamondCut.toFixed(2)}" square flat as a normal square. Centre a background triangle on the LEFT edge, long bias edge against the square, RST — fold both to find the midpoints and match them. Sew 1/4" and press the triangle open. Repeat RIGHT, then TOP, then BOTTOM. Trim to ${(2 * u + SEAM).toFixed(2)}" square, keeping a full 1/4" of background beyond every point of the diamond so the points survive the block seams.`,
    );
    notes.push(
      `Block assembly — sew in 3 rows. ROW 1 = corner unit (dark square at the top-left) - top double-geese unit (points aiming DOWN) - corner unit (dark square top-right). ROW 2 = left double-geese unit (points aiming RIGHT) - the square-in-a-square centre - right double-geese unit (points aiming LEFT). ROW 3 = corner unit (dark square bottom-left) - bottom double-geese unit (points aiming UP) - corner unit (dark square bottom-right). Press row seams in alternating directions and join. The block has 90-degree rotational symmetry, so give it a quarter turn to proof-read it before the final seams. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Across all ${blockCount} blocks: ${hstPairs} HST square pairs (${12 * blockCount} finished HSTs), ${cornerSquares} plain dark corner squares, ${geeseRects + bgRects} goose rectangles with ${bgFlips + accentFlips} flip squares, ${blockCount} centre diamonds and ${centreTriSquares} background triangle squares. Tips: (1) Chain-piece and trim every HST before you build a single corner unit — even HSTs are what keep the block flat. (2) Save the triangles trimmed off the geese; sew them a second time 1/2" from the drawn line and they become bonus little HSTs. (3) Starch the background so the bias edges on the centre triangles behave. (4) Set the blocks edge to edge and the dark arrowheads of four neighbouring blocks meet to form a secondary square at every intersection.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "tippecanoe-and-tyler-too") {
    // Tippecanoe and Tyler Too — a 4x4 grid of sixteen half-square triangles,
    // each finishing at blockSize / 4.
    //   4 corner units  = medium + background
    //   8 edge units    = dark   + background
    //   4 centre units  = medium + centre fabric
    // Two starting squares yield two finished HSTs, so per block that is
    // 2 medium/background pairs, 4 dark/background pairs and 2 medium/centre
    // pairs — 8 pairs, 16 units, no leftovers.
    const u = s.blockSize / 4;
    const cut = u + HST_EXTRA;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const midFab = (s.assignments["mid"] ?? "B") as FabricKey;
    const darkFab = (s.assignments["dark"] ?? "C") as FabricKey;
    const centreFab = (s.assignments["centre"] ?? "D") as FabricKey;

    const bgSquares = 6 * blockCount; // 2 with medium + 4 with dark
    const midSquares = 4 * blockCount; // 2 with background + 2 with centre
    const darkSquares = 4 * blockCount;
    const centreSquares = 2 * blockCount;

    addSquares(reqs[bgFab], "HST starting squares (background)", bgSquares, cut, s.fabricWidth);
    addSquares(reqs[midFab], "HST starting squares (medium)", midSquares, cut, s.fabricWidth);
    addSquares(reqs[darkFab], "HST starting squares (dark pinwheel arms)", darkSquares, cut, s.fabricWidth);
    addSquares(reqs[centreFab], "HST starting squares (centre pinwheel)", centreSquares, cut, s.fabricWidth);

    notes.push(
      `Each Tippecanoe and Tyler Too block is a 4x4 grid of sixteen half-square-triangle (HST) units, every one finishing at ${u.toFixed(2)}". Four units pair Fabric ${midFab} with the background at the block corners, eight pair Fabric ${darkFab} with the background around the outside, and four pair Fabric ${midFab} with Fabric ${centreFab} in the middle — ${16 * blockCount} HST units across all ${blockCount} blocks.`,
    );
    notes.push(
      `Cut per block (all sizes include the 1/4" seam allowance): Fabric ${bgFab} — 6 squares at ${cut.toFixed(2)}"; Fabric ${midFab} — 4 squares at ${cut.toFixed(2)}"; Fabric ${darkFab} — 4 squares at ${cut.toFixed(2)}"; Fabric ${centreFab} — 2 squares at ${cut.toFixed(2)}". Across the whole quilt: ${bgSquares} background, ${midSquares} medium, ${darkSquares} dark and ${centreSquares} centre squares, all at ${cut.toFixed(2)}" x ${cut.toFixed(2)}" (the ${u.toFixed(2)}" finished HST plus 7/8" for the diagonal seam).`,
    );
    notes.push(
      `Make the HST units. Pair the squares right sides together (RST) in three stacks: 2 Fabric ${midFab} + 2 Fabric ${bgFab} pairs, 4 Fabric ${darkFab} + 4 Fabric ${bgFab} pairs, and 2 Fabric ${midFab} + 2 Fabric ${centreFab} pairs per block. Draw a diagonal corner to corner on the back of the lighter square, sew a 1/4" seam down BOTH sides of the line, cut apart ON the drawn line and press toward the darker fabric. Each pair gives 2 finished HSTs; trim every unit to ${(u + SEAM).toFixed(2)}" square so it finishes at ${u.toFixed(2)}".`,
    );
    notes.push(
      `Block layout — four rows of four, described left to right. ROW 1: medium HST with the medium triangle in the BOTTOM-RIGHT corner; dark HST with the dark triangle in the BOTTOM-LEFT corner; dark HST with the dark triangle in the BOTTOM-RIGHT corner; medium HST with the medium triangle in the BOTTOM-LEFT corner. ROW 2: dark HST with the dark triangle TOP-RIGHT; centre HST with the Fabric ${centreFab} triangle BOTTOM-RIGHT; centre HST with the Fabric ${centreFab} triangle BOTTOM-LEFT; dark HST with the dark triangle TOP-LEFT. ROW 3: dark HST with the dark triangle BOTTOM-RIGHT; centre HST with the Fabric ${centreFab} triangle TOP-RIGHT; centre HST with the Fabric ${centreFab} triangle TOP-LEFT; dark HST with the dark triangle BOTTOM-LEFT. ROW 4: medium HST with the medium triangle TOP-RIGHT; dark HST with the dark triangle TOP-LEFT; dark HST with the dark triangle TOP-RIGHT; medium HST with the medium triangle TOP-LEFT. Every unit that is not a centre unit has Fabric ${bgFab} in its other half; in the four centre units the other half is Fabric ${midFab}, so the medium forms a square ring around the small Fabric ${centreFab} pinwheel.`,
    );
    notes.push(
      `Sew the block: join the four units in each row, pressing the seams in rows 1 and 3 to the left and the seams in rows 2 and 4 to the right so everything nests. Then join the four rows, pinning at each seam intersection. Press the long row seams open to keep the block flat. The block has 180-degree rotational symmetry — give it a half turn before the final seams and it should look identical. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Tippecanoe tips: (1) The long edge of every HST is bias — starch your fabric before cutting, and press rather than iron. (2) Trim all ${16 * blockCount} units to exactly the same size in one sitting; with sixteen HSTs meeting in one block a scant 1/16" error compounds fast. (3) Keep four labelled stacks (corner medium, dark arms, centre pinwheel, background) so you never sew a unit in facing the wrong way. (4) Set the blocks edge to edge and the dark arms of neighbouring blocks join into long diagonal chains across the quilt.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "tulip-lady-fingers") {
    // Tulip Lady Fingers — drafted on an 8x8 unit grid (u = blockSize / 8):
    //   • a 4u x 4u centre square (Fabric C),
    //   • four 4u x 2u background rectangles on the edges,
    //   • four 2u x 2u corner units, each built from one 1u background square,
    //     two 1u accent/background HSTs and one plain 1u accent square.
    // Per block that is 4 plain accent squares, 4 background corner squares,
    // 8 HST units (= 4 accent + 4 background starting squares) and 1 centre.
    const u = s.blockSize / 8;
    const hstCut = u + HST_EXTRA;
    const sqCut = u + SEAM;
    const centreCut = 4 * u + SEAM;
    const rectLong = 4 * u + SEAM;
    const rectShort = 2 * u + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const tulipFab = (s.assignments["tulip"] ?? "B") as FabricKey;
    const centreFab = (s.assignments["centre"] ?? "C") as FabricKey;

    const cornerBgSquares = 4 * blockCount;
    const tulipSquares = 4 * blockCount;
    const hstSquares = 4 * blockCount; // per fabric — each yields 2 HSTs
    const edgeRects = 4 * blockCount;

    addSquares(reqs[bgFab], "Corner background squares", cornerBgSquares, sqCut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST starting squares (background)", hstSquares, hstCut, s.fabricWidth);
    addRails(reqs[bgFab], "Background edge rectangles", edgeRects, rectLong, rectShort, s.fabricWidth);
    addSquares(reqs[tulipFab], "Plain tulip squares", tulipSquares, sqCut, s.fabricWidth);
    addSquares(reqs[tulipFab], "HST starting squares (tulip)", hstSquares, hstCut, s.fabricWidth);
    addSquares(reqs[centreFab], "Centre squares", blockCount, centreCut, s.fabricWidth);

    notes.push(
      `Each Tulip Lady Fingers block is drafted on an eight-unit grid, so one unit finishes at ${u.toFixed(2)}". The middle of the block is a single 4-unit square (${(4 * u).toFixed(2)}" finished), the four sides are plain background rectangles ${(4 * u).toFixed(2)}" × ${(2 * u).toFixed(2)}" finished, and each of the four corners is a 2 × 2 arrangement of one-unit patches that forms one tulip.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks — Fabric ${bgFab} (background): ${cornerBgSquares} squares at ${sqCut.toFixed(2)}", ${hstSquares} squares at ${hstCut.toFixed(2)}" for the HSTs, and ${edgeRects} rectangles at ${rectShort.toFixed(2)}" × ${rectLong.toFixed(2)}". Fabric ${tulipFab} (tulips): ${tulipSquares} squares at ${sqCut.toFixed(2)}" and ${hstSquares} squares at ${hstCut.toFixed(2)}" for the HSTs. Fabric ${centreFab} (centre): ${blockCount} squares at ${centreCut.toFixed(2)}".`,
    );
    notes.push(
      `Half-square triangles: pair one ${hstCut.toFixed(2)}" Fabric ${bgFab} square with one ${hstCut.toFixed(2)}" Fabric ${tulipFab} square right sides together, draw the diagonal, sew 1/4" either side, cut apart on the line and press. Each pair gives two HSTs — you need ${8 * blockCount} HSTs in total, so ${4 * blockCount} pairs. Trim every unit to exactly ${sqCut.toFixed(2)}" square.`,
    );
    notes.push(
      `Building one tulip corner (top-left corner shown; the other three are mirror images so all four tulips point in toward the centre of the block): TOP ROW — a plain Fabric ${bgFab} square on the outside, then an HST with its Fabric ${tulipFab} triangle in the BOTTOM-LEFT. BOTTOM ROW — an HST with its Fabric ${tulipFab} triangle in the TOP-RIGHT, then a plain Fabric ${tulipFab} square in the inner corner. Sew each row, press in opposite directions, then join the two rows. The three tulip patches meet to make one continuous petal shape with two little "lady finger" points reaching out along the block edges.`,
    );
    notes.push(
      `Assembling the block: make four tulip corners (rotate the unit a quarter turn for each corner so every tulip aims at the middle). ROW 1 — top-left tulip, top background rectangle (${rectShort.toFixed(2)}" tall), top-right tulip. ROW 2 — left background rectangle, the ${centreCut.toFixed(2)}" centre square, right background rectangle. ROW 3 — bottom-left tulip, bottom background rectangle, bottom-right tulip. Join the three rows, pressing the long seams open. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Tulip Lady Fingers tips: (1) The big open centre square is the perfect place for a feature print, a fussy-cut motif, or some show-off quilting — pick it first and choose the tulip fabric to suit. (2) The HST diagonals are bias; starch before cutting and press, never iron. (3) Keep the four corner units in a labelled pinwheel arrangement on your design wall before sewing — the tulips are easy to rotate the wrong way. (4) Set the blocks edge to edge with no sashing and the tulips of four neighbouring blocks meet at the intersections to form a secondary star.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "weathervane") {
    // Weathervane — drafted on a six-unit grid (u = blockSize / 6) with
    // column/row tracks 1-1-2-1-1:
    //   • 4 plain background squares at the block corners (1u),
    //   • 8 star-point HSTs (1u) — 4 bg + 4 star starting squares at u+7/8,
    //   • 4 plain star squares (1u) tucked inside each corner,
    //   • 4 flying geese finishing 2u x 1u, made no-waste from 1 vane square
    //     at 2u+1.25" plus 4 background squares at u+7/8" (exactly one set
    //     per block — 4 geese, no leftovers),
    //   • 4 vane arm rectangles finishing 2u x 1u,
    //   • 1 star centre square finishing 2u.
    const u = s.blockSize / 6;
    const sqCut = u + SEAM;
    const hstCut = u + HST_EXTRA;
    const gooseLargeCut = 2 * u + 1.25;
    const gooseSmallCut = u + HST_EXTRA;
    const armLong = 2 * u + SEAM;
    const armShort = u + SEAM;
    const centreCut = 2 * u + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const starFab = (s.assignments["star"] ?? "B") as FabricKey;
    const vaneFab = (s.assignments["vane"] ?? "C") as FabricKey;

    const bgCorners = 4 * blockCount;
    const hstPairs = 4 * blockCount; // per fabric — each pair yields 2 HSTs
    const gooseLarge = blockCount; // 1 large square = 4 finished geese = 1 block
    const gooseSmall = 4 * blockCount;
    const starSquares = 4 * blockCount;
    const armRects = 4 * blockCount;

    addSquares(reqs[bgFab], "Corner background squares", bgCorners, sqCut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST starting squares (background)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Flying-geese sky squares", gooseSmall, gooseSmallCut, s.fabricWidth);
    addSquares(reqs[starFab], "HST starting squares (star points)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[starFab], "Plain star squares", starSquares, sqCut, s.fabricWidth);
    addSquares(reqs[starFab], "Centre squares", blockCount, centreCut, s.fabricWidth);
    addSquares(reqs[vaneFab], "Large flying-geese squares", gooseLarge, gooseLargeCut, s.fabricWidth);
    addRails(reqs[vaneFab], "Weathervane arm rectangles", armRects, armLong, armShort, s.fabricWidth);

    notes.push(
      `Each Weathervane block is drafted on a six-unit grid, so one unit finishes at ${u.toFixed(2)}". The rows and columns run 1-1-2-1-1 units: a one-unit band, a one-unit band, a two-unit band, then one and one again. Everything is built from three familiar units — plain squares, half-square triangles (HSTs) and flying geese.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks — Fabric ${bgFab} (background): ${bgCorners} squares at ${sqCut.toFixed(2)}" for the block corners, ${hstPairs} squares at ${hstCut.toFixed(2)}" for the star-point HSTs and ${gooseSmall} squares at ${gooseSmallCut.toFixed(2)}" for the flying-geese sky corners. Fabric ${starFab} (star points & centre): ${hstPairs} squares at ${hstCut.toFixed(2)}" for the HSTs, ${starSquares} squares at ${sqCut.toFixed(2)}" and ${blockCount} centre squares at ${centreCut.toFixed(2)}". Fabric ${vaneFab} (weathervane arms): ${gooseLarge} large squares at ${gooseLargeCut.toFixed(2)}" for the geese and ${armRects} rectangles at ${armShort.toFixed(2)}" × ${armLong.toFixed(2)}". All measurements include the 1/4" seam allowance.`,
    );
    notes.push(
      `Star-point HSTs (8 per block, ${8 * blockCount} in total): pair one ${hstCut.toFixed(2)}" Fabric ${bgFab} square with one ${hstCut.toFixed(2)}" Fabric ${starFab} square right sides together (RST), draw a diagonal corner to corner on the back of the lighter square, sew a scant 1/4" seam down BOTH sides of the line, cut apart ON the line and press toward the star fabric. Each pair gives 2 HSTs, so ${hstPairs} pairs make all ${8 * blockCount}. Trim every unit to exactly ${sqCut.toFixed(2)}" square so it finishes at ${u.toFixed(2)}".`,
    );
    notes.push(
      `Flying geese — no-waste, four at a time (exactly one set per block): take one ${gooseLargeCut.toFixed(2)}" Fabric ${vaneFab} square and four ${gooseSmallCut.toFixed(2)}" Fabric ${bgFab} squares. Draw a diagonal on the back of each small square. Place two small squares on opposite corners of the large square, RST, diagonals aligned in one line; sew 1/4" each side of the line, cut apart on the line and press the small triangles out. Place a third small square on the corner of each resulting unit, sew 1/4" each side, cut and press again. You now have 4 geese finishing ${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" (trim to ${armLong.toFixed(2)}" × ${armShort.toFixed(2)}" if needed).`,
    );
    notes.push(
      `Make the four corner units (2 × 2 patches each, ${(2 * u).toFixed(2)}" finished). Top-left corner: TOP ROW — a plain Fabric ${bgFab} square, then an HST with its Fabric ${starFab} triangle in the BOTTOM-LEFT. BOTTOM ROW — an HST with its Fabric ${starFab} triangle in the TOP-RIGHT, then a plain Fabric ${starFab} square. The three star patches join into one point wrapping the inner corner. Rotate this unit a quarter turn for each of the other three corners so all four star groups face the middle of the block.`,
    );
    notes.push(
      `Make the four edge units (${(2 * u).toFixed(2)}" × ${(2 * u).toFixed(2)}" finished). Sew one goose to one Fabric ${vaneFab} arm rectangle along the goose's long BASE edge, with the goose point aimed OUT of the block and the rectangle on the inside. Press toward the rectangle. The top and bottom edge units are ${(2 * u).toFixed(2)}" wide × ${(2 * u).toFixed(2)}" tall as sewn; for the left and right edge units, sew the same way and rotate a quarter turn so their points aim out to the sides.`,
    );
    notes.push(
      `Assemble the block as a nine-patch of ${(2 * u).toFixed(2)}" units. ROW 1 — top-left corner unit, top edge unit (goose pointing up), top-right corner unit. ROW 2 — left edge unit (goose pointing left), the ${centreCut.toFixed(2)}" Fabric ${starFab} centre square, right edge unit (goose pointing right). ROW 3 — bottom-left corner unit, bottom edge unit (goose pointing down), bottom-right corner unit. Press rows 1 and 3 toward the corner units and row 2 toward the centre so the seams nest, then join the three rows. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Weathervane tips: (1) Keep the goose points 1/4" away from the raw edge — that seam allowance is what saves the point when the rows go together. (2) Every HST diagonal and every goose edge is bias; starch before cutting and press rather than iron. (3) Chain-piece all ${8 * blockCount} HSTs and trim them in one sitting before building a single corner. (4) Set the blocks edge to edge with no sashing and the star points of four neighbouring blocks meet to form a small secondary star at every intersection.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "wishing-ring") {
    // Wishing Ring — a two-fabric 25-patch drafted on a five-unit grid
    // (u = blockSize / 5). Every patch finishes at 1u:
    //   • 12 plain Fabric A (dark) squares,
    //   • 5 plain Fabric B (light) squares — the block centre, the four
    //     mid-edge patches of row/column 3 pattern, and the top/bottom middle,
    //   • 8 half-square triangles (4 A + 4 B starting squares), whose dark
    //     triangles point out at the four block corners and in toward the
    //     centre on the inner ring, forming the "wishing ring" of light.
    const u = s.blockSize / 5;
    const sqCut = u + SEAM;
    const hstCut = u + HST_EXTRA;

    const darkFab = (s.assignments["dark"] ?? "A") as FabricKey;
    const lightFab = (s.assignments["light"] ?? "B") as FabricKey;

    const darkSquares = 12 * blockCount;
    const lightSquares = 5 * blockCount;
    const hstPairs = 4 * blockCount; // each pair yields 2 HSTs → 8 per block

    addSquares(reqs[darkFab], "Plain squares (Fabric A)", darkSquares, sqCut, s.fabricWidth);
    addSquares(reqs[darkFab], "HST starting squares (Fabric A)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[lightFab], "Plain squares (Fabric B)", lightSquares, sqCut, s.fabricWidth);
    addSquares(reqs[lightFab], "HST starting squares (Fabric B)", hstPairs, hstCut, s.fabricWidth);

    notes.push(
      `Each Wishing Ring block is a 25-patch on a five-unit grid, so every patch finishes at ${u.toFixed(2)}" square. One block uses 12 plain Fabric ${darkFab} squares, 5 plain Fabric ${lightFab} squares and 8 half-square triangles (HSTs) — nothing else.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks — Fabric ${darkFab}: ${darkSquares} squares at ${sqCut.toFixed(2)}" (plain patches) plus ${hstPairs} squares at ${hstCut.toFixed(2)}" (HSTs). Fabric ${lightFab}: ${lightSquares} squares at ${sqCut.toFixed(2)}" (plain patches) plus ${hstPairs} squares at ${hstCut.toFixed(2)}" (HSTs). All measurements include the 1/4" seam allowance.`,
    );
    notes.push(
      `HSTs (8 per block, ${8 * blockCount} in total): pair one ${hstCut.toFixed(2)}" Fabric ${darkFab} square with one ${hstCut.toFixed(2)}" Fabric ${lightFab} square right sides together (RST), draw a diagonal corner to corner on the back of the lighter square, sew a scant 1/4" on BOTH sides of the line, cut apart ON the drawn line and press toward the darker fabric. Each pair gives 2 HSTs, so ${hstPairs} pairs make all ${8 * blockCount}. Trim each unit to exactly ${sqCut.toFixed(2)}" square.`,
    );
    notes.push(
      `Lay out the 25 patches, five rows of five (D = Fabric ${darkFab} plain, L = Fabric ${lightFab} plain, HST corners named for where the DARK triangle sits). ROW 1: HST dark top-left, D, L, D, HST dark top-right. ROW 2: D, HST dark bottom-right, D, HST dark bottom-left, D. ROW 3: L, D, L, D, L. ROW 4: D, HST dark top-right, D, HST dark top-left, D. ROW 5: HST dark bottom-left, D, L, D, HST dark bottom-right.`,
    );
    notes.push(
      `Notice the symmetry before you sew: the four corner HSTs point their dark triangles OUT to the block corners, while the four inner HSTs point their dark triangles IN toward the centre. Together with the five light squares this creates the light "ring" that gives the block its name — if a light diagonal ever runs the wrong way, that HST is rotated 90°.`,
    );
    notes.push(
      `Sew each row together, pressing rows 1, 3 and 5 to the right and rows 2 and 4 to the left so the seams nest. Then join the five rows, matching every seam intersection. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Wishing Ring tips: (1) Every HST diagonal is bias — starch the fabric before cutting and press, don't iron, or the block will grow. (2) Chain-piece all ${8 * blockCount} HSTs and trim them all before laying out a single block. (3) Set the blocks edge to edge with no sashing and the dark corner triangles of four neighbouring blocks meet to form a small on-point square at every intersection — a bonus secondary pattern across the quilt.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "blazing-arrows") {
    // Blazing Arrows — a two-fabric block drafted on a four-unit grid
    // (u = blockSize / 4). Per block:
    //   • 4 corner HSTs finishing 1u — Fabric A (arrow) inner half,
    //     Fabric B (background) outer half. Made two-at-a-time: 2 A + 2 B
    //     starting squares per block.
    //   • 2 TOP/BOTTOM flying geese finishing 2u × 1u — ARROW goose on
    //     background sky. Made no-waste, 4 geese per large square, so one
    //     Fabric A large square (2u + 1.25") + 4 Fabric B small squares
    //     (u + 7/8") covers TWO blocks.
    //   • 2 LEFT/RIGHT flying geese finishing 2u × 1u — BACKGROUND goose
    //     on arrow sky (the reversal). One Fabric B large square + 4
    //     Fabric A small squares covers TWO blocks.
    //   • 1 centre hourglass (QST) finishing 2u — background top/bottom,
    //     arrow left/right. Made two-at-a-time from 1 A + 1 B square at
    //     2u + 1.25", so one pair covers TWO blocks.
    const u = s.blockSize / 4;
    const hstCut = u + HST_EXTRA;          // corner HST starting squares
    const gooseLargeCut = 2 * u + 1.25;    // no-waste goose large square
    const gooseSmallCut = u + HST_EXTRA;   // no-waste goose sky squares
    const qstCut = 2 * u + 1.25;           // hourglass starting squares
    const gooseLong = 2 * u + SEAM;        // finished goose unit, raw
    const gooseShort = u + SEAM;
    const centreRaw = 2 * u + SEAM;

    const arrowFab = (s.assignments["arrow"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;

    const hstPairs = 2 * blockCount;              // per fabric; each pair → 2 HSTs
    const gooseSets = Math.ceil(blockCount / 2);  // each set yields 4 geese = 2 blocks
    const qstPairs = Math.ceil(blockCount / 2);   // each pair yields 2 hourglasses

    addSquares(reqs[arrowFab], "HST starting squares (corner triangles)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "HST starting squares (corner triangles)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[arrowFab], "Large flying-geese squares (top/bottom arrows)", gooseSets, gooseLargeCut, s.fabricWidth);
    addSquares(reqs[arrowFab], "Small flying-geese squares (side-arrow sky)", 4 * gooseSets, gooseSmallCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Large flying-geese squares (side arrows)", gooseSets, gooseLargeCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Small flying-geese squares (top/bottom sky)", 4 * gooseSets, gooseSmallCut, s.fabricWidth);
    addSquares(reqs[arrowFab], "Hourglass starting squares (centre)", qstPairs, qstCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Hourglass starting squares (centre)", qstPairs, qstCut, s.fabricWidth);

    notes.push(
      `Each Blazing Arrows block is drafted on a four-unit grid, so one unit finishes at ${u.toFixed(2)}" and the centre hourglass and each flying geese unit finish at 2 units (${(2 * u).toFixed(2)}"). One block needs 4 corner half-square triangles, 4 flying geese and 1 hourglass — 9 units, two fabrics.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks (every measurement already includes the 1/4" seam allowance). Fabric ${arrowFab} — ${hstPairs} squares at ${hstCut.toFixed(2)}" for the corner HSTs, ${gooseSets} squares at ${gooseLargeCut.toFixed(2)}" for the top/bottom arrows, ${4 * gooseSets} squares at ${gooseSmallCut.toFixed(2)}" for the sky behind the side arrows, and ${qstPairs} squares at ${qstCut.toFixed(2)}" for the centre hourglasses. Fabric ${bgFab} — ${hstPairs} squares at ${hstCut.toFixed(2)}" for the corner HSTs, ${gooseSets} squares at ${gooseLargeCut.toFixed(2)}" for the side arrows, ${4 * gooseSets} squares at ${gooseSmallCut.toFixed(2)}" for the top/bottom sky, and ${qstPairs} squares at ${qstCut.toFixed(2)}" for the centre hourglasses.`,
    );
    notes.push(
      `Corner HSTs (4 per block, ${4 * blockCount} in total): pair one ${hstCut.toFixed(2)}" Fabric ${arrowFab} square with one ${hstCut.toFixed(2)}" Fabric ${bgFab} square, right sides together (RST). Draw a diagonal corner to corner on the wrong side of the lighter square, sew a scant 1/4" on BOTH sides of the line, then cut apart ON the line — one pair yields 2 HSTs. Press toward Fabric ${arrowFab} and trim every unit to exactly ${(u + SEAM).toFixed(2)}" square.`,
    );
    notes.push(
      `Flying geese — no-waste, four at a time (one set covers TWO blocks). TOP/BOTTOM arrows: take one ${gooseLargeCut.toFixed(2)}" Fabric ${arrowFab} square and four ${gooseSmallCut.toFixed(2)}" Fabric ${bgFab} squares. Draw a diagonal on the back of each small square. Place two small squares on opposite corners of the large square, RST, diagonals aligned in one line; sew 1/4" each side of the line, cut apart on the line and press the small triangles out. Place the two remaining small squares on the corners of each resulting unit, sew 1/4" each side, cut and press. You now have 4 geese finishing ${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" — 2 per block. SIDE arrows: repeat the identical steps with the fabrics swapped — one ${gooseLargeCut.toFixed(2)}" Fabric ${bgFab} square and four ${gooseSmallCut.toFixed(2)}" Fabric ${arrowFab} squares.`,
    );
    notes.push(
      `Centre hourglass (1 per block, made two at a time so each pair covers 2 blocks): pair one ${qstCut.toFixed(2)}" Fabric ${arrowFab} square with one ${qstCut.toFixed(2)}" Fabric ${bgFab} square RST. Draw a diagonal, sew 1/4" on BOTH sides, cut apart on the line and press to make 2 HSTs. Stack the two HSTs RST with the arrow triangle of one against the background triangle of the other (seams nesting), draw a NEW diagonal across the seam, sew 1/4" each side, cut on the line and press. You now have 2 hourglass units — Fabric ${bgFab} triangles at top and bottom, Fabric ${arrowFab} at left and right. Trim each to exactly ${centreRaw.toFixed(2)}" square.`,
    );
    notes.push(
      `Lay the block out in 4 rows (u = ${u.toFixed(2)}"). ROW 1 (u tall): corner HST with the Fabric ${arrowFab} triangle in its TOP-RIGHT; a top goose with the Fabric ${arrowFab} arrow pointing DOWN; corner HST with Fabric ${arrowFab} in its TOP-LEFT. ROW 2 (2u tall): a side goose with the Fabric ${bgFab} arrow pointing RIGHT; the centre hourglass; a side goose with Fabric ${bgFab} pointing LEFT. ROW 3 is really the same row — the side units and hourglass are both 2 units tall. BOTTOM ROW (u tall): corner HST with Fabric ${arrowFab} in its BOTTOM-RIGHT; a bottom goose with Fabric ${arrowFab} pointing UP; corner HST with Fabric ${arrowFab} in its BOTTOM-LEFT. Check before sewing: all four arrows point IN at the hourglass, and the corner triangles continue the top/bottom arrows.`,
    );
    notes.push(
      `Sew the top and bottom rows together first, then the left side goose + hourglass + right side goose as the middle band, then join the three bands and press the long seams open. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Blazing Arrows tips: (1) The geese are the make-or-break units — after trimming, the arrow point must sit exactly ${u.toFixed(2)}" in from each side with 1/4" of sky beyond the point, or the point will disappear into the seam. (2) Chain-piece all the HSTs and geese before laying out a single block; a consistent unit size is what keeps the hourglass points crisp. (3) Every diagonal in this block is bias — starch before cutting and press, don't iron. (4) Set the blocks edge to edge with no sashing and each arrow tip touches the neighbouring block's corner triangles, so the arrows appear to chase each other across the quilt; add sashing instead and every block reads as its own framed medallion.`,
    );

    if (s.alternateBlocks) {
      // Reversed blocks are purely a layout choice for Blazing Arrows: the
      // block is self-complementary — every block already contains both a
      // "Fabric A arrow on Fabric B sky" goose pair AND the reversed
      // "Fabric B arrow on Fabric A sky" pair, and the HSTs and hourglass
      // use both fabrics equally — so swapping the two fabric roles on
      // every other block changes NOTHING in the cutting list. Walk the
      // real grid so odd totals split exactly (same convention as the other
      // alternate-capable patterns).
      let baEven = 0;
      let baOdd = 0;
      for (let r = 0; r < blocksDown; r++) {
        for (let c = 0; c < blocksAcross; c++) {
          if ((r + c) % 2 === 0) baEven++;
          else baOdd++;
        }
      }
      notes.push(
        `Reversed blocks are ON: build ${baEven} blocks exactly as described above (Fabric ${arrowFab} arrows) and ${baOdd} blocks with the two fabrics swapped — Fabric ${bgFab} plays the arrow role and Fabric ${arrowFab} the background. Your cutting list does NOT change: every Blazing Arrows block already uses both fabrics in equal amounts (the top/bottom arrows are Fabric ${arrowFab} on a Fabric ${bgFab} sky while the side arrows are the reverse), so each pile of cut squares builds either orientation. Set the blocks in a checkerboard so no two touching blocks match, alternating side-to-side across every row AND up-and-down every column; start the top-left block with the Fabric ${arrowFab} arrows.`,
      );
    }

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "C") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "apple-pie") {
    // Apple Pie — four fabrics on a six-unit grid (u = blockSize / 6), set out
    // as a 3 × 3 arrangement of 2u × 2u units. Per block:
    //   • 4 CORNER units = 8 flying geese finishing 2u × 1u, Fabric B goose on
    //     Fabric A sky. Made no-waste four-at-a-time, so 8 geese need exactly
    //     2 large B squares (2u + 1.25") + 8 small A squares (u + 7/8") — a
    //     whole number of sets per block, no leftovers.
    //   • 4 EDGE units, each a Fabric A rectangle (outer) sewn to a Fabric C
    //     bar rectangle (inner), both finishing 2u × 1u.
    //   • 1 CENTRE square finishing 2u, Fabric D.
    const u = s.blockSize / 6;
    const gooseLargeCut = 2 * u + 1.25;
    const gooseSmallCut = u + HST_EXTRA;
    const rectLong = 2 * u + SEAM;
    const rectShort = u + SEAM;
    const centreCut = 2 * u + SEAM;

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const pointsFab = (s.assignments["points"] ?? "B") as FabricKey;
    const barFab = (s.assignments["bar"] ?? "C") as FabricKey;
    const centreFab = (s.assignments["centre"] ?? "D") as FabricKey;

    const gooseSets = 2 * blockCount;        // each set = 1 large square → 4 geese
    const gooseSmall = 4 * gooseSets;        // 4 sky squares per set
    const bgRects = 4 * blockCount;
    const barRects = 4 * blockCount;

    addSquares(reqs[pointsFab], "Large flying-geese squares", gooseSets, gooseLargeCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Flying-geese sky squares", gooseSmall, gooseSmallCut, s.fabricWidth);
    addRails(reqs[bgFab], "Background edge rectangles", bgRects, rectLong, rectShort, s.fabricWidth);
    addRails(reqs[barFab], "Bar rectangles around the centre", barRects, rectLong, rectShort, s.fabricWidth);
    addSquares(reqs[centreFab], "Centre squares", blockCount, centreCut, s.fabricWidth);

    notes.push(
      `Each Apple Pie block is drafted on a six-unit grid, so one unit finishes at ${u.toFixed(2)}" and the block is really a nine-patch of nine ${(2 * u).toFixed(2)}" units. Four corner units (a pair of flying geese each), four edge units (two rectangles each) and one plain centre square — just two unit types to make.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks (every measurement already includes the 1/4" seam allowance). Fabric ${pointsFab} (geese triangles): ${gooseSets} squares at ${gooseLargeCut.toFixed(2)}". Fabric ${bgFab} (background): ${gooseSmall} squares at ${gooseSmallCut.toFixed(2)}" for the geese sky corners and ${bgRects} rectangles at ${rectShort.toFixed(2)}" × ${rectLong.toFixed(2)}". Fabric ${barFab} (bars): ${barRects} rectangles at ${rectShort.toFixed(2)}" × ${rectLong.toFixed(2)}". Fabric ${centreFab} (centre): ${blockCount} squares at ${centreCut.toFixed(2)}".`,
    );
    notes.push(
      `Flying geese — no-waste, four at a time (2 sets per block, ${gooseSets} sets and ${8 * blockCount} geese in total): take one ${gooseLargeCut.toFixed(2)}" Fabric ${pointsFab} square and four ${gooseSmallCut.toFixed(2)}" Fabric ${bgFab} squares. Draw a diagonal corner to corner on the wrong side of each small square. Place two small squares on opposite corners of the large square, right sides together (RST), with their drawn lines forming one continuous line; sew a scant 1/4" down BOTH sides of that line, cut apart ON the line and press the small triangles out. Place one of the two remaining small squares on the square corner of each resulting unit, sew 1/4" each side, cut on the line and press again. That set gives 4 geese finishing ${(2 * u).toFixed(2)}" × ${u.toFixed(2)}" — trim each to exactly ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}" with the point sitting 1/4" below the raw edge.`,
    );
    notes.push(
      `Make the four corner units (${(2 * u).toFixed(2)}" square finished, 2 geese each). Sew two geese together along their long edges so both points face the SAME way, then turn the pair so the points aim at the middle of the block: TOP-LEFT corner — points face RIGHT. TOP-RIGHT corner — points face DOWN. BOTTOM-RIGHT corner — points face LEFT. BOTTOM-LEFT corner — points face UP. That quarter-turn each time is what gives the block its pinwheel spin, so lay all four corners out before you sew anything else.`,
    );
    notes.push(
      `Make the four edge units (${(2 * u).toFixed(2)}" square finished). Sew one Fabric ${bgFab} rectangle to one Fabric ${barFab} rectangle along a long edge and press toward the bar. In the finished block the Fabric ${barFab} bar always sits on the INSIDE, touching the centre square: on the top edge unit the bar is the lower rectangle, on the bottom edge unit it is the upper one, and on the left and right edge units turn the pair a quarter turn so the bar stands upright against the centre.`,
    );
    notes.push(
      `Assemble the block as a nine-patch of ${(2 * u).toFixed(2)}" units. ROW 1 — top-left corner (geese pointing right), top edge unit (bar at the bottom), top-right corner (geese pointing down). ROW 2 — left edge unit (bar on the right), the ${centreCut.toFixed(2)}" Fabric ${centreFab} centre square, right edge unit (bar on the left). ROW 3 — bottom-left corner (geese pointing up), bottom edge unit (bar at the top), bottom-right corner (geese pointing left). Press rows 1 and 3 toward the corner units and row 2 toward the centre so the seams nest, then join the three rows. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Apple Pie tips: (1) The goose points make or break this block — after trimming there must be a full 1/4" of sky above each point, or the tip vanishes into the seam. (2) Every goose edge is bias; starch before cutting and press rather than iron. (3) Chain-piece all ${8 * blockCount} geese and trim them in one sitting before you build a single corner. (4) The big centre square is the place for a feature print — choose it first and pick the bar fabric to suit. (5) Set the blocks edge to edge with no sashing and the geese of four neighbouring blocks meet to make a bonus pinwheel at every intersection.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "album-cross") {
    // Album Cross — a 3×3 nine-patch drafted on a six-unit grid. Each corner
    // has one large C triangle and a B/B/D pieced half at the inner point.
    const u = s.blockSize / 6;
    const largeCut = 2 * u + SEAM;
    const smallCut = u + SEAM;
    const smallTriangleCut = u + HST_EXTRA;
    const largeTriangleCut = 2 * u + HST_EXTRA;

    const crossFab = (s.assignments["cross"] ?? "A") as FabricKey;
    const bgFab = (s.assignments["bg"] ?? "B") as FabricKey;
    const outerFab = (s.assignments["outer"] ?? "C") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "D") as FabricKey;

    const crossSquares = 4 * blockCount;
    const centreSquares = blockCount;
    const accentSquares = 4 * blockCount;
    const bgTriangleStarts = 4 * blockCount;
    const outerTriangleStarts = 2 * blockCount;

    addSquares(reqs[crossFab], "Cross-arm squares", crossSquares, largeCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Centre squares", centreSquares, largeCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Background triangle starting squares — cut each once diagonally", bgTriangleStarts, smallTriangleCut, s.fabricWidth);
    addSquares(reqs[outerFab], "Large outer triangle starting squares — cut each once diagonally", outerTriangleStarts, largeTriangleCut, s.fabricWidth);
    addSquares(reqs[accentFab], "Inner accent squares", accentSquares, smallCut, s.fabricWidth);

    notes.push(
      `Each Album Cross block is a nine-patch drafted on a six-unit grid. One small unit finishes at ${u.toFixed(2)}"; each of the nine large sections finishes ${(2 * u).toFixed(2)}" square. The four edge squares and centre are plain. Each corner has one uninterrupted large outer triangle; its background half is pieced from two small triangles around one inner accent square.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks (sizes include the 1/4" seam allowance): Fabric ${crossFab} — ${crossSquares} cross-arm squares at ${largeCut.toFixed(2)}". Fabric ${bgFab} — ${centreSquares} centre squares at ${largeCut.toFixed(2)}" plus ${bgTriangleStarts} squares at ${smallTriangleCut.toFixed(3)}", then cut each once diagonally to make ${2 * bgTriangleStarts} small background triangles. Fabric ${outerFab} — ${outerTriangleStarts} squares at ${largeTriangleCut.toFixed(3)}", then cut each once diagonally to make ${2 * outerTriangleStarts} large outer triangles. Fabric ${accentFab} — ${accentSquares} inner accent squares at ${smallCut.toFixed(2)}".`,
    );
    notes.push(
      `Background halves — for each corner, sew one small Fabric ${bgFab} triangle to the TOP edge of a ${smallCut.toFixed(2)}" Fabric ${accentFab} square and one to its OUTER edge. Press toward Fabric ${bgFab}. The three pieces form the background half of the corner unit, with the Fabric ${accentFab} square at the point nearest the block centre.`,
    );
    notes.push(
      `Complete the ${4 * blockCount} corner units by sewing one large Fabric ${outerFab} triangle to the long diagonal edge of each pieced background half. Press toward Fabric ${outerFab}, then trim each corner unit to ${largeCut.toFixed(2)}" square. The Fabric ${outerFab} triangle must remain one continuous piece.`,
    );
    notes.push(
      `Assemble each block in 3 rows. Row 1: corner unit with its Fabric ${accentFab} square at bottom-right · Fabric ${crossFab} cross square · corner unit with its accent at bottom-left. Row 2: Fabric ${crossFab} cross square · Fabric ${bgFab} centre square · Fabric ${crossFab} cross square. Row 3: corner unit with its accent at top-right · Fabric ${crossFab} cross square · corner unit with its accent at top-left. Press rows 1 and 3 toward the corners and row 2 toward the centre so the seams nest, then join the rows. Finished block: ${s.blockSize}".`,
    );
    notes.push(
      `Album Cross tips: (1) Make one complete corner unit first and compare it with the block picture before chain-piecing the rest. (2) Each Fabric ${outerFab} area must remain one continuous large triangle—do not divide it into smaller pieces. (3) Keep all four Fabric ${accentFab} squares facing the centre when you lay out the block. (4) Trim every corner unit before assembly so the nine-patch seams meet cleanly.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "E") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}\" × ${sashCutL.toFixed(2)}\" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  } else if (s.pattern === "butlers-trellis") {
    // Butler's Trellis — 8×8 grid (u = blockSize / 8) assembled as a 3×3
    // layout of macro units 3 + 2 + 3 cells wide, so every seam is straight:
    //   4 corner units (3×3): row 1 = corner square + 1×2 bg rect;
    //     row 2 = 1×2 bg rect + HST; row 3 = bg square + HST + HST.
    //   4 edge units (2×3): 1×2 outer bar / two HSTs / 1×2 inner bar.
    //   1 centre: one 2×2 square.
    // 20 light/dark HSTs per block, made two at a time (10 pairs).
    const u = s.blockSize / 8;
    const sqCut = round2(u + SEAM);
    const longCut = round2(2 * u + SEAM);
    const hstCut = round2(u + HST_EXTRA);
    const f = (k: string, d: FabricKey) => (s.assignments[k] ?? d) as FabricKey;
    const bgFab = f("bg", "A");
    const cornerFab = f("corners", "B");
    const barFab = f("bars", "C");
    const lightFab = f("ringLight", "D");
    const darkFab = f("ringDark", "E");
    const innerFab = f("inner", "F");
    const centerFab = f("center", "G");
    const bgRects = 8 * blockCount;
    const bgSquares = 4 * blockCount;
    const cornerSquares = 4 * blockCount;
    const barRects = 4 * blockCount;
    const innerRects = 4 * blockCount;
    const centres = blockCount;
    const totalHsts = 20 * blockCount;
    const hstPairs = Math.ceil(totalHsts / 2);

    addRails(reqs[bgFab], "Lattice background rectangles (1×2)", bgRects, longCut, sqCut, s.fabricWidth);
    addSquares(reqs[bgFab], "Lattice background squares", bgSquares, sqCut, s.fabricWidth);
    addSquares(reqs[cornerFab], "Corner squares", cornerSquares, sqCut, s.fabricWidth);
    addRails(reqs[barFab], "Outer bars (1×2)", barRects, longCut, sqCut, s.fabricWidth);
    addSquares(reqs[lightFab], "Diamond HST starting squares (light)", hstPairs, hstCut, s.fabricWidth);
    addSquares(reqs[darkFab], "Diamond HST starting squares (band)", hstPairs, hstCut, s.fabricWidth);
    addRails(reqs[innerFab], "Inner bars (1×2)", innerRects, longCut, sqCut, s.fabricWidth);
    addSquares(reqs[centerFab], "Centre squares (2×2)", centres, longCut, s.fabricWidth);

    notes.push(
      `Each Butler's Trellis block is an 8×8 grid, so one grid square finishes at ${u.toFixed(2)}". It is sewn as 9 big sections in 3 rows: 4 corner units (3 squares wide), 4 edge units (2 wide × 3 tall) and 1 centre square. Every bar and background run is one continuous piece — no triangle is ever set in, and every seam is straight.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks (sizes include seam allowance): Fabric ${bgFab} — ${bgRects} rectangles ${longCut.toFixed(2)}" × ${sqCut.toFixed(2)}" and ${bgSquares} squares at ${sqCut.toFixed(2)}". Fabric ${cornerFab} — ${cornerSquares} squares at ${sqCut.toFixed(2)}". Fabric ${barFab} — ${barRects} rectangles ${longCut.toFixed(2)}" × ${sqCut.toFixed(2)}". Fabric ${innerFab} — ${innerRects} rectangles ${longCut.toFixed(2)}" × ${sqCut.toFixed(2)}". Fabric ${centerFab} — ${centres} squares at ${longCut.toFixed(2)}". Fabrics ${lightFab} and ${darkFab} — ${hstPairs} squares each at ${hstCut.toFixed(3)}" for the two-triangle squares.`,
    );
    notes.push(
      `Make the ${totalHsts} two-triangle squares (20 per block). Pair one Fabric ${lightFab} square with one Fabric ${darkFab} square right sides together, draw a corner-to-corner line on the lighter one, sew 1/4" on both sides of the line, then cut on the line — each pair makes 2. Press toward Fabric ${darkFab} and trim every one to ${sqCut.toFixed(2)}" square.`,
    );
    notes.push(
      `Corner units (4 per block). Row 1: Fabric ${cornerFab} corner square + one Fabric ${bgFab} rectangle. Row 2: one Fabric ${bgFab} rectangle + a two-triangle square with its Fabric ${darkFab} half toward the block centre. Row 3: Fabric ${bgFab} square + two two-triangle squares — the first with Fabric ${darkFab} toward the centre, the second with Fabric ${lightFab} toward the centre. Sew each row, then join the 3 rows. The Fabric ${darkFab} halves should line up into one diagonal band. Unit measures ${round2(3 * u + SEAM).toFixed(2)}" square.`,
    );
    notes.push(
      `Edge units (4 per block). Sew two two-triangle squares side by side so their Fabric ${lightFab} halves meet and make a point aimed at the block edge. Sew one Fabric ${barFab} bar to the outer side and one Fabric ${innerFab} bar to the inner side. Unit measures ${longCut.toFixed(2)}" × ${round2(3 * u + SEAM).toFixed(2)}".`,
    );
    notes.push(
      `Assemble the block in 3 rows. Row 1: corner unit · edge unit (bar at the top) · corner unit. Row 2: edge unit (bar on the left, turned on its side) · Fabric ${centerFab} centre square · edge unit (bar on the right). Row 3: corner unit · edge unit (bar at the bottom) · corner unit. Turn each corner unit so its Fabric ${cornerFab} square sits in the outer corner. Press rows 1 and 3 toward the corners and row 2 toward the centre so the seams nest, then join the rows. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Butler's Trellis tips: (1) Build one corner unit and one edge unit first and compare them with the block picture before chain-piecing the rest. (2) Keep every bar and background rectangle whole — never piece them from two squares. (3) Set the blocks edge to edge with no sashing: the outer bars join into longer bars, the corner squares join into 2×2 cornerstones, and the background becomes a trellis across the quilt.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "H") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical and ${hSash} horizontal. Strips run only between blocks — not around the outer edge. Note: sashing separates the blocks, so the lattice and cornerstones won't join up.`,
      );
    }
  } else if (s.pattern === "alaska-homestead") {
    // Alaska Homestead — a three-fabric 3×3 grid block (u = blockSize / 3).
    // Every one of the nine units finishes at u" square:
    //   • 4 CORNER units are half-square triangles (HSTs) — Fabric A
    //     (background) outer half, Fabric B (points) inner half, so all four
    //     accent triangles aim IN at the centre and read as a big diamond.
    //   • 4 EDGE units are two-patch rectangles, each u × u/2 finished —
    //     Fabric C (accent) on the OUTER half, Fabric A on the INNER half.
    //   • 1 CENTRE unit is a plain Fabric C square.
    //
    // HSTs are made two-at-a-time (no waste): pair one A square with one B
    // square, so 4 HSTs per block = 2 pairs = 2 A + 2 B starting squares.
    const u = s.blockSize / 3;
    const hstCut = u + HST_EXTRA;
    const centreCut = u + SEAM;
    const rectLong = u + SEAM;        // full width of the edge unit
    const rectShort = u / 2 + SEAM;   // half the height of the edge unit

    const bgFab = (s.assignments["bg"] ?? "A") as FabricKey;
    const pointFab = (s.assignments["points"] ?? "B") as FabricKey;
    const accentFab = (s.assignments["accent"] ?? "C") as FabricKey;

    const hstPairs = 2 * blockCount;       // 2 starting squares per fabric per block
    const totalHsts = 4 * blockCount;
    const innerRects = 4 * blockCount;     // background halves of the edge units
    const outerRects = 4 * blockCount;     // accent halves of the edge units
    const centres = 1 * blockCount;

    addSquares(reqs[bgFab], "HST starting squares (background)", hstPairs, hstCut, s.fabricWidth);
    addRails(reqs[bgFab], "Edge-unit rectangles (inner halves)", innerRects, rectLong, rectShort, s.fabricWidth);
    addSquares(reqs[pointFab], "HST starting squares (corner triangles)", hstPairs, hstCut, s.fabricWidth);
    addRails(reqs[accentFab], "Edge-unit rectangles (outer bars)", outerRects, rectLong, rectShort, s.fabricWidth);
    addSquares(reqs[accentFab], "Block centre squares", centres, centreCut, s.fabricWidth);

    notes.push(
      `Each Alaska Homestead block is a 3×3 grid, so every unit finishes at ${u.toFixed(2)}" square (${(u + SEAM).toFixed(2)}" raw). One block needs 4 half-square triangles for the corners, 4 two-patch rectangles for the sides and 1 plain centre square — 9 units, three fabrics, no set-in seams.`,
    );
    notes.push(
      `Cutting for all ${blockCount} blocks (every measurement already includes the 1/4" seam allowance). Fabric ${bgFab} — ${hstPairs} squares at ${hstCut.toFixed(2)}" for the HSTs, plus ${innerRects} rectangles ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}" for the inner half of each edge unit. Fabric ${pointFab} — ${hstPairs} squares at ${hstCut.toFixed(2)}" for the HSTs. Fabric ${accentFab} — ${outerRects} rectangles ${rectLong.toFixed(2)}" × ${rectShort.toFixed(2)}" for the outer bars, plus ${centres} squares at ${centreCut.toFixed(2)}" for the block centres.`,
    );
    notes.push(
      `Make the corner HSTs (4 per block, ${totalHsts} in total). Pair one ${hstCut.toFixed(2)}" Fabric ${bgFab} square with one ${hstCut.toFixed(2)}" Fabric ${pointFab} square, right sides together (RST). Draw a diagonal corner to corner on the wrong side of the lighter square, sew a scant 1/4" on BOTH sides of that line, then cut apart ON the drawn line — one pair yields 2 HSTs. Press toward Fabric ${pointFab} and trim every unit to exactly ${(u + SEAM).toFixed(2)}" square, keeping the diagonal running corner to corner. ${hstPairs} pairs make all ${totalHsts} triangles.`,
    );
    notes.push(
      `Make the edge units (4 per block, ${outerRects} in total). Sew one Fabric ${accentFab} rectangle to one Fabric ${bgFab} rectangle along their long ${rectLong.toFixed(2)}" edges, RST. Press toward Fabric ${accentFab}. Each finished unit measures ${(u + SEAM).toFixed(2)}" square raw / ${u.toFixed(2)}" square finished, split half-and-half. All four are identical — the ORIENTATION when you lay them out is what makes the block, not the piecing.`,
    );
    notes.push(
      `Lay the block out in 3 rows. ROW 1 — corner HST with the Fabric ${pointFab} triangle in its BOTTOM-RIGHT, an edge unit turned so the Fabric ${accentFab} bar is at the TOP (background facing in), corner HST with the Fabric ${pointFab} triangle in its BOTTOM-LEFT. ROW 2 — edge unit turned so Fabric ${accentFab} is on the LEFT, the plain Fabric ${accentFab} centre square, edge unit turned so Fabric ${accentFab} is on the RIGHT. ROW 3 — corner HST with Fabric ${pointFab} in its TOP-RIGHT, an edge unit with Fabric ${accentFab} at the BOTTOM, corner HST with Fabric ${pointFab} in its TOP-LEFT. Check before sewing: all four Fabric ${pointFab} triangles point at the centre, and every Fabric ${accentFab} bar hugs the OUTSIDE edge of the block.`,
    );
    notes.push(
      `Sew each row together, press rows 1 and 3 toward the corner units and row 2 toward the centre so the seams nest, then join the three rows and press the long seams open (or toward the middle row) to keep the block flat. Finished block: ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`,
    );
    notes.push(
      `Alaska Homestead tips: (1) The HST diagonal is cut on the bias — starch the fabric before cutting and press rather than iron, or the corners will stretch and the block will grow past ${(s.blockSize + SEAM).toFixed(2)}". (2) Chain-piece and trim all ${totalHsts} HSTs in one sitting before you build a single row; a consistent HST size is what keeps the diamond points crisp. (3) When you join the rows, pin exactly where each triangle point hits the seam line — you want 1/4" of fabric beyond the point so it survives the seam. (4) Set the blocks edge to edge with no sashing and the accent bars of neighbouring blocks meet to form a continuous ladder of bars between the diamonds; add sashing instead and every block reads as its own framed cabin.`,
    );

    if (sashWidth > 0) {
      const sashFab = (s.assignments["sashing"] ?? "D") as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  }





  // =========================================================================
  // DESIGN YOUR OWN BLOCK
  //
  // The user's grid is rolled up into unit tallies (src/lib/custom-block.ts)
  // and every cut still goes through the shared addSquares/addRails helpers,
  // exactly like the built-in patterns. Unit counts are multiplied by the
  // block count FIRST and only then divided by the 2-at-a-time / 4-at-a-time
  // yields, so we never round up once per block.
  // =========================================================================
  if (isCustomBlock || isXChain) {
    // X Marks the Chain is a built-in two-block set: both designs are fixed
    // Studio blocks with the quilter's fabric assignments applied, always
    // alternating checkerboard-style. Everything else in this branch — the
    // tallies, the grid optimizer, the cut notes — is shared with custom blocks.
    const pairDef = studioPair(s.pattern);
    const xChain = pairDef ? pairDef.designs(s.assignments) : null;
    const designA = xChain ? xChain.a : s.customBlock;
    if (!designA) {
      return {
        fabrics: [],
        unsupported: true,
        notes: ["Design a block first — open the block editor to draw your grid."],
        materials: calculateMaterials(s),
      };
    }

    const grid = designA.size;
    const unit = s.blockSize / grid;
    const usingB = xChain ? true : !!(s.useBlockB && s.customBlockB && s.customBlockB.size === grid);
    const designB = xChain ? xChain.b : usingB ? s.customBlockB! : null;
    // A saved swap pair can go stale (the quilter edited the block, or turned
    // Block B off), so clamp it to the fabrics actually in the quilt — the
    // cutting list must never name a fabric the design doesn't use.
    const inPlayFabrics = [
      ...new Set([...fabricsUsed(designA), ...(designB ? fabricsUsed(designB) : [])]),
    ].sort();
    const pair = xChain ? null : resolveSwapPair(s.customSwapPair, inPlayFabrics);
    const swapping = !!(s.alternateBlocks && pair);

    // Walk the real quilt grid so the counts match exactly what
    // QuiltLayoutPreview draws: Block B on alternating cells. With a two-block
    // set, the selected pair is traded in both designs so neither design is
    // silently left unchanged; with one design, the trade is checkerboarded.
    const counts = { a: 0, aSwap: 0, b: 0, bSwap: 0 };
    for (let row = 0; row < blocksDown; row++) {
      for (let col = 0; col < blocksAcross; col++) {
        const v = customCellVariant(row, col, usingB, swapping);
        if (v.isB) counts[v.swapped ? "bSwap" : "b"]++;
        else counts[v.swapped ? "aSwap" : "a"]++;
      }
    }
    const swapOf = (d: CustomBlockDesign) =>
      pair ? swapFabrics(d, pair[0], pair[1]) : d;

    const evenCount = counts.a + counts.aSwap;
    const oddCount = counts.b + counts.bSwap;

    let tally = scaleTally(unitTally(designA), counts.a);
    if (counts.aSwap > 0)
      tally = mergeTallies(tally, scaleTally(unitTally(swapOf(designA)), counts.aSwap));
    if (designB && counts.b > 0)
      tally = mergeTallies(tally, scaleTally(unitTally(designB), counts.b));
    if (designB && counts.bSwap > 0)
      tally = mergeTallies(tally, scaleTally(unitTally(swapOf(designB)), counts.bSwap));

    const sqCut = round2(unit + SEAM);
    const hstCut = round2(unit + HST_EXTRA);
    const qstCut = round2(unit + 1.25);

    if (pairDef) {
      notes.push(pairDef.gridNote(s.blockSize));
    } else {
      notes.push(
        `Your block is a ${grid}×${grid} grid, so each grid square finishes at ${unit.toFixed(2)}".`,
      );
    }
    if (usingB) {
      notes.push(
        `Two-block set: cut ${evenCount} of Block A and ${oddCount} of Block B, then alternate them across the quilt like a checkerboard (Block A in the top-left corner).`,
      );
    }
    if (swapping && pair) {
      if (usingB) {
        notes.push(
          `Swap two fabrics: trade Fabric ${pair[0]} and Fabric ${pair[1]} in both designs — piece ${evenCount} reversed-colour Block A and ${oddCount} reversed-colour Block B. Then alternate Block A and Block B like a checkerboard. This ensures neither block design is accidentally left unchanged when one selected fabric appears only in Block A and the other appears only in Block B.`,
        );
      } else {
        notes.push(
          `Alternate blocks: piece ${counts.a} blocks as drawn, and ${counts.aSwap} blocks with Fabric ${pair[0]} and Fabric ${pair[1]} swapped. Set them out checkerboard style, starting with a swapped block in the top-left corner.`,
        );
      }

    }

    // ---- Solid squares (grid-optimized) ------------------------------------
    // Adjacent plain squares of the same fabric are merged into strips or
    // larger squares (rectangles only) so no needless cross-cuts or seams.
    const pooledSq = new Map<string, GridPiece>();
    const variants: Array<[CustomBlockDesign | null, number]> = [
      [designA, counts.a],
      [swapOf(designA), counts.aSwap],
      [designB, counts.b],
      [designB ? swapOf(designB) : null, counts.bSwap],
    ];
    for (const [d, n] of variants) {
      if (!d || n <= 0) continue;
      // Each design may have its own grid size (X Marks the Chain: 4×4 and
      // 6×6), so the cell size comes from the design, not the shared `unit`.
      const plainPieces = xChain
        ? pairDef!.plainPieces(d, s.blockSize, SEAM)
        : optimizeGrid(plainSquareGrid(d), s.blockSize / d.size);
      for (const p of plainPieces) {
        const key = `${p.fabric}|${p.cutW}|${p.cutH}`;
        const ex = pooledSq.get(key);
        if (ex) ex.count += p.count * n;
        else pooledSq.set(key, { ...p, cutW: round2(p.cutW), cutH: round2(p.cutH), count: p.count * n });
      }
    }
    // Quality first: a quilter never pieces identical fabric back together, so
    // merged cuts are always kept. Shared-strip packing in
    // addOptimizedGridPieces keeps the yardage honest.
    const sqPieces = [...pooledSq.values()].sort((x, y) =>
      x.fabric === y.fabric ? x.cellsW * x.cellsH - y.cellsW * y.cellsH : x.fabric < y.fabric ? -1 : 1,
    );
    addOptimizedGridPieces(reqs, sqPieces, 1, s.fabricWidth, (p) =>
      p.cellsW === 1 && p.cellsH === 1
        ? "Plain squares"
        : p.cellsW === p.cellsH
          ? `Large plain squares (${p.cellsW}×${p.cellsH} grid squares)`
          : `Plain strips (${p.cellsW}×${p.cellsH} grid squares)`,
    );
    for (const p of sqPieces) {
      if (p.cellsW === 1 && p.cellsH === 1) {
        notes.push(
          `Plain squares: cut ${p.count} squares of Fabric ${p.fabric} at ${p.cutW.toFixed(2)}" (finishes ${(p.cutW - SEAM).toFixed(2)}").`,
        );
      } else {
        const shape = p.cellsW === p.cellsH ? "large squares" : "strips";
        notes.push(
          `Merged plain ${shape}: cut ${p.count} ${shape} of Fabric ${p.fabric} at ${p.cutW.toFixed(2)}" × ${p.cutH.toFixed(2)}" — each replaces a ${p.cellsW}×${p.cellsH} patch of matching grid squares in your design, so there are no seams to sew inside it.`,
        );
      }
    }

    // ---- Half-square triangles (2-at-a-time) -------------------------------
    for (const [k, units] of Object.entries(tally.hst)) {
      if (units <= 0) continue;
      const [a, b] = k.split("|") as [FabricKey, FabricKey];
      const squaresEach = Math.ceil(units / 2);
      if (a === b) {
        addSquares(reqs[a], "HST starting squares", squaresEach * 2, hstCut, s.fabricWidth);
      } else {
        addSquares(reqs[a], "HST starting squares", squaresEach, hstCut, s.fabricWidth);
        addSquares(reqs[b], "HST starting squares", squaresEach, hstCut, s.fabricWidth);
      }
      notes.push(
        `Half-square triangles (Fabric ${a} + Fabric ${b}): you need ${units} HST units. Cut ${squaresEach} squares of each fabric at ${hstCut.toFixed(2)}". Pair them right sides together (RST), draw a line corner to corner on the back of the lighter square, sew 1/4" from BOTH sides of that line, cut on the line and press — 2 HSTs per pair. Trim each to ${sqCut.toFixed(2)}" square.`,
      );
    }

    // ---- Hourglass / quarter-square triangles ------------------------------
    for (const [k, halves] of Object.entries(tally.qstHalves)) {
      if (halves <= 0) continue;
      const [a, b] = k.split("|") as [FabricKey, FabricKey];
      const hstUnits = Math.ceil(halves / 2);
      const squaresEach = Math.ceil(hstUnits / 2);
      if (a === b) {
        addSquares(reqs[a], "Hourglass starting squares", squaresEach * 2, qstCut, s.fabricWidth);
      } else {
        addSquares(reqs[a], "Hourglass starting squares", squaresEach, qstCut, s.fabricWidth);
        addSquares(reqs[b], "Hourglass starting squares", squaresEach, qstCut, s.fabricWidth);
      }
      notes.push(
        `Hourglass halves (Fabric ${a} + Fabric ${b}): cut ${squaresEach} squares of each fabric at ${qstCut.toFixed(2)}" — these are cut LARGER than a plain HST because the unit gets cut a second time. Make ${hstUnits} HSTs from them the same 2-at-a-time way, then lay two HSTs right sides together with opposite fabrics facing, seams nested, and cut on the diagonal that crosses the first seam. Sew each pair to make an hourglass and trim to ${sqCut.toFixed(2)}" square.`,
      );
    }

    // ---- Snipped corners (Snowball-style stitch and flip) ------------------
    const cornerCut = round2(unit / 2 + SEAM);
    for (const [fab, count] of Object.entries(tally.corneredBases)) {
      if (count <= 0) continue;
      const f = fab as FabricKey;
      addSquares(reqs[f], "Snipped-corner base squares", count, sqCut, s.fabricWidth);
    }
    for (const [fab, count] of Object.entries(tally.corneredCorners)) {
      if (count <= 0) continue;
      const f = fab as FabricKey;
      addSquares(reqs[f], "Corner squares (stitch and flip)", count, cornerCut, s.fabricWidth);
      notes.push(
        `Snipped corners: cut ${count} small squares of Fabric ${f} at ${cornerCut.toFixed(2)}". Lay one on a corner of the base square right sides together (RST), draw a line corner to corner across the small square, sew ON that line, trim the outer corner away 1/4" past the stitching and press the triangle open. Repeat for every corner you marked.`,
      );
    }

    // ---- Square on point (square in a square) ------------------------------
    const onpointCenterCut = round2(unit / Math.SQRT2 + SEAM);
    const onpointCornerCut = round2(unit / 2 + HST_EXTRA);
    for (const [fab, count] of Object.entries(tally.onpointCenters)) {
      if (count <= 0) continue;
      const f = fab as FabricKey;
      addSquares(reqs[f], "On-point centre squares", count, onpointCenterCut, s.fabricWidth);
      notes.push(
        `Square on point (Fabric ${f} centre): cut ${count} squares at ${onpointCenterCut.toFixed(2)}". Cut smaller than the cell because the square is turned 45°, so its diagonal — not its side — spans the cell.`,
      );
    }
    for (const [fab, tris] of Object.entries(tally.onpointCornerTris)) {
      if (tris <= 0) continue;
      const f = fab as FabricKey;
      const squares = Math.ceil(tris / 2);
      addSquares(
        reqs[f],
        "Background corner squares||then cut each square ONCE corner-to-corner on the diagonal",
        squares,
        onpointCornerCut,
        s.fabricWidth,
      );
      notes.push(
        `Square on point (Fabric ${f} background): cut ${squares} squares at ${onpointCornerCut.toFixed(2)}", then cut each ONCE corner to corner on the diagonal → ${squares * 2} triangles (you need ${tris}). Sew a triangle to the top and bottom of the centre square, press outward, then the left and right, and trim the unit to ${sqCut.toFixed(2)}" square keeping 1/4" beyond every point.`,
      );
    }

    // ---- Long triangles (half-rectangle triangles, 2 cells wide) -----------
    const hrtLongCut = round2(unit * 2 + 1);
    const hrtShortCut = round2(unit + 1);
    for (const [k, units] of Object.entries(tally.hrtUnits)) {
      if (units <= 0) continue;
      const [a, b, lean] = k.split("|") as [FabricKey, FabricKey, string | undefined];
      const mirrored = lean === "left";
      const rectsEach = Math.ceil(units / 2);
      const label = mirrored ? "Long-triangle rectangles (mirrored)" : "Long-triangle rectangles";
      if (a === b) {
        addRails(reqs[a], label, rectsEach * 2, hrtLongCut, hrtShortCut, s.fabricWidth);
      } else {
        addRails(reqs[a], label, rectsEach, hrtLongCut, hrtShortCut, s.fabricWidth);
        addRails(reqs[b], label, rectsEach, hrtLongCut, hrtShortCut, s.fabricWidth);
      }
      const diagonal = mirrored
        ? "from the TOP-LEFT corner down to the bottom-right"
        : "from the BOTTOM-LEFT corner up to the top-right";
      notes.push(
        `Long triangles${mirrored ? " (mirrored — slant leans the other way)" : ""} (Fabric ${a} + Fabric ${b}): you need ${units} units, each finishing ${(unit * 2).toFixed(2)}" × ${unit.toFixed(2)}". Cut ${rectsEach} rectangles of each fabric at ${hrtShortCut.toFixed(2)}" × ${hrtLongCut.toFixed(2)}" (cut generously on purpose — you trim after sewing). Stack one rectangle of each fabric RIGHT SIDES TOGETHER and cut the pair once corner to corner, ${diagonal}; sewing each cut pair along that long slanted edge gives 2 units. Press toward the darker fabric and trim each unit to ${round2(unit * 2 + SEAM).toFixed(2)}" × ${sqCut.toFixed(2)}", keeping the slant running corner to corner. If your block uses both leans, cut and label them separately — they are mirror images and are not interchangeable.`,
      );
    }


    // ---- Split in half (run-optimized) --------------------------------------
    // Matching halves side by side along a row (horizontal splits) or down a
    // column (vertical splits) are cut as one continuous strip. Per fabric,
    // keep the merged strips only if they need no more fabric than separate.
    const splitShortCut = round2(unit / 2 + SEAM);
    const runPool = new Map<string, number>(); // `${fab}|${cells}` → count
    for (const [d, n] of variants) {
      if (!d || n <= 0) continue;
      for (const r of splitHalfRuns(d)) {
        const k = `${r.fabric}|${r.cells}`;
        runPool.set(k, (runPool.get(k) ?? 0) + n);
      }
    }
    const runsByFab = new Map<FabricKey, Array<[number, number]>>();
    for (const [k, count] of runPool) {
      const [fab, cells] = k.split("|");
      const f = fab as FabricKey;
      runsByFab.set(f, [...(runsByFab.get(f) ?? []), [Number(cells), count]]);
    }
    for (const [f, list] of [...runsByFab].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
      list.sort((x, y) => x[0] - y[0]);
      const runPieces: GridPiece[] = list.map(([c, n]) => ({
        fabric: f, cellsW: c, cellsH: 1, cutW: round2(c * unit + SEAM), cutH: splitShortCut, count: n,
      }));
      addOptimizedGridPieces(reqs, runPieces, 1, s.fabricWidth, (p) =>
        p.cellsW === 1 ? "Half-cell strips" : `Half-cell strips (${p.cellsW} grid squares long)`,
      );
      for (const [c, n] of list) {
        const len = round2(c * unit + SEAM);
        notes.push(
          c === 1
            ? `Split in half (Fabric ${f}): cut ${n} strips at ${splitShortCut.toFixed(2)}" × ${len.toFixed(2)}". Sew two halves together along their long edges and press — the finished piece is ${unit.toFixed(2)}" square.`
            : `Split in half (Fabric ${f}): cut ${n} long strips at ${splitShortCut.toFixed(2)}" × ${len.toFixed(2)}" — one strip covers ${c} side-by-side split squares, so there's no seam between them. Sew it to its matching partner strip along the long edge and press.`,
        );
      }
    }


    const frameFabrics = [...new Set(
      [designA, designB].flatMap((d) => (d ? detectFrames(plainSquareGrid(d)) : [])),
    )];
    if (frameFabrics.length) {
      notes.push(
        `Framed block (Fabric ${frameFabrics.join(", ")}): build it from the inside out, the way you add a border. First piece the center. Sew the two shorter frame strips to opposite sides of the center and press toward the frame. Then sew the two full-width strips across the remaining two sides and press. Opposite strips are always the same length, so the block stays square and flat — no seams to match inside the frame.`,
      );
    }
    const sizeCheck = `Every finished block should measure ${(s.blockSize + SEAM).toFixed(2)}" raw / ${s.blockSize}" finished.`;
    if (pairDef) {
      notes.push(...pairDef.sewingNotes(s.blockSize, s.assignments, SEAM));
      notes.push(`Quilt assembly: ${sizeCheck} Make ${evenCount} ${pairDef.names.a}s and ${oddCount} ${pairDef.names.b}s. Set them out checkerboard-style with a ${pairDef.names.a} in the top-left corner, matching the quilt preview. Use the specified between-block sashing if selected; otherwise join edge to edge. Add the border last.`);
    } else {
      notes.push(frameFabrics.length
        ? `Block check: ${sizeCheck}`
        : `Block assembly: sew the units of each row together left to right, press the seams in opposite directions row to row, then join the ${grid} rows. ${sizeCheck}`);
    }

    if (sashWidth > 0) {
      const sashDefault = getPattern(s.pattern)?.sections.find((sec) => sec.id === "sashing")?.defaultFabric ?? "Y";
      const sashFab = (s.assignments["sashing"] ?? sashDefault) as FabricKey;
      const sashCutW = sashWidth + SEAM;
      const sashCutL = s.blockSize + SEAM;
      const vSash = Math.max(0, blocksAcross - 1) * blocksDown;
      const hSash = Math.max(0, blocksDown - 1) * blocksAcross;
      const totalSash = vSash + hSash;
      if (totalSash > 0) {
        addRails(reqs[sashFab], "Sashing strips between blocks", totalSash, sashCutL, sashCutW, s.fabricWidth);
      }
      notes.push(
        `Sashing between blocks: cut ${totalSash} strips at ${sashCutW.toFixed(2)}" × ${sashCutL.toFixed(2)}" (Fabric ${sashFab}) — ${vSash} vertical (${Math.max(0, blocksAcross - 1)} × ${blocksDown}) and ${hSash} horizontal (${Math.max(0, blocksDown - 1)} × ${blocksAcross}). Strips run only between blocks — not around the outer edge.`,
      );
    }
  }

  // Border
  if (s.borderWidth > 0) {
    // Sashing runs only BETWEEN blocks (not around the outer perimeter), so the
    // inner finished dimensions add (blocks - 1) sashing strips, not (blocks + 1).
    const finishedInnerW = isSashed
      ? blocksAcross * s.blockSize + Math.max(0, blocksAcross - 1) * sashWidth
      : s.quiltWidth - 2 * s.borderWidth;
    const finishedInnerH = isSashed
      ? blocksDown * s.blockSize + Math.max(0, blocksDown - 1) * sashWidth
      : s.quiltHeight - 2 * s.borderWidth;
    const patDef = getPattern(s.pattern);
    const borderDefault = patDef
      ? getEffectiveBorderDefault(patDef, isSashed, s.pattern === "bear-paw" && isSashed)
      : ("C" as FabricKey);
    const borderFab = (s.assignments["border"] ?? borderDefault) as FabricKey;
    const b = borderInches(finishedInnerW, finishedInnerH, s.borderWidth, s.fabricWidth);
    if (b.stripCount > 0) {
      reqs[borderFab].strips.push({
        stripWidth: b.stripWidth,
        count: b.stripCount,
        pieces: [{ w: s.fabricWidth, h: b.stripWidth, count: b.stripCount }],
      });
      reqs[borderFab].pieces.push({
        label: "Border strips",
        count: b.stripCount,
        w: s.fabricWidth,
        h: b.stripWidth,
      });
      reqs[borderFab].totalInches += b.inches;
    }
  }

  const out: FabricRequirement[] = ALL_FABRIC_KEYS
    .map((k) => reqs[k])
    .filter((r) => r.totalInches > 0)
    .map((r) => ({ ...r, yards: inchesToYards(r.totalInches, s.safetyBuffer) }));

  const materials = calculateMaterials(s);
  // Only attach the basics glossary to patterns that actually have sewing
  // steps in the notes. Simple Squares is "join squares edge to edge" — the
  // glossary would be overkill there.
  const showBasics =
    isSawtooth ||
    isContraryWife ||
    isJericho ||
    s.pattern === "hst" ||
    s.pattern === "nine-patch" ||
    s.pattern === "rail-fence" ||
    s.pattern === "log-cabin" ||
    s.pattern === "ohio-star" ||
    s.pattern === "flying-geese" ||
    s.pattern === "disappearing-nine-patch" ||
    s.pattern === "squares-on-point" ||
    s.pattern === "pinwheel" ||
    s.pattern === "double-pinwheel" ||
    s.pattern === "plus-block" ||
    s.pattern === "churn-dash" ||
    s.pattern === "bear-paw" ||
    s.pattern === "irish-chain" ||
    s.pattern === "sawtooth-star" ||
    s.pattern === "friendship-star" ||
    s.pattern === "snowball-block" ||
    s.pattern === "four-patch" ||
    s.pattern === "streak-of-lightning" ||
    s.pattern === "bow-tie" ||
    s.pattern === "shoofly" ||
    s.pattern === "jacobs-ladder" ||
    s.pattern === "autumn-tints" ||
    s.pattern === "card-trick" ||
    s.pattern === "oh-susannah" ||
    s.pattern === "twin-star" ||
    s.pattern === "star-and-cross" ||
    s.pattern === "idaho-beauty" ||
    s.pattern === "checkerboard" ||
    s.pattern === "cabin-in-the-cotton" ||
    s.pattern === "fancy-stripe" ||
    s.pattern === "maple-star" ||
    s.pattern === "love-in-a-mist" ||
    s.pattern === "four-x-star" ||
    s.pattern === "antique-tile" ||
    s.pattern === "economy-block" ||
    s.pattern === "california-quilt" ||
    s.pattern === "clowns-choice" ||
    s.pattern === "corner-beam" ||
    s.pattern === "four-queens" ||
    s.pattern === "four-xs" ||
    s.pattern === "broken-dishes" ||
    s.pattern === "rolling-stone" ||
    s.pattern === "summer-winds" ||
    s.pattern === "swing-in-the-center" ||
    s.pattern === "tippecanoe-and-tyler-too" ||
    s.pattern === "tulip-lady-fingers" ||
    s.pattern === "weathervane" ||
    s.pattern === "art-square" ||
    s.pattern === "bird-nest" ||
    s.pattern === "duck-and-duckling" ||
    s.pattern === "kansas-star" ||
    s.pattern === "dumbbell" ||
    s.pattern === "broken-wheel" ||
    s.pattern === "brick-work" ||
    s.pattern === "album-five-patch" ||
    s.pattern === "alaska" ||
    s.pattern === "alaska-homestead" ||
    s.pattern === "blazing-arrows" ||
    s.pattern === "apple-pie" ||
    s.pattern === "album-cross" ||
    s.pattern === "butlers-trellis" ||
    s.pattern === "arkansas-crossroads" ||
    s.pattern === "attic-window" ||
    s.pattern === "fifty-four-forty-or-fight" ||
    s.pattern === "chocolate-cake" ||
    s.pattern === "domino-chicken-foot" ||
    s.pattern === "hovering-hawks" ||
    s.pattern === "x-marks-the-chain" ||
    s.pattern === "whirlwind-waltz" ||
    s.pattern === "custom-block";
  // Block-setting note. Rotation-only settings never change piece counts —
  // they only change how the finished blocks are turned when the top is
  // assembled — so this is purely an assembly instruction.
  if (pattern.layouts?.includes(s.blockLayout)) {
    const corner = s.pattern === "string-block" ? s.assignments["highCorner"] ?? "I" : undefined;
    const layoutNote = layoutAssemblyNote(s.blockLayout, corner);
    if (layoutNote) notes.push(layoutNote);
  }
  if (turnMap) {
    const corner = s.assignments["highCorner"] ?? "I";
    notes.push(`Layout map (each arrow points to that block's Fabric ${corner} corner; degrees are clockwise turns from the block as drawn) — ` +
      turnMap.map((row, r) => `Row ${r + 1}: ${row.map(deg => `${TURN_CORNER[deg].arrow} ${deg}°`).join(", ")}`).join("; ") + ".");
  }

  return { fabrics: out, notes, basics: showBasics ? basics : undefined, materials, turnMap, pressPlanMap };
}

const BATTING_PRESETS: { label: string; w: number; h: number }[] = [
  { label: "Craft (36\" × 45\")", w: 36, h: 45 },
  { label: "Crib (45\" × 60\")", w: 45, h: 60 },
  { label: "Throw (60\" × 60\")", w: 60, h: 60 },
  { label: "Twin (72\" × 90\")", w: 72, h: 90 },
  { label: "Full (81\" × 96\")", w: 81, h: 96 },
  { label: "Queen (90\" × 108\")", w: 90, h: 108 },
  { label: "King (120\" × 120\")", w: 120, h: 120 },
];

export function calculateMaterials(s: PlannerState): MaterialsRequirement {
  const overhang = 4;
  const backW = s.quiltWidth + overhang * 2;
  const backH = s.quiltHeight + overhang * 2;

  const usableBackWidth = s.fabricWidth - SELVAGE_TRIM;
  const widths = Math.max(1, Math.ceil(backW / usableBackWidth));
  const backingInches = widths * backH;
  const backingYards = roundUpQuarter(backingInches / 36);

  const fits = BATTING_PRESETS.find((p) => p.w >= backW && p.h >= backH);
  const battingPreset = fits ? fits.label : "Larger than King — buy by the yard";
  const battingYards = roundUpQuarter(backH / 36);

  const stripWidthIn = 2.5;
  const perimeter = 2 * (s.quiltWidth + s.quiltHeight) + 10;
  const usableBinding = s.fabricWidth - SELVAGE_TRIM;
  const stripCount = Math.ceil(perimeter / usableBinding);
  const bindingInches = stripCount * stripWidthIn;
  const bindingYards = roundUpQuarter(bindingInches / 36);

  return {
    backing: {
      widthIn: backW,
      heightIn: backH,
      widths,
      yards: backingYards,
      overhang,
    },
    batting: {
      widthIn: backW,
      heightIn: backH,
      presetLabel: battingPreset,
      yards: battingYards,
    },
    binding: {
      perimeterIn: 2 * (s.quiltWidth + s.quiltHeight),
      stripWidthIn,
      stripCount,
      bindingLengthIn: Math.round(stripCount * usableBinding),
      yards: bindingYards,
    },
  };
}

/**
 * Returns a fabric-mix percentage map for patchwork (Simple Squares) mode,
 * based on the per-cell preview grid the user designed. Returns null if
 * patchwork mode isn't relevant (e.g. user kept the default empty grid AND
 * only one fabric is being used).
 */
function computePatchworkMix(s: PlannerState): Record<FabricKey, number> | null {
  const count = Math.max(2, Math.min(12, s.patchworkFabricCount || 0));
  if (!count || count < 2) return null;
  const palette = ALL_FABRIC_KEYS.slice(0, count);
  // Recreate the same grid shape PatchworkPreview uses - the real block
  // layout (blocks across by blocks down) given block size and border width.
  const innerW = Math.max(0, s.quiltWidth - 2 * s.borderWidth);
  const innerH = Math.max(0, s.quiltHeight - 2 * s.borderWidth);
  const safeBlock = Math.max(0.0001, s.blockSize);
  const cols = Math.max(1, Math.floor(innerW / safeBlock));
  const rows = Math.max(1, Math.floor(innerH / safeBlock));

  const counts: Partial<Record<FabricKey, number>> = {};
  let total = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r},${c}`;
      const fab =
        s.patchworkGrid[key] && palette.includes(s.patchworkGrid[key])
          ? s.patchworkGrid[key]
          : palette[(r + c) % palette.length];
      counts[fab] = (counts[fab] ?? 0) + 1;
      total += 1;
    }
  }
  if (total === 0) return null;
  const out = {} as Record<FabricKey, number>;
  for (const k of ALL_FABRIC_KEYS) out[k] = (counts[k] ?? 0) / total;
  return out;
}

function blank(fabric: FabricKey): FabricRequirement {
  return { fabric, pieces: [], strips: [], totalInches: 0, yards: 0 };
}

/**
 * Add a batch of square sub-cut pieces (w === h) to a fabric requirement.
 *
 * INVARIANT: width === height. The cutting diagram detects squares vs.
 * rectangles by comparing piece.w and piece.h, so callers MUST NOT use this
 * for rectangular pieces. Use addRails (or addRectangles) instead.
 */
function addSquares(
  req: FabricRequirement,
  label: string,
  count: number,
  cutSize: number,
  fabricWidth: number,
) {
  const { stripWidth, stripCount } = packStrips(cutSize, count, fabricWidth);
  req.pieces.push({ label, count, w: cutSize, h: cutSize });
  req.strips.push({
    stripWidth,
    count: stripCount,
    pieces: [{ w: cutSize, h: cutSize, count }],
    label,
  });
  req.totalInches += stripCount * cutSize;
}

/**
 * Pack rectangular sub-cut pieces (cutLength × cutHeight) cut from full-width
 * strips. Each fabric-width strip is cutHeight tall and yields
 * floor(usable / cutLength) pieces. We need ceil(count / perStrip) such
 * strips, contributing stripCount × cutHeight inches down the bolt.
 *
 * INVARIANT: width !== height. For square sub-cuts, use addSquares so the
 * cutting diagram and shopping list correctly label the shape.
 *
 * Used by Rail Fence (rails) and any future pattern with rectangular cuts
 * (e.g. Flying Geese, Brick, Bargello strips).
 */
function addRails(
  req: FabricRequirement,
  label: string,
  count: number,
  cutLength: number,
  cutHeight: number,
  fabricWidth: number,
) {
  if (Math.abs(cutLength - cutHeight) < 0.01) {
    // A square slipped in via addRails. Forward to addSquares so downstream
    // diagrams keep their "square" wording correct.
    addSquares(req, label, count, cutLength, fabricWidth);
    return;
  }
  const usable = fabricWidth - SELVAGE_TRIM;
  const perStrip = Math.max(1, Math.floor(usable / cutLength));
  const stripCount = Math.ceil(count / perStrip);
  req.pieces.push({ label, count, w: cutLength, h: cutHeight });
  req.strips.push({
    stripWidth: cutHeight,
    count: stripCount,
    pieces: [{ w: cutLength, h: cutHeight, count }],
    label,
  });
  req.totalInches += stripCount * cutHeight;
}

/**
 * Pieces of DIFFERENT lengths that share the same strip height come off the
 * SAME cut across the bolt — a quilter cutting a 6.5" strip gets both a 24.5"
 * border strip and a 12.5" side strip out of it (24.5 + 12.5 = 37 <= 42.5
 * usable). Counting each length in its own strip group massively overstates
 * waste, which used to make continuous framed cuts look more expensive than
 * chopping everything into little squares.
 *
 * First-fit-decreasing bin packing across the usable width; bins with the same
 * composition collapse into one strip group so the cutting diagram stays
 * readable.
 */
function addSharedStrips(
  req: FabricRequirement,
  items: { len: number; count: number; label: string }[],
  stripHeight: number,
  fabricWidth: number,
) {
  const usable = fabricWidth - SELVAGE_TRIM;
  const units: { len: number; idx: number }[] = [];
  items.forEach((it, i) => {
    for (let k = 0; k < it.count; k++) units.push({ len: it.len, idx: i });
  });
  units.sort((a, b) => b.len - a.len);
  const bins: { rem: number; counts: number[] }[] = [];
  for (const u of units) {
    let bin = bins.find((b) => b.rem >= u.len - 1e-9);
    if (!bin) {
      bin = { rem: usable, counts: items.map(() => 0) };
      bins.push(bin);
    }
    bin.rem = Math.max(0, bin.rem - u.len);
    bin.counts[u.idx]++;
  }
  for (const it of items) {
    req.pieces.push({ label: it.label, count: it.count, w: it.len, h: stripHeight });
  }
  // Collapse identical bins.
  const byShape = new Map<string, { counts: number[]; strips: number }>();
  for (const b of bins) {
    const key = b.counts.join(",");
    const ex = byShape.get(key);
    if (ex) ex.strips++;
    else byShape.set(key, { counts: [...b.counts], strips: 1 });
  }
  for (const shape of byShape.values()) {
    const parts = shape.counts
      .map((n, i) => (n > 0 ? { w: items[i].len, h: stripHeight, count: n * shape.strips } : null))
      .filter(Boolean) as { w: number; h: number; count: number }[];
    const label = shape.counts
      .map((n, i) => (n > 0 ? items[i].label : null))
      .filter(Boolean)
      .join(" + ");
    req.strips.push({ stripWidth: stripHeight, count: shape.strips, pieces: parts, label });
  }
  req.totalInches += bins.length * stripHeight;
}

/** A square or rectangular cut whose strip direction the packer may choose. */
type FlexibleCut = { label: string; detail?: string; count: number; w: number; h: number };

/**
 * Pack one fabric's cuts the way a quilter would at the cutting mat:
 *  - same-size cuts pool into one line;
 *  - a rectangle may run either way along the strip (long side along the
 *    strip, or a wider strip sub-cut at the short side);
 *  - cuts sharing a strip height come off the same strips.
 * Every orientation combination is packed with the real helpers on a scratch
 * requirement and the one using the least fabric wins; ties keep the long
 * side along the strip (narrowest strips). Totals therefore always equal what
 * addSquares / addRails / addSharedStrips report for the chosen plan.
 */
function addFlexibleCuts(req: FabricRequirement, cuts: FlexibleCut[], fabricWidth: number) {
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const pooled: { labels: string[]; details: string[]; count: number; long: number; short: number }[] = [];
  for (const cut of cuts) {
    if (cut.count <= 0) continue;
    const long = Math.max(cut.w, cut.h), short = Math.min(cut.w, cut.h);
    let entry = pooled.find(p => same(p.long, long) && same(p.short, short));
    if (!entry) { entry = { labels: [], details: [], count: 0, long, short }; pooled.push(entry); }
    entry.count += cut.count;
    if (!entry.labels.includes(cut.label)) entry.labels.push(cut.label);
    if (cut.detail) entry.details.push(cut.detail);
  }
  const rects = pooled.map((p, i) => (same(p.long, p.short) ? -1 : i)).filter(i => i >= 0);
  const apply = (target: FabricRequirement, mask: number) => {
    const groups: { height: number; items: { len: number; count: number; label: string; full: string }[] }[] = [];
    pooled.forEach((p, i) => {
      const turned = rects.indexOf(i) >= 0 && (mask >> rects.indexOf(i)) & 1;
      const len = turned ? p.short : p.long, height = turned ? p.long : p.short;
      const label = p.labels.join(" + ");
      const full = p.details.length ? `${label}||${p.details.join("; ")}` : label;
      let group = groups.find(g => same(g.height, height));
      if (!group) { group = { height, items: [] }; groups.push(group); }
      group.items.push({ len, count: p.count, label, full });
    });
    for (const g of groups) {
      if (g.items.length === 1) addRails(target, g.items[0].full, g.items[0].count, g.items[0].len, g.height, fabricWidth);
      else {
        // Strip captions join labels with " + ", so details ride on the piece lines only.
        const start = target.pieces.length;
        addSharedStrips(target, g.items.map(({ len, count, label }) => ({ len, count, label })), g.height, fabricWidth);
        g.items.forEach((item, i) => { target.pieces[start + i].label = item.full; });
      }
    }
  };
  let bestMask = 0, bestInches = Infinity;
  for (let mask = 0; mask < 1 << rects.length; mask++) {
    const scratch: FabricRequirement = { fabric: req.fabric, pieces: [], strips: [], totalInches: 0, yards: 0 };
    apply(scratch, mask);
    if (scratch.totalInches < bestInches - 1e-9) { bestInches = scratch.totalInches; bestMask = mask; }
  }
  apply(req, bestMask);
}

/**
 * Route grid-optimizer output (see grid-optimizer.ts) through addSquares /
 * addRails. `multiplier` is usually the block count. Rectangles are cut with
 * the long side along the strip so strips stay as narrow as possible, and
 * every piece sharing a strip height is co-cut from the same strips.
 */
export function addOptimizedGridPieces(
  reqs: Record<FabricKey, FabricRequirement>,
  pieces: GridPiece[],
  multiplier: number,
  fabricWidth: number,
  labelFor: (p: GridPiece) => string,
) {
  const groups = new Map<
    string,
    { fabric: FabricKey; h: number; items: { len: number; count: number; label: string }[] }
  >();
  for (const p of pieces) {
    const count = p.count * multiplier;
    if (count <= 0) continue;
    const key = `${p.fabric}|${round2(p.cutH)}`;
    const g = groups.get(key) ?? { fabric: p.fabric, h: p.cutH, items: [] };
    g.items.push({ len: p.cutW, count, label: labelFor(p) });
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    const total = g.items.reduce((n, it) => n + it.count, 0);
    if (g.items.length === 1 || total > 4000) {
      for (const it of g.items) {
        if (Math.abs(it.len - g.h) < 0.01)
          addSquares(reqs[g.fabric], it.label, it.count, it.len, fabricWidth);
        else addRails(reqs[g.fabric], it.label, it.count, it.len, g.h, fabricWidth);
      }
      continue;
    }
    addSharedStrips(reqs[g.fabric], g.items, g.h, fabricWidth);
  }
}

// ============================================================================
// PRECUT (jelly roll) PLANNER — pilot for Rail Fence only.
//
// This is a SEPARATE code path from calculateYardage(). It runs alongside the
// yardage calculator: yardage handles border/sashing/backing/batting/binding,
// while this function tells the user how many jelly-roll strips they need
// for the rail blocks themselves.
//
// Jelly roll strip = 2.5" × ~42" usable (industry standard). Each strip yields
// floor(42 / railCutLength) rails. Rail Fence at 6" finished blocks gives
// railCutLength = 6.5", railsPerStrip = floor(42/6.5) = 6.
// ============================================================================

/** Usable length of a single jelly-roll strip after trimming the bound short
 *  edge. Industry standard is 44" raw width; we conservatively assume 42"
 *  usable to match real-world precuts. */
export const JELLY_ROLL_USABLE_LENGTH = 42;
/** Standard jelly-roll strip width. */
export const JELLY_ROLL_STRIP_WIDTH = 2.5;

export interface PrecutFabricLine {
  fabric: FabricKey;
  /** Block-fabric roles this letter is used for (e.g. ["Top rail", "Middle rail"]). */
  roles: string[];
  /** Number of finished pieces (rails) needed across the whole quilt. */
  piecesNeeded: number;
  /** How many of THIS fabric's jelly-roll strips are needed. */
  stripsNeeded: number;
  /** How many finished pieces fit per strip. */
  piecesPerStrip: number;
  /** Cut length of each piece, inches. */
  cutLengthIn: number;
  /** Cut height of each piece, inches (matches strip width for jelly rolls). */
  cutHeightIn: number;
}

export interface PrecutPlan {
  /** Pattern the plan was built for. */
  pattern: "rail-fence";
  /** Block-fabric requirements grouped by fabric letter. */
  fabrics: PrecutFabricLine[];
  /** Total jelly-roll strips consumed across all block fabrics. */
  totalStripsNeeded: number;
  /** How many strips the user said are in their jelly roll. */
  stripsAvailable: number;
  /** True if totalStripsNeeded <= stripsAvailable. */
  feasible: boolean;
  /** Human-readable feasibility / next-step note. */
  feasibilityMessage: string;
  /** Cutting/sewing notes for the precut path. */
  notes: string[];
}

/**
 * Returns null when the planner isn't in precut mode (or pattern isn't
 * supported yet). Callers should fall through to the yardage flow.
 */
export function computePrecutPlan(s: PlannerState): PrecutPlan | null {
  if (s.fabricSource !== "jelly-roll") return null;
  if (s.pattern !== "rail-fence") return null;

  // Rail Fence at jelly-roll: block size is locked to 6" finished (3 strips
  // × 2" finished). If for any reason the stored block size differs, we
  // honor 6" here so the math stays self-consistent.
  const blockSize = 6;
  const railCutLength = blockSize + SEAM; // 6.5"
  const railCutHeight = JELLY_ROLL_STRIP_WIDTH; // 2.5" — already includes seam
  const railsPerStrip = Math.max(
    1,
    Math.floor(JELLY_ROLL_USABLE_LENGTH / railCutLength),
  );

  const innerW = s.quiltWidth - 2 * s.borderWidth;
  const innerH = s.quiltHeight - 2 * s.borderWidth;
  const blocksAcross = Math.max(1, Math.floor(innerW / blockSize));
  const blocksDown = Math.max(1, Math.floor(innerH / blockSize));
  const blockCount = blocksAcross * blocksDown;

  const r1 = (s.assignments["rail1"] ?? "A") as FabricKey;
  const r2 = (s.assignments["rail2"] ?? "B") as FabricKey;
  const r3 = (s.assignments["rail3"] ?? "C") as FabricKey;
  const roleByRail: Record<string, string> = {
    rail1: "Top rail",
    rail2: "Middle rail",
    rail3: "Bottom rail",
  };
  const rolesByFabric: Partial<Record<FabricKey, string[]>> = {};
  const piecesByFabric: Partial<Record<FabricKey, number>> = {};
  for (const [slot, fab] of [["rail1", r1], ["rail2", r2], ["rail3", r3]] as const) {
    rolesByFabric[fab] = [...(rolesByFabric[fab] ?? []), roleByRail[slot]];
    piecesByFabric[fab] = (piecesByFabric[fab] ?? 0) + blockCount;
  }

  const fabrics: PrecutFabricLine[] = ALL_FABRIC_KEYS
    .filter((f) => (piecesByFabric[f] ?? 0) > 0)
    .map((f) => {
      const piecesNeeded = piecesByFabric[f]!;
      const stripsNeeded = Math.ceil(piecesNeeded / railsPerStrip);
      return {
        fabric: f,
        roles: rolesByFabric[f]!,
        piecesNeeded,
        stripsNeeded,
        piecesPerStrip: railsPerStrip,
        cutLengthIn: railCutLength,
        cutHeightIn: railCutHeight,
      };
    });

  const totalStripsNeeded = fabrics.reduce((sum, l) => sum + l.stripsNeeded, 0);
  const stripsAvailable = Math.max(1, s.jellyRollStripCount || 40);
  const feasible = totalStripsNeeded <= stripsAvailable;
  const feasibilityMessage = feasible
    ? `One jelly roll is plenty — you'll use ${totalStripsNeeded} of its ${stripsAvailable} strips for the blocks (${stripsAvailable - totalStripsNeeded} strips left over).`
    : `One jelly roll isn't enough — you need ${totalStripsNeeded} strips but only have ${stripsAvailable}. Either buy a second jelly roll, or reduce the quilt size on Step 2 until the strip count fits.`;

  const notes: string[] = [
    `Quilt grid: ${blocksAcross} × ${blocksDown} = ${blockCount} Rail Fence blocks at 6" finished (block size is locked at 6" in jelly-roll mode because each block stacks 3 of your 2.5" strips into a 6" square).`,
    `Each block uses 3 rails — one of Fabric ${r1} on top, one of Fabric ${r2} in the middle, one of Fabric ${r3} on the bottom.`,
    `From each 2.5" × ~42" jelly-roll strip you'll sub-cut ${railsPerStrip} rails at ${railCutLength.toFixed(2)}" long (finished 6" × 2"). Leftover at the end of each strip: ${(JELLY_ROLL_USABLE_LENGTH - railsPerStrip * railCutLength).toFixed(2)}".`,
    `Across all ${blockCount} blocks you need ${blockCount} rails of each role. After grouping by fabric letter, that totals ${totalStripsNeeded} jelly-roll strips for the blocks.`,
    `Sewing: place the top rail and middle rail right sides together along one long edge, sew with a 1/4" seam, unfold and press toward the middle. Repeat for the bottom rail. Rotate every other block 90° when laying out the quilt for the classic woven look.`,
  ];

  return {
    pattern: "rail-fence",
    fabrics,
    totalStripsNeeded,
    stripsAvailable,
    feasible,
    feasibilityMessage,
    notes,
  };
}


// ============================================================================
// FAT QUARTER PLANNER — pilot for Simple Squares only.
//
// Returns null when the planner isn't in fat-quarter mode (or the pattern
// isn't supported). The card on ResultsPage tells the user how many fat
// quarters of each fabric they need and how many squares they'll yield.
// ============================================================================

export interface FatQuarterFabricLine {
  fabric: FabricKey;
  /** Total finished squares needed of this fabric, across the whole quilt. */
  squaresNeeded: number;
  /** How many fat quarters of THIS fabric are needed. */
  fqNeeded: number;
  /** How many squares fit per fat quarter at the chosen trim margin. */
  squaresPerFq: number;
}

export interface FatQuarterPlan {
  pattern: "simple-squares";
  /** Cut size of each square (finished + 0.5" seam). */
  squareCutSizeIn: number;
  /** Raw FQ size as entered by the user. */
  rawWidthIn: number;
  rawHeightIn: number;
  /** Trim margin per side. */
  trimMarginIn: number;
  /** Usable dimensions after subtracting 2× trim margin. */
  usableWidthIn: number;
  usableHeightIn: number;
  /** Max squares cuttable from one FQ at the chosen square size. */
  squaresPerFq: number;
  /** Grid breakdown: how many squares across / down per FQ. */
  squaresAcross: number;
  squaresDown: number;
  fabrics: FatQuarterFabricLine[];
  totalFqNeeded: number;
  fqAvailable: number;
  feasible: boolean;
  feasibilityMessage: string;
  notes: string[];
}

export function computeFatQuarterPlan(s: PlannerState): FatQuarterPlan | null {
  if (s.fabricSource !== "fat-quarter") return null;
  if (s.pattern !== "simple-squares") return null;

  const cut = s.blockSize + SEAM;
  const trim = Math.max(0, s.fatQuarterTrimMargin ?? 0.5);
  const usableW = Math.max(0, (s.fatQuarterWidth || 18) - 2 * trim);
  const usableH = Math.max(0, (s.fatQuarterHeight || 21) - 2 * trim);
  // Try both FQ orientations and pick the one that yields more squares.
  const grid1 = { across: Math.floor(usableW / cut), down: Math.floor(usableH / cut) };
  const grid2 = { across: Math.floor(usableH / cut), down: Math.floor(usableW / cut) };
  const yield1 = grid1.across * grid1.down;
  const yield2 = grid2.across * grid2.down;
  const best = yield2 > yield1 ? grid2 : grid1;
  const squaresPerFq = Math.max(0, best.across * best.down);

  const sashWidth = Math.max(0, s.sashingWidth || 0);
  const sashAdd = sashWidth;
  const innerW = s.quiltWidth - 2 * s.borderWidth;
  const innerH = s.quiltHeight - 2 * s.borderWidth;
  const blocksAcross = Math.max(1, Math.floor((innerW + sashAdd) / (s.blockSize + sashAdd)));
  const blocksDown = Math.max(1, Math.floor((innerH + sashAdd) / (s.blockSize + sashAdd)));
  const blockCount = blocksAcross * blocksDown;

  // Per-fabric square allocation: mirrors the simple-squares yardage path.
  const mix = computePatchworkMix(s);
  const squaresByFabric: Partial<Record<FabricKey, number>> = {};
  if (mix) {
    for (const fab of ALL_FABRIC_KEYS) {
      const pct = mix[fab];
      if (!pct || pct <= 0) continue;
      squaresByFabric[fab] = Math.ceil(blockCount * pct);
    }
  } else {
    const squareFab = (s.assignments["squares"] ?? "A") as FabricKey;
    squaresByFabric[squareFab] = blockCount;
  }

  const fabrics: FatQuarterFabricLine[] = ALL_FABRIC_KEYS
    .filter((f) => (squaresByFabric[f] ?? 0) > 0)
    .map((f) => {
      const squaresNeeded = squaresByFabric[f]!;
      const fqNeeded = squaresPerFq > 0 ? Math.ceil(squaresNeeded / squaresPerFq) : Infinity;
      return { fabric: f, squaresNeeded, fqNeeded, squaresPerFq };
    });

  const totalFqNeeded = fabrics.reduce((sum, l) => sum + (isFinite(l.fqNeeded) ? l.fqNeeded : 0), 0);
  const fqAvailable = Math.max(1, s.fatQuarterCount || 20);
  const feasible = squaresPerFq > 0 && totalFqNeeded <= fqAvailable;
  const feasibilityMessage = squaresPerFq <= 0
    ? `Your block size (${s.blockSize}") is too big for a ${s.fatQuarterWidth}" × ${s.fatQuarterHeight}" fat quarter after trimming ${trim}" off each side. Try a smaller block size, a smaller trim margin, or larger fat quarters.`
    : feasible
      ? `Your bundle is plenty — you'll use ${totalFqNeeded} of your ${fqAvailable} fat quarters for the blocks (${fqAvailable - totalFqNeeded} left over).`
      : `Your bundle isn't enough — you need ${totalFqNeeded} fat quarters but only have ${fqAvailable}. Either buy more, reduce the quilt size, or pick a smaller block size to fit more squares per FQ.`;

  const notes: string[] = [
    `Quilt grid: ${blocksAcross} × ${blocksDown} = ${blockCount} squares at ${s.blockSize}" finished.`,
    `From each ${s.fatQuarterWidth}" × ${s.fatQuarterHeight}" fat quarter, trim ${trim}" off all 4 sides for a clean ${usableW.toFixed(2)}" × ${usableH.toFixed(2)}" usable rectangle, then sub-cut a ${best.across} × ${best.down} grid of ${cut}" squares = ${squaresPerFq} squares per FQ.`,
    `Cutting tip: lay your fat quarter flat, square up one corner with your ruler, then make parallel cuts every ${cut}" until you've got your row of squares.`,
    `Backing, batting, binding, sashing, and any border are still bought as regular yardage — see those sections below.`,
  ];

  return {
    pattern: "simple-squares",
    squareCutSizeIn: cut,
    rawWidthIn: s.fatQuarterWidth || 18,
    rawHeightIn: s.fatQuarterHeight || 21,
    trimMarginIn: trim,
    usableWidthIn: usableW,
    usableHeightIn: usableH,
    squaresPerFq,
    squaresAcross: best.across,
    squaresDown: best.down,
    fabrics,
    totalFqNeeded,
    fqAvailable,
    feasible,
    feasibilityMessage,
    notes,
  };
}



