# parsed

**parsed** is a lightweight, responsive collection of four sound-led scenes. It is built with plain HTML, CSS, and JavaScript, with no build step or third-party runtime dependencies.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static web server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy

- **Vercel:** [open the live app](https://aint-parsed.vercel.app/). The repository is linked through Vercel Git integration; pushes to `main` deploy to production and pull requests get preview deployments. This static site has no build or install command.
- **GitHub Pages:** alternatively, set the repository Pages source to the `main` branch and `/ (root)`.

## CI and dependency updates

- GitHub Actions checks JavaScript syntax and validates app assets, experience/audio wiring, mobile metadata, and fullscreen/audio requirements on pushes and pull requests targeting `main`.
- Dependabot checks GitHub Actions dependencies weekly on Wednesday at 09:00 India time and groups updates into a single pull request. The app has no npm runtime or development dependencies, so there is no npm dependency manifest to update.
- Vercel Git integration handles preview and production deployments. The CI workflow is a quality check; configure the GitHub check as required in repository branch protection if production deploys must wait for CI.

## Browser behavior

- Launch starts fullscreen and audio from the same tap/click handler. Standard Fullscreen API and vendor-prefixed methods are attempted first; when unavailable or rejected, the stage uses a fixed, safe-area-aware `100dvh` overlay.
- Audio is synthesized into small, phone-speaker-friendly WAV loops in the browser and normalized close to full digital level, so playback has no remote media dependency. Each track runs through one shared Web Audio `GainNode` at `1.0`; HTML media volume is also set to `1.0`. The OS/device volume remains controlled by the user; browser code cannot raise the hardware volume slider.
- Audio pauses and resets on `visibilitychange` when the page is hidden and on `pagehide`. Browsers decide when these lifecycle events fire; a web page cannot directly observe a physical Home-button press.
- The app does not pause audio on fullscreen or resize events. The Exit button stops audio and resets the track. Escape exits and stops audio where the browser delivers that key event.
- iOS Safari may not expose fullscreen for a non-video element. The CSS overlay is the fallback; a physical iPhone silent switch, OS volume, autoplay policy, or browser lifecycle policy can still affect sound.

## Project files

- `index.html` — accessible experience cards, audio elements, and fullscreen stage.
- `app.css` — responsive layouts, animated artwork, safe-area spacing, and the fullscreen fallback.
- `app.js` — gesture-first fullscreen/audio flow, local WAV generation, and lifecycle cleanup.
- `.github/workflows/ci.yml` — GitHub Actions static validation workflow.
- `.github/dependabot.yml` — weekly GitHub Actions dependency updates.
- `scripts/check-static.mjs` — dependency-free checks for app wiring and mobile/fullscreen requirements.
