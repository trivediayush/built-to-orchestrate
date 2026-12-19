import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import type { CourseModule, Lesson } from '../types/course';
import i18n, { normalizeLanguage } from './i18n';
import { domTranslator } from './domTranslator';
import { MODULE_ANALOGY, type BiText, type Language } from './translations';

interface LanguageContextValue {
  lang: Language;
  isTranslating: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (entry: BiText) => string;
  ti: (key: string, defaultValue?: string) => string;
  getModuleTitle: (mod: CourseModule) => string;
  getModuleAnalogy: (modId: string) => string;
  getLessonTitle: (lesson: Lesson) => string;
  getLessonSubtitle: (lesson: Lesson) => string;
  localizeProse: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function LanguageContextBridge({ children }: { children: ReactNode }) {
  const { i18n: i18nInstance, t: i18nT } = useTranslation();
  const lang = normalizeLanguage(i18nInstance.resolvedLanguage ?? i18nInstance.language);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    domTranslator.configure({ onBusyChange: setIsTranslating });
    return () => {
      domTranslator.stop();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    domTranslator.setLanguage(lang);
  }, [lang]);

  const setLang = useCallback(
    (next: Language) => {
      void i18nInstance.changeLanguage(next);
    },
    [i18nInstance]
  );

  const toggleLang = useCallback(() => {
    const order: Language[] = ['en', 'hi', 'es'];
    const next = order[(order.indexOf(lang) + 1) % order.length];
    void i18nInstance.changeLanguage(next);
  }, [i18nInstance, lang]);

  // Always render clean English source text so the live translator translates the entire app uniformly without mixed languages
  const t = useCallback((entry: BiText) => entry.en, []);

  const ti = useCallback(
    (key: string, defaultValue?: string) => i18nT(key, { defaultValue: defaultValue ?? key }),
    [i18nT]
  );

  const getModuleTitle = useCallback((mod: CourseModule) => mod.title, []);

  const getModuleAnalogy = useCallback(
    (modId: string) => MODULE_ANALOGY[modId]?.en ?? '',
    []
  );

  const getLessonTitle = useCallback((lesson: Lesson) => lesson.title, []);

  const getLessonSubtitle = useCallback((lesson: Lesson) => lesson.subtitle, []);

  const localizeProse = useCallback((text: string) => text, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isTranslating,
      setLang,
      toggleLang,
      t,
      ti,
      getModuleTitle,
      getModuleAnalogy,
      getLessonTitle,
      getLessonSubtitle,
      localizeProse,
    }),
    [
      lang,
      isTranslating,
      setLang,
      toggleLang,
      t,
      ti,
      getModuleTitle,
      getModuleAnalogy,
      getLessonTitle,
      getLessonSubtitle,
      localizeProse,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <LanguageContextBridge>{children}</LanguageContextBridge>
    </I18nextProvider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
