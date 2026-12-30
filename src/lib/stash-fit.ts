/**
 * The reverse check: "here is the fabric I own — which quilts can I finish?"
 *
 * Every number comes from `calculateYardage`. This module never works out a
 * cut itself; it only decides which settings to run the engine with and
 * compares the engine's exact inches with the quilter's pieces.
 *
 *  - Each fabric is checked at ITS OWN width. The engine subtracts
 *    SELVAGE_TRIM from the width it is given, and stash sizes are already
 *    usable inches, so the engine is run at `usable + SELVAGE_TRIM`.
 *  - Each piece is tried both ways round (width across, then length across).
 *  - A piece the fabric is too narrow for rules that direction out — the
 *    engine itself would quietly assume one piece per strip.
 *  - Border strips are joined end to end, so they are never "too narrow".
 */
import { calculateYardage, SELVAGE_TRIM, type CalcResult, type FabricRequirement } from "./yardage";
import { PATTERNS, getPattern, patternHasSashingSection, type PatternDef } from "./patterns";
import {
  ALL_FABRIC_KEYS,
  DEFAULT_PLANNER_STATE,
  SIZE_PRESETS,
  type FabricKey,
  type PatternId,
  type PlannerState,
  type SectionAssignments,
} from "./planner-store";
import { defaultBlockSize } from "./default-block-sizes";

/** One piece of fabric the quilter owns, in usable inches (no selvage). */
export interface StashFabric {
  key: FabricKey;
  width: number;
  length: number;
}

/** Sashing and border are off when their fabric is null. Widths are finished inches. */
export interface StashOptions {
  sashingFabric: FabricKey | null;
  borderFabric: FabricKey | null;
  /** Defaults to 2" when omitted. */
  sashingWidth?: number;
  /** Defaults to 3" when omitted. */
  borderWidth?: number;
}

export const NO_STASH_OPTIONS: StashOptions = { sashingFabric: null, borderFabric: null };
export const STASH_SASHING_WIDTH = 2;
export const STASH_BORDER_WIDTH = 3;
export const STASH_SIZE_KEYS = ["baby", "throw", "twin", "queen", "king"] as const;
export type StashSizeKey = (typeof STASH_SIZE_KEYS)[number];
/** Built-in patterns only draw from Fabric A–L. */
export const MAX_STASH_FABRICS = 12;

/** Pattern colour (the default fabric letter of its sections) → stash fabric. */
export type Pairing = Partial<Record<FabricKey, FabricKey>>;

export interface FabricCheck {
  fabric: FabricKey;
  width: number;
  length: number;
  /** Strips are cut across this side… */
  across: number;
  /** …and the cuts use up this side. */
  along: number;
  /** Exact inches the quilt needs along that side. */
  need: number;
  /** Inches short; 0 when there is enough. */
  short: number;
  /** Longest piece that fits across neither side of the fabric. */
  tooNarrowFor?: number;
  /** True when this fabric's border strips are joined end to end. */
  joinedBorder: boolean;
}

export interface SizeCheck {
  sizeKey: StashSizeKey;
  label: string;
  fits: boolean;
  blockSize: number;
  blocksAcross: number;
  blocksDown: number;
  finishedWidth: number;
  finishedHeight: number;
  sashingWidth: number;
  borderWidth: number;
  pairing: Pairing;
  assignments: SectionAssignments;
  fabrics: FabricCheck[];
}

export interface PatternCheck {
  pattern: PatternId;
  name: string;
  /** Pattern colours, hungriest first is not guaranteed — alphabetical. */
  colours: FabricKey[];
  /** What each colour is used for, in the pattern's own words. */
  colourLabels: Partial<Record<FabricKey, string>>;
  status: "fits" | "almost" | "too-many-colours" | "unchecked";
  /** Largest standard size that fits. */
  fit?: SizeCheck;
  /** Every standard size that fits, in Baby → King order. */
  fittingSizes: SizeCheck[];
  /** The next standard size above the largest fit (or the smallest size when nothing fits). */
  almost?: SizeCheck;
  /** False when the engine fixes which fabric goes where (Simple Squares). */
  swappable: boolean;
}

const EPS = 1e-6;
const TOO_NARROW = 1e7;
const EXTRA_SECTIONS = new Set(["sashing", "cornerstone", "border"]);
const PROBE: Record<string, FabricKey> = { sashing: "Y", cornerstone: "X", border: "Z" };
const PROBE_LETTERS = new Set<FabricKey>(["X", "Y", "Z"]);
/** Patterns whose squares take the first N fabric letters whatever is assigned. */
const FIXED_LETTER_PATTERNS = new Set<PatternId>(["simple-squares"]);

export const stashRawWidth = (usable: number) => usable + SELVAGE_TRIM;

// ---------------------------------------------------------------------------
// Engine access
// ---------------------------------------------------------------------------

type QuiltSettings = Omit<PlannerState, "assignments" | "fabricWidth">;

/** Planner settings for one pattern at one standard size (no fabrics yet). */
export function stashQuiltSettings(
  pattern: PatternDef,
  sizeKey: StashSizeKey,
  options: StashOptions,
  fabricCount: number,
): QuiltSettings {
  const preset = SIZE_PRESETS[sizeKey];
  const blockSize = defaultBlockSize(pattern.id);
  return {
    ...DEFAULT_PLANNER_STATE,
    pattern: pattern.id,
    quiltWidth: preset.w,
    quiltHeight: preset.h,
    sizePreset: sizeKey,
    blockSize,
    sashingWidth: options.sashingFabric && patternHasSashingSection(pattern) ? options.sashingWidth ?? STASH_SASHING_WIDTH : 0,
    borderWidth: options.borderFabric ? options.borderWidth ?? STASH_BORDER_WIDTH : 0,
    cornerAccentSize: pattern.id === "snowball-block" ? blockSize / 3 : 0,
    patchworkFabricCount: Math.max(2, Math.min(MAX_STASH_FABRICS, fabricCount)),
    patchworkGrid: {},
    safetyBuffer: false,
    fabricSource: "yardage",
    alternateBlocks: false,
    blockLayout: "straight",
    stash: null,
  };
}

const cache = new Map<string, CalcResult>();
function run(settings: QuiltSettings, assignments: SectionAssignments, rawWidth: number): CalcResult {
  const key = [
    settings.pattern, settings.sizePreset, settings.sashingWidth, settings.borderWidth,
    settings.patchworkFabricCount, rawWidth,
    Object.keys(assignments).sort().map((k) => k + assignments[k]).join(""),
  ].join("|");
  let hit = cache.get(key);
  if (!hit) {
    if (cache.size > 30000) cache.clear();
    hit = calculateYardage({ ...settings, assignments, fabricWidth: rawWidth });
    cache.set(key, hit);
  }
  return hit;
}

/** Forget remembered engine results (tests, or after the stash is cleared). */
export function clearStashCache() {
  cache.clear();
}

/** What one fabric needs from one engine result. */
function measure(result: CalcResult, key: FabricKey): { req?: FabricRequirement; need: number; widest: number } {
  const req = result.fabrics.find((f) => f.fabric === key);
  if (!req) return { need: 0, widest: 0 };
  let widest = 0;
  for (const p of req.pieces) {
    // Border strips are full-width strips joined end to end.
    if (p.label === "Border strips") continue;
    if (p.w > widest) widest = p.w;
  }
  return { req, need: req.totalInches, widest };
}

function orientations(f: StashFabric): { across: number; along: number }[] {
  const a = { across: f.width, along: f.length };
  return Math.abs(f.width - f.length) < EPS ? [a] : [a, { across: f.length, along: f.width }];
}

// ---------------------------------------------------------------------------
// Placing fabrics: each one at its own width, both ways round
// ---------------------------------------------------------------------------

interface Placed {
  fabric: StashFabric;
  across: number;
  along: number;
  req?: FabricRequirement;
  need: number;
  short: number;
  tooNarrowFor?: number;
  /** The engine result this fabric's numbers were read from. */
  result: CalcResult;
  /** Usable width that result was run at (narrower than `across` for linked fabrics). */
  runWidth: number;
}

function place(
  runAt: (rawWidth: number) => CalcResult,
  used: StashFabric[],
  linked: FabricKey[][],
): Placed[] {
  const out = new Map<FabricKey, Placed>();
  const score = (p: Placed) => (p.tooNarrowFor ? TOO_NARROW + p.tooNarrowFor : p.short);
  const at = (f: StashFabric, o: { across: number; along: number }, runWidth: number): Placed => {
    const result = runAt(stashRawWidth(runWidth));
    const m = measure(result, f.key);
    return {
      fabric: f, across: o.across, along: o.along, req: m.req, need: m.need,
      short: Math.max(0, m.need - o.along) < EPS ? 0 : m.need - o.along,
      tooNarrowFor: m.widest > runWidth + EPS ? m.widest : undefined,
      result, runWidth,
    };
  };

  // Fabrics sewn together as strips share one strip length, so both are
  // checked at the narrower of the two widths.
  for (const group of linked) {
    const members = group.map((k) => used.find((f) => f.key === k)).filter(Boolean) as StashFabric[];
    if (members.length < 2) continue;
    let best: Placed[] | null = null;
    const walk = (i: number, picked: { across: number; along: number }[]) => {
      if (i === members.length) {
        const shared = Math.min(...picked.map((o) => o.across));
        const placed = members.map((f, k) => at(f, picked[k], shared));
        const total = placed.reduce((n, p) => n + score(p), 0);
        if (!best || total < best.reduce((n, p) => n + score(p), 0) - EPS) best = placed;
        return;
      }
      for (const o of orientations(members[i])) walk(i + 1, [...picked, o]);
    };
    walk(0, []);
    (best ?? []).forEach((p: Placed) => out.set(p.fabric.key, p));
  }

  for (const f of used) {
    if (out.has(f.key)) continue;
    let best: Placed | null = null;
    for (const o of orientations(f)) {
      const p = at(f, o, o.across);
      if (!best || score(p) < score(best) - EPS) best = p;
    }
    // Short only because the piece's own short side is smaller than a cut the
    // colour needs: more length would not help, so call it too narrow.
    if (best && best.short > 0 && !best.tooNarrowFor && best.req) {
      const smallest = Math.max(0, ...best.req.pieces.filter((p) => p.label !== "Border strips").map((p) => Math.min(p.w, p.h)));
      if (Math.min(f.width, f.length) + EPS < smallest) best = { ...best, tooNarrowFor: smallest };
    }
    out.set(f.key, best!);
  }
  return used.map((f) => out.get(f.key)!);
}

/** Fabrics whose cuts are sewn together as strips before cross-cutting. */
function linkedFabrics(pattern: PatternId, assignments: SectionAssignments): FabricKey[][] {
  if (pattern !== "farmers-daughter") return [];
  const a = assignments["background"], b = assignments["accent"];
  return a && b && a !== b ? [[a, b]] : [];
}

// ---------------------------------------------------------------------------
// Colours and assignments
// ---------------------------------------------------------------------------

function probeAssignments(pattern: PatternDef): SectionAssignments {
  const a: SectionAssignments = {};
  for (const s of pattern.sections) a[s.id] = PROBE[s.id] ?? s.defaultFabric;
  return a;
}

/** The fabrics a pattern's blocks need, as the default letters of its sections. */
export function patternColours(pattern: PatternDef, fabricCount: number): FabricKey[] {
  const settings = stashQuiltSettings(pattern, "baby", NO_STASH_OPTIONS, fabricCount);
  const result = run(settings, probeAssignments(pattern), stashRawWidth(42.5));
  return result.fabrics.map((f) => f.fabric).filter((k) => !PROBE_LETTERS.has(k));
}

function colourLabels(pattern: PatternDef, colours: FabricKey[]): Partial<Record<FabricKey, string>> {
  const out: Partial<Record<FabricKey, string>> = {};
  for (const c of colours) {
    const labels = pattern.sections.filter((s) => !EXTRA_SECTIONS.has(s.id) && s.defaultFabric === c).map((s) => s.label);
    out[c] = FIXED_LETTER_PATTERNS.has(pattern.id) || labels.length === 0 ? "Squares" : labels.join(", ");
  }
  return out;
}

/** Planner assignments for a pairing: every section follows its colour. */
export function stashAssignments(pattern: PatternDef, pairing: Pairing, options: StashOptions): SectionAssignments {
  const a: SectionAssignments = {};
  for (const s of pattern.sections) {
    if (s.id === "border") {
      if (options.borderFabric) a[s.id] = options.borderFabric;
    } else if (s.id === "sashing" || s.id === "cornerstone") {
      a[s.id] = options.sashingFabric ?? s.defaultFabric;
    } else {
      a[s.id] = pairing[s.defaultFabric] ?? s.defaultFabric;
    }
  }
  return a;
}

// ---------------------------------------------------------------------------
// One pattern at one size
// ---------------------------------------------------------------------------

/** Confirm one pairing with the real assignment. Null when the engine uses a fabric the stash does not hold. */
export function evaluatePairing(
  pattern: PatternDef,
  sizeKey: StashSizeKey,
  options: StashOptions,
  fabrics: StashFabric[],
  pairing: Pairing,
): SizeCheck | null {
  const settings = stashQuiltSettings(pattern, sizeKey, options, fabrics.length);
  const assignments = stashAssignments(pattern, pairing, options);
  const keys = new Set<FabricKey>(Object.values(pairing) as FabricKey[]);
  if (settings.sashingWidth > 0 && options.sashingFabric) keys.add(options.sashingFabric);
  if (settings.borderWidth > 0 && options.borderFabric) keys.add(options.borderFabric);
  const used = fabrics.filter((f) => keys.has(f.key));
  if (used.length !== keys.size) return null;

  const runAt = (raw: number) => run(settings, assignments, raw);
  const placed = place(runAt, used, linkedFabrics(pattern.id, assignments));
  const first = placed[0]?.result ?? runAt(stashRawWidth(42.5));
  if (first.unsupported || first.fabrics.some((f) => !keys.has(f.fabric))) return null;
  const grid = first.grid ?? { blocksAcross: 1, blocksDown: 1, sashWidth: 0 };
  const border = settings.borderWidth;
  const side = (n: number) => n * settings.blockSize + Math.max(0, n - 1) * grid.sashWidth + 2 * border;

  const checks: FabricCheck[] = placed.map((p) => ({
    fabric: p.fabric.key,
    width: p.fabric.width,
    length: p.fabric.length,
    across: p.across,
    along: p.along,
    need: p.need,
    short: p.short,
    tooNarrowFor: p.tooNarrowFor,
    joinedBorder: border > 0 && options.borderFabric === p.fabric.key,
  }));
  return {
    sizeKey,
    label: SIZE_PRESETS[sizeKey].label.replace(/\s*\(.*\)$/, ""),
    fits: checks.every((c) => c.short === 0 && !c.tooNarrowFor),
    blockSize: settings.blockSize,
    blocksAcross: grid.blocksAcross,
    blocksDown: grid.blocksDown,
    finishedWidth: side(grid.blocksAcross),
    finishedHeight: side(grid.blocksDown),
    sashingWidth: settings.sashingWidth,
    borderWidth: border,
    pairing,
    assignments,
    fabrics: checks,
  };
}

const totalShort = (c: SizeCheck) => c.fabrics.reduce((n, f) => n + (f.tooNarrowFor ? TOO_NARROW : f.short), 0);

/** Best pairing for one pattern at one size: a fit if any pairing fits, else the closest miss. */
export function checkSize(
  pattern: PatternDef,
  sizeKey: StashSizeKey,
  options: StashOptions,
  fabrics: StashFabric[],
  colours: FabricKey[],
  override?: Pairing,
): SizeCheck | null {
  if (override) return evaluatePairing(pattern, sizeKey, options, fabrics, override);
  if (FIXED_LETTER_PATTERNS.has(pattern.id)) {
    const identity: Pairing = {};
    colours.forEach((c) => { identity[c] = c; });
    return evaluatePairing(pattern, sizeKey, options, fabrics, identity);
  }

  // What every colour needs at every width the stash offers, from one engine
  // run per width with sashing and border on their own letters.
  const settings = stashQuiltSettings(pattern, sizeKey, options, fabrics.length);
  const probe = probeAssignments(pattern);
  const table = new Map<number, CalcResult>();
  const at = (across: number) => {
    let r = table.get(across);
    if (!r) { r = run(settings, probe, stashRawWidth(across)); table.set(across, r); }
    return r;
  };
  const sashOn = settings.sashingWidth > 0;
  const cost = (colour: FabricKey | null, f: StashFabric): number => {
    let best = TOO_NARROW;
    for (const o of orientations(f)) {
      const r = at(o.across);
      let need = 0, widest = 0;
      const add = (k: FabricKey) => { const m = measure(r, k); need += m.need; widest = Math.max(widest, m.widest); };
      if (colour) add(colour);
      if (sashOn && options.sashingFabric === f.key) { add("Y"); add("X"); }
      if (options.borderFabric === f.key) add("Z");
      if (widest > o.across + EPS) continue;
      best = Math.min(best, Math.max(0, need - o.along));
    }
    return best;
  };

  // Hungriest colour first, largest fabric first: the first pairing tried is
  // "largest fabric to the colour that uses the most".
  const widestAcross = Math.max(...fabrics.flatMap((f) => [f.width, f.length]));
  const order = [...colours].sort((a, b) => measure(at(widestAcross), b).need - measure(at(widestAcross), a).need);
  const byArea = [...fabrics].sort((a, b) => b.width * b.length - a.width * a.length);
  const extras = byArea.filter((f) => (sashOn && options.sashingFabric === f.key) || options.borderFabric === f.key);
  const alone = new Map(extras.map((f) => [f.key, cost(null, f)] as const));
  const base = [...alone.values()].reduce((n, v) => n + v, 0);

  const fitting: Pairing[] = [];
  let best: Pairing | null = null, bestCost = Infinity, nodes = 0;
  const taken = new Set<FabricKey>();
  const current: Pairing = {};
  const walk = (i: number, running: number) => {
    if (fitting.length >= 12 || ++nodes > 40000) return;
    if (running >= bestCost - EPS && (fitting.length > 0 || running > EPS)) {
      if (running > EPS) return;
    }
    if (i === order.length) {
      if (running <= EPS) fitting.push({ ...current });
      if (running < bestCost - EPS) { bestCost = running; best = { ...current }; }
      return;
    }
    for (const f of byArea) {
      if (taken.has(f.key)) continue;
      const added = cost(order[i], f) - (alone.get(f.key) ?? 0);
      const next = running + Math.max(0, added);
      if (next >= bestCost - EPS && next > EPS) continue;
      taken.add(f.key);
      current[order[i]] = f.key;
      walk(i + 1, next);
      taken.delete(f.key);
      delete current[order[i]];
    }
  };
  walk(0, base);

  // Every result is confirmed with the real assignment before it is shown.
  let closest: SizeCheck | null = null;
  for (const pairing of fitting) {
    const check = evaluatePairing(pattern, sizeKey, options, fabrics, pairing);
    if (!check) continue;
    if (check.fits) return check;
    if (!closest || totalShort(check) < totalShort(closest)) closest = check;
  }
  if (!closest && best) closest = evaluatePairing(pattern, sizeKey, options, fabrics, best);
  return closest;
}

// ---------------------------------------------------------------------------
// One pattern across the standard sizes, and the whole library
// ---------------------------------------------------------------------------

export function usableStash(fabrics: StashFabric[]): StashFabric[] {
  return fabrics.filter((f) => f.width > 0 && f.length > 0 && Number.isFinite(f.width) && Number.isFinite(f.length));
}

export function checkPattern(
  patternId: PatternId,
  stash: StashFabric[],
  options: StashOptions = NO_STASH_OPTIONS,
  override?: Pairing,
): PatternCheck | null {
  const pattern = getPattern(patternId);
  if (!pattern || !pattern.hasMath) return null;
  const fabrics = usableStash(stash);
  const colours = patternColours(pattern, fabrics.length);
  const base = {
    pattern: pattern.id,
    name: pattern.name,
    colours,
    colourLabels: colourLabels(pattern, colours),
    swappable: !FIXED_LETTER_PATTERNS.has(pattern.id) && colours.length > 0,
    fittingSizes: [],
  };
  if (colours.length === 0) return { ...base, status: "unchecked" };
  if (colours.length > fabrics.length) return { ...base, status: "too-many-colours" };
  const keys = new Set(fabrics.map((f) => f.key));
  const opts: StashOptions = {
    sashingFabric: options.sashingFabric && keys.has(options.sashingFabric) ? options.sashingFabric : null,
    borderFabric: options.borderFabric && keys.has(options.borderFabric) ? options.borderFabric : null,
    sashingWidth: options.sashingWidth,
    borderWidth: options.borderWidth,
  };
  const valid = override && colours.every((c) => override[c] && keys.has(override[c]!))
    && new Set(colours.map((c) => override[c])).size === colours.length ? override : undefined;

  // Check every size independently. A smaller quilt is not assumed to fit
  // merely because a larger one does: piece widths and joined borders matter.
  const checked: SizeCheck[] = [];
  for (const sizeKey of STASH_SIZE_KEYS) {
    const check = checkSize(pattern, sizeKey, opts, fabrics, colours, valid);
    if (check) checked.push(check);
  }
  const fittingSizes = checked.filter((check) => check.fits);
  if (fittingSizes.length > 0) {
    const fit = fittingSizes[fittingSizes.length - 1];
    const fitIndex = STASH_SIZE_KEYS.indexOf(fit.sizeKey);
    const almost = checked.find((check) => STASH_SIZE_KEYS.indexOf(check.sizeKey) > fitIndex);
    return { ...base, status: "fits", fit, fittingSizes, almost };
  }
  if (checked.length === 0) return { ...base, status: "unchecked" };
  return { ...base, status: "almost", almost: checked[0] };
}

const sizeRank = (c?: SizeCheck) => (c ? STASH_SIZE_KEYS.indexOf(c.sizeKey) : -1);

/** Order results: biggest finished quilt first, then closest misses, then the rest. */
export function sortPatternChecks(checks: PatternCheck[]): PatternCheck[] {
  const group = (c: PatternCheck) => (c.status === "fits" ? 0 : c.status === "almost" ? 1 : 2);
  return [...checks].sort((a, b) =>
    group(a) - group(b)
    || (a.status === "fits" ? sizeRank(b.fit) - sizeRank(a.fit) : 0)
    || (a.status === "almost" && a.almost && b.almost ? totalShort(a.almost) - totalShort(b.almost) : 0)
    || a.name.localeCompare(b.name));
}

/** Every pattern in the library against the stash. */
export function checkAllPatterns(
  stash: StashFabric[],
  options: StashOptions = NO_STASH_OPTIONS,
  overrides: Partial<Record<PatternId, Pairing>> = {},
): PatternCheck[] {
  const out: PatternCheck[] = [];
  for (const p of PATTERNS) {
    const check = checkPattern(p.id, stash, options, overrides[p.id]);
    if (check) out.push(check);
  }
  return sortPatternChecks(out);
}

// ---------------------------------------------------------------------------
// Wording
// ---------------------------------------------------------------------------

const FRACTIONS = ["", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"];
/** Inches to the nearest eighth; `up` rounds a shortfall or a need upward so it is never understated. */
export function inchesText(value: number, up = false): string {
  const eighths = up ? Math.ceil(value * 8 - 1e-6) : Math.round(value * 8);
  const whole = Math.floor(eighths / 8), part = FRACTIONS[eighths % 8];
  return `${whole === 0 && part ? "" : whole}${whole !== 0 && part ? " " : ""}${part}"`;
}

/** A shortfall as quarter yards, rounded up. */
export function quarterYardsText(inches: number): string {
  const quarters = Math.max(1, Math.ceil(inches / 9 - 1e-6));
  const whole = Math.floor(quarters / 4), part = ["", "1/4", "1/2", "3/4"][quarters % 4];
  return `${whole === 0 && part ? "" : whole}${whole !== 0 && part ? " " : ""}${part} yd`;
}

/** What is short for a size that does not fit, one plain phrase per fabric. */
export function shortfallPhrases(check: SizeCheck): string[] {
  return check.fabrics
    .filter((f) => f.tooNarrowFor || f.short > 0)
    .map((f) =>
      f.tooNarrowFor
        ? `Fabric ${f.fabric} is too narrow for the ${inchesText(f.tooNarrowFor)} pieces this colour needs`
        : `${inchesText(f.short, true)} (${quarterYardsText(f.short)}) short of Fabric ${f.fabric}`);
}

export function almostText(check: SizeCheck): string {
  return `${check.label} almost: ${shortfallPhrases(check).join("; ")}`;
}

// ---------------------------------------------------------------------------
// The planner, when a quilt was opened from the stash check
// ---------------------------------------------------------------------------

export const STASH_STRIP_NOTE =
  "Strip counts for each fabric are in its cutting diagram below, worked out for the piece you own.";

/**
 * `calculateYardage` for the planner. An ordinary quilt is returned untouched.
 * A quilt opened from the stash check gets each stash fabric's cutting plan
 * from an engine run at that fabric's own width and best direction.
 */
export function planYardage(s: PlannerState): CalcResult {
  const base = calculateYardage(s);
  const stash = s.stash;
  if (!stash || base.unsupported || !s.pattern) return base;
  const used: StashFabric[] = base.fabrics
    .filter((f) => stash[f.fabric] && stash[f.fabric]!.width > 0 && stash[f.fabric]!.length > 0)
    .map((f) => ({ key: f.fabric, ...stash[f.fabric]! }));
  if (used.length === 0) return base;

  const runs = new Map<number, CalcResult>();
  const runAt = (raw: number) => {
    let r = runs.get(raw);
    if (!r) { r = calculateYardage({ ...s, fabricWidth: raw }); runs.set(raw, r); }
    return r;
  };
  const linked = linkedFabrics(s.pattern, s.assignments);
  const placed = place(runAt, used, linked);
  const byKey = new Map(placed.map((p) => [p.fabric.key, p] as const));

  const fabrics = base.fabrics.map((f) => {
    const p = byKey.get(f.fabric);
    if (!p || !p.req) return f;
    return {
      ...p.req,
      stash: {
        width: p.fabric.width, length: p.fabric.length, across: p.runWidth, along: p.along,
        short: p.short, tooNarrowFor: p.tooNarrowFor, boltYards: f.yards,
      },
    };
  });

  // Sewing notes that quote strip counts depend on the width they were run at.
  const linkedRun = linked.length ? byKey.get(linked[0][0])?.result : undefined;
  const results = placed.map((p) => p.result);
  const sameLength = results.every((r) => (r.notes?.length ?? 0) === (base.notes?.length ?? 0));
  let pointed = false;
  const notes = !sameLength
    ? (linkedRun ?? results[0]).notes
    : (base.notes ?? []).flatMap((note, i) => {
        const versions = results.map((r) => r.notes![i]);
        if (versions.every((v) => v === versions[0])) return [versions[0]];
        const named = placed.filter((p) => note.includes(`Fabric ${p.fabric.key}`));
        if (named.length === 1) return [named[0].result.notes![i]];
        if (linkedRun) return [linkedRun.notes![i]];
        if (pointed) return [];
        pointed = true;
        return [STASH_STRIP_NOTE];
      });
  return { ...base, ...(linkedRun ? { pressPlanMap: linkedRun.pressPlanMap } : {}), fabrics, notes };
}

/** "18" × 21"" — a stash piece as the quilter entered it. */
export function stashPieceText(piece: { width: number; length: number }): string {
  return `${inchesText(piece.width)} × ${inchesText(piece.length)}`;
}

/**
 * Yards still to buy for one fabric in the planner. A fabric the quilter owns
 * enough of costs nothing; a short one needs its shortfall (to the next
 * quarter yard); one that is too narrow has to be bought whole.
 */
export function yardsToBuy(req: FabricRequirement): number {
  const st = req.stash;
  if (!st) return req.yards;
  if (st.tooNarrowFor) return st.boltYards;
  if (st.short <= 0) return 0;
  return Math.max(1, Math.ceil(st.short / 9 - 1e-6)) / 4;
}

/** Planner settings that open a stash result in the planner. */
export function stashPlannerPatch(
  check: SizeCheck,
  patternId: PatternId,
  stash: StashFabric[],
  photos: Partial<Record<FabricKey, string>>,
  currentFabricWidth: number,
): Partial<PlannerState> {
  const pattern = getPattern(patternId)!;
  const fabrics = usableStash(stash);
  const settings = stashQuiltSettings(pattern, check.sizeKey, {
    sashingFabric: check.sashingWidth > 0 ? check.assignments["sashing"] ?? null : null,
    borderFabric: check.borderWidth > 0 ? check.assignments["border"] ?? null : null,
    sashingWidth: check.sashingWidth,
    borderWidth: check.borderWidth,
  }, fabrics.length);
  const sizes: NonNullable<PlannerState["stash"]> = {};
  for (const f of fabrics) sizes[f.key] = { width: f.width, length: f.length };
  return {
    pattern: patternId,
    quiltWidth: settings.quiltWidth,
    quiltHeight: settings.quiltHeight,
    sizePreset: settings.sizePreset,
    blockSize: settings.blockSize,
    sashingWidth: settings.sashingWidth,
    borderWidth: settings.borderWidth,
    cornerAccentSize: settings.cornerAccentSize,
    patchworkFabricCount: settings.patchworkFabricCount,
    patchworkGrid: {},
    fabricSource: "yardage",
    alternateBlocks: false,
    blockLayout: "straight",
    // The stash check compares exact inches, so the planner opens the same way.
    safetyBuffer: false,
    // Backing, batting and binding still come off a bolt.
    fabricWidth: currentFabricWidth > 0 ? currentFabricWidth : 44,
    assignments: check.assignments,
    fabricPhotos: { ...photos },
    stash: sizes,
  };
}

export { ALL_FABRIC_KEYS };
