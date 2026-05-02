import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from '@/locales/fr.json';
import en from '@/locales/en.json';

export type SupportedAppLocale = 'fr_qc' | 'en_ca';

/**
 * Les ressources i18n sont enregistrées sous fr_qc / en_ca.
 * Le navigateur, localStorage ou d’anciens builds peuvent exposer fr, en, fr-CA…
 * Sans alias → aucune ressource chargée → t() renvoie la clé brute (nav.xxx, settings.xxx).
 */
export function normalizeAppLocale(code: string | undefined | null): SupportedAppLocale {
  if (code == null || String(code).trim() === '') return 'fr_qc';
  const c = String(code).trim().toLowerCase().replace(/_/g, '-');
  if (c === 'en_ca' || c === 'en-ca' || c === 'en' || c.startsWith('en-')) return 'en_ca';
  return 'fr_qc';
}

const frNS = { translation: fr as Record<string, unknown> };
const enNS = { translation: en as Record<string, unknown> };

function readStoredLng(): SupportedAppLocale {
  try {
    return normalizeAppLocale(localStorage.getItem('i18nextLng'));
  } catch {
    return 'fr_qc';
  }
}

/** À appeler au montage de l’app si i18nextLng contient un code non supporté (ex. fr). */
export function syncI18nextLanguageFromStorage(): void {
  try {
    const n = readStoredLng();
    if (localStorage.getItem('i18nextLng') !== n) localStorage.setItem('i18nextLng', n);
    if (i18n.language !== n) void i18n.changeLanguage(n);
  } catch {
    /* ignore */
  }
}

const initPromise = i18n.use(initReactI18next).init({
  resources: {
    fr_qc: frNS,
    en_ca: enNS,
    fr: frNS,
    'fr-CA': frNS,
    'fr-FR': frNS,
    'fr-QC': frNS,
    en: enNS,
    'en-CA': enNS,
    'en-US': enNS,
  },
  lng: readStoredLng(),
  fallbackLng: {
    default: ['fr_qc'],
    fr: ['fr_qc'],
    'fr-CA': ['fr_qc'],
    'fr-FR': ['fr_qc'],
    'fr-QC': ['fr_qc'],
    en: ['en_ca'],
    'en-US': ['en_ca'],
    'en-CA': ['en_ca'],
  },
  supportedLngs: [
    'fr_qc',
    'en_ca',
    'fr',
    'en',
    'fr-CA',
    'fr-FR',
    'fr-QC',
    'en-CA',
    'en-US',
  ],
  nonExplicitSupportedLngs: true,
  interpolation: { escapeValue: false },
  react: {
    useSuspense: false,
    bindI18n: 'languageChanged loaded',
    bindI18nStore: 'added removed',
  },
});

void initPromise.then(() => {
  const n = normalizeAppLocale(i18n.language);
  if (i18n.language !== n) void i18n.changeLanguage(n);
  try {
    localStorage.setItem('i18nextLng', n);
  } catch {
    /* ignore */
  }
});

export default i18n;
