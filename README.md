# parsed

**parsed** is a lightweight, responsive collection of four sound-led scenes. It is built with plain HTML, CSS, and JavaScript, with no build step or third-party runtime dependencies.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static web server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy

- **GitHub Pages:** set the repository Pages source to the `main` branch and `/ (root)`.
- **Vercel:** import the repository as a static site; leave the build command empty and set the output directory to `.`.

## Browser behavior

- Launch starts fullscreen and audio from the same tap/click handler. Standard Fullscreen API and vendor-prefixed methods are attempted first; when unavailable or rejected, the stage uses a fixed, safe-area-aware `100dvh` overlay.
- Audio is synthesized into small WAV loops in the browser, so playback has no remote media dependency. Each track runs through one shared Web Audio `GainNode` at `1.0`; HTML media volume is also set to `1.0`. The OS/device volume remains controlled by the user.
- Audio pauses and resets on `visibilitychange` when the page is hidden and on `pagehide`. Browsers decide when these lifecycle events fire; a web page cannot directly observe a physical Home-button press.
- The app does not pause audio on fullscreen or resize events. The Exit button stops audio and resets the track. Escape exits and stops audio where the browser delivers that key event.
- iOS Safari may not expose fullscreen for a non-video element. The CSS overlay is the fallback; a physical iPhone silent switch, OS volume, autoplay policy, or browser lifecycle policy can still affect sound.

## Project files

- `index.html` — accessible experience cards, audio elements, and fullscreen stage.
- `app.css` — responsive layouts, animated artwork, safe-area spacing, and the fullscreen fallback.
- `app.js` — gesture-first fullscreen/audio flow, local WAV generation, and lifecycle cleanup.
