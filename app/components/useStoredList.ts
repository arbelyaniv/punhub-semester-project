"use client";

import { useCallback, useEffect, useState } from "react";

function readList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the list just won't persist.
  }
}

/**
 * A list of strings persisted in localStorage under `key`.
 * Starts empty and loads after mount so server and client render the same markup.
 */
export function useStoredList(key: string) {
  const [list, setList] = useState<string[]>([]);

  useEffect(() => {
    setList(readList(key));

    // Keep multiple open tabs in sync.
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) setList(readList(key));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  /** Applies `change` to the current list and saves the result. */
  const update = useCallback(
    (change: (current: string[]) => string[]) => {
      setList((current) => {
        const next = change(current);
        writeList(key, next);
        return next;
      });
    },
    [key],
  );

  return [list, update] as const;
}
