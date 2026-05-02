import i18n, { normalizeAppLocale } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { InterfaceLanguage } from '@/lib/ui-preferences';

export const DEFAULT_LANG: InterfaceLanguage = 'fr_qc';

/** Applique la langue à i18next et au DOM (attendre la résolution pour un re-render fiable). */
export async function applyLanguage(lang: InterfaceLanguage): Promise<void> {
  const safe: InterfaceLanguage = normalizeAppLocale(lang);
  await i18n.changeLanguage(safe);
  document.documentElement.lang = safe === 'fr_qc' ? 'fr' : 'en';
  document.documentElement.setAttribute('data-interface-language', safe);
  window.dispatchEvent(new CustomEvent('conformirh:language-change', { detail: safe }));
}

export function getInterfaceLanguage(): InterfaceLanguage {
  const fromAttr = document.documentElement.getAttribute('data-interface-language');
  if (fromAttr === 'en_ca' || fromAttr === 'fr_qc') return fromAttr;
  return normalizeAppLocale(i18n.language);
}

export async function saveUserLanguage(userId: string, lang: InterfaceLanguage): Promise<void> {
  const safe: InterfaceLanguage = normalizeAppLocale(lang);
  await applyLanguage(safe);

  const { error } = await supabase
    .from('profiles')
    .update({
      interface_language: safe,
      updated_at: new Date().toISOString(),
    } as any)
    .eq('id', userId);

  if (error) throw error;

  try {
    localStorage.setItem(`conformirh_lang_${userId}`, safe);
  } catch {
    /* ignore */
  }
}

export async function loadUserLanguage(userId: string): Promise<InterfaceLanguage> {
  await applyLanguage(DEFAULT_LANG);

  try {
    const cached = localStorage.getItem(`conformirh_lang_${userId}`);
    if (cached) await applyLanguage(normalizeAppLocale(cached));
  } catch {
    /* ignore */
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('interface_language')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    return getInterfaceLanguage();
  }

  const raw = (data as { interface_language?: string | null }).interface_language;
  const dbLang: InterfaceLanguage = normalizeAppLocale(raw);
  await applyLanguage(dbLang);

  try {
    localStorage.setItem(`conformirh_lang_${userId}`, dbLang);
  } catch {
    /* ignore */
  }

  return dbLang;
}

export function resetLanguageToDefault(): void {
  void applyLanguage(DEFAULT_LANG);
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('conformirh_lang_'));
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
