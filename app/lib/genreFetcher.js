import { getGenres } from "./api";

const PROXY = "https://tmdb-relay.onrender.com/tmdb?url=";
const MAX_PER_GENRE = 500;
const DELAY = 300;

// Fallback only: the live genre list comes from the same /genre/movie/list
// endpoint that getGenres() uses, so the two never drift apart.
const FALLBACK_GENRES = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 10770, name: "TV Movie" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
];

export const GENRE_COUNT = FALLBACK_GENRES.length;

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });

// GET with retries on 429/5xx (rate limits, cold starts on the relay),
// immediate failure on other statuses.
async function fetchPage(url, signal) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, { signal });
    const json = await res.json().catch(() => null);
    if (res.ok && Array.isArray(json?.results)) return json;
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt === 3) {
      throw new Error(json?.status_message || `TMDb error: HTTP ${res.status}`);
    }
    await sleep(1000 * attempt, signal);
  }
}

export async function fetchGenreCorpus({
  onProgress,
  onComplete,
  onError,
  signal,
}) {
  // getGenres() is cached and never rejects: [] on failure → fallback list
  const liveGenres = await getGenres();
  const genres = liveGenres.length ? liveGenres : FALLBACK_GENRES;
  const seenIds = new Set();
  const corpus = [];
  let aborted = false;

  outer: for (const { id: genreId, name } of genres) {
    let collected = 0;
    let page = 1;

    while (collected < MAX_PER_GENRE) {
      const url = `${PROXY}/discover/movie?with_genres=${genreId}&sort_by=popularity.desc&include_adult=false&include_video=false&language=en-US&page=${page}`;
      try {
        const json = await fetchPage(url, signal);
        const newMovies = json.results.filter((m) => !seenIds.has(m.id));

        newMovies.forEach((m) => {
          seenIds.add(m.id);
          corpus.push({
            id: m.id,
            title: m.title,
            vote_average: m.vote_average,
            vote_count: m.vote_count,
            release_date: m.release_date,
            genre_ids: m.genre_ids,
            poster_path: m.poster_path,
          });
        });

        collected += newMovies.length;
        if (page >= json.total_pages) break;
        page++;
        await sleep(DELAY, signal);
      } catch (err) {
        if (err.name === "AbortError") {
          aborted = true;
          break outer;
        }
        console.warn(`⚠ Error loading genre ${name}:`, err.message);
        onError?.(err);
        break;
      }
    }

    console.log(`✅ ${name}: added ${collected} unique movies`);
    onProgress?.(name, collected, genres.length);
  }

  onComplete?.(corpus, { aborted });
}
