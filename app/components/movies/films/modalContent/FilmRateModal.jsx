"use client";
import React from "react";
import { movieCache } from "../../../../cache/MovieCache";
import { postRating } from "../../../../lib/api";
import StarIcon from "../../../icons/StarIcon.jsx";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// one queue per movie so rapid star clicks POST in click order
// (never in parallel), otherwise the server can end up with an older value
const postQueues = {};

function enqueuePost(movieId, task) {
  const prev = postQueues[movieId] || Promise.resolve();
  const next = prev.then(task, task);
  postQueues[movieId] = next;
  return next;
}

async function postWithRetry(payload, attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await postRating(payload);
      return;
    } catch (err) {
      if (attempt === attempts) throw err;
      await sleep(500 * attempt);
    }
  }
}

function showSaveErrorToast() {
  const toast = document.createElement("div");
  toast.textContent = "Rating was not saved on the server. Please try again.";
  toast.style.cssText =
    "position:fixed;bottom:24px;right:24px;z-index:2000;background:#a30000;color:#fff;" +
    "padding:10px 16px;border-radius:8px;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,0.25)";
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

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

    enqueuePost(film.id, () =>
      postWithRetry({
        userId: localStorage.getItem("user_id"),
        movieId: film.id,
        rating,
      })
    ).catch((err) => {
      console.error("Error saving rating:", err);
      showSaveErrorToast();
    });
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
