import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPING_CITY_SLUGS, canonicalPagePath, isCampingCityPath, isIndexablePath } from '../src/lib/seo-policy.mjs';
import { campingCityCopy, campingCitySlugs } from '../src/lib/camping-city-copy.ts';
import { canonicalInternalHref } from '../src/i18n/utils.ts';

test('canonical paths always use a trailing slash', () => {
  assert.equal(canonicalPagePath('/'), '/');
  assert.equal(canonicalPagePath('/campings'), '/campings/');
  assert.equal(canonicalPagePath('/campings/'), '/campings/');
  assert.equal(canonicalPagePath('/en/campings/nijmegen'), '/en/campings/nijmegen/');
  assert.equal(canonicalPagePath('/hotels-bb///'), '/hotels-bb/');
});

test('city camping pages are indexable while filters and unverified listings stay excluded', () => {
  assert.equal(isIndexablePath('/campings/'), true);
  assert.equal(isIndexablePath('/campings/nijmegen'), true);
  assert.equal(isIndexablePath('/en/campings/nijmegen/'), true);
  assert.equal(isCampingCityPath('/de/campings/groesbeek/'), true);
  assert.equal(isIndexablePath('/campings/goedkoop/'), false);
  assert.equal(isIndexablePath('/campings/hatertse-weide-nijmegen/'), false);
  assert.equal(isIndexablePath('/verblijf-aanbieden/'), true);
  assert.equal(isIndexablePath('/verblijf-zoeken/'), false);
  assert.equal(isIndexablePath('/camping/'), false);
});

test('internal href helper adds a trailing slash without touching files or the homepage', () => {
  assert.equal(canonicalInternalHref('/campings'), '/campings/');
  assert.equal(canonicalInternalHref('/en/hotels-bb'), '/en/hotels-bb/');
  assert.equal(canonicalInternalHref('/verblijf-aanbieden?type=private'), '/verblijf-aanbieden/?type=private');
  assert.equal(canonicalInternalHref('/'), '/');
  assert.equal(canonicalInternalHref('/site.webmanifest'), '/site.webmanifest');
});

test('every indexable camping city has localized copy', () => {
  assert.deepEqual([...campingCitySlugs()].sort(), [...CAMPING_CITY_SLUGS].sort());
  for (const slug of CAMPING_CITY_SLUGS) {
    for (const locale of ['nl', 'en', 'de']) {
      const copy = campingCityCopy(slug, locale);
      assert.ok(copy?.title && copy.description && copy.heading && copy.intro, slug + ' ' + locale);
      assert.ok(copy.sections.length >= 2, slug + ' ' + locale + ' needs unique sections');
    }
  }
});
