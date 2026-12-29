import { useEffect } from 'react';
import type { AppView, CourseModule, Lesson } from '../types/course';
import type { LabMode } from '../components/ClusterLabView';
import { clampMetaText, resolveCanonicalUrl } from '../logic/seoManager';

const SITE_NAME = 'Built to Orchestrate';
const CANONICAL_ORIGIN = 'https://built-to-orchestrate.vercel.app';
const REPO_URL = 'https://github.com/trivediayush/built-to-orchestrate';
const AUTHOR_URL = 'https://github.com/trivediayush';

interface UseDocumentMetaOptions {
  view: AppView;
  labMode?: LabMode;
  lesson: Lesson;
  module: CourseModule;
  stepIndex: number;
  pathname: string;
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

function resolveRouteMeta({
  view,
  labMode,
  lesson,
  module,
  pathname,
}: Omit<UseDocumentMetaOptions, 'stepIndex'>) {
  const origin =
    typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin) && !window.location.origin.includes('localhost')
      ? window.location.origin
      : CANONICAL_ORIGIN;
  const ogImage = `${origin.replace(/\/+$/, '')}/og-card.png`;

  if (view === 'learn') {
    const canonicalUrl = resolveCanonicalUrl(origin, `/lesson/${lesson.id}`);
    const title = `${lesson.title} — ${SITE_NAME}`;
    const description = clampMetaText(
      `${lesson.subtitle} Interactive ${lesson.level.toLowerCase()} visual lesson in Module ${module.index}: ${module.title} (${lesson.steps.length} steps, ${lesson.durationMin} min).`,
      160
    );
    return {
      title,
      description,
      canonicalUrl,
      ogImage,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: lesson.title,
        description,
        url: canonicalUrl,
        image: ogImage,
        inLanguage: 'en',
        educationalLevel: lesson.level,
        timeRequired: `PT${Math.max(1, Math.round(lesson.durationMin))}M`,
        isAccessibleForFree: true,
        teaches: lesson.objectives,
        author: { '@type': 'Person', name: 'Ayush Trivedi', url: AUTHOR_URL, sameAs: [AUTHOR_URL, REPO_URL] },
      },
    };
  }

  if (view === 'lab') {
    const labMeta: Record<LabMode, { title: string; description: string; path: string }> = {
      'yaml-trace': {
        title: `YAML Studio — ${SITE_NAME}`,
        description:
          'Edit Kubernetes YAML manifests with bi-directional diagram sync, dry-run validation, and real-time resource diffs.',
        path: '/labs/yaml',
      },
      cluster: {
        title: `Cluster & Terminal — ${SITE_NAME}`,
        description:
          'Run real kubectl commands against an interactive visual 3-node Kubernetes cluster simulator right in your browser.',
        path: '/labs/cluster',
      },
      'load-balancer': {
        title: `Load Balancer Studio — ${SITE_NAME}`,
        description:
          'Simulate L4/L7 traffic routing algorithms, health checks, failover, TLS termination, and live proxy configs.',
        path: '/labs/lb',
      },
      challenges: {
        title: `15 CKA/CKS/SRE Incident Labs — ${SITE_NAME}`,
        description:
          'Debug 15 realistic broken Kubernetes clusters covering probes, OOMKills, RBAC, NetworkPolicies, and PDB drain blocks.',
        path: '/labs/incidents',
      },
    };
    const meta = labMeta[labMode ?? 'yaml-trace'];
    const canonicalUrl = resolveCanonicalUrl(origin, pathname.startsWith('/labs/incidents/') ? pathname : meta.path);
    return {
      title: meta.title,
      description: meta.description,
      canonicalUrl,
      ogImage,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: meta.title,
        description: meta.description,
        url: canonicalUrl,
        inLanguage: 'en',
        learningResourceType: 'Interactive Simulation',
        isAccessibleForFree: true,
        author: { '@type': 'Person', name: 'Ayush Trivedi', url: AUTHOR_URL },
      },
    };
  }

  if (view === 'compare') {
    const canonicalUrl = resolveCanonicalUrl(origin, pathname.startsWith('/compare') ? pathname : '/compare');
    const title = `Compare Docker, Podman, containerd & K8s — ${SITE_NAME}`;
    const description =
      'Compare Docker, Podman, containerd, Kubernetes, K3s, kind, EKS, and AKS side by side across daemon architecture, CNI, storage, and security internals.';
    return { title, description, canonicalUrl, ogImage, jsonLd: null };
  }

  if (view === 'cheatsheets') {
    const canonicalUrl = resolveCanonicalUrl(origin, pathname.startsWith('/runbooks') ? pathname : '/runbooks');
    const title = `SRE Runbooks, Calculators & Cheatsheets — ${SITE_NAME}`;
    const description =
      'Interactive symptom-to-root-cause Kubernetes diagnostic trees, Pod QoS and CIDR calculators, and copy-ready Linux, Docker, and kubectl cheatsheets.';
    return { title, description, canonicalUrl, ogImage, jsonLd: null };
  }

  return {
    title: `${SITE_NAME} — Interactive Visual Linux, Networking & Kubernetes Course`,
    description:
      'Learn Linux internals, networking, Docker, and Kubernetes visually with 70 interactive animated lessons, a live kubectl cluster terminal, load balancer simulator, and 15 CKA/CKS/SRE incident labs. Free & open source by Ayush Trivedi.',
    canonicalUrl: resolveCanonicalUrl(origin, '/'),
    ogImage,
    jsonLd: null,
  };
}

export function useDocumentMeta(options: UseDocumentMetaOptions): void {
  const { view, labMode, lesson, module, pathname } = options;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = resolveRouteMeta({ view, labMode, lesson, module, pathname });

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertLink('canonical', meta.canonicalUrl);

    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', meta.canonicalUrl);
    upsertMeta('property', 'og:image', meta.ogImage);
    upsertMeta('property', 'og:image:alt', meta.title);

    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', meta.ogImage);
    upsertMeta('name', 'twitter:image:alt', meta.title);

    const scriptId = 'bto-dynamic-jsonld';
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!meta.jsonLd) {
      existing?.remove();
      return;
    }
    const script = existing ?? document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(meta.jsonLd);
    if (!existing) document.head.appendChild(script);
  }, [view, labMode, lesson, module, pathname]);
}
