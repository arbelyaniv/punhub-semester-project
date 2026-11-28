"use client";

import { useCallback } from "react";
import { useStoredList } from "./useStoredList";

/** Favorite resources, identified by their href, persisted in localStorage. */
export function useFavorites() {
  const [favorites, update] = useStoredList("punhub:favorites");

  const toggleFavorite = useCallback(
    (href: string) =>
      update((current) =>
        current.includes(href) ? current.filter((item) => item !== href) : [...current, href],
      ),
    [update],
  );

  const clearFavorites = useCallback(() => update(() => []), [update]);

  return { favorites, toggleFavorite, clearFavorites };
}
