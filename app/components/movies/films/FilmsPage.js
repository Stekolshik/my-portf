"use client";
import React, { useEffect, useState, useCallback } from "react";
import FilmCard from "./FilmCard";
import Pagination from "./pagination.jsx";
import { movieCache } from "../../../cache/MovieCache";
import { getReleaseYear } from "../../../lib/format";
import {
  useGenres,
  useRatingsSync,
  useUserId,
  useCacheUpdated,
} from "../../../hooks/useUserData";

const PAGE_SIZE = 20;

export default function FilmsPage({ searchQuery = "", filters }) {
  const [films, setFilms] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const userId = useUserId();
  const genres = useGenres();

  const refreshFilms = useCallback(() => {
    let updated = movieCache.filterBy((f) =>
      f.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (filters.genre !== "all") {
      updated = updated.filter((f) =>
        f.genre_ids.includes(Number(filters.genre))
      );
    }

    if (filters.releaseYear !== "all") {
      updated = updated.filter(
        (f) => getReleaseYear(f.release_date) === Number(filters.releaseYear)
      );
    }

    if (filters.ratingFrom !== "all") {
      updated = updated.filter(
        (f) => (f.vote_average ?? 0) >= Number(filters.ratingFrom)
      );
    }
    if (filters.ratingTo !== "all") {
      updated = updated.filter(
        (f) => (f.vote_average ?? 0) <= Number(filters.ratingTo)
      );
    }

    switch (filters.sortBy) {
      case "ratingAsc":
        updated.sort((a, b) => (a.vote_average ?? 0) - (b.vote_average ?? 0));
        break;
      case "ratingDesc":
        updated.sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));
        break;
      case "yearAsc":
        updated.sort(
          (a, b) =>
            (getReleaseYear(a.release_date) ?? 0) -
            (getReleaseYear(b.release_date) ?? 0)
        );
        break;
      case "yearDesc":
        updated.sort(
          (a, b) =>
            (getReleaseYear(b.release_date) ?? 0) -
            (getReleaseYear(a.release_date) ?? 0)
        );
        break;
      default:
        break;
    }

    setFilms(updated);
    const maxPage = Math.max(1, Math.ceil(updated.length / PAGE_SIZE));
    if (currentPage > maxPage) setCurrentPage(maxPage);
  }, [searchQuery, filters, currentPage]);

  const onSynced = useCallback(() => {
    refreshFilms();
  }, [refreshFilms]);

  useRatingsSync(userId, onSynced);
  useCacheUpdated(onSynced);

  useEffect(() => {
    refreshFilms();
  }, [refreshFilms]);

  const totalPages = Math.ceil(films.length / PAGE_SIZE);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = films.slice(start, start + PAGE_SIZE);

  return (
    <>
      <FilmCard
        films={pageItems}
        genres={genres}
        onUserRate={refreshFilms}
      />
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={films.length}
      />
    </>
  );
}
