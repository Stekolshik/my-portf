const RELAY_URL = "https://tmdb-relay.onrender.com";

export const API = {
  genres: `${RELAY_URL}/tmdb?url=/genre/movie/list`,
  movieDetails: (id) => `${RELAY_URL}/tmdb?url=/movie/${id}`,
  movieVideos: (id) => `${RELAY_URL}/tmdb?url=/movie/${id}/videos`,
  ratings: (userId) =>
    `${RELAY_URL}/ratings?user_id=${encodeURIComponent(userId)}`,
  ratingsPost: `${RELAY_URL}/ratings`,
  image: (path, size = "w500") =>
    path ? `${RELAY_URL}/image?path=/${size}${path}` : "",
};

export async function fetchJson(url, { signal } = {}) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

let genresRequest = null;

export function getGenres() {
  if (!genresRequest) {
    genresRequest = fetchJson(API.genres)
      .then((data) => data.genres || [])
      .catch((err) => {
        genresRequest = null;
        console.error("Failed to load genres:", err);
        return [];
      });
  }
  return genresRequest;
}

export async function getRatings(userId, { signal } = {}) {
  return fetchJson(API.ratings(userId), { signal });
}

export async function postRating({ userId, movieId, rating, signal }) {
  const res = await fetch(API.ratingsPost, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: String(userId),
      movie_id: Number(movieId),
      user_rating: rating == null ? null : Number(rating),
    }),
    signal,
  });
  if (!res.ok) throw new Error(`Server rejected: ${res.status}`);
  return res.json();
}
