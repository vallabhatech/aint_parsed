import { characterCardMarkup, createDragController, downloadImage, filterCharacters, reorderCharacters, shuffleCharacters } from './app-core.mjs';
import { characters, moods } from './collection.mjs';

const grid = document.querySelector('#characterGrid');
const filterRow = document.querySelector('#filterRow');
const searchInput = document.querySelector('#searchInput');
const resultNote = document.querySelector('#resultNote');
const emptyState = document.querySelector('#emptyState');
const toast = document.querySelector('#toast');
let orderedCharacters = [...characters];
let activeMood = 'all';
const favorites = new Set();
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2100);
}

function renderFilters() {
  filterRow.innerHTML = moods.map((mood) => `<button class="filter-chip" type="button" data-category="${mood.id}" aria-pressed="${activeMood === mood.id}">${mood.label}</button>`).join('');
}

function renderCharacters() {
  const visible = filterCharacters(orderedCharacters, searchInput.value, activeMood, favorites);
  grid.innerHTML = visible.map((character, index) => characterCardMarkup(character, index, favorites.has(character.id))).join('');
  emptyState.hidden = visible.length !== 0;
  grid.hidden = visible.length === 0;
  resultNote.textContent = `${visible.length} ${visible.length === 1 ? 'character' : 'characters'} in your little collection`;
}

renderFilters();
renderCharacters();

grid.addEventListener('click', async (event) => {
  const favoriteButton = event.target.closest('[data-favorite]');
  if (favoriteButton) {
    const id = favoriteButton.dataset.favorite;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    if (activeMood === 'favorites') renderCharacters();
    else favoriteButton.setAttribute('aria-pressed', String(favorites.has(id)));
    return;
  }
  const button = event.target.closest('[data-download]');
  if (!button) return;
  const character = characters.find((item) => item.id === button.dataset.download);
  if (!character) return;
  button.disabled = true;
  button.innerHTML = '<span aria-hidden="true">…</span> Preparing';
  try {
    const filename = await downloadImage({ imageUrl: character.image, name: character.name });
    showToast(`${character.name} is on the way! ♡`);
    button.innerHTML = `<span aria-hidden="true">✓</span> ${filename.replace('.svg', '')}`;
    window.setTimeout(() => { button.disabled = false; button.innerHTML = '<span aria-hidden="true">↓</span> Download'; }, 1800);
  } catch (error) {
    showToast('Could not download that illustration. Try again?');
    button.disabled = false;
    button.innerHTML = '<span aria-hidden="true">↓</span> Download';
    console.error(error);
  }
});

grid.addEventListener('error', (event) => {
  if (event.target.matches('.portrait')) {
    event.target.alt = `${event.target.closest('[data-character-id]')?.dataset.characterId || 'Character'} illustration could not be loaded`;
    event.target.closest('.character-card')?.classList.add('image-error');
  }
}, true);

filterRow.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  activeMood = button.dataset.category;
  renderFilters();
  renderCharacters();
});
searchInput.addEventListener('input', renderCharacters);
document.querySelector('#clearFilters').addEventListener('click', () => {
  activeMood = 'all';
  searchInput.value = '';
  renderFilters();
  renderCharacters();
});

document.querySelector('#magicDrop').addEventListener('click', () => {
  orderedCharacters = shuffleCharacters(orderedCharacters);
  renderCharacters();
  showToast('A little magic, a new arrangement! ✨');
});

const dragController = createDragController({
  onMove(sourceId, targetId) {
    orderedCharacters = reorderCharacters(orderedCharacters, sourceId, targetId);
    renderCharacters();
    showToast('A new spot for your cutie! ♡');
  },
  onDragState(id, isDragging) {
    grid.querySelector(`[data-character-id="${id}"]`)?.classList.toggle('is-dragging', isDragging);
  }
});

grid.addEventListener('pointerdown', (event) => {
  const handle = event.target.closest('.drag-handle');
  const card = handle?.closest('[data-character-id]');
  if (!card) return;
  if (dragController.start(event, card.dataset.characterId)) {
    try { handle.setPointerCapture(event.pointerId); } catch { /* Capture is optional on older browsers. */ }
  }
});
grid.addEventListener('pointermove', (event) => {
  if (dragController.move(event)) {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-character-id]');
    grid.querySelectorAll('.drop-target').forEach((card) => card.classList.remove('drop-target'));
    if (target) target.classList.add('drop-target');
  }
});
grid.addEventListener('pointerup', (event) => {
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-character-id]');
  grid.querySelectorAll('.drop-target').forEach((card) => card.classList.remove('drop-target'));
  dragController.end(event, target?.dataset.characterId);
});
grid.addEventListener('pointercancel', (event) => dragController.cancel(event));

const themeToggle = document.querySelector('#themeToggle');
function setTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
  themeToggle.title = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`;
  themeToggle.innerHTML = `<span aria-hidden="true">${theme === 'dark' ? '☀' : '☾'}</span>`;
  try { localStorage.setItem('anime-hearts-theme', theme); } catch { /* Storage may be disabled in private browsing. */ }
}
let savedTheme = 'light';
try { savedTheme = localStorage.getItem('anime-hearts-theme') === 'dark' ? 'dark' : 'light'; } catch { /* Use the pastel theme by default. */ }
setTheme(savedTheme);
themeToggle.addEventListener('click', () => setTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark'));
