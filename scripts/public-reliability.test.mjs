import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const path=p=>new URL('../'+p,import.meta.url);
const read=p=>readFileSync(path(p),'utf8');
const readJson=p=>JSON.parse(read(p));
const locales=['nl','en','de'];
test('no demo provider records in active source data',()=>{
 assert.match(read('src/data/providers.ts'),/export const providers:\s*Provider\[\]\s*=\s*\[\]/);
 for(const [file,key] of [['campings','campings'],['hotels','hotels'],['locations','locations'],['blarenzorg','blarenzorg']])assert.deepEqual(readJson('src/data/'+file+'.json')[key],[]);
 for(const l of locales){const pre=l==='nl'?'':l+'/';assert.ok(!existsSync(path('src/pages/'+pre+'campings/[...path].astro')));assert.doesNotMatch(read('src/pages/'+pre+'gids/internationale-lopers.astro'),/afstandKm|gebieden\.json|47\.000|77 landen/);}
});
test('public source records have traceable provider evidence and no inventory assertions',()=>{
 const rows=readJson('src/data/verified-stay-sources.json');
 assert.ok(rows.length>0);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 for(const row of rows){const url=new URL(row.url);assert.equal(url.protocol,'https:');assert.ok(!/voorbeeld|example\.com|vierdaagselogeren\.nl/.test(url.hostname));assert.equal(row.season,2027);assert.equal(row.availability,'unknown');assert.match(row.checkedOn,/^\d{4}-\d{2}-\d{2}$/);assert.ok(['conditional','interest-list','provider-information'].includes(row.status));assert.equal(row.related,row.id==='buitengast');for(const l of locales)assert.ok(row[l].length>25);assert.ok(!('price' in row)&&!('availableUnits' in row)&&!('rating' in row));}
 assert.equal(rows.find(r=>r.id==='klein-amerika').town,'Groesbeek');
 assert.equal(rows.find(r=>r.id==='astrantia').status,'conditional');
 assert.equal(rows.find(r=>r.id==='wake-n-walk').status,'interest-list');
});
test('retired public listing paths redirect to current guides',()=>{
 const redirects=readJson('vercel.json').redirects;
 for(const l of locales){const prefix=l==='nl'?'':'/'+l;assert.ok(redirects.some(r=>r.source===prefix+'/campings/:legacy'&&r.destination===prefix+'/campings'&&r.permanent===true));}
});
test('cost and transport guides do not advertise fictitious quotes or timings',()=>{
 const d=readJson('src/data/authority.json');
 for(const l of locales){assert.doesNotMatch(d.guides.kosten[l].body,/€\s*\d|Fictief rekenvoorbeeld|Fictional example|Fiktives Beispiel/);assert.doesNotMatch(d.guides.bereikbaarheid[l].body,/Rekenvoorbeeld, geen dienstregeling|Illustrative example, not a timetable|Rechenbeispiel, kein Fahrplan/);}
 assert.match(read('src/components/HomeView.astro'),/Geen live beschikbaarheid/);
});

test('retired CMS collections cannot recreate demo listings',()=>{
 assert.ok(!existsSync(path('src/data/gebieden.json')));
 for(const config of ['public/admin/config.yml','config.yml'])assert.doesNotMatch(read(config),/folder: "src\/data\/gebieden"|file: "src\/data\/(?:campings|hotels|locations|blarenzorg)\.json"/);
 for(const name of ['submit-alert','submit-lead','submit-location','track'])assert.match(read('api/'+name+'.ts'),/status:410/);
});
