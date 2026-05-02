// ═══════════════════════════════════════════
// COUCHE 2D — GÉNÉRATION DU THÈME DOCUMENTAIRE
// CSS complet pour le document généré
// ═══════════════════════════════════════════

import type { BrandIdentity, DocumentTheme } from "./types";

function lightenColor(hex: string, factor: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.round(r + (255 - r) * factor);
  const lg = Math.round(g + (255 - g) * factor);
  const lb = Math.round(b + (255 - b) * factor);
  return `#${lr.toString(16).padStart(2, "0")}${lg.toString(16).padStart(2, "0")}${lb.toString(16).padStart(2, "0")}`;
}

function getContrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? "#1a1a1a" : "#ffffff";
}

export function generateDocumentTheme(brand: BrandIdentity): DocumentTheme {
  const headerTextColor = getContrastColor(brand.primaryColor);
  const bodyFont =
    brand.style === "moderne" ? "Calibri, Arial, sans-serif" : "Georgia, 'Times New Roman', serif";

  const css = `
    :root {
      --brand-primary: ${brand.primaryColor};
      --brand-secondary: ${brand.secondaryColor};
      --brand-accent: ${brand.accentColor};
      --brand-bg: ${brand.backgroundColor};
      --brand-text-on-primary: ${headerTextColor};
      --brand-font: ${brand.fontFamily}, ${brand.fontFamilyFallback};
    }

    @page {
      margin: 25mm 25mm 20mm 25mm;
      size: A4;
    }

    body {
      font-family: var(--brand-font), Calibri, Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #1a1a1a;
      background: white;
    }

    .document-header {
      border-bottom: 3px solid var(--brand-primary);
      padding-bottom: 16px;
      margin-bottom: 24px;
    }

    .document-header .company-name {
      color: var(--brand-primary);
      font-family: var(--brand-font);
      font-size: 14pt;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    .document-title, h1 {
      color: var(--brand-primary);
      font-family: var(--brand-font);
      font-size: 16pt;
      font-weight: 700;
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 24px 0 8px 0;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--brand-secondary);
    }

    .section-title, h2 {
      color: var(--brand-primary);
      font-family: var(--brand-font);
      font-size: 12pt;
      font-weight: 700;
      margin-top: 20px;
      margin-bottom: 8px;
      padding-left: 10px;
      border-left: 4px solid var(--brand-accent);
    }

    h3 {
      color: var(--brand-secondary);
      font-size: 11pt;
      font-weight: 600;
      margin-top: 14px;
    }

    .document-body {
      font-family: ${bodyFont};
      font-size: 11pt;
      line-height: 1.6;
      color: #1a1a1a;
      text-align: justify;
    }

    .article { margin-bottom: 16px; }
    .article-number { color: var(--brand-primary); font-weight: 700; }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 10pt;
    }

    thead tr {
      background-color: var(--brand-primary);
      color: var(--brand-text-on-primary);
    }

    thead th {
      padding: 10px 12px;
      text-align: left;
      font-weight: 600;
      font-family: var(--brand-font);
    }

    tbody tr:nth-child(even) { background-color: ${lightenColor(brand.primaryColor, 0.95)}; }
    tbody tr:nth-child(odd) { background-color: #ffffff; }

    tbody td {
      padding: 8px 12px;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: top;
    }

    .info-box {
      background-color: ${lightenColor(brand.primaryColor, 0.95)};
      border-left: 4px solid var(--brand-accent);
      padding: 12px 16px;
      margin: 16px 0;
      border-radius: 0 4px 4px 0;
      font-size: 10pt;
    }

    .legal-warning {
      background-color: #fefce8;
      border-left: 4px solid #f59e0b;
      padding: 10px 14px;
      margin: 12px 0;
      font-size: 9.5pt;
      color: #78350f;
    }

    .signature-section {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid var(--brand-primary);
      display: flex;
      justify-content: space-between;
      gap: 40px;
    }

    .signature-block { flex: 1; min-width: 200px; }

    .signature-block .role-title {
      color: var(--brand-primary);
      font-weight: 700;
      font-size: 10pt;
      margin-bottom: 30px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .signature-line {
      border-bottom: 1px solid #374151;
      margin-bottom: 6px;
      height: 40px;
    }

    .document-footer {
      border-top: 2px solid var(--brand-primary);
      padding-top: 8px;
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
      font-size: 8pt;
      color: #6b7280;
    }

    .document-footer .footer-brand {
      color: var(--brand-primary);
      font-weight: 600;
    }

    .legal-disclaimer {
      font-size: 8pt;
      color: #9ca3af;
      text-align: center;
      margin-top: 30px;
      padding-top: 10px;
      border-top: 1px solid #e5e7eb;
      font-style: italic;
    }

    .compliance-badge {
      display: inline-block;
      background-color: var(--brand-primary);
      color: var(--brand-text-on-primary);
      font-size: 7.5pt;
      padding: 3px 8px;
      border-radius: 3px;
      font-weight: 600;
      letter-spacing: 0.05em;
      margin-left: 8px;
    }

    .chart-container {
      margin: 20px 0;
      padding: 16px;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      background: #fafafa;
    }

    .chart-title {
      color: var(--brand-primary);
      font-size: 11pt;
      font-weight: 700;
      margin-bottom: 12px;
      text-align: center;
    }

    .chart-caption {
      font-size: 8.5pt;
      color: #6b7280;
      text-align: center;
      margin-top: 8px;
      font-style: italic;
    }

    .annexe-page { page-break-before: always; margin-top: 20px; }
  `;

  return {
    css,
    chartColors: {
      primary: brand.primaryColor,
      secondary: brand.secondaryColor,
      accent: brand.accentColor,
      light: lightenColor(brand.primaryColor, 0.7),
      veryLight: lightenColor(brand.primaryColor, 0.9),
      grid: "#e5e7eb",
      text: "#374151",
    },
  };
}
