import { useCallback, useEffect, useState } from "react";

// The current time, updated every `everyMs`, so "12 seconds ago" keeps counting.
export function useNow(everyMs = 5000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}

// Starred devices, remembered in this browser. They are listed first.
const FAVORITES_KEY = "ipem-favorites";

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState(readFavorites);

  const toggleFavorite = useCallback((id) => {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((f) => f !== id) : [...current, id];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        /* storage blocked: favorites last until the page reloads */
      }
      return next;
    });
  }, []);

  return [favorites, toggleFavorite];
}
