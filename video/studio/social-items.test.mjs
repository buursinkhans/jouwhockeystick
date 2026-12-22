import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeItem, fileNames, loadImageRegister, releaseUrl, sha256, uploadAction, videoFormats } from './social-items.mjs';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
const post = {
  kind: 'post',
  id: '20261112-zaalstick-kiezen',
  titel: 'Zaalstick kiezen',
  slides: [
    { soort: 'opening', kop: 'Welke zaalstick?' },
    { soort: 'lijst', kop: 'Let op', punten: ['Lengte', 'Gewicht'] },
    { soort: 'slot', kop: 'Doe de check', knop: 'Naar de site' },
  ],
};
const video = { kind: 'video', id: '20261113-bow', scenes: [{ soort: 'opening', kop: 'Low of mid?' }, { soort: 'slot', kop: 'Kies' }], kanalen: { youtube: 'overslaan' } };

test('decodeItem accepts a post and a video', () => {
  assert.equal(decodeItem(b64(post)).id, post.id);
  assert.equal(decodeItem(b64(video)).kind, 'video');
});

test('decodeItem refuses bad input with a Dutch message', () => {
  assert.throws(() => decodeItem(''), /Geen item/);
  assert.throws(() => decodeItem('%%%'), /geen geldige JSON|klopt niet/);
  assert.throws(() => decodeItem(b64({ ...post, id: '../etc/passwd' })), /id/);
  assert.throws(() => decodeItem(b64({ ...post, slides: [] })), /slides/);
  assert.throws(() => decodeItem(b64({ ...post, slides: [{ soort: 'raar' }] })), /slides\.0\.soort/);
  assert.throws(() => decodeItem(b64({ ...post, slides: [{ soort: 'tekst', script: '<script>' }] })), /klopt niet/);
  assert.throws(() => decodeItem(b64({ kind: 'reel', id: 'x' })), /klopt niet/);
  assert.throws(() => decodeItem('a'.repeat(60_001)), /te groot/);
});

test('file names of a post: one PNG per slide, in order', () => {
  assert.deepEqual(fileNames(post).map((f) => f.name), [
    '20261112-zaalstick-kiezen-1.png',
    '20261112-zaalstick-kiezen-2.png',
    '20261112-zaalstick-kiezen-3.png',
  ]);
  assert.equal(fileNames(post, { test: true })[0].name, 'test-20261112-zaalstick-kiezen-1.png');
});

test('file names of a video follow its channels', () => {
  assert.deepEqual(videoFormats(video), ['reel', 'short']);
  assert.deepEqual(fileNames(video).map((f) => f.name), [
    '20261113-bow-reel.mp4',
    '20261113-bow-reel-cover.png',
    '20261113-bow-short.mp4',
    '20261113-bow-short-cover.png',
  ]);
  assert.deepEqual(videoFormats({ ...video, kanalen: {} }), ['reel', 'short', 'uitleg']);
  assert.equal(fileNames({ ...video, kanalen: {} }).at(-2).name, '20261113-bow-youtube.mp4');
  assert.deepEqual(videoFormats({ ...video, kanalen: { reels: 'overslaan', shorts: 'overslaan', youtube: 'overslaan' } }), ['short']);
});

test('the url is fixed before the upload', () => {
  assert.equal(releaseUrl('20261112-zaalstick-kiezen-1.png'), 'https://github.com/buursinkhans/jouwhockeystick/releases/download/social-media/20261112-zaalstick-kiezen-1.png');
});

test('uploadAction: same content is skipped, other content replaced, new uploaded', () => {
  const sha = sha256(Buffer.from('png'));
  const assets = [{ id: 7, name: 'a-1.png', digest: `sha256:${sha}` }, { id: 8, name: 'a-2.png', digest: 'sha256:other' }, { id: 9, name: 'a-3.png', digest: null }];
  assert.deepEqual(uploadAction('a-1.png', sha, assets), { kind: 'skip' });
  assert.deepEqual(uploadAction('a-2.png', sha, assets), { kind: 'replace', assetId: 8 });
  assert.deepEqual(uploadAction('a-3.png', sha, assets), { kind: 'replace', assetId: 9 });
  assert.deepEqual(uploadAction('a-4.png', sha, assets), { kind: 'upload' });
});

test('running twice gives the same decision: nothing is added twice', () => {
  const sha = sha256(Buffer.from('png'));
  const first = uploadAction('b-1.png', sha, []);
  assert.equal(first.kind, 'upload');
  // After the upload GitHub lists the asset with its digest; the second run skips it.
  assert.deepEqual(uploadAction('b-1.png', sha, [{ id: 1, name: 'b-1.png', digest: `sha256:${sha}` }]), { kind: 'skip' });
});

test('decodeItem accepts every scene kind that videoart.js can draw (bow included)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./videoart.js', import.meta.url), 'utf8');
  const match = src.match(/const SCENES = \{([^}]*)\}/);
  assert.ok(match, 'SCENES map not found in videoart.js');
  const kinds = [...match[1].matchAll(/(\w+):/g)].map((m) => m[1]);
  assert.ok(kinds.includes('bow'));
  for (const soort of kinds) {
    const scene = soort === 'foto' ? { soort, beelden: [{ src: 'https://example.org/a.jpg' }] } : { soort };
    const item = { kind: 'video', id: '20270106-scene-kind', scenes: [scene], kanalen: { youtube: 'overslaan' } };
    assert.doesNotThrow(() => decodeItem(Buffer.from(JSON.stringify(item)).toString('base64'), { register: { versie: 1, beelden: [{ src: 'https://example.org/a.jpg', bron: 'Eigen foto', toestemming: 'eigen opname van de eigenaar', bewijs: 'docs/rechten/a.md', vastgelegd: '2026-12-22' }] }, exists: () => true }), soort);
  }
});

test('a photo is only allowed when it is in the register of released images, with its proof file', () => {
  const enc = (scene) => Buffer.from(JSON.stringify({ kind: 'video', id: '20270110-foto-proef', scenes: [scene], kanalen: { youtube: 'overslaan' } })).toString('base64');
  const src = 'https://example.org/stick.jpg';
  const foto = { soort: 'foto', beelden: [{ src, label: 'Eigen foto', rechten: { bron: 'Eigen foto', toestemming: 'eigen opname, 2026-12-22' } }] };
  const entry = { src, bron: 'Eigen foto', toestemming: 'Eigen opname van de eigenaar, 22 december 2026', bewijs: 'docs/rechten/stick-eigen-foto.md', vastgelegd: '2026-12-22' };
  const register = (beelden) => ({ register: { versie: 1, beelden }, exists: () => true });

  // A filled-in permission field in the item proves nothing: the register decides.
  assert.throws(() => decodeItem(enc(foto), register([])), /register van vrijgegeven beelden/);
  assert.throws(() => decodeItem(enc(foto)), /register van vrijgegeven beelden/); // the real register is empty
  assert.throws(() => decodeItem(enc({ soort: 'foto', beelden: [{ src }] }), register([{ ...entry, src: 'https://example.org/andere.jpg' }])), /register van vrijgegeven beelden/);
  // Registered, but the proof file is missing.
  assert.throws(() => decodeItem(enc(foto), { register: { versie: 1, beelden: [entry] }, exists: () => false }), /bewijsstuk .* bestaat niet/);
  // Registered with proof, and the structure is right.
  assert.doesNotThrow(() => decodeItem(enc(foto), register([entry])));
  assert.doesNotThrow(() => decodeItem(enc({ soort: 'foto', beelden: [{ src }] }), register([entry]))); // no rechten field needed
  assert.throws(() => decodeItem(enc({ soort: 'foto', beelden: [{ src: 'http://example.org/a.jpg' }] }), register([])), /https/);
  assert.throws(() => decodeItem(enc({ soort: 'foto', beelden: [] }), register([entry])), /een of twee beelden/);
});

test('the register file in the repository is valid and has no released images yet', () => {
  const reg = loadImageRegister();
  assert.equal(reg.versie, 1);
  assert.deepEqual(reg.beelden, []);
  assert.throws(() => loadImageRegister(new URL('data:application/json,{"versie":1,"beelden":[{"src":"https://a.nl/x.jpg","bron":"Eigen","toestemming":"kort","bewijs":"elders/x.md","vastgelegd":"2026-12-22"}]}')), /./);
});

test('a stick scene needs no photo rights: it is our own drawing', () => {
  const item = { kind: 'video', id: '20270110-stick-proef', scenes: [{ soort: 'stick', kop: 'Mid bow of low bow?', sticks: [{ profiel: 'midbow' }, { profiel: 'lowbow' }] }], kanalen: { youtube: 'overslaan' } };
  assert.doesNotThrow(() => decodeItem(Buffer.from(JSON.stringify(item)).toString('base64')));
});
