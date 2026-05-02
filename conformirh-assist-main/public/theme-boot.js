/**
 * Avant le bundle React : applique --primary, --sidebar-*, etc.
 * depuis localStorage (même logique que src/lib/ui-preferences.ts).
 */
(function () {
  var PRESETS = {
    BLEU: '#2563EB',
    ROSE: '#E63946',
    VIOLET: '#7C3AED',
    VERT: '#16A34A',
    ORANGE: '#EA580C',
    NOIR: '#1A1A2E',
    GRIS: '#6B7280',
  };
  var DEFAULT = '#1A1A2E';

  function hexToRgb(hex) {
    var c = hex.replace('#', '');
    return [
      parseInt(c.substring(0, 2), 16),
      parseInt(c.substring(2, 4), 16),
      parseInt(c.substring(4, 6), 16),
    ];
  }

  function rgbToHsl(r, g, b) {
    var rn = r / 255;
    var gn = g / 255;
    var bn = b / 255;
    var max = Math.max(rn, gn, bn);
    var min = Math.min(rn, gn, bn);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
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
      }
      h /= 6;
    }
    return (
      Math.round(h * 360) +
      ' ' +
      Math.round(s * 100) +
      '% ' +
      Math.round(l * 100) +
      '%'
    );
  }

  function darken(hex, amount) {
    var rgb = hexToRgb(hex);
    var f = function (v) {
      return Math.max(0, Math.floor(v * (1 - amount)));
    };
    return (
      '#' +
      f(rgb[0]).toString(16).padStart(2, '0') +
      f(rgb[1]).toString(16).padStart(2, '0') +
      f(rgb[2]).toString(16).padStart(2, '0')
    );
  }

  function apply(hex, preset) {
    var root = document.documentElement;
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) hex = DEFAULT;
    var hover = hex.toLowerCase() === '#1a1a2e' ? '#2d2d4e' : hex;
    root.style.setProperty('--color-primary', hex);
    root.style.setProperty('--color-primary-hover', hover);
    root.style.setProperty('--color-secondary', '#457B9D');
    var primaryDark = darken(hex, 0.15);
    root.style.setProperty('--color-primary-dark', primaryDark);

    var hsl = rgbToHsl.apply(null, hexToRgb(hex));
    var parts = hsl.split(' ');
    var h = parts[0];
    var s = parts[1] || '50%';
    var l = parts[2] || '50%';
    var lNum = parseInt(String(l).replace('%', ''), 10) || 50;
    var soft = h + ' ' + s + ' 95%';
    var dark = h + ' ' + s + ' ' + Math.max(8, lNum - 10) + '%';

    root.style.setProperty('--primary', hsl);
    root.style.setProperty('--primary-foreground', '0 0% 100%');
    root.style.setProperty('--secondary', soft);
    root.style.setProperty('--secondary-foreground', hsl);
    root.style.setProperty('--accent', soft);
    root.style.setProperty('--accent-foreground', hsl);
    root.style.setProperty('--ring', hsl);
    root.style.setProperty('--sidebar-background', hsl);
    root.style.setProperty('--sidebar-accent', dark);
    root.style.setProperty('--sidebar-ring', hsl);
    root.style.setProperty('--sidebar-border', dark);
    root.style.setProperty('--sidebar-muted', h + ' ' + s + ' 68%');
    root.style.setProperty('--sidebar-primary', '0 0% 100%');
    root.style.setProperty('--sidebar-accent-foreground', '0 0% 100%');
  }

  function normalizePreset(raw) {
    var u = String(raw || 'NOIR')
      .trim()
      .toUpperCase();
    if (PRESETS[u] || u === 'PERSO') return u;
    return 'NOIR';
  }

  window.conformirhApplyThemeBoot = function (color, preset) {
    var p = normalizePreset(preset);
    var hex =
      p !== 'PERSO' && PRESETS[p]
        ? PRESETS[p]
        : color && /^#[0-9A-Fa-f]{6}$/.test(color)
          ? color
          : DEFAULT;
    apply(hex, p);
  };

  try {
    var uid = localStorage.getItem('conformirh_active_user');
    if (uid) {
      var storedColor = localStorage.getItem('conformirh_theme_color_' + uid);
      var storedPreset = localStorage.getItem('conformirh_theme_preset_' + uid);
      window.conformirhApplyThemeBoot(storedColor, storedPreset);
    }
  } catch (e) {}
})();
