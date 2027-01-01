'use strict';
const byId=id=>document.getElementById(id);
const el={};for(const id of ['login','login-message','logout','loading','failure','failure-message','retry','workspace','refresh','walkers','providers','growth','acquisition','campaigns','herkomst','walker-count','provider-count','search','status-filter','summary','notice','rows','empty','growth-panel','growth-summary','growth-matches','acquisition-panel','prospect-search','prospect-rows','draft-preview','campaigns-panel','herkomst-panel'])el[id]=byId(id);
const statusNames={new:'Nieuw',reviewed:'In behandeling',closed:'Afgehandeld'};
const preferences={other:'Geen voorkeur',camping:'Tent of caravan',camper:'Camper',hotel:'Hotel',bb:'B&B',private:'Gastgezin',group:'Groepsverblijf',holiday_home:'Vakantiewoning'};
const languages={nl:'Nederlands',en:'Engels',de:'Duits'};
const dateFormat=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Amsterdam'});
let rows=[],kind='walker',loading=false,generation=0;
function date(value){try{return dateFormat.format(new Date(value))}catch{return 'Onbekend'}}
function make(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(className)node.className=className;return node;}
function screen(name){for(const id of ['login','loading','failure','workspace'])el[id].hidden=id!==name;el.logout.hidden=name!=='workspace';}
function notice(message){el.notice.textContent=message;el.notice.hidden=!message;}
function showLogin(message){generation++;loading=false;rows=[];el.rows.replaceChildren();el.search.value='';el['status-filter'].value='';el['login-message'].textContent=message||'';el['login-message'].hidden=!message;screen('login');}
function safeLink(text,url){const a=make('a',text);a.href=url;return a;}
function render(){
  const walkers=rows.filter(r=>r.kind==='walker'),providers=rows.filter(r=>r.kind==='provider');
  el['walker-count'].textContent=String(walkers.length);el['provider-count'].textContent=String(providers.length);
  el.walkers.setAttribute('aria-pressed',String(kind==='walker'));el.providers.setAttribute('aria-pressed',String(kind==='provider'));
  el.growth.setAttribute('aria-pressed',String(kind==='growth'));el.acquisition.setAttribute('aria-pressed',String(kind==='acquisition'));
  if(el.campaigns)el.campaigns.setAttribute('aria-pressed',String(kind==='campaigns'));
  if(el.herkomst)el.herkomst.setAttribute('aria-pressed',String(kind==='herkomst'));
  const inbox=kind==='walker'||kind==='provider';
  el.search.hidden=!inbox;el['status-filter'].hidden=!inbox;el.summary.hidden=!inbox;el.rows.hidden=!inbox;el.empty.hidden=!inbox||el.empty.hidden;
  el['growth-panel'].hidden=kind!=='growth';el['acquisition-panel'].hidden=kind!=='acquisition';
  if(el['campaigns-panel'])el['campaigns-panel'].hidden=kind!=='campaigns';
  if(el['herkomst-panel'])el['herkomst-panel'].hidden=kind!=='herkomst';
  if(!inbox)return;
  const all=kind==='walker'?walkers:providers;
  const query=el.search.value.trim().toLocaleLowerCase('nl-NL'),status=el['status-filter'].value;
  const filtered=all.filter(r=>(!status||r.status===status)&&(!query||[r.name,r.email,r.phone,r.town,r.accommodation_type,preferences[r.accommodation_type],r.message,r.party_size,languages[r.locale],r.attribution&&Object.values(r.attribution).join(' ')].join(' ').toLocaleLowerCase('nl-NL').includes(query)));
  const persons=filtered.reduce((n,r)=>n+(Number.isInteger(r.party_size)?r.party_size:0),0);
  el.summary.textContent=filtered.length+' '+(kind==='walker'?(filtered.length===1?'loper':'lopers'):(filtered.length===1?'aanbieder':'aanbieders'))+(filtered.length!==all.length?' van '+all.length:'')+(kind==='walker'?' · '+persons+' gezochte slaapplaatsen':'');
  const fragment=document.createDocumentFragment();
  for(const row of filtered){
    const entry=make('article',undefined,'entry'),contact=make('div',undefined,'contact'),details=make('div',undefined,'details'),action=make('div',undefined,'action');
    contact.append(make('strong',row.name,'name'));
    if(row.email)contact.append(safeLink(row.email,'mailto:'+encodeURIComponent(row.email).replace(/%40/g,'@')));
    if(row.phone&&/^[+0-9(). -]+$/.test(row.phone))contact.append(safeLink(row.phone,'tel:'+row.phone.replace(/[^+0-9]/g,'')));
    contact.append(make('span','Aangemeld '+date(row.created_at)+(row.locale?' · '+(languages[row.locale]||row.locale):''),'meta'));
    if(kind==='walker'){
      details.append(make('span',(preferences[row.accommodation_type]||row.accommodation_type)+(Number.isInteger(row.party_size)?' · '+row.party_size+' '+(row.party_size===1?'persoon':'personen'):' · aantal onbekend'),'detail'));
      details.append(make('div',row.partner_contact_requested?'Partnercontact gewenst — apart akkoord nodig':'Partnercontact niet gewenst','consent'));
    }else{
      details.append(make('span',[row.town,row.accommodation_type==='other'?'':preferences[row.accommodation_type]||row.accommodation_type].filter(Boolean).join(' · ')||'Accommodatieaanbod','detail'));
    }
    details.append(make('span','Toestemming vastgelegd '+date(row.consented_at)+(row.consent_version?' ('+row.consent_version.split('-').at(-1)+')':''),'meta'));
    if(row.attribution){
      const a=row.attribution;
      const first=a.first||a;
      const last=a.last_non_direct||a.last||first;
      const firstLabel=[first.source||first.utm_source,first.medium||first.utm_medium,first.campaign||first.utm_campaign,first.referrer_host||a.referrer_host].filter(Boolean).join(' / ')||'direct/onbekend';
      const lastLabel=[last.source||last.utm_source,last.medium||last.utm_medium,last.campaign||last.utm_campaign,last.referrer_host].filter(Boolean).join(' / ')||firstLabel;
      const landing=first.landing_page||a.entry_path||'onbekend';
      const capture=row.attribution_capture?(' · Status: '+row.attribution_capture):'';
      details.append(make('span',(firstLabel===lastLabel?('Herkomst: '+firstLabel):('Eerste: '+firstLabel+' · Laatste: '+lastLabel))+' · Landing: '+landing+capture,'meta'));
    }else if(row.attribution_capture){
      details.append(make('span','Attributiestatus: '+row.attribution_capture,'meta'));
    }
    if(row.message)details.append(make('span',row.message,'detail'));
    const select=make('select');select.setAttribute('aria-label','Status van '+row.name);select.dataset.status=row.status;
    for(const [value,label] of Object.entries(statusNames)){const opt=make('option',label);opt.value=value;opt.selected=value===row.status;select.append(opt);}
    select.addEventListener('change',()=>save(row,select));
    action.append(select);entry.append(contact,details,action);fragment.append(entry);
  }
  el.rows.replaceChildren(fragment);
  el.empty.hidden=filtered.length>0;
  el.empty.textContent=all.length?'Geen aanmeldingen die bij je zoekopdracht passen.':kind==='walker'?'Er zijn nog geen lopers aangemeld.':'Er zijn nog geen accommodatieaanbieders aangemeld.';
}
async function load(){
  if(loading)return;loading=true;const current=++generation;screen('loading');notice('');
  try{
    let next=0;const received=new Map();
    for(;;){
      const res=await fetch('/api/admin-leads?offset='+next,{credentials:'same-origin',cache:'no-store'});
      if(current!==generation)return;
      if(res.status===401){const reason=new URLSearchParams(location.search).get('login');showLogin(reason==='denied'?'Dit GitHub-account heeft geen toegang.':reason==='failed'?'Inloggen is niet gelukt. Probeer het opnieuw.':reason==='locked'?'Te veel mislukte inlogpogingen. Probeer het over een uur opnieuw.':'');if(reason)history.replaceState(null,'','/admin/');return;}
      if(!res.ok)throw Error('Aanmeldingen konden niet worden opgehaald.');
      const data=await res.json();if(!Array.isArray(data.rows))throw Error('Ongeldig antwoord.');
      for(const row of data.rows)received.set(row.id,row);
      if(!data.hasMore)break;
      if(!Number.isInteger(data.nextOffset)||data.nextOffset<=next)throw Error('Ongeldige paginering.');
      next=data.nextOffset;
    }
    rows=[...received.values()];render();screen('workspace');
  }catch{if(current!==generation)return;rows=[];el.rows.replaceChildren();el['failure-message'].textContent='De aanmeldingen konden niet worden opgehaald. Probeer het opnieuw.';screen('failure');}
  finally{if(current===generation)loading=false;}
}
async function save(row,select){
  select.disabled=true;notice('');const old=row.status;
  try{
    const response=await fetch('/api/admin-leads',{method:'PATCH',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row.id,status:select.value})});
    if(response.status===401){showLogin('Je sessie is verlopen. Log opnieuw in.');return;}
    if(!response.ok)throw Error('Status');
    const data=await response.json();if(data.id!==row.id||!Object.hasOwn(statusNames,data.status))throw Error('Status');
    row.status=data.status;render();
  }catch{select.value=old;notice('Status niet opgeslagen. Probeer het opnieuw.');}
  finally{select.disabled=false;}
}
el.walkers.addEventListener('click',()=>{kind='walker';el.search.value='';render();});
el.providers.addEventListener('click',()=>{kind='provider';el.search.value='';render();});
el.growth.addEventListener('click',()=>{kind='growth';render();loadGrowth();});
el.acquisition.addEventListener('click',()=>{kind='acquisition';render();loadGrowth();});
el.campaigns?.addEventListener('click',()=>{kind='campaigns';render();});
el.herkomst?.addEventListener('click',()=>{kind='herkomst';render();});
el.search.addEventListener('input',render);el['status-filter'].addEventListener('change',render);
el.refresh.addEventListener('click',load);el.retry.addEventListener('click',load);
el.logout.addEventListener('click',async()=>{el.logout.disabled=true;try{const r=await fetch('/api/admin-leads',{method:'POST',credentials:'same-origin',cache:'no-store'});if(r.ok||r.status===401)showLogin('');else notice('Uitloggen mislukt. Probeer het opnieuw.');}catch{notice('Uitloggen mislukt. Probeer het opnieuw.');}finally{el.logout.disabled=false;}});
let growth=null;
async function loadGrowth(){
  try{
    const res=await fetch('/api/admin-growth',{credentials:'same-origin',cache:'no-store'});
    if(!res.ok)throw Error('growth');
    growth=await res.json();
    const s=growth.summary||{};
    el['growth-summary'].textContent=[
      s.activeRequests+' actieve zoekaanvragen',
      s.requestedBeds+' gezochte slaapplaatsen',
      s.registeredProviders+' aangemelde aanbieders',
      s.activatedProviders+' geactiveerde aanbieders',
      s.availableBeds+' beschikbare slaapplaatsen',
      s.potentialMatches+' potentiële matches',
      s.confirmedMatches+' bevestigde matches',
      s.unmatchedRequests+' onvervulde zoekaanvragen',
      s.prospects+' prospects'
    ].join(' · ');
    el['growth-matches'].replaceChildren(...(growth.matches||[]).map(match=>{
      const entry=make('article',undefined,'entry');
      entry.append(make('div','Score '+match.score+' · '+match.kind,'detail'));
      return entry;
    }));
    renderProspects();
  }catch{notice('Aanbiedersgroei kon niet worden geladen.');}
}
function renderProspects(){
  const query=(el['prospect-search'].value||'').toLocaleLowerCase('nl-NL');
  const rows=(growth?.prospects||[]).filter(item=>!query||[item.company_name,item.town,item.accommodation_type].join(' ').toLocaleLowerCase('nl-NL').includes(query));
  el['prospect-rows'].replaceChildren(...rows.map(item=>{
    const entry=make('article',undefined,'entry');
    const info=make('div');
    info.append(make('strong',item.company_name,'name'),make('span',[item.town,item.accommodation_type,item.relevance].filter(Boolean).join(' · '),'detail'));
    const action=make('button','Concept tonen','link-button');
    action.type='button';
    action.addEventListener('click',async()=>{
      const res=await fetch('/api/admin-growth',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({company_name:item.company_name})});
      const data=await res.json();
      el['draft-preview'].hidden=false;
      el['draft-preview'].textContent=(data.draft?.subject||'')+'\n\n'+(data.draft?.body||'')+'\n\nNiet verzonden.';
    });
    entry.append(info,action);
    return entry;
  }));
}
el['prospect-search']?.addEventListener('input',renderProspects);
load();
