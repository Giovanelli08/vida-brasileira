const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const cabeca = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').split('<style>')[0];
const png = b => { assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('ícone: todo arquivo citado na página e no manifesto existe', () => {
  const refs = [...cabeca.matchAll(/rel="(?:icon|apple-touch-icon|manifest)" href="\/([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(refs, ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'site.webmanifest']);
  for (const f of refs) assert.ok(fs.existsSync(path.join(raiz, f)), f);
  for (const i of JSON.parse(fs.readFileSync(path.join(raiz, 'site.webmanifest'), 'utf8')).icons)
    assert.equal(png(fs.readFileSync(path.join(raiz, i.src))).join('x'), i.sizes);
});

test('ícone: o ICO traz 16, 32 e 48, e o do iPhone tem 180', () => {
  const b = fs.readFileSync(path.join(raiz, 'favicon.ico'));
  assert.equal(b.readUInt16LE(4), 3);
  assert.deepEqual([0, 1, 2].map(i => png(b.subarray(b.readUInt32LE(6 + 16 * i + 12)))[0]), [16, 32, 48]);
  assert.deepEqual(png(fs.readFileSync(path.join(raiz, 'apple-touch-icon.png'))), [180, 180]);
});
