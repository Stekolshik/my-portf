// Release year parsed from "YYYY-MM-DD" strings without Date() timezone
// shifts: new Date("2026-01-01").getFullYear() can return 2025 in negative
// UTC offsets, and an empty date yields NaN.
export function getReleaseYear(releaseDate) {
  const year = Number(String(releaseDate ?? "").slice(0, 4));
  return Number.isInteger(year) && year > 0 ? year : null;
}
