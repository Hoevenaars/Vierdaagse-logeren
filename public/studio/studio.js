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
  const data = await response.json().catch(()=>({error:"Server reageert niet (HTTP "+response.status+"). Probeer opnieuw."}));
  if (response.status === 401) {
    if (loginHint) loginHint.hidden = false;
    throw new Error('Log eerst in via beheer en open daarna de contentmachine.');
  }
  if (loginHint) loginHint.hidden = true;
  if (!response.ok) throw new Error(data.error || 'Studiofout');
  return data;
}

async function act(payload, trigger) {
  if(busy)return;
  busy=true;
  if(trigger)trigger.disabled=true;
  reviewFeedback('Bezig…','busy');
  try {
    const result=await api('POST',payload);
    let message='Opgeslagen.';
    if(payload.action==='approve_batch_post')message='Goedgekeurd. Nog niet gepubliceerd.';
    if(payload.action==='approve_batch')message=result.approved.length+' goedgekeurd · '+result.blocked.length+' niet goedgekeurd. Beoordeel waarschuwingen afzonderlijk.';
    if(payload.action==='schedule_batch')message=result.status==='partially_approved'?'Niet alle goedgekeurde berichten konden worden ingepland. Controleer de vrije tijdslots bij batchdetails.':'Planning verwerkt. Bekijk het tabblad Planning.';
    if(payload.action==='schedule')message='Ingepland. Nog niet gepubliceerd.';
    if(payload.action==='reject_batch_post')message='Bericht afgewezen.';
    if(payload.action==='return_to_review'){reviewFilter='pending';focusedId=payload.id;message='Terug naar review. Goedkeuring en planning ingetrokken.';}
    busy=false;
    try{await load();}catch(error){showError('Actie opgeslagen, maar vernieuwen mislukt: '+error.message);reviewFeedback('Actie opgeslagen. Vernieuw de pagina om de status te zien.','error');return;}
    reviewFeedback(message,payload.action==='approve_batch'&&!result.approved.length?'error':'success');
  }catch(error){
    showError(error.message);
    reviewFeedback(error.message,'error');
  }finally{busy=false;if(trigger&&trigger.isConnected)trigger.disabled=false;}
}

function button(label, payload) {
  const node = el('button', label, 'primary');
  node.type = 'button';
  node.addEventListener('click', () => act(payload,node));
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
  if (!state.calendar.length) calendarEl.append(el("p","Nog geen berichten ingepland.","muted"));
  for (const item of state.calendar) {
    const card = el('article', undefined, 'card');
    card.append(el('strong', statusNames[item.status]||item.status), el('p', item.caption), el('p', localDate(item.scheduledAt) + ' · ' + item.platforms.join(', '), 'muted'));
    calendarEl.append(card);
  }

  logEl.replaceChildren();
  for (const entry of state.publishLog) {
    const card = el('article', undefined, 'card');
    card.append(el('strong', entry.live ? 'Gepubliceerd op Instagram' : 'Gesimuleerd'), el('p', entry.at + ' · live=' + entry.live, 'muted'), el('pre', JSON.stringify(entry.calls, null, 2)));
    logEl.append(card);
  }
}

const statusNames = {pending_review:'Te beoordelen',approved:'Goedgekeurd',scheduled:'Ingepland',published:'Gepubliceerd',rejected:'Afgewezen',failed:'Controle vereist',draft:'Concept',simulated:'Gesimuleerd'};
let currentState, reviewFilter = 'pending', focusedId, busy = false;
function reviewFeedback(message, kind='success') {
  const box = document.getElementById('review-feedback');
  box.hidden = !message;
  box.dataset.kind = kind;
  box.textContent = message || '';
  if(message&&kind!=='busy'&&document.getElementById('page-content').hidden===false)box.scrollIntoView({block:'nearest'});
}
function localDate(value) {
  return value ? new Date(value).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'}) : 'Nog niet ingepland';
}
function selectTab(name) {
  document.querySelectorAll('[data-page]').forEach(page=>page.hidden=page.dataset.page!==name);
  document.querySelectorAll('[data-tab]').forEach(button=>{
    if(button.dataset.tab===name)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  });
}
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>selectTab(button.dataset.tab)));
for (const [id, filter] of [['review-pending','pending'],['review-all','all']]) {
  document.getElementById(id).addEventListener('click',()=>{
    reviewFilter=filter;focusedId=null;
    if(currentState)renderBatches(currentState);
  });
}
function renderBatches(state) {
  currentState=state;
  const select=document.getElementById('batch-select'), batchesEl=document.getElementById('batches'), reviewEl=document.getElementById('review');
  const nav=document.getElementById('review-navigation'), bulk=document.getElementById('bulk-posts');
  const batches=state.batches||[];
  const active=batches.find(batch=>batch.id===select.dataset.active)||batches[0];
  select.replaceChildren();batchesEl.replaceChildren();reviewEl.replaceChildren();nav.replaceChildren();bulk.replaceChildren();
  for(const batch of batches){
    const option=el('option',batch.title);option.value=batch.id;option.selected=batch===active;select.append(option);
    const card=el('article',undefined,'card');
    card.append(el('strong',batch.title),el('p',batch.mediaIds.length+' foto’s · '+batch.postIds.length+' berichten','muted'));
    if(batch.missing?.length)card.append(el('p',batch.missing.join(' '),'warn'));
    batchesEl.append(card);
  }
  if(active)select.dataset.active=active.id;
  const posts=(active?.postIds||[]).map(id=>state.posts.find(post=>post.id===id)).filter(Boolean);
  const pending=posts.filter(p=>p.status==='pending_review'), approved=posts.filter(p=>p.status==='approved'), scheduled=posts.filter(p=>p.status==='scheduled');
  document.getElementById('review-count').textContent=pending.length+' te beoordelen · '+approved.length+' goedgekeurd · '+scheduled.length+' ingepland';
  document.getElementById('review-summary').textContent=posts.length+' berichten in deze batch';
  document.getElementById('schedule-batch').disabled=approved.length===0||busy;
  for(const [id,filter] of [['review-pending','pending'],['review-all','all']])document.getElementById(id).setAttribute('aria-pressed',String(reviewFilter===filter));
  for (const post of pending) {
    const pick=document.createElement('input');pick.type='checkbox';pick.className='post-pick';pick.value=post.id;
    const label=el('label',undefined);label.append(pick,el('span',(post.headline||post.caption||'Bericht').replaceAll('\n',' ')));
    bulk.append(label);
  }
  const visible=reviewFilter==='pending'?pending:posts;
  const post=visible.find(p=>p.id===focusedId)||visible[0];
  if(!post){
    const empty=el('div',undefined,'review-empty');
    empty.append(el('h3',posts.length?'Alles beoordeeld!':'Nog geen berichten'),el('p',posts.length?'Bekijk alle berichten of plan de goedgekeurde berichten in.':'Maak een nieuwe contentbatch aan.','muted'));
    if(posts.length){const all=el('button','Bekijk alle berichten','secondary');all.type='button';all.onclick=()=>{reviewFilter='all';renderBatches(state);};empty.append(all);}
    reviewEl.append(empty);return;
  }
  focusedId=post.id;
  const index=visible.indexOf(post), card=el('article',undefined,'review-card');
  const visual=el('div',undefined,'review-visual');
  const slides=post.format==='carousel'&&post.slides?.length?post.slides:[{renderUrl:post.renderUrl,headline:post.headline}];
  let slideIndex=0;
  const image=document.createElement('img');image.alt='Instagram-voorbeeld';
  const displaySlide=()=>{if(slides[slideIndex].renderUrl)image.src=slides[slideIndex].renderUrl;image.alt=slides[slideIndex].headline||'Instagram-voorbeeld';};
  if(slides[0].renderUrl){displaySlide();visual.append(image);}else visual.append(el('p','Geen voorbeeld beschikbaar','muted'));
  let allSlidesViewed=slides.length===1;
  const viewed=new Set([0]);
  let setApprovalAvailable=()=>{};
  if(slides.length>1){
    const controls=el('div',undefined,'slide-controls'),prev=el('button','‹ Vorige','secondary'),next=el('button','Volgende ›','secondary'),counter=el('span');
    prev.type=next.type='button';
    const update=()=>{displaySlide();viewed.add(slideIndex);allSlidesViewed=viewed.size===slides.length;counter.textContent=(slideIndex+1)+' / '+slides.length;prev.disabled=slideIndex===0;next.disabled=slideIndex===slides.length-1;setApprovalAvailable();};
    prev.onclick=()=>{if(slideIndex>0){slideIndex--;update();}};next.onclick=()=>{if(slideIndex<slides.length-1){slideIndex++;update();}};
    controls.append(prev,counter,next);visual.append(controls);update();
  }
  const info=el('div',undefined,'review-info');
  info.append(el('span',statusNames[post.status]||post.status,'status-pill '+post.status),el('h3',(post.headline||'Instagram-bericht').replaceAll('\n',' ')),el('p',post.caption,'caption-text'),el('p',((post.platforms||[]).includes('instagram')?'Instagram':'Overig kanaal')+' · '+localDate(post.scheduledAt),'muted'));
  if(post.instagramPublication)info.append(el('p','Publicatie: '+post.instagramPublication.status+' · '+(post.instagramPublication.reason||post.instagramPublication.mediaId||''),'warn'));
  const blockers=[...(post.visualGate?.ok!==true?(post.visualGate?.errors||['Visuele kwaliteitscontrole niet geslaagd.']):[]),...(post.contentGate?.ok===false?(post.contentGate.errors||['Inhoudelijke controle niet geslaagd.']):[]),...(post.staleSource?['Bron gewijzigd: vernieuw de bron en controleer opnieuw.']:[])];
  if(blockers.length)info.append(el('p',blockers.join(' '),'review-warning'));
  let ack=null;
  if(post.warnings?.length){
    const warning=el('div',undefined,'review-warning');warning.append(el('strong','Controleer vóór goedkeuring'));
    const ul=el('ul');for(const message of post.warnings)ul.append(el('li',message));warning.append(ul);
    if(post.status==='pending_review'){ack=document.createElement('input');ack.type='checkbox';const label=el('label');label.append(ack,el('span','Ik heb deze waarschuwingen gecontroleerd.'));warning.append(label);}
    info.append(warning);
  }
  const actions=el('div',undefined,'review-actions');
  if(post.status==='pending_review'){
    const approve=el('button','✓ Goedkeuren','primary');approve.type='button';const hint=el('p','','muted');
    setApprovalAvailable=()=>{approve.disabled=busy||blockers.length>0||!allSlidesViewed||Boolean(ack&&!ack.checked);hint.textContent=blockers.length?'Los de kwaliteitscontrole eerst op.':!allSlidesViewed?'Bekijk eerst alle carrouselslides.':ack&&!ack.checked?'Vink de broncontrole hierboven aan.':'Goedkeuren publiceert nog niets.';};
    if(ack)ack.onchange=setApprovalAvailable;
    approve.onclick=()=>act({action:'approve_batch_post',id:post.id,acknowledgeWarnings:ack?.checked===true},approve);
    setApprovalAvailable();
    const reject=el('button','Afwijzen','secondary');reject.type='button';reject.onclick=()=>act({action:'reject_batch_post',id:post.id},reject);
    actions.append(approve,hint,reject);
  }
  if(post.status==='approved'&&!post.instagramPublication){
    const schedule=el('button','Goedgekeurde batch inplannen','primary');schedule.type='button';schedule.onclick=()=>document.getElementById('schedule-batch').click();actions.append(schedule);
  }
  if(['approved','scheduled'].includes(post.status)&&!post.instagramPublication){
    const back=el('button','Opnieuw beoordelen','secondary');back.type='button';back.onclick=()=>{if(confirm('Goedkeuring en eventuele planning van dit bericht intrekken?'))act({action:'return_to_review',id:post.id},back);};actions.append(back);
  }
  info.append(actions);
  const advanced=el('details',undefined,'advanced');advanced.append(el('summary','Bewerken en brondetails'));
  const caption=document.createElement('textarea');caption.rows=6;caption.value=post.caption;const captionLabel=el('label','Tekst');captionLabel.append(caption);advanced.append(captionLabel);
  const focusX=document.createElement('input'),focusY=document.createElement('input'),variant=document.createElement('select');
  for(const [input,value] of [[focusX,post.focusX??0.5],[focusY,post.focusY??0.48]]){input.type='number';input.min='0';input.max='1';input.step='0.01';input.value=String(value);}
  for(const name of ['cinematic','editorial']){const o=el('option',name);o.value=name;o.selected=(post.variant||post.template?.variant||'cinematic')===name;variant.append(o);}
  for(const [label,input] of [['Focus X',focusX],['Focus Y',focusY],['Template',variant]]){const l=el('label',label);l.append(input);advanced.append(l);}
  if(!post.instagramPublication&&!['published','simulated'].includes(post.status)){
    const controls=el('div',undefined,'actions'),save=el('button','Wijzigingen opslaan','secondary');save.type='button';save.onclick=()=>act({action:'update_batch_post',id:post.id,caption:caption.value,focusX:Number(focusX.value),focusY:Number(focusY.value),variant:variant.value},save);
    controls.append(save,button('Opnieuw genereren',{action:'regenerate_batch_post',id:post.id}),button('Bron vernieuwen',{action:'refresh_from_source',id:post.id}));
    if(post.status==='approved'&&post.platforms.length===1&&post.platforms[0]==='instagram'){
      const planNow=el('button','Plan nu in voor handmatige publicatie','secondary');planNow.type='button';planNow.onclick=()=>{if(confirm('Dit bericht nu inplannen? Als automatische publicatie actief is kan het worden geplaatst.'))act({action:'schedule',id:post.id,scheduledAt:new Date().toISOString()},planNow);};controls.append(planNow);
    }
    advanced.append(controls);
  }
  advanced.append(el('p','Beeld: '+(post.photoFilename||post.sourcePhotoId||'—'),'muted'));
  for(const source of post.sources||[]){if(source.url){const a=el('a',source.title||source.url);a.href=source.url;a.target='_blank';a.rel='noreferrer';advanced.append(a);}else advanced.append(el('p',source.text||'','muted'));}
  info.append(advanced);card.append(visual,info);reviewEl.append(card);
  const prev=el('button','‹ Vorige','secondary'),next=el('button','Volgende ›','secondary');prev.type=next.type='button';prev.disabled=index===0;next.disabled=index===visible.length-1;
  prev.onclick=()=>{focusedId=visible[index-1].id;renderBatches(state);};next.onclick=()=>{focusedId=visible[index+1].id;renderBatches(state);};
  nav.append(prev,el('span',(index+1)+' van '+visible.length,'muted'),next);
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
  focusedId=null;reviewFeedback('');if(currentState)renderBatches(currentState);
});
document.getElementById('quick-batch').addEventListener('click', async (event) => {
  if(busy)return;busy=true;event.currentTarget.disabled=true;const trigger=event.currentTarget;selectTab('content');reviewFeedback('Nieuwe contentbatch wordt gemaakt…','busy');
  try {
    const batch = await api('POST', { action: 'create_control_batch' });
    document.getElementById('batch-select').dataset.active=batch.id;
    await api('POST', { action: 'process_batch', batchId: batch.id });
    busy=false;reviewFilter='pending';focusedId=null;await load();selectTab('content');reviewFeedback('Nieuwe batch aangemaakt.');
  } catch (error) {
    showError(error.message);reviewFeedback(error.message,'error');
  }finally{busy=false;trigger.disabled=false;}
});
document.getElementById('process-batch').addEventListener('click', () => act({ action: 'process_batch', batchId: document.getElementById('batch-select').value }));
document.getElementById('select-all').addEventListener('click', () => {
  document.querySelectorAll('.post-pick').forEach((box) => { box.checked = true; });
});
document.getElementById('approve-selected').addEventListener('click', () => {
  const postIds=[...document.querySelectorAll('.post-pick:checked')].map(box=>box.value);
  if(!postIds.length)return reviewFeedback('Selecteer eerst één of meer berichten.','error');
  if(confirm('Geselecteerde berichten zonder waarschuwingen goedkeuren?'))act({action:'approve_batch',batchId:document.getElementById('batch-select').value,postIds});
});
document.getElementById('approve-batch').addEventListener('click', () => {if(confirm('Alle berichten zonder waarschuwingen goedkeuren? Berichten met waarschuwingen blijven in review.'))act({action:'approve_batch',batchId:document.getElementById('batch-select').value});});
document.getElementById('schedule-batch').addEventListener('click', (event) => {
  if(confirm('Goedgekeurde berichten inplannen op de ingestelde dagen? Bij automatische publicatie kunnen deze berichten worden geplaatst.'))act({action:'schedule_batch',batchId:document.getElementById('batch-select').value},event.currentTarget);
});
document.getElementById('sync-content').addEventListener('click', () => act({ action: 'sync_content' }));

load().catch((error) => showError(error.message));
