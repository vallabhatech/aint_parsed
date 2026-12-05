import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { characters, moods } from '../collection.mjs';
import { characterCardMarkup, createDragController, downloadImage, filterCharacters, makeDownloadFilename, reorderCharacters, shuffleCharacters } from '../app-core.mjs';

const sample = [
  { id: 'momo', name: 'Momo', description: 'strawberry tea', mood: 'cozy', tags: ['pink', 'cat'] },
  { id: 'sora', name: 'Sora', description: 'little stars', mood: 'magical', tags: ['purple', 'space'] },
  { id: 'yuna', name: 'Yuna', description: 'sunny music', mood: 'sunshine', tags: ['yellow', 'music'] }
];

test('the curated collection has eight bundled portraits with complete mood and alt data', async () => {
  assert.equal(characters.length, 8);
  assert.ok(moods.some((mood) => mood.id === 'cozy'));
  for (const character of characters) {
    assert.ok(character.name && character.description && character.mood);
    const path = new URL(`../${character.image.slice(2)}`, import.meta.url);
    await access(path);
    const svg = await readFile(path, 'utf8');
    assert.match(svg, /<svg\b/);
    assert.match(svg, new RegExp(`<title[^>]*>${character.name}`));
  }
});

test('renders all curated characters as accessible cards with a download control each', () => {
  const markup = characters.map((character, index) => characterCardMarkup(character, index)).join('');
  assert.equal((markup.match(/class="character-card"/g) || []).length, 8);
  assert.equal((markup.match(/class="download-button"/g) || []).length, 8);
  for (const character of characters) assert.ok(markup.includes(`alt="Original anime-inspired illustration of ${character.name}"`));
});

test('renders a filter result by mood and search text', () => {
  assert.deepEqual(filterCharacters(sample, '', 'cozy').map((item) => item.id), ['momo']);
  assert.deepEqual(filterCharacters(sample, 'PURPLE', 'all').map((item) => item.id), ['sora']);
  assert.deepEqual(filterCharacters(sample, 'not here', 'all'), []);
});

test('favorites filter returns only saved character cards', () => {
  assert.deepEqual(filterCharacters(sample, '', 'favorites', new Set(['momo', 'yuna'])).map((item) => item.id), ['momo', 'yuna']);
});

test('renders an accessible character card with a local portrait and download action', () => {
  const character = { ...sample[0], image: './assets/momo.svg', title: 'Strawberry dream', palette: 'pink', charm: 'cozy club' };
  const markup = characterCardMarkup(character, 0, true);
  assert.match(markup, /<article class="character-card" data-character-id="momo"/);
  assert.match(markup, /src="\.\/assets\/momo\.svg" alt="Original anime-inspired illustration of Momo"/);
  assert.match(markup, /data-download="momo"><span aria-hidden="true">↓<\/span> Download/);
  assert.match(markup, /aria-pressed="true"/);
});

test('escapes character content before inserting card markup', () => {
  const markup = characterCardMarkup({ ...sample[0], name: '<script>alert(1)</script>', image: './assets/momo.svg', title: 'Safe', palette: 'pink', charm: 'sweet' }, 0);
  assert.doesNotMatch(markup, /<script>/);
  assert.match(markup, /&lt;script&gt;/);
});

test('drag reorder moves a character to the dropped card position', () => {
  const moved = reorderCharacters(sample, 'yuna', 'momo');
  assert.deepEqual(moved.map((item) => item.id), ['yuna', 'momo', 'sora']);
  assert.deepEqual(sample.map((item) => item.id), ['momo', 'sora', 'yuna'], 'reordering does not mutate the source collection');
});

test('pointer drag controller supports mouse and touch pointer movement', () => {
  const moves = [];
  const states = [];
  const drag = createDragController({ onMove: (...args) => moves.push(args), onDragState: (...args) => states.push(args) });
  assert.equal(drag.start({ pointerId: 7, pointerType: 'mouse', button: 0, clientX: 0, clientY: 0 }, 'momo'), true);
  assert.equal(drag.move({ pointerId: 7, clientX: 12, clientY: 2 }), true);
  assert.equal(drag.end({ pointerId: 7 }, 'sora'), true);
  drag.start({ pointerId: 8, pointerType: 'touch', clientX: 0, clientY: 0 }, 'yuna');
  drag.move({ pointerId: 8, clientX: 0, clientY: 10 });
  drag.end({ pointerId: 8 }, 'momo');
  assert.deepEqual(moves, [['momo', 'sora'], ['yuna', 'momo']]);
  assert.deepEqual(states, [['momo', true], ['momo', false], ['yuna', true], ['yuna', false]]);
});

test('shuffle returns every character once without mutating the original', () => {
  const shuffled = shuffleCharacters(sample, () => 0);
  assert.equal(shuffled.length, sample.length);
  assert.deepEqual([...shuffled].sort((a, b) => a.id.localeCompare(b.id)).map((item) => item.id), ['momo', 'sora', 'yuna']);
  assert.deepEqual(sample.map((item) => item.id), ['momo', 'sora', 'yuna']);
});

test('download creates and clicks a blob URL with a clean filename', async () => {
  const clicks = [];
  const revoked = [];
  const link = { click() { clicks.push({ href: this.href, filename: this.download }); }, remove() { this.removed = true; } };
  const result = await downloadImage({
    imageUrl: '/assets/momo.svg',
    name: 'Momo Star! ✨',
    fetchImpl: async () => ({ ok: true, blob: async () => new Blob(['<svg/>'], { type: 'image/svg+xml' }) }),
    documentRef: { body: { append() {} }, createElement: () => link },
    URLRef: { createObjectURL: (blob) => `blob:test-${blob.size}`, revokeObjectURL: (url) => revoked.push(url) },
    schedule: (callback) => callback()
  });
  assert.equal(result, 'momo-star.svg');
  assert.deepEqual(clicks, [{ href: 'blob:test-6', filename: 'momo-star.svg' }]);
  assert.equal(link.removed, true);
  assert.deepEqual(revoked, ['blob:test-6']);
});

test('download reports a failed local illustration fetch', async () => {
  await assert.rejects(() => downloadImage({ imageUrl: '/missing.svg', name: 'Missing', fetchImpl: async () => ({ ok: false, status: 404 }) }), /404/);
});

test('download filenames are safe and retain unicode names as readable slugs', () => {
  assert.equal(makeDownloadFilename('Yuki Snow'), 'yuki-snow.svg');
  assert.equal(makeDownloadFilename('!!!'), 'anime-character.svg');
});
