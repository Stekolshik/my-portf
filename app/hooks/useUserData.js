"use client";
import { useEffect, useRef, useState } from "react";
import { getGenres, getRatings } from "../lib/api";
import { movieCache } from "../cache/MovieCache";

const USER_ID_KEY = "user_id";

// Creates the user ID once (if missing) and always returns the stored one.
// Every useUserId instance calls it on mount, so all consumers converge on
// the same ID regardless of component effect ordering.
export function getOrCreateUserId() {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(USER_ID_KEY, id);
  }
  return id;
}

export function useUserId() {
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    setUserId(getOrCreateUserId());
  }, []);

  useEffect(() => {
    const onUserChange = (e) => {
      setUserId(e.detail?.userId ?? localStorage.getItem("user_id"));
    };
    const onStorage = (e) => {
      if (e.key === "user_id") setUserId(e.newValue);
    };
    window.addEventListener("user-id-changed", onUserChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("user-id-changed", onUserChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return userId;
}

export function useGenres() {
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    let mounted = true;
    getGenres().then((list) => {
      if (mounted) setGenres(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return genres;
}

// Fetch this user's ratings from the server (the source of truth) and
// overlay them onto the cache. Used on login and after a cache download,
// because movieCache.clear() wipes the local user_rating values.
export async function syncRatingsFromServer(userId, { signal } = {}) {
  if (!userId) return;
  try {
    const serverRatings = await getRatings(userId, { signal });
    Object.entries(serverRatings).forEach(([movieId, { user_rating }]) =>
      movieCache.updateRating(Number(movieId), user_rating)
    );
    movieCache.saveToLocal();
  } catch (err) {
    if (err.name !== "AbortError")
      console.error("Error loading ratings:", err);
  }
}

export function useRatingsSync(userId, onSynced) {
  // keep the latest callback without re-running the sync on every keystroke
  const onSyncedRef = useRef(onSynced);
  useEffect(() => {
    onSyncedRef.current = onSynced;
  });

  useEffect(() => {
    movieCache.loadFromLocal();

    if (!userId) {
      onSyncedRef.current();
      return;
    }

    const controller = new AbortController();

    // the server is the source of truth: drop local ratings, then merge
    movieCache.resetRatings();

    syncRatingsFromServer(userId, { signal: controller.signal }).finally(
      () => {
        if (!controller.signal.aborted) onSyncedRef.current();
      }
    );

    return () => controller.abort();
  }, [userId]);
}

export function useCacheUpdated(onUpdate) {
  useEffect(() => {
    window.addEventListener("movie-cache-updated", onUpdate);
    return () => window.removeEventListener("movie-cache-updated", onUpdate);
  }, [onUpdate]);
}
