import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, ArrowLeftRight, ArrowRight, Camera, Lock, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UnlockModal } from "@/components/UnlockModal";
import { getPattern } from "@/lib/patterns";
import { PatternThumb } from "@/components/PatternThumb";
import { prepareFabricPhoto } from "@/lib/fabric-photo";
import { isUnlocked } from "@/lib/license";
import { FABRIC_COLORS, setPlanner, usePlanner, type FabricKey } from "@/lib/planner-store";
import {
  MAX_STASH_FABRICS,
  almostText,
  checkAllPatterns,
  inchesText,
  stashPlannerPatch,
  usableStash,
  type Pairing,
  type PatternCheck,
  type SizeCheck,
} from "@/lib/stash-fit";
import {
  addStashFabric,
  parseInches,
  removeStashFabric,
  setStashOptions,
  setStashOverride,
  stashFabrics,
  stashKey,
  stashPhotos,
  updateStashFabric,
  useStash,
  type StashEntry,
} from "@/lib/stash-store";

export const STASH_NOT_INCLUDED_NOTE = "Binding and backing are not included.";

type Photos = Partial<Record<FabricKey, string>>;

function Swatch({ fabric, photo, size = 28 }: { fabric: FabricKey; photo?: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="border-border inline-flex shrink-0 items-center justify-center rounded border text-[11px] font-bold text-foreground"
      style={{
        width: size,
        height: size,
        backgroundColor: FABRIC_COLORS[fabric],
        backgroundImage: photo ? `url(${photo})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {photo ? "" : fabric}
    </span>
  );
}

function FabricBox({ entry, index, canRemove }: { entry: StashEntry; index: number; canRemove: boolean }) {
  const key = stashKey(index);
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = (file: File | undefined) => {
    if (!file) return;
    void prepareFabricPhoto(file).then((dataUrl) => {
      if (dataUrl) updateStashFabric(entry.id, { photo: dataUrl });
      else window.alert("That photo couldn't be opened. Please try a JPEG or PNG picture of the fabric.");
    });
  };
  return (
    <fieldset className="border-border bg-card rounded-xl border-2 p-4" data-testid={`stash-fabric-${key}`}>
      <div className="flex items-center justify-between gap-3">
        <legend className="text-foreground float-left flex items-center gap-2 text-base font-semibold">
          <Swatch fabric={key} photo={entry.photo} size={36} />
          Fabric {key}
        </legend>
        <button
          type="button"
          onClick={() => removeStashFabric(entry.id)}
          disabled={!canRemove}
          aria-label={`Remove Fabric ${key}`}
          className="text-muted-foreground hover:text-destructive inline-flex items-center gap-1 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X className="h-4 w-4" /> Remove
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-muted-foreground block text-sm">
          Length (inches)
          <Input
            inputMode="decimal"
            value={entry.length}
            onChange={(e) => updateStashFabric(entry.id, { length: e.target.value })}
            placeholder="e.g. 21"
            aria-label={`Fabric ${key} usable length in inches`}
            className="mt-1 text-base"
          />
        </label>
        <label className="text-muted-foreground block text-sm">
          Width (inches)
          <Input
            inputMode="decimal"
            value={entry.width}
            onChange={(e) => updateStashFabric(entry.id, { width: e.target.value })}
            placeholder="e.g. 18"
            aria-label={`Fabric ${key} usable width in inches`}
            className="mt-1 text-base"
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          aria-label={`Picture of Fabric ${key}`}
          onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="border-border bg-background hover:border-primary inline-flex items-center gap-2 rounded-md border-2 px-3 py-2 text-sm font-semibold text-foreground"
        >
          <Camera className="h-4 w-4" /> {entry.photo ? "Retake picture" : "Take a picture"}
        </button>
        {entry.photo && (
          <button
            type="button"
            onClick={() => updateStashFabric(entry.id, { photo: undefined })}
            className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-2"
          >
            Remove picture
          </button>
        )}
      </div>
    </fieldset>
  );
}

function FabricChips({
  label, keys, value, photos, onPick,
}: { label: string; keys: FabricKey[]; value?: FabricKey; photos: Photos; onPick: (k: FabricKey) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          aria-label={`Fabric ${k}`}
          onClick={() => onPick(k)}
          className={
            "inline-flex items-center gap-1 rounded-md border-2 px-1.5 py-1 text-xs font-semibold text-foreground " +
            (value === k ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/60")
          }
        >
          <Swatch fabric={k} photo={photos[k]} size={20} /> {k}
        </button>
      ))}
    </div>
  );
}

function sizeLine(c: SizeCheck) {
  const extras = [
    c.sashingWidth > 0 ? `${inchesText(c.sashingWidth)} sashing` : "",
    c.borderWidth > 0 ? `${inchesText(c.borderWidth)} border` : "",
  ].filter(Boolean);
  return `${inchesText(c.finishedWidth)} × ${inchesText(c.finishedHeight)} finished · ${c.blocksAcross} × ${c.blocksDown} blocks at ${inchesText(c.blockSize)}${extras.length ? " · " + extras.join(", ") : ""}`;
}

function ResultCard({
  check, photos, stashKeys, sashingOn, onOpen,
}: { check: PatternCheck; photos: Photos; stashKeys: FabricKey[]; sashingOn: boolean; onOpen: (check: PatternCheck, size: SizeCheck) => void }) {
  const [editing, setEditing] = useState(false);
  const [selectedSizeKey, setSelectedSizeKey] = useState<SizeCheck["sizeKey"] | null>(check.fit?.sizeKey ?? null);
  const fittingSizes = check.fittingSizes;
  const selectedFit = fittingSizes.find((size) => size.sizeKey === selectedSizeKey) ?? check.fit;
  const shown = selectedFit ?? check.almost!;
  const pairing = shown.pairing;
  const locked = !isUnlocked(check.pattern);
  const simpleSwap = check.colours.length === 2 && stashKeys.length === 2;

  const pick = (colour: FabricKey, fabric: FabricKey) => {
    const next: Pairing = { ...pairing };
    const other = check.colours.find((c) => c !== colour && next[c] === fabric);
    if (other) next[other] = next[colour];
    next[colour] = fabric;
    setStashOverride(check.pattern, next);
  };
  const swap = () => {
    if (!simpleSwap) { setEditing((e) => !e); return; }
    const [a, b] = check.colours;
    setStashOverride(check.pattern, { [a]: pairing[b], [b]: pairing[a] });
  };

  return (
    <li className="border-border bg-card rounded-xl border-2 p-4" data-testid={`stash-result-${check.pattern}`}>
      <div className="flex items-start gap-4">
        <div className="bg-muted/50 shrink-0 rounded-lg p-2">
          <PatternThumb pattern={check.pattern} size={64} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-foreground flex items-center gap-2 text-base font-semibold">
            {check.name}
            {locked && (
              <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium">
                <Lock className="h-3 w-3" aria-hidden /> Locked pattern
              </span>
            )}
          </h3>
          {check.fit ? (
            <>
              <p className="text-foreground mt-1 text-sm">
                <strong>Fits: {shown.label}</strong>
              </p>
              <p className="text-muted-foreground text-sm">{sizeLine(shown)}</p>
            </>
          ) : (
            <p className="text-foreground mt-1 text-sm"><strong>Nothing fits yet</strong></p>
          )}
          {check.almost && (
            <p className="text-muted-foreground mt-1 text-sm" data-testid="stash-almost">{almostText(check.almost)}</p>
          )}
          {check.fit && shown.sizeKey !== check.fit.sizeKey && (
            <p className="text-muted-foreground mt-1 text-sm">Largest size that fits: {check.fit.label}.</p>
          )}
          {check.fit && !check.almost && shown.sizeKey === check.fit.sizeKey && (
            <p className="text-muted-foreground mt-1 text-sm">This is the largest standard size.</p>
          )}
        </div>
      </div>

      {fittingSizes.length > 0 && (
        <div className="mt-3" data-testid={`stash-sizes-${check.pattern}`}>
          <p className="text-muted-foreground text-xs font-medium">Sizes that fit</p>
          <div role="group" aria-label={`Sizes that fit ${check.name}`} className="mt-1 flex flex-wrap gap-2">
            {fittingSizes.map((size) => (
              <button
                key={size.sizeKey}
                type="button"
                aria-pressed={shown.sizeKey === size.sizeKey}
                aria-label={`Choose ${size.label} size for ${check.name}`}
                onClick={() => setSelectedSizeKey(size.sizeKey)}
                className={
                  "rounded-lg border-2 px-3 py-2 text-sm font-semibold " +
                  (shown.sizeKey === size.sizeKey
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-background text-foreground hover:border-primary/60")
                }
              >
                {size.label}{size.sizeKey === check.fit?.sizeKey ? " (largest)" : ""}
              </button>
            ))}
          </div>
        </div>
      )}

      <ul className="mt-3 space-y-1.5">
        {check.colours.map((c) => {
          const fabric = pairing[c]!;
          const use = shown.fabrics.find((f) => f.fabric === fabric);
          return (
            <li key={c} className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Swatch fabric={fabric} photo={photos[fabric]} size={24} />
                <span className="text-foreground"><strong>Fabric {fabric}</strong> for {check.colourLabels[c]}</span>
                {selectedFit && use && (
                  <span className="text-muted-foreground">
                    uses {inchesText(use.need, true)} of your {inchesText(use.along)}
                    {Math.abs(use.width - use.length) > 1e-6 ? `, cutting across the ${inchesText(use.across)} side` : ""}
                  </span>
                )}
              </div>
              {editing && (
                <div className="mt-1 pl-8">
                  <FabricChips
                    label={`Fabric for ${check.colourLabels[c]}`}
                    keys={stashKeys}
                    value={fabric}
                    photos={photos}
                    onPick={(k) => pick(c, k)}
                  />
                </div>
              )}
            </li>
          );
        })}
        {shown.fabrics.filter((f) => !Object.values(pairing).includes(f.fabric)).map((f) => (
          <li key={f.fabric} className="flex flex-wrap items-center gap-2 text-sm">
            <Swatch fabric={f.fabric} photo={photos[f.fabric]} size={24} />
            <span className="text-foreground">
              <strong>Fabric {f.fabric}</strong> for {[shown.sashingWidth > 0 && shown.assignments["sashing"] === f.fabric ? "sashing" : "", f.joinedBorder ? "border" : ""].filter(Boolean).join(" and ")}
            </span>
            {selectedFit && (
              <span className="text-muted-foreground">uses {inchesText(f.need, true)} of your {inchesText(f.along)}</span>
            )}
          </li>
        ))}
      </ul>

      {shown.fabrics.some((f) => f.joinedBorder) && (
        <p className="text-muted-foreground mt-2 text-xs">Border strips are joined end to end from shorter pieces.</p>
      )}
      {sashingOn && shown.sashingWidth === 0 && (
        <p className="text-muted-foreground mt-2 text-xs">This pattern is set without sashing, so none is added.</p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs">{STASH_NOT_INCLUDED_NOTE}</p>
        {check.swappable && (
          <button
            type="button"
            onClick={swap}
            aria-label={`Swap fabrics for ${check.name}`}
            className="text-primary inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-2"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> {simpleSwap ? "Swap fabrics" : editing ? "Done" : "Change fabrics"}
          </button>
        )}
      </div>
      {check.fit && (
        <button
          type="button"
          onClick={() => onOpen(check, shown)}
          aria-label={`Plan ${check.name} in ${shown.label} size`}
          className="bg-primary text-primary-foreground hover:bg-primary/90 mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold shadow-sm transition-colors sm:w-auto"
        >
          {locked && <Lock className="h-4 w-4" aria-hidden />} Plan this {shown.label} quilt <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      )}
    </li>
  );
}

type OpenRequest = { check: PatternCheck; size: SizeCheck };

export default function StashPage() {
  const stash = useStash();
  const deferred = useDeferredValue(stash);
  const photos = useMemo(() => stashPhotos(stash.entries), [stash.entries]);

  const fabrics = useMemo(() => usableStash(stashFabrics(deferred.entries)), [deferred.entries]);
  const stashKeys = useMemo(() => fabrics.map((f) => f.key), [fabrics]);
  const sashingFabric = stashKeys.includes(deferred.sashingFabric) ? deferred.sashingFabric : stashKeys[0];
  const borderFabric = stashKeys.includes(deferred.borderFabric) ? deferred.borderFabric : stashKeys[0];
  const checks = useMemo(
    () =>
      fabrics.length === 0
        ? []
        : checkAllPatterns(
            fabrics,
            {
              sashingFabric: deferred.sashingOn ? sashingFabric ?? null : null,
              borderFabric: deferred.borderOn ? borderFabric ?? null : null,
              sashingWidth: parseInches(deferred.sashingWidth),
              borderWidth: parseInches(deferred.borderWidth),
            },
            deferred.overrides,
          ),
    [fabrics, deferred.sashingOn, deferred.sashingWidth, deferred.borderOn, deferred.borderWidth, sashingFabric, borderFabric, deferred.overrides],
  );

  const planner = usePlanner();
  const navigate = useNavigate();
  const [unlockFor, setUnlockFor] = useState<OpenRequest | null>(null);
  const [replaceWith, setReplaceWith] = useState<OpenRequest | null>(null);

  // Opening a result: the pattern, size, block size, sashing, border, fabric
  // choices, piece sizes and pictures all go to the planner together.
  const openInPlanner = ({ check, size }: OpenRequest) => {
    setPlanner(stashPlannerPatch(size, check.pattern, stashFabrics(stash.entries), photos, planner.fabricWidth));
    navigate("/size");
  };
  const afterUnlock = (request: OpenRequest) => {
    if (planner.pattern) setReplaceWith(request);
    else openInPlanner(request);
  };
  const onOpen = (check: PatternCheck, size: SizeCheck) => {
    const request = { check, size };
    if (!isUnlocked(check.pattern)) setUnlockFor(request);
    else afterUnlock(request);
  };
  const inProgressName = planner.pattern ? getPattern(planner.pattern)?.name ?? "quilt" : "";

  const fits = checks.filter((c) => c.status === "fits");
  const close = checks.filter((c) => c.status === "almost");
  const tooMany = checks.filter((c) => c.status === "too-many-colours");
  const unchecked = checks.filter((c) => c.status === "unchecked").length;
  const fabricWord = fabrics.length === 1 ? "1 fabric" : `${fabrics.length} fabrics`;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>What can I make with my fabric? — QuiltButler</title>
        <meta
          name="description"
          content="Enter the fabric you already own and QuiltButler shows which quilt patterns you can finish, the largest size that fits, and exactly what you are short for the next size up."
        />
        <link rel="canonical" href="https://quiltbutler.com/stash" />
      </Helmet>
      <header className="border-border bg-background/90 sticky top-0 z-10 border-b backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-foreground hover:text-primary inline-flex items-center gap-1 text-sm font-medium">
            <ArrowLeft className="h-4 w-4" /> Back to patterns
          </Link>
          <span className="text-primary text-base font-semibold tracking-tight">QuiltButler</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:pt-10">
        <h1 className="text-foreground text-2xl font-semibold sm:text-3xl">What can I make with my fabric?</h1>
        <p className="text-muted-foreground mt-2 text-base">
          Enter each piece of fabric you have and see which quilts you can finish with it.
        </p>

        <section aria-labelledby="stash-fabrics" className="mt-6">
          <h2 id="stash-fabrics" className="text-foreground text-lg font-semibold">Your fabric</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Measure the usable fabric, without the selvage edges. Any size works — a fat quarter is 18 × 21.
            Sizes are remembered on this device. Pictures are never uploaded and last only for this visit, unless you
            open a quilt in the planner, which keeps its pictures on this device.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {stash.entries.map((e, i) => (
              <FabricBox key={e.id} entry={e} index={i} canRemove={stash.entries.length > 1} />
            ))}
          </div>
          {stash.entries.length < MAX_STASH_FABRICS && (
            <button
              type="button"
              onClick={addStashFabric}
              className="border-primary/60 bg-primary/5 hover:border-primary mt-3 inline-flex items-center gap-2 rounded-xl border-2 border-dashed px-4 py-3 text-sm font-semibold text-foreground"
            >
              <Plus className="h-4 w-4" /> Add fabric
            </button>
          )}
        </section>

        <section aria-labelledby="stash-extras" className="border-border bg-card mt-8 rounded-xl border-2 p-4">
          <h2 id="stash-extras" className="text-foreground text-lg font-semibold">Sashing and border</h2>
          <div className="mt-3 space-y-4">
            <div>
              <label className="flex items-center gap-3 text-sm font-medium text-foreground">
                <Switch
                  checked={stash.sashingOn}
                  onCheckedChange={(v) => setStashOptions({ sashingOn: v })}
                  aria-label="Add sashing"
                />
                Add sashing between blocks
              </label>
              {stash.sashingOn && (
                <div className="mt-3 flex flex-wrap items-end gap-3 pl-14">
                  <label className="text-muted-foreground block text-sm">
                    Width (inches)
                    <Input
                      inputMode="decimal"
                      value={stash.sashingWidth}
                      onChange={(e) => setStashOptions({ sashingWidth: e.target.value })}
                      aria-label="Sashing width in inches"
                      data-testid="stash-sashing-width"
                      className="mt-1 w-28 text-base"
                    />
                  </label>
                  {stashKeys.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pb-2 text-sm text-muted-foreground">
                      Cut from
                      <FabricChips label="Sashing fabric" keys={stashKeys} value={sashingFabric} photos={photos} onPick={(k) => setStashOptions({ sashingFabric: k })} />
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="flex items-center gap-3 text-sm font-medium text-foreground">
                <Switch
                  checked={stash.borderOn}
                  onCheckedChange={(v) => setStashOptions({ borderOn: v })}
                  aria-label="Add a border"
                />
                Add a border
              </label>
              {stash.borderOn && (
                <div className="mt-3 flex flex-wrap items-end gap-3 pl-14">
                  <label className="text-muted-foreground block text-sm">
                    Width (inches)
                    <Input
                      inputMode="decimal"
                      value={stash.borderWidth}
                      onChange={(e) => setStashOptions({ borderWidth: e.target.value })}
                      aria-label="Border width in inches"
                      data-testid="stash-border-width"
                      className="mt-1 w-28 text-base"
                    />
                  </label>
                  {stashKeys.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pb-2 text-sm text-muted-foreground">
                      Cut from
                      <FabricChips label="Border fabric" keys={stashKeys} value={borderFabric} photos={photos} onPick={(k) => setStashOptions({ borderFabric: k })} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="stash-results" className="mt-8">
          <h2 id="stash-results" className="text-foreground text-lg font-semibold">What you can make</h2>
          {fabrics.length === 0 ? (
            <p className="text-muted-foreground mt-2 text-sm" data-testid="stash-empty">
              Enter the length and width of at least one fabric to see your quilts.
            </p>
          ) : (
            <>
              <p className="text-foreground mt-2 text-sm" data-testid="stash-summary">
                With your {fabricWord}: <strong>{fits.length}</strong> {fits.length === 1 ? "pattern fits" : "patterns fit"}
                {close.length > 0 && <>, <strong>{close.length}</strong> more {close.length === 1 ? "is" : "are"} close</>}.
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                Each pattern is checked at its usual block size. {STASH_NOT_INCLUDED_NOTE}
              </p>
              {tooMany.length > 0 && (
                <p className="text-muted-foreground mt-1 text-sm" data-testid="stash-left-out">
                  {tooMany.length} {tooMany.length === 1 ? "pattern is" : "patterns are"} left out because {tooMany.length === 1 ? "it needs" : "they need"} more
                  colours than the {fabricWord} you entered. Add a fabric to see more.
                </p>
              )}
              {unchecked > 0 && (
                <p className="text-muted-foreground mt-1 text-sm">
                  {unchecked} {unchecked === 1 ? "pattern" : "patterns"} could not be checked with this fabric.
                </p>
              )}
              <ul className="mt-4 space-y-3">
                {[...fits, ...close].map((c) => (
                  <ResultCard key={c.pattern} check={c} photos={photos} stashKeys={stashKeys} sashingOn={deferred.sashingOn && parseInches(deferred.sashingWidth) > 0} onOpen={onOpen} />
                ))}
              </ul>
            </>
          )}
        </section>
      </main>

      <UnlockModal
        open={unlockFor !== null}
        onOpenChange={(o) => { if (!o) setUnlockFor(null); }}
        onUnlocked={() => {
          const request = unlockFor;
          setUnlockFor(null);
          if (request) afterUnlock(request);
        }}
      />
      <AlertDialog open={replaceWith !== null} onOpenChange={(o) => { if (!o) setReplaceWith(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the quilt you have open?</AlertDialogTitle>
            <AlertDialogDescription>
              You have a {inProgressName} quilt open in the planner. Opening this one replaces its pattern, size and
              fabric choices{replaceWith ? ` with ${replaceWith.check.name} in ${replaceWith.size.label} size` : ""}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my quilt</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const request = replaceWith;
                setReplaceWith(null);
                if (request) openInPlanner(request);
              }}
            >
              Replace it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
