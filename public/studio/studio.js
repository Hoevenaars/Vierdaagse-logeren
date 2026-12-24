'use strict';

const notice = document.getElementById('notice');
const ideasEl = document.getElementById('ideas');
const postsEl = document.getElementById('posts');
const calendarEl = document.getElementById('calendar');
const logEl = document.getElementById('log');
const mediaEl = document.getElementById('media');
const campingEl = document.getElementById('camping-posts');
const loginHint = document.getElementById('login-hint');
const audienceNames = { seeker: 'Wandelaars', provider: 'Aanbieders', tip: 'Tips' };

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
    credentials: 'same-origin',
    cache: 'no-store',
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (response.status === 401) {
    if (loginHint) loginHint.hidden = false;
    throw new Error('Log eerst in via beheer en open daarna de contentmachine.');
  }
  if (loginHint) loginHint.hidden = true;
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

function renderInstagram(state) {
  const statusEl = document.getElementById('instagram-status');
  const connectEl = document.getElementById('instagram-connect');
  const banner = document.getElementById('studio-banner');
  const instagram = state.instagram || {};
  const params = new URLSearchParams(location.search);
  if (params.get('instagram') === 'gekoppeld') showError('');
  if (params.get('instagram') === 'mislukt') showError(params.get('reden') || 'Instagram koppelen is mislukt.');
  if (!statusEl || !connectEl) return;
  if (instagram.provider === 'unified_login') {
    statusEl.textContent = instagram.connected
      ? 'Meta Unified Login: @vierdaagselogeren geverifieerd. Live publiceren: ' + (instagram.livePublish ? 'aan' : 'uit') + '.'
      : 'Meta Unified Login: ' + (instagram.error || 'Koppeling niet geverifieerd.');
    connectEl.hidden = true;
    if (banner) banner.textContent = instagram.connected
      ? 'Instagram @vierdaagselogeren geverifieerd · live posten ' + (instagram.livePublish ? 'aan' : 'uit')
      : 'Instagram · Meta-koppeling niet geverifieerd · live posten uit';
    return;
  }
  if (instagram.connected) {
    statusEl.textContent = `Gekoppeld als @${instagram.username}. Live posten: ${instagram.livePublish ? 'aan' : 'uit'}.`;
    connectEl.hidden = true;
  } else if (instagram.oauthReady) {
    statusEl.textContent = `Nog niet gekoppeld. Doelaccount: @${instagram.username || 'vierdaagselogeren'}.`;
    connectEl.hidden = false;
  } else {
    statusEl.textContent = `Profiel @${instagram.username || 'vierdaagselogeren'} staat klaar. Zet INSTAGRAM_APP_ID en INSTAGRAM_APP_SECRET om te koppelen.`;
    connectEl.hidden = true;
  }
  if (banner) {
    banner.textContent = instagram.connected
      ? `Instagram @${instagram.username} gekoppeld · live posten ${instagram.livePublish ? 'aan' : 'uit'}`
      : 'Instagram @vierdaagselogeren · nog niet gekoppeld · live posten uit';
  }
}

function renderCamping(posts) {
  if (!campingEl) return;
  campingEl.replaceChildren();
  for (const post of posts || []) {
    const card = el('article', undefined, 'card');
    card.append(
      el('strong', (audienceNames[post.audience] || post.audience) + ' · ' + post.status),
      el('p', post.headline.replaceAll('\n', ' ')),
      el('p', post.caption),
      el('p', post.disclosure || 'Illustratief AI-sfeerbeeld.', 'muted'),
      el('p', (post.cta?.label || '') + ' · publicatie geblokkeerd', 'muted'),
    );
    if (post.imageUrl) {
      const image = document.createElement('img');
      image.src = post.imageUrl;
      image.alt = post.imageAlt || 'Illustratief campingbeeld';
      card.append(image);
    }
    campingEl.append(card);
  }
}

function render(state) {
  renderInstagram(state);
  renderCamping(state.campingPosts);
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
  for (const post of state.posts.filter((row) => !row.batchId)) {
    const card = el('article', undefined, 'card');
    card.append(
      el('strong', post.status),
      el('p', post.caption),
      el('p', post.platforms.join(', ') + ' · ' + post.media.join(', '), 'muted'),
    );
    const image = document.createElement('img');
    image.src = post.renderUrl || post.media[0];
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
    card.append(el('strong', entry.live ? 'Gepubliceerd op Instagram' : 'Gesimuleerd'), el('p', entry.at + ' · live=' + entry.live, 'muted'), el('pre', JSON.stringify(entry.calls, null, 2)));
    logEl.append(card);
  }
}

function renderBatches(state) {
  const select = document.getElementById('batch-select');
  const batchesEl = document.getElementById('batches');
  const reviewEl = document.getElementById('review');
  select.replaceChildren();
  batchesEl.replaceChildren();
  reviewEl.replaceChildren();
  const batches = state.batches || [];
  const activeId = select.dataset.active || batches[0]?.id;
  for (const batch of batches) {
    const option = document.createElement('option');
    option.value = batch.id;
    option.textContent = `${batch.title} · ${batch.status}`;
    if (batch.id === activeId) option.selected = true;
    select.append(option);
    const card = el('article', undefined, 'card');
    card.append(
      el('strong', `${batch.title} · ${batch.status}`),
      el('p', `${batch.mediaIds.length} foto’s · ${batch.textIds.length} teksten · ${batch.postIds.length} posts`, 'muted'),
    );
    if (batch.missing?.length) card.append(el('p', batch.missing.join(' '), 'warn'));
    batchesEl.append(card);
  }
  const active = batches.find((batch) => batch.id === activeId) || batches[0];
  if (active) {
    for (const postId of active.postIds) {
      const post = state.posts.find((row) => row.id === postId);
      if (!post) continue;
      const item = el('article', undefined, 'card');
      const pick = document.createElement('input');
      pick.type = 'checkbox';
      pick.className = 'post-pick';
      pick.value = post.id;
      const image = document.createElement('img');
      if (post.renderUrl) image.src = post.renderUrl;
      else image.hidden = true;
      image.alt = 'Gerenderde post';
      if (post.format === 'carousel' && post.slides?.length) {
        const slides = el('div', undefined, 'slides');
        for (const slide of post.slides) {
          const slideImage = document.createElement('img');
          slideImage.src = slide.renderUrl;
          slideImage.alt = slide.headline || 'Carrouselslide';
          slides.append(slideImage);
        }
        item.append(slides);
      }
      const caption = document.createElement('textarea');
      caption.rows = 4;
      caption.value = post.caption;
      item.append(
        pick,
        image,
        el('strong', `${post.status} · ${post.audience} · ${post.variant || post.template?.variant || 'cinematic'}`),
        caption,
        el('p', `CTA: ${post.cta || ''}`),
        el('p', `${post.platforms.join(', ')} · ${post.scheduledAt || 'nog niet gepland'}`, 'muted'),
        el('p', `Foto: ${post.photoFilename || post.sourcePhotoId || ''}`, 'muted'),
        el('p', post.ownerText ? `Eigen tekst: ${post.ownerText}` : 'Geen eigen tekst toegevoegd', 'muted'),
      );
      if (post.instagramPublication) {
        item.append(el('p', 'Instagram: '+post.instagramPublication.status+' · '+(post.instagramPublication.reason || post.instagramPublication.mediaId || ''), post.instagramPublication.status === 'published' ? 'muted' : 'warn'));
      }
      for (const source of post.sources || []) {
        if (source.url) {
          const link = document.createElement('a');
          link.href = source.url;
          link.target = '_blank';
          link.rel = 'noreferrer';
          link.textContent = `${source.title || source.url} · ${source.contentHash?.slice(0, 8) || ''}`;
          item.append(link);
        } else {
          item.append(el('p', source.text || '', 'muted'));
        }
      }
      if (post.warnings?.length) item.append(el('p', post.warnings.join(' '), 'warn'));
      if (post.visualGate && post.visualGate.ok !== true) item.append(el('p', (post.visualGate.errors || ['Visuele controle mislukt.']).join(' '), 'warn'));
      if (post.contentGate && post.contentGate.ok === false) item.append(el('p', (post.contentGate.errors || ['Inhoudelijke controle mislukt.']).join(' '), 'warn'));
      if (post.visualGate?.ok) item.append(el('p', post.visualGate.headlineContrast != null ? `Visuele controle geslaagd · contrast ${post.visualGate.headlineContrast}` : 'Visuele controle geslaagd', 'muted'));
      if (post.staleSource) item.append(el('p', 'Bron gewijzigd: opnieuw controleren.', 'warn'));
      const actions = el('div', undefined, 'actions');
      const focusX = document.createElement('input');
      focusX.type = 'number';
      focusX.min = '0';
      focusX.max = '1';
      focusX.step = '0.01';
      focusX.value = String(post.focusX ?? 0.5);
      const focusY = document.createElement('input');
      focusY.type = 'number';
      focusY.min = '0';
      focusY.max = '1';
      focusY.step = '0.01';
      focusY.value = String(post.focusY ?? 0.48);
      const variant = document.createElement('select');
      for (const value of ['cinematic', 'editorial']) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value === 'cinematic' ? 'Cinematic' : 'Editorial';
        if ((post.variant || post.template?.variant || 'cinematic') === value) option.selected = true;
        variant.append(option);
      }
      const focusXLabel = el('label', 'Focus X');
      focusXLabel.append(focusX);
      const focusYLabel = el('label', 'Focus Y');
      focusYLabel.append(focusY);
      const variantLabel = el('label', 'Template');
      variantLabel.append(variant);
      item.append(focusXLabel, focusYLabel, variantLabel);
      const save = el('button', 'Aanpassen', 'primary');
      save.type = 'button';
      save.addEventListener('click', () => act({
        action: 'update_batch_post',
        id: post.id,
        caption: caption.value,
        focusX: Number(focusX.value),
        focusY: Number(focusY.value),
        variant: variant.value,
      }));
      const regen = el('button', 'Opnieuw genereren', 'primary');
      regen.type = 'button';
      regen.addEventListener('click', () => act({ action: 'regenerate_batch_post', id: post.id }));
      const approve = el('button', 'Goedkeuren', 'primary');
      approve.type = 'button';
      approve.disabled = post.status !== 'pending_review' || post.visualGate?.ok !== true || post.contentGate?.ok === false;
      approve.addEventListener('click', () => act({ action: 'approve_batch_post', id: post.id, acknowledgeWarnings: Boolean(post.warnings?.length) }));
      const refresh = el('button', 'Bron vernieuwen', 'primary');
      refresh.type = 'button';
      refresh.addEventListener('click', () => act({ action: 'refresh_from_source', id: post.id }));
      const reject = el('button', 'Afwijzen', 'primary');
      reject.type = 'button';
      reject.addEventListener('click', () => act({ action: 'reject_batch_post', id: post.id }));
      actions.append(save, regen, refresh, approve, reject);
      if (post.status === 'approved' && post.platforms.length === 1 && post.platforms[0] === 'instagram') {
        const planNow = el('button', 'Plan nu in (handmatige modus)', 'primary');
        planNow.type = 'button';
        planNow.addEventListener('click', () => act({ action: 'schedule', id: post.id, scheduledAt: new Date().toISOString() }));
        actions.append(planNow);
      }
      item.append(actions);
      reviewEl.append(item);
    }
  }
}

function fillDefaultPeriod() {
  const form = document.getElementById('batch-form');
  if (!form || form.periodStart.value) return;
  const start = new Date();
  const end = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
  form.periodStart.value = start.toISOString().slice(0, 10);
  form.periodEnd.value = end.toISOString().slice(0, 10);
}

async function load() {
  showError('');
  fillDefaultPeriod();
  const state = await api('GET');
  render(state);
  renderBatches(state);
  window.dispatchEvent(new Event('studio-updated'));
  const library = document.getElementById('library-status');
  if (library) library.textContent = `${(state.contentLibrary || []).length} websitebronnen · sync ${state.contentSyncedAt || 'nog niet'}`;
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

document.getElementById('publish-due').addEventListener('click', () => {if(confirm('Simuleren markeert vervallen posts definitief als gesimuleerd. Deze posts worden niet meer live gepubliceerd. Doorgaan?')) act({ action: 'publish_due' });});

document.getElementById('batch-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api('POST', {
      action: 'create_batch',
      title: form.get('title'),
      periodStart: form.get('periodStart'),
      periodEnd: form.get('periodEnd'),
      requestedCount: Number(form.get('requestedCount')),
      walkerShare: Number(form.get('walkerShare')),
      providerShare: Number(form.get('providerShare')),
      sourceMode: form.get('sourceMode'),
      language: form.get('language'),
    });
    await load();
  } catch (error) {
    showError(error.message);
  }
});

document.getElementById('upload-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  if (!form.get('rightsConfirmed')) {
    showError('Bevestig eerst de fotorechten.');
    return;
  }
  try {
    const response = await fetch('/api/social-studio', { method: 'POST', credentials: 'same-origin', body: form });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Upload mislukt');
    await load();
  } catch (error) {
    showError(error.message);
  }
});

document.getElementById('text-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const file = form.textFile.files[0];
  let raw = form.raw.value;
  let format = form.format.value;
  if (file) {
    raw = await file.text();
    if (file.name.endsWith('.csv')) format = 'csv';
    if (file.name.endsWith('.json')) format = 'json';
  }
  try {
    await api('POST', {
      action: 'import_texts',
      batchId: document.getElementById('batch-select').value,
      raw,
      format,
    });
    await load();
  } catch (error) {
    showError(error.message);
  }
});

document.getElementById('batch-select').addEventListener('change', async (event) => {
  event.target.dataset.active = event.target.value;
  await load();
});
document.getElementById('quick-batch').addEventListener('click', async () => {
  try {
    const batch = await api('POST', { action: 'create_control_batch' });
    document.getElementById('batch-select').dataset.active=batch.id;
    await api('POST', { action: 'process_batch', batchId: batch.id });
    await load();
  } catch (error) {
    showError(error.message);
  }
});
document.getElementById('process-batch').addEventListener('click', () => act({ action: 'process_batch', batchId: document.getElementById('batch-select').value }));
document.getElementById('select-all').addEventListener('click', () => {
  document.querySelectorAll('.post-pick').forEach((box) => { box.checked = true; });
});
document.getElementById('approve-selected').addEventListener('click', () => act({
  action: 'approve_batch',
  batchId: document.getElementById('batch-select').value,
  postIds: [...document.querySelectorAll('.post-pick:checked')].map((box) => box.value),
}));
document.getElementById('approve-batch').addEventListener('click', () => act({ action: 'approve_batch', batchId: document.getElementById('batch-select').value }));
document.getElementById('schedule-batch').addEventListener('click', () => act({ action: 'schedule_batch', batchId: document.getElementById('batch-select').value }));
document.getElementById('sync-content').addEventListener('click', () => act({ action: 'sync_content' }));

load().catch((error) => showError(error.message));
