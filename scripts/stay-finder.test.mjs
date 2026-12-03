import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../src/data/stay-finder.json',import.meta.url),'utf8'));
const expected=['camping','camper','hotel','bb','private','group','other'];
for(const locale of ['nl','en','de']){
 test('complete stay finder and guide targets: '+locale,()=>{
  const d=data[locale];assert.deepEqual(Object.keys(d.options).sort(),[...expected].sort());
  for(const opt of Object.values(d.options)){
   assert.equal(opt.tips.length,3);assert.ok(opt.result.length>10);
   for(const tip of opt.tips)assert.ok(tip[0]&&tip[1].length>15);
   for(const path of opt.links){assert.ok(d.linkLabels[path]);const p='../src/pages/'+(locale==='nl'?'':locale+'/')+path.slice(1);assert.ok(existsSync(new URL(p+'.astro',import.meta.url))||existsSync(new URL(p+'/index.astro',import.meta.url))||(path.startsWith('/gebied/')&&existsSync(new URL('../src/pages/'+(locale==='nl'?'':locale+'/')+'gebied/[plaats].astro',import.meta.url))));}
  }
 });
}
