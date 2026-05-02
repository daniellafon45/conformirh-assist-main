export type InterfaceLanguage = 'fr_qc' | 'en_ca';
export type ThemePresetName = 'BLEU' | 'ROSE' | 'VIOLET' | 'VERT' | 'ORANGE' | 'NOIR' | 'GRIS' | 'PERSO';

export const THEME_PRESETS: Record<Exclude<ThemePresetName, 'PERSO'>, { primary: string; secondary: string }> = {
  BLEU: { primary: '#2563EB', secondary: '#1D4ED8' },
  ROSE: { primary: '#E63946', secondary: '#C0392B' },
  VIOLET: { primary: '#7C3AED', secondary: '#6D28D9' },
  VERT: { primary: '#16A34A', secondary: '#15803D' },
  ORANGE: { primary: '#EA580C', secondary: '#C2410C' },
  NOIR: { primary: '#1A1A2E', secondary: '#374151' },
  GRIS: { primary: '#6B7280', secondary: '#4B5563' },
};

function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  const r = parseInt(cleaned.substring(0, 2), 16);
  const g = parseInt(cleaned.substring(2, 4), 16);
  const b = parseInt(cleaned.substring(4, 6), 16);
  return [r, g, b];
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function darken(hex: string, amount = 0.15): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.max(0, Math.floor(v * (1 - amount)));
  return `#${f(r).toString(16).padStart(2, '0')}${f(g).toString(16).padStart(2, '0')}${f(b).toString(16).padStart(2, '0')}`;
}

export function applyThemeColor(primaryColor: string, preset: ThemePresetName) {
  const root = document.documentElement;
  const primaryDark = darken(primaryColor, 0.15);
  root.style.setProperty('--color-primary', primaryColor);
  root.style.setProperty('--color-primary-dark', primaryDark);
  const hsl = rgbToHsl(...hexToRgb(primaryColor));
  const [h, s, l] = hsl.split(' ');
  const lNum = parseInt(l || '50', 10);
  const soft = `${h} ${s} 95%`;
  const dark = `${h} ${s} ${Math.max(8, lNum - 10)}%`;
  root.style.setProperty('--primary', hsl);
  root.style.setProperty('--primary-foreground', '0 0% 100%');
  root.style.setProperty('--secondary', soft);
  root.style.setProperty('--secondary-foreground', hsl);
  root.style.setProperty('--accent', soft);
  root.style.setProperty('--accent-foreground', hsl);
  root.style.setProperty('--ring', hsl);
  // Sidebar variables: apply immediately for zero-latency visual update.
  root.style.setProperty('--sidebar-background', hsl);
  root.style.setProperty('--sidebar-accent', dark);
  root.style.setProperty('--sidebar-ring', hsl);
  root.style.setProperty('--sidebar-border', dark);
  root.style.setProperty('--sidebar-muted', `${h} ${s} 68%`);
  root.style.setProperty('--sidebar-primary', '0 0% 100%');
  root.style.setProperty('--sidebar-accent-foreground', '0 0% 100%');
  window.dispatchEvent(new CustomEvent('conformirh:theme-change', { detail: { preset, primaryColor } }));
}

