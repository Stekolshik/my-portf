"use client";
import React, { useState, useEffect, useRef } from "react";
import FilmsPage from "../../../components/movies/films/FilmsPage";
import { getGenres } from "../../../lib/api";
import { SearchIcon } from "../../icons/Icons.jsx";
import "./header.css";

const FILTERS_KEY = "movies_filters";

const DEFAULT_FILTERS = {
  genre: "all",
  releaseYear: "all",
  ratingFrom: "all",
  ratingTo: "all",
  sortBy: "none",
};

export default function Header() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [genreOptions, setGenreOptions] = useState([]);
  const firstSaveRef = useRef(true);

  useEffect(() => {
    let mounted = true;
    getGenres().then((genres) => {
      if (mounted) setGenreOptions(genres);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // keep filters across tab switches; merge with defaults so a saved
  // object from an older version of the app cannot break the page
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(FILTERS_KEY) || "null");
      if (saved) {
        setFilters({ ...DEFAULT_FILTERS, ...(saved.filters || {}) });
        setSearchTerm(typeof saved.searchTerm === "string" ? saved.searchTerm : "");
      }
    } catch (err) {
      console.warn("Failed to restore filters:", err);
    }
  }, []);

  useEffect(() => {
    // skip the mount run so the restore above is not overwritten with defaults
    if (firstSaveRef.current) {
      firstSaveRef.current = false;
      return;
    }
    sessionStorage.setItem(
      FILTERS_KEY,
      JSON.stringify({ filters, searchTerm })
    );
  }, [filters, searchTerm]);

  const currentYear = new Date().getFullYear();
  const releaseYears = Array.from(
    { length: currentYear - 1899 },
    (_, i) => currentYear - i
  );
  const ratings = Array.from({ length: 10 }, (_, i) => i + 1);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFilters((prev) => {
      const updated = { ...prev, [field]: value };

      // keep the range valid: selecting From above To (or To below From)
      // auto-adjusts the other bound instead of showing an empty list
      if (
        field === "ratingFrom" &&
        value !== "all" &&
        updated.ratingTo !== "all" &&
        Number(value) > Number(updated.ratingTo)
      ) {
        updated.ratingTo = value;
      }
      if (
        field === "ratingTo" &&
        value !== "all" &&
        updated.ratingFrom !== "all" &&
        Number(value) < Number(updated.ratingFrom)
      ) {
        updated.ratingFrom = value;
      }

      if (
        (field === "releaseYear" || field === "genre") &&
        value !== "all" &&
        prev.sortBy === "none"
      ) {
        updated.sortBy = "none";
      }

      return updated;
    });
  };

  const handleSearchInput = (e) => {
    setSearchTerm(e.target.value);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchTerm("");
  };

  return (
    <section className="header">
      <div className="block">
        <div className="top">
          <div className="head_movies">Movies</div>
          <div className="search">
            <SearchIcon />
            <input
              type="text"
              name="search"
              placeholder="search..."
              value={searchTerm}
              onChange={handleSearchInput}
              className="search-input"
            />
          </div>

        </div>

        <div className="sortWindow">
          <div className="genres">
            <label htmlFor="genre-select">Genres</label>
            <div className="dropWindow">
              <select
                id="genre-select"
                name="genre"
                className="genres_dropdown"
                value={filters.genre}
                onChange={handleChange("genre")}
              >
                <option value="all">All</option>
                {genreOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="release_year">
            <label htmlFor="release-year-select">Release Year</label>
            <div className="dropWindow">
              {" "}
              <select
                id="release-year-select"
                name="releaseYear"
                className="release_year_dropdown"
                value={filters.releaseYear}
                onChange={handleChange("releaseYear")}
              >
                <option value="all">All</option>
                {releaseYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ratings">
            <label htmlFor="rating-from">Ratings</label>
            <div className="ratings-row">
              <div className="dropWindowF">
                <select
                  id="rating-from"
                  name="ratingFrom"
                  className="ratings_from_dropdown"
                  value={filters.ratingFrom}
                  onChange={handleChange("ratingFrom")}
                >
                  <option value="all">From</option>
                  {ratings.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dropWindowT">
                {" "}
                <select
                  id="rating-to"
                  name="ratingTo"
                  className="ratings_to_dropdown"
                  value={filters.ratingTo}
                  onChange={handleChange("ratingTo")}
                >
                  <option value="all">To</option>
                  {ratings
                    .slice()
                    .reverse()
                    .map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </div>

          <div className="reset">
            <button onClick={resetFilters}>Reset filters</button>
          </div>
        </div>

        <div className="sort_by">
          <label htmlFor="sort-by-select">Sort by</label>
          <div className="dropWindow">
            <select
              id="sort-by-select"
              name="sortBy"
              className="sort_by_dropdown"
              value={filters.sortBy}
              onChange={handleChange("sortBy")}
            >
              <option value="none">None</option>
              <option value="ratingAsc">From low Rating</option>
              <option value="ratingDesc">From high Rating</option>
              <option value="yearAsc">Oldest</option>
              <option value="yearDesc">Newest</option>
            </select>
          </div>
        </div>

        <div className="films-container">
          <FilmsPage filters={filters} searchQuery={searchTerm} />
        </div>
      </div>
    </section>
  );
}
