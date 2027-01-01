'use strict';
(function(){
  const tab=document.getElementById('herkomst');
  const panel=document.getElementById('herkomst-panel');
  const summary=document.getElementById('herkomst-summary');
  const first=document.getElementById('herkomst-first');
  const last=document.getElementById('herkomst-last');
  if(!tab||!panel||!summary||!first||!last)return;
  function make(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(className)node.className=className;return node;}
  function table(title,rows){
    const wrap=make('div');
    wrap.append(make('h2',title));
    if(!rows.length){wrap.append(make('p','Nog geen landingen of aanmeldingen in deze periode.','meta'));return wrap;}
    for(const row of rows){
      const entry=make('article',undefined,'entry');
      entry.append(make('strong',[row.source,row.medium,row.campaign].filter(Boolean).join(' / '),'name'));
      entry.append(make('span',row.landings+' landingen · '+row.signups+' aanmeldingen · '+row.conversionPct,'detail'));
      wrap.append(entry);
    }
    return wrap;
  }
  async function load(){
    summary.textContent='Meting laden…';
    first.replaceChildren();
    last.replaceChildren();
    try{
      const res=await fetch('/api/admin-track',{credentials:'same-origin',cache:'no-store'});
      if(!res.ok)throw Error('track');
      const data=await res.json();
      const report=data.report||{};
      const counts=report.counts||{};
      if(data.available===false){
        summary.textContent='De eventtabel ontbreekt nog. Pas de migratie toe om landingen en de funnel te bewaren. Aanmeldingen blijven zichtbaar.';
      }else{
        summary.textContent=[
          (counts.landing||0)+' landingen',
          (counts.page_view||0)+' paginaweergaven',
          (counts.form_started||0)+' formulieren gestart',
          (counts.form_submitted||0)+' formulieren verzonden',
          (counts.signup_completed||0)+' aanmeldingen gemeten',
          'conversie '+(report.conversionPct||'—'),
          'attributiedekking '+(report.coveragePct||'—')
        ].join(' · ');
      }
      first.replaceChildren(table('Eerste kennismaking',report.first||[]));
      last.replaceChildren(table('Laatste niet-directe herkomst',report.last||[]));
    }catch{
      summary.textContent='De herkomstmeting kon niet worden geladen.';
    }
  }
  tab.addEventListener('click',()=>{
    panel.hidden=false;
    void load();
  });
})();
