"use client";

import { useCallback, useSyncExternalStore } from "react";
import { type DraftLine, exampleDraft, parseStoredDrafts } from "./draft";

/**
 * The form's lines, persisted to localStorage so a reload never loses what the user typed.
 * useSyncExternalStore (rather than useState + useEffect) means the server render and the first
 * client render agree on the default, and React swaps in the stored value without a mismatch.
 */

const STORAGE_KEY = "tokentrim:workload:v1";
const DEFAULT_DRAFTS: DraftLine[] = [exampleDraft()];

const listeners = new Set<() => void>();
/** Used when localStorage is unavailable (private mode, blocked storage): the form still works. */
let memoryRaw: string | null = null;
let cachedRaw: string | null | undefined;
let cached: DraftLine[] = DEFAULT_DRAFTS;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryRaw;
  }
}

function getSnapshot(): DraftLine[] {
  const raw = readRaw();
  // Return the same array while the stored text is unchanged, or React would re-render forever.
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  let parsed: DraftLine[] | null = null;
  if (raw !== null) {
    try {
      parsed = parseStoredDrafts(JSON.parse(raw));
    } catch {
      parsed = null;
    }
  }
  cached = parsed ?? DEFAULT_DRAFTS;
  return cached;
}

function getServerSnapshot(): DraftLine[] {
  return DEFAULT_DRAFTS;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // Keep two open tabs in step.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(drafts: DraftLine[]): void {
  const raw = JSON.stringify(drafts);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    memoryRaw = raw;
  }
  // We already have the parsed form, so skip re-parsing it, and keep untouched lines as the same
  // objects so their editors don't re-render.
  cachedRaw = raw;
  cached = drafts;
  for (const listener of listeners) listener();
}

export function useWorkloadDrafts(): [
  DraftLine[],
  (update: (current: DraftLine[]) => DraftLine[]) => void,
] {
  const drafts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const update = useCallback(
    (fn: (current: DraftLine[]) => DraftLine[]) => write(fn(getSnapshot())),
    [],
  );
  return [drafts, update];
}
