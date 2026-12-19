import { ALL_FABRIC_KEYS } from "./planner-store";
import type { PatternId, FabricKey, BlockLayout } from "./planner-store";

export interface PatternSection {
  id: string;
  label: string;
  defaultFabric: FabricKey;
  hint?: string;
}

/** Skill level shown in the pattern picker filter. */
export type PatternSkill = "beginner" | "confident" | "intermediate" | "advanced";

/** Piecing techniques a block requires — drives the technique filter. */
export type TechniqueTag =
  | "squares"
  | "hst"
  | "qst"
  | "geese"
  | "flip"
  | "sis"
  | "onpoint"
  | "strips"
  | "foundation";

/** Classic block family a pattern belongs to — drives the family filter. */
export type BlockFamily =
  | "star"
  | "ninepatch"
  | "chain"
  | "pinwheel"
  | "cross"
  | "diamond"
  | "logcabin"
  | "onepatch"
  | "geometric";

/** Precut a pattern is especially friendly to (also drives the tile badge). */
export type PrecutTag = "jelly-roll" | "fat-quarter";

/** Filterable metadata, kept in one table (PATTERN_META) so it's easy to audit. */
export interface PatternMeta {
  skill: PatternSkill;
  /** Distinct default block fabrics across the entire pattern, excluding sashing & border. */
  fabricCount: number;
  techniques: TechniqueTag[];
  precut?: PrecutTag;
}

interface PatternDefBase {
  id: PatternId;
  name: string;
  sections: PatternSection[];
  hasMath: boolean;
  intro: string;
  /** Pattern opts into the reusable "alternate blocks" toggle on Step 2
   *  (swap Fabric A ↔ Fabric B on every other block for a checkerboard).
   *  Only 2-fabric block patterns should enable this. */
  supportsAlternate?: boolean;
  /** Block-rotation settings this pattern offers on Step 2, beyond the
   *  default straight set. Rotation only — piece counts never change.
   *  Deliberately omitted for patterns whose secondary design depends on a
   *  fixed intrinsic tiling (Rail Fence, Jacob's Ladder, Broken Dishes,
   *  Irish Chain, Checkerboard, Fancy Stripe, Streak of Lightning, Four X's,
   *  Tulip Lady Fingers, Four Queens) and for patterns that already expose
   *  the A/B alternate-blocks toggle — a second layout control there would
   *  fight the look the block was designed for. */
  layouts?: BlockLayout[];
}

export interface PatternDef extends PatternDefBase, PatternMeta {
  /** Block families from PATTERN_FAMILIES; every browsable pattern has at least one. */
  families: BlockFamily[];
}

const borderSection: PatternSection = {
  id: "border",
  label: "Border",
  defaultFabric: "C",
  hint: "The frame around the whole quilt.",
};

const BASE_PATTERNS: PatternDefBase[] = [
  {
    id: "farmers-daughter", name: "Farmer's Daughter", hasMath: true,
    layouts: ["straight"],
    intro: "A traditional five-patch star: four star points made from one rectangle with flip corners, a strip-pieced nine-patch centre and four corner squares, sewn in three straight-seam rows with no templates or Y-seams. Nearly every piece is cut from one strip width. Set edge to edge, the corner squares join into larger squares and neighbouring star points join into long hexagons that link the blocks into a lattice. Symmetric every way, so it is straight set only. Three adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "background", label: "Background", defaultFabric: "D", hint: "The centre square, the four squares beside the cross and the two small triangles on the inner corners of each star point." },
      { id: "points", label: "Star points", defaultFabric: "E", hint: "The four side bars in the middle of each block edge: wide on the outside, narrowing toward the centre." },
      { id: "accent", label: "Corners & cross", defaultFabric: "B", hint: "The four outer corner squares and the four squares that make a cross around the centre." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "A", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "C" },
    ],
  },
  {
    id: "string-block", name: "String", hasMath: true,
    layouts: ["straight", "diamonds", "diamonds-reversed", "chevron-rows", "chevron-columns", "crossroads", "concentric-diamonds"],
    intro: "A modern string block: seven parallel strips and two corner triangles sewn on the diagonal, with one wide band down the centre. Foundation pieced for exact strip widths and stable bias edges, then turned to make diamonds, chevrons, crossroads or one big barn-raising diamond. Nine adjustable fabrics (give several the same fabric for a colour wash); optional sashing and border.",
    sections: [
      { id: "lowCorner", label: "Bottom corner", defaultFabric: "A", hint: "The triangle in the bottom-left corner." },
      { id: "lowStrip2", label: "Bottom strip 2", defaultFabric: "B", hint: "The narrow strip next to the bottom corner." },
      { id: "lowStrip1", label: "Bottom strip 1", defaultFabric: "C", hint: "The narrow strip between strip 2 and the wide band." },
      { id: "wideBand", label: "Wide band", defaultFabric: "D", hint: "The wide band along the centre diagonal, twice as wide as a strip." },
      { id: "highStrip1", label: "Top strip 1", defaultFabric: "E", hint: "The narrow strip on the other side of the centre diagonal." },
      { id: "highStrip2", label: "Top strip 2", defaultFabric: "F", hint: "The second narrow strip above the centre diagonal." },
      { id: "highStrip3", label: "Top strip 3", defaultFabric: "G", hint: "The third narrow strip above the centre diagonal." },
      { id: "highStrip4", label: "Top strip 4", defaultFabric: "H", hint: "The narrow strip next to the top corner." },
      { id: "highCorner", label: "Top corner", defaultFabric: "I", hint: "The triangle in the top-right corner." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "J", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "K" },
    ],
  },
  {
    id: "georgia", name: "Georgia", hasMath: true,
    layouts: ["straight"],
    intro: "A classic five-patch: a bold centre square ringed by background squares, with four triangle squares pointing in from the corners and a strong square at the middle of each side. Each background corner sits in a chevron. Built the experienced quilter's way: 21 squares and four two-at-a-time half-square triangles, sewn in five straight-seam rows with no templates or Y-seams. Set edge to edge, the corners join into larger squares framed by the chevron fabric. Symmetric every way, so it is straight set only. Three adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "background", label: "Background", defaultFabric: "A", hint: "The four corner squares and the four squares that ring the centre." },
      { id: "chevrons", label: "Chevrons & centre", defaultFabric: "B", hint: "The centre square, the eight squares beside the corners and the outer half of each triangle square. Together they frame each corner in a chevron." },
      { id: "points", label: "Points", defaultFabric: "C", hint: "The square in the middle of each side and the inner half of each triangle square, which points at the centre." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "rattan-diamonds", name: "Rattan Diamonds", hasMath: true,
    layouts: ["straight"],
    intro: "Four small diamonds spin around a large on-point centre diamond, woven through with a bold band and framed by solid corner triangles. Built the experienced quilter's way as a nine-patch: eight three-triangle units (one half-square triangle sewn to two quarter-square triangles) around a solid centre square, so the centre and corners stay whole and every unit edge is on the straight grain. Three straight-seam rows, no templates or Y-seams. Set edge to edge, the corners join into on-point squares. Looks the same at every quarter turn, so it is straight set only. Four adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "centre", label: "Centre diamond", defaultFabric: "A", hint: "The large on-point diamond in the middle of the block." },
      { id: "diamonds", label: "Rattan diamonds", defaultFabric: "B", hint: "The four small diamonds that circle the centre like a pinwheel, each tip touching the block edge." },
      { id: "corners", label: "Corners", defaultFabric: "C", hint: "The large triangle in each block corner. Four blocks meet to form an on-point square." },
      { id: "weave", label: "Weave band", defaultFabric: "D", hint: "The band that weaves between the diamonds and around the centre." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "kisses-and-rings", name: "Kisses and Rings", hasMath: true,
    layouts: ["straight"],
    intro: "A bold centre X of 'kisses' framed by diagonal 'rings' in every corner. Built the experienced quilter's way as a nine-patch of units: large half-square triangles with stitch-and-flip corners, edge squares with flipped corners, and a solid centre square, so the ring bands and background stay unbroken. Three straight-seam rows, no templates or Y-seams. Set edge to edge, the corners join into on-point rings. Symmetric every way, so it is straight set only. Three adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "ring", label: "Rings", defaultFabric: "A", hint: "The diagonal band across each corner; four blocks meet to make an on-point ring." },
      { id: "background", label: "Background", defaultFabric: "B", hint: "The field around the X, including the tiny triangle at each outer corner." },
      { id: "kiss", label: "Kisses (centre X)", defaultFabric: "C", hint: "The bold X in the middle of the block: a centre square with triangle points." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "pinwheel-garden", name: "Pinwheel Garden", hasMath: true,
    layouts: ["straight"],
    intro: "A spinning pinwheel centre ringed by four flying geese that point inward, with a turning triangle in every corner. Built the experienced quilter's way on a 4×4 layout: eight two-at-a-time half-square triangles and one no-waste set of four flying geese per block, sewn as three straight-seam rows with no templates or Y-seams. Set edge to edge, the corner triangles meet as secondary pinwheels and the geese meet as on-point squares. Quarter-turn symmetric, so it is straight set only. Four adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "background", label: "Background", defaultFabric: "A", hint: "Half of every corner and pinwheel triangle unit, plus the sky triangles beside each flying goose." },
      { id: "pinwheel", label: "Centre pinwheel", defaultFabric: "B", hint: "Four blades spinning around the block centre." },
      { id: "geese", label: "Flying geese", defaultFabric: "C", hint: "Four large triangles, one on each side, pointing at the centre." },
      { id: "corners", label: "Corner triangles", defaultFabric: "D", hint: "One triangle in each corner; four blocks meet to make a secondary pinwheel." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "stepping-cubes", name: "Stepping Cubes", hasMath: true,
    layouts: ["straight", "alternating"],
    intro: "A 6×6 block of stacked, stepping cubes: an accent diamond on the centre line under a dark chevron, dark side columns below and accent triangles in all four corners, on a two-tone light and field ground. Built the experienced quilter's way — continuous field squares, bar and rectangle wherever same-fabric units sit together, plus 12 two-at-a-time half-square triangles — and joined in four straight-seam sections with no templates or Y-seams. Mirror symmetric left to right, so the alternating turn gives a second quilt layout from identical blocks. Four adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "accent", label: "Accent / cube tops", defaultFabric: "A", hint: "Eight HST halves: the centre diamond and the four outer corner triangles." },
      { id: "light", label: "Light", defaultFabric: "B", hint: "Four single squares and eight HST halves across rows 1 and 4." },
      { id: "field", label: "Field / background", defaultFabric: "C", hint: "Two large squares beside the centre and one continuous bottom rectangle." },
      { id: "dark", label: "Dark", defaultFabric: "D", hint: "The top chevron bar, two side squares and eight HST halves." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "diamond-weave", name: "Lantern Weave", hasMath: true,
    layouts: ["straight", "alternating"],
    intro: "A dynamic 6×6 block showcasing two woven diagonal ribbons that interlock across the center, flanked by crisp accent chevrons on all four edges. Composed of 8 whole squares and 28 two-at-a-time half-square triangles, sewn in 6 straight-seam rows with no templates or Y-seams. 180° rotational symmetry gives striking secondary woven networks across straight and alternating quilt layouts. Four adjustable block fabrics; optional sashing and border.",
    sections: [
      { id: "background", label: "Background framing triangles", defaultFabric: "A", hint: "The background halves of 24 HSTs framing both ribbons and the edge chevrons." },
      { id: "primaryRibbon", label: "Top diagonal woven ribbon", defaultFabric: "B", hint: "Four whole squares and twelve HST halves running top-left to bottom-right." },
      { id: "secondaryRibbon", label: "Under diagonal woven ribbon", defaultFabric: "C", hint: "Four whole squares and twelve HST halves running top-right to bottom-left." },
      { id: "accentPoints", label: "Edge accent chevrons", defaultFabric: "D", hint: "Eight HST halves forming one chevron at the middle of each block edge." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "twinkle-lattice", name: "Twinkle Lattice", hasMath: true,
    layouts: ["straight"],
    intro: "A sparkling 4×4 block made entirely of half-square triangles: a lattice frame and ring surround an on-point centre diamond, with accent triangles twinkling in the four outer corners. Sixteen two-at-a-time HSTs, sewn as four identical 2×2 quadrants turned into place — straight seams only, no templates or Y-seams. Four adjustable fabrics; optional sashing and border.",
    sections: [
      { id: "cornerAccents", label: "Corner accent triangles", defaultFabric: "A", hint: "Four triangles at the block's outer corners." },
      { id: "latticeFrame", label: "Lattice frame", defaultFabric: "B", hint: "Twelve triangles: four in the corner units facing in, eight along the edges facing out." },
      { id: "latticeRing", label: "Lattice ring", defaultFabric: "C", hint: "Twelve triangles: eight along the edges facing in, four framing the centre diamond." },
      { id: "twinkleCenter", label: "Twinkle centre diamond", defaultFabric: "D", hint: "Four triangles meeting at the block centre to form an on-point diamond." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "wyoming-valley", name: "Wyoming Valley", hasMath: true,
    layouts: ["straight", "alternating"],
    intro: "A bold 6×6 star: four coral-style chevrons point into a framed centre pinwheel, with dark star frames and corner accents set on a plain background. Four whole corner squares and 32 two-at-a-time half-square triangles, sewn as a nine-patch of 2×2 units (or row by row) with straight seams only — no templates or Y-seams. Four adjustable fabrics; optional sashing and border.",
    sections: [
      { id: "background", label: "Background plain corners & star ground", defaultFabric: "A", hint: "Four whole corner squares and the background halves of 22 HSTs." },
      { id: "darkStar", label: "Dark star frame & corner accents", defaultFabric: "B", hint: "Twelve corner-unit triangles and four centre pinwheel triangles." },
      { id: "starPoints", label: "Primary star chevrons", defaultFabric: "C", hint: "The sixteen triangles forming the four outward chevrons." },
      { id: "innerAccent", label: "Inner accent star & centre pinwheel", defaultFabric: "D", hint: "Eight inner chevron triangles and two centre pinwheel triangles." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "practical-orchard", name: "The Practical Orchard", hasMath: true,
    intro: "A two-fabric nine-patch: four Fabric A corner squares, four Fabric B edge squares and one hourglass (quarter-square triangle) centre with Fabric A triangles left and right and Fabric B triangles top and bottom. Sewn in three straight-seam rows with no templates or Y-seams. One starter pair makes two hourglass centres. Optional sashing and border.",
    sections: [
      { id: "corners", label: "Corner squares & hourglass side triangles", defaultFabric: "A", hint: "Four whole corner squares and the left and right triangles of the centre hourglass." },
      { id: "edges", label: "Edge squares & hourglass top/bottom triangles", defaultFabric: "B", hint: "Four whole edge squares (top, bottom, left, right) and the top and bottom triangles of the centre hourglass." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "C", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "double-nine-patch", name: "Double Nine Patch", hasMath: true,
    intro: "A 9×9 block set as a 3×3 layout: four small nine-patches in the corners, a small nine-patch in the centre and four whole setting squares between them. The centre nine-patch uses its own two fabrics so it stands apart from the four corner nine-patches. Five adjustable fabrics, squares only, straight seams that nest; optional sashing and border.",
    sections: [
      { id: "solid", label: "Large setting squares", defaultFabric: "A", hint: "Four whole squares between the nine-patches (one on each side of the centre)." },
      { id: "cornerPrimary", label: "Corner nine-patches: corners & centres", defaultFabric: "B", hint: "Five small squares in each of the four outer nine-patches (20 per block)." },
      { id: "cornerSecondary", label: "Corner nine-patches: edge squares", defaultFabric: "C", hint: "Four small squares in each of the four outer nine-patches (16 per block)." },
      { id: "centerPrimary", label: "Centre nine-patch: corners & centre", defaultFabric: "D", hint: "Five small squares in the middle nine-patch." },
      { id: "centerSecondary", label: "Centre nine-patch: edge squares", defaultFabric: "E", hint: "Four small squares in the middle nine-patch." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "F", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "union-square", name: "Union Square", hasMath: true,
    layouts: ["straight"],
    intro: "A striking traditional block drafted on a 6×6 grid: a central framed square surrounded by four quarter-square hourglass units and four corner four-patches. Four adjustable fabrics create a luminous diamond star framing the centre, flanked by outward-pointing edge triangles and corner accents. Pieced with straight seams, zero templates, and zero Y-seams; optional sashing and border.",
    sections: [
      { id: "background", defaultFabric: "A", label: "Background squares & triangles", hint: "Four inner corner squares, eight corner HST halves, and eight side QST triangles." },
      { id: "main", defaultFabric: "B", label: "Centre square & corner accents", hint: "One large centre square, four outer corner squares, and eight corner HST halves." },
      { id: "accent", defaultFabric: "C", label: "Diamond star points", hint: "Four inward-pointing QST triangles framing the centre square." },
      { id: "outer", defaultFabric: "D", label: "Outer edge triangles", hint: "Four outward-pointing QST triangles along the block perimeter." },
      { id: "sashing", defaultFabric: "E", label: "Sashing between blocks", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "flying-dutchman", name: "Flying Dutchman", hasMath: true,
    layouts: ["alternating"],
    intro: "A 4×4 whirlwind block with four background squares, eight outward-flying wings, and a four-triangle spinning centre star. Pieced entirely from whole squares and two-at-a-time Half Square Triangles with straight seams and zero templates. Three adjustable fabrics; optional sashing and border.",
    sections: [
      { id: "background", label: "Background squares & outer triangle halves", defaultFabric: "A", hint: "Four whole squares and one half of the eight outer HST units." },
      { id: "main", label: "Flying wing & centre dark triangles", defaultFabric: "B", hint: "Eight outer wing triangle halves and four inner star triangle halves." },
      { id: "accent", label: "Spinning centre star triangles", defaultFabric: "C", hint: "Four central triangle halves forming the spinning pinwheel star." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "grecian-square", name: "Grecian Square", hasMath: true,
    intro: "A classic nine-patch: four half-square-triangle corners and four two-bar side units frame one whole centre square. Four adjustable fabrics; straight seams, no templates or Y-seams. Optional sashing and border.",
    sections: [
      { id: "dark", label: "Dark triangles & outer bars", defaultFabric: "A", hint: "Four corner HST halves facing the centre and four outer side bars." },
      { id: "corners", label: "Outer corner triangles", defaultFabric: "D", hint: "Four HST halves at the block's outside corners." },
      { id: "light", label: "Inner bars", defaultFabric: "C", hint: "Four bars touching the centre square." },
      { id: "centre", label: "Centre square", defaultFabric: "B", hint: "One whole centre square." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E" },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "pinwheel-parlor", name: "Pinwheel Parlor", hasMath: true,
    intro: "A four-fabric pinwheel spins at the centre of a ring of twelve on-point diamonds, framed by bold corner squares, half-square triangles and outer edge bars. Drafted on a 6 × 6 quilter's grid (2 × 2 corner units, a 2 × 2 pinwheel centre and 2 × 1 edge units with half-unit outer and inner bars) and sewn as nine straight-seam units in three rows. Seven adjustable fabrics; no Y-seams. Optional sashing and border.",
    sections: [
      { id: "dark", label: "Corner squares & pinwheel blades", defaultFabric: "A", hint: "Four outer corner squares and four centre pinwheel triangles." },
      { id: "background", label: "Background triangles, bars & edge diamonds", defaultFabric: "B", hint: "Eight HST halves, four inner bars and eight on-point edge diamonds." },
      { id: "sky", label: "Sky triangles", defaultFabric: "C", hint: "Eight HST halves beside the corner squares and four centre triangles." },
      { id: "accent", label: "Corner-diamond triangles & pinwheel blades", defaultFabric: "D", hint: "Sixteen triangles around the four corner diamonds and four centre pinwheel triangles." },
      { id: "coral", label: "Edge-diamond triangles", defaultFabric: "E", hint: "Thirty-two triangles around the eight edge diamonds; separate from the corner-diamond triangles." },
      { id: "frame", label: "Outer edge bars", defaultFabric: "F", hint: "Four continuous bars on the outside edges." },
      { id: "pale", label: "Corner diamonds & centre triangles", defaultFabric: "G", hint: "Four on-point corner diamonds and four centre triangles." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "H" },
      { ...borderSection, defaultFabric: "I" },
    ],
  },
  {
    id: "dakota-gold", name: "Dakota Gold", hasMath: true,
    intro: "A 5×5 block with a continuous three-bar cross, four plain inner squares and twelve half-square triangles in three exact reference pairings. Five independently adjustable fabrics preserve the dark, teal, pale and light-square placements. Piece four corner units, join them to the vertical bars, then add the full-width centre bar with straight seams. Optional sashing and border; no Y-seams or templates.",
    sections: [
      { id: "cross", label: "Continuous cross bars", defaultFabric: "B", hint: "Two 1×2 vertical bars and one full-width 5×1 centre bar; do not sub-cut them into squares." },
      { id: "dark", label: "Dark HST triangles", defaultFabric: "A", hint: "Eight triangle halves: four paired with pale and four paired with teal." },
      { id: "teal", label: "Teal HST triangles", defaultFabric: "C", hint: "Eight triangle halves: four paired with dark and four paired with pale." },
      { id: "pale", label: "Pale HST triangles", defaultFabric: "D", hint: "Eight triangle halves: four paired with dark and four paired with teal." },
      { id: "squares", label: "Four plain inner squares", defaultFabric: "E", hint: "One whole square at the inner corner of each 2×2 corner unit." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "F", hint: "Optional; set to zero for the edge-to-edge multi-block reference layout." },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "sawtooth", name: "Sawtooth", hasMath: true,
    intro: "A 3×3 block with four inward-facing half-square-triangle corners and five square-in-a-square cells. Four independently adjustable fabrics preserve the different corner placements around each diamond. Sew nine cells in three rows with straight seams; optional sashing and border.",
    sections: [
      { id: "outer", label: "Outer corners & gold-role triangles", defaultFabric: "A", hint: "Four outer HST halves and twelve on-point setting triangles." },
      { id: "inward", label: "Inward corner triangles", defaultFabric: "B", hint: "Four HST halves pointing toward the block centre." },
      { id: "diamonds", label: "Five centre diamonds", defaultFabric: "C", hint: "One whole on-point centre square in each of the five square-in-a-square cells." },
      { id: "light", label: "Light setting triangles", defaultFabric: "D", hint: "Eight individually placed triangles around the five diamonds." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "hovering-hawks", name: "Hovering Hawks", hasMath: true,
    layouts: ["alternating"],
    intro: "A 4×4 block with six background squares and ten half-square triangles: six hawk/background units and four accent/background units. Keep every block facing the same way, or turn every other block a quarter turn checkerboard-style to form the star layout. Three adjustable fabrics; straight seams, no templates or Y-seams. Optional sashing and border.",
    sections: [
      { id: "background", label: "Background squares & triangle halves", defaultFabric: "A", hint: "Six whole squares and one half of all ten triangle units." },
      { id: "hawks", label: "Hovering hawk triangles", defaultFabric: "B", hint: "Six triangle halves forming the main hovering-hawk design." },
      { id: "accent", label: "Secondary accent triangles", defaultFabric: "C", hint: "Four triangle halves completing the reference geometry." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D" },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "indian-puzzle", name: "Indian Puzzle", hasMath: true,
    intro: "Four mirrored square-and-triangle corners and four paired flying-geese sides frame one whole centre diamond. Three adjustable fabrics; straight seams, no Y-seams or templates. Optional sashing and border.",
    sections: [
      { id: "dark", label: "Geese & centre framing triangles", defaultFabric: "A" },
      { id: "background", label: "Background & whole centre diamond", defaultFabric: "B" },
      { id: "accent", label: "Corner squares & triangle halves", defaultFabric: "E" },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "C" },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "eccentric-star", name: "Eccentric Star", hasMath: true,
    intro: "Eight half-square triangles turn around one whole centre square in a three-by-three block. Three adjustable fabrics; straight seams, no templates or Y-seams. Optional sashing and border.",
    sections: [
      { id: "dark", label: "Centre & dark triangle halves", defaultFabric: "A", hint: "One whole centre and one half of every triangle unit." },
      { id: "background", label: "Outer corner triangle halves", defaultFabric: "B", hint: "Four background halves at the block corners." },
      { id: "points", label: "Turning star-point triangles", defaultFabric: "C", hint: "Four accent halves in the side units." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D" },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "fancy-contrary-wife", name: "Fancy Contrary Wife", hasMath: true,
    intro: "Four mirrored corner four-patches and four hourglass units surround one whole centre square. Three adjustable fabrics, straight seams, no templates or Y-seams. Optional sashing and border.",
    sections: [
      { id: "dark", label: "Dark squares & triangles", defaultFabric: "A", hint: "Four inner corner squares, eight corner HST halves and eight hourglass triangles." },
      { id: "background", label: "Background squares & triangles", defaultFabric: "B", hint: "Four outer corner squares, eight corner HST halves and eight hourglass triangles." },
      { id: "centre", label: "Whole centre square", defaultFabric: "C" },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D" },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "five-spot", name: "Five Spot", hasMath: true,
    intro: "Five whole square-in-a-square diamonds and four pieced corner units form a straight-seam nine-patch. Five adjustable fabrics; no curves, Y-seams or templates. Optional sashing and border.",
    sections: [
      { id: "dark", label: "Large corner triangles", defaultFabric: "A" },
      { id: "background", label: "Background & centre diamond", defaultFabric: "B" },
      { id: "spots", label: "Four diamonds & outer corner squares", defaultFabric: "E" },
      { id: "inner", label: "Inner side triangles", defaultFabric: "C" },
      { id: "centreCorners", label: "Triangles framing the centre", defaultFabric: "D" },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "B" },
      { ...borderSection, defaultFabric: "A" },
    ],
  },
  {
    id: "eight-hands-around", name: "Eight Hands Around", hasMath: true,
    intro: "A nested star on an 8×8 draft: four large corner half-square triangles and four large flying geese surround a smaller nine-patch of four squares, four small flying geese and a whole centre. Four adjustable fabrics; straight seams, no Y-seams or templates. Optional sashing and border.",
    sections: [
      { id: "outer", label: "Outer corner triangles & wings", defaultFabric: "A", hint: "Four large corner triangles and the wings of the four outer flying geese." },
      { id: "background", label: "Background & geese bodies", defaultFabric: "B", hint: "The continuous triangle bodies at both scales, four small squares and light corner halves." },
      { id: "inner", label: "Inner star wings", defaultFabric: "C", hint: "Eight small triangles around the centre." },
      { id: "center", label: "Centre square", defaultFabric: "D", hint: "One whole square, twice the width of each small background square." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "wedding-rings",
    name: "Wedding Rings",
    hasMath: true,
    intro: "A straight-seam 5×5 block with nine whole squares and sixteen half-square triangles forming a linked ring design. Three fabrics distinguish the ring, cross-shaped field and corner accents. Sew five rows of five; no curves, Y-seams or templates. Optional sashing and border.",
    sections: [
      { id: "ring", label: "Ring & centre", defaultFabric: "B", hint: "Five whole squares and one half of every triangle square." },
      { id: "field", label: "Cross & outer triangle halves", defaultFabric: "A", hint: "Four squares beside the centre and eight triangle halves." },
      { id: "accent", label: "Corner accent triangles", defaultFabric: "C", hint: "Eight triangle halves: four at the block corners and four at the inner diagonal corners." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "kansas-star",
    name: "Kansas Star",
    hasMath: true,
    intro: "A 3×3 block of nine square-in-a-square units in two colorways, set checkerboard-style: navy diamonds with gold corners at the four corners and centre, gold diamonds with sage corners on the four sides. Each unit is one whole centre square and four corner triangles; sew three rows of three with straight seams. Optional sashing and border; no Y-seams or templates.",
    sections: [
      { id: "navy", label: "Corner & centre unit diamonds", defaultFabric: "A", hint: "The diamond in the five colorway A units: the block's four corners and its centre." },
      { id: "ochre", label: "Side unit diamonds & A corners", defaultFabric: "B", hint: "The diamond in the four side units and the corner triangles of the five colorway A units." },
      { id: "sage", label: "Side unit corner triangles", defaultFabric: "C", hint: "The four corner triangles in each of the four side (colorway B) units." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "duck-and-duckling",
    name: "Duck and Duckling",
    hasMath: true,
    intro: "A classic 5×5 draft: each corner unit pairs a large coral-and-pale diagonal triangle with a small sage-and-pale triangle square at the outer corner, while a warm ochre cross runs through the middle around a solid centre square. Sew the corner units and cross squares, then join rows with straight seams — no Y-seams or templates. Optional sashing and border.",
    sections: [
      { id: "coral", label: "Large corner triangles", defaultFabric: "E", hint: "Four big diagonal triangles, one in each corner unit." },
      { id: "background", label: "Pale background", defaultFabric: "A", hint: "The pale field in each corner unit, the cross spacers and the pale half of each small triangle square." },
      { id: "ochre", label: "Cross squares & centre", defaultFabric: "B", hint: "Five squares: the four cross ends and the solid centre." },
      { id: "sage", label: "Corner accent triangles", defaultFabric: "C", hint: "The small accent half of each corner triangle square; sage green in the reference." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "bird-nest",
    name: "Bird Nest",
    hasMath: true,
    intro: "Nine on-point diamonds form a cross on a 5×5 draft, framed by four large diagonal fields and pieced outer corners. The centre diamond has its own fabric, preserving the reference's colour placement. Sew square-in-a-square diamonds and four corner units, then join three bands with straight seams. Optional sashing and border.",
    sections: [
      { id: "background", label: "Warm setting triangles", defaultFabric: "H", hint: "Tan/brown triangles around diamonds and outer peach corners." },
      { id: "peach", label: "Outer corner triangles", defaultFabric: "E", hint: "Four peach triangles, facing inward from the corners." },
      { id: "dark", label: "Large diagonal fields", defaultFabric: "L", hint: "Four continuous dark triangles; choose charcoal for the reference look." },
      { id: "turquoise", label: "Outer diamonds", defaultFabric: "F", hint: "Top, bottom, left and right tips of the diamond cross." },
      { id: "mint", label: "Inner diamonds", defaultFabric: "J", hint: "Four pale mint diamonds immediately surrounding the centre." },
      { id: "center", label: "Centre diamond", defaultFabric: "S", hint: "A separate muted turquoise centre, not forced to match the other diamonds." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "A", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "B" },
    ],
  },
  {
    id: "contrary-wife",
    name: "Contrary Wife",
    hasMath: true,
    layouts: ["alternating"],
    intro: "A traditional 3×3 block with two opposite corner squares, three accent squares and four half-square triangles around the centre. All four diagonal seams slant the same way. Keep blocks facing the same direction, or give every other block a quarter turn for a different linked design. Optional sashing separates the blocks.",
    sections: [
      { id: "corners", label: "Opposite corner squares", defaultFabric: "A", hint: "Two whole squares: top-left and bottom-right." },
      { id: "squares", label: "Centre & diagonal squares", defaultFabric: "B", hint: "Three whole squares: top-right, centre and bottom-left." },
      { id: "light", label: "Light triangle halves", defaultFabric: "C", hint: "One half of each of the four edge-middle triangle squares." },
      { id: "dark", label: "Dark triangle halves", defaultFabric: "D", hint: "The other half of each triangle square; choose contrast with the light halves." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to 0 for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "country-roads",
    name: "Country Roads",
    hasMath: true,
    intro: "A 7×7 block: four continuous 1×3 light bars run from a contrasting centre square to each edge, and each 3×3 corner is a nine-patch of dark squares and four half-square triangles whose light halves all touch its middle square, with an accent square at each outer corner. Sew four corner nine-patches, then three bands with straight seams only. Optional sashing and border.",
    sections: [
      { id: "main", label: "Dark squares & triangles", defaultFabric: "A", hint: "16 squares (four per corner unit) and the dark half of all 16 triangle squares." },
      { id: "light", label: "Roads (bars & light triangles)", defaultFabric: "B", hint: "Four continuous 1×3 bars and the light half of all 16 triangle squares." },
      { id: "centre", label: "Centre square", defaultFabric: "C", hint: "The single square where the four bars meet." },
      { id: "corners", label: "Block corner squares", defaultFabric: "D", hint: "The four squares at the block's outer corners." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "walls-of-jericho",
    name: "Walls of Jericho",
    hasMath: true,
    intro: "A 7×7 block: a continuous cross of four 1×3 arms around a background centre square, with a diagonal band of five dark half-square triangles in each 3×3 corner, so the bands frame the cross like a set of walls. Sew three bands — corner, vertical arm, corner; arm, centre, arm; corner, vertical arm, corner — with straight seams only. Optional sashing and border.",
    sections: [
      { id: "background", label: "Background", defaultFabric: "A", hint: "Centre square, corner squares and the light half of all 20 triangle squares." },
      { id: "cross", label: "Cross arms", defaultFabric: "B", hint: "Four continuous 1×3 rectangles from the centre to each edge." },
      { id: "triangles", label: "Diagonal band triangles", defaultFabric: "C", hint: "The dark half of the 20 triangle squares — choose strong contrast with the background." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "dumbbell",
    name: "Dumbbell",
    hasMath: true,
    intro: "A 6×6 star block built as nine 2×2 units: four corner units of a solid square and three triangle squares, four edge units of two stacked flying geese pointing to the centre, and a square-in-a-square diamond in the middle. Straight seams only. Optional sashing and border.",
    sections: [
      { id: "background", label: "Background", defaultFabric: "A", hint: "Light half of the 12 corner triangle squares, the wings of the inner geese, the body of the outer geese and the four triangles around the centre diamond." },
      { id: "main", label: "Star (corners, geese & diamond)", defaultFabric: "B", hint: "Four corner squares, 12 corner triangles, four inner geese and the centre diamond." },
      { id: "accent", label: "Outer wing accents", defaultFabric: "C", hint: "The eight small triangles on the outer edge of each side unit." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "broken-wheel",
    name: "Broken Wheel",
    hasMath: true,
    intro: "A 3×3 block of equal units: four square-in-a-square corners with dark diamonds, four two-bar side units and a solid dark centre. One ring triangle in each corner joins the inner side bars into a broken wheel around the centre. Straight seams only. Optional sashing and border.",
    sections: [
      { id: "background", label: "Corner triangles", defaultFabric: "A", hint: "The three outer triangles around each corner diamond (12 per block)." },
      { id: "ring", label: "Wheel ring", defaultFabric: "B", hint: "The inner bar of each side unit and the corner triangle facing the centre." },
      { id: "dark", label: "Diamonds, outer bars & centre", defaultFabric: "C", hint: "Four corner diamonds, the four outer side bars and the centre square." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "fools-square",
    name: "Fool's Square",
    hasMath: true,
    intro: "A 5×5 star block: an accent centre square framed by a cross of four squares, star-point squares at the inner corners, eight half-square-triangle star points, and accent triangle tips at each outer corner. Sew five rows of five with straight seams only. Optional sashing and border.",
    sections: [
      { id: "background", label: "Background", defaultFabric: "A", hint: "Four edge-centre squares and the light half of all 12 triangle squares." },
      { id: "points", label: "Star points & inner corners", defaultFabric: "B", hint: "Four inner corner squares and the star-point half of eight triangle squares." },
      { id: "cross", label: "Cross squares", defaultFabric: "C", hint: "The four squares touching the centre on each side." },
      { id: "accent", label: "Centre & corner tips", defaultFabric: "D", hint: "The centre square and the triangle tip in each outer corner." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional; set to zero for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "nine-patch",
    name: "Nine Patch",
    hasMath: true,
    intro: "Each block is a 3×3 grid (9 small squares) using two fabrics in a checkerboard. Pick a fabric for the 5 corner+center squares and a contrasting fabric for the 4 squares between them. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      {
        id: "center",
        label: "Center & corner squares (5 per block)",
        defaultFabric: "A",
        hint: "The 4 corners + the middle square of each block — usually the bolder fabric.",
      },
      {
        id: "outer",
        label: "Alternating squares (4 per block)",
        defaultFabric: "B",
        hint: "The 4 squares between the corners — pick something that contrasts.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Nine Patch block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "hst",
    name: "Half Square Triangles",
    layouts: ["alternating", "barn-raising", "herringbone"],
    hasMath: true,
    intro: "Each block is a square split diagonally into two triangles of different fabrics. Pick a fabric for each triangle. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      { id: "tri1", label: "Triangle A", defaultFabric: "A", hint: "One half of every block." },
      { id: "tri2", label: "Triangle B", defaultFabric: "B", hint: "The other half — pick a contrasting fabric." },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each HST block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "simple-squares",
    name: "Simple Squares",
    hasMath: true,
    intro: "A grid of squares — the easiest pattern for beginners. Choose how many fabrics you want (2–12), then tap squares in the preview to design your patchwork. Add an optional border, and optional plain sashing strips between blocks for a framed look.",
    sections: [
      { id: "squares", label: "Squares", defaultFabric: "A", hint: "Every square in the grid uses this fabric." },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "B",
        hint: "Optional strips of fabric that separate each square — set sashing to 0\" on the previous step if you don't want any.",
      },
      // Simple Squares uses the patchwork palette (defaults to A–D, 4 fabrics),
      // so the border defaults to E — the next unused letter — so the frame
      // reads as a distinct accent color instead of blending into the grid.
      { id: "border", label: "Border", defaultFabric: "E", hint: "The frame around the whole quilt." },
    ],
  },
  {
    id: "rail-fence",
    name: "Rail Fence",
    hasMath: true,
    intro: "Each block is three parallel strips (rails) sewn together. Alternating blocks are rotated 90° so the rails form a woven 'fence' across the quilt. Pick a fabric for each rail. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      { id: "rail1", label: "Top rail", defaultFabric: "A", hint: "One of the three strips in every block." },
      { id: "rail2", label: "Middle rail", defaultFabric: "B", hint: "The middle strip — pick something that contrasts with the top and bottom." },
      { id: "rail3", label: "Bottom rail", defaultFabric: "C", hint: "The third strip — together the three fabrics make the woven fence look." },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Rail Fence block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { id: "border", label: "Border", defaultFabric: "D", hint: "The frame around the whole quilt." },
    ],
  },
  {
    id: "log-cabin",
    name: "Log Cabin",
    layouts: ["alternating", "barn-raising", "herringbone"],
    hasMath: true,
    intro:
      "Each block has a small center square (traditionally red — the 'hearth') with skinny strips called 'logs' added in rounds around it. Two adjacent sides of the block are LIGHT logs, the opposite two sides are DARK logs — that's what gives Log Cabin its iconic diagonal split. The center is the same for every block; the light & dark fabrics are usually one each, though many quilters use a small palette. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      { id: "center", label: "Center square (hearth)", defaultFabric: "A", hint: "The small square in the middle of every block — traditionally red. One of these per block." },
      { id: "light", label: "Light logs", defaultFabric: "B", hint: "The strips on two adjacent sides of every block — typically pale (cream/white/pastel) to read as 'light'." },
      { id: "dark", label: "Dark logs", defaultFabric: "C", hint: "The strips on the OTHER two sides — typically saturated/dark so the diagonal split shows." },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Log Cabin block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "ohio-star",
    name: "Ohio Star",
    hasMath: true,
    intro:
      "A classic 8-pointed star made from a 3×3 grid of 'units'. The 4 corner units are plain background squares, the 4 edge units are pieced 'quarter-square triangles' (QSTs) that form the star points, and the 1 center unit is a plain square. Pick a fabric for the star points, a contrasting fabric for the background, and (optionally) a third fabric to highlight the center. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      { id: "star", label: "Star points", defaultFabric: "A", hint: "The 8 triangles forming the star — usually the boldest fabric so the star reads clearly against the background." },
      { id: "bg", label: "Background", defaultFabric: "B", hint: "Fills the 4 corner squares and sits between the star points — pick something that contrasts strongly with the star fabric." },
      { id: "center", label: "Center square", defaultFabric: "D", hint: "The single square in the middle of every block — can repeat the star fabric, the background, or use a third accent fabric." },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Ohio Star block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "flying-geese",
    name: "Flying Geese",
    layouts: ["alternating", "barn-raising", "herringbone"],
    hasMath: true,
    intro:
      "Rows of triangle 'geese' (2:1 wide rectangles) flying across a sky background. Each block stacks 2 geese vertically — pick a bold fabric for the geese and a quieter sky fabric for the corners.",
    sections: [
      { id: "goose", label: "Geese (triangles)", defaultFabric: "A", hint: "The 2 large triangles per block — typically the boldest fabric so the 'geese' read clearly against the sky." },
      { id: "sky", label: "Sky (background)", defaultFabric: "B", hint: "Fills the corners on either side of every goose — pick something calm/light that contrasts with the geese." },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Flying Geese block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "disappearing-nine-patch",
    name: "Disappearing Nine Patch",
    hasMath: true,
    intro:
      "Start by sewing a regular Nine Patch (3×3 grid of squares using two contrasting fabrics). Then slice the finished block in half horizontally and again vertically — making 4 quarter-blocks — and rotate each quarter 180° before sewing them back together. The two extra seams 'disappear' the original 9-patch and reveal a more complex pinwheel/chain block from just two fabrics.",
    sections: [
      {
        id: "center",
        label: "Center & corner squares (5 per starting block)",
        defaultFabric: "A",
        hint: "The 4 corners + the middle of the original 9-patch — usually the bolder fabric. After the slice-and-rotate these end up forming the chain that runs through the finished block.",
      },
      {
        id: "outer",
        label: "Alternating squares (4 per starting block)",
        defaultFabric: "B",
        hint: "The 4 squares between the corners — pick something that contrasts. After rearrangement these become the pinwheel/background sections of the finished block.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Disappearing Nine Patch block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "squares-on-point",
    name: "Squares on Point",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "Each block is one square rotated 45° (a diamond) framed by 4 background corner triangles — a classic 'square-in-a-square' unit. Pick a bold fabric for the on-point square and a calmer fabric for the background corners so the diamond reads clearly.",
    sections: [
      {
        id: "square",
        label: "On-point square (1 per block)",
        defaultFabric: "A",
        hint: "The diamond in the middle of every block — usually the boldest fabric so it pops against the background corners.",
      },
      {
        id: "bg",
        label: "Background corners (4 triangles per block)",
        defaultFabric: "B",
        hint: "The 4 corner triangles that frame the diamond — pick something that contrasts so the on-point shape stands out.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Squares on Point block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "pinwheel",
    name: "Pinwheel",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "Each Pinwheel block is made from 4 Half Square Triangle units arranged in a 2×2 grid so the blade triangles all spin clockwise around the center, creating the iconic pinwheel illusion. Pick a bold fabric for the blades and a contrasting fabric for the background. Turn on \"Reverse the fabrics on every other block\" on the next step if you want the blades and background to trade places on alternating blocks for a light/dark checkerboard of pinwheels. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      {
        id: "blades",
        label: "Pinwheel blades",
        defaultFabric: "A",
        hint: "The 4 spinning triangles per block — usually a bold print or solid so the pinwheel reads clearly against the background.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "B",
        hint: "The other half of each HST unit — pick something that contrasts strongly with your blades so the pinwheel pops.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Pinwheel block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "double-pinwheel",
    name: "Double Pinwheel",
    hasMath: true,
    intro:
      "Double Pinwheel is made from 16 Half Square Triangle units arranged in a 4×4 grid. The carefully turned triangles create a small pinwheel at the centre and a second, larger turning design around it. Choose two fabrics with a clear contrast so both spinning shapes are easy to see. Optional sashing can separate the finished blocks.",
    sections: [
      {
        id: "pinwheel",
        label: "Pinwheel fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The coloured half of every triangle unit. A medium or dark fabric makes both pinwheels easy to see.",
      },
      {
        id: "bg",
        label: "Background fabric (Fabric B)",
        defaultFabric: "B",
        hint: "The other half of every triangle unit. Choose a fabric with strong contrast against the pinwheel fabric.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips between Double Pinwheel blocks — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "plus-block",
    name: "Plus Block",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "Each block is assembled in 3 columns so the center of the bold '+' is one continuous strip with no unnecessary cross-seams. The plus fabric uses 1 center strip and 2 arm squares; the contrasting background uses 4 corner squares. Turn on \"Reverse the fabrics on every other block\" on the next step to trade the plus and background fabrics on alternating blocks — the plus signs then read as a positive/negative checkerboard. Optionally add plain sashing strips between blocks for a framed look.",
    sections: [
      {
        id: "plus",
        label: "Plus strip and arms",
        defaultFabric: "A",
        hint: "One continuous center-column strip and 2 side-arm squares form the '+'. Usually the boldest fabric so the plus reads clearly.",
      },
      {
        id: "bg",
        label: "Background corners (4 per block)",
        defaultFabric: "B",
        hint: "The 4 corner squares around the '+'. Pick something that contrasts with the plus fabric.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Plus Block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "churn-dash",
    name: "Churn Dash",
    hasMath: true,
    intro:
      "The Churn Dash is a classic 3×3 block made of three unit types: four Half Square Triangle corners, four rectangular bar units on the sides, and one solid center square. It uses four fabrics: a background, a corner-triangle fabric, a side-bar fabric and a centre square, with the triangles and bars on the inner side so the background frames the outer edge.",
    sections: [
      {
        id: "center",
        label: "Center square",
        defaultFabric: "D",
        hint: "The solid square in the middle of the block — usually your boldest fabric.",
      },
      {
        id: "corners",
        label: "Corner triangles",
        defaultFabric: "A",
        hint: "The triangle half of each corner unit — it sits on the inner side, pointing toward the center.",
      },
      {
        id: "bars",
        label: "Side bars",
        defaultFabric: "C",
        hint: "The inner half of each two-strip side unit, next to the center square.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "B",
        hint: "The outer half of the corner triangles and side bars — it frames the block edge.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Churn Dash block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "bear-paw",
    name: "Bear Paw",
    hasMath: true,
    intro:
      "The Bear Paw block is made of four traditional paw units arranged around a small center accent square with sashing between them. Each paw unit has one large pad square tucked into the inner corner, four Half Square Triangle claw units along the two outer edges, and one background corner square at the outermost corner. The claws on all four paws face outward, creating the bear paw effect.",
    sections: [
      {
        id: "pad",
        label: "Paw pads",
        defaultFabric: "A",
        hint: "The large square that forms the base of each paw — your main fabric. You will need four per block.",
      },
      {
        id: "claws",
        label: "Claw fabric",
        defaultFabric: "B",
        hint: "The triangles in each HST unit that form the claws along the outer edges of each paw. Usually a bold contrasting color.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "C",
        hint: "The corner squares and the background triangle in each HST unit. Also forms the cross-strips inside each block that separate the four paws (the strips you see inside the 1 BLOCK preview). Usually a light neutral fabric.",
      },
      {
        id: "center-accent",
        label: "Center accent square",
        defaultFabric: "D",
        hint: "The small square where the four in-block strips meet in the center of the block — often a fun accent color that ties the whole block together.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "The strips of fabric that separate one finished Bear Paw block from the next — only visible in the full quilt view, not inside a single block. Usually your background fabric or a coordinating neutral.",
      },
      {
        id: "cornerstone",
        label: "Cornerstone squares",
        defaultFabric: "E",
        hint: "The small accent squares where sashing strips meet at each intersection — a classic Bear Paw detail.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "irish-chain",
    name: "Irish Chain",
    hasMath: true,
    intro:
      "A classic two-fabric quilt built from alternating blocks: a 9-patch chain block (5 contrasting corner+center squares with 4 background squares between them) sewn next to a plain background block of the same size. Lined up in a checkerboard, the contrasting squares connect into long diagonal chains running across the whole quilt. Built efficiently from strip-pieced sets cut into 3-square units.",
    sections: [
      {
        id: "background",
        label: "Background fabric",
        defaultFabric: "A",
        hint: "The main fabric — fills the plain alternate blocks AND the 4 alternating squares inside each chain block. In the example, this is the blue.",
      },
      {
        id: "chain",
        label: "Chain (contrasting) fabric",
        defaultFabric: "B",
        hint: "The contrasting fabric that forms the diagonal chains across the quilt — the 5 corner+center squares in each chain block. In the example, this is the cream.",
      },
      borderSection,
    ],
  },
  {
    id: "sawtooth-star",
    name: "Sawtooth Star",
    hasMath: true,
    intro:
      "The Sawtooth Star is built on a 4×4 grid of equal units. The center four cells form one large center square. The four corners are background squares. The eight remaining cells are Half Square Triangle units — each with a star-colored triangle pointing inward and a background triangle filling the outer corner. The center square is its own fabric choice — use the same fabric as the star points for a traditional 2-color look, or pick a contrasting fabric to make the center pop.",
    sections: [
      {
        id: "star",
        label: "Star points",
        defaultFabric: "A",
        hint: "The 8 star-point triangles in the HST units — forms the points of the star.",
      },
      {
        id: "center",
        label: "Center square",
        defaultFabric: "C",
        hint: "The large 2×2 square in the middle of the star. Pick the same fabric as the star points for a traditional 2-color block, or a different fabric for a contrasting center.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "B",
        hint: "The four corner squares and the background triangles in each HST unit — the fabric behind the star.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Sawtooth Star block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "friendship-star",
    name: "Friendship Star",
    hasMath: true,
    intro:
      "The Friendship Star is a classic 3×3 block — one center square, four corner background squares, and four Half Square Triangle units forming the star points. You can use the same fabric for the center and points for a traditional two-color look, or pick a different accent fabric for the center to make it pop. Each \"Fabric\" (A / B / C) is one bolt you will buy — use the same letter for parts you want to look the same.",
    sections: [
      {
        id: "center",
        label: "Center square",
        defaultFabric: "A",
        hint: "The square in the middle of the block. Match it to your star points for a classic look, or use a fun accent fabric.",
      },
      {
        id: "points",
        label: "Star points",
        defaultFabric: "B",
        hint: "The triangle in each of the four HST units that forms the star shape.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "C",
        hint: "The four corner squares and the background triangle in each HST unit.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Friendship Star block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "snowball-block",
    name: "Snowball Block",
    hasMath: true,
    intro:
      "This pattern uses two fabrics that trade places block to block. In one block, Fabric A fills the large center octagon and Fabric B forms the small corner triangles. In the next block, the roles flip — Fabric B becomes the large center and Fabric A becomes the corners. This automatic checkerboard alternation is what creates the diamond pattern where blocks meet — no extra decisions needed, it happens automatically across your whole quilt.",
    sections: [
      {
        id: "mainA",
        label: "Fabric A",
        defaultFabric: "A",
        hint: "Used as the large center square in half your blocks, and as the corner accent in the other half.",
      },
      {
        id: "mainB",
        label: "Fabric B",
        defaultFabric: "B",
        hint: "The second fabric — automatically swaps roles with Fabric A every other block.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Snowball Block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "four-patch",
    name: "Four Patch",
    hasMath: true,
    intro:
      "The Four Patch is the simplest block in quilting — just four equal squares arranged in a 2×2 grid. Use two fabrics for a classic checkerboard look, or four completely different fabrics for a scrappy confetti effect — it's entirely up to you.",
    sections: [
      {
        id: "topLeft",
        label: "Top-left square",
        defaultFabric: "A",
        hint: "The square in the top-left position of every block.",
      },
      {
        id: "topRight",
        label: "Top-right square",
        defaultFabric: "B",
        hint: "The square in the top-right position of every block.",
      },
      {
        id: "bottomLeft",
        label: "Bottom-left square",
        defaultFabric: "D",
        hint: "The square in the bottom-left position of every block.",
      },
      {
        id: "bottomRight",
        label: "Bottom-right square",
        defaultFabric: "C",
        hint: "The square in the bottom-right position of every block.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Four Patch block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "streak-of-lightning",
    name: "Streak of Lightning",
    hasMath: true,
    intro:
      "Each block is four Half Square Triangle units, all facing the same direction. On their own each block shows a simple diagonal stripe — but lined up across a full quilt, the diagonals connect block to block into one continuous zigzag streak. Tip for best results: this pattern looks most striking with no sashing between blocks, so the diagonal lines connect cleanly. Sashing is still available if you prefer a more separated look — just know the continuous zigzag effect will be interrupted at each seam.",
    sections: [
      {
        id: "stripe",
        label: "Stripe fabric",
        defaultFabric: "A",
        hint: "The fabric forming the diagonal line running through each block.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "B",
        hint: "The fabric behind the diagonal stripe.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Streak of Lightning block — set sashing to 0\" on the previous step to keep the zigzag continuous.",
      },
      borderSection,
    ],
  },
  {
    id: "bow-tie",
    name: "Bow Tie",
    // Bow Tie is 180°-symmetric, so a 180° turn is invisible and the diagonal
    // streak setting collapses into the alternating turn. Only offer the one.
    layouts: ["alternating"],
    hasMath: true,
    intro:
      "Each block is a 2×2 grid of four plain squares with a small on-point square (the 'knot') centered where they meet. Fabric A fills the two diagonal corners (top-left + bottom-right), Fabric B fills the other diagonal (top-right + bottom-left), and Fabric C is the knot — three distinct fabrics. The main squares are full, uncut squares; the knot is appliquéd on top of the center seam intersection so the only angled shape in the whole block is the rotated center square.",
    sections: [
      {
        id: "mainA",
        label: "Fabric A — diagonal squares (top-left + bottom-right)",
        defaultFabric: "A",
        hint: "Two of these per block — the squares in the top-left and bottom-right corners.",
      },
      {
        id: "mainB",
        label: "Fabric B — diagonal squares (top-right + bottom-left)",
        defaultFabric: "B",
        hint: "Two of these per block — the squares in the top-right and bottom-left corners. Pick something that contrasts with Fabric A.",
      },
      {
        id: "knot",
        label: "Fabric C — knot (center diamond)",
        defaultFabric: "D",
        hint: "The small on-point square in the middle of every block. One per block — pick a distinct accent color so the knot pops.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Bow Tie block — set sashing to 0\" on the previous step if you don't want any.",
      },
      borderSection,
    ],
  },
  {
    id: "shoofly",
    name: "Shoofly",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "One of the most classic American beginner blocks — a 3×3 grid built from just two fabrics. Four Half Square Triangle corners point inward toward a center accent square, with four plain background squares filling the sides. Together the four corner triangles and the center form a loose diamond in the middle of every block. Turn on \"Alternate blocks\" below if you want Fabric A and Fabric B to swap roles on every other block for a checkerboard look.",
    sections: [
      {
        id: "bg",
        label: "Background (Fabric A)",
        defaultFabric: "A",
        hint: "The 4 plain side squares in every block, plus the background half of each corner triangle unit. Usually a calm/light fabric so the accent reads.",
      },
      {
        id: "accent",
        label: "Accent (Fabric B)",
        defaultFabric: "B",
        hint: "The 1 center square and the accent half of each corner triangle — together they form the loose diamond in the middle of every block. Pick a fabric that contrasts strongly with the background.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Shoofly block — set sashing to 0\" on the previous step if you don't want any (the traditional look).",
      },
      borderSection,
    ],
  },
  {
    id: "jacobs-ladder",
    name: "Jacob's Ladder",
    hasMath: true,
    intro:
      "One of the most iconic traditional American blocks. Each block is a 3×3 arrangement of nine sub-blocks: five four-patches (at the four corners + the center) and four large half-square-triangle units (on the four edges), for a 6×6 mini-grid overall. Every other block is automatically rotated 90° when tiled so the diagonals from neighboring blocks connect into the classic Jacob's Ladder diamond pattern with checkerboard chains running between the diamonds.",
    sections: [
      {
        id: "dark",
        label: "Four-patch dark squares (Fabric A)",
        defaultFabric: "A",
        hint: "The dark alternating squares inside every four-patch — 10 per block. Usually your boldest fabric.",
      },
      {
        id: "light",
        label: "Four-patch light squares + HST background (Fabric B)",
        defaultFabric: "B",
        hint: "The light alternating squares inside every four-patch AND the background half of each corner HST unit — pick a calm/light fabric that contrasts strongly with the dark and the ladder accent.",
      },
      {
        id: "ladder",
        label: "Ladder accent (Fabric C)",
        defaultFabric: "D",
        hint: "The large triangle on each of the 4 HST units — this is the fabric that forms the diagonal \"ladder\" band. Pick the same tone as Fabric A for the traditional 2-color look, or a distinct third fabric for extra pop.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Jacob's Ladder block — set sashing to 0\" on the previous step for the classic look where the diagonals connect across neighboring blocks (recommended so the diamond secondary pattern reads).",
      },
      borderSection,
    ],
  },
  {
    id: "autumn-tints",
    name: "Autumn Tints",
    hasMath: true,
    intro:
      "A beginner-friendly 4-color block made entirely of plain squares — no triangles, no diagonal cuts. Each block is a 4×4 grid of 16 equal squares: Fabric A (dominant) fills two solid 2×2 corner groups on the top-left and bottom-right, Fabric B (background) fills 4 squares, and two accent fabrics (C and D) each appear in 2 squares placed on opposite corners. Because the block has 180° rotational symmetry, when you tile it across a quilt the dominant corners chain into a strong diagonal secondary pattern.",
    sections: [
      {
        id: "dominant",
        label: "Dominant squares (Fabric A — 8 per block)",
        defaultFabric: "A",
        hint: "The two 2×2 corner groups (top-left + bottom-right of every block). This is your main fabric — 8 squares per block.",
      },
      {
        id: "background",
        label: "Background squares (Fabric B — 4 per block)",
        defaultFabric: "B",
        hint: "The 4 background squares that separate the dominant corners from the accents — usually a light neutral so the accents pop.",
      },
      {
        id: "accent1",
        label: "First accent (Fabric C — 2 per block)",
        defaultFabric: "C",
        hint: "Two squares per block placed on opposite corners of the block interior.",
      },
      {
        id: "accent2",
        label: "Second accent (Fabric D — 2 per block)",
        defaultFabric: "D",
        hint: "Two squares per block placed on the other pair of opposite corners.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Autumn Tints block — set sashing to 0\" on the previous step for the classic look where the dominant corners chain across neighboring blocks.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "card-trick",
    name: "Card Trick",
    hasMath: true,
    intro:
      "The Card Trick block is a classic 3×3 block that creates the illusion of four overlapping playing cards. Each 'card' is a square set on point (a diamond) that spans a 2×2 area — the four diamonds meet at the block's center where all four card fabrics touch. The background fabric shows only in the four outer corner triangles. Pick four contrasting card fabrics (A, B, C, D) and one background (E) so the woven-cards illusion reads clearly.",
    sections: [
      {
        id: "cardA",
        label: "Top Left Card",
        defaultFabric: "A",
        hint: "The first card diamond — sits in the top-left quadrant of the block.",
      },
      {
        id: "cardB",
        label: "Top Right Card",
        defaultFabric: "B",
        hint: "The second card diamond — top-right quadrant. Pick something that contrasts with the Top Left Card.",
      },
      {
        id: "cardC",
        label: "Bottom Right Card",
        defaultFabric: "C",
        hint: "The third card diamond — bottom-right quadrant.",
      },
      {
        id: "cardD",
        label: "Bottom Left Card",
        defaultFabric: "D",
        hint: "The fourth card diamond — bottom-left quadrant.",
      },
      {
        id: "bg",
        label: "Background",
        defaultFabric: "E",
        hint: "The four corner triangles that frame the block — usually a light neutral so the four card colors pop.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "F",
        hint: "Optional strips of fabric that separate each Card Trick block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "oh-susannah",
    name: "Oh Susannah",
    hasMath: true,
    intro:
      "Oh Susannah is a classic 4×4 block built from just three fabrics: a dominant accent (Fabric A), a secondary accent (Fabric B), and a background (Fabric C). Plain squares run around the outside of the block; four Half Square Triangle units in the center 2×2 meet along their diagonals to form a large background diamond in the middle. The four A squares in the outer ring plus the four A corner triangles of the center HSTs read as a plus/cross around the diamond, with the B squares filling the opposite arms and the C corners quietly framing the whole block.",
    sections: [
      {
        id: "dominant",
        label: "Dominant accent (Fabric A)",
        defaultFabric: "A",
        hint: "Forms the plus/cross around the center diamond — 4 plain squares in the block's outer ring plus the outer-corner triangle of each of the 4 center HST units. Usually your boldest fabric.",
      },
      {
        id: "secondary",
        label: "Secondary accent (Fabric B)",
        defaultFabric: "B",
        hint: "The 4 plain squares in the OTHER pair of outer-ring arms. Pick something that contrasts with Fabric A. Fabric B never appears in the center HSTs.",
      },
      {
        id: "bg",
        label: "Background (Fabric C)",
        defaultFabric: "C",
        hint: "The 4 plain corner squares of the block AND the center-facing triangle of each of the 4 HSTs — those four triangles join to form the large diamond in the middle of the block. Usually a calm/light fabric so the accents pop.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Oh Susannah block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "twin-star",
    name: "Twin Star",
    hasMath: true,
    intro:
      "Twin Star is a classic 3×3 block built from four fabrics. The 4 corners and the center are plain Fabric C (background) squares. Each of the 4 edge cells is a 3-triangle unit made of one large accent triangle (Fabric A) plus two small triangles (Fabric B point + Fabric D second point). The edge units rotate 90° around the block so Fabric A's large triangles form a bold 4-point pinwheel star radiating from the center, and Fabrics B and D form two nested secondary stars. Fabric C never appears inside the edge units.",
    sections: [
      {
        id: "star",
        label: "Large star (Fabric A)",
        defaultFabric: "A",
        hint: "The 4 big triangles that form the dominant pinwheel star — one per edge cell. Usually your boldest fabric so the star reads clearly.",
      },
      {
        id: "point",
        label: "Secondary star point (Fabric B)",
        defaultFabric: "B",
        hint: "One of the two small triangles in each edge cell. Pick a color that contrasts with the large star, the background, and Fabric D.",
      },
      {
        id: "point2",
        label: "Second star point (Fabric D)",
        defaultFabric: "D",
        hint: "The other small triangle in each edge cell — a fully distinct fabric from the background. It forms a second nested star alongside Fabric B.",
      },
      {
        id: "bg",
        label: "Background (Fabric C)",
        defaultFabric: "C",
        hint: "Fills the 4 corner squares and the center square only. Never used inside the edge units, so the corners read as clean, plain squares.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Twin Star block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "star-and-cross",
    name: "Star & Cross",
    hasMath: true,
    intro:
      "Star & Cross is a beginner-friendly 4-fabric block built entirely from rectangles and squares — no triangles anywhere. Four continuous 1×2 Fabric C rectangles form the cross arms around a separate Fabric D center square. Each 2×2 corner uses one continuous 1×2 Fabric A background rectangle plus separate Fabric A background and Fabric B accent squares, with the accent always nearest the center.",
    sections: [
      {
        id: "bg",
        label: "Background (Fabric A)",
        defaultFabric: "A",
        hint: "Makes one continuous 1×2 outer-row rectangle and one separate square in each corner unit — 4 rectangles + 4 squares per block. Usually a calm/light fabric so the cross and accents pop.",
      },
      {
        id: "accent",
        label: "Corner accent squares (Fabric B)",
        defaultFabric: "B",
        hint: "The 4 small accent squares — one per corner, always positioned right next to the cross arms (nearest the center of the block). Pick a color that pops against the background.",
      },
      {
        id: "cross",
        label: "Cross arms (Fabric C)",
        defaultFabric: "C",
        hint: "The 4 continuous 1×2 rectangles forming the top, bottom, left, and right cross arms. Keep each arm whole rather than piecing it from two squares.",
      },
      {
        id: "center",
        label: "Center square (Fabric D)",
        defaultFabric: "D",
        hint: "The single small square where the four cross arms meet in the middle of every block.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Star & Cross block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "idaho-beauty",
    name: "Idaho Beauty",
    hasMath: true,
    intro:
      "Idaho Beauty is built as a 3×3 core of full-size cells surrounded by a half-width outer ring. Four on-point diamonds form a plus around the center, five solid accent squares form an X through the core, and eight half-width geese units sit in the outside ring with their background triangles pointing inward toward the block center.",
    sections: [
      {
        id: "bg",
        label: "Background (Fabric A)",
        defaultFabric: "A",
        hint: "Fills the small outer-corner squares, the plain half-width outer-ring rectangles, the inward triangle of every goose unit, and the on-point diamond center of each of the 4 diamond units. Usually a light/calm fabric.",
      },
      {
        id: "accent",
        label: "Accent triangles (Fabric B)",
        defaultFabric: "B",
        hint: "The 4 corner triangles that frame each on-point diamond, plus the two outside corner triangles in every half-width goose unit — pick a fabric that contrasts strongly with the background.",
      },
      {
        id: "solid",
        label: "Solid squares (Fabric C)",
        defaultFabric: "C",
        hint: "The 5 plain, uncut full-size squares that form the X through the 3×3 core. Fabric C never appears in any triangle — pick a mid-tone that reads distinct from both A and B.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Idaho Beauty block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "checkerboard",
    name: "Checkerboard",
    hasMath: true,
    intro:
      "Checkerboard is a nested block: a full-block hourglass on the outside (Fabric A top+bottom, Fabric B left+right) with an on-point square filling the middle. That inner on-point square is pieced from 4 smaller squares in a 2×2 pinwheel — Fabric C in the top and bottom positions, Fabric D in the left and right positions — so all four fabrics meet cleanly at the block center.",
    sections: [
      {
        id: "outerA",
        label: "Outer top+bottom (Fabric A)",
        defaultFabric: "A",
        hint: "The two large triangles that fill the top and bottom of the outer hourglass. Usually your boldest fabric.",
      },
      {
        id: "outerB",
        label: "Outer left+right (Fabric B)",
        defaultFabric: "B",
        hint: "The two large triangles that fill the left and right of the outer hourglass — pick a fabric that contrasts with Fabric A.",
      },
      {
        id: "innerC",
        label: "Inner top+bottom squares (Fabric C)",
        defaultFabric: "C",
        hint: "Two of the four small on-point squares inside the center diamond — they sit in the top and bottom positions of the inner 2×2 pinwheel.",
      },
      {
        id: "innerD",
        label: "Inner left+right squares (Fabric D)",
        defaultFabric: "D",
        hint: "The other two small on-point squares inside the center diamond — they sit in the left and right positions of the inner 2×2 pinwheel.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Checkerboard block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "cabin-in-the-cotton",
    name: "Cabin in the Cotton",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "Cabin in the Cotton is a Courthouse Steps log cabin — strips are added in opposite pairs (top+bottom together, then left+right together) around a center square for three rounds. By default the outermost ring alternates between two fabrics (D and E) based on each block's position, creating a striking two-tone checkerboard border effect — or flip the toggle on Step 3 to make every block identical with a single outer-ring fabric. Fabric A is used for both the center square and the middle (round 2) frame.",
    sections: [
      {
        id: "center",
        label: "Center square + Round 2 frame (Fabric A)",
        defaultFabric: "A",
        hint: "Used twice per block — the small square in the very middle AND the second ring of strips halfway out. Pick your dominant/anchor fabric.",
      },
      {
        id: "round1",
        label: "Round 1 frame (Fabric B)",
        defaultFabric: "B",
        hint: "The first ring of strips directly around the center square — pick a strong contrast with Fabric A so the frame reads clearly.",
      },
      {
        id: "round3Even",
        label: "Outer ring — Fabric D (checkerboard \"even\" blocks)",
        defaultFabric: "D",
        hint: "The outermost ring on blocks at even grid positions (top-left corner is even). Alternates with Fabric E across the quilt for a checkerboard two-tone border.",
      },
      {
        id: "round3Odd",
        label: "Outer ring — Fabric E (checkerboard \"odd\" blocks)",
        defaultFabric: "E",
        hint: "The outermost ring on blocks at odd grid positions — pick a fabric that contrasts with Fabric D so the checkerboard border reads across the quilt.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "F",
        hint: "Optional strips between blocks — set sashing to 0\" on the previous step if you don't want any. Skipping sashing lets the outer rings of neighboring blocks meet edge-to-edge for the strongest checkerboard effect.",
      },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "fancy-stripe",
    name: "Fancy Stripe",
    hasMath: true,
    intro:
      "Fancy Stripe is built entirely from Half Square Triangle units — 16 identical HSTs arranged as four 2×2 quadrants. Each quadrant creates a diagonal stripe band, and the quadrants mirror around the block so the stripe direction changes cleanly across the center seams. When blocks are tiled, the diagonal lattice continues across block boundaries.",
    sections: [
      {
        id: "fabA",
        label: "Fabric A — stripe accent",
        defaultFabric: "A",
        hint: "The accent fabric that forms the diagonal stripe bands — usually orange or your dominant color.",
      },
      {
        id: "fabB",
        label: "Fabric B — background",
        defaultFabric: "B",
        hint: "The other half of every HST — pick a strong contrast so the stripe bands read clearly.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each block — set sashing to 0\" on the previous step for the seamless diamond-lattice look.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "maple-star",
    name: "Maple Star",
    hasMath: true,
    intro:
      "Maple Star is built from an unequal 5-column, 5-row grid where columns 1, 2, 4, and 5 are narrow (width s) and column 3 is wider (width C = 2s); the same pattern applies to the rows. A large Fabric D square sits at the center, four Fabric C rectangles form the shafts/frame, Fabric A fills the background rectangles and flying-geese cap bases, and Fabric B supplies the inner squares plus stitch-and-flip corners for the four side points.",
    sections: [
      {
        id: "bg",
        label: "Background (Fabric A)",
        defaultFabric: "A",
        hint: "The dominant background fabric — used for 4 small squares, 4 outer rectangles, and 4 flying-geese cap bases. Usually the calmest fabric so the star reads clearly.",
      },
      {
        id: "accent",
        label: "Accent squares & flip corners (Fabric B)",
        defaultFabric: "B",
        hint: "The 12 accent squares — 4 fill the inner-ring corners and 8 are used as stitch-and-flip corners on the goose cap bases. Pick a strong contrast with Fabric A.",
      },
      {
        id: "points",
        label: "Cross frame rectangles (Fabric C)",
        defaultFabric: "C",
        hint: "The 4 rectangles that frame the center square and act as the shafts below each side point — top, bottom, left, right.",
      },
      {
        id: "center",
        label: "Center square (Fabric D)",
        defaultFabric: "D",
        hint: "The single large center square (Fabric D) — the anchor of the block. Pick a bold accent so the center pops.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Maple Star block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "love-in-a-mist",
    name: "Love in a Mist",
    hasMath: true,
    intro:
      "Love in a Mist is a classic 3×3 nine-patch. Fabric A is the background — the plain center square plus the pieced points that frame each edge diamond. Fabric B is the main accent — the four on-point diamonds in the edge-middle cells and the accent pieces inside each corner four-patch. Fabric C fills the outer corner squares and the outer halves of the two half-square-triangle (HST) units along each outside edge.",
    sections: [
      {
        id: "bg",
        label: "Background / center (Fabric A)",
        defaultFabric: "A",
        hint: "The center square plus the stitch-and-flip corner triangles that form the two points on each side of every edge diamond.",
      },
      {
        id: "accent",
        label: "Diamonds & corner accent (Fabric B)",
        defaultFabric: "B",
        hint: "One fabric for both the four on-point edge diamonds and the corner four-patch accents (the inner plain square plus the accent half of each corner HST).",
      },
      {
        id: "outer",
        label: "Outer corners (Fabric C)",
        defaultFabric: "C",
        hint: "The four outermost corner squares plus the outer halves of the two HSTs on the outside edges of each corner four-patch.",
      },

      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Love in a Mist block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "four-x-star",
    name: "Four X Star",
    hasMath: true,
    intro:
      "Four X Star is a 5×5 grid block built from 25 equal squares — 17 plain squares and 8 half-square-triangle (HST) units. Five Fabric D squares form a big X through the block (four block-edge midpoints plus the center), four Fabric C squares sit diagonally around the center, and eight Fabric B accent triangles pair up point-to-point at the outer corner of each Fabric C square to create the four X-shaped star arms. Fabric A is the background that fills everything else.",
    sections: [
      {
        id: "bg",
        label: "Background (Fabric A)",
        defaultFabric: "A",
        hint: "The 8 plain background squares (4 block corners + the 4 squares around the center) plus the background half of all 8 half-square-triangle units. Usually the calmest fabric so the star arms read clearly.",
      },
      {
        id: "accent",
        label: "Star point triangles (Fabric B)",
        defaultFabric: "B",
        hint: "The accent half of each of the 8 half-square-triangle units. These triangles meet in pairs at the outer corner of each Fabric C square to form the four X arms — pick a strong contrast with Fabric A.",
      },
      {
        id: "squares",
        label: "Inner accent squares (Fabric C)",
        defaultFabric: "C",
        hint: "The 4 plain squares set diagonally around the center of the block — each one is the anchor that the two accent triangles point at.",
      },
      {
        id: "dark",
        label: "X squares (Fabric D)",
        defaultFabric: "D",
        hint: "The 5 plain squares that form the big X: the center square plus the middle square on each of the four block edges. Usually your darkest / boldest fabric.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Four X Star block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "antique-tile",
    name: "Antique Tile",
    hasMath: true,
    intro:
      "Antique Tile is a straight-seam block with no triangles at all — every piece is a square or a rectangle. It is drafted on a 6-unit grid where the rows and columns measure 1-1-2-1-1, so the middle row and middle column are twice as wide as the others. A big Fabric E square sits in the middle, framed by four Fabric D rectangles, with four small Fabric C squares tucked into the diagonal corners of that frame. Four Fabric B rectangles fill the middle of each outer edge, and Fabric A forms the four bold corner L-shapes (one long rectangle plus one small square each).",
    sections: [
      {
        id: "corner",
        label: "Corner blocks (Fabric A)",
        defaultFabric: "A",
        hint: "The four bold corner L-shapes — each is one long rectangle across the top/bottom plus one small square beside it. Usually the darkest fabric so the tile reads as framed.",
      },
      {
        id: "edge",
        label: "Outer edge rectangles (Fabric B)",
        defaultFabric: "B",
        hint: "The four wide rectangles centred on each outer edge of the block (top, bottom, left and right). A medium tone works nicely here.",
      },
      {
        id: "accent",
        label: "Small accent squares (Fabric C)",
        defaultFabric: "C",
        hint: "The four small squares that sit diagonally out from the corners of the centre frame. This is the little pop of colour in the block.",
      },
      {
        id: "frame",
        label: "Centre frame rectangles (Fabric D)",
        defaultFabric: "D",
        hint: "The four rectangles that box in the big centre square — one above, one below, one each side.",
      },
      {
        id: "center",
        label: "Centre square (Fabric E)",
        defaultFabric: "E",
        hint: "The single large square in the middle of the block. A great spot for a feature print or your lightest fabric.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "F",
        hint: "Optional strips of fabric that separate each Antique Tile block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "economy-block",
    name: "Economy Block",
    hasMath: true,
    intro:
      "The Economy Block (also called a double square-in-a-square) is a centre square framed by two rounds of corner triangles. Round 1 sets the centre square on point inside a smaller square; round 2 sets THAT unit on point again inside the finished block. Three fabrics: the centre square, the first ring of triangles, and the outer corner triangles. It's beginner-friendly — only two shapes to cut, and every seam is straight.",
    sections: [
      {
        id: "center",
        label: "Centre square (1 per block)",
        defaultFabric: "A",
        hint: "The square in the very middle of the block. A great spot for a feature print or fussy-cut motif since it sits straight, not on point.",
      },
      {
        id: "round1",
        label: "First round of triangles (4 per block)",
        defaultFabric: "B",
        hint: "The 4 triangles that frame the centre square and turn it on point. Choose a medium tone so it separates the centre from the outer corners.",
      },
      {
        id: "round2",
        label: "Outer corner triangles (4 per block)",
        defaultFabric: "C",
        hint: "The 4 big triangles in the corners of the finished block. Usually the background or darkest fabric so the two rings read clearly.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Economy Block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "california-quilt",
    name: "California Quilt",
    hasMath: true,
    intro:
      "California Quilt is a nine-patch drafted on a 6-unit grid: four plain background corners, four flying-geese edge units pointing in at the middle, and a square-in-a-square centre. A small accent triangle tucks into the inner corner of every background square, so the accent fabric rings the whole middle of the block like a faceted frame around the centre diamond. Four fabrics, only straight seams plus simple stitch-and-flip corners.",
    sections: [
      {
        id: "bg",
        label: "Background corners (Fabric A)",
        defaultFabric: "A",
        hint: "The four large plain squares in the corners of the block — usually your lightest fabric so the middle ring pops.",
      },
      {
        id: "geese",
        label: "Edge rectangles & geese (Fabric B)",
        defaultFabric: "B",
        hint: "The four rectangles on the outer edges plus the four big triangles that point in toward the centre. A medium tone works best here.",
      },
      {
        id: "accent",
        label: "Accent triangles (Fabric C)",
        defaultFabric: "C",
        hint: "All the small triangles: the corner-square tips, the geese sides, and the four triangles framing the centre diamond. This fabric draws the ring around the middle.",
      },
      {
        id: "center",
        label: "Centre diamond (Fabric D)",
        defaultFabric: "D",
        hint: "The single square set on point in the very middle of the block. Usually your darkest / boldest fabric.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each California Quilt block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "clowns-choice",
    name: "Clown's Choice",
    hasMath: true,
    intro:
      "Clown's Choice is a friendly two-fabric nine-patch: five hourglass (quarter-square-triangle) units — one in each corner and one in the middle — with four plain accent squares filling the edge cells. The hourglasses all face the same way, background on top and bottom, accent left and right, which reads as a bold ring of pinched bowties around a matching centre. Only two shapes to cut and two fabrics to buy, so it's a great first block for practising crisp centre points.",
    sections: [
      {
        id: "accent",
        label: "Accent / main fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The dominant fabric — the four plain edge squares plus the left and right triangles of every hourglass unit. Choose your strongest colour or print.",
      },
      {
        id: "bg",
        label: "Background fabric (Fabric B)",
        defaultFabric: "B",
        hint: "The lighter fabric that forms the top and bottom triangles of the five hourglass units. Good contrast here is what makes the bowties pop.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Clown's Choice block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "corner-beam",
    name: "Corner Beam",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "Corner Beam is built from four identical quadrant units, each a square with a wide wedge of accent fabric radiating out of one corner. Rotate the four units so every beam springs from an outer corner of the block and they meet in the middle — the result is a bold four-pointed star with softly pinched sides, and when the blocks are set side by side the background wedges join up into secondary diamonds between the stars. Only two fabrics and two shapes: a square and a rectangle, joined with easy stitch-and-flip corners — no triangle templates. Turn on \"Reverse the fabrics on every other block\" on the fabrics step and the beam and background trade places on alternating blocks, so the stars read light-on-dark and dark-on-light in a checkerboard.",
    sections: [
      {
        id: "beam",
        label: "Beam / star fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The bold wedge that forms the star points — this is the fabric your eye lands on first.",
      },
      {
        id: "bg",
        label: "Background fabric (Fabric B)",
        defaultFabric: "B",
        hint: "Fills the rest of each quadrant. Where four blocks meet, these pieces form the diamonds between the stars, so keep good contrast with the beam fabric.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Corner Beam block — set sashing to 0\" on the previous step if you want the stars to interlock edge to edge.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "four-queens",
    name: "Four Queens",
    hasMath: true,
    intro:
      "Four Queens is a showstopper drafted on a 7×7 unit grid: four large \"queen\" squares — each a big triangle of accent fabric banded across the corner, with a small tip of background-side colour — sit in the corners of the block, each ringed with paw-style claw triangles along the two outer edges. Between them, four narrow arms carry a small accent diamond pointing outward and a ring of triangles that frames a large background diamond dead centre. Every shape is one you've already met: plain squares, half-square triangles, flying geese and stitch-and-flip corners.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The light fabric: the corner squares, the claw backgrounds, the arms, and the big diamond in the middle of the block.",
      },
      {
        id: "accent",
        label: "Accent / claws & bands (Fabric B)",
        defaultFabric: "B",
        hint: "Your strongest colour: the eight claw triangles around each queen, the wide band across every queen square, and the four small diamonds on the arms.",
      },
      {
        id: "queen",
        label: "Queen squares (Fabric C)",
        defaultFabric: "C",
        hint: "The four big squares that read as the 'queens', plus the ring of small triangles framing the centre diamond. A medium tone between your background and accent works beautifully.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Four Queens block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "four-xs",
    name: "Four X's",
    hasMath: true,
    intro:
      "Four X's is a set-on-point block: every piece is a plain square (or a triangle at the edges), turned 45° so the squares read as diamonds. Five squares — a centre plus its four neighbours — make one X, and the block holds four of them, one per quadrant, in four different fabrics, with a fifth X of background fabric right in the middle. Nothing but straight seams and diagonal rows. Because each X sits wholly inside its own quadrant, rotating blocks as you lay out the quilt shuffles which colour lands where — turn alternate blocks and the four colours line up into long diagonal ribbons across the quilt top.",
    sections: [
      {
        id: "x1",
        label: "X in the top-left quadrant (Fabric A)",
        defaultFabric: "A",
        hint: "Five squares make this X. Rotate the block when you set the quilt together and this colour moves to a different corner.",
      },
      {
        id: "x2",
        label: "X in the top-right quadrant (Fabric B)",
        defaultFabric: "B",
        hint: "Five squares. Pick something that contrasts with the fabric next to it.",
      },
      {
        id: "x3",
        label: "X in the bottom-left quadrant (Fabric C)",
        defaultFabric: "C",
        hint: "Five squares. In the classic colouring this is the warm/bright one.",
      },
      {
        id: "x4",
        label: "X in the bottom-right quadrant (Fabric D)",
        defaultFabric: "D",
        hint: "Five squares. The darkest of the four reads as an anchor in the layout.",
      },
      {
        id: "bg",
        label: "Background (Fabric E)",
        defaultFabric: "E",
        hint: "The light fabric behind everything: the centre X, the side setting triangles and the four corner triangles.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "F",
        hint: "Optional strips of fabric that separate each Four X's block — set sashing to 0\" on the previous step if you don't want any. Leave it at 0\" if you want the X's to march edge to edge.",
      },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "broken-dishes",
    name: "Broken Dishes",
    hasMath: true,
    intro:
      "Broken Dishes is four half-square triangles and nothing else. Two of them use your first accent and point their triangles in at the middle of the block; the other two use your second accent and sit their triangles out on opposite corners. On its own it's a quick, quiet block — but give every other block in the layout a quarter turn and the triangles from neighbouring blocks join up into big on-point diamonds of the second accent and bold four-pointed bursts of the first. Two shapes to cut, one seam per unit: the easiest way to get a quilt that looks far harder than it was.",
    sections: [
      {
        id: "accent1",
        label: "First accent — inner triangles (Fabric A)",
        defaultFabric: "A",
        hint: "The two triangles that point in toward the centre of the block. Across the quilt these merge into the four-pointed bursts, so pick your boldest colour.",
      },
      {
        id: "accent2",
        label: "Second accent — outer triangles (Fabric B)",
        defaultFabric: "B",
        hint: "The two triangles sitting on opposite outer corners. Four of these from neighbouring blocks meet to make the big on-point diamonds.",
      },
      {
        id: "bg",
        label: "Background fabric (Fabric C)",
        defaultFabric: "C",
        hint: "The light fabric filling the other half of all four half-square-triangle units. Keep strong contrast with both accents so the secondary pattern reads clearly.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Broken Dishes block — leave sashing at 0\" on the previous step if you want the diamonds and bursts to form across the blocks.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "rolling-stone",
    name: "The Rolling Stone",
    hasMath: true,
    intro:
      "The Rolling Stone is a classic three-by-three block that looks far more complicated than it is. Four square-in-a-square units sit in the corners, their on-point diamonds pointing out at the edges; four two-piece rectangle units fill the sides, and a plain square anchors the middle. Because every edge unit puts the darker accent on the outside and the lighter accent on the inside, a soft light ring appears to roll around the centre square — that's the block's name. Nothing here but squares, rectangles and four straight triangle seams per corner, so it's a great step up from a nine-patch without ever needing a template.",
    sections: [
      {
        id: "accent1",
        label: "Main accent — diamonds, centre and outer rectangles (Fabric A)",
        defaultFabric: "A",
        hint: "The colour that does most of the work: the four on-point corner diamonds, the block centre and the outer half of every edge unit. Pick your strongest medium here.",
      },
      {
        id: "accent2",
        label: "Second accent — inner rectangle halves (Fabric B)",
        defaultFabric: "B",
        hint: "The lighter accent forming the ring that rolls around the centre square. A softer tint of the main accent reads beautifully.",
      },
      {
        id: "bg",
        label: "Background fabric (Fabric C)",
        defaultFabric: "C",
        hint: "The four triangles around each corner diamond. Keep good contrast so the diamonds stay sharp at the block corners.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Rolling Stone block — set sashing to 0\" on the previous step if you want the corner diamonds of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "summer-winds",
    name: "Summer Winds",
    hasMath: true,
    intro:
      "Summer Winds is a breezy nine-patch drafted on a 6-unit grid. Each corner is a little four-patch of three half-square triangles plus one solid square that sits at the inner corner, so the accent triangles look like gusts spiralling toward the middle. Four flying-geese units fill the sides with their points aimed OUT at the block edges, and a plain square anchors the centre. Four fabrics, no curves, no templates — just half-square triangles, stitch-and-flip geese and squares.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The light fabric behind everything: the light halves of every half-square triangle, the plain outer rectangles on each side and the two side triangles of every goose.",
      },
      {
        id: "accent",
        label: "Accent triangles & centre square (Fabric B)",
        defaultFabric: "B",
        hint: "The medium tone that makes the swirl: the coloured halves of the twelve half-square triangles plus the big plain square in the middle of the block.",
      },
      {
        id: "dark",
        label: "Corner squares (Fabric C)",
        defaultFabric: "C",
        hint: "The four solid squares tucked into the inner corner of each corner unit. A deeper shade of the accent gives the block its shadowed pinwheel look.",
      },
      {
        id: "geese",
        label: "Flying-geese points (Fabric D)",
        defaultFabric: "D",
        hint: "The four big triangles pointing out at the middle of each side. Pick your boldest contrast — these are the block's exclamation marks.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Summer Winds block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "swing-in-the-center",
    name: "Swing in the Center",
    hasMath: true,
    intro:
      "Swing in the Center is a classic three-fabric block drafted on a 6-unit grid with a wide middle row and column. Solid squares and half-square triangles build a dark arrowhead in each corner, four double flying-geese units swing their points in toward the middle, and a square-in-a-square diamond anchors the centre. No curves, no templates — squares, half-square triangles and stitch-and-flip geese.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The light fabric behind everything: the light halves of the half-square triangles, the outer goose in each edge unit and the four triangles ringing the centre diamond.",
      },
      {
        id: "dark",
        label: "Corner arrowheads & centre diamond (Fabric B)",
        defaultFabric: "B",
        hint: "Your darkest fabric — the plain corner squares, the dark halves of the twelve half-square triangles and the on-point square in the middle of the block.",
      },
      {
        id: "geese",
        label: "Flying-geese points (Fabric C)",
        defaultFabric: "C",
        hint: "The bright fabric that swings toward the centre: the inner goose of each edge unit and the two side triangles of the outer goose. Pick your boldest contrast here.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Swing in the Center block — set sashing to 0\" on the previous step if you want the corner arrowheads of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },

  {
    id: "tippecanoe-and-tyler-too",
    name: "Tippecanoe and Tyler Too",
    hasMath: true,
    intro:
      "Named for the 1840 campaign slogan, Tippecanoe and Tyler Too is sixteen half-square triangles in a four-by-four grid — one shape, one seam, sixteen times. The four corner units point their medium triangles out at the corners of the block, eight dark units swing around the outside like a pinwheel, and four units in the middle pair the medium with a fourth fabric so a small pinwheel spins at the centre. Because everything is an HST, it is a wonderful block for practising accurate points, and it looks far more intricate than the cutting list suggests.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The light fabric filling the other half of the twelve outer half-square triangles. Keep strong contrast with both the medium and the dark so the pinwheel arms stay crisp.",
      },
      {
        id: "mid",
        label: "Medium fabric — corners & centre ring (Fabric B)",
        defaultFabric: "B",
        hint: "The medium tone: the four triangles that point out at the block corners plus the light half of the four centre units. It links the outside of the block to the middle.",
      },
      {
        id: "dark",
        label: "Dark fabric — pinwheel arms (Fabric C)",
        defaultFabric: "C",
        hint: "Your darkest fabric — the eight edge triangles that swing around the block. This is what gives Tippecanoe its motion.",
      },
      {
        id: "centre",
        label: "Centre pinwheel fabric (Fabric D)",
        defaultFabric: "D",
        hint: "The fourth fabric forming the small pinwheel at the very middle of the block. A medium-dark blue or teal reads beautifully against the medium.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Tippecanoe block — leave sashing at 0\" on the previous step if you want the dark arms of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },

  {
    id: "tulip-lady-fingers",
    name: "Tulip Lady Fingers",
    hasMath: true,
    intro:
      "Tulip Lady Fingers is a wonderfully calm block: one big open square in the middle, four plain rectangles around it, and a small tulip tucked into each corner. Every tulip is just two half-square triangles and a plain square, and the two triangle points reaching out along the block edges are the \"lady fingers\" the block is named for. Only three fabrics are needed, the piecing is straightforward, and the generous centre is the perfect stage for a large-scale print or some beautiful quilting.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The fabric that surrounds everything — the four edge rectangles, the outer corner squares and the light half of every tulip triangle. A soft solid or tone-on-tone lets the tulips read clearly.",
      },
      {
        id: "tulip",
        label: "Tulip fabric — corner motifs (Fabric B)",
        defaultFabric: "B",
        hint: "The contrasting fabric that forms the four corner tulips: one plain square plus two triangle points per corner. Choose something with a clear step up in value from the background.",
      },
      {
        id: "centre",
        label: "Centre square (Fabric C)",
        defaultFabric: "C",
        hint: "The large square at the heart of the block — half the block wide. Ideal for a feature print, a fussy-cut motif, or a pale solid you plan to quilt heavily.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Tulip Lady Fingers block — set sashing to 0\" on the previous step if you want the tulips of neighbouring blocks to meet at the corners.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },

  {
    id: "weathervane",
    name: "Weathervane",
    hasMath: true,
    intro:
      "Weathervane is a classic three-fabric block drafted on a six-unit grid. Four small star points spin out of each corner, four flying geese point in from the edges like the arms of a weathervane, and a big square anchors the middle. Everything is built from three familiar units — plain squares, half-square triangles and flying geese — so it sews up quickly, and the two arm rectangles behind each goose give the block its unmistakable turning motion.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The light fabric behind everything — the four outer corner squares, the light half of the eight small triangles and the sky corners on each flying goose.",
      },
      {
        id: "star",
        label: "Star points & centre (Fabric B)",
        defaultFabric: "B",
        hint: "Your boldest fabric: the eight small triangle points, the four squares they wrap around and the large square at the centre of the block.",
      },
      {
        id: "vane",
        label: "Weathervane arms (Fabric C)",
        defaultFabric: "C",
        hint: "The medium fabric forming the turning arms — the four flying geese pointing out of the block plus the four rectangles that sit between each goose and the centre square.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Weathervane block — set sashing to 0\" on the previous step if you want the star points of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },

  {
    id: "wishing-ring",
    name: "Wishing Ring",
    hasMath: true,
    intro:
      "Wishing Ring is a friendly two-fabric 25-patch: five rows of five patches built from nothing but plain squares and eight half-square triangles. The dark patches step around the block while the light squares and triangle halves open up a ring through the middle — hence the name. It is a perfect second or third block for a new quilter, and set edge to edge the corner triangles of four blocks meet to make a bonus on-point square at every intersection.",
    sections: [
      {
        id: "dark",
        label: "Ring fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The darker of your two fabrics — the twelve plain squares that step around the block plus the dark half of all eight triangle units.",
      },
      {
        id: "light",
        label: "Background fabric (Fabric B)",
        defaultFabric: "B",
        hint: "The lighter fabric — the five plain squares (centre, mid-edges and top/bottom middle) plus the light half of all eight triangle units, which together form the ring.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Wishing Ring block — set sashing to 0\" on the previous step if you want the corner triangles of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },

  {
    id: "alaska-homestead",
    name: "Alaska Homestead",
    hasMath: true,
    intro:
      "Alaska Homestead is a crisp three-fabric 3×3 block. Four half-square-triangle corners aim their accent triangles IN toward the middle, four two-patch edge rectangles put a bold bar on the OUTSIDE of every side, and a single plain square anchors the centre. The corner triangles and the centre square read as a large diamond, while the four outer bars frame it like the walls of a cabin. Only two unit types to make — HSTs and half-and-half rectangles — so it sews up fast while still looking far more complex than it is.",
    sections: [
      {
        id: "bg",
        label: "Background (Fabric A)",
        defaultFabric: "A",
        hint: "The light/calm fabric — the outer half of each corner triangle unit plus the INNER half of each of the four edge rectangles. Pick something low-contrast so the other two fabrics pop.",
      },
      {
        id: "points",
        label: "Corner triangles (Fabric B)",
        defaultFabric: "B",
        hint: "The four large triangles in the block corners, all pointing in toward the centre. This is the fabric that draws the big diamond.",
      },
      {
        id: "accent",
        label: "Centre & outer bars (Fabric C)",
        defaultFabric: "C",
        hint: "The centre square plus the OUTER half of each of the four edge rectangles — four bold bars around the frame of the block.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "D",
        hint: "Optional strips of fabric that separate each Alaska Homestead block — set sashing to 0\" on the previous step if you want the corner triangles of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "E" },
    ],
  },


  {
    id: "blazing-arrows",
    name: "Blazing Arrows",
    hasMath: true,
    supportsAlternate: true,
    intro:
      "Blazing Arrows is a bold two-fabric block drafted on a four-unit grid: four corner half-square triangles, four flying geese on the sides and one big hourglass in the middle. What makes it sing is the reversal — the top and bottom geese are DARK on a light sky, while the left and right geese are LIGHT on a dark sky, so the block reads as four arrows blazing out from the centre. Only three unit types to make, and set edge to edge the arrow tips of neighbouring blocks chase each other across the whole quilt.",
    sections: [
      {
        id: "arrow",
        label: "Arrow fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The darker, bolder fabric: the inner half of all four corner triangles, the top and bottom arrows, the sky behind the left and right arrows, and the left/right triangles of the centre hourglass.",
      },
      {
        id: "bg",
        label: "Background fabric (Fabric B)",
        defaultFabric: "B",
        hint: "The lighter fabric: the outer half of all four corner triangles, the sky behind the top and bottom arrows, the left and right arrows themselves, and the top/bottom triangles of the centre hourglass.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "C",
        hint: "Optional strips of fabric that separate each Blazing Arrows block — set sashing to 0\" on the previous step if you want the arrow tips of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "D" },
    ],
  },
  {
    id: "apple-pie",
    name: "Apple Pie",
    hasMath: true,
    intro:
      "Apple Pie is a four-fabric block drafted on a six-unit grid and set out like a nine-patch of big 2-unit units. Each of the four corners is a pair of flying geese, and all eight geese point IN toward the middle — arranged as a pinwheel so the block spins. Four bar rectangles frame the centre square like a lattice pie crust, and the big open centre is the perfect spot for a feature print. Only two unit types to make: flying geese and plain rectangles.",
    sections: [
      {
        id: "bg",
        label: "Background fabric (Fabric A)",
        defaultFabric: "A",
        hint: "The light fabric behind everything — the sky corners on all eight flying geese and the outer half of each of the four edge units.",
      },
      {
        id: "points",
        label: "Geese triangles (Fabric B)",
        defaultFabric: "B",
        hint: "The fabric that forms the eight big triangles in the corners. Pick something with a clear step up in value from the background so the pinwheel of points reads clearly.",
      },
      {
        id: "bar",
        label: "Bars around the centre (Fabric C)",
        defaultFabric: "C",
        hint: "The four rectangles that frame the centre square on all four sides — your boldest fabric works well here, since these bars are what read as the lattice crust.",
      },
      {
        id: "centre",
        label: "Centre square (Fabric D)",
        defaultFabric: "D",
        hint: "The large square at the heart of the block — a third of the block wide. Ideal for a feature print, a fussy-cut motif or a soft tone that lets the geese take over.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Apple Pie block — set sashing to 0\" on the previous step if you want the geese points of neighbouring blocks to meet.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "album-cross",
    name: "Album Cross",
    hasMath: true,
    intro:
      "Album Cross is a four-fabric nine-patch drafted on a six-unit grid. Four plain edge squares form a bold cross around the centre. Each corner is one large half-square triangle with a small accent square added at the inner point of its background half.",
    sections: [
      {
        id: "cross",
        label: "Cross squares (Fabric A)",
        defaultFabric: "A",
        hint: "The four large plain squares at the top, bottom, left and right. These make the arms of the cross.",
      },
      {
        id: "bg",
        label: "Centre & corner background (Fabric B)",
        defaultFabric: "B",
        hint: "The large centre square and the inner half of each large corner triangle unit. A calm, lighter fabric keeps the cross easy to see.",
      },
      {
        id: "outer",
        label: "Outer corner fabric (Fabric C)",
        defaultFabric: "C",
        hint: "One large, uninterrupted triangle across each outer corner unit.",
      },
      {
        id: "accent",
        label: "Inner corner squares (Fabric D)",
        defaultFabric: "D",
        hint: "The four small squares nearest the centre. Choose a fabric that stands apart from both corner fabrics.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "E",
        hint: "Optional strips of fabric that separate each Album Cross block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "arkansas-crossroads",
    name: "Arkansas Crossroads",
    hasMath: true,
    // Rotation-only setting: the alternating quarter turn makes the triangle
    // corners meet as secondary stars and a chain/checkerboard. Piece counts
    // never change between settings.
    layouts: ["alternating"],
    intro:
      "Arkansas Crossroads is a 4×4 block built from four 2×2 quadrants: two four-patches of alternating squares and two quadrants of solid squares paired with half-square triangles. Keep every block facing the same way for diagonal chains across the quilt, or pick the alternating turn to rotate every other block a quarter turn — a secondary star and checkerboard appear where the blocks meet. Optional sashing can separate the blocks.",
    sections: [
      { id: "diag", label: "Diagonal squares (Fabric A)", defaultFabric: "A", hint: "The 4 solid squares running corner to corner through the two triangle quadrants." },
      { id: "patchLight", label: "Four-patch light squares (Fabric B)", defaultFabric: "B", hint: "2 squares in each four-patch quadrant (4 per block)." },
      { id: "patchDark", label: "Four-patch dark squares (Fabric C)", defaultFabric: "C", hint: "The other 2 squares in each four-patch quadrant (4 per block)." },
      { id: "point", label: "Triangle points (Fabric D)", defaultFabric: "D", hint: "The coloured half of the 4 half-square triangles." },
      { id: "hstBg", label: "Triangle background (Fabric E)", defaultFabric: "E", hint: "The light half of the 4 half-square triangles — it sits next to the diagonal squares." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "F", hint: "Optional strips between blocks — set sashing to 0\" on the previous step if you don't want any." },
      borderSection,
    ],
  },
  {
    id: "attic-window",
    name: "Attic Window",
    hasMath: true,
    intro: "A large square pane sits above a bottom sill and beside a left casing. Choose contrasting light and dark fabrics for the casing and sill to create depth. A half-square triangle at the bottom-left gives the appearance of a 45° miter using straight seams — no set-in seams. Add sashing to separate the windows, or leave it at 0\" for an edge-to-edge shadowbox quilt.",
    sections: [
      { id: "pane", label: "Pane", defaultFabric: "A", hint: "The large top-right square — ideal for a favourite print. It finishes at two-thirds of the block size." },
      { id: "casing", label: "Left casing", defaultFabric: "B", hint: "The vertical shadow and upper-left half of the miter. Contrast it with the sill for a dimensional effect." },
      { id: "sill", label: "Bottom sill", defaultFabric: "C", hint: "The horizontal shadow and lower-right half of the miter. Choose a lighter or darker fabric than the casing." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional separation between windows. Set sashing to 0\" for the edge-to-edge shadowbox effect." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "chocolate-cake",
    name: "Chocolate Cake",
    hasMath: true,
    intro: "Four on-point corner diamonds surround a framed centre square, with flying-geese points facing outward on each side. Choose four contrasting fabrics to highlight the diamonds, continuous framing bars, centre and background. Optional sashing separates the blocks; without it, the corner diamonds and points link across the quilt.",
    sections: [
      { id: "frame", label: "Corner diamonds & framing bars", defaultFabric: "A", hint: "Four dark diamonds and four continuous bars around the centre." },
      { id: "points", label: "Outward triangle points", defaultFabric: "B", hint: "Four flying-geese triangles facing the block edges." },
      { id: "center", label: "Centre square", defaultFabric: "C", hint: "One unpieced square in the middle." },
      { id: "background", label: "Background", defaultFabric: "D", hint: "The triangles around the diamonds and flying-geese wings." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "E", hint: "Optional separation; set to 0 for an edge-to-edge quilt." },
      { ...borderSection, defaultFabric: "F" },
    ],
  },
  {
    id: "art-square",
    name: "Art Square",
    hasMath: true,
    intro: "One continuous centre square sits on point against eight background triangles, framed by four corner squares in a separate third fabric. Piece the corner setting triangles first, then join opposite pairs to the centre with straight seams. Optional sashing separates the blocks; without it, corner squares meet in four-patches across the quilt.",
    sections: [
      { id: "center", label: "On-point centre square", defaultFabric: "A", hint: "One continuous square, cut on straight grain and turned diagonally." },
      { id: "background", label: "Background triangles", defaultFabric: "B", hint: "Eight triangles surrounding the centre diamond." },
      { id: "corners", label: "Four corner squares", defaultFabric: "C", hint: "A third fabric, independent of the centre and background." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; leave at 0 for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },  {
    id: "brick-work",
    name: "Brick Work",
    hasMath: true,
    intro: "A traditional on-point block (also called Roman Cross or Chicago Pavement): four continuous brick bars frame a centre diamond of accent squares around one long background bar, with an accent square pointing out from every side. Pieces are cut on straight grain, sewn in diagonal rows and squared up with setting and corner triangles: straight seams only, no Y-seams. Optional sashing separates the blocks; without it, the accent tips meet at the block edges.",
    sections: [
      { id: "bars", label: "Brick bars", defaultFabric: "A", hint: "Four continuous 1×3 bars per block, cut as single rectangles." },
      { id: "squares", label: "Accent squares", defaultFabric: "B", hint: "Eight squares per block: four inside the centre diamond and four outer tips." },
      { id: "background", label: "Background", defaultFabric: "C", hint: "The long centre bar, two centre squares and all setting and corner triangles." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional; leave at 0 for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },

  {
    id: "x-marks-the-chain",
    name: "X Marks the Chain",
    hasMath: true,
    intro:
      "Originally designed in QuiltButler's Custom Block Studio. An X block — a plain centre square with four diamond arms — alternates checkerboard-style with a chain block of corner and accent squares, so the X arms and chain links weave a secondary design across the quilt top. The two-block layout flexes to your block size, border and finished quilt size; the preview's block count is never fixed. Optional sashing separates the blocks; without it, the chain corners meet in four-patches.",
    sections: [
      { id: "center", label: "X block centre square", defaultFabric: "A", hint: "The plain 2×2 square in the middle of every X block." },
      { id: "points", label: "X diamond arms", defaultFabric: "B", hint: "Twelve half-square triangle halves per X block that meet as four diamonds." },
      { id: "background", label: "Background (both blocks)", defaultFabric: "C", hint: "The triangles around the X arms and the bars of the chain block." },
      { id: "chainCenter", label: "Chain block centre", defaultFabric: "D", hint: "The plain 2×2 square in the middle of every chain block." },
      { id: "chainAccent", label: "Chain accent squares", defaultFabric: "E", hint: "Four squares on the inner diagonals of each chain block." },
      { id: "chainCorners", label: "Chain corner squares", defaultFabric: "F", hint: "Four corner squares per chain block — they meet in four-patches when blocks touch." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "G", hint: "Optional; leave at 0 for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "H" },
    ],
  },
  {
    id: "whirlwind-waltz",
    name: "Whirlwind Waltz",
    hasMath: true,
    intro:
      "Originally created in QuiltButler's Custom Block Studio — we turned it into a permanent built-in pattern for everyone. A spinning four-arm star block alternates checkerboard-style with an arrow block whose arms point outward, so the two whirl around each other and the corner squares meet in little four-patches across the quilt. Both blocks are 6×6 grids built from four straight-seam quadrants. The layout flexes to your block size, border and finished quilt size; optional sashing separates the blocks.",
    sections: [
      { id: "background", label: "Background (both blocks)", defaultFabric: "B", hint: "Everything around the arms in both blocks." },
      { id: "starArms1", label: "Star arms 1", defaultFabric: "A", hint: "Top-left and bottom-right arms of the spinning star block." },
      { id: "starArms2", label: "Star arms 2", defaultFabric: "D", hint: "Top-right and bottom-left arms of the spinning star block." },
      { id: "starCorners1", label: "Star corner squares 1", defaultFabric: "C", hint: "Top-left and bottom-right corners of the star block." },
      { id: "starCorners2", label: "Star corner squares 2", defaultFabric: "E", hint: "Top-right and bottom-left corners of the star block." },
      { id: "arrowArms1", label: "Arrow arms 1", defaultFabric: "C", hint: "Top-left and bottom-right arms of the arrow block." },
      { id: "arrowArms2", label: "Arrow arms 2", defaultFabric: "E", hint: "Top-right and bottom-left arms of the arrow block." },
      { id: "arrowCorners1", label: "Arrow corner squares 1", defaultFabric: "A", hint: "Top-left and bottom-right corners of the arrow block." },
      { id: "arrowCorners2", label: "Arrow corner squares 2", defaultFabric: "D", hint: "Top-right and bottom-left corners of the arrow block." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "F", hint: "Optional; leave at 0 for edge-to-edge blocks." },
      { ...borderSection, defaultFabric: "G" },
    ],
  },
  {
    id: "album-five-patch",
    name: "Album 5 Patch",
    hasMath: true,
    intro: "Three continuous centre rails sit on point inside four accent bars, with light setting triangles and inward-facing dark corner triangles. Cut rails and bars on straight grain; their diagonal appearance comes from turning the pieced square, not cutting bias strips. Full-size cutting templates preserve the exact proportions and quarter-inch seams. Optional sashing separates blocks.",
    sections: [
      { id: "dark", label: "Outer centre rails & corner triangles", defaultFabric: "A", hint: "Two continuous centre rails and the inward-facing half of each corner HST." },
      { id: "light", label: "Middle rail & setting triangles", defaultFabric: "B", hint: "The middle centre rail, light corner halves and all setting triangles." },
      { id: "bars", label: "Four diagonal accent bars", defaultFabric: "C", hint: "Four unpieced rectangles surrounding the centre square." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional separation; leave at 0 for an edge-to-edge quilt." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "alaska",
    name: "Alaska",
    hasMath: true,
    intro: "A central nine-patch with a light-and-dark hourglass is surrounded by four diamonds, split-triangle side units and diagonal corner squares. Seven fabric roles preserve the layered, symmetrical design. Alaska is a separate block from Alaska Homestead; add optional sashing or join blocks edge to edge.",
    sections: [
      { id: "dark", label: "Inner dark triangles", defaultFabric: "A", hint: "Central corner triangles and the left/right hourglass triangles." },
      { id: "light", label: "Inner light triangles", defaultFabric: "B", hint: "Central corner triangles and the top/bottom hourglass triangles." },
      { id: "cross", label: "Four central cross squares", defaultFabric: "C" },
      { id: "peach", label: "Outer contrast 1", defaultFabric: "D", hint: "One half of the outer corners and alternating large side triangles." },
      { id: "coral", label: "Outer contrast 2", defaultFabric: "E", hint: "The other half of the outer corners and alternating large side triangles." },
      { id: "diamond", label: "Four outer diamonds", defaultFabric: "F", hint: "Each diamond is formed by two matching quarter-square triangles." },
      { id: "edge", label: "Outer edge triangles", defaultFabric: "G", hint: "Eight quarter-square triangles along the block edges." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "H" },
      { ...borderSection, defaultFabric: "I" },
    ],
  },
  {
    id: "fifty-four-forty-or-fight",
    name: "54-40 or Fight",
    hasMath: true,
    intro: "A historic 3×3 star block featuring 5 four-patches and 4 triangle-in-a-square (V-block) units that create sharp star points and a secondary lattice design.",
    sections: [
      { id: "points", label: "Star Points (8 per block)", defaultFabric: "A", hint: "Four mirror-image pairs of narrow side triangles. These are not ordinary half-square triangles." },
      { id: "accent", label: "Four-Patch Contrast (10 squares per block)", defaultFabric: "B" },
      { id: "background", label: "Background (4 center triangles + 10 squares)", defaultFabric: "C" },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional strips; leave at 0 for the secondary lattice." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "domino-chicken-foot",
    name: "Domino Chicken Foot",
    hasMath: true,
    // Rotation-only: an alternating quarter turn links the teal claws and plum
    // arches into secondary medallions. Piece counts never change.
    layouts: ["alternating"],
    intro:
      "Domino Chicken Foot is a 5×5 block with a plum ring around a cream centre, cream squares at the middle of each edge, and teal triangle claws reaching out from the corners like domino chicken-foot tiles. Keep every block straight for an even lattice, or pick the alternating turn to rotate every other block a quarter turn so the claws and arches link into new medallions. Optional sashing can separate the blocks.",
    sections: [
      { id: "bg", label: "Background (Fabric A)", defaultFabric: "A", hint: "The centre square, the 4 edge-centre squares and the light half of 8 triangles." },
      { id: "primary", label: "Ring & arches (Fabric B)", defaultFabric: "B", hint: "The ring around the centre (two continuous bars plus two squares) and half of 8 triangles." },
      { id: "accent", label: "Claws (Fabric C)", defaultFabric: "C", hint: "The triangle points at the corners and sides that reach outward." },
      { id: "sashing", label: "Sashing between blocks", defaultFabric: "D", hint: "Optional strips between blocks — set sashing to 0\" on the previous step if you don't want any." },
      { ...borderSection, defaultFabric: "E" },
    ],
  },
  {
    id: "butlers-trellis",
    name: "Butler's Trellis",
    hasMath: true,
    intro:
      "Originally created in QuiltButler's Custom Block Studio. We loved the way the outer lattice and cornerstone frames emerged across the quilt top so much that we turned it into a permanent built-in pattern for everyone.",
    sections: [
      {
        id: "bg",
        label: "Lattice background (Fabric A)",
        defaultFabric: "A",
        hint: "The outer lattice around each block — cut as continuous 1×2 rectangles plus one square in every corner unit. Blocks join so this reads as a trellis across the whole quilt.",
      },
      {
        id: "corners",
        label: "Corner squares (Fabric B)",
        defaultFabric: "B",
        hint: "One small square in each outer corner. Four blocks meet to make a larger 2×2 cornerstone.",
      },
      {
        id: "bars",
        label: "Outer bars (Fabric C)",
        defaultFabric: "C",
        hint: "The four 1×2 bars in the middle of each block edge. Neighbouring blocks join them into a longer bar.",
      },
      {
        id: "ringLight",
        label: "Diamond light (Fabric D)",
        defaultFabric: "D",
        hint: "The light half of the 20 two-triangle squares — forms the diamond around the centre and the small outer points.",
      },
      {
        id: "ringDark",
        label: "Diamond band (Fabric E)",
        defaultFabric: "E",
        hint: "The dark half of the two-triangle squares — the narrow band that outlines the diamond.",
      },
      {
        id: "inner",
        label: "Inner bars (Fabric F)",
        defaultFabric: "F",
        hint: "The four 1×2 bars hugging the centre square on all four sides.",
      },
      {
        id: "center",
        label: "Centre square (Fabric G)",
        defaultFabric: "G",
        hint: "One large 2×2 focal square in the middle of every block.",
      },
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "H",
        hint: "Optional strips that separate each block — set sashing to 0\" on the previous step to let the lattice join up across the quilt.",
      },
      { ...borderSection, defaultFabric: "I" },
    ],
  },
  {
    id: "custom-block",
    name: "Design Your Own Block",
    hasMath: true,
    intro:
      "Draw your own block on a grid from 2×2 up to 8×8 using plain squares, two-triangle and four-triangle units, snipped corners, squares on point, long triangles and halves. QuiltButler works out the cutting list, yardage and sewing order from whatever you draw — then you can vary how the block is set across the quilt.",

    sections: [
      {
        id: "sashing",
        label: "Sashing between blocks",
        defaultFabric: "Y",
        hint: "Optional strips of fabric that separate each block — set sashing to 0\" on the previous step if you don't want any.",
      },
      { ...borderSection, defaultFabric: "Z" },
    ],
  },
];


/**
 * Filter metadata for every pattern, kept in one table so it can be audited
 * at a glance (and unit-tested against the section list). `fabricCount` must
 * equal the distinct default fabrics across both blocks, excluding sashing/cornerstone/border.
 */
export const PATTERN_META: Record<string, PatternMeta> = {
  "farmers-daughter": { skill: "confident", fabricCount: 3, techniques: ["squares", "flip", "strips"] },
  "string-block": { skill: "intermediate", fabricCount: 9, techniques: ["strips", "foundation"] },
  "georgia": { skill: "beginner", fabricCount: 3, techniques: ["squares", "hst"] },
  "rattan-diamonds": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst", "qst"] },
  "kisses-and-rings": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst", "flip"] },
  "pinwheel-garden": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst", "geese"] },
  "stepping-cubes": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] },
  "diamond-weave": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] },
  "twinkle-lattice": { skill: "beginner", fabricCount: 4, techniques: ["squares", "hst"] },
  "wyoming-valley": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] },
  "practical-orchard": { skill: "beginner", fabricCount: 2, techniques: ["squares", "qst"] },
  "double-nine-patch": { skill: "confident", fabricCount: 5, techniques: ["squares"] },
  "union-square": { skill: "confident", fabricCount: 4, techniques: ["squares", "hst", "qst"] },
  "flying-dutchman": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst"] },
  "grecian-square": { skill: "beginner", fabricCount: 4, techniques: ["squares", "hst"] },
  "pinwheel-parlor": { skill: "intermediate", fabricCount: 7, techniques: ["squares", "hst", "qst", "sis", "strips"] },
  "dakota-gold": { skill: "confident", fabricCount: 5, techniques: ["squares", "hst"] },
  "sawtooth": { skill: "confident", fabricCount: 4, techniques: ["squares", "hst", "sis"] },
  "hovering-hawks": { skill: "beginner", fabricCount: 3, techniques: ["squares", "hst"] },
  "indian-puzzle": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst", "geese", "sis"] },
  "eccentric-star": { skill: "beginner", fabricCount: 3, techniques: ["squares", "hst"] },
  "fancy-contrary-wife": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst", "qst"] },
  "five-spot": { skill: "intermediate", fabricCount: 5, techniques: ["squares", "sis", "onpoint"] },
  "eight-hands-around": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst", "geese"] },
  "wedding-rings": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst"] },
  "kansas-star": { skill: "confident", fabricCount: 3, techniques: ["squares", "sis"] },
  "bird-nest": { skill: "intermediate", fabricCount: 6, techniques: ["squares", "hst", "sis", "onpoint"] },
  "broken-wheel": { skill: "confident", fabricCount: 3, techniques: ["squares", "sis"] },
  "dumbbell": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst", "geese", "sis"] },
  "fools-square": { skill: "confident", fabricCount: 4, techniques: ["squares", "hst"] },
  "country-roads": { skill: "confident", fabricCount: 4, techniques: ["squares", "hst"] },
  "walls-of-jericho": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst"] },
  "contrary-wife": { skill: "beginner", fabricCount: 4, techniques: ["squares", "hst"] },
  "duck-and-duckling": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst"] },
  "nine-patch": { skill: "beginner", fabricCount: 2, techniques: ["squares", "strips"] },
  "hst": { skill: "beginner", fabricCount: 2, techniques: ["hst"] },
  "simple-squares": { skill: "beginner", fabricCount: 1, techniques: ["squares"], precut: "fat-quarter" },
  "rail-fence": { skill: "beginner", fabricCount: 3, techniques: ["strips"], precut: "jelly-roll" },
  "log-cabin": { skill: "confident", fabricCount: 3, techniques: ["strips"] },
  "ohio-star": { skill: "confident", fabricCount: 3, techniques: ["squares", "qst"] },
  "flying-geese": { skill: "confident", fabricCount: 2, techniques: ["geese"] },
  "disappearing-nine-patch": { skill: "confident", fabricCount: 2, techniques: ["squares"] },
  "squares-on-point": { skill: "confident", fabricCount: 2, techniques: ["sis"] },
  "pinwheel": { skill: "beginner", fabricCount: 2, techniques: ["hst"] },
  "double-pinwheel": { skill: "confident", fabricCount: 2, techniques: ["hst"] },
  "plus-block": { skill: "beginner", fabricCount: 2, techniques: ["squares"] },
  "churn-dash": { skill: "confident", fabricCount: 4, techniques: ["hst", "squares"] },
  "bear-paw": { skill: "intermediate", fabricCount: 4, techniques: ["hst", "squares"] },
  "irish-chain": { skill: "confident", fabricCount: 2, techniques: ["squares", "strips"] },
  "sawtooth-star": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst"] },
  "friendship-star": { skill: "beginner", fabricCount: 3, techniques: ["hst", "squares"] },
  "snowball-block": { skill: "beginner", fabricCount: 2, techniques: ["flip", "squares"] },
  "four-patch": { skill: "beginner", fabricCount: 4, techniques: ["squares"] },
  "streak-of-lightning": { skill: "beginner", fabricCount: 2, techniques: ["hst"] },
  "bow-tie": { skill: "confident", fabricCount: 3, techniques: ["squares", "onpoint"] },
  "shoofly": { skill: "beginner", fabricCount: 2, techniques: ["hst", "squares"] },
  "jacobs-ladder": { skill: "confident", fabricCount: 3, techniques: ["hst", "squares"] },
  "autumn-tints": { skill: "beginner", fabricCount: 4, techniques: ["squares"] },
  "card-trick": { skill: "intermediate", fabricCount: 5, techniques: ["hst", "qst"] },
  "oh-susannah": { skill: "confident", fabricCount: 3, techniques: ["hst", "squares"] },
  "twin-star": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "qst"] },
  "star-and-cross": { skill: "beginner", fabricCount: 4, techniques: ["squares"] },
  "idaho-beauty": { skill: "advanced", fabricCount: 3, techniques: ["squares", "geese", "flip", "sis"] },
  "checkerboard": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "qst", "onpoint"] },
  "cabin-in-the-cotton": { skill: "confident", fabricCount: 4, techniques: ["strips"] },
  "fancy-stripe": { skill: "confident", fabricCount: 2, techniques: ["hst"] },
  "maple-star": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "geese", "flip"] },
  "love-in-a-mist": { skill: "intermediate", fabricCount: 3, techniques: ["squares", "hst", "flip", "sis"] },
  "four-x-star": { skill: "intermediate", fabricCount: 4, techniques: ["hst", "squares"] },
  "antique-tile": { skill: "confident", fabricCount: 5, techniques: ["squares"] },
  "economy-block": { skill: "confident", fabricCount: 3, techniques: ["squares", "sis"] },
  "california-quilt": { skill: "advanced", fabricCount: 4, techniques: ["squares", "geese", "flip", "sis"] },
  "clowns-choice": { skill: "confident", fabricCount: 2, techniques: ["squares", "qst"] },
  "corner-beam": { skill: "confident", fabricCount: 2, techniques: ["flip", "squares"] },
  "four-queens": { skill: "advanced", fabricCount: 3, techniques: ["hst", "geese", "flip", "squares"] },
  "four-xs": { skill: "intermediate", fabricCount: 5, techniques: ["onpoint", "squares"] },
  "broken-dishes": { skill: "beginner", fabricCount: 3, techniques: ["hst"] },
  "rolling-stone": { skill: "confident", fabricCount: 3, techniques: ["squares", "sis"] },
  "summer-winds": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "hst", "geese", "flip"] },
  "swing-in-the-center": { skill: "advanced", fabricCount: 3, techniques: ["squares", "hst", "geese", "flip", "sis"] },
  "tippecanoe-and-tyler-too": { skill: "confident", fabricCount: 4, techniques: ["hst"] },
  "tulip-lady-fingers": { skill: "confident", fabricCount: 3, techniques: ["hst", "squares"] },
  "weathervane": { skill: "intermediate", fabricCount: 3, techniques: ["hst", "geese", "squares"] },
  "wishing-ring": { skill: "confident", fabricCount: 2, techniques: ["hst", "squares"] },
  "alaska-homestead": { skill: "confident", fabricCount: 3, techniques: ["hst", "squares"] },
  "alaska": { skill: "intermediate", fabricCount: 7, techniques: ["squares", "hst", "qst", "onpoint"] },
  "blazing-arrows": { skill: "intermediate", fabricCount: 2, techniques: ["hst", "qst", "geese"] },
  "apple-pie": { skill: "intermediate", fabricCount: 4, techniques: ["geese", "squares"] },
  "art-square": { skill: "confident", fabricCount: 3, techniques: ["squares", "sis", "onpoint"] },
  "brick-work": { skill: "intermediate", fabricCount: 3, techniques: ["squares", "onpoint"] },
  "x-marks-the-chain": { skill: "confident", fabricCount: 6, techniques: ["squares", "hst"] },
  "whirlwind-waltz": { skill: "confident", fabricCount: 5, techniques: ["squares", "hst"] },
  "album-five-patch": { skill: "intermediate", fabricCount: 3, techniques: ["strips", "hst", "onpoint"] },
  "album-cross": { skill: "confident", fabricCount: 4, techniques: ["squares", "onpoint"] },
  "butlers-trellis": { skill: "intermediate", fabricCount: 7, techniques: ["hst", "squares"] },
  "arkansas-crossroads": { skill: "confident", fabricCount: 5, techniques: ["hst", "squares"] },
  "attic-window": { skill: "confident", fabricCount: 3, techniques: ["squares", "hst"] },
  "chocolate-cake": { skill: "intermediate", fabricCount: 4, techniques: ["squares", "geese", "sis"] },
  "fifty-four-forty-or-fight": { skill: "intermediate", fabricCount: 3, techniques: ["squares", "onpoint"] },
  "domino-chicken-foot": { skill: "confident", fabricCount: 3, techniques: ["hst", "squares"] },
  // Metadata for the user-designed block is nominal: the real fabric count and
  // techniques depend on what the user draws, and the tile is surfaced through
  // its own entry point rather than the filterable pattern grid.
  "custom-block": { skill: "confident", fabricCount: 2, techniques: ["squares", "hst", "onpoint", "flip"] },
};


/**
 * Block family per pattern, kept beside PATTERN_META. A pattern may sit in
 * more than one family (Ohio Star is a star drafted as a nine-patch).
 */
export const PATTERN_FAMILIES: Record<string, BlockFamily[]> = {
  "nine-patch": ["ninepatch"],
  "farmers-daughter": ["star", "ninepatch"],
  "string-block": ["geometric"],
  "georgia": ["geometric"],
  "rattan-diamonds": ["diamond"],
  "kisses-and-rings": ["cross"],
  "pinwheel-garden": ["pinwheel"],
  "stepping-cubes": ["geometric"],
  "diamond-weave": ["geometric"],
  "twinkle-lattice": ["geometric"],
  "wyoming-valley": ["star"],
  "practical-orchard": ["ninepatch"],
  "double-nine-patch": ["ninepatch"],
  "union-square": ["star"],
  "flying-dutchman": ["pinwheel"],
  "grecian-square": ["ninepatch"],
  "pinwheel-parlor": ["pinwheel"],
  "dakota-gold": ["cross"],
  "sawtooth": ["diamond"],
  "hovering-hawks": ["geometric"],
  "indian-puzzle": ["star"],
  "eccentric-star": ["star"],
  "fancy-contrary-wife": ["ninepatch"],
  "five-spot": ["diamond", "cross"],
  "eight-hands-around": ["star"],
  "wedding-rings": ["geometric"],
  "kansas-star": ["star", "diamond"],
  "bird-nest": ["diamond", "cross"],
  "broken-wheel": ["ninepatch"],
  "dumbbell": ["star"],
  "fools-square": ["cross"],
  "country-roads": ["cross", "chain"],
  "walls-of-jericho": ["cross"],
  "contrary-wife": ["ninepatch"],
  "duck-and-duckling": ["cross"],
  "hst": ["onepatch"],
  "simple-squares": ["onepatch"],
  "rail-fence": ["logcabin"],
  "log-cabin": ["logcabin"],
  "ohio-star": ["star", "ninepatch"],
  "flying-geese": ["onepatch"],
  "disappearing-nine-patch": ["ninepatch"],
  "squares-on-point": ["diamond"],
  "pinwheel": ["pinwheel"],
  "double-pinwheel": ["pinwheel"],
  "plus-block": ["cross"],
  "churn-dash": ["ninepatch"],
  "bear-paw": ["cross"],
  "irish-chain": ["chain"],
  "sawtooth-star": ["star"],
  "friendship-star": ["star", "ninepatch"],
  "snowball-block": ["onepatch"],
  "four-patch": ["onepatch"],
  "streak-of-lightning": ["geometric"],
  "bow-tie": ["geometric"],
  "shoofly": ["ninepatch"],
  "jacobs-ladder": ["chain"],
  "autumn-tints": ["geometric"],
  "card-trick": ["ninepatch", "geometric"],
  "oh-susannah": ["pinwheel"],
  "twin-star": ["star"],
  "star-and-cross": ["star", "cross"],
  "idaho-beauty": ["diamond"],
  "checkerboard": ["diamond"],
  "cabin-in-the-cotton": ["logcabin"],
  "fancy-stripe": ["geometric"],
  "maple-star": ["star"],
  "love-in-a-mist": ["ninepatch", "diamond"],
  "four-x-star": ["star"],
  "antique-tile": ["geometric"],
  "economy-block": ["diamond"],
  "california-quilt": ["star", "ninepatch"],
  "clowns-choice": ["ninepatch"],
  "corner-beam": ["geometric"],
  "four-queens": ["geometric"],
  "four-xs": ["geometric"],
  "broken-dishes": ["pinwheel"],
  "rolling-stone": ["ninepatch"],
  "summer-winds": ["star"],
  "swing-in-the-center": ["star"],
  "tippecanoe-and-tyler-too": ["pinwheel"],
  "tulip-lady-fingers": ["geometric"],
  "weathervane": ["star"],
  "wishing-ring": ["geometric"],
  "alaska-homestead": ["ninepatch"],
  "alaska": ["cross"],
  "blazing-arrows": ["geometric"],
  "apple-pie": ["ninepatch"],
  "art-square": ["diamond"],
  "brick-work": ["geometric"],
  "x-marks-the-chain": ["chain", "cross"],
  "whirlwind-waltz": ["pinwheel", "star"],
  "album-five-patch": ["cross"],
  "album-cross": ["cross"],
  "butlers-trellis": ["geometric"],
  "arkansas-crossroads": ["chain", "cross"],
  "attic-window": ["geometric"],
  "chocolate-cake": ["ninepatch", "diamond"],
  "fifty-four-forty-or-fight": ["star", "ninepatch"],
  "domino-chicken-foot": ["geometric"],
  "custom-block": ["geometric"],
};

const FALLBACK_META: PatternMeta = { skill: "confident", fabricCount: 3, techniques: ["squares"] };

/** Id of the user-designed block. It lives in the registry (so the calculator,
 *  diagrams and results page can resolve it like any other pattern) but is NOT
 *  part of the browsable pattern grid — it has its own entry point. */
export const CUSTOM_BLOCK_ID = "custom-block" as const;

/** Count fabrics, not separately adjustable roles or only the first block. */
export function countBlockFabrics(sections: PatternSection[]): number {
  return new Set(sections
    .filter((s) => !["sashing", "cornerstone", "border"].includes(s.id))
    .map((s) => s.defaultFabric)).size;
}

const ALL_PATTERNS: PatternDef[] = BASE_PATTERNS.map((p) => ({
  ...p,
  ...(PATTERN_META[p.id] ?? FALLBACK_META),
  families: PATTERN_FAMILIES[p.id] ?? ["geometric"],
  fabricCount: p.id === CUSTOM_BLOCK_ID ? FALLBACK_META.fabricCount : countBlockFabrics(p.sections),
}));

/** Every browsable pattern — what the picker grid and filters iterate. */
export const PATTERNS: PatternDef[] = ALL_PATTERNS
  .filter((p) => p.id !== CUSTOM_BLOCK_ID)
  .sort((a, b) => Number(b.id === "nine-patch") - Number(a.id === "nine-patch"));

/** The user-designed block definition. */
export const CUSTOM_BLOCK_PATTERN: PatternDef =
  ALL_PATTERNS.find((p) => p.id === CUSTOM_BLOCK_ID)!;

export function getPattern(id: PatternId | null): PatternDef | null {
  if (!id) return null;
  return ALL_PATTERNS.find((p) => p.id === id) ?? null;
}

/**
 * True when the pattern declares an optional sashing section. Pages should
 * use this instead of hardcoded pattern-id lists so newly added patterns
 * with sashing don't silently regress the "Your full quilt" preview or
 * border-default color math. See patterns-coverage.test for the guardrail.
 */
export function patternHasSashingSection(pattern: PatternDef | null): boolean {
  if (!pattern) return false;
  return pattern.sections.some((s) => s.id === "sashing");
}

/**
 * The fabrics a pattern actually uses = unique defaultFabric values across
 * all its sections (border included only when the user picked a border).
 * Returned in canonical order A, B, C, D.
 */
export function fabricsForPattern(pattern: PatternDef, includeBorder: boolean): FabricKey[] {
  const order: FabricKey[] = ALL_FABRIC_KEYS;
  const used = new Set<FabricKey>();
  pattern.sections.forEach((s) => {
    if (s.id === "border" && !includeBorder) return;
    used.add(s.defaultFabric);
  });
  return order.filter((f) => used.has(f));
}

/**
 * The default border fabric is the first letter NOT already used by any
 * active block section. This keeps the "Your full quilt" preview's border
 * color in lock-step with the swatch choices on FabricsPage — which always
 * offers the block fabrics + the next free accent letter. Without this,
 * patterns whose static border default (e.g. HST/Nine Patch "D") falls
 * outside the available swatches caused the preview to render a color the
 * user couldn't actually see selected.
 *
 * Pass hasSashing/hasCornerstones to exclude those section fabrics when
 * they're not active for the current size selection.
 */
export function getEffectiveBorderDefault(
  pattern: PatternDef,
  hasSashing: boolean,
  hasCornerstones: boolean,
): FabricKey {
  // The custom block owns A–X for its own pieces, so the border always sits
  // in the reserved Z slot (sashing takes Y).
  if (pattern.id === "custom-block") return "Z";
  if (pattern.id === "farmers-daughter") return pattern.sections.find(s => s.id === "border")!.defaultFabric;
  const order: FabricKey[] = ALL_FABRIC_KEYS;
  const used = new Set<FabricKey>();
  pattern.sections.forEach((s) => {
    if (s.id === "border") return;
    if (s.id === "sashing" && !hasSashing) return;
    if (s.id === "cornerstone" && !hasCornerstones) return;
    used.add(s.defaultFabric);
  });
  return order.find((f) => !used.has(f)) ?? "C";
}
