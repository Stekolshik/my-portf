"use client";
import React from "react";
import { movieCache } from "../../../../cache/MovieCache";
import { postRating } from "../../../../lib/api";
import StarIcon from "../../../icons/StarIcon.jsx";

export default function FilmRateModal({ film, setVisibleId, onRefresh }) {
  const saveRating = (rating) => {
    try {
      movieCache.updateRating(film.id, rating ?? undefined);
      movieCache.saveToLocal();
    } catch (err) {
      console.error("Failed to save rating locally:", err);
    }

    onRefresh?.(rating);

    setVisibleId(null);

    postRating({
      userId: localStorage.getItem("user_id"),
      movieId: film.id,
      rating,
    }).catch((err) => console.error("Error saving rating:", err));
  };

  const handleStarKeyDown = (e, starRating) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      saveRating(starRating);
    }
  };

  return (
    <div className="modal-overlay" onClick={() => setVisibleId(null)}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h1>Your rating</h1>
        <div className="modal-divider"></div>
        <div className="title">{film.title}</div>
        <div className="rating-stars-row">
          {[...Array(10)].map((_, i) => {
            const starRating = i + 1;
            return (
              <span
                key={starRating}
                className="rating-star"
                role="button"
                tabIndex={0}
                aria-label={`Rate ${starRating} out of 10`}
                onClick={() => saveRating(starRating)}
                onKeyDown={(e) => handleStarKeyDown(e, starRating)}
                style={{
                  color: film.user_rating >= starRating ? "#9854F6" : "#7B7C88",
                  cursor: "pointer",
                }}
              >
                <StarIcon size={28} />
              </span>
            );
          })}
        </div>

        <button className="remove-rating-btn" onClick={() => saveRating(null)}>
          remove rating
        </button>
      </div>
    </div>
  );
}
