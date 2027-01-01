import test from 'node:test';
import assert from 'node:assert/strict';
import {readAttribution,carryAttribution,sanitizeAttribution,classifyVisit,isLandingVisit} from '../src/lib/lead-attribution.mjs';
import {normalizeUtm,withNormalizedUtm} from '../src/lib/utm.mjs';
const origin='https://www.vierdaagselogeren.nl';

test('campaign and landing persist across internal links without storage',()=>{
 const first=origin+'/gids/kosten/?utm_source=club_x&utm_medium=referral&utm_campaign=vierdaagse_2027';
 const a=readAttribution(first,'https://club.example/path?secret=private');
 assert.equal(a.entry_path,'/gids/kosten/');
 assert.equal(a.referrer_host,'club.example');
 assert.equal(a.utm_source,'club_x');
 assert.equal(a.utm_medium,'referral');
 assert.equal(a.utm_campaign,'vierdaagse_2027');
 assert.equal(a.first.channel,'utm');
 assert.equal(a.last.source,'club_x');
 const next=carryAttribution(origin+'/campings/',first,a);
 const carried=readAttribution(next,first);
 assert.equal(carried.entry_path,a.entry_path);
 assert.equal(carried.first.source,'club_x');
 assert.equal(carried.last_non_direct.campaign,'vierdaagse_2027');
 assert.equal(carryAttribution('https://outside.example',first,a),null);
 assert.equal(carryAttribution(origin+'/admin/',first,a),null);
});

test('direct return keeps last non-direct and first touch',()=>{
 const first=origin+'/?utm_source=instagram&utm_medium=social&utm_campaign=vierdaagse_2027';
 const start=readAttribution(first,'');
 const later=readAttribution(origin+'/campings/', origin+'/');
 const continued=readAttribution(carryAttribution(origin+'/campings/',first,start), first);
 assert.equal(continued.first.source,'instagram');
 assert.equal(continued.last_non_direct.source,'instagram');
 const freshDirect=readAttribution(origin+'/','');
 assert.equal(freshDirect.first.channel,'direct');
 assert.equal(later.first.landing_page,'/campings/');
});

test('fbclid and gclid count as click channel without storing the raw id',()=>{
 const visit=classifyVisit({href:origin+'/?fbclid=IwAR1234567890',referrer:'https://l.facebook.com/'});
 assert.equal(visit.channel,'click');
 assert.equal(visit.fbclid,'1');
 assert.equal(visit.source,'facebook');
 assert.equal(JSON.stringify(visit).includes('IwAR'),false);
});

test('kerklicht referral and UTM aliases are normalised',()=>{
 const visit=classifyVisit({href:origin+'/',referrer:'https://kerklicht.nl/'});
 assert.equal(visit.source,'kerklicht');
 assert.equal(visit.medium,'referral');
 assert.deepEqual(normalizeUtm({utm_source:'IG',utm_medium:'Social Media',utm_campaign:'Kerklicht_2027'}),{utm_source:'instagram',utm_medium:'social',utm_campaign:'kerklicht_2027'});
 assert.match(withNormalizedUtm('https://kerklicht.nl/?utm_source=VierdaagseLogeren&utm_medium=Referral&utm_campaign=kerklicht_2027&utm_content=homepage_banner'),/utm_source=vierdaagselogeren/);
});

test('invalid input, extra fields, private URL and full referrer are not kept',()=>{
 assert.equal(sanitizeAttribution({entry_path:'/admin/',utm_source:'person@example.com',referrer_host:'https://external.example/a',email:'secret'}),null);
 const cleaned=sanitizeAttribution({entry_path:'/',utm_source:'Instagram',extra:'private'});
 assert.equal(cleaned.utm_source,'instagram');
 assert.equal(cleaned.entry_path,'/');
 assert.equal(cleaned.extra,undefined);
 assert.equal(sanitizeAttribution(null),null);
});

test('landing is the first public hit, not an internal continuation',()=>{
 assert.equal(isLandingVisit(origin+'/?utm_source=club_x',''),true);
 assert.equal(isLandingVisit(origin+'/campings/',origin+'/'),false);
 assert.equal(isLandingVisit(origin+'/campings/?vl_entry=/','https://google.com/'),false);
});
