/**
 * The quilter's stash for the "What can I make with my fabric?" check.
 *
 * Sizes are remembered on this device. Photos are held in memory only, so
 * they last for the current visit and are never saved or uploaded.
 */
import { useSyncExternalStore } from "react";
import { ALL_FABRIC_KEYS, type FabricKey, type PatternId } from "./planner-store";
import {
  MAX_STASH_FABRICS,
  STASH_BORDER_WIDTH,
  STASH_SASHING_WIDTH,
  type Pairing,
  type StashFabric,
} from "./stash-fit";

export const STASH_STORAGE_KEY = "quiltbutler-stash";

/** One fabric box. Sizes stay as typed so a half-typed number is not rewritten. */
export interface StashEntry {
  id: number;
  width: string;
  length: string;
  /** Current visit only. */
  photo?: string;
}

export interface StashState {
  entries: StashEntry[];
  sashingOn: boolean;
  sashingFabric: FabricKey;
  /** Finished width in inches, kept as text while typing. */
  sashingWidth: string;
  borderOn: boolean;
  borderFabric: FabricKey;
  /** Finished width in inches, kept as text while typing. */
  borderWidth: string;
  /** Fabric-to-colour choices the quilter made by hand, per pattern. */
  overrides: Partial<Record<PatternId, Pairing>>;
}

let nextId = 1;
const blank = (width = "", length = ""): StashEntry => ({ id: nextId++, width, length });

function savedEntries(saved: unknown): unknown[] {
  if (Array.isArray(saved)) return saved;
  if (saved && typeof saved === "object") {
    const entries = (saved as Record<string, unknown>).entries;
    if (Array.isArray(entries)) return entries;
  }
  return [];
}

function loadEntries(saved: unknown): StashEntry[] {
  const entries = savedEntries(saved)
    .slice(0, MAX_STASH_FABRICS)
    .map((e) => {
      const entry = e && typeof e === "object" ? e as Record<string, unknown> : {};
      return blank(typeof entry.width === "string" ? entry.width : "", typeof entry.length === "string" ? entry.length : "");
    });
  while (entries.length < 2) entries.push(blank());
  return entries;
}

function fresh(): StashState {
  let saved: unknown = null;
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(STASH_STORAGE_KEY);
    saved = raw ? JSON.parse(raw) : null;
  } catch {
    // Unreadable saved settings: start again.
  }
  const options = saved && typeof saved === "object" && !Array.isArray(saved)
    ? saved as Record<string, unknown>
    : {};
  const text = (value: unknown, fallback: string) =>
    typeof value === "string" ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : fallback;
  const fabric = (value: unknown): FabricKey =>
    typeof value === "string" && (ALL_FABRIC_KEYS as string[]).includes(value) ? value as FabricKey : "A";
  return {
    entries: loadEntries(saved),
    sashingOn: options.sashingOn === true,
    sashingFabric: fabric(options.sashingFabric),
    sashingWidth: text(options.sashingWidth, String(STASH_SASHING_WIDTH)),
    borderOn: options.borderOn === true,
    borderFabric: fabric(options.borderFabric),
    borderWidth: text(options.borderWidth, String(STASH_BORDER_WIDTH)),
    overrides: {},
  };
}

let state: StashState = fresh();
const listeners = new Set<() => void>();

function set(next: StashState, persist: boolean) {
  state = next;
  if (persist) {
    try {
      window.localStorage.setItem(
        STASH_STORAGE_KEY,
        JSON.stringify({
          entries: next.entries.map((e) => ({ width: e.width, length: e.length })),
          sashingOn: next.sashingOn,
          sashingFabric: next.sashingFabric,
          sashingWidth: next.sashingWidth,
          borderOn: next.borderOn,
          borderFabric: next.borderFabric,
          borderWidth: next.borderWidth,
        }),
      );
    } catch {
      // Saving is a convenience; the screen works without it.
    }
  }
  listeners.forEach((l) => l());
}

export const stashKey = (index: number): FabricKey => ALL_FABRIC_KEYS[index];

/** A typed size as inches; 0 when it is blank or not a number. */
export function parseInches(text: string): number {
  const n = Number.parseFloat(text.trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** The boxes as lettered fabrics, in order (Fabric A is the first box). */
export function stashFabrics(entries: StashEntry[]): StashFabric[] {
  return entries.map((e, i) => ({ key: stashKey(i), width: parseInches(e.width), length: parseInches(e.length) }));
}

export function stashPhotos(entries: StashEntry[]): Partial<Record<FabricKey, string>> {
  const out: Partial<Record<FabricKey, string>> = {};
  entries.forEach((e, i) => { if (e.photo) out[stashKey(i)] = e.photo; });
  return out;
}

export function addStashFabric() {
  if (state.entries.length >= MAX_STASH_FABRICS) return;
  set({ ...state, entries: [...state.entries, blank()] }, true);
}

/** Removing a box re-letters the ones after it, so hand-made pairings are dropped. */
export function removeStashFabric(id: number) {
  const entries = state.entries.filter((e) => e.id !== id);
  const has = (k: FabricKey) => ALL_FABRIC_KEYS.indexOf(k) < entries.length;
  set({
    ...state,
    entries,
    overrides: {},
    sashingFabric: has(state.sashingFabric) ? state.sashingFabric : "A",
    borderFabric: has(state.borderFabric) ? state.borderFabric : "A",
  }, true);
}

export function updateStashFabric(id: number, patch: Partial<Pick<StashEntry, "width" | "length" | "photo">>) {
  const sizes = "width" in patch || "length" in patch;
  set({ ...state, entries: state.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }, sizes);
}

export function setStashOptions(patch: Partial<Pick<StashState, "sashingOn" | "sashingFabric" | "sashingWidth" | "borderOn" | "borderFabric" | "borderWidth">>) {
  set({ ...state, ...patch }, true);
}

export function setStashOverride(pattern: PatternId, pairing: Pairing | null) {
  const overrides = { ...state.overrides };
  if (pairing) overrides[pattern] = pairing;
  else delete overrides[pattern];
  set({ ...state, overrides }, false);
}

/** Start again from what is saved on the device (tests, and a real page refresh). */
export function reloadStash() {
  nextId = 1;
  state = fresh();
  listeners.forEach((l) => l());
}

export function useStash(): StashState {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => state,
    () => state,
  );
}
