import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CourseModule, Lesson } from '../types/course';
import {
  LESSON_HI,
  MODULE_ANALOGY,
  MODULE_HI,
  translateTechnicalTextToHi,
  type BiText,
  type Language,
} from './translations';

const STORAGE_LANG_KEY = 'bto_lang_v1';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (entry: BiText) => string;
  getModuleTitle: (mod: CourseModule) => string;
  getModuleAnalogy: (modId: string) => string;
  getLessonTitle: (lesson: Lesson) => string;
  getLessonSubtitle: (lesson: Lesson) => string;
  localizeProse: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadInitialLang(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => loadInitialLang());

  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'hi' : 'en'));
  }, []);

  const t = useCallback(
    (entry: BiText) => (lang === 'hi' ? entry.hi : entry.en),
    [lang]
  );

  const getModuleTitle = useCallback(
    (mod: CourseModule) => (lang === 'hi' ? MODULE_HI[mod.id] ?? mod.title : mod.title),
    [lang]
  );

  const getModuleAnalogy = useCallback(
    (modId: string) => {
      const entry = MODULE_ANALOGY[modId];
      if (!entry) return '';
      return lang === 'hi' ? entry.hi : entry.en;
    },
    [lang]
  );

  const getLessonTitle = useCallback(
    (lesson: Lesson) => (lang === 'hi' ? LESSON_HI[lesson.id]?.title ?? lesson.title : lesson.title),
    [lang]
  );

  const getLessonSubtitle = useCallback(
    (lesson: Lesson) =>
      lang === 'hi' ? LESSON_HI[lesson.id]?.subtitle ?? lesson.subtitle : lesson.subtitle,
    [lang]
  );

  const localizeProse = useCallback(
    (text: string) => (lang === 'hi' ? translateTechnicalTextToHi(text) : text),
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      getModuleTitle,
      getModuleAnalogy,
      getLessonTitle,
      getLessonSubtitle,
      localizeProse,
    }),
    [lang, setLang, toggleLang, t, getModuleTitle, getModuleAnalogy, getLessonTitle, getLessonSubtitle, localizeProse]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
