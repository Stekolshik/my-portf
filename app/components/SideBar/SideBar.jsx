"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "./sideBar.css";
import { fetchGenreCorpus, GENRE_COUNT } from "../../lib/genreFetcher";
import { movieCache } from "../../cache/MovieCache";
import { syncRatingsFromServer, getOrCreateUserId } from "../../hooks/useUserData";
import { Poppins } from "next/font/google";
import { MovieIcon, ErrorIcon } from "../icons/Icons.jsx";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export default function SideBar() {
  const pathname = usePathname();
  const activeTab = pathname === "/rated" ? "rated" : "movies";

  const [loading, setLoading] = useState(false);
  const [genreIndex, setGenreIndex] = useState(0);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);
  const [lastGenre, setLastGenre] = useState("");
  const [genreTotal, setGenreTotal] = useState(GENRE_COUNT);

  const [userId, setUserId] = useState("");
  const [banner, setBanner] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    setUserId(getOrCreateUserId());
  }, []);

  const emitUserChange = (newId) => {
    window.dispatchEvent(
      new CustomEvent("user-id-changed", { detail: { userId: newId } })
    );
  };

  const handleDownload = () => {
    // click again while loading cancels, keeping the progress made so far
    if (loading) {
      abortRef.current?.abort();
      return;
    }

    setError(null);
    setLoading(true);
    setGenreIndex(0);
    setGenreTotal(GENRE_COUNT);
    setTotal(0);
    setLastGenre("");

    const controller = new AbortController();
    abortRef.current = controller;

    fetchGenreCorpus({
      signal: controller.signal,
      onProgress: (genreName, countSoFar, totalGenres) => {
        setGenreIndex((prev) => prev + 1);
        setLastGenre(genreName);
        setTotal((prev) => prev + countSoFar);
        if (totalGenres) setGenreTotal(totalGenres);
      },
      onComplete: (corpus, { aborted } = {}) => {
        if (corpus.length) {
          // some genres may have failed, but the result itself succeeded
          setError(null);
          if (aborted) {
            movieCache.addBatch(corpus);
            setBanner({
              text: `Download cancelled. ${corpus.length} movies were kept.`,
            });
          } else {
            movieCache.clear();
            movieCache.addBatch(corpus);
          }
          movieCache.saveToLocal();
          // clear() above wiped the local user_rating values, so re-apply
          // the server's ratings before redrawing the list
          syncRatingsFromServer(userId).then(() => {
            window.dispatchEvent(new CustomEvent("movie-cache-updated"));
          });
        } else if (aborted) {
          setBanner({ text: "Download cancelled." });
        } else {
          setError("No movies loaded. The previous cache was kept.");
        }
        setLoading(false);
      },
      onError: (err) => {
        setError(err.message || "Error on loading");
      },
    });
  };

  const handleClearCache = () => {
    if (window.confirm("Are you sure you want to clear the cache?")) {
      movieCache.clear();
      window.location.reload();
    }
  };

  const handleLogin = () => {
    const trimmed = userId.trim();
    if (!trimmed) return;
    localStorage.setItem("user_id", trimmed);
    emitUserChange(trimmed);

    syncRatingsFromServer(trimmed).then(() => {
      window.dispatchEvent(new CustomEvent("movie-cache-updated"));
    });

    setBanner({
      text: (
        <>
          Signed in by ID:{" "}
          <span style={{ color: "green", fontWeight: "bold" }}>{trimmed}</span>
        </>
      ),
    });
  };

  const handleLogout = () => {
    if (window.confirm("Reset local ratings and get a new login ID?")) {
      localStorage.removeItem("user_id");
      const newId = crypto.randomUUID();
      localStorage.setItem("user_id", newId);
      setUserId(newId);
      emitUserChange(newId);

      setBanner({
        text: "Signed out. A new login ID has been created, and the ratings have been reset.",
      });
    }
  };

  return (
    <section className="sideBar">
      <div className={`sideBar_title ${poppins.className}`}>Menu</div>

      <div className="sideBar_butts">
        <div className="sideBar_movies">
          <Link
            href="/movies"
            className={`sideBar_movies_button ${
              activeTab === "movies" ? "active" : ""
            }`}
          >
            Movies
          </Link>
        </div>

        <div className="sideBar_rated">
          <Link
            href="/rated"
            className={`sideBar_rated_button ${
              activeTab === "rated" ? "active" : ""
            }`}
          >
            Rated movies
          </Link>
        </div>

        <div className="sideBar_auth">
          {banner && <div className="sideBar_banner">{banner.text}</div>}
          <div className="text">Enter code for login</div>
          <div className="input_login">
            <input
              className="inputL"
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              aria-label="Enter user ID"
            />
          </div>
          <button className="login" onClick={handleLogin}>
            Login
          </button>
          <button className="unLogin" onClick={handleLogout}>
            New user
          </button>
        </div>

        <div className="divide"></div>
        <div className="cacheButtons">
          <button
            className="sideBar_load_button"
            onClick={handleDownload}
            title={loading ? "Click to cancel" : undefined}
          >
            {loading
              ? `Loading: ${lastGenre} (${genreIndex}/${genreTotal})`
              : "Download cache"}
          </button>
          {loading && (
            <div className="sideBar_progress">
              <MovieIcon /> Unique films: {total}
            </div>
          )}
          {error && (
            <div className="sideBar_error">
              <ErrorIcon /> {error}
            </div>
          )}

          <button className="sideBar_clear_button" onClick={handleClearCache}>
            delete cache
          </button>
        </div>
      </div>
    </section>
  );
}
