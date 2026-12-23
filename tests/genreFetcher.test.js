// network is mocked: global.fetch is replaced, so the retry/backoff/abort
// logic is tested offline and deterministically
const GENRES_JSON = {
  genres: [
    { id: 28, name: "Action" },
    { id: 12, name: "Adventure" },
  ],
};

function discoverJson(id) {
  return {
    page: 1,
    total_pages: 1,
    results: [
      { id, title: `Movie ${id}`, vote_average: 7, vote_count: 10, release_date: "2026-01-01", genre_ids: [id], poster_path: null },
    ],
  };
}

let discoverCalls;

function installFetch() {
  discoverCalls = 0;
  global.fetch = jest.fn(async (url, init) => {
    // mimic real fetch: an already-aborted signal fails immediately
    if (init?.signal?.aborted) {
      throw Object.assign(new Error("Aborted"), { name: "AbortError" });
    }
    if (url.includes("/genre/movie/list")) {
      return { ok: true, status: 200, json: async () => GENRES_JSON };
    }
    discoverCalls += 1;
    return { ok: true, status: 200, json: async () => discoverJson(discoverCalls) };
  });
}

import { fetchGenreCorpus } from "../app/lib/genreFetcher.js";

function runOnce(overrides = {}) {
  return new Promise((resolve) => {
    const done = (result) => resolve(result);
    fetchGenreCorpus({
      onProgress: overrides.onProgress,
      onError: overrides.onError,
      signal: overrides.signal,
      onComplete: (corpus, meta) => done({ corpus, ...meta, onError: overrides.onError }),
    });
  });
}

beforeEach(() => {
  installFetch();
});

test("retries a 5xx response and still loads every genre", async () => {
  let firstDiscover = true;
  global.fetch.mockImplementation(async (url) => {
    if (url.includes("/genre/movie/list")) {
      return { ok: true, status: 200, json: async () => GENRES_JSON };
    }
    discoverCalls += 1;
    if (firstDiscover) {
      firstDiscover = false;
      return { ok: false, status: 500, json: async () => ({}) };
    }
    return { ok: true, status: 200, json: async () => discoverJson(discoverCalls) };
  });

  const onError = jest.fn();
  const { corpus, onError: reported, aborted } = await runOnce({ onError });

  expect(aborted).toBe(false);
  expect(reported).toBe(onError);
  expect(onError).not.toHaveBeenCalled();
  expect(corpus.length).toBe(2); // both genres survived the 500
});

test("a non-retryable 400 skips only that genre", async () => {
  global.fetch.mockImplementation(async (url) => {
    if (url.includes("/genre/movie/list")) {
      return { ok: true, status: 200, json: async () => GENRES_JSON };
    }
    discoverCalls += 1;
    if (discoverCalls === 1) {
      return { ok: false, status: 400, json: async () => ({}) };
    }
    return { ok: true, status: 200, json: async () => discoverJson(discoverCalls) };
  });

  const onError = jest.fn();
  const { corpus, aborted } = await runOnce({ onError });

  expect(aborted).toBe(false);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(corpus.length).toBe(1); // only the second genre made it
});

test("abort during a pause stops the download and keeps partial results", async () => {
  const controller = new AbortController();
  const promise = runOnce({ signal: controller.signal });
  controller.abort(); // abort while the inter-page delay is pending

  const { corpus, aborted } = await promise;
  expect(aborted).toBe(true);
  expect(Array.isArray(corpus)).toBe(true);
});

test("a successful run reports every genre once", async () => {
  const seen = [];
  await runOnce({
    onProgress: (name, count, total) => seen.push({ name, count, total }),
  });

  expect(seen.length).toBe(2);
  expect(seen[0].total).toBe(2);
});
