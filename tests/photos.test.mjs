import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, freeLicense } from '../scripts/fetch-photos.mjs';
const fake = lic => async u => ({ ok: true, json: async () => u.includes('en.wikipedia') ? { query: { pages: [{ pageimage: 'Auto.jpg' }] } } : { query: { pages: [{ title: 'File:Auto.jpg', imageinfo: [{ mime: 'image/jpeg', thumburl: 'https://upload.wikimedia.org/x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Auto.jpg', extmetadata: { LicenseShortName: { value: lic }, LicenseUrl: { value: 'http://creativecommons.org/licenses/by-sa/4.0' }, Artist: { value: '<a href="x">Mario</a>' } } }] }] } } });
test('foto: autore e licenza', async () => { const r = await resolve('k', 'Voce', '', 960, fake('CC BY-SA 4.0')); assert.equal(r.meta.author, 'Mario'); assert.equal(r.meta.src, 'img/foto/k.jpg'); assert.match(r.meta.licenseUrl, /^https/); });
test('foto: licenze non libere scartate', async () => { await assert.rejects(resolve('k', 'Voce', '', 960, fake('CC BY-NC 2.0'))); assert.ok(freeLicense('CC BY 2.0') && freeLicense('CC0') && freeLicense('Public domain') && !freeLicense('Fair use')); });
