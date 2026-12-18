import type { PatternId } from "@/lib/planner-store";

/**
 * Difficulty rating per pattern, on a 1–5 scale expressed as "yards".
 * 1 yard = beginner-friendly, 5 yards = most challenging.
 */
export const PATTERN_DIFFICULTY: Record<PatternId, 1 | 2 | 3 | 4 | 5> = {
  "double-nine-patch": 2,
  "union-square": 4,
  "flying-dutchman": 2,
  "grecian-square": 1,
  "practical-orchard": 1,
  "string-block": 3,
  "georgia": 3,
  "farmers-daughter": 3,
  "rattan-diamonds": 4,
  "kisses-and-rings": 3,
  "pinwheel-garden": 3,
  "stepping-cubes": 2,
  "diamond-weave": 3,
  "twinkle-lattice": 1,
  "wyoming-valley": 3,
  "pinwheel-parlor": 4,
  "dakota-gold": 3,
  "sawtooth": 3,
  "hovering-hawks": 2,
  "indian-puzzle": 3,
  "eccentric-star": 2,
  "fancy-contrary-wife": 3,
  "five-spot": 3,
  "eight-hands-around": 3,
  "wedding-rings": 2,
  "kansas-star": 2,
  "bird-nest": 3,
  "contrary-wife": 2,
  "walls-of-jericho": 3,
  "country-roads": 3,
  "fools-square": 4,
  dumbbell: 3,
  "broken-wheel": 2,
  "duck-and-duckling": 3,
  "custom-block": 3,
  "simple-squares": 1,
  "rail-fence": 1,
  "nine-patch": 2,
  "squares-on-point": 2,
  "plus-block": 2,
  hst: 3,
  "flying-geese": 3,
  pinwheel: 3,
  "double-pinwheel": 3,
  "disappearing-nine-patch": 4,
  "ohio-star": 4,
  "log-cabin": 5,
  "churn-dash": 4,
  "bear-paw": 4,
  "irish-chain": 2,
  "sawtooth-star": 4,
  "friendship-star": 3,
  "snowball-block": 3,
  "four-patch": 1,
  "streak-of-lightning": 3,
  "bow-tie": 2,
  shoofly: 2,
  "jacobs-ladder": 4,
  "autumn-tints": 1,
  "card-trick": 4,
  "oh-susannah": 3,
  "twin-star": 4,
  "star-and-cross": 1,
  "idaho-beauty": 4,
  checkerboard: 3,
  "cabin-in-the-cotton": 3,
  "fancy-stripe": 3,
  "maple-star": 4,
  "love-in-a-mist": 3,
  "four-x-star": 3,
  "antique-tile": 2,
  "economy-block": 1,
  "california-quilt": 3,
  "clowns-choice": 2,
  "corner-beam": 3,
  "four-queens": 5,
  "four-xs": 4,
  "broken-dishes": 1,
  "rolling-stone": 3,
  "summer-winds": 3,
  "swing-in-the-center": 3,
  "tippecanoe-and-tyler-too": 2,
  "tulip-lady-fingers": 2,
  weathervane: 3,
  "wishing-ring": 2,
  "alaska-homestead": 2,
  "alaska": 3,
  "blazing-arrows": 3,
  "apple-pie": 3,
  "album-cross": 2,
  "art-square": 2,
  "brick-work": 2,
  "x-marks-the-chain": 2,
  "whirlwind-waltz": 3,
  "album-five-patch": 3,
  "butlers-trellis": 3,
  "arkansas-crossroads": 2,
  "domino-chicken-foot": 2,
  "attic-window": 2,
  "chocolate-cake": 3,
  "fifty-four-forty-or-fight": 3,
};

interface Props {
  rating: 1 | 2 | 3 | 4 | 5;
  size?: number;
  className?: string;
}

/**
 * A little fabric-bolt icon. The fabric "unrolls" further to the right as
 * the difficulty rating increases (1 = barely unrolled, 5 = fully unrolled).
 */
export function FabricRollIcon({ rating, size = 28, className }: Props) {
  // Unroll length scales with rating. At 1 yard the tail is short; at 5 yards
  // the fabric streams nearly all the way across the icon.
  const tailLengths = { 1: 6, 2: 12, 3: 20, 4: 28, 5: 36 } as const;
  const tail = tailLengths[rating];

  // The bolt sits on the left; tail flows to the right.
  const boltCx = 12;
  const boltCy = 24;
  const boltR = 8;
  const tailY = boltCy - 4;
  const tailH = 8;
  const tailX = boltCx;

  return (
    <svg
      width={size}
      height={size * (40 / 56)}
      viewBox="0 0 56 40"
      role="img"
      aria-label={`Difficulty: ${rating} of 5`}
      className={className}
    >
      {/* Unrolled fabric tail */}
      <rect
        x={tailX}
        y={tailY}
        width={tail}
        height={tailH}
        fill="var(--primary)"
        opacity="0.85"
        rx="1"
      />
      {/* Subtle stripe on the tail to read as fabric */}
      <line
        x1={tailX}
        y1={boltCy}
        x2={tailX + tail}
        y2={boltCy}
        stroke="var(--primary-foreground)"
        strokeWidth="0.5"
        opacity="0.5"
      />
      {/* Bolt body (the rolled-up fabric) */}
      <circle
        cx={boltCx}
        cy={boltCy}
        r={boltR}
        fill="var(--primary)"
        stroke="var(--primary-foreground)"
        strokeWidth="0.75"
      />
      {/* Inner spool ring */}
      <circle
        cx={boltCx}
        cy={boltCy}
        r={boltR - 3}
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="0.75"
        opacity="0.7"
      />
      {/* Center spool dot */}
      <circle cx={boltCx} cy={boltCy} r="1" fill="var(--primary-foreground)" />
    </svg>
  );
}
