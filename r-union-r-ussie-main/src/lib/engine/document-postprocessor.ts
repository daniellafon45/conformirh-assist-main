// ═══════════════════════════════════════════
// COUCHE 7 — POST-TRAITEMENT ET ASSEMBLAGE
// Injection visuels, charts, annexes, nettoyage
// ═══════════════════════════════════════════

import type { BrandIdentity, DocumentTheme, ChartConfig, AttachmentAnalysis } from "./types";
import { renderChartToSVG } from "./chart-engine";
import { resolveTokensForExport } from "@/components/documents/headerFooterUtils";

interface PostProcessOptions {
  rawHtml: string;
  theme: DocumentTheme;
  brand: BrandIdentity;
  charts: ChartConfig[];
  attachmentAnalyses: AttachmentAnalysis[];
  logo?: string | null;
  companyName?: string;
  website?: string;
  address?: string;
  phone?: string;
  email?: string;
  customHeader?: string;
  customFooter?: string;
  hasSignatureBlock?: boolean;
  signatureLabels?: string[];
  documentTitle: string;
  documentType: string;
}

/**
 * Post-process AI-generated HTML into a complete, styled document
 */
export function postProcessDocument(options: PostProcessOptions): string {
  let html = options.rawHtml;

  // 1. Inject charts into placeholders
  html = injectCharts(html, options.charts, options.theme.chartColors);

  // 2. Clean up common AI output issues
  html = cleanupHtml(html);

  // 3. Ensure signature block exists
  if (options.hasSignatureBlock && options.signatureLabels && !html.includes("signature-section")) {
    html += buildSignatureBlock(options.signatureLabels);
  }

  // 4. Ensure legal disclaimer exists
  if (!html.includes("legal-disclaimer")) {
    html += buildLegalDisclaimer();
  }

  // 5. Generate annexes if needed
  const annexeHtml = buildAnnexes(options.attachmentAnalyses);

  return html + annexeHtml;
}

/**
 * Build the full HTML document for export (PDF/Word)
 */
export function buildExportHtml(options: PostProcessOptions & { processedContent: string }): string {
  const { processedContent, theme, logo, companyName, website, address, phone, email, customHeader, customFooter, documentTitle } = options;

  const headerHtml = buildHeaderSection(logo, companyName, website, customHeader, address, phone, email);
  const footerHtml = buildFooterSection(companyName, customFooter, address, phone, email, website, logo);

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>${documentTitle}</title>
  <style>${theme.css}</style>
</head>
<body>
  ${headerHtml}
  <div class="document-body">
    ${processedContent}
  </div>
  ${footerHtml}
</body>
</html>`;
}

// ─── Internal helpers ───────────────────

function injectCharts(html: string, charts: ChartConfig[], colors: any): string {
  for (const chart of charts) {
    const placeholder = `<div data-chart-id="${chart.id}"></div>`;
    const svg = renderChartToSVG(chart, colors);
    if (svg) {
      const chartHtml = `<div class="chart-container">
        <div class="chart-title">${chart.title}</div>
        ${svg}
      </div>`;
      html = html.replace(placeholder, chartHtml);
    }
  }
  // Remove unreplaced placeholders
  html = html.replace(/<div\s+data-chart-id="[^"]*"\s*><\/div>/g, "");
  return html;
}

function cleanupHtml(html: string): string {
  // Remove emoji/icons
  html = html.replace(/[\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]|[\u{FE00}-\u{FE0F}]|[\u{1F900}-\u{1F9FF}]/gu, "");

  // Remove decorative separators
  html = html.replace(/[═─━┈┉┄┅╌╍▬]{3,}/g, "");
  html = html.replace(/[\*]{3,}/g, "");

  // Normalize quotes to French guillemets
  html = html.replace(/"([^"]+)"/g, "« $1 »");
  
  return html;
}

function buildSignatureBlock(labels: string[]): string {
  const blocks = labels
    .map(
      (label) => `<div class="signature-block">
        <div class="role-title">${label}</div>
        <div class="signature-line"></div>
        <p style="font-size:9pt;color:#6b7280">Nom : _____________________________</p>
        <p style="font-size:9pt;color:#6b7280">Date : _____________________________</p>
      </div>`
    )
    .join("");

  return `<div class="signature-section">${blocks}</div>
    <p style="font-size:8pt;color:#9ca3af;margin-top:12px;text-align:center;font-style:italic">
      La signature atteste la réception du document et non nécessairement son approbation.
    </p>`;
}

function buildLegalDisclaimer(): string {
  return `<div class="legal-disclaimer">
    Ce document a été généré à titre de modèle. Il ne constitue pas un avis juridique. 
    L'employeur demeure responsable de la conformité avec les lois en vigueur au Québec. 
    En cas de doute, consultez un conseiller RH certifié (CRHA/CRIA) ou un avocat en droit du travail.
    Conforme aux lois québécoises en vigueur au ${new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}.
  </div>`;
}

function buildAnnexes(analyses: AttachmentAnalysis[]): string {
  const annexItems = analyses.filter(
    (a) => a.placement.startsWith("Annexe") || a.placement.includes("annexe")
  );
  if (annexItems.length === 0) return "";

  const items = annexItems
    .map(
      (a, i) => `<div class="article" style="margin-bottom:12px">
        <p><span class="article-number">Annexe ${String.fromCharCode(65 + i)}</span> : ${a.fileName}</p>
        <p style="font-size:9.5pt;color:#6b7280">Type : ${a.detectedType}</p>
      </div>`
    )
    .join("");

  return `<div class="annexe-page" style="page-break-before:always;margin-top:20px">
    <h2>ANNEXES</h2>
    ${items}
    <div class="info-box">
      Les documents listés ci-dessus font partie intégrante du présent document et ont été remis aux parties signataires.
    </div>
  </div>`;
}

function buildHeaderSection(logo?: string | null, companyName?: string, website?: string, customHeader?: string, address?: string, phone?: string, email?: string): string {
  if (customHeader) {
    return `<div class="document-header">${resolveTokensForExport(customHeader, { logo, companyName, website, address, phone, email })}</div>`;
  }
  const parts: string[] = ['<div class="document-header">'];
  if (logo) parts.push(`<img src="${logo}" style="max-height:60px;max-width:180px;margin-bottom:8px" />`);
  if (companyName) parts.push(`<div class="company-name">${companyName}</div>`);
  if (website) parts.push(`<div style="font-size:9pt;color:#6b7280">${website}</div>`);
  parts.push("</div>");
  return parts.join("");
}

function buildFooterSection(companyName?: string, customFooter?: string, address?: string, phone?: string, email?: string, website?: string, logo?: string | null): string {
  if (customFooter) {
    return `<div class="document-footer">${resolveTokensForExport(customFooter, { logo, companyName, address, phone, email, website })}</div>`;
  }
  return `<div class="document-footer">
    ${companyName ? `<span class="footer-brand">Confidentiel — ${companyName}</span>` : ""}
    <span>${new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}</span>
  </div>`;
}
