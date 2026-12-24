import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pinFor, readConfig, TEXT_MAX, TITLE_MAX } from './social-pin.mjs';

const zin = 'Op de site staan partnerlinks naar bol.com en andere winkels. Koop je via zo\'n link, dan krijgen wij een kleine vergoeding. Die speelt geen rol in ons advies.';
const post = (data = {}) => ({
  collection: 'posts',
  id: '20261215-lengte-tabel',
  data: {
    titel: 'Lengtetabel',
    pagina: '/kennis/hockeystick-lengte-tabel',
    onderschrift: `Welke maat stick past bij je kind?\nDe stick komt tot net boven de navel.\nLink in bio.\n${zin}`,
    slides: [{ soort: 'opening', kop: 'Welke *maat* stick past?' }, { soort: 'slot', kop: 'Doe de wijzer', knop: 'Start' }],
    ...data,
  },
});

test('a post becomes a pin: first slide, title, link with utm, partner sentence last', () => {
  const p = pinFor(post(), { board: '123', partnerZin: zin });
  assert.equal(p.ok, true);
  assert.equal(p.board, '123');
  assert.equal(p.pinTitle, 'Welke maat stick past?');
  assert.equal(p.image, 'https://github.com/buursinkhans/jouwhockeystick/releases/download/social-media/20261215-lengte-tabel-1.png');
  assert.equal(p.pinLink, 'https://jouwhockeystick.nl/kennis/hockeystick-lengte-tabel?utm_source=pinterest&utm_medium=social&utm_campaign=20261215-lengte-tabel');
  assert.equal(p.text, `Welke maat stick past bij je kind? De stick komt tot net boven de navel.\n\n${zin}`);
  assert.doesNotMatch(p.text, /link in bio/i);
});

test('own pin text replaces the hook and the caption; link and partner sentence stay', () => {
  const p = pinFor(post({ pin: { titel: 'Welke maat hockeystick past bij mijn kind?', tekst: 'Zoek je lengte op in de tabel.\nLink in bio.' } }), { board: '1', partnerZin: zin });
  assert.equal(p.pinTitle, 'Welke maat hockeystick past bij mijn kind?');
  assert.equal(p.text, `Zoek je lengte op in de tabel.\n\n${zin}`);
  assert.match(p.pinLink, /^https:\/\/jouwhockeystick\.nl\/kennis\/hockeystick-lengte-tabel\?utm_source=pinterest/);
  // A non-string pin field is ignored.
  assert.equal(pinFor(post({ pin: { titel: 5 } }), { board: '1', partnerZin: zin }).pinTitle, 'Welke maat stick past?');
});

test('long texts are clipped on a word, and the partner sentence stays whole', () => {
  const long = 'woord '.repeat(300);
  const p = pinFor(post({ onderschrift: long, slides: [{ soort: 'opening', kop: 'kop '.repeat(60) }] }), { board: '1', partnerZin: zin });
  assert.ok(p.text.length <= TEXT_MAX);
  assert.ok(p.text.endsWith(zin));
  assert.ok(p.pinTitle.length <= TITLE_MAX);
  assert.ok(p.pinTitle.endsWith('…'));
});

test('no pin without a board, for a video, or without a page', () => {
  assert.equal(pinFor(post(), { board: '', partnerZin: zin }).ok, false);
  assert.equal(pinFor({ ...post(), collection: 'videos' }, { board: '1', partnerZin: zin }).ok, false);
  assert.equal(pinFor(post({ pagina: '' }), { board: '1', partnerZin: zin }).ok, false);
  assert.equal(pinFor(post({ pagina: 'https://example.com' }), { board: '1', partnerZin: zin }).ok, false);
});

test('a test run uses the test- image', () => {
  assert.match(pinFor(post(), { board: '1', partnerZin: zin, test: true }).image, /\/test-20261215-lengte-tabel-1\.png$/);
});

test('the site configuration has a Pinterest block and the partner sentence', () => {
  const c = readConfig();
  assert.equal(typeof c.board, 'string');
  assert.ok(c.partnerZin.length > 10);
});
