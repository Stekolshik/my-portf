import { getReleaseYear } from "../app/lib/format.js";

test("parses the year from YYYY-MM-DD", () => {
  expect(getReleaseYear("2026-03-05")).toBe(2026);
  expect(getReleaseYear("1999-12-31")).toBe(1999);
});

test("Jan 1st is not shifted by timezones", () => {
  // new Date("2025-01-01").getFullYear() returns 2024 in negative UTC offsets
  expect(getReleaseYear("2025-01-01")).toBe(2025);
});

test("empty or broken dates give null, not NaN", () => {
  expect(getReleaseYear("")).toBeNull();
  expect(getReleaseYear(null)).toBeNull();
  expect(getReleaseYear(undefined)).toBeNull();
  expect(getReleaseYear("abcd")).toBeNull();
});
