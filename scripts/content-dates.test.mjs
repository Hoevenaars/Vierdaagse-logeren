import test from 'node:test';
import assert from 'node:assert/strict';
import { contentUpdatedOn, formatLongDate, updatedLabel, stayJumpLabel } from '../src/lib/content-dates.mjs';

test('dated information pages use git-backed last-updated dates', () => {
  assert.equal(contentUpdatedOn('/gids/kosten/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/en/gids/kosten/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/de/gids/kosten/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/hotels-bb/'), '2026-12-24');
  assert.equal(contentUpdatedOn('/en/hotels-bb/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/de/hotels-bb/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/particuliere-verhuur/'), '2026-12-24');
  assert.equal(contentUpdatedOn('/en/particuliere-verhuur/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/gids/overnachten/'), '2026-12-24');
  assert.equal(contentUpdatedOn('/en/gids/overnachten/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/faq/'), '2026-12-24');
  assert.equal(contentUpdatedOn('/de/faq/'), '2026-12-03');
  assert.equal(contentUpdatedOn('/campings/'), '2026-12-24');
  assert.equal(contentUpdatedOn('/campings/nijmegen/'), '2026-12-24');
  assert.equal(contentUpdatedOn('/campings/lent/'), '2026-12-20');
  assert.equal(contentUpdatedOn('/'), '2026-12-20');
  assert.equal(contentUpdatedOn('/verblijf-aanbieden/'), '2026-12-20');
  assert.equal(contentUpdatedOn('/gids/internationale-lopers/'), '2026-08-16');
  assert.equal(contentUpdatedOn('/gebied/nijmegen-centrum/'), '2026-12-03');
});

test('pages without a verified review date stay undated', () => {
  assert.equal(contentUpdatedOn('/contact/'), null);
  assert.equal(contentUpdatedOn('/over-ons/'), null);
  assert.equal(contentUpdatedOn('/privacy/'), null);
  assert.equal(contentUpdatedOn('/en/privacy/'), null);
  assert.equal(contentUpdatedOn('/campings/hatertse-weide-nijmegen/'), null);
});

test('visible labels keep the existing locale date style', () => {
  assert.equal(formatLongDate('2026-12-03', 'nl'), '3 december 2026');
  assert.equal(formatLongDate('2026-12-24', 'en'), '24 December 2026');
  assert.equal(formatLongDate('2026-08-16', 'de'), '16. August 2026');
  assert.equal(updatedLabel('2026-12-03', 'nl'), 'Laatst bijgewerkt op 3 december 2026');
  assert.equal(stayJumpLabel('nl'), 'Slaapplek laten zoeken');
  assert.equal(stayJumpLabel('en'), 'Ask us to find a stay');
  assert.equal(stayJumpLabel('de'), 'Schlafplatz suchen lassen');
});
