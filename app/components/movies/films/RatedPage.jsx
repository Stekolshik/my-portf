"use client";
import React, { useEffect, useState, useCallback } from "react";
import FilmCard from "./FilmCard";
import Pagination from "./pagination.jsx";
import { movieCache } from "../../../cache/MovieCache";
import {
  useGenres,
  useRatingsSync,
  useUserId,
  useCacheUpdated,
} from "../../../hooks/useUserData";

const PAGE_SIZE = 20;

export default function RatedPage({ searchQuery = "" }) {
  const [films, setFilms] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const userId = useUserId();
  const genres = useGenres();

  const applyFilters = useCallback(() => {
    const rated = movieCache
      .filterBy((f) => typeof f.user_rating === "number" && f.user_rating > 0)
      .filter((f) =>
        f.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

    setFilms(rated);
    return rated;
  }, [searchQuery]);

  const onSynced = useCallback(() => {
    applyFilters();
    setCurrentPage(1);
  }, [applyFilters]);

  useRatingsSync(userId, onSynced);
  useCacheUpdated(onSynced);

  useEffect(() => {
    applyFilters();
    setCurrentPage(1);
  }, [applyFilters]);

  const handleRatingChange = useCallback(() => {
    const rated = applyFilters();
    const maxPage = Math.max(1, Math.ceil(rated.length / PAGE_SIZE));
    setCurrentPage((prev) => Math.min(prev, maxPage));
  }, [applyFilters]);

  const totalPages = Math.ceil(films.length / PAGE_SIZE);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = films.slice(start, start + PAGE_SIZE);

  return (
    <>
      <FilmCard films={pageItems} genres={genres} onUserRate={handleRatingChange} />
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={films.length}
      />
    </>
  );
}
