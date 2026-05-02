// ═══════════════════════════════════════════
// COUCHE 4 — ENRICHISSEMENT CONTEXTUEL ET VALIDATION
// Validation croisée formulaire + pièces jointes
// ═══════════════════════════════════════════

import type { ValidationResult, AttachmentAnalysis } from "./types";
import { validateFormData } from "./legal-engine";

export interface ValidationSummary {
  results: ValidationResult[];
  hasBlockingErrors: boolean;
  enrichments: string[];
}

/**
 * Run all validations and enrichments
 */
export function validateDocument(
  documentType: string,
  formData: Record<string, any>,
  employeeCount: number,
  attachmentAnalyses: AttachmentAnalysis[]
): ValidationSummary {
  const results: ValidationResult[] = [];
  const enrichments: string[] = [];

  // Run legal validations from legal engine
  const legalResults = validateFormData(documentType, formData, employeeCount);
  results.push(...legalResults);

  // Enrichment: count useful attachments
  if (attachmentAnalyses.length > 0) {
    const annexeCount = attachmentAnalyses.filter(
      (a) => a.placement.startsWith("Annexe") || a.placement.includes("annexe")
    ).length;
    enrichments.push(
      `${attachmentAnalyses.length} pièce${attachmentAnalyses.length > 1 ? "s" : ""} jointe${attachmentAnalyses.length > 1 ? "s" : ""} analysée${attachmentAnalyses.length > 1 ? "s" : ""} et prête${attachmentAnalyses.length > 1 ? "s" : ""} à intégrer.`
    );
    if (annexeCount > 0) {
      enrichments.push(`${annexeCount} annexe${annexeCount > 1 ? "s" : ""} sera${annexeCount > 1 ? "ont" : ""} générée${annexeCount > 1 ? "s" : ""}.`);
    }
  }

  // Date coherence checks
  if (formData.startDate && formData.endDate) {
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    if (end <= start) {
      results.push({
        rule: "DATE_COHERENCE",
        passed: false,
        message: "La date de fin est antérieure ou égale à la date de début.",
        severity: "BLOQUANT",
      });
    }
  }

  // Check required fields completeness for better generation
  const requiredFieldsFilled = Object.entries(formData).filter(
    ([_, v]) => v && v !== "" && v !== false
  ).length;
  if (requiredFieldsFilled < 3) {
    results.push({
      rule: "CHAMPS_INSUFFISANTS",
      passed: false,
      message: "Trop peu de champs remplis pour générer un document de qualité. Remplissez au minimum les champs obligatoires.",
      severity: "AVERTISSEMENT",
    });
  }

  const hasBlockingErrors = results.some((r) => !r.passed && r.severity === "BLOQUANT");

  return { results, hasBlockingErrors, enrichments };
}
