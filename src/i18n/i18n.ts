import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import {
  normalizeLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLang,
} from '../logic/translator';

export const STORAGE_LANG_KEY = 'bto_lang_v1';
export { normalizeLanguage, SUPPORTED_LANGUAGES, type SupportedLang };

const isBrowser = typeof window !== 'undefined';

if (!i18next.isInitialized) {
  if (isBrowser) {
    i18next.use(LanguageDetector);
  }
  i18next.use(initReactI18next).init({
    resources: {
      en: { translation: {} },
      hi: { translation: {} },
      es: { translation: {} },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'hi', 'es'],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    interpolation: {
      escapeValue: false,
    },
    ...(isBrowser
      ? {
          detection: {
            order: ['localStorage', 'navigator'],
            lookupLocalStorage: STORAGE_LANG_KEY,
            caches: ['localStorage'],
          },
        }
      : { lng: 'en' }),
  });
}

export default i18next;
