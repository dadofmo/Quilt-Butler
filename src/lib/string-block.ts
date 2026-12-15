/** String reference: a square block crossed by parallel strips running
 * top-left → bottom-right ("\"). Nine fabric regions, lettered from the
 * bottom-left corner to the top-right corner: a corner triangle, two narrow
 * strips, one wide band (twice as wide) that ends on the centre diagonal,
 * then four narrow strips and a second corner triangle.
 *
 * Coordinates: x runs right, y runs down, block = [0, S]². k = x − y, so the
 * centre diagonal is k = 0, the top-right corner k = S and the bottom-left
 * corner k = −S. Strips finish w = S / 8 measured across the strip, which is
 * r = S√2 / 8 along a block edge.
 *
 * Construction: single-section foundation piecing on drawn lines. Every block
 * edge is bias, so the foundation stabilises it and the lines fix the strip
 * widths. The block's only symmetry is a mirror across its anti-diagonal, so a
 * mirror image always equals a rotation: every setting is made by turning
 * identical blocks. Nothing here is ever drawn as a seam line or outline. */
export type StringRole =
  | "lowCorner" | "lowStrip2" | "lowStrip1" | "wideBand"
  | "highStrip1" | "highStrip2" | "highStrip3" | "highStrip4" | "highCorner";

/** Bottom-left corner → top-right corner (default Fabrics A → I). */
export const STRING_ROLES: readonly StringRole[] = [
  "lowCorner", "lowStrip2", "lowStrip1", "wideBand",
  "highStrip1", "highStrip2", "highStrip3", "highStrip4", "highCorner",
];
export const STRING_CORNER_ROLES: readonly StringRole[] = ["lowCorner", "highCorner"];
export const STRING_STRIP_ROLES: readonly StringRole[] = STRING_ROLES.filter(r => !STRING_CORNER_ROLES.includes(r));

const RHO = Math.SQRT2 / 8;
/** Band boundaries in k = x − y, as fractions of the block size. */
export const STRING_K_BOUNDS: readonly number[] = [-1, -4 * RHO, -3 * RHO, -2 * RHO, 0, RHO, 2 * RHO, 3 * RHO, 4 * RHO, 1];

export function stringBlockBands(size: number): { role: StringRole; k1: number; k2: number }[] {
  return STRING_ROLES.map((role, i) => ({ role, k1: STRING_K_BOUNDS[i] * size, k2: STRING_K_BOUNDS[i + 1] * size }));
}

/** The role covering a point of the block as drawn (0°). */
export function stringRoleAt(x: number, y: number, size: number): StringRole {
  const k = (x - y) / size;
  for (let i = 1; i < STRING_K_BOUNDS.length; i++) if (k < STRING_K_BOUNDS[i]) return STRING_ROLES[i - 1];
  return "highCorner";
}

/** The role at a point of a block turned clockwise by `deg` (a multiple of 90). */
export function stringRoleAtTurned(x: number, y: number, size: number, deg: number): StringRole {
  let px = x, py = y;
  for (let t = (((deg / 90) % 4) + 4) % 4; t > 0; t--) [px, py] = [py, size - px];
  return stringRoleAt(px, py, size);
}

type Point = [number, number];
export type StringPolygon = { role: StringRole; points: Point[] };

function clipHalf(points: Point[], inside: (p: Point) => number): Point[] {
  const out: Point[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length], fa = inside(a), fb = inside(b);
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

/** One polygon per region: the block square clipped to its k band.
 * `bleed` (renderers only) pushes each band's upper edge under the next band,
 * which is painted later, so no anti-aliasing hairline shows between them. */
export function stringBlockPolygons(size: number, bleed = 0): StringPolygon[] {
  const square: Point[] = [[0, 0], [size, 0], [size, size], [0, size]];
  return stringBlockBands(size).map(({ role, k1, k2 }, i, all) => {
    const top = i === all.length - 1 ? k2 : k2 + bleed;
    return { role, points: clipHalf(clipHalf(square, ([x, y]) => x - y - k1), ([x, y]) => top - (x - y)) };
  });
}

/** Exact finished areas as fractions of S². */
export const STRING_AREAS: Record<StringRole, number> = (() => {
  const band = (t1: number, t2: number) => Math.SQRT2 * (t2 - t1) - (t2 * t2 - t1 * t1);
  const corner = (3 - 2 * Math.SQRT2) / 4, w = 1 / 8;
  return {
    lowCorner: corner, lowStrip2: band(3 * w, 4 * w), lowStrip1: band(2 * w, 3 * w), wideBand: band(0, 2 * w),
    highStrip1: band(0, w), highStrip2: band(w, 2 * w), highStrip3: band(2 * w, 3 * w), highStrip4: band(3 * w, 4 * w), highCorner: corner,
  };
})();

/** How far each strip's inner seam sits from the centre diagonal, in strip widths. */
export const STRING_INNER_SEAM: Partial<Record<StringRole, number>> = {
  wideBand: 0, highStrip1: 0, highStrip2: 1, lowStrip1: 2, highStrip3: 2, lowStrip2: 3, highStrip4: 3,
};

/** Per block: 7 strips and 2 corner triangles; one corner square gives two triangles. */
export const STRING_BLOCK_COUNTS = { patches: 9, strips: 7, narrowStrips: 6, wideStrips: 1, cornerTriangles: 2, sewingLines: 8 } as const;
export const stringCornerSquares = (triangles: number) => Math.ceil(triangles / 2);

export const upEighth = (value: number) => Math.ceil(value * 8 - 1e-9) / 8;
export const upQuarter = (value: number) => Math.ceil(value * 4 - 1e-9) / 4;

export function stringBlockDimensions(block: number) {
  if (!Number.isFinite(block) || block <= 0) throw new Error("String requires a positive block size");
  const w = block / 8, blockTrim = block + 0.5;
  const length = (role: StringRole) => {
    const steps = STRING_INNER_SEAM[role];
    if (steps === undefined) throw new Error(`${role} is a corner triangle, not a strip`);
    return upQuarter(blockTrim * Math.SQRT2 - 2 * Math.max(0, steps * w - 0.375) + 1);
  };
  const cornerLeg = block * (1 - Math.SQRT1_2);
  return {
    /** Finished narrow strip, measured across the strip. */
    w,
    /** Finished strip width measured along a block edge. */
    edgeStep: w * Math.SQRT2,
    /** Finished leg of each corner triangle, along the block edges. */
    cornerLeg,
    /** Cut width of the six narrow strips: finished + 3/4", rounded UP to an eighth. */
    narrowCut: upEighth(w + 0.75),
    /** Cut width of the wide band. */
    wideCut: upEighth(2 * w + 0.75),
    /** Square cut once diagonally for two corner triangles. */
    cornerSquare: upEighth(cornerLeg + 1.25),
    blockTrim,
    foundation: block + 1,
    /** Cut length of each strip: its longest chord in the trimmed block + 1/2" each end, rounded UP to a quarter. */
    stripLength: Object.fromEntries(STRING_STRIP_ROLES.map(role => [role, length(role)])) as Record<StringRole, number>,
    stripWidth: (role: StringRole) => role === "wideBand" ? upEighth(2 * w + 0.75) : upEighth(w + 0.75),
  };
}

/** True when the strip width lands on an eighth-inch ruler line (whole-inch blocks). */
export function stringBlockRulerFriendly(block: number): boolean {
  return Math.abs(block - Math.round(block)) < 1e-9;
}

/** The eight sewing lines in sewing order. `steps` is the signed distance from
 * the centre diagonal in strip widths (+ toward the top-right corner). Line 0
 * joins the wide band and the first top strip; every later line adds one piece. */
export const STRING_SEWING_LINES: readonly { order: number; steps: number; adds: StringRole }[] = [
  { order: 1, steps: 0, adds: "highStrip1" },
  { order: 2, steps: 1, adds: "highStrip2" },
  { order: 3, steps: 2, adds: "highStrip3" },
  { order: 4, steps: 3, adds: "highStrip4" },
  { order: 5, steps: 4, adds: "highCorner" },
  { order: 6, steps: -2, adds: "lowStrip1" },
  { order: 7, steps: -3, adds: "lowStrip2" },
  { order: 8, steps: -4, adds: "lowCorner" },
];

export type Segment = { x1: number; y1: number; x2: number; y2: number };

/** Full-size foundation drawing. Origin = top-left of the foundation square;
 * the trim line sits 1/4" in and the finished square 1/2" in. Sewing lines run
 * to the trim line. */
export function stringFoundationTemplate(block: number) {
  const d = stringBlockDimensions(block), off = 0.5, t0 = -0.25, t1 = block + 0.25;
  const lines = STRING_SEWING_LINES.map(line => {
    const k = line.steps * d.edgeStep;
    return {
      ...line,
      x1: off + Math.max(t0, t0 + k), y1: off + Math.max(t0, t0 - k),
      x2: off + Math.min(t1, t1 + k), y2: off + Math.min(t1, t1 - k),
    };
  });
  const zones = stringBlockBands(block).map(({ role, k1, k2 }) => {
    const k = (k1 + k2) / 2;
    return { role, x: off + (block + k) / 2, y: off + (block - k) / 2 };
  });
  return {
    foundation: d.foundation,
    finished: { x: off, y: off, size: block },
    trim: { x: 0.25, y: 0.25, size: d.blockTrim },
    lines,
    zones,
    testSquare: 1,
  };
}

/** Clip a segment to an axis-aligned rectangle (Liang–Barsky); null when outside. */
export function clipSegment(s: Segment, x: number, y: number, w: number, h: number): Segment | null {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, s.x1 - x], [dx, x + w - s.x1], [-dy, s.y1 - y], [dy, y + h - s.y1]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return null; t0 = Math.max(t0, t); }
    else { if (t < t0) return null; t1 = Math.min(t1, t); }
  }
  return { x1: s.x1 + dx * t0, y1: s.y1 + dy * t0, x2: s.x1 + dx * t1, y2: s.y1 + dy * t1 };
}

/** Printable area per US Letter page (1/2" margins, 1" header) and tile overlap. */
export const STRING_PAGE = { width: 8.5, height: 11, drawX: 0.5, drawY: 1.5, drawW: 7.5, drawH: 9, overlap: 0.5 } as const;

/** Tiles the foundation across pages when it is larger than one printable area.
 * Neighbouring tiles repeat a 1/2" band; `joins` are the template coordinates
 * of the lines to lay on top of each other when taping pages together. */
export function stringFoundationPages(block: number) {
  const size = block + 1, p = STRING_PAGE;
  const stepX = p.drawW - p.overlap, stepY = p.drawH - p.overlap;
  const cols = size <= p.drawW + 1e-9 ? 1 : Math.ceil((size - p.overlap) / stepX - 1e-9);
  const rows = size <= p.drawH + 1e-9 ? 1 : Math.ceil((size - p.overlap) / stepY - 1e-9);
  const pages = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x = col * stepX, y = row * stepY;
    pages.push({
      row, col, number: row * cols + col + 1, x, y,
      w: Math.min(p.drawW, size - x), h: Math.min(p.drawH, size - y),
      joinsX: [col > 0 ? [x, x + p.overlap] : [], col < cols - 1 ? [x + stepX, x + stepX + p.overlap] : []].flat(),
      joinsY: [row > 0 ? [y, y + p.overlap] : [], row < rows - 1 ? [y + stepY, y + stepY + p.overlap] : []].flat(),
    });
  }
  return { size, cols, rows, tiled: cols * rows > 1, pages };
}
