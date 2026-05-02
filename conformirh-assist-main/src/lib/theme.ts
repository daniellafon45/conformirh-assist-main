import { supabase } from '@/lib/supabase';
import {
  applyThemeColor as applyShadcnTokensFromHex,
  type ThemePresetName,
} from '@/lib/ui-preferences';

export const BRAND_DEFAULT_COLOR = '#1A1A2E';
export const BRAND_DEFAULT_PRESET = 'NOIR';

export const THEME_PRESETS: Record<string, string> = {
  BLEU: '#2563EB',
  ROSE: '#E63946',
  VIOLET: '#7C3AED',
  VERT: '#16A34A',
  ORANGE: '#EA580C',
  NOIR: '#1A1A2E',
  GRIS: '#6B7280',
};

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

const KNOWN_PRESETS = new Set<string>([
  'BLEU',
  'ROSE',
  'VIOLET',
  'VERT',
  'ORANGE',
  'NOIR',
  'GRIS',
  'PERSO',
]);

/** Normalise la valeur profil / localStorage vers un preset thème. */
export function normalizeThemePresetName(raw: string | null | undefined): ThemePresetName {
  const s = String(raw || '').trim();
  if (!s) return BRAND_DEFAULT_PRESET as ThemePresetName;
  const upper = s.toUpperCase();
  if (KNOWN_PRESETS.has(upper)) return upper as ThemePresetName;
  const map: Record<string, ThemePresetName> = {
    blue: 'BLEU',
    bleu: 'BLEU',
    rose: 'ROSE',
    violet: 'VIOLET',
    vert: 'VERT',
    green: 'VERT',
    orange: 'ORANGE',
    noir: 'NOIR',
    black: 'NOIR',
    gris: 'GRIS',
    gray: 'GRIS',
    grey: 'GRIS',
    custom: 'PERSO',
    perso: 'PERSO',
  };
  return map[s.toLowerCase()] ?? (BRAND_DEFAULT_PRESET as ThemePresetName);
}

/**
 * Applique la couleur partout : variables hex (--color-primary) + jetons HSL
 * consommés par Tailwind (bg-primary, bg-sidebar, etc.).
 */
export function applyThemeColor(color: string, preset: ThemePresetName = 'PERSO') {
  const safeColor = HEX_RE.test(color) ? color : BRAND_DEFAULT_COLOR;
  const root = document.documentElement;
  const hover = safeColor.toLowerCase() === '#1a1a2e' ? '#2d2d4e' : safeColor;
  root.style.setProperty('--color-primary', safeColor);
  root.style.setProperty('--color-primary-hover', hover);
  root.style.setProperty('--color-secondary', '#457B9D');
  applyShadcnTokensFromHex(safeColor, preset);
}

export function cleanupLegacyThemeKeys() {
  const legacyKeys = [
    'conformirh_theme',
    'conformirh_theme_color',
    'conformirh_theme_user',
    'theme',
    'themeColor',
    'primaryColor',
  ];
  legacyKeys.forEach((k) => localStorage.removeItem(k));
}

export function resetThemeToDefault() {
  applyThemeColor(BRAND_DEFAULT_COLOR, 'NOIR');
  localStorage.removeItem('conformirh_active_user');
}

/** Thème fixe (bleu ConformiRH) pour login / signup / reset mot de passe — avant toute session. */
export function applyPublicAuthPageTheme() {
  applyThemeColor(THEME_PRESETS.BLEU, 'BLEU');
}

/** Après déconnexion : revenir au bleu « écran public », sans appliquer le cache profil. */
export function resetThemeAfterSignOut() {
  applyPublicAuthPageTheme();
  localStorage.removeItem('conformirh_active_user');
}

export async function saveUserTheme(userId: string, preset: string, color: string) {
  const safePreset = normalizeThemePresetName(preset);
  const safeColor =
    safePreset !== 'PERSO' && THEME_PRESETS[safePreset]
      ? THEME_PRESETS[safePreset]
      : HEX_RE.test(color)
        ? color
        : BRAND_DEFAULT_COLOR;

  applyThemeColor(safeColor, safePreset);
  localStorage.setItem(`conformirh_theme_color_${userId}`, safeColor);
  localStorage.setItem(`conformirh_theme_preset_${userId}`, safePreset);
  localStorage.setItem('conformirh_active_user', userId);

  await supabase
    .from('profiles')
    .update({
      theme_color: safeColor,
      theme_preset: safePreset as string,
      updated_at: new Date().toISOString(),
    } as any)
    .eq('id', userId);
}

export async function loadUserTheme(userId: string) {
  applyThemeColor(BRAND_DEFAULT_COLOR, 'NOIR');

  const cachedColor = localStorage.getItem(`conformirh_theme_color_${userId}`);
  const cachedPreset = localStorage.getItem(`conformirh_theme_preset_${userId}`);
  if (cachedColor && HEX_RE.test(cachedColor)) {
    applyThemeColor(cachedColor, normalizeThemePresetName(cachedPreset));
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('theme_color, theme_preset')
    .eq('id', userId)
    .maybeSingle();

  const dbPreset = normalizeThemePresetName(
    (profile as any)?.theme_preset ?? BRAND_DEFAULT_PRESET
  );
  const rawDbColor = String((profile as any)?.theme_color || '');
  const dbColor =
    dbPreset !== 'PERSO' && THEME_PRESETS[dbPreset]
      ? THEME_PRESETS[dbPreset]
      : HEX_RE.test(rawDbColor)
        ? rawDbColor
        : BRAND_DEFAULT_COLOR;

  applyThemeColor(dbColor, dbPreset);
  localStorage.setItem(`conformirh_theme_color_${userId}`, dbColor);
  localStorage.setItem(`conformirh_theme_preset_${userId}`, dbPreset);
  localStorage.setItem('conformirh_active_user', userId);

  return { color: dbColor, preset: dbPreset };
}

