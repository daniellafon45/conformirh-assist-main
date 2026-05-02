import { marked } from 'marked';
import type { BrandColors } from '@/lib/brand-colors';
import type { Company } from '@/types/database';
import type { ResolvedHeaderFooter } from '@/lib/resolve-header-footer';

function cssEscapeContent(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
}

export async function generatePDF(
  markdown: string,
  resolved: ResolvedHeaderFooter,
  company: Company,
  brandColors: BrandColors
): Promise<ArrayBuffer> {
  const bodyHTML = await marked.parse(markdown, { async: true });
  const hl = cssEscapeContent(resolved.header.left);
  const hc = cssEscapeContent(resolved.header.center);
  const hr = cssEscapeContent(resolved.header.right);
  const fl = cssEscapeContent(resolved.footer.left);
  const fr = cssEscapeContent(resolved.footer.right);

  const fullHTML = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    @page {
      margin: 48px 72px;
      @top-left   { content: "${hl}"; font-size: 9pt; color: #9CA3AF; }
      @top-center { content: "${hc}"; font-size: 9pt; color: #9CA3AF; }
      @top-right  { content: "${hr}"; font-size: 9pt; color: #9CA3AF; }
      @bottom-left { content: "${fl}"; font-size: 8pt; color: #9CA3AF; }
      @bottom-center { content: counter(page) " / " counter(pages); font-size: 8pt; color: #9CA3AF; }
      @bottom-right { content: "${fr}"; font-size: 8pt; color: #9CA3AF; }
    }
    body {
      font-family: 'Times New Roman', serif;
      font-size: 11pt;
      line-height: 1.7;
      color: #1a1a1a;
    }
    h1 {
      font-size: 18pt;
      font-weight: 700;
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${brandColors.primary};
      border-bottom: 2px solid ${brandColors.primary};
      padding-bottom: 12px;
      margin-bottom: 32px;
    }
    h2 {
      font-size: 12pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: ${brandColors.primary};
      margin-top: 28px;
    }
    h3 { font-size: 11pt; font-weight: 700; }
    p { margin-bottom: 12px; text-align: justify; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th {
      background: ${brandColors.primary};
      color: white;
      padding: 8px 12px;
    }
    td {
      padding: 8px 12px;
      border: 1px solid #D1D5DB;
    }
    tr:nth-child(even) td { background: #F9FAFB; }
    hr {
      border: none;
      border-top: 1px solid #374151;
      width: 200px;
      margin: 40px 0 4px 0;
    }
    blockquote {
      background: #FEF3C7;
      border-left: 4px solid #F59E0B;
      padding: 16px 20px;
      margin: 24px 0;
    }
    ${company.logo_url ? `
    .cover-logo {
      max-width: 180px;
      max-height: 80px;
      margin: 0 auto 24px auto;
      display: block;
    }` : ''}
  </style>
</head>
<body>
  ${company.logo_url ? `<img src="${company.logo_url}" class="cover-logo" alt="${company.name.replace(/"/g, '&quot;')}">` : ''}
  ${bodyHTML}
</body>
</html>`;

  const apiKey = import.meta.env.VITE_DOCRAPTOR_API_KEY;
  if (!apiKey) {
    throw new Error('VITE_DOCRAPTOR_API_KEY manquante pour export PDF');
  }

  const response = await fetch('https://docraptor.com/docs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_credentials: apiKey,
      doc: {
        test: import.meta.env.MODE !== 'production',
        document_type: 'pdf',
        document_content: fullHTML,
        prince_options: {
          media: 'print',
          baseurl: typeof window !== 'undefined' ? window.location.origin : 'https://conformirh.com',
        },
      },
    }),
  });

  if (!response.ok) {
    const t = await response.text();
    throw new Error(`DocRaptor: ${response.status} ${t}`);
  }

  return await response.arrayBuffer();
}
