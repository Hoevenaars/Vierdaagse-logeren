'use strict';
(function(){
  const byId=id=>document.getElementById(id);
  const tab=byId('campaigns');
  const panel=byId('campaigns-panel');
  const rows=byId('campaign-rows');
  const form=byId('campaign-form');
  const status=byId('campaign-status');
  if(!tab||!panel||!rows||!form)return;
  let campaigns=[];
  const fields=['id','name','image_path','image_alt','label','title','description','date_label','cta_text','destination_url','confirmation_title','confirmation_description','confirmation_cta','confirmation_url'];
  function localValue(iso){
    if(!iso)return '';
    const date=new Date(iso);
    if(!Number.isFinite(date.getTime()))return '';
    const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
    const get=type=>parts.find(part=>part.type===type)?.value||'';
    return get('year')+'-'+get('month')+'-'+get('day')+'T'+get('hour')+':'+get('minute');
  }
  function isoFromLocal(value){
    if(!value)return null;
    const target=value.length===16?value+':00':value;
    let utc=Date.parse(target+'Z');
    if(!Number.isFinite(utc))return null;
    for(let i=0;i<3;i++){
      const shown=localValue(new Date(utc).toISOString());
      const shownStamp=Date.parse((shown.length===16?shown+':00':shown)+'Z');
      const wanted=Date.parse(target+'Z');
      utc+=wanted-shownStamp;
    }
    return new Date(utc).toISOString();
  }
  function pct(value){return value==null?'—':String(value).replace('.',',')+'%';}
  function fill(row){
    for(const name of fields)form.elements[name].value=row?.[name]||'';
    form.elements.starts_at.value=localValue(row?.starts_at);
    form.elements.ends_at.value=localValue(row?.ends_at);
    form.elements.placement_homepage.checked=row?row.placement_homepage===true:true;
    form.elements.placement_confirmation.checked=row?row.placement_confirmation===true:false;
    form.elements.enabled.checked=row?row.enabled===true:false;
    status.textContent='';
  }
  function render(){
    rows.replaceChildren(...campaigns.map(row=>{
      const entry=document.createElement('article');
      entry.className='entry';
      const info=document.createElement('div');
      const title=document.createElement('strong');
      title.className='name';
      title.textContent=row.name;
      const meta=document.createElement('span');
      meta.className='meta';
      meta.textContent=(row.enabled?'Aan':'Uit')+' · '+(row.placement_homepage?'homepage':'')+(row.placement_homepage&&row.placement_confirmation?' + ':'')+(row.placement_confirmation?'bevestiging':'');
      info.append(title,meta);
      const stats=row.stats||{};
      const metrics=document.createElement('div');
      metrics.className='campaign-metrics';
      metrics.textContent='Vertoningen '+(stats.impressions||0)+' · Klikken '+(stats.clicks||0)+' · CTR '+pct(stats.ctr)+' · Homepage '+ (stats.impressions_homepage||0)+'/'+(stats.clicks_homepage||0)+' · Bevestiging '+(stats.impressions_confirmation||0)+'/'+(stats.clicks_confirmation||0);
      info.append(metrics);
      const preview=document.createElement('div');
      if(row.image_path){
        const img=document.createElement('img');
        img.className='campaign-preview';
        img.src=row.image_path;
        img.alt='';
        preview.append(img);
      }
      const action=document.createElement('div');
      action.className='action';
      const edit=document.createElement('button');
      edit.type='button';
      edit.className='link-button';
      edit.textContent='Bewerken';
      edit.addEventListener('click',()=>fill(row));
      const toggle=document.createElement('button');
      toggle.type='button';
      toggle.className='link-button';
      toggle.textContent=row.enabled?'Uitzetten':'Aanzetten';
      toggle.addEventListener('click',()=>save({...row,enabled:!row.enabled},true));
      action.append(edit,toggle);
      entry.append(info,preview,action);
      return entry;
    }));
  }
  async function load(){
    const response=await fetch('/api/admin-partner-campaigns',{credentials:'same-origin',cache:'no-store'});
    if(response.status===401)return;
    if(!response.ok)throw Error('campagnes');
    const data=await response.json();
    campaigns=Array.isArray(data.rows)?data.rows:[];
    render();
    if(campaigns[0]&&!form.elements.id.value)fill(campaigns[0]);
  }
  async function save(payload,partial){
    status.textContent='Opslaan…';
    const response=await fetch('/api/admin-partner-campaigns',{method:payload.id&&campaigns.some(row=>row.id===payload.id)?'PATCH':'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){status.textContent=data.error||'Opslaan mislukt.';return;}
    status.textContent='Opgeslagen.';
    await load();
    fill(data.row);
  }
  function show(kindCampaign){
    panel.hidden=!kindCampaign;
    tab.setAttribute('aria-pressed',String(kindCampaign));
    if(kindCampaign)load().catch(()=>{status.textContent='Partnercampagnes konden niet worden geladen.';});
  }
  tab.addEventListener('click',()=>{
    for(const id of ['walkers','providers','growth','acquisition'])byId(id)?.setAttribute('aria-pressed','false');
    for(const id of ['growth-panel','acquisition-panel','search','status-filter','summary','rows','empty']){const node=byId(id);if(node)node.hidden=true;}
    show(true);
  });
  for(const id of ['walkers','providers','growth','acquisition']){
    byId(id)?.addEventListener('click',()=>show(false));
  }
  byId('campaign-new')?.addEventListener('click',()=>fill({placement_homepage:true,enabled:false}));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const payload={
      id:form.elements.id.value.trim().toLowerCase()||form.elements.name.value.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),
      name:form.elements.name.value,
      image_path:form.elements.image_path.value,
      image_alt:form.elements.image_alt.value,
      label:form.elements.label.value,
      title:form.elements.title.value,
      description:form.elements.description.value,
      date_label:form.elements.date_label.value,
      cta_text:form.elements.cta_text.value,
      destination_url:form.elements.destination_url.value,
      confirmation_title:form.elements.confirmation_title.value,
      confirmation_description:form.elements.confirmation_description.value,
      confirmation_cta:form.elements.confirmation_cta.value,
      confirmation_url:form.elements.confirmation_url.value,
      starts_at:isoFromLocal(form.elements.starts_at.value),
      ends_at:isoFromLocal(form.elements.ends_at.value),
      placement_homepage:form.elements.placement_homepage.checked,
      placement_confirmation:form.elements.placement_confirmation.checked,
      enabled:form.elements.enabled.checked
    };
    save(payload,false);
  });
})();
