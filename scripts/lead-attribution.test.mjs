import test from 'node:test';
import assert from 'node:assert/strict';
import {readAttribution,carryAttribution,sanitizeAttribution} from '../src/lib/lead-attribution.mjs';
const origin='https://www.vierdaagselogeren.nl';
test('campaign and landing persist across internal links without storage',()=>{
 const first=origin+'/gids/kosten/?utm_source=club_x&utm_medium=referral&utm_campaign=vierdaagse_2027';
 const a=readAttribution(first,'https://club.example/path?secret=private');
 assert.deepEqual(a,{entry_path:'/gids/kosten/',referrer_host:'club.example',utm_source:'club_x',utm_medium:'referral',utm_campaign:'vierdaagse_2027'});
 const next=carryAttribution(origin+'/campings/',first,a);
 assert.deepEqual(readAttribution(next,first),a);
 assert.equal(carryAttribution('https://outside.example',first,a),null);
 assert.equal(carryAttribution(origin+'/admin/',first,a),null);
});
test('invalid input, extra fields, private URL and full referrer are not kept',()=>{
 assert.equal(sanitizeAttribution({entry_path:'/admin/',utm_source:'person@example.com',referrer_host:'https://external.example/a',email:'secret'}),null);
 assert.deepEqual(sanitizeAttribution({entry_path:'/',utm_source:'Instagram',extra:'private'}),{entry_path:'/',utm_source:'instagram'});
 assert.equal(sanitizeAttribution(null),null);
});
