// ═══════════════════════════════════════════
// COUCHE 3 — ANALYSE INTELLIGENTE DES PIÈCES JOINTES
// ═══════════════════════════════════════════

import type { AttachmentAnalysis } from "./types";

interface AttachmentInput {
  name: string;
  type: string;
  size: number;
}

interface PlacementRule {
  pattern: RegExp;
  detectedType: string;
  placement: string;
  instruction: string;
  documentTypes?: string[];
}

const PLACEMENT_RULES: PlacementRule[] = [
  // Visual
  {
    pattern: /logo/i,
    detectedType: "Logo",
    placement: "En-tête — gauche",
    instruction: "Logo en haut à gauche du document, proportions maintenues, max 180x80px.",
  },
  {
    pattern: /signature/i,
    detectedType: "Signature numérisée",
    placement: "Bloc de signature — employeur",
    instruction: "Signature numérisée sur la ligne de signature employeur.",
  },
  {
    pattern: /tampon|stamp|cachet/i,
    detectedType: "Tampon / cachet",
    placement: "Bas du document",
    instruction: "Tampon en bas à droite du document.",
  },
  // Textual documents
  {
    pattern: /cv|curriculum|résumé|resume/i,
    detectedType: "CV du candidat",
    placement: "Annexe référencée dans le corps",
    instruction: "Extraire nom, adresse, formation, expérience. Utiliser le nom exact pour l'en-tête. Référencer la fiche comme annexe.",
  },
  {
    pattern: /contrat|contract/i,
    detectedType: "Contrat précédent",
    placement: "Référencé dans les clauses",
    instruction: "Extraire date d'entrée originale, salaire initial, clauses spéciales. Calculer la durée de service pour le préavis légal.",
  },
  {
    pattern: /incident|rapport/i,
    detectedType: "Rapport d'incident",
    placement: "Intégré dans l'Exposé des faits",
    instruction: "Extraire dates, faits, témoins, mesures immédiates. Intégrer dans l'Exposé des faits en citant le rapport. Ajouter en annexe.",
  },
  {
    pattern: /évaluation|evaluation|rendement/i,
    detectedType: "Évaluation précédente",
    placement: "Référencé dans le suivi de performance",
    instruction: "Extraire objectifs non atteints, note globale, date. Référencer directement pour établir la continuité du suivi.",
  },
  {
    pattern: /paie|pay|relevé|releve|salaire/i,
    detectedType: "Relevé de paie",
    placement: "Base de calcul de l'indemnité",
    instruction: "Extraire salaire réel, avantages, cumul. Utiliser pour calculer précisément l'indemnité de départ.",
  },
  {
    pattern: /fiche.*(poste|emploi)|job.*description|description.*(poste|tâche)/i,
    detectedType: "Fiche de poste",
    placement: "Annexe référencée",
    instruction: "Extraire titre officiel, responsabilités, indicateurs de performance. Référencer comme annexe dans le contrat.",
  },
  {
    pattern: /politique|policy/i,
    detectedType: "Politique existante",
    placement: "Document de référence",
    instruction: "Utiliser comme base de contenu pour la mise à jour ou la complétion du document.",
  },
];

/**
 * Analyze attachments and determine their placement in the document
 */
export function analyzeAttachments(
  attachments: AttachmentInput[],
  documentType: string
): AttachmentAnalysis[] {
  if (!attachments || attachments.length === 0) return [];

  return attachments.map((attachment, index) => {
    const fileName = attachment.name.toLowerCase();
    const ext = fileName.split(".").pop() || "";
    const isImage = ["jpg", "jpeg", "png", "webp", "svg", "gif"].includes(ext);

    // Try to match a placement rule
    const matchedRule = PLACEMENT_RULES.find((rule) => rule.pattern.test(fileName));

    if (matchedRule) {
      return {
        fileName: attachment.name,
        detectedType: matchedRule.detectedType,
        placement: matchedRule.placement,
        instruction: matchedRule.instruction,
      };
    }

    // Default classification by file type
    if (isImage) {
      return {
        fileName: attachment.name,
        detectedType: "Image / Document visuel",
        placement: `Annexe ${String.fromCharCode(65 + index)}`,
        instruction: "Image jointe en annexe du document, référencée dans le corps du texte.",
      };
    }

    return {
      fileName: attachment.name,
      detectedType: "Document complémentaire",
      placement: `Annexe ${String.fromCharCode(65 + index)}`,
      instruction: "Document joint en annexe. Référencer dans le corps du texte aux endroits pertinents.",
    };
  });
}

/**
 * Build attachment context string for the AI prompt
 */
export function buildAttachmentContext(analyses: AttachmentAnalysis[]): string {
  if (analyses.length === 0) return "";

  const items = analyses
    .map(
      (a, i) =>
        `${i + 1}. "${a.fileName}" — Type détecté : ${a.detectedType}
   Placement prévu : ${a.placement}
   Instructions : ${a.instruction}`
    )
    .join("\n\n");

  return `PIÈCES JOINTES ANALYSÉES (${analyses.length} fichier${analyses.length > 1 ? "s" : ""}) :

${items}

RÈGLES D'INTÉGRATION DES PIÈCES JOINTES :
- Mentionner chaque pièce jointe comme annexe référencée dans le corps du document (ex: « tel que décrit à l'Annexe A »).
- Ne jamais utiliser de formulations comme « selon le fichier uploadé ». Écrire comme si les documents ont été personnellement consultés.
- Les pièces jointes textuelles sont résumées et intégrées naturellement dans le flux du document.`;
}
