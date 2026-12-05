import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const css = readFileSync(resolve(root, 'app.css'), 'utf8');
const js = readFileSync(resolve(root, 'app.js'), 'utf8');

// Ensure local scripts and styles referenced by the entry page exist.
const localAssetRefs = [...html.matchAll(/(?:src|href)="(\.{1,2}\/[^"?#]+)"/g)].map((match) => match[1]);
assert.ok(localAssetRefs.length >= 2, 'Expected local app CSS and JavaScript references.');
for (const asset of localAssetRefs) {
  assert.ok(existsSync(resolve(root, asset)), `Missing local asset: ${asset}`);
}

// Every visible Launch action must have a matching, preloaded audio element.
const launchTracks = [...html.matchAll(/data-launch="([a-z0-9-]+)"/g)].map((match) => match[1]);
assert.equal(launchTracks.length, 4, 'Expected four experience Launch buttons.');
assert.equal(new Set(launchTracks).size, launchTracks.length, 'Launch track keys must be unique.');
for (const track of launchTracks) {
  assert.match(html, new RegExp(`<audio[^>]+id="audio-${track}"[^>]+preload="auto"[^>]+playsinline`), `Missing configured audio element for ${track}.`);
}

// Guard the mobile and cross-platform behaviors the app promises.
assert.match(html, /name="viewport"[^>]+viewport-fit=cover/, 'Viewport must account for mobile safe areas.');
assert.match(html, /apple-mobile-web-app-capable/, 'Missing iOS standalone metadata.');
assert.match(html, /mobile-web-app-capable/, 'Missing Android standalone metadata.');
assert.match(html, /id="exitButton"/, 'Fullscreen stage needs an Exit button.');
assert.match(css, /height:\s*100dvh/, 'Fullscreen fallback must use the dynamic viewport height.');
assert.match(css, /safe-area-inset-(?:top|right|bottom|left)/, 'Fullscreen stage must respect device safe areas.');
assert.match(js, /requestFullscreen/);
assert.match(js, /webkitRequestFullscreen/);
assert.match(js, /visibilitychange/);
assert.match(js, /pagehide/);
assert.match(js, /audio\.volume = 1/);
assert.match(js, /masterGain\.gain\.value = 1/);
assert.match(js, /0\.95 \/ peak/, 'Generated tracks must be normalized close to full digital level.');

console.log(`Static app checks passed (${launchTracks.length} experiences, ${localAssetRefs.length} local assets).`);
