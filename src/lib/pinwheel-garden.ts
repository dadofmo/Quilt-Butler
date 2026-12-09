/** Pinwheel Garden reference: drawn on an 8×8 grid in which every shape spans
 * 2×2 cells, so it is built on a 4×4 MACRO grid (unit m = block / 4):
 *  - four m × m corner HSTs (corners/background),
 *  - four 2m × m flying geese (geese body, background sky) pointing at the centre,
 *  - a 2m × 2m pinwheel centre of four HSTs (pinwheel/background).
 * Seam notation as Twinkle Lattice: "\\" splits top-right (`tr`) / bottom-left
 * (`bl`); "/" splits top-left (`tl`) / bottom-right (`br`).
 * The block has quarter-turn symmetry only (no mirror): the whole block is the
 * top-left quadrant turned clockwise about the centre via (x, y) → (4 − y, x).
 * Background-to-background seams between units are kept: merging them would
 * make parallelograms that need set-in seams. */
export type PinwheelGardenRole = "background" | "pinwheel" | "geese" | "corners";
export const PINWHEEL_GARDEN_ROLES: readonly PinwheelGardenRole[] = ["background", "pinwheel", "geese", "corners"];
const A = "background", B = "pinwheel", C = "geese", D = "corners";

export type PinwheelGardenHst =
  | { kind: "hst"; unit: "corner" | "pinwheel"; row: number; col: number; seam: "\\"; tr: PinwheelGardenRole; bl: PinwheelGardenRole }
  | { kind: "hst"; unit: "corner" | "pinwheel"; row: number; col: number; seam: "/"; tl: PinwheelGardenRole; br: PinwheelGardenRole };
export type PinwheelGardenGoose = {
  kind: "goose"; side: "top" | "right" | "bottom" | "left"; points: "down" | "left" | "up" | "right";
  /** Macro cells covered, [row, col]. */
  cells: readonly [readonly [number, number], readonly [number, number]];
};

const BS = (unit: "corner" | "pinwheel", row: number, col: number, tr: PinwheelGardenRole, bl: PinwheelGardenRole): PinwheelGardenHst => ({ kind: "hst", unit, row, col, seam: "\\", tr, bl });
const SL = (unit: "corner" | "pinwheel", row: number, col: number, tl: PinwheelGardenRole, br: PinwheelGardenRole): PinwheelGardenHst => ({ kind: "hst", unit, row, col, seam: "/", tl, br });

/** The eight HST cells, read from the user's reference image and cell map. */
export const PINWHEEL_GARDEN_HSTS: readonly PinwheelGardenHst[] = [
  BS("corner", 0, 0, D, A), SL("corner", 0, 3, A, D), SL("corner", 3, 0, D, A), BS("corner", 3, 3, A, D),
  BS("pinwheel", 1, 1, B, A), SL("pinwheel", 1, 2, A, B), SL("pinwheel", 2, 1, B, A), BS("pinwheel", 2, 2, A, B),
];
/** The four flying geese; each body (geese fabric) points toward the block centre. */
export const PINWHEEL_GARDEN_GEESE: readonly PinwheelGardenGoose[] = [
  { kind: "goose", side: "top", points: "down", cells: [[0, 1], [0, 2]] },
  { kind: "goose", side: "right", points: "left", cells: [[1, 3], [2, 3]] },
  { kind: "goose", side: "bottom", points: "up", cells: [[3, 1], [3, 2]] },
  { kind: "goose", side: "left", points: "right", cells: [[1, 0], [2, 0]] },
];

/** Per block; no spares. */
export const PINWHEEL_GARDEN_COUNTS = {
  /** Background starter-size squares: 2 pair with pinwheel, 2 with corners, 4 are goose sky. */
  backgroundSquares: { pinwheelPairs: 2, cornerPairs: 2, gooseSky: 4, total: 8 },
  pinwheelStarters: 2,
  cornerStarters: 2,
  geeseLargeSquares: 1,
  cutPieces: 13,
  hsts: 8,
  geese: 4,
  patches: 28,
  /** Finished area in macro units². */
  area: { background: 8, pinwheel: 2, geese: 4, corners: 2 },
} as const;

type Point = [number, number];
export type PinwheelGardenUnit = "corner" | "goose" | "pinwheel";
export type PinwheelGardenPolygon = { role: PinwheelGardenRole; unit: PinwheelGardenUnit; turn: number; points: Point[] };

/** Top-left quadrant in macro units; the other three come by rotation. */
const QUADRANT: readonly { role: PinwheelGardenRole; unit: PinwheelGardenUnit; points: Point[] }[] = [
  { role: D, unit: "corner", points: [[0, 0], [1, 0], [1, 1]] },
  { role: A, unit: "corner", points: [[0, 0], [1, 1], [0, 1]] },
  { role: C, unit: "goose", points: [[1, 0], [3, 0], [2, 1]] },
  { role: A, unit: "goose", points: [[1, 0], [2, 1], [1, 1]] },
  { role: A, unit: "goose", points: [[3, 0], [3, 1], [2, 1]] },
  { role: B, unit: "pinwheel", points: [[1, 1], [2, 1], [2, 2]] },
  { role: A, unit: "pinwheel", points: [[1, 1], [2, 2], [1, 2]] },
];

/** Quarter turn clockwise about the block centre (y runs down the page). */
export const turnClockwise = ([x, y]: Point): Point => [4 - y, x];

export function pinwheelGardenPolygons(size: number): PinwheelGardenPolygon[] {
  const m = size / 4, out: PinwheelGardenPolygon[] = [];
  for (let turn = 0; turn < 4; turn++) for (const piece of QUADRANT) {
    let points = piece.points;
    for (let i = 0; i < turn; i++) points = points.map(turnClockwise);
    out.push({ role: piece.role, unit: piece.unit, turn, points: points.map(([x, y]): Point => [x * m, y * m]) });
  }
  return out;
}

const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;

export function pinwheelGardenDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("Pinwheel Garden requires a positive block size");
  const m = block / 4, starter = upEighth(m + 1);
  return {
    m,
    /** One size for every HST starter and every goose sky square. */
    starter,
    hstTrim: m + 0.5,
    /** No-waste goose square: twice the sky square less 1/2" keeps the method's
     *  proportions (exact formula is 2m + 1 1/4"; this is oversized to trim). */
    geeseLarge: 2 * starter - 0.5,
    geeseTrim: { w: 2 * m + 0.5, h: m + 0.5 },
    centreTrim: 2 * m + 0.5,
    blockTrim: block + 0.5,
  };
}

/** Human-readable description of one HST cell, with fabric letters. */
export function describePinwheelGardenHst(cell: PinwheelGardenHst, fabricOf: (role: PinwheelGardenRole) => string): string {
  return cell.seam === "\\"
    ? `HST, seam top-left to bottom-right: Fabric ${fabricOf(cell.tr)} top-right / Fabric ${fabricOf(cell.bl)} bottom-left`
    : `HST, seam bottom-left to top-right: Fabric ${fabricOf(cell.tl)} top-left / Fabric ${fabricOf(cell.br)} bottom-right`;
}
export const pinwheelGardenHstAt = (row: number, col: number): PinwheelGardenHst => {
  const cell = PINWHEEL_GARDEN_HSTS.find(c => c.row === row && c.col === col);
  if (!cell) throw new Error(`Pinwheel Garden has no HST at ${row},${col}`);
  return cell;
};
