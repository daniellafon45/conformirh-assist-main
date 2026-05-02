// ═══════════════════════════════════════════
// COUCHE 1 — MOTEUR D'ANALYSE LÉGALE
// Matrice légale complète des seuils québécois
// ═══════════════════════════════════════════

import type { LegalClause, ValidationResult } from "./types";

interface LegalMatrixEntry {
  label: string;
  laws: LegalClause[];
}

const EMPLOYEE_THRESHOLDS: Record<number, LegalMatrixEntry> = {
  1: {
    label: "Toutes les entreprises",
    laws: [
      {
        code: "LNT-81.19",
        name: "Loi sur les normes du travail, art. 81.19",
        obligation: "Politique anti-harcèlement obligatoire",
        clause: `L'employeur s'engage à maintenir un milieu de travail exempt de harcèlement psychologique et de violence à caractère sexuel, conformément aux articles 81.18 à 81.20 de la Loi sur les normes du travail et à la Loi 42.`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "politique-harcelement", "programme-sst"],
      },
      {
        code: "LOI27-RPS",
        name: "Loi 27 — LMRSST, en vigueur octobre 2025",
        obligation: "Plan d'action SST incluant les RPS",
        clause: `L'employeur s'engage à identifier, documenter et prévenir les risques psychosociaux (RPS) conformément à la Loi 27, en vigueur depuis octobre 2025.`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "programme-sst", "politique-teletravail"],
      },
      {
        code: "LNT-82.1",
        name: "LNT art. 82.1 — Préavis de cessation d'emploi",
        obligation: "Préavis selon ancienneté",
        clause: `Le préavis de fin d'emploi est accordé conformément à l'article 82 de la Loi sur les normes du travail.`,
        documentTypes: ["demission", "licenciement"],
      },
      {
        code: "LOI25-PRP",
        name: "Loi 25 — Protection des renseignements personnels",
        obligation: "Politique PRP obligatoire",
        clause: `L'employeur s'engage à protéger les renseignements personnels conformément à la Loi 25 et à la Loi 5 (juillet 2025).`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "politique-prp", "politique-teletravail"],
      },
    ],
  },
  10: {
    label: "10+ employés",
    laws: [
      {
        code: "LES-EQUITE",
        name: "Loi sur l'équité salariale",
        clause: `L'employeur est assujetti à la Loi sur l'équité salariale et s'engage à réaliser ou maintenir l'équité salariale conformément aux exigences de la CNESST.`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "description-poste"],
      },
      {
        code: "RVER",
        name: "Loi sur les RVER",
        clause: `L'employeur offre à ses employés admissibles l'accès à un régime volontaire d'épargne-retraite (RVER).`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "licenciement"],
      },
    ],
  },
  20: {
    label: "20+ employés",
    laws: [
      {
        code: "LSST-COMITE",
        name: "LSST / Loi 27 — Comité SST paritaire",
        clause: `L'employeur maintient un comité SST paritaire se réunissant au minimum trimestriellement.`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "programme-sst"],
      },
    ],
  },
  25: {
    label: "25+ employés",
    laws: [
      {
        code: "CLF-FRANCISATION",
        name: "Charte de la langue française (seuil 25, juin 2025)",
        clause: `L'employeur respecte ses obligations de francisation auprès de l'OQLF.`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "description-poste"],
      },
    ],
  },
};

const PAYROLL_THRESHOLDS: Record<number, LegalMatrixEntry> = {
  2000000: {
    label: "Masse salariale > 2M$",
    laws: [
      {
        code: "LOI90-1PCT",
        name: "Loi du 1% — Loi sur les compétences",
        clause: `L'employeur investit annuellement au moins 1% de sa masse salariale en formation et déclare ces dépenses à Revenu Québec.`,
        documentTypes: ["contrat-cdi", "contrat-cdd", "plan-formation", "licenciement"],
      },
    ],
  },
};

const NOTICE_TABLE: Record<string, string> = {
  "< 3 mois": "1 semaine",
  "3 mois – 1 an": "2 semaines",
  "1 – 5 ans": "4 semaines",
  "5 – 10 ans": "6 semaines",
  "> 10 ans": "8 semaines",
};

// ─── Public API ────────────────────────────

export function getApplicableClauses(
  employeeCount: number,
  annualPayroll: number,
  documentType: string
): LegalClause[] {
  const clauses: LegalClause[] = [];

  for (const [threshold, entry] of Object.entries(EMPLOYEE_THRESHOLDS)) {
    if (employeeCount >= Number(threshold)) {
      for (const law of entry.laws) {
        if (law.documentTypes.includes(documentType) || law.documentTypes.includes("*")) {
          clauses.push(law);
        }
      }
    }
  }

  for (const [threshold, entry] of Object.entries(PAYROLL_THRESHOLDS)) {
    if (annualPayroll >= Number(threshold)) {
      for (const law of entry.laws) {
        if (law.documentTypes.includes(documentType) || law.documentTypes.includes("*")) {
          clauses.push(law);
        }
      }
    }
  }

  return clauses;
}

export function getAllApplicableLaws(employeeCount: number, annualPayroll: number): string[] {
  const laws: string[] = [];
  for (const [threshold, entry] of Object.entries(EMPLOYEE_THRESHOLDS)) {
    if (employeeCount >= Number(threshold)) {
      laws.push(...entry.laws.map((l) => `${l.code} — ${l.name}`));
    }
  }
  for (const [threshold, entry] of Object.entries(PAYROLL_THRESHOLDS)) {
    if (annualPayroll >= Number(threshold)) {
      laws.push(...entry.laws.map((l) => `${l.code} — ${l.name}`));
    }
  }
  return laws;
}

export function getNoticeTable(): Record<string, string> {
  return NOTICE_TABLE;
}

// ─── Validation Rules ──────────────────────

export function validateFormData(
  documentType: string,
  formData: Record<string, any>,
  employeeCount: number
): ValidationResult[] {
  const results: ValidationResult[] = [];

  // CDI / CDD validations
  if (documentType === "contrat-cdi" || documentType === "contrat-cdd") {
    const salaryStr = formData.salary || "";
    const hourlyMatch = salaryStr.match(/([\d,.]+)\s*\$?\s*\/?\s*h/i);
    if (hourlyMatch) {
      const hourly = parseFloat(hourlyMatch[1].replace(",", "."));
      if (hourly < 16.10) {
        results.push({
          rule: "SALAIRE_MINIMUM",
          passed: false,
          message: "Salaire inférieur au minimum légal (16,10 $/h, mai 2025).",
          severity: "BLOQUANT",
        });
      }
    }

    const probation = formData.probationPeriod || "";
    const monthMatch = probation.match(/(\d+)\s*mois/i);
    if (monthMatch && parseInt(monthMatch[1]) > 3) {
      results.push({
        rule: "PERIODE_ESSAI_MAX",
        passed: false,
        message: "Période d'essai supérieure à 3 mois non conforme à la LNT.",
        severity: "BLOQUANT",
      });
    }
  }

  // Licenciement validation
  if (documentType === "licenciement") {
    const motif = formData.terminationReason || formData.optionalReason || "";
    if (/faute|disciplin|congédié/i.test(motif)) {
      results.push({
        rule: "MOTIF_NON_DISCIPLINAIRE",
        passed: false,
        message: "Motif disciplinaire détecté dans un formulaire de licenciement. Utilisez plutôt un avis disciplinaire.",
        severity: "AVERTISSEMENT",
      });
    }
  }

  // Avis disciplinaire
  if (documentType === "avis-disciplinaire") {
    const desc = formData.incidentDescription || "";
    if (desc.length > 0 && desc.length < 100) {
      results.push({
        rule: "FAITS_SUFFISANTS",
        passed: false,
        message: "Description des faits trop courte pour résister à une contestation devant le TAT. Ajoutez plus de détails factuels.",
        severity: "AVERTISSEMENT",
      });
    }
  }

  return results;
}
