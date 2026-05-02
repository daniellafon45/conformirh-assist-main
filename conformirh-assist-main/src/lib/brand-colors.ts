import type { Company, UserAIPreferences } from '@/types/database';

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => {
        const h = x.toString(16);
        return h.length === 1 ? '0' + h : h;
      })
      .join('')
  );
}

function mixTowardSecondary(primary: string): string {
  return '#457B9D';
}

async function extractDominantColorFromImageUrl(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const w = Math.min(img.naturalWidth || img.width, 120);
        const h = Math.min(img.naturalHeight || img.height, 120);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('no context'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        let r = 0,
          g = 0,
          b = 0,
          n = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
        if (n === 0) n = 1;
        r = Math.round(r / n);
        g = Math.round(g / n);
        b = Math.round(b / n);
        resolve(rgbToHex(r, g, b));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('image load failed'));
    img.src = url;
  });
}

export type BrandColors = { primary: string; secondary: string; source: string };

/**
 * Détection des couleurs de marque (logo, site, défaut).
 */
export async function getBrandColors(
  company: Company & { website_url?: string | null },
  prefs?: UserAIPreferences | null
): Promise<BrandColors> {
  if (company.logo_url) {
    try {
      const primary = await extractDominantColorFromImageUrl(company.logo_url);
      return { primary, secondary: mixTowardSecondary(primary), source: 'logo' };
    } catch {
      /* CORS ou image invalide */
    }
  }

  const websiteUrl = company.website_url || prefs?.company_website;
  if (websiteUrl) {
    try {
      const res = await fetch(websiteUrl, {
        headers: { 'User-Agent': 'ConformiRH/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      const html = await res.text();
      const match = html.match(
        /<meta[^>]+name=["']theme-color["'][^>]+content=["'](#[0-9a-fA-F]{3,6})["']/i
      );
      if (match) {
        return { primary: match[1], secondary: '#457B9D', source: 'website' };
      }
    } catch {
      /* ignore */
    }
  }

  if (prefs?.theme_color) {
    return { primary: prefs.theme_color, secondary: '#457B9D', source: 'prefs' };
  }

  return { primary: '#1A1A2E', secondary: '#457B9D', source: 'default' };
}
