import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_LESSONS, COURSE_MODULES } from '../data/courseCatalog.ts';
import { buildPageSeo, clampMetaText, resolveCanonicalUrl } from './seoManager.ts';

test('clampMetaText preserves word boundaries and enforces max length', () => {
  const longText =
    'Master Linux kernel protection rings, namespaces, cgroups, Docker, Podman, containerd, Kubernetes CKA and CKS production security internals.';
  const clamped = clampMetaText(longText, 90);
  assert.ok(clamped.length <= 90);
  assert.ok(clamped.endsWith('…'));
  assert.equal(clampMetaText('Short title', 60), 'Short title');
});

test('resolveCanonicalUrl produces clean origin + path without double slashes', () => {
  assert.equal(
    resolveCanonicalUrl('https://built-to-orchestrate.vercel.app/', '/'),
    'https://built-to-orchestrate.vercel.app/'
  );
  assert.equal(
    resolveCanonicalUrl('https://built-to-orchestrate.dev', 'learn'),
    'https://built-to-orchestrate.dev/learn'
  );
});

test('buildPageSeo generates concise SEO metadata and LearningResource JSON-LD for learn view', () => {
  const lesson = ALL_LESSONS[0];
  const mod = COURSE_MODULES.find((m) => m.id === lesson.moduleId) ?? COURSE_MODULES[0];
  const seo = buildPageSeo({
    view: 'learn',
    lesson,
    module: mod,
    stepIndex: 2,
    origin: 'https://built-to-orchestrate.vercel.app',
    pathname: '/',
  });

  assert.ok(seo.title.includes('Built to Orchestrate'));
  assert.ok(seo.title.length <= 68);
  assert.ok(seo.description.length >= 80 && seo.description.length <= 160);
  assert.equal(seo.canonicalUrl, 'https://built-to-orchestrate.vercel.app/');
  assert.equal(seo.ogImageUrl, 'https://built-to-orchestrate.vercel.app/og-card.png');
  assert.equal(seo.jsonLd['@type'], 'LearningResource');
  assert.equal(seo.jsonLd.isAccessibleForFree, true);
  assert.ok(Array.isArray(seo.jsonLd.teaches) && seo.jsonLd.teaches.length > 0);
});

test('buildPageSeo produces tailored metadata for compare, lab, and cheatsheets views', () => {
  const lesson = ALL_LESSONS[0];
  const mod = COURSE_MODULES[0];

  for (const view of ['explore', 'compare', 'lab', 'cheatsheets'] as const) {
    const seo = buildPageSeo({
      view,
      lesson,
      module: mod,
      stepIndex: 0,
      origin: 'https://built-to-orchestrate.vercel.app',
      pathname: '/',
    });
    assert.ok(seo.title.includes('Built to Orchestrate'));
    assert.ok(seo.description.length >= 100 && seo.description.length <= 170);
    assert.equal(seo.ogUrl, 'https://built-to-orchestrate.vercel.app/');
  }
});
