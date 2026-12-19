import {
  preserveEdgeWhitespace,
  shouldTranslateText,
  type SupportedLang,
  type TargetLang,
} from '../logic/translator';

const CACHE_KEY_PREFIX = 'bto_tr_cache_v1_';
const MAX_LOCAL_CACHE_ENTRIES = 2500;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT']);

interface DomTranslatorOptions {
  onBusyChange?: (busy: boolean) => void;
}

class LiveDomTranslator {
  private currentLang: SupportedLang = 'en';
  private observer: MutationObserver | null = null;
  private flushTimer: number | null = null;
  private pendingNodes = new Set<Text>();
  private pendingPlaceholders = new Set<HTMLInputElement | HTMLTextAreaElement>();
  private inFlight = 0;
  private runToken = 0;

  // True original English strings before any translation mutation
  private originalText = new WeakMap<Text, string>();
  private lastWrittenText = new WeakMap<Text, string>();
  private trackedTextNodes = new Set<Text>();

  private originalPlaceholder = new WeakMap<Element, string>();
  private lastWrittenPlaceholder = new WeakMap<Element, string>();
  private trackedPlaceholders = new Set<HTMLInputElement | HTMLTextAreaElement>();

  private caches: Record<TargetLang, Map<string, string>> = {
    hi: new Map(),
    es: new Map(),
  };
  private loadedCache: Record<TargetLang, boolean> = {
    hi: false,
    es: false,
  };
  private saveTimers: Partial<Record<TargetLang, number>> = {};
  private inFlightStrings: Record<TargetLang, Set<string>> = {
    hi: new Set(),
    es: new Set(),
  };
  private onBusyChange?: (busy: boolean) => void;

  configure(options: DomTranslatorOptions): void {
    this.onBusyChange = options.onBusyChange;
  }

  private setBusy(delta: number): void {
    this.inFlight = Math.max(0, this.inFlight + delta);
    this.onBusyChange?.(this.inFlight > 0);
  }

  private ensureCacheLoaded(lang: TargetLang): Map<string, string> {
    if (this.loadedCache[lang]) return this.caches[lang];
    this.loadedCache[lang] = true;
    try {
      const raw = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === 'string') {
              this.caches[lang].set(k, v);
            }
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
    return this.caches[lang];
  }

  private schedulePersistCache(lang: TargetLang): void {
    if (this.saveTimers[lang]) return;
    this.saveTimers[lang] = window.setTimeout(() => {
      delete this.saveTimers[lang];
      try {
        const map = this.caches[lang];
        const entries = Array.from(map.entries());
        const trimmed =
          entries.length > MAX_LOCAL_CACHE_ENTRIES
            ? entries.slice(entries.length - MAX_LOCAL_CACHE_ENTRIES)
            : entries;
        window.localStorage.setItem(
          `${CACHE_KEY_PREFIX}${lang}`,
          JSON.stringify(Object.fromEntries(trimmed))
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 450);
  }

  private isExcludedElement(el: Element | null): boolean {
    let cur: Element | null = el;
    while (cur) {
      const tag = cur.tagName?.toUpperCase();
      if (tag && SKIP_TAGS.has(tag)) return true;
      if (cur.getAttribute('data-no-translate') === 'true') return true;
      if (cur.getAttribute('translate') === 'no') return true;
      if (cur.getAttribute('contenteditable') === 'true') return true;
      if (cur.classList?.contains('notranslate')) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  private writeTextNode(node: Text, value: string): void {
    if (node.nodeValue === value) {
      this.lastWrittenText.set(node, value);
      return;
    }
    this.lastWrittenText.set(node, value);
    node.nodeValue = value;
  }

  private restoreAllEnglish(): void {
    for (const node of this.trackedTextNodes) {
      if (!node.isConnected) {
        this.trackedTextNodes.delete(node);
        continue;
      }
      const orig = this.originalText.get(node);
      if (orig !== undefined) {
        this.writeTextNode(node, orig);
      }
    }
    for (const el of this.trackedPlaceholders) {
      if (!el.isConnected) {
        this.trackedPlaceholders.delete(el);
        continue;
      }
      const orig = this.originalPlaceholder.get(el);
      if (orig !== undefined && el.placeholder !== orig) {
        this.lastWrittenPlaceholder.set(el, orig);
        el.placeholder = orig;
      }
    }
  }

  setLanguage(lang: SupportedLang): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    this.currentLang = lang;
    this.runToken += 1;

    if (this.flushTimer !== null) {
      window.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.pendingNodes.clear();
    this.pendingPlaceholders.clear();

    if (lang === 'en') {
      this.stopObserver();
      this.restoreAllEnglish();
      return;
    }

    // Restore original English first so switching hi <-> es always translates cleanly from source English
    this.restoreAllEnglish();
    this.ensureCacheLoaded(lang);
    this.startObserver();
    this.scanSubtree(document.body);
    this.scheduleFlush();
  }

  stop(): void {
    this.stopObserver();
    if (this.flushTimer !== null) {
      window.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.pendingNodes.clear();
    this.pendingPlaceholders.clear();
  }

  private startObserver(): void {
    if (this.observer) return;
    this.observer = new MutationObserver((mutations) => {
      if (this.currentLang === 'en') return;

      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          const node = mutation.target as Text;
          // Ignore updates that we wrote ourselves
          if (node.nodeValue === this.lastWrittenText.get(node)) continue;
          if (!this.isExcludedElement(node.parentElement)) {
            this.originalText.set(node, node.nodeValue ?? '');
            this.trackedTextNodes.add(node);
            this.pendingNodes.add(node);
          }
        } else if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((added) => {
            if (added.nodeType === Node.TEXT_NODE) {
              this.considerTextNode(added as Text);
            } else if (added.nodeType === Node.ELEMENT_NODE) {
              this.scanSubtree(added as Element);
            }
          });
        } else if (mutation.type === 'attributes' && mutation.attributeName === 'placeholder') {
          const target = mutation.target;
          if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
            if (target.placeholder === this.lastWrittenPlaceholder.get(target)) continue;
            if (!this.isExcludedElement(target)) {
              this.originalPlaceholder.set(target, target.placeholder);
              this.trackedPlaceholders.add(target);
              this.pendingPlaceholders.add(target);
            }
          }
        }
      }

      if (this.pendingNodes.size > 0 || this.pendingPlaceholders.size > 0) {
        this.scheduleFlush();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder'],
      subtree: true,
    });
  }

  private stopObserver(): void {
    if (!this.observer) return;
    this.observer.disconnect();
    this.observer = null;
  }

  private considerTextNode(node: Text): void {
    if (!node.isConnected) return;
    if (this.isExcludedElement(node.parentElement)) return;
    const raw = node.nodeValue ?? '';
    if (!shouldTranslateText(raw)) return;

    if (!this.originalText.has(node)) {
      this.originalText.set(node, raw);
      this.trackedTextNodes.add(node);
    }
    const orig = this.originalText.get(node) ?? raw;
    if (!shouldTranslateText(orig)) return;
    this.pendingNodes.add(node);
  }

  private scanSubtree(root: Node): void {
    if (root.nodeType === Node.ELEMENT_NODE) {
      const rootEl = root as Element;
      if (this.isExcludedElement(rootEl)) {
        // Still allow placeholder scanning on search inputs if not explicitly data-no-translate
        if (
          rootEl instanceof HTMLInputElement &&
          rootEl.placeholder &&
          rootEl.getAttribute('data-no-translate') !== 'true' &&
          shouldTranslateText(rootEl.placeholder)
        ) {
          this.registerPlaceholder(rootEl);
        }
        return;
      }

      if (rootEl instanceof HTMLInputElement || rootEl instanceof HTMLTextAreaElement) {
        if (rootEl.placeholder && shouldTranslateText(rootEl.placeholder)) {
          this.registerPlaceholder(rootEl);
        }
      }

      const inputs = rootEl.querySelectorAll('input[placeholder], textarea[placeholder]');
      inputs.forEach((el) => {
        if (el.getAttribute('data-no-translate') === 'true') return;
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
          if (el.placeholder && shouldTranslateText(el.placeholder)) {
            this.registerPlaceholder(el);
          }
        }
      });
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const parent = n.parentElement;
        if (!parent || this.isExcludedElement(parent)) {
          return NodeFilter.FILTER_REJECT;
        }
        return shouldTranslateText(n.nodeValue ?? '')
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
      },
    });

    let current = walker.nextNode();
    while (current) {
      this.considerTextNode(current as Text);
      current = walker.nextNode();
    }
  }

  private registerPlaceholder(el: HTMLInputElement | HTMLTextAreaElement): void {
    if (!this.originalPlaceholder.has(el)) {
      this.originalPlaceholder.set(el, el.placeholder);
      this.trackedPlaceholders.add(el);
    }
    this.pendingPlaceholders.add(el);
  }

  private scheduleFlush(): void {
    if (this.flushTimer !== null) return;
    this.flushTimer = window.setTimeout(() => {
      this.flushTimer = null;
      void this.flushPending();
    }, 65);
  }

  private async flushPending(): Promise<void> {
    const lang = this.currentLang;
    if (lang === 'en') return;

    const token = this.runToken;
    const cache = this.ensureCacheLoaded(lang);

    const nodesToProcess = Array.from(this.pendingNodes);
    const placeholdersToProcess = Array.from(this.pendingPlaceholders);
    this.pendingNodes.clear();
    this.pendingPlaceholders.clear();

    const missingKeys = new Set<string>();
    const nodeGroups = new Map<string, Text[]>();
    const placeholderGroups = new Map<string, Array<HTMLInputElement | HTMLTextAreaElement>>();

    for (const node of nodesToProcess) {
      if (!node.isConnected) {
        this.trackedTextNodes.delete(node);
        continue;
      }
      const orig = this.originalText.get(node);
      if (!orig) continue;
      const trimmed = orig.trim();
      if (!shouldTranslateText(trimmed)) continue;

      const cached = cache.get(trimmed);
      if (cached !== undefined) {
        this.writeTextNode(node, preserveEdgeWhitespace(orig, cached));
      } else {
        let list = nodeGroups.get(trimmed);
        if (!list) {
          list = [];
          nodeGroups.set(trimmed, list);
        }
        list.push(node);
        if (!this.inFlightStrings[lang].has(trimmed)) {
          missingKeys.add(trimmed);
        }
      }
    }

    for (const el of placeholdersToProcess) {
      if (!el.isConnected) {
        this.trackedPlaceholders.delete(el);
        continue;
      }
      const orig = this.originalPlaceholder.get(el);
      if (!orig) continue;
      const trimmed = orig.trim();
      if (!shouldTranslateText(trimmed)) continue;

      const cached = cache.get(trimmed);
      if (cached !== undefined) {
        this.lastWrittenPlaceholder.set(el, cached);
        el.placeholder = cached;
      } else {
        let list = placeholderGroups.get(trimmed);
        if (!list) {
          list = [];
          placeholderGroups.set(trimmed, list);
        }
        list.push(el);
        if (!this.inFlightStrings[lang].has(trimmed)) {
          missingKeys.add(trimmed);
        }
      }
    }

    if (missingKeys.size === 0) return;

    const toFetch = Array.from(missingKeys);
    for (const key of toFetch) {
      this.inFlightStrings[lang].add(key);
    }

    // Chunk requests to respect server MAX_ITEMS_PER_REQUEST (160)
    const chunks: string[][] = [];
    for (let i = 0; i < toFetch.length; i += 120) {
      chunks.push(toFetch.slice(i, i + 120));
    }

    this.setBusy(1);
    try {
      await Promise.all(
        chunks.map(async (chunk) => {
          try {
            const resp = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ targetLang: lang, texts: chunk }),
            });
            if (!resp.ok) return;
            const data = (await resp.json()) as { translations?: Record<string, string> };
            const map = data?.translations ?? {};
            let updatedCache = false;
            for (const [src, tr] of Object.entries(map)) {
              if (typeof tr === 'string' && tr.length > 0) {
                cache.set(src, tr);
                updatedCache = true;
              }
            }
            if (updatedCache) {
              this.schedulePersistCache(lang);
            }
          } finally {
            for (const key of chunk) {
              this.inFlightStrings[lang].delete(key);
            }
          }
        })
      );

      if (token !== this.runToken || this.currentLang !== lang) return;

      // Apply newly cached translations to queued nodes AND any matching tracked nodes
      for (const node of this.trackedTextNodes) {
        if (!node.isConnected) {
          this.trackedTextNodes.delete(node);
          continue;
        }
        const orig = this.originalText.get(node);
        if (!orig) continue;
        const tr = cache.get(orig.trim());
        if (tr !== undefined) {
          this.writeTextNode(node, preserveEdgeWhitespace(orig, tr));
        }
      }

      for (const [key, nodes] of nodeGroups) {
        const tr = cache.get(key);
        if (tr === undefined) continue;
        for (const node of nodes) {
          if (!node.isConnected) continue;
          const orig = this.originalText.get(node) ?? key;
          this.writeTextNode(node, preserveEdgeWhitespace(orig, tr));
        }
      }

      for (const [key, els] of placeholderGroups) {
        const tr = cache.get(key);
        if (tr === undefined) continue;
        for (const el of els) {
          if (!el.isConnected) continue;
          this.lastWrittenPlaceholder.set(el, tr);
          el.placeholder = tr;
        }
      }
    } finally {
      this.setBusy(-1);
    }
  }
}

export const domTranslator = new LiveDomTranslator();
