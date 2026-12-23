// localStorage does not exist in Node: tests stub a fake one,
// so MovieCache logic is tested, not the browser API
const store = {};

global.localStorage = {
  getItem: (key) => (key in store ? store[key] : null),
  setItem: (key, value) => {
    store[key] = String(value);
  },
  removeItem: (key) => {
    delete store[key];
  },
};

import { movieCache } from "../app/cache/MovieCache.js";

function makeMovies(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    title: `Movie ${i + 1}`,
    vote_average: 7,
    vote_count: 100,
    release_date: "2026-01-01",
    genre_ids: [28],
    poster_path: null,
  }));
}

beforeEach(() => {
  for (const key of Object.keys(store)) delete store[key];
  movieCache.clear();
});

test("addBatch does not add duplicates", () => {
  movieCache.addBatch([{ id: 1 }, { id: 2 }]);
  movieCache.addBatch([{ id: 2 }, { id: 3 }]);
  expect(movieCache.getAll().length).toBe(3);
});

test("saveToLocal splits into chunks of 1000", () => {
  movieCache.addBatch(makeMovies(2500));
  movieCache.saveToLocal();

  expect(store.movie_cache_chunks).toBe("3");
  expect(store.movie_cache_1).toBeDefined();
  expect(store.movie_cache_2).toBeDefined();
  expect(store.movie_cache_3).toBeDefined();
  expect(store.movie_cache_4).toBeUndefined();
});

test("saveToLocal removes stale chunks when the corpus shrinks", () => {
  // simulate a previously larger cache: 5 chunks already on disk
  movieCache.addBatch(makeMovies(2500)); // saves into 3 chunks
  movieCache.saveToLocal();
  store.movie_cache_chunks = "5";
  store.movie_cache_4 = "[]";
  store.movie_cache_5 = "[]";

  movieCache.clear();
  movieCache.addBatch(makeMovies(500)); // now only 1 chunk
  movieCache.saveToLocal();

  expect(store.movie_cache_chunks).toBe("1");
  expect(store.movie_cache_2).toBeUndefined();
  expect(store.movie_cache_5).toBeUndefined();
});

test("saveToLocal survives QuotaExceededError and reports failure", () => {
  movieCache.addBatch(makeMovies(10));
  const original = global.localStorage.setItem;
  global.localStorage.setItem = () => {
    throw new Error("QuotaExceededError");
  };

  expect(movieCache.saveToLocal()).toBe(false);
  global.localStorage.setItem = original;
});

test("updateRating sets and clears a rating", () => {
  movieCache.addBatch([{ id: 5, title: "Dune" }]);
  movieCache.updateRating(5, 8);
  expect(movieCache.getAll()[0].user_rating).toBe(8);

  movieCache.updateRating(5, undefined);
  expect(movieCache.getAll()[0].user_rating).toBeUndefined();
});

test("resetRatings wipes every user rating", () => {
  movieCache.addBatch([{ id: 1 }, { id: 2 }]);
  movieCache.updateRating(1, 9);
  movieCache.updateRating(2, 4);

  movieCache.resetRatings();

  expect(movieCache.getAll().every((m) => m.user_rating === undefined)).toBe(true);
});

test("loadFromLocal skips a corrupted chunk without crashing", () => {
  store.movie_cache_chunks = "2";
  store.movie_cache_1 = JSON.stringify([{ id: 1 }]);
  store.movie_cache_2 = "{broken json";

  movieCache.loadFromLocal();

  expect(movieCache.getAll().length).toBe(1);
});
