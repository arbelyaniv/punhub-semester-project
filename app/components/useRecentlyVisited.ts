"use client";

import { useCallback } from "react";
import { useStoredList } from "./useStoredList";

const MAX_RECENT = 5;

/** The last few resources the user opened, by href, most recent first, persisted in localStorage. */
export function useRecentlyVisited() {
  const [recent, update] = useStoredList("punhub:recent");

  const recordVisit = useCallback(
    (href: string) =>
      update((current) => [href, ...current.filter((item) => item !== href)].slice(0, MAX_RECENT)),
    [update],
  );

  const clearRecent = useCallback(() => update(() => []), [update]);

  return { recent, recordVisit, clearRecent };
}
