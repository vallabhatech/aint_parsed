export function filterCharacters(characters, query = '', category = 'all', favorites = new Set()) {
  const needle = query.trim().toLocaleLowerCase();
  return characters.filter((character) => {
    const matchesCategory = category === 'all' || character.mood === category || (category === 'favorites' && favorites.has(character.id));
    const haystack = `${character.name} ${character.description} ${character.mood} ${character.tags.join(' ')}`.toLocaleLowerCase();
    return matchesCategory && (!needle || haystack.includes(needle));
  });
}

export function reorderCharacters(characters, sourceId, targetId) {
  const from = characters.findIndex((character) => character.id === sourceId);
  const to = characters.findIndex((character) => character.id === targetId);
  if (from < 0 || to < 0 || from === to) return [...characters];
  const next = [...characters];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function shuffleCharacters(characters, random = Math.random) {
  const next = [...characters];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

export function characterCardMarkup(character, index, isFavorite = false) {
  const id = escapeHtml(character.id);
  const name = escapeHtml(character.name);
  const image = escapeHtml(character.image);
  const palette = escapeHtml(character.palette);
  const charm = escapeHtml(character.charm);
  const title = escapeHtml(character.title);
  const mood = escapeHtml(character.mood);
  return `<article class="character-card" data-character-id="${id}" style="animation-delay:${Math.min(index * 35, 280)}ms">
    <div class="card-topline"><span class="card-number">NO. ${String(index + 1).padStart(2, '0')}</span><button class="drag-handle" type="button" aria-label="Move ${name}" title="Drag to move">⠿</button><button class="favorite-button" type="button" data-favorite="${id}" aria-label="${isFavorite ? 'Remove' : 'Add'} ${name} ${isFavorite ? 'from' : 'to'} favorites" aria-pressed="${isFavorite}">♥</button></div>
    <div class="portrait-wrap" data-palette="${palette}"><img class="portrait" src="${image}" alt="Original anime-inspired illustration of ${name}" draggable="false" width="480" height="500" loading="lazy" /><span class="portrait-label">${charm} ✧</span></div>
    <div class="character-copy"><h3>${name}</h3><p>${title}</p><span class="mood-pill">${mood} mood</span></div>
    <button class="download-button" type="button" data-download="${id}"><span aria-hidden="true">↓</span> Download</button>
  </article>`;
}

export function createDragController({ onMove, onDragState = () => {}, threshold = 6 }) {
  let gesture = null;
  return {
    start(event, sourceId) {
      if (event.button !== undefined && event.button !== 0 && event.pointerType !== 'touch') return false;
      gesture = { pointerId: event.pointerId, sourceId, startX: event.clientX, startY: event.clientY, dragging: false };
      return true;
    },
    move(event) {
      if (!gesture || event.pointerId !== gesture.pointerId) return false;
      const distance = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY);
      if (!gesture.dragging && distance >= threshold) {
        gesture.dragging = true;
        onDragState(gesture.sourceId, true);
      }
      return gesture.dragging;
    },
    end(event, targetId) {
      if (!gesture || event.pointerId !== gesture.pointerId) return false;
      const current = gesture;
      gesture = null;
      if (!current.dragging) return false;
      onDragState(current.sourceId, false);
      if (targetId && targetId !== current.sourceId) onMove(current.sourceId, targetId);
      return true;
    },
    cancel(event) {
      if (!gesture || event.pointerId !== gesture.pointerId) return false;
      const current = gesture;
      gesture = null;
      if (current.dragging) onDragState(current.sourceId, false);
      return true;
    }
  };
}

export function makeDownloadFilename(name) {
  const slug = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'anime-character'}.svg`;
}

export async function downloadImage({ imageUrl, name, fetchImpl = globalThis.fetch, documentRef = globalThis.document, URLRef = globalThis.URL, schedule = globalThis.setTimeout }) {
  const response = await fetchImpl(imageUrl);
  if (!response.ok) throw new Error(`Could not load illustration (${response.status}).`);
  const imageBlob = await response.blob();
  const objectUrl = URLRef.createObjectURL(imageBlob);
  const link = documentRef.createElement('a');
  link.href = objectUrl;
  link.download = makeDownloadFilename(name);
  link.hidden = true;
  documentRef.body.append(link);
  link.click();
  link.remove();
  schedule(() => URLRef.revokeObjectURL(objectUrl), 1000);
  return link.download;
}
