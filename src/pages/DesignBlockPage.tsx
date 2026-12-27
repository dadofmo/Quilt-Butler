import { useEffect, useState } from "react";
import { prepareFabricPhoto } from "@/lib/fabric-photo";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Check, FlipHorizontal2, RotateCw, Undo2 } from "lucide-react";
import { StepShell } from "@/components/StepShell";
import { CustomBlockSvg } from "@/components/CustomBlockSvg";
import { fabricBackgroundStyle } from "@/lib/fabric-fill";
import { FabricSwatchOption } from "@/components/FabricSwatchOption";

import { setPlanner, usePlanner, type FabricKey } from "@/lib/planner-store";
import { CUSTOM_BLOCK_PATTERN, CUSTOM_BLOCK_ID } from "@/lib/patterns";
import {
  MIN_GRID,
  MAX_GRID,
  REGION_COUNT,
  REGION_LABELS,
  ROTATION_STEPS,
  UNIT_HELP,
  UNIT_LABEL,
  cellsCovered,
  emptyDesign,
  key,
  mirrorWord,
  occupancy,
  resizeDesign,
  rotateDesign,
  rotationWord,

  validateDesign,
  type CustomBlockDesign,
  type CustomCell,
  type Rotation,
  type UnitKind,
} from "@/lib/custom-block";

/** Letters the block itself may use — Y (sashing) and Z (border) are reserved. */
const BLOCK_FABRICS: FabricKey[] = ["A", "B", "C", "D", "E", "F", "G", "H"];

const UNIT_KINDS: UnitKind[] = [
  "square",
  "hst",
  "qst",
  "cornered",
  "onpoint",
  "hrt",
  "split",
];

/** Corner buttons for "Snipped corners", in canonical order TL, TR, BR, BL. */
const CORNER_LABELS = ["Top left", "Top right", "Bottom right", "Bottom left"];


export default function DesignBlockPage() {
  return (
    <>
      <Helmet>
        <title>Design Your Own Quilt Block — QuiltButler</title>
        <meta
          name="description"
          content="Draw your own quilt block on a grid of squares, half-square triangles and quarter-square triangles, then get exact yardage and a cutting list."
        />
        <link rel="canonical" href="https://quiltbutler.com/design" />
        <meta property="og:title" content="Design Your Own Quilt Block — QuiltButler" />
        <meta
          property="og:description"
          content="Draw your own quilt block, then get exact yardage, a cutting list and sewing steps."
        />
        <meta property="og:url" content="https://quiltbutler.com/design" />
      </Helmet>
      <DesignBlockInner />
    </>
  );
}

function DesignBlockInner() {
  const planner = usePlanner();
  const navigate = useNavigate();

  // Landing here directly (deep link, refresh) still has to select the
  // custom pattern and seed its sashing/border defaults.
  useEffect(() => {
    if (planner.pattern === CUSTOM_BLOCK_ID) return;
    const assignments: Record<string, FabricKey> = {};
    CUSTOM_BLOCK_PATTERN.sections.forEach((sec) => {
      if (sec.id === "border") return;
      assignments[sec.id] = sec.defaultFabric;
    });
    setPlanner({ pattern: CUSTOM_BLOCK_ID, assignments, stash: null });
  }, [planner.pattern]);

  const [which, setWhich] = useState<"A" | "B">("A");
  const design =
    (which === "A" ? planner.customBlock : planner.customBlockB) ?? emptyDesign(4, "A");

  const [kind, setKind] = useState<UnitKind>("hst");
  const [rotation, setRotation] = useState<Rotation>(0);
  const [mirrored, setMirrored] = useState(false);
  const [corners, setCorners] = useState<boolean[]>([true, true, true, true]);

  const [lastCornerWarn, setLastCornerWarn] = useState(false);
  const [regionFabrics, setRegionFabrics] = useState<FabricKey[]>(["A", "B", "C", "D"]);


  const setFabricPhoto = (fk: FabricKey, dataUrl: string | null) => {
    const next = { ...planner.fabricPhotos };
    if (dataUrl) next[fk] = dataUrl;
    else delete next[fk];
    setPlanner({ fabricPhotos: next });
  };

  const handlePhotoUpload = (fk: FabricKey, file: File) => {
    void prepareFabricPhoto(file).then((dataUrl) => {
      if (dataUrl) setFabricPhoto(fk, dataUrl);
      else window.alert("That photo couldn't be opened. Please try a JPEG or PNG picture of the fabric.");
    });
  };

  const save = (next: CustomBlockDesign) =>
    setPlanner(which === "A" ? { customBlock: next } : { customBlockB: next });

  // Undo history: snapshots of the design before each change (per block).
  const [history, setHistory] = useState<Record<"A" | "B", CustomBlockDesign[]>>({ A: [], B: [] });
  const undoStack = history[which];

  const saveWithHistory = (next: CustomBlockDesign) => {
    setHistory((h) => ({ ...h, [which]: [...h[which].slice(-49), design] }));
    save(next);
  };

  const undo = () => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setHistory((h) => ({ ...h, [which]: h[which].slice(0, -1) }));
    save(prev);
  };

  const setSize = (size: number) => saveWithHistory(resizeDesign(design, size));

  const paint = (r: number, c: number) => {
    if (!canPlaceHere(design, r, c, kind, rotation)) return;
    const cells = { ...design.cells };
    const occ = occupancy(design);
    // Free the cell the new unit will sit on (remove the owner, not just
    // this key).
    const probe: CustomCell = { kind, rotation, fabrics: [] };
    for (const [rr, cc] of cellsCovered(r, c, probe)) {
      const owner = occ[key(rr, cc)];
      if (owner) delete cells[owner];
    }
    cells[key(r, c)] = {
      kind,
      rotation,
      fabrics: regionFabrics.slice(0, REGION_COUNT[kind]),
      ...(kind === "cornered" ? { corners: [...corners] } : {}),
      ...(kind === "hrt" && mirrored ? { mirrored: true } : {}),
    };

    saveWithHistory({ ...design, cells });
  };

  /** Turn the finished block a quarter turn — units and all. */
  const turnWholeBlock = () => saveWithHistory(rotateDesign(design, 90));


  const errors = validateDesign(design);
  const occ = occupancy(design);
  const px = Math.min(56, Math.floor(420 / design.size));

  return (
    <StepShell
      step={1}
      title={`Design your own block${planner.useBlockB ? ` — Block ${which}` : ""}`}
      subtitle="Pick a unit, choose its fabrics, then tap the grid to place it. Every cell has to be filled before you continue."
      backTo="/"
    >
      {/* Block A / Block B switcher */}
      <div className="bg-card mb-6 rounded-xl border-2 border-border p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={!!planner.useBlockB}
            onChange={(e) => {
              const on = e.target.checked;
              setPlanner({
                useBlockB: on,
                customBlockB:
                  on && !planner.customBlockB
                    ? emptyDesign(design.size, "A")
                    : planner.customBlockB,
              });
              if (!on) setWhich("A");
            }}
            className="mt-1 h-5 w-5 shrink-0 accent-current"
          />
          <div>
            <div className="text-base font-medium">Design a second block (Block B)</div>
            <p className="text-muted-foreground mt-1 text-xs leading-snug">
              Two-block quilts alternate Block A and Block B like a checkerboard, so
              no two touching blocks are the same. Leave this off to repeat one block
              across the whole quilt.
            </p>
          </div>
        </label>
        {planner.useBlockB && (
          <div className="mt-3 flex gap-2">
            {(["A", "B"] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWhich(w)}
                aria-pressed={which === w}
                className={`rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                  which === w ? "border-primary bg-primary/5" : "border-input bg-background"
                }`}
              >
                Block {w}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Grid size */}
      <div className="bg-card mb-6 rounded-xl border-2 border-border p-4">
        <label className="text-foreground mb-2 block text-base font-semibold">
          Grid size ({MIN_GRID}×{MIN_GRID} – {MAX_GRID}×{MAX_GRID})
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={MIN_GRID}
            max={MAX_GRID}
            step={1}
            value={design.size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="flex-1 accent-primary"
            aria-label="Grid size"
          />
          <span className="text-foreground bg-muted min-w-[3.5rem] rounded-md px-2 py-1 text-center text-base font-semibold">
            {design.size}×{design.size}
          </span>
        </div>
        <p className="text-muted-foreground mt-2 text-xs leading-snug">
          {planner.blockSize > 0
            ? `Each cell finishes at ${(planner.blockSize / design.size).toFixed(2)}" in your ${planner.blockSize}" block.`
            : `Your block is split into ${design.size} × ${design.size} equal cells. You'll pick the finished block size on the next step.`}
        </p>

      </div>

      {/* Fabric palette + photo uploads */}
      <div className="bg-card mb-6 rounded-xl border-2 border-border p-4">
        <div className="text-foreground mb-1 text-base font-semibold">Your fabrics</div>
        <p className="text-muted-foreground mb-3 text-xs leading-snug">
          Fabrics A–H start as the standard planner colors. If you have the real
          fabric, upload a photo and it&apos;ll show up in your block, the full-quilt
          preview and the cutting diagrams.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BLOCK_FABRICS.map((f) => (
            <FabricSwatchOption
              key={f}
              fabricKey={f}
              selected={regionFabrics.includes(f)}
              photo={planner.fabricPhotos[f]}
              onSelect={() => {
                const next = [...regionFabrics];
                next[0] = f;
                setRegionFabrics(next);
              }}
              onUpload={(file) => handlePhotoUpload(f, file)}
              onClear={() => setFabricPhoto(f, null)}
            />
          ))}
        </div>
      </div>


      {/* Tool palette */}
      <div className="bg-card mb-6 rounded-xl border-2 border-border p-4">
        <div className="text-foreground mb-1 text-base font-semibold">
          Step 1 — pick a piece
        </div>
        <p className="text-muted-foreground mb-3 text-xs leading-snug">
          Each picture below shows one piece exactly as it will look in your
          block. Tap one to choose it.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {UNIT_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKind(k);
                if (ROTATION_STEPS[k] === 1) setRotation(0);
              }}
              aria-pressed={kind === k}
              className={`flex flex-col items-center gap-2 rounded-lg border-2 p-2 text-center text-xs font-medium transition-colors ${
                kind === k ? "border-primary bg-primary/5" : "border-input bg-background"
              }`}
            >
              <div className="flex h-[52px] items-center justify-center">
                <CustomBlockSvg
                  design={previewDesign(k, rotation, regionFabrics, corners, mirrored)}
                  photos={planner.fabricPhotos}
                  size={52}
                  crop={
                    k === "hrt"
                      ? rotation === 90 || rotation === 270
                        ? { w: 0.5, h: 1 }
                        : { w: 1, h: 0.5 }
                      : undefined
                  }
                />
              </div>
              {UNIT_LABEL[k]}

            </button>
          ))}
        </div>

        <p className="text-muted-foreground bg-muted/50 mt-3 rounded-lg p-3 text-xs leading-snug">
          <strong className="text-foreground">{UNIT_LABEL[kind]}:</strong>{" "}
          {UNIT_HELP[kind]}
        </p>

        {kind === "hrt" && (
          <p className="text-muted-foreground mt-2 text-xs leading-snug">
            This piece is wider than the rest — it fills{" "}
            <strong>two squares of the grid</strong>. Tap the left square (or
            the top one if it&apos;s standing up) and it fills its neighbour
            too. Squares at the very edge can&apos;t take it, because the
            second half would fall off the block.
          </p>
        )}

        {ROTATION_STEPS[kind] > 1 && (
          <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-3">
            <div>
              <button
                type="button"
                onClick={() => setRotation((((rotation + 90) % 360) as Rotation))}
                className="border-input bg-background inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-semibold"
              >
                <RotateCw className="h-4 w-4" aria-hidden />
                Turn this piece
              </button>
              <div className="text-muted-foreground mt-1 text-xs">
                Right now it is {rotationWord(kind, rotation, mirrored)}.
              </div>
            </div>

            {kind === "hrt" && (
              <div>
                <button
                  type="button"
                  onClick={() => setMirrored((m) => !m)}
                  aria-pressed={mirrored}
                  className="border-input bg-background inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-semibold"
                >
                  <FlipHorizontal2 className="h-4 w-4" aria-hidden />
                  Mirror this piece
                </button>
                <div className="text-muted-foreground mt-1 max-w-xs text-xs leading-snug">
                  Before turning, {mirrorWord(mirrored)}. Mirroring gives you
                  the opposite lean — the one turning can never reach — so you
                  can match opposite sides of your block.
                </div>
              </div>
            )}
          </div>
        )}


        {kind === "cornered" && (
          <div className="mt-4">
            <div className="text-foreground mb-1 text-sm font-medium">
              Which corners get a triangle?
            </div>
            <p className="text-muted-foreground mb-2 text-xs leading-snug">
              Tap a corner to turn its triangle on or off. Leave all four on for
              a classic Snowball.
            </p>
            <div className="grid w-28 grid-cols-2 gap-1">
              {[0, 1, 3, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const next = [...corners];
                    next[idx] = !next[idx];
                    if (next.some(Boolean)) {
                      setCorners(next);
                      setLastCornerWarn(false);
                    } else {
                      setLastCornerWarn(true);
                    }
                  }}
                  aria-pressed={corners[idx]}
                  aria-label={`${CORNER_LABELS[idx]} corner triangle`}
                  className={`h-12 rounded-md border-2 text-[10px] font-semibold transition-colors ${
                    corners[idx]
                      ? "border-primary bg-primary/10"
                      : "border-input bg-background text-muted-foreground"
                  }`}
                >
                  {corners[idx] ? "On" : "Off"}
                </button>
              ))}
            </div>
            {lastCornerWarn && (
              <p className="text-destructive mt-2 text-xs leading-snug">
                At least one corner needs to stay on — otherwise this piece is
                just a plain square. Pick "Plain square" from the list instead.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div className="text-foreground text-base font-semibold">
            Step 2 — pick the fabrics for this piece
          </div>
          {REGION_LABELS[kind].map((label, i) => (
            <div key={label}>
              <div className="text-foreground mb-1 text-sm font-medium">{label}</div>
              <div className="flex flex-wrap gap-2">
                {BLOCK_FABRICS.map((f) => {
                  const chipSelected = regionFabrics[i] === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        const next = [...regionFabrics];
                        next[i] = f;
                        setRegionFabrics(next);
                      }}
                      aria-pressed={chipSelected}
                      aria-label={`${label}: Fabric ${f}${chipSelected ? " (selected)" : ""}`}
                      className={`relative flex h-10 w-10 items-center justify-center rounded-md border-2 text-xs font-bold transition-all ${
                        chipSelected
                          ? "border-primary ring-primary ring-offset-background scale-105 ring-2 ring-offset-2"
                          : "border-border opacity-60 hover:opacity-100"
                      }`}
                      style={fabricBackgroundStyle(f, planner.fabricPhotos)}
                    >
                      <span className="rounded bg-background/80 px-1">{f}</span>
                      {chipSelected && (
                        <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full">
                          <Check className="h-3 w-3" aria-hidden />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>


      {/* The grid */}
      <div className="bg-card mb-6 rounded-xl border-2 border-border p-4">
        <div className="text-foreground mb-1 text-base font-semibold">
          Step 3 — tap a square to place your piece
        </div>
        <p className="text-muted-foreground mb-3 text-xs leading-snug">
          Tapping a square that already has a piece replaces it. Dotted squares
          are still empty.
        </p>
        <div className="flex justify-center">
          <div className="relative">
            <CustomBlockSvg
              design={design}
              photos={planner.fabricPhotos}
              size={px * design.size}
            />
            <div
              className="absolute inset-0 grid"
              style={{
                gridTemplateColumns: `repeat(${design.size}, minmax(0,1fr))`,
                gridTemplateRows: `repeat(${design.size}, minmax(0,1fr))`,
              }}
            >
              {Array.from({ length: design.size * design.size }, (_, idx) => {
                const r = Math.floor(idx / design.size);
                const c = idx % design.size;
                const filled = !!occ[key(r, c)];
                const fits = canPlaceHere(design, r, c, kind, rotation);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => paint(r, c)}
                    disabled={!fits}
                    title={
                      fits
                        ? undefined
                        : "This piece needs two squares side by side — it won't fit here."
                    }
                    aria-label={`Row ${r + 1}, column ${c + 1}`}
                    className={`border transition-colors ${
                      fits ? "hover:bg-primary/20" : "cursor-not-allowed"
                    } ${
                      filled ? "border-transparent" : "border-dashed border-primary/60 bg-muted/40"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={undoStack.length === 0}
            className="border-input bg-background inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Undo2 className="h-4 w-4" aria-hidden />
            Undo
          </button>
          <button
            type="button"
            onClick={turnWholeBlock}
            disabled={Object.keys(design.cells).length === 0}
            className="border-input bg-background inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCw className="h-4 w-4" aria-hidden />
            Turn the whole block
          </button>
          <button
            type="button"
            onClick={() => saveWithHistory(emptyDesign(design.size, regionFabrics[0] ?? "A"))}
            className="border-input bg-background rounded-lg border-2 px-4 py-2 text-sm font-semibold"
          >
            Clear the grid
          </button>
        </div>
        <p className="text-muted-foreground mt-2 text-center text-xs leading-snug">
          &ldquo;Turn the whole block&rdquo; spins everything you&apos;ve drawn a
          quarter turn clockwise. Undo puts it back.
        </p>
      </div>



      {/* Preview + continue */}
      <div className="bg-card mb-6 rounded-xl border-2 border-border p-4 text-center">
        <div className="text-foreground mb-3 text-base font-semibold">Your block</div>
        <div className="flex justify-center">
          <CustomBlockSvg design={design} photos={planner.fabricPhotos} size={220} />
        </div>
      </div>

      {errors.length > 0 && (
        <div className="mb-6 rounded-xl border-2 border-destructive/40 bg-destructive/5 p-4">
          <div className="text-foreground text-sm font-semibold">
            Finish your block before you continue
          </div>
          <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5 text-xs">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={() => navigate("/size")}
        disabled={errors.length > 0}
        className="bg-primary text-primary-foreground hover:bg-primary/90 w-full rounded-xl px-6 py-4 text-lg font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      >
        Next: your quilt size →
      </button>

      <p className="text-muted-foreground mt-4 text-center text-xs">
        Changed your mind?{" "}
        <Link to="/" className="text-primary underline">
          Pick a ready-made pattern instead
        </Link>
        .
      </p>
    </StepShell>
  );
}

/** Small single-unit design used for the tool-palette thumbnails. */
function previewDesign(
  kind: UnitKind,
  rotation: Rotation,
  fabrics: FabricKey[],
  corners: boolean[],
  mirrored = false,
): CustomBlockDesign {
  const cell: CustomCell = {
    kind,
    rotation: ROTATION_STEPS[kind] === 1 ? 0 : rotation,
    fabrics: fabrics.slice(0, REGION_COUNT[kind]),
    ...(kind === "cornered" ? { corners: [...corners] } : {}),
    ...(kind === "hrt" && mirrored ? { mirrored: true } : {}),
  };

  // "Long triangles" covers two cells, so its thumbnail needs a 2×2 frame.
  return { size: kind === "hrt" ? 2 : 1, cells: { [key(0, 0)]: cell } };
}


/** A unit may overwrite whatever is already there — it only has to fit. */
function canPlaceHere(
  design: CustomBlockDesign,
  r: number,
  c: number,
  kind: UnitKind,
  rotation: Rotation,
): boolean {
  const probe: CustomCell = { kind, rotation, fabrics: [] };
  return cellsCovered(r, c, probe).every(
    ([rr, cc]) => rr >= 0 && cc >= 0 && rr < design.size && cc < design.size,
  );
}
