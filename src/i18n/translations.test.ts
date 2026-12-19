import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSE_MODULES } from '../data/courseCatalog';
import i18n, { normalizeLanguage, SUPPORTED_LANGUAGES } from './i18n';
import { MODULE_ANALOGY, UI_TEXT } from './translations';

test('supported languages include English (default), Hindi, and Spanish', () => {
  assert.deepEqual(
    SUPPORTED_LANGUAGES.map((l) => l.code),
    ['en', 'hi', 'es']
  );
  assert.equal(normalizeLanguage('es-MX'), 'es');
  assert.equal(normalizeLanguage('hi-IN'), 'hi');
  assert.equal(normalizeLanguage('de-DE'), 'en');
});

test('every course module has English analogy source text for live translation', () => {
  for (const mod of COURSE_MODULES) {
    assert.ok(MODULE_ANALOGY[mod.id]?.en, `Missing English analogy for module ${mod.id}`);
  }
});

test('i18next switches active language cleanly across en, hi, and es', async () => {
  await i18n.changeLanguage('hi');
  assert.equal(i18n.language, 'hi');
  await i18n.changeLanguage('es');
  assert.equal(i18n.language, 'es');
  await i18n.changeLanguage('en');
  assert.equal(i18n.language, 'en');
  assert.equal(UI_TEXT.topBar.switchLangAria.en, 'Switch language');
});
