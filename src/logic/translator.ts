export type SupportedLang = 'en' | 'hi' | 'es';
export type TargetLang = 'hi' | 'es';

export const TRANSLATABLE_LANGS: readonly TargetLang[] = ['hi', 'es'];

export const SUPPORTED_LANGUAGES: Array<{
  code: SupportedLang;
  nativeLabel: string;
  shortLabel: string;
}> = [
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN' },
  { code: 'hi', nativeLabel: 'हिन्दी', shortLabel: 'HI' },
  { code: 'es', nativeLabel: 'Español', shortLabel: 'ES' },
];

export function normalizeLanguage(raw?: string | null): SupportedLang {
  if (!raw) return 'en';
  const base = raw.toLowerCase().split('-')[0];
  if (base === 'hi') return 'hi';
  if (base === 'es') return 'es';
  return 'en';
}

export function isTargetLang(raw: string): raw is TargetLang {
  return raw === 'hi' || raw === 'es';
}

/** Brand names / exact tokens that must remain untouched by machine translation. */
const PROTECTED_EXACT = new Set([
  'built to orchestrate',
  'github',
  'docker',
  'podman',
  'containerd',
  'kubernetes',
  'k3s',
  'kind',
  'runc',
  'crun',
  'etcd',
  'ebpf',
  'cilium',
  'calico',
  'istio',
  'envoy',
  'helm',
  'cosign',
  'falco',
  'trivy',
  'sbom',
  'spiffe',
  'spire',
  'yaml',
  'json',
  'rbac',
  'mtls',
  'tls',
  'tcp',
  'udp',
  'dns',
  'bgp',
  'http',
  'https',
  'grpc',
  'rest',
  'cli',
  'ssh',
  'oci',
  'cri',
  'cni',
  'csi',
  'cka',
  'cks',
  'sre',
  'cpu',
  'ram',
  'nic',
  'oom',
  'api',
  'ip',
  'cidr',
  'nat',
  'vip',
  'l4',
  'l7',
  'en',
  'hi',
  'es',
  'english',
  'हिन्दी',
  'español',
  'ok',
  'ms',
  'kb',
  'mb',
  'gb',
  'gib',
  'mib',
  'cmd',
  'ctrl+k',
  '⌘k',
]);

/**
 * Returns true if a DOM text segment is meaningful human-readable copy worth sending
 * to the live translation engine (skipping pure numbers, versions, paths, handles, CLI flags, etc.).
 */
export function shouldTranslateText(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return false;

  // Must contain at least two ASCII letters so pure numbers/symbols/already-Devanagari labels skip
  const letters = trimmed.match(/[A-Za-z]/g);
  if (!letters || letters.length < 2) return false;

  // Protect exact brand / acronym / language-selector strings
  if (PROTECTED_EXACT.has(trimmed.toLowerCase())) return false;

  // Skip handles, URLs, emails, and file paths
  if (/^(@|https?:\/\/|\/[A-Za-z0-9._/-]+|\.[A-Za-z0-9_-]+)/.test(trimmed)) return false;

  // Skip version strings, sizes, latencies, ratios, counters (e.g. v1.2.0, 75 ms, 512Mi, 3/4)
  if (/^v?\d+(\.\d+)*(-[A-Za-z0-9._-]+)?$/.test(trimmed)) return false;
  if (/^\d+(\.\d+)?\s*(ms|s|m|h|d|px|%|kb|mb|gb|tb|ki|mi|gi|mcpu|x|rps)$/i.test(trimmed)) {
    return false;
  }

  // Skip kebab/snake/dot identifiers and YAML/file names (e.g. kube-proxy, payments-api.yaml, pod.status.phase)
  if (!/\s/.test(trimmed)) {
    if (/\.(yaml|yml|json|conf|sock|service|log|sh|ts|tsx|js|go|py)$/i.test(trimmed)) return false;
    if (/^[a-z0-9]+([._:-][a-z0-9]+)+$/i.test(trimmed)) return false;
    if (/^[A-Z0-9_]{2,}$/.test(trimmed) && trimmed.includes('_')) return false;
  }

  // Skip raw shell/CLI commands (prompt-prefixed or explicit tool subcommands), never normal prose like "Docker Engine: ..."
  if (/^\$\s+\S+/.test(trimmed)) return false;
  if (
    /^(kubectl\s+(?:get|apply|create|delete|describe|logs|exec|scale|rollout|patch|edit|label|annotate|taint|drain|cordon|uncordon|config|expose|run|cp|port-forward|top|auth|explain|version|cluster-info|api-resources)|helm\s+(?:install|upgrade|uninstall|rollback|template|lint|list|history|repo|search|status|show|package|pull|push)|(?:docker|podman|nerdctl)\s+(?:run|build|pull|push|ps|exec|logs|stop|start|restart|rm|rmi|images|network|volume|compose|inspect|info|tag|login|logout|system|pod|generate|play)|crictl\s+(?:ps|pods|images|inspect|logs|exec|pull|rm)|ctr\s+(?:images|containers|tasks|namespaces)|systemctl\s+(?:status|start|stop|restart|reload|enable|disable|daemon-reload)|journalctl\s+-|iptables\s+-|etcdctl\s+(?:snapshot|endpoint|member|get|put|del)|kubeadm\s+(?:init|join|reset|token|upgrade|certs)|(?:ss|lsof|tcpdump|curl|openssl|trivy|cosign|falco|grep|awk|sed|chmod|chown|ls|cat|strace|nsenter|dmesg)\s+-)\b/.test(
      trimmed
    )
  ) {
    return false;
  }

  // Skip pure YAML key: value lines (e.g. "apiVersion: apps/v1" or "minAvailable: 2")
  if (/^[a-zA-Z0-9_.-]+:\s*["']?[A-Za-z0-9_./:-]+["']?$/.test(trimmed) && !/\s+[A-Za-z]+\s+/.test(trimmed)) {
    const [key] = trimmed.split(':');
    if (/[A-Z]/.test(key.slice(1)) || key.includes('_') || key.includes('.')) {
      return false;
    }
  }

  // Skip single short uppercase badge tokens like "GET", "POST", "PUT", "CIDR", "UID 0"
  if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|OK|TCP|UDP|DNS|TLS|HTTP\/[123]|IPv[46]|UID\s*\d+)$/.test(trimmed)) {
    return false;
  }

  return true;
}

/** Preserve leading and trailing whitespace around a translated text node so inline spacing never collapses. */
export function preserveEdgeWhitespace(original: string, translated: string): string {
  const lead = original.match(/^\s*/)?.[0] ?? '';
  const trail = original.match(/\s*$/)?.[0] ?? '';
  return `${lead}${translated.trim()}${trail}`;
}

/** Splits an array of strings into safe request batches constrained by both item count and total characters. */
export function splitIntoBatches(texts: string[], maxItems = 35, maxChars = 2800): string[][] {
  const batches: string[][] = [];
  let current: string[] = [];
  let charCount = 0;

  for (const text of texts) {
    if (current.length > 0 && (current.length >= maxItems || charCount + text.length > maxChars)) {
      batches.push(current);
      current = [];
      charCount = 0;
    }
    current.push(text);
    charCount += text.length;
  }

  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

/**
 * Normalizes responses from Google Translate's `translate_a/t` endpoint,
 * handling plain strings, arrays of strings, or nested `[translated, detectedLang]` tuples.
 */
export function parseGoogleTranslateResponse(data: unknown, expectedLen: number): string[] {
  if (typeof data === 'string') {
    return expectedLen === 1 ? [data] : [];
  }
  if (!Array.isArray(data)) return [];

  const out: string[] = [];
  for (const item of data) {
    if (typeof item === 'string') {
      out.push(item);
    } else if (Array.isArray(item) && typeof item[0] === 'string') {
      out.push(item[0]);
    } else {
      out.push('');
    }
  }
  return out;
}
