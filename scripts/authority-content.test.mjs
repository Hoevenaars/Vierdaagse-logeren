import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const d=read('src/data/authority.json'),areas=read('src/data/area-guides.json');
const locales=['nl','en','de'];
const exists=(path,locale)=>{
  const prefix=locale==='nl'?'':locale+'/';
  if(path.startsWith('/gebied/')&&areas[path.split('/')[2]])return existsSync(new URL('../src/pages/'+prefix+'gebied/[plaats].astro',import.meta.url));
  const p='../src/pages/'+prefix+path.replace(/^\//,'');
  return existsSync(new URL(p+'.astro',import.meta.url))||existsSync(new URL(p+'/index.astro',import.meta.url));
};
test('22 local areas, all three translations and related links',()=>{
  assert.equal(Object.keys(areas).length,22);
  for(const [slug,area] of Object.entries(areas)){
    for(const l of locales){assert.ok(area[l].length===2&&area[l].every(x=>x.length>40),slug+' '+l);assert.ok(exists('/gebied/'+slug,l));}
    for(const next of area.near)assert.ok(next!==slug&&areas[next],slug+' '+next);
  }
});
test('all authority pages have real links, valid source entries and localized guides',()=>{
  for(const [slug,entry] of Object.entries({...d.pages,...d.guides})){
    for(const id of entry.sources)assert.equal(new URL(d.sources[id][1]).protocol,'https:');
    for(const l of locales){
      assert.ok(entry[l].body.length>400,slug+' '+l);
      if(d.guides[slug])assert.ok(exists('/gids/'+slug,l));
      for(const path of [...entry.links,...Array.from(entry[l].body.matchAll(/\]\((\/[^)]+)\)/g),m=>m[1])])assert.ok(exists(path,l),slug+' '+l+' '+path);
    }
  }
});
