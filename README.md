# Movie App

A small service for keeping track of watched movies and finding new ones.

The TMDB API returns data page by page and has no flexible sorting, which blocked most of the features I wanted. So the app does not query it directly: instead it builds its own movie catalog in the browser - up to 500 movies per genre, several thousand unique titles in total. After that, filtering and sorting run locally without any API limits.

## How it works
- All TMDB requests go through my backend proxy (repo link below), so the API key never reaches the browser.
- The catalog is stored in localStorage in chunks of 1000 movies per chunk to stay under the browser storage limit.
- Ratings live in SQLite on the backend. On first visit the app generates a user ID; enter it in the login field on another device and your ratings come back.
- Sort by rating and release year, filter by genre, year and rating range, search by title.
- Downloading the catalog can be cancelled halfway - whatever was downloaded stays.

## Technologies
- Next.js 14 (App Router) + React 18, plain CSS built strictly from a Figma design - the only custom UI parts are the auth block and the cache buttons in the sidebar
- Backend: [tmdb-relay](https://github.com/Stekolshik/relay) - Node.js + Express + SQLite: a small ratings API and a TMDB proxy
- Unit tests on both sides: Jest for the frontend cache logic, node:test for the backend API
- Deployed on Render - the real TMDB API key is stored there as a hidden environment variable

## Demo
[View demo](https://my-portfolio-rl1h.onrender.com)

Both the app and the backend run on free Render instances, so the first load may take a minute. Then press "Download cache" - it takes a couple of minutes and can be cancelled. There is also a "delete cache" button.

<img width="1844" height="925" alt="image" src="https://github.com/user-attachments/assets/acf4bd10-81e8-4a9e-8a92-564d3271785d" />
<img width="1854" height="925" alt="image" src="https://github.com/user-attachments/assets/deca0a5b-b1c8-4ba4-af94-8b93a18d07c6" />

## Installation and run
Frontend:
```bash
npm install
npm run dev
```
Backend: clone [tmdb-relay](https://github.com/Stekolshik/relay), `npm install`, put your `TMDB_API_KEY` into `.env` (locally; on Render it is set in the dashboard), then `npm start`.

Tests: run `npm test` in each repo (frontend 14, backend 11).
