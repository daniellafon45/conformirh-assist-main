// ═══════════════════════════════════════════
// COUCHE 5 — CONSTRUCTION DU PROMPT DYNAMIQUE
// Assemblage intelligent du prompt pour l'IA
// ═══════════════════════════════════════════

import type { LegalClause, BrandIdentity, AttachmentAnalysis, ChartConfig, EngineContext, KnowledgeBaseData } from "./types";
import { buildBrandContext } from "./brand-extractor";
import { buildAttachmentContext } from "./attachment-analyzer";

interface PromptParts {
  system: string;
  user: string;
}

/**
 * Build the complete system + user prompt for document generation
 */
export function buildPrompt(
  context: EngineContext,
  legalClauses: LegalClause[],
  brand: BrandIdentity,
  attachmentAnalyses: AttachmentAnalysis[],
  charts: ChartConfig[]
): PromptParts {
  const { documentType, documentTitle, formData, companyProfile, promptInstructions, hasSignatureBlock, signatureLabels, knowledgeBase, userProfile } = context;
  const emp = companyProfile.employeeCount || 0;
  const payroll = companyProfile.annualPayroll || 0;
  const isEmployee = userProfile === "employee";

  // ─── System prompt ────────────────────
  const clausesList = legalClauses.length > 0
    ? legalClauses.map((c) => `- ${c.code} — ${c.name} : ${c.clause}`).join("\n")
    : "Aucune clause spécifique identifiée pour ce profil.";

  const brandContext = buildBrandContext(brand);

  const chartPlaceholders = charts.length > 0
    ? `\nGRAPHIQUES À INCLURE :\n${charts.map((c) => `- <div data-chart-id="${c.id}"></div> — ${c.title} (placer ${c.placement})`).join("\n")}\nPlace ces balises exactement dans le HTML aux endroits indiqués.`
    : "";

  // ─── Profile context ─────────────────
  const profileContext = buildProfileContext(isEmployee, documentType);

  const system = `Tu es un professionnel RH senior et expert en droit du travail québécois avec 15 ans d'expérience. Tu rédiges des documents officiels pour PME.

${profileContext}

LOIS APPLICABLES POUR CE DOCUMENT ET CE PROFIL :
${clausesList}

${brandContext}

PROFIL LÉGAL :
${emp} employés — Masse salariale : ${payroll > 0 ? payroll.toLocaleString("fr-CA") + " $" : "non spécifiée"}
Secteur : ${companyProfile.sector || "non spécifié"}

CLAUSES LÉGALES OBLIGATOIRES À INTÉGRER :
${legalClauses.filter((c) => c.obligation).map((c) => `- ${c.obligation} (${c.code})`).join("\n") || "Aucune obligation spécifique."}
${chartPlaceholders}

RÈGLES ABSOLUES :
1. Prose et articles numérotés uniquement. Aucune liste à puces ni tiret.
2. Référencer les articles de loi dans les clauses (ex: « conformément à l'article 81.19 de la LNT »).
3. Utiliser uniquement les données du formulaire et des pièces jointes. Ne jamais inventer.
4. Intégrer les pièces jointes naturellement, sans formulation maladroite comme « selon le fichier uploadé ». Écrire comme si on avait personnellement consulté ces documents.
5. Utiliser les classes HTML du thème visuel : section-title, article, article-number, info-box, legal-warning, signature-section, signature-block, compliance-badge.
6. Placer les chart-placeholder (balises <div data-chart-id="...">) aux endroits logiques dans le flux du texte.
7. Ne jamais afficher le nombre d'employés ni la masse salariale dans le document.
8. Aucune icône, aucun emoji, aucun symbole, aucun séparateur décoratif (═══, ───, ***, etc.).
9. Le contenu doit être en HTML sémantique valide (h1, h2, h3, p, table, div avec classes).
10. Commence par un <h1> contenant le titre du document en majuscules.
11. ${isEmployee
    ? "Ton adapté : déclaratif et factuel pour les déclarations, respectueux et direct pour les demandes, professionnel pour les rapports."
    : "Ton adapté : factuel et neutre pour les disciplinaires, chaleureux pour les offres, structuré et précis pour les politiques et contrats."}
12. Les instructions de la base de connaissances priment sur le style par défaut mais JAMAIS sur les obligations légales (LNT, LSST, etc.).
${isEmployee ? `
RÈGLE PROFIL EMPLOYÉ — NON NÉGOCIABLE :
Ce document est rédigé PAR un employé, PAS par l'employeur.
INTERDIT en mode Employé :
- "L'employeur rappelle..."
- "L'employé s'engage à améliorer..."
- "L'employé est tenu de..."
- "Il est rappelé à l'employé..."
- Clauses disciplinaires imposées
- Ton autoritaire ou moralisateur
- Articles de loi utilisés pour contraindre l'employé
- Référence au Code civil pour les obligations de l'employé envers l'employeur
OBLIGATOIRE en mode Employé :
- Première personne : "je", "je soussigné(e)"
- Ouverture : "Je soussigné(e), [NOM], [POSTE], déclare / atteste / sollicite / certifie..."
- Ton déclaratif et factuel
- L'employé décrit sa situation objectivement
- Les références légales servent à PROTÉGER l'employé, pas à le contraindre
- Le document se termine par une demande d'approbation respectueuse au superviseur
` : ""}
${buildKnowledgeBaseSection(knowledgeBase)}`;

  // ─── User prompt ──────────────────────
  const formSummary = Object.entries(formData)
    .filter(([_, v]) => v && v !== "" && v !== false)
    .map(([key, val]) => {
      const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (s: string) => s.toUpperCase());
      if (Array.isArray(val)) return `${label}: ${JSON.stringify(val)}`;
      return `${label}: ${val}`;
    })
    .join("\n");

  const attachmentContext = buildAttachmentContext(attachmentAnalyses);

  const signatureBlock = hasSignatureBlock && signatureLabels
    ? `\n\nBLOCS DE SIGNATURE (utilise la classe HTML "signature-section" avec des "signature-block" pour chaque signataire) :\n${signatureLabels.map((l: string) => `- ${l}: Nom / Titre / Signature / Date`).join("\n")}\nInclure la mention: "La signature atteste la réception du document et non nécessairement son approbation."`
    : "";

  const user = `Rédige un document professionnel de type "${documentTitle}" en HTML sémantique.
${isEmployee ? `\nPERSPECTIVE : Ce document est rédigé PAR l'employé, à la première personne (je soussigné(e)). Adopte le point de vue de l'employé.\n` : ""}
INSTRUCTIONS SPÉCIFIQUES AU TYPE DE DOCUMENT :
${promptInstructions}

DONNÉES DU FORMULAIRE :
${formSummary}
${attachmentContext}
${signatureBlock}

MENTION LÉGALE OBLIGATOIRE EN FIN DE DOCUMENT (utilise la classe "legal-disclaimer") :
"Ce document a été généré à titre de modèle. Il ne constitue pas un avis juridique. L'employeur demeure responsable de la conformité avec les lois en vigueur au Québec. En cas de doute, consultez un conseiller RH certifié (CRHA/CRIA) ou un avocat en droit du travail."

Conforme aux lois québécoises en vigueur au ${new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}.`;

  return { system, user };
}

// ─── Profile context builder ──
function buildProfileContext(isEmployee: boolean, documentType: string): string {
  if (!isEmployee) {
    return `PROFIL DE L'UTILISATEUR : GESTIONNAIRE / PROFESSIONNEL RH
Ce document est rédigé AU NOM DE L'ENTREPRISE ou en tant que représentant de l'employeur.
VOIX : Point de vue de l'employeur. Ton formel, institutionnel. L'employé est désigné à la 3e personne.`;
  }

  const employeeVoices: Record<string, string> = {
    "avis-absence-retard": `L'employé DÉCLARE sa propre absence ou retard.
VOIX : "Je soussigné(e), [NOM], déclare par la présente avoir été absent(e)/en retard le [DATE]..."
Ton neutre, factuel, déclaratif. PAS de rappel à l'ordre. PAS de clause disciplinaire. C'est une DÉCLARATION FACTUELLE.`,

    "demande-conge": `L'employé fait une DEMANDE de congé.
VOIX : "Je soussigné(e), [NOM], occupant le poste de [POSTE], sollicite par la présente l'autorisation de m'absenter..."
Ton respectueux, direct. L'employé fait une demande, pas une déclaration imposée.`,

    "rapport-depenses": `L'employé soumet son rapport de dépenses.
VOIX : "Je soussigné(e) atteste que les dépenses ci-dessous ont été engagées dans le cadre de mes fonctions professionnelles."
Ton factuel, professionnel. Demande polie de remboursement.`,

    "fiche-deplacement": `L'employé déclare ses déplacements professionnels.
VOIX : "Je soussigné(e) certifie que les déplacements ci-dessous ont été effectués dans le cadre de mes fonctions."
Déclaration factuelle et honnête.`,

    "feuille-temps": `L'employé déclare ses heures de travail.
VOIX : "Je soussigné(e) atteste que les heures de travail déclarées ci-dessous sont exactes et complètes."
Déclaration sous sa propre responsabilité.`,

    "rapport-incident": `L'employé signale un incident dont il a été témoin ou victime.
VOIX : "Je soussigné(e) rapporte les faits suivants dont j'ai été témoin/victime/impliqué(e)."
Ton factuel, objectif. Si victime, ton protecteur et bienveillant.`,

    "demande-heures-supp": `L'employé demande l'autorisation de faire des heures supplémentaires.
VOIX : "Je soussigné(e) sollicite l'autorisation d'effectuer des heures supplémentaires..."
Ton professionnel, justifié.`,

    "lettre-demission": `L'employé démissionne.
VOIX : "Je vous informe par la présente de ma décision de quitter mes fonctions..."
Première personne, ton respectueux et positif, remerciements sincères.`,

    "registre-formation": `L'employé documente une formation suivie.
VOIX : "Je soussigné(e) atteste avoir complété la formation suivante..."
Ton factuel, déclaratif.`,
  };

  const specificVoice = employeeVoices[documentType] || "";

  return `PROFIL DE L'UTILISATEUR : EMPLOYÉ
Ce document est rédigé PAR l'employé, pour lui-même, à la première personne.
VOIX ET PERSPECTIVE :
- Point de vue : l'employé (première personne)
- Sujet grammatical : "je soussigné(e)", "je déclare", "je demande", "j'atteste"
- Ton : professionnel, respectueux, déclaratif
- L'employeur / superviseur est désigné à la 3e personne : "mon superviseur", "la direction"
- PAS de rappels à l'ordre ni de clauses disciplinaires imposées par l'employeur
- PAS de "l'employeur rappelle", "l'employé s'engage à améliorer", "l'employé est tenu de"
- Le document est rédigé PAR l'employé, pas CONTRE lui
${specificVoice ? `\nCONTEXTE SPÉCIFIQUE À CE TYPE DE DOCUMENT :\n${specificVoice}` : ""}`;
}


function buildKnowledgeBaseSection(kb?: KnowledgeBaseData): string {
  if (!kb || (!kb.instructions && kb.documents.length === 0)) {
    return "";
  }

  const parts: string[] = [];
  parts.push(`\nBASE DE CONNAISSANCES — PRIORITÉ HAUTE
Cette section contient les instructions et le contexte spécifiques fournis par l'employeur.
Ils ont priorité sur le style par défaut mais JAMAIS sur les obligations légales.`);

  if (kb.instructions) {
    // Strip HTML tags for clean prompt injection
    const cleanInstructions = kb.instructions.replace(/<[^>]+>/g, "").trim();
    parts.push(`\nINSTRUCTIONS PERSONNALISÉES DE L'EMPLOYEUR :
${cleanInstructions}

Ces instructions doivent influencer :
- Le ton et le registre du document
- Le vocabulaire utilisé
- Les clauses supplémentaires à inclure ou exclure
- Le niveau de détail et la longueur
- Toute particularité mentionnée`);
  }

  if (kb.documents.length > 0) {
    parts.push(`\nDOCUMENTS DE RÉFÉRENCE ANALYSÉS :`);
    for (const doc of kb.documents) {
      parts.push(`\n--- ${doc.fileName} (${doc.nature}) ---
Éléments extraits pertinents : ${doc.relevantExtracts || "En attente d'analyse"}
Instructions d'application : ${doc.integrationInstructions}`);
    }
    parts.push(`\nApplique ces références naturellement dans la rédaction.
Ne cite jamais "selon le fichier uploadé" — rédige comme si ces informations faisaient partie de ta connaissance approfondie de cette entreprise.`);
  }

  return parts.join("\n");
}
