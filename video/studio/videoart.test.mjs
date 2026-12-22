// Tests of the photo helpers in videoart.js: no stretching of a photo, and a failed download never passes.
// videoart.js is a browser file; it is loaded here with the few browser objects it touches at start-up stubbed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { assertRegisteredImages } from './render.mjs';

function load(imageBehaviour = 'ok') {
  class FakeImage {
    set src(v) { this._src = v; setTimeout(() => (imageBehaviour === 'ok' ? ((this.naturalWidth = 1600), (this.naturalHeight = 1000), this.onload && this.onload()) : this.onerror && this.onerror()), 0); }
  }
  const win = {};
  const sandbox = {
    window: win,
    document: { fonts: { load: async () => {} }, createElement: () => ({ getContext: () => ({}) }) },
    Path2D: class {},
    Image: FakeImage,
    setTimeout,
    console,
    navigator: {},
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(readFileSync(new URL('./videoart.js', import.meta.url), 'utf8'), sandbox);
  return win.VideoArt;
}

test('cropRect never stretches: the source rectangle has the proportions of the target, inside the image', () => {
  const { cropRect } = load();
  const natW = 1600, natH = 1000;
  for (const [w, h] of [[830, 438], [830, 1500], [830, 400], [400, 830], [1000, 1000], [1920, 300], [300, 1920]]) {
    for (const cam of [{ x: 0, y: 0, w: 1 }, { x: 0.3, y: 0.2, w: 0.5 }, { x: 0.9, y: 0.9, w: 0.2 }, { x: -1, y: 5, w: 0.05 }, { x: 0, y: 0, w: 9 }, {}]) {
      const r = cropRect(natW, natH, w, h, cam);
      assert.ok(Math.abs(r.sw / r.sh - w / h) < 1e-9, `${w}x${h} ${JSON.stringify(cam)}: ratio ${r.sw / r.sh}`);
      assert.ok(r.sx >= 0 && r.sy >= 0 && r.sx + r.sw <= natW + 1e-9 && r.sy + r.sh <= natH + 1e-9, `${w}x${h} ${JSON.stringify(cam)}: inside the image`);
    }
  }
});

test('cropRect: a tall target on a wide image used to run past the image; it is scaled down instead of squeezed', () => {
  const { cropRect } = load();
  const r = cropRect(1600, 1000, 830, 1500, { x: 0, y: 0, w: 1 });
  assert.equal(r.sh, 1000);
  assert.ok(Math.abs(r.sw - 1000 * (830 / 1500)) < 1e-9);
});

test('a photo that did not download is reported as missing, so a render stops', async () => {
  const video = { scenes: [{ soort: 'foto', beelden: [{ src: 'https://example.org/a.jpg', rechten: { bron: 'Eigen foto' } }] }] };
  const failing = load('error');
  await failing.preload(video);
  assert.deepEqual(failing.missingImages(video), ['https://example.org/a.jpg']);
  const working = load('ok');
  assert.deepEqual(working.missingImages(video), ['https://example.org/a.jpg']); // not loaded yet
  await working.preload(video);
  assert.deepEqual(working.missingImages(video), []);
  // No source line in the item: also missing, never drawn.
  assert.deepEqual(working.missingImages({ scenes: [{ soort: 'foto', beelden: [{ src: 'https://example.org/a.jpg' }] }] }), ['https://example.org/a.jpg']);
});

test('the render refuses a photo that is not in the register', () => {
  const video = { scenes: [{ soort: 'foto', beelden: [{ src: 'https://example.org/a.jpg' }] }] };
  assert.throws(() => assertRegisteredImages(video), /register van vrijgegeven beelden/);
  assert.doesNotThrow(() => assertRegisteredImages({ scenes: [{ soort: 'tekst' }] }));
});
