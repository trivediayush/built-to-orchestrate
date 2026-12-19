import type { AppView, CourseModule, Lesson } from '../types/course';

export interface PageSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogUrl: string;
  ogImageUrl: string;
  jsonLd: Record<string, unknown>;
}

export interface BuildPageSeoInput {
  view: AppView;
  lesson: Lesson;
  module: CourseModule;
  stepIndex: number;
  origin: string;
  pathname: string;
}

const BRAND_NAME = 'Built to Orchestrate';
const SITE_SAME_AS = ['https://github.com/trivediayush/built-to-orchestrate'];
const SUPPORTED_LANGUAGES = ['en', 'hi', 'es'];
const AUTHOR_OBJECT = {
  '@type': 'Person',
  name: 'Ayush Trivedi',
  url: 'https://github.com/trivediayush',
};

export function clampMetaText(text: string, maxLen: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, Math.max(1, maxLen - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > maxLen * 0.65 ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[.,;:!?—&/+( -]+$/, '').trim()}…`;
}

export function resolveCanonicalUrl(origin: string, pathname: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${cleanOrigin}${cleanPath}`;
}

export function buildPageSeo({
  view,
  lesson,
  module,
  stepIndex,
  origin,
  pathname,
}: BuildPageSeoInput): PageSeoMetadata {
  const canonicalUrl = resolveCanonicalUrl(origin, pathname);
  const ogImageUrl = /^https?:\/\//i.test(origin)
    ? `${origin.replace(/\/+$/, '')}/og-card.png`
    : '/og-card.png';

  if (view === 'explore') {
    const title = `${BRAND_NAME} — Visual Linux, Docker & K8s Guide`;
    const description =
      'Master Linux, networking, Docker, and Kubernetes (CKA & CKS) with 65 visual lessons, live cluster labs, YAML diffs, and English, Hindi & Spanish support.';
    return {
      title,
      description,
      canonicalUrl,
      ogUrl: canonicalUrl,
      ogImageUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: BRAND_NAME,
        alternateName: title,
        description,
        url: canonicalUrl,
        inLanguage: SUPPORTED_LANGUAGES,
        sameAs: SITE_SAME_AS,
        author: AUTHOR_OBJECT,
      },
    };
  }

  if (view === 'compare') {
    const title = `Compare Docker, Podman, containerd & K8s | ${BRAND_NAME}`;
    const description =
      'Compare Docker, Podman, containerd, Kubernetes, K3s, kind, EKS, and AKS side by side across daemon, CNI, storage, and security internals.';
    return {
      title,
      description,
      canonicalUrl,
      ogUrl: canonicalUrl,
      ogImageUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        description,
        url: canonicalUrl,
        inLanguage: SUPPORTED_LANGUAGES,
        isPartOf: { '@type': 'WebSite', name: BRAND_NAME, url: canonicalUrl },
        author: AUTHOR_OBJECT,
      },
    };
  }

  if (view === 'lab') {
    const title = `Live K8s Cluster, YAML & Challenge Labs | ${BRAND_NAME}`;
    const description =
      'Practice zero-downtime rolling updates, 19 Kubernetes YAML templates with diffs, CKA/CKS fix-the-cluster challenges, and L4/L7 load balancing live.';
    return {
      title,
      description,
      canonicalUrl,
      ogUrl: canonicalUrl,
      ogImageUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: title,
        description,
        url: canonicalUrl,
        inLanguage: SUPPORTED_LANGUAGES,
        learningResourceType: 'Interactive Simulation',
        educationalLevel: 'Beginner to Advanced',
        isAccessibleForFree: true,
        author: AUTHOR_OBJECT,
      },
    };
  }

  if (view === 'cheatsheets') {
    const title = `Linux, Docker, kubectl & CKA/CKS Cheatsheets | ${BRAND_NAME}`;
    const description =
      'Copy-ready Linux diagnostics, networking, Docker, Podman, kubectl, CKA, and CKS security commands plus interactive scenario quizzes.';
    return {
      title,
      description,
      canonicalUrl,
      ogUrl: canonicalUrl,
      ogImageUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: title,
        description,
        url: canonicalUrl,
        inLanguage: SUPPORTED_LANGUAGES,
        learningResourceType: 'Reference Guide',
        educationalLevel: 'Beginner to Advanced',
        isAccessibleForFree: true,
        author: AUTHOR_OBJECT,
      },
    };
  }

  const clampedStep = Math.max(0, Math.min(stepIndex, lesson.steps.length - 1));
  const rawTitle = `${lesson.title} | ${BRAND_NAME}`;
  const title =
    rawTitle.length <= 66
      ? rawTitle
      : `${clampMetaText(lesson.title, 44)} | ${BRAND_NAME}`;

  const rawDesc = `${lesson.subtitle} Interactive ${lesson.level.toLowerCase()} visual lesson in ${module.sectionLabel} (${lesson.steps.length} steps, ${lesson.durationMin} min).`;
  const description = clampMetaText(rawDesc, 158);

  return {
    title,
    description,
    canonicalUrl,
    ogUrl: canonicalUrl,
    ogImageUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: lesson.title,
      headline: `${lesson.title} (Step ${clampedStep + 1} of ${lesson.steps.length})`,
      description,
      url: canonicalUrl,
      image: ogImageUrl,
      inLanguage: SUPPORTED_LANGUAGES,
      learningResourceType: 'Interactive Visual Lesson',
      educationalLevel: lesson.level,
      timeRequired: `PT${Math.max(1, Math.round(lesson.durationMin))}M`,
      teaches: lesson.objectives,
      isAccessibleForFree: true,
      author: AUTHOR_OBJECT,
      isPartOf: {
        '@type': 'Course',
        name: `${BRAND_NAME} — ${module.title}`,
        description: `${module.sectionLabel} module covering ${module.title} (${module.lessonIds.length} visual lessons).`,
        url: origin ? `${origin.replace(/\/+$/, '')}/` : '/',
      },
    },
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyPageSeo(seo: PageSeoMetadata): void {
  if (typeof document === 'undefined') return;

  document.title = seo.title;
  upsertMeta('name', 'description', seo.description);
  upsertLink('canonical', seo.canonicalUrl);

  upsertMeta('property', 'og:site_name', BRAND_NAME);
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:url', seo.ogUrl);
  upsertMeta('property', 'og:image', seo.ogImageUrl);
  upsertMeta('property', 'og:image:alt', seo.title);

  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', seo.ogImageUrl);
  upsertMeta('name', 'twitter:image:alt', seo.title);

  const scriptId = 'bto-dynamic-jsonld';
  const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (seo.jsonLd['@type'] === 'WebSite') {
    if (existing) existing.remove();
    return;
  }
  let script = existing;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(seo.jsonLd);
}
