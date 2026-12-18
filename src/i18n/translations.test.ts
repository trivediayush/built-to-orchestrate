import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_LESSONS, COURSE_MODULES } from '../data/courseCatalog.ts';
import {
  LESSON_HI,
  MODULE_ANALOGY,
  MODULE_HI,
  translateTechnicalTextToHi,
} from './translations.ts';

test('every course module has a Hindi title and everyday analogy in both languages', () => {
  for (const mod of COURSE_MODULES) {
    assert.ok(MODULE_HI[mod.id], `Missing Hindi title for module ${mod.id}`);
    const analogy = MODULE_ANALOGY[mod.id];
    assert.ok(analogy?.en && analogy?.hi, `Missing bilingual analogy for module ${mod.id}`);
  }
});

test('every one of the 65 lessons has a Hindi title and subtitle', () => {
  for (const lesson of ALL_LESSONS) {
    const hi = LESSON_HI[lesson.id];
    assert.ok(hi?.title && hi?.subtitle, `Missing Hindi translation for lesson ${lesson.id}`);
  }
});

test('translateTechnicalTextToHi preserves inline code spans intact while localizing prose', () => {
  const input = 'When you run `kubectl apply -f app.yaml`, the Control Plane stores state in `etcd`.';
  const result = translateTechnicalTextToHi(input);
  assert.ok(result.includes('`kubectl apply -f app.yaml`'));
  assert.ok(result.includes('`etcd`'));
  assert.ok(result.includes('जब आप चलाते हैं'));
  assert.ok(result.includes('कंट्रोल प्लेन'));
});
