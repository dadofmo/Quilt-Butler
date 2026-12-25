import { useEffect, useMemo, useRef, useState } from "react";
import {
  ALL_FABRIC_KEYS,
  FABRIC_COLORS,
  type FabricKey,
} from "@/lib/planner-store";
import { fabricTileBackgroundStyle } from "@/lib/fabric-fill";
import { FABRIC_TILE_UNITS } from "./FabricPatternDefs";
import { useFabricTextures } from "@/hooks/use-fabric-textures";

/**
 * Fabric photos share a repeat scale and origin across adjoining cells.
 */
interface Props {
  /** Number of distinct fabrics to cycle through (2–12). */
  fabricCount: number;
  /** Quilt size — used with blockSize/borderWidth to match real layout. */
  quiltWidth: number;
  quiltHeight: number;
  /** Block size (inches) — drives how many blocks fit across/down. */
  blockSize: number;
  /** Border width (inches) — subtracted from quilt size before dividing. */
  borderWidth: number;
  /** Per-cell assignments, keyed "r,c". */
  grid: Record<string, FabricKey>;
  onChange: (next: Record<string, FabricKey>) => void;
  /** Optional uploaded photos per fabric — overrides solid color in cells. */
  photos?: Partial<Record<FabricKey, string>>;
  /** Fabric assigned to the border — drives the visible frame around the grid. */
  borderFabric?: FabricKey;
  /** Optional sashing width (in) between blocks. 0 = no sashing. */
  sashingWidth?: number;
  /** Sashing fabric — only used when sashingWidth > 0. */
  sashingFabric?: FabricKey;
}

/**
 * Compute the grid shape based on the REAL block layout — how many whole
 * blocks fit across and down inside the inner (un-bordered) area. That way
 * the preview matches what the quilt will actually look like.
 */
export function computeGridShape(
  quiltWidth: number,
  quiltHeight: number,
  blockSize: number,
  borderWidth: number,
  sashingWidth = 0,
) {
  const innerW = Math.max(0, quiltWidth - 2 * borderWidth);
  const innerH = Math.max(0, quiltHeight - 2 * borderWidth);
  const safeBlock = Math.max(0.0001, blockSize);
  // Sashing fits inside the chosen size, as in calculateYardage.
  const sash = Math.max(0, sashingWidth || 0);
  const cols = Math.max(1, Math.floor((innerW + sash) / (safeBlock + sash)));
  const rows = Math.max(1, Math.floor((innerH + sash) / (safeBlock + sash)));
  return { rows, cols };
}

/**
 * Tap-to-cycle patchwork preview. Each cell shows the currently assigned
 * fabric color; tapping cycles to the next fabric in the active palette
 * (A through the Nth fabric, wrapping back to A).
 *
 * The grid mirrors the actual quilt layout: blocks-across × blocks-down
 * given the user's chosen block size and border width.
 */
export function PatchworkPreview({
  fabricCount,
  quiltWidth,
  quiltHeight,
  blockSize,
  borderWidth,
  grid,
  onChange,
  photos,
  borderFabric,
  sashingWidth = 0,
  sashingFabric,
}: Props) {
  const textures = useFabricTextures(photos);
  const { rows, cols } = useMemo(
    () => computeGridShape(quiltWidth, quiltHeight, blockSize, borderWidth, sashingWidth),
    [quiltWidth, quiltHeight, blockSize, borderWidth, sashingWidth],
  );

  // Measure the rendered preview width so we can size the fabric photo
  // tile relative to a single block (matches the ~40% rule used by the
  // SVG diagrams via FabricPatternDefs). Without this the photo tiles
  // at a fixed pixel size and overflows small cells, looking blown up.
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerPx, setContainerPx] = useState(360);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setContainerPx(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const palette: FabricKey[] = ALL_FABRIC_KEYS.slice(
    0,
    Math.max(2, Math.min(12, fabricCount)),
  );

  const cellFor = (r: number, c: number): FabricKey => {
    const key = `${r},${c}`;
    if (grid[key] && palette.includes(grid[key])) return grid[key];
    return palette[(r + c) % palette.length];
  };

  const cycle = (r: number, c: number) => {
    const cur = cellFor(r, c);
    const i = palette.indexOf(cur);
    const nextFab = palette[(i + 1) % palette.length];
    onChange({ ...grid, [`${r},${c}`]: nextFab });
  };

  // Outer frame = border + inner blocks + optional sashing BETWEEN blocks.
  const showSash = sashingWidth > 0 && !!sashingFabric;
  const sashCols = Math.max(0, cols - 1);
  const sashRows = Math.max(0, rows - 1);
  const innerW = cols * blockSize + (showSash ? sashCols * sashingWidth : 0);
  const innerH = rows * blockSize + (showSash ? sashRows * sashingWidth : 0);
  const outerW = innerW + 2 * borderWidth;
  const outerH = innerH + 2 * borderWidth;
  const borderPct = borderWidth > 0 ? (borderWidth / outerW) * 100 : 0;
  const showBorder = borderWidth > 0 && !!borderFabric;

  // Pixel size of one block in the rendered preview. The grid uses fr
  // tracks proportional to inches, so block-px = innerPx / innerInches *
  // blockSize. Tile fabric photos at ~40% of a block (matches the SVG
  // FabricPatternDefs convention) so motifs look like cut fabric.
  const borderPxRendered = showBorder ? (borderPct / 100) * containerPx : 0;
  const innerPxRendered = Math.max(1, containerPx - 2 * borderPxRendered);
  const blockPx = innerW > 0 ? (innerPxRendered / innerW) * blockSize : 32;
  const tilePx = blockPx * FABRIC_TILE_UNITS / 200;
  const sashPx = showSash ? innerPxRendered * sashingWidth / innerW : 0;

  // Build column/row template tracks: alternating block | sashing | block ...
  const colTracks: string[] = [];
  for (let c = 0; c < cols; c++) {
    colTracks.push(`${blockSize}fr`);
    if (showSash && c < cols - 1) colTracks.push(`${sashingWidth}fr`);
  }
  const rowTracks: string[] = [];
  for (let r = 0; r < rows; r++) {
    rowTracks.push(`${blockSize}fr`);
    if (showSash && r < rows - 1) rowTracks.push(`${sashingWidth}fr`);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={containerRef}
        className="shadow-sm"
        style={{
          width: "min(100%, 360px)",
          aspectRatio: `${outerW} / ${outerH}`,
          padding: showBorder ? `${borderPct}%` : 0,
          ...(showBorder && borderFabric
            ? fabricTileBackgroundStyle(borderFabric, tilePx, textures)
            : {}),
        }}
        role="group"
        aria-label="Patchwork color preview with border"
      >
        <div
          className="grid h-full w-full"
          style={{
            gridTemplateColumns: colTracks.join(" "),
            gridTemplateRows: rowTracks.join(" "),
            ...(showSash && sashingFabric
              ? fabricTileBackgroundStyle(sashingFabric, tilePx, textures)
              : {}),
          }}
          role="grid"
          aria-label="Patchwork color preview — tap a square to cycle fabric"
        >
          {Array.from({ length: rows }).flatMap((_, r) =>
            Array.from({ length: cols }).map((_, c) => {
              const fab = cellFor(r, c);
              // Compute grid placement: each block sits on track (2*r+1, 2*c+1) when sashed.
              const colTrack = showSash ? 2 * c + 1 : c + 1;
              const rowTrack = showSash ? 2 * r + 1 : r + 1;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => cycle(r, c)}
                  aria-label={`Row ${r + 1} column ${c + 1}, fabric ${fab}. Tap to change.`}
                  className="transition-transform active:scale-95 focus:outline-none focus:ring-2 focus:ring-ring"
                  style={{
                    gridColumn: `${colTrack} / span 1`,
                    gridRow: `${rowTrack} / span 1`,
                    ...fabricTileBackgroundStyle(fab, tilePx, textures),
                    backgroundPosition: `${-c * (blockPx + sashPx)}px ${-r * (blockPx + sashPx)}px`,
                  }}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Compact helper text describing the patchwork tap-to-cycle behavior + the
 * real layout dimensions. Rendered next to the A/B/C/D fabric chips so it
 * doesn't push the preview down.
 */
export function PatchworkPreviewHint({
  fabricCount,
  quiltWidth,
  quiltHeight,
  blockSize,
  borderWidth,
  sashingWidth = 0,
}: {
  fabricCount: number;
  quiltWidth: number;
  quiltHeight: number;
  blockSize: number;
  borderWidth: number;
  sashingWidth?: number;
}) {
  const { rows, cols } = computeGridShape(
    quiltWidth,
    quiltHeight,
    blockSize,
    borderWidth,
    sashingWidth,
  );
  const count = Math.max(2, Math.min(12, fabricCount));
  return (
    <span className="text-muted-foreground text-xs leading-snug">
      Tap any square to cycle through your {count} fabric
      {count === 1 ? "" : "s"}. Layout:{" "}
      <strong>{cols} × {rows} = {cols * rows} blocks</strong> at {blockSize}&quot; each.
    </span>
  );
}

/**
 * Returns the percentage (0–1) of cells that use each fabric in the grid.
 * Used to scale yardage — if 25% of the preview is Fabric A, A needs ~25%
 * of the total top-fabric yardage.
 */
export function gridFabricMix(
  grid: Record<string, FabricKey>,
  fabricCount: number,
  quiltWidth: number,
  quiltHeight: number,
  blockSize: number,
  borderWidth: number,
  sashingWidth = 0,
): Record<FabricKey, number> {
  const { rows, cols } = computeGridShape(
    quiltWidth,
    quiltHeight,
    blockSize,
    borderWidth,
    sashingWidth,
  );
  const palette: FabricKey[] = ALL_FABRIC_KEYS.slice(
    0,
    Math.max(2, Math.min(12, fabricCount)),
  );
  const counts: Partial<Record<FabricKey, number>> = {};
  let total = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r},${c}`;
      const fab =
        grid[key] && palette.includes(grid[key])
          ? grid[key]
          : palette[(r + c) % palette.length];
      counts[fab] = (counts[fab] ?? 0) + 1;
      total += 1;
    }
  }
  const out = {} as Record<FabricKey, number>;
  for (const k of ALL_FABRIC_KEYS) out[k] = (counts[k] ?? 0) / total;
  return out;
}
