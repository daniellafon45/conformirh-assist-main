// ═══════════════════════════════════════════
// ORCHESTRATEUR CENTRAL — Document Engine
// Point d'entrée unique pour tous les générateurs
// ═══════════════════════════════════════════

import type { EngineContext, EngineResult } from "./types";
import { getApplicableClauses, getAllApplicableLaws } from "./legal-engine";
import { extractBrandIdentity } from "./brand-extractor";
import { generateDocumentTheme } from "./document-theme-generator";
import { analyzeAttachments } from "./attachment-analyzer";
import { validateDocument } from "./document-validator";
import { buildPrompt } from "./prompt-builder";
import { identifyRelevantCharts } from "./chart-engine";
import { postProcessDocument, buildExportHtml } from "./document-postprocessor";
import { logDocumentGeneration } from "./audit-logger";
import { supabase } from "@/integrations/supabase/client";

/**
 * PHASE 1: Prepare — Run layers 1-6 client-side before calling AI
 */
export function prepareDocumentContext(context: EngineContext): EngineResult {
  const { documentType, formData, companyProfile, attachments } = context;
  const { employeeCount, annualPayroll, sector } = companyProfile;

  // Couche 1 — Analyse légale
  const legalClauses = getApplicableClauses(employeeCount, annualPayroll, documentType);

  // Couche 2 — Identité visuelle
  const brand = extractBrandIdentity(sector, context.logo, companyProfile.website);

  // Couche 2D — Thème documentaire
  const theme = generateDocumentTheme(brand);

  // Couche 3 — Analyse des pièces jointes
  const attachmentAnalyses = analyzeAttachments(attachments, documentType);

  // Couche 4 — Validation
  const validation = validateDocument(documentType, formData, employeeCount, attachmentAnalyses);

  // Couche 6 — Graphiques pertinents
  const charts = identifyRelevantCharts(documentType, formData);

  // Couche 5 — Prompt dynamique
  const prompt = buildPrompt(context, legalClauses, brand, attachmentAnalyses, charts);

  return {
    legalClauses,
    validations: validation.results,
    brand,
    theme,
    attachmentAnalyses,
    charts,
    prompt,
    hasBlockingErrors: validation.hasBlockingErrors,
  };
}

/**
 * PHASE 2: Generate — Call AI via edge function
 */
export async function generateDocument(
  context: EngineContext,
  engineResult: EngineResult
): Promise<{ content: string; mode: "ia" | "fallback" }> {
  try {
    const { data: result, error } = await supabase.functions.invoke("generate-document", {
      body: {
        systemPrompt: engineResult.prompt.system,
        userPrompt: engineResult.prompt.user,
        documentType: context.documentType,
        documentTitle: context.documentTitle,
      },
    });

    if (error) throw error;
    if (result?.error) throw new Error(result.error);

    const rawHtml = result.document as string;

    // Couche 7 — Post-traitement
    const processedContent = postProcessDocument({
      rawHtml,
      theme: engineResult.theme,
      brand: engineResult.brand,
      charts: engineResult.charts,
      attachmentAnalyses: engineResult.attachmentAnalyses,
      logo: context.logo,
      companyName: context.formData.companyName || context.formData.employerName || (context.companyProfile as any).companyName,
      website: context.companyProfile.website,
      address: context.companyProfile.address,
      phone: context.companyProfile.phone,
      email: context.companyProfile.email,
      customHeader: context.companyProfile.customHeader,
      customFooter: context.companyProfile.customFooter,
      hasSignatureBlock: context.hasSignatureBlock,
      signatureLabels: context.signatureLabels,
      documentTitle: context.documentTitle,
      documentType: context.documentType,
    });

    // Audit
    logDocumentGeneration({
      documentType: context.documentType,
      documentTitle: context.documentTitle,
      employeeCount: context.companyProfile.employeeCount,
      sector: context.companyProfile.sector,
      lawsApplied: engineResult.legalClauses.map((c) => c.code),
      brandSource: engineResult.brand.source,
      chartsGenerated: engineResult.charts.map((c) => c.id),
      attachmentsUsed: context.attachments.map((a) => a.name),
      mode: "ia",
    });

    return { content: processedContent, mode: "ia" };
  } catch (err) {
    console.error("Document generation failed, using fallback:", err);

    // Fallback: return a basic structured document
    const fallbackContent = buildFallbackDocument(context, engineResult);

    logDocumentGeneration({
      documentType: context.documentType,
      documentTitle: context.documentTitle,
      employeeCount: context.companyProfile.employeeCount,
      sector: context.companyProfile.sector,
      lawsApplied: engineResult.legalClauses.map((c) => c.code),
      brandSource: engineResult.brand.source,
      chartsGenerated: [],
      attachmentsUsed: context.attachments.map((a) => a.name),
      mode: "fallback",
    });

    return { content: fallbackContent, mode: "fallback" };
  }
}

/**
 * PHASE 3: Export — Build full HTML for PDF/Word
 */
export function buildExportDocument(
  processedContent: string,
  context: EngineContext,
  engineResult: EngineResult
): string {
  return buildExportHtml({
    processedContent,
    rawHtml: processedContent,
    theme: engineResult.theme,
    brand: engineResult.brand,
    charts: engineResult.charts,
    attachmentAnalyses: engineResult.attachmentAnalyses,
    logo: context.logo,
    companyName: context.formData.companyName || context.formData.employerName || (context.companyProfile as any).companyName,
    website: context.companyProfile.website,
    address: context.companyProfile.address,
    phone: context.companyProfile.phone,
    email: context.companyProfile.email,
    customHeader: context.companyProfile.customHeader,
    customFooter: context.companyProfile.customFooter,
    hasSignatureBlock: context.hasSignatureBlock,
    signatureLabels: context.signatureLabels,
    documentTitle: context.documentTitle,
    documentType: context.documentType,
  });
}

// ─── Fallback document ──────────────────

function buildFallbackDocument(context: EngineContext, engineResult: EngineResult): string {
  const { documentTitle, formData } = context;
  const parts: string[] = [];

  parts.push(`<h1>${documentTitle.toUpperCase()}</h1>`);
  parts.push(`<p style="text-align:center;color:#6b7280;font-size:10pt">Date : ${new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}</p>`);

  // Build sections from form data
  for (const [key, val] of Object.entries(formData)) {
    if (!val || val === "" || val === false) continue;
    if (Array.isArray(val)) continue;
    const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
    parts.push(`<p><strong>${label} :</strong> ${String(val)}</p>`);
  }

  // Add legal clauses
  if (engineResult.legalClauses.length > 0) {
    parts.push(`<h2>CLAUSES LÉGALES</h2>`);
    engineResult.legalClauses.forEach((clause, i) => {
      parts.push(`<div class="article"><p><span class="article-number">Article ${i + 1}.</span> ${clause.clause}</p></div>`);
    });
  }

  // Signature block
  if (context.hasSignatureBlock && context.signatureLabels) {
    const blocks = context.signatureLabels
      .map((l) => `<div class="signature-block"><div class="role-title">${l}</div><div class="signature-line"></div><p style="font-size:9pt;color:#6b7280">Nom : _______________</p><p style="font-size:9pt;color:#6b7280">Date : _______________</p></div>`)
      .join("");
    parts.push(`<div class="signature-section">${blocks}</div>`);
  }

  parts.push(`<div class="legal-disclaimer">Ce document a été généré en mode standard. Conforme mais moins personnalisé. Réessayez dans quelques instants pour une génération IA complète.</div>`);

  return parts.join("");
}
