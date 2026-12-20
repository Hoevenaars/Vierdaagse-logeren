'use strict';

const notice = document.getElementById('notice');
const ideasEl = document.getElementById('ideas');
const postsEl = document.getElementById('posts');
const calendarEl = document.getElementById('calendar');
const logEl = document.getElementById('log');
const mediaEl = document.getElementById('media');

function showError(message) {
  notice.hidden = !message;
  notice.textContent = message || '';
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function api(method, body) {
  const response = await fetch('/api/social-studio', {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Studiofout');
  return data;
}

async function act(payload) {
  try {
    await api('POST', payload);
    await load();
  } catch (error) {
    showError(error.message);
  }
}

function button(label, payload) {
  const node = el('button', label, 'primary');
  node.type = 'button';
  node.addEventListener('click', () => act(payload));
  return node;
}

function render(state) {
  mediaEl.replaceChildren();
  for (const asset of state.assets) {
    const option = document.createElement('option');
    option.value = asset.path;
    option.textContent = asset.label + ' · ' + asset.path;
    mediaEl.append(option);
  }

  ideasEl.replaceChildren();
  for (const idea of state.ideas) {
    const card = el('article', undefined, 'card');
    card.append(el('strong', idea.title), el('p', idea.notes || 'Geen notitie', 'muted'));
    ideasEl.append(card);
  }

  postsEl.replaceChildren();
  for (const post of state.posts) {
    const card = el('article', undefined, 'card');
    card.append(
      el('strong', post.status),
      el('p', post.caption),
      el('p', post.platforms.join(', ') + ' · ' + post.media.join(', '), 'muted'),
    );
    const image = document.createElement('img');
    image.src = post.media[0];
    image.alt = 'Officieel merkbeeld';
    card.append(image);
    const actions = el('div', undefined, 'actions');
    if (post.status === 'draft') actions.append(button('Ter goedkeuring', { action: 'submit', id: post.id }));
    if (post.status === 'pending_review') {
      actions.append(button('Goedkeuren', { action: 'approve', id: post.id, comment: 'Eigenaar keurt goed. Geen live publicatie.' }));
      actions.append(button('Afkeuren', { action: 'reject', id: post.id, comment: 'Afgekeurd in studio.' }));
    }
    if (post.status === 'approved') {
      const when = new Date(Date.now() - 1000).toISOString();
      actions.append(button('Plan nu in', { action: 'schedule', id: post.id, scheduledAt: when }));
    }
    card.append(actions);
    postsEl.append(card);
  }

  calendarEl.replaceChildren();
  for (const item of state.calendar) {
    const card = el('article', undefined, 'card');
    card.append(el('strong', item.status), el('p', item.caption), el('p', (item.scheduledAt || 'geen tijd') + ' · ' + item.platforms.join(', '), 'muted'));
    calendarEl.append(card);
  }

  logEl.replaceChildren();
  for (const entry of state.publishLog) {
    const card = el('article', undefined, 'card');
    card.append(el('strong', 'Gesimuleerd'), el('p', entry.at + ' · live=' + entry.live, 'muted'), el('pre', JSON.stringify(entry.calls, null, 2)));
    logEl.append(card);
  }
}

async function load() {
  showError('');
  render(await api('GET'));
}

document.getElementById('idea-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api('POST', { action: 'create_idea', title: form.get('title'), notes: form.get('notes') });
    event.target.reset();
    await load();
  } catch (error) {
    showError(error.message);
  }
});

document.getElementById('draft-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const platforms = [];
  if (form.get('facebook')) platforms.push('facebook');
  if (form.get('instagram')) platforms.push('instagram');
  try {
    await api('POST', {
      action: 'create_draft',
      caption: form.get('caption'),
      platforms,
      media: [form.get('media')],
    });
    event.target.reset();
    await load();
  } catch (error) {
    showError(error.message);
  }
});

document.getElementById('publish-due').addEventListener('click', () => act({ action: 'publish_due' }));

load().catch((error) => showError(error.message));
