import React, { useEffect, useState, useCallback, useRef } from "react";
import "./FilmInfoModal.css";
import FilmRateModal from "./FilmRateModal.jsx";
import { API, fetchJson } from "../../../../lib/api";
import StarIcon from "../../../icons/StarIcon.jsx";

export default function FilmInfoModal({
  film,
  genres,
  getGenreNames,
  onClose,
  onUserRate,
}) {
  const [fullFilm, setFullFilm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trailerKey, setTrailerKey] = useState(null);
  const [bgUrl, setBgUrl] = useState(null);
  const [visibleId, setVisibleId] = useState(null);
  const isMounted = useRef(true);

  const handleIconClick = useCallback((id) => {
    setVisibleId((prev) => (prev === id ? null : id));
  }, []);

  const handleRate = useCallback(
    (rating) => {
      setFullFilm((prev) =>
        prev && prev.id === film.id
          ? { ...prev, user_rating: rating ?? undefined }
          : prev,
      );
      onUserRate?.(film.id, rating);
      setVisibleId(null);
    },
    [onUserRate, film.id],
  );

  const handleIconKeyDown = useCallback(
    (e, id) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleIconClick(id);
      }
    },
    [handleIconClick],
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setVisibleId(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    isMounted.current = true;
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!film?.id) return;
    const controller = new AbortController();

    async function fetchDetails() {
      setLoading(true);
      try {
        const data = await fetchJson(API.movieDetails(film.id), {
          signal: controller.signal,
        });
        if (isMounted.current) {
          setFullFilm({ ...film, ...data });
        }
      } catch (err) {
        if (err.name !== "AbortError") console.warn("Fetch error:", err.message);
      } finally {
        if (isMounted.current) setLoading(false);
      }
    }
    fetchDetails();

    return () => controller.abort();
  }, [film]);

  useEffect(() => {
    if (!film?.id) return;
    const controller = new AbortController();

    async function fetchTrailer() {
      try {
        const data = await fetchJson(API.movieVideos(film.id), {
          signal: controller.signal,
        });
        const trailer = data.results?.find(
          (v) => v.type === "Trailer" && v.site === "YouTube",
        );
        if (trailer && isMounted.current) setTrailerKey(trailer.key);
      } catch (err) {
        if (err.name !== "AbortError") console.warn(err.message);
      }
    }
    fetchTrailer();

    return () => controller.abort();
  }, [film]);

  // ФОН
  useEffect(() => {
    if (!film) return;
    if (film.poster_path) setBgUrl(API.image(film.poster_path, "w500"));

    const currentBackdrop = fullFilm?.backdrop_path || film.backdrop_path;
    if (currentBackdrop) {
      const nextUrl = API.image(currentBackdrop, "w1280");
      const img = new Image();
      img.src = nextUrl;
      img.onload = () => {
        if (isMounted.current) setBgUrl(nextUrl);
      };
    }
  }, [fullFilm?.backdrop_path, film]);

  useEffect(() => {
    document.body.classList.add("modal-open");
    return () => document.body.classList.remove("modal-open");
  }, []);

  if (!film) return null;

  const filmData = fullFilm || film;

  return (
    <div
      className="modal-background"
      onClick={onClose}
      style={{
        backgroundImage: bgUrl ? `url(${bgUrl})` : "none",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: "#f2ebf9",
      }}
    >
      <div className="exit">
        <button onClick={onClose} aria-label="Close">
          X
        </button>
      </div>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="film-detail">
          <div className="poster">
            {filmData.poster_path && (
              <img
                src={API.image(filmData.poster_path, "w500")}
                alt={filmData.title}
                className="detail-poster"
              />
            )}
          </div>
          <div className="film-details">
            <h2 className="modal-title">{filmData.title}</h2>
            <div className="modal-year">
              {filmData.release_date
                ? new Date(filmData.release_date).getFullYear()
                : "—"}
            </div>
            <div className="detail-rating">
              <StarIcon /> {filmData.vote_average?.toFixed(1) ?? "0.0"} (
              {filmData.vote_count?.toLocaleString() ?? "—"} votes)
            </div>
            <div className="duration">
              Duration:{" "}
              <span>
                {filmData.runtime
                  ? `${Math.floor(filmData.runtime / 60)}h ${filmData.runtime % 60}m`
                  : "none info"}
              </span>
            </div>
            <div className="premiere">
              Premiere:{" "}
              <span>
                {filmData.release_date
                  ? new Date(filmData.release_date).toLocaleDateString("en-US")
                  : "none info"}
              </span>
            </div>
            <div className="budget">
              Budget:{" "}
              <span>
                {filmData.budget
                  ? `$${(filmData.budget / 1_000_000).toFixed(1)} M`
                  : "none info"}
              </span>
            </div>
            <div className="profit">
              Gross worldwide:{" "}
              <span>
                {filmData.revenue
                  ? `$${(filmData.revenue / 1_000_000).toFixed(1)} M`
                  : "none info"}
              </span>
            </div>
            {filmData.genre_ids?.length > 0 && (
              <div className="detail-genres">
                Genres: <span>{getGenreNames(filmData.genre_ids)}</span>
              </div>
            )}
          </div>
          <div
            className="film-card-rating-icon"
            role="button"
            tabIndex={0}
            aria-label={`Rate ${filmData.title}`}
            onClick={() => handleIconClick(filmData.id)}
            onKeyDown={(e) => handleIconKeyDown(e, filmData.id)}
          >
            <img
              src={filmData.user_rating ? "/star-rated.svg" : "/star.svg"}
              alt=""
              className="film-card-star"
            />
            {filmData.user_rating != null && (
              <span className="user-rating-label">{filmData.user_rating}</span>
            )}
          </div>
          {visibleId === filmData.id && (
            <FilmRateModal
              film={filmData}
              onRefresh={handleRate}
              setVisibleId={setVisibleId}
            />
          )}
        </div>
        <div
          className={`details ${loading && !fullFilm ? "details-loading" : ""}`}
        >
          {trailerKey && (
            <div className="trailer">
              Trailer
              <span>
                <iframe
                  width="500"
                  height="281"
                  src={`https://www.youtube.com/embed/${trailerKey}`}
                  title="Trailer"
                  allowFullScreen
                  className="video"
                ></iframe>
              </span>
            </div>
          )}
          <div className="divider"></div>
          <div className="Description">
            Description
            <span>
              {loading && !fullFilm
                ? "Loading description..."
                : filmData.overview || "none info."}
            </span>
          </div>
          <div className="divider"></div>
          {filmData.production_companies?.length > 0 && (
            <div className="detail-companies">
              <h3>Production :</h3>
              <ul>
                {filmData.production_companies.map((company) => (
                  <li className="productions" key={company.id}>
                    {company.logo_path ? (
                      <img
                        src={API.image(company.logo_path, "w200")}
                        alt={company.name}
                        style={{ height: "32px", marginRight: "8px" }}
                      />
                    ) : (
                      <span
                        style={{
                          marginRight: "48px",
                          borderColor: "black",
                          borderStyle: "solid",
                          borderRadius: "50%",
                          borderWidth: "1px",
                          padding: "0 8px",
                        }}
                      >
                        ?
                      </span>
                    )}
                    <span className="company-name">{company.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
