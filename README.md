# Anime Hearts Club

A cute, interactive collection of eight original anime-inspired character portraits. Browse by mood, find someone with search, save favorites, shuffle the wall with Magic Drop, drag characters into a new order, and download each local illustration as an SVG.

## Run locally

Requirements: Node.js 20 or newer. There are no third-party runtime or development dependencies.

```bash
npm ci
npm run dev
```

Open the local URL shown by the command. The included zero-dependency static server is for local preview only. You can also run `python3 -m http.server 8000` and open `http://localhost:8000`.

## Commands

- `npm run dev` — serve the app locally.
- `npm run lint` — syntax-check JavaScript files with Node.
- `npm test` — run unit and interaction-helper tests with Node's built-in test runner.
- `npm run build` — create a static production site in `dist/`.

## Features

- Eight locally bundled, original SVG character illustrations; no third-party image links.
- Mood filters, live search, favorites, and random collection shuffle.
- Mouse and touch pointer dragging to reorder character cards.
- A Download button under every portrait. It fetches the bundled image, creates a Blob URL, and downloads a cleanly named SVG file.
- Pastel and dark themes, remembered on the device, with responsive layouts and reduced-motion support.

## CI/CD

GitHub Actions runs lint, tests, and the production build on pushes and pull requests targeting `main`. Dependabot checks npm and GitHub Actions dependencies weekly on Wednesday at 09:00 India time. The app has no installed package dependencies today, but the npm update rule will cover future additions.

Vercel is connected to this repository. Pushes to `main` publish the production site at [aint-parsed.vercel.app](https://aint-parsed.vercel.app/); pull requests receive Vercel previews. Vercel builds with `npm ci` and `npm run build`, then serves `dist/`.

## Project layout

```text
.
├── app-core.mjs       # search, reorder, drag, card markup, and download helpers
├── app.css            # responsive pastel/dark interface and motion
├── app.js             # collection UI and event wiring
├── collection.mjs     # original character data and mood filters
├── assets/            # bundled original SVG portraits
├── scripts/           # build and syntax-check scripts
└── tests/             # Node test suite
```
