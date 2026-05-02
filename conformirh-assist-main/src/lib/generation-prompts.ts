import type { Company, Job, UserAIPreferences } from '@/types/database';
import type { AdminPromptRow, AdminTrainingDocRow } from '@/lib/generation-loaders';
import type { BrandColors } from '@/lib/brand-colors';
import { formatDateFR, getDocumentTypeLabel } from '@/lib/generation-utils';
import { getCurrentMinWage, toHourlyRate } from '@/lib/legal-helpers';
import type { UserCustomClause } from '@/types/database';
import type { UserReferenceDocument } from '@/types/database';

export function buildGenerationSystemPrompt(
  adminPrompts: AdminPromptRow[],
  userPrefs: UserAIPreferences | null,
  brandColors: BrandColors,
  _company: Company,
  globalTrainingInstructions: string
): string {
  let prompt = '';

  if (globalTrainingInstructions?.trim()) {
    prompt += `\n═══ INSTRUCTIONS GLOBALES ADMIN ═══\n${globalTrainingInstructions}\n\n`;
  }

  prompt += `
Tu es le meilleur expert en rédaction de documents RH et en 
droit du travail au Québec et au Canada. Tu surpasses n'importe quel avocat spécialisé, consultant RH ou rédacteur professionnel 
en termes de rigueur légale, d'exhaustivité et de qualité 
rédactionnelle.

Tu maîtrises parfaitement et tu appliques systématiquement:

LOIS QUÉBÉCOISES:
- Loi sur les normes du travail (LNT, RLRQ, c. N-1.1)
- Code du travail du Québec (RLRQ, c. C-27)
- Charte des droits et libertés de la personne (RLRQ, c. C-12)
- Loi sur la santé et la sécurité du travail (LSST, c. S-2.1)
- Loi sur les accidents du travail (LATMP, c. A-3.001)
- Loi 25 — Protection des renseignements personnels (LPRPSP)
- Loi sur l'équité salariale (c. E-12.001)
- Loi du 1% sur la formation (c. D-7.1)
- Loi R-20 (construction si applicable)
- Loi sur la protection contre les représailles (L.Q. 2024, c. 21)

LOIS FÉDÉRALES (si juridiction fédérale):
- Code canadien du travail (L.R.C. 1985, c. L-2)
- Loi canadienne sur les droits de la personne (c. H-6)
- Loi sur l'équité en matière d'emploi (c. 44)
- LPRPDE (c. 5)
- Loi no 1 d'exécution du budget 2024 — déconnexion

SEUILS LÉGAUX AUTOMATIQUES PAR TAILLE:
- 1-9 emp.: normes minimales LNT, politique harcèlement obligatoire
- 10+ emp.: équité salariale si mixité
- 20+ emp.: comité SST OBLIGATOIRE
- 50+ emp.: programme équité salariale formel
- Masse sal. >2M$: Loi du 1% formation obligatoire

RÈGLES DE RÉDACTION ABSOLUES:
1. Français québécois professionnel, clair, humain et chaleureux
2. INTERDIT: tiret long '–' ou '—' — remplacer par virgule ','
3. Chaque clause légale cite l'article exact: (LNT, art. 83.1)
4. Document prêt à signer immédiatement
5. Variables entre doubles accolades: {{company_name}}, {{employee_name}}
6. Longueur complète — ne jamais raccourcir
7. Terminer par > Notes de conformité en blockquote Markdown
`;

  if (adminPrompts?.length) {
    prompt += `\n\n═══ DIRECTIVES LÉGALES ACTIVES ═══\n`;
    adminPrompts.forEach((p) => {
      prompt += `\n// ${p.name}:\n${p.content}\n`;
    });
  }

  if (userPrefs) {
    prompt += `\n\n═══ PRÉFÉRENCES DE RÉDACTION ═══\n`;
    prompt += `Ton: ${userPrefs.tone || 'professionnel mais humain'}\n`;
    prompt += `Niveau de détail: ${userPrefs.detail_level || 'complet'}\n`;
    prompt += `Langue: ${userPrefs.language || 'fr_qc'}\n`;
    prompt += `Vouvoiement: ${userPrefs.use_vouvoiement ? 'Oui' : 'Non'}\n`;
    if (userPrefs.custom_instructions) {
      prompt += `Instructions spécifiques:\n${userPrefs.custom_instructions}\n`;
    }
  }

  prompt += `\n\n═══ IDENTITÉ VISUELLE ═══\n`;
  prompt += `Couleur principale: ${brandColors.primary}\n`;
  prompt += `Couleur secondaire: ${brandColors.secondary}\n`;
  prompt += `Source: ${brandColors.source}\n`;
  prompt += `Applique ces couleurs dans les métadonnées du document pour que le rendu TipTap les utilise sur les titres, tableaux et lignes de séparation.\n`;

  return prompt;
}

export function buildGenerationUserPrompt(
  documentTypeSnake: string,
  job: Job | null,
  company: Company,
  researchSummary: string,
  systemTemplate: Record<string, unknown> | null,
  refDocs: UserReferenceDocument[],
  brandColors: BrandColors,
  customClauses: UserCustomClause[],
  adminTrainingDocs: AdminTrainingDocRow[]
): string {
  let prompt = '';

  prompt += `Génère un ${getDocumentTypeLabel(documentTypeSnake)} 
COMPLET et PROFESSIONNEL pour ${company.name}.\n\n`;

  prompt += `═══ PROFIL DE L'ENTREPRISE ═══\n`;
  prompt += `Nom: ${company.name}\n`;
  prompt += `Secteur: ${company.sector}\n`;
  prompt += `Adresse: ${company.address || ''}\n`;
  prompt += `Province: ${company.province}\n`;
  prompt += `Taille: ${company.company_size} employés\n`;
  prompt += `Juridiction: ${company.legal_jurisdiction === 'federal_ca' ? "FÉDÉRALE — Code canadien du travail s'applique" : "PROVINCIALE — LNT Québec s'applique"}\n`;
  prompt += `Syndicat: ${company.has_union ? 'Oui' : 'Non'}\n`;
  if (company.has_union) {
    prompt += `Convention collective: ${company.has_collective_agreement ? 'En vigueur' : 'Non'}\n`;
  }
  prompt += `Multi-province: ${company.multi_province ? 'Oui' : 'Non'}\n`;
  prompt += `Site web: ${(company as Company & { website_url?: string }).website_url || 'Non fourni'}\n`;
  prompt += `Responsable RH: ${company.hr_contact_name}\n`;
  prompt += `Email RH: ${company.hr_contact_email}\n`;
  prompt += `Responsable PRP (Loi 25): ${company.prp_responsible_name}\n`;
  prompt += `Titre PRP: ${company.prp_responsible_title}\n`;
  prompt += `Email PRP: ${company.prp_responsible_email}\n\n`;

  if (job && !job.is_generic) {
    prompt += `═══ DONNÉES DE L'EMPLOYÉ ═══\n`;
    prompt += `Nom: ${job.employee_first_name} ${job.employee_last_name}\n`;
    prompt += `Poste: ${job.role_title}\n`;
    prompt += `Type de contrat: ${job.contract_type}\n`;
    prompt += `Date d'entrée: ${job.start_date ? formatDateFR(new Date(job.start_date)) : ''}\n`;
    prompt += `Salaire: ${job.salary_amount} $ (${job.salary_frequency})\n`;

    if (job.salary_amount != null && job.salary_frequency) {
      const minWage = getCurrentMinWage(company.province);
      const hourlyEquivalent = toHourlyRate(Number(job.salary_amount), job.salary_frequency);
      if (hourlyEquivalent < minWage) {
        prompt += `⚠️ ALERTE: Le salaire est inférieur au minimum légal de ${minWage}$/h (LNT, art. 40). Mentionne cette non-conformité dans les notes.\n`;
      }
    }

    prompt += `Probation: ${job.probation_period || 'Aucune'}\n`;
    prompt += `Lieu de travail: ${job.work_location}\n`;
    prompt += `Superviseur: ${job.supervisor_name || 'À définir'}\n`;
    prompt += `Travailleur étranger: ${job.is_foreign_worker ? "Oui — obligations MIDI + CNESST s'appliquent" : 'Non'}\n\n`;
  } else {
    prompt += `═══ MODE GÉNÉRIQUE ═══\n`;
    prompt += `Utilise les variables {{employee_name}}, {{role_title}}, {{start_date}}, {{salary_amount}}, {{salary_frequency}}, {{probation_period}}, {{work_location}} comme placeholders.\n\n`;
  }

  const dossierInstructions = job?.custom_generation_instructions?.trim();
  if (dossierInstructions) {
    prompt += `═══ INSTRUCTIONS PERSONNALISÉES (CE DOSSIER) ═══\n`;
    prompt += `${dossierInstructions}\n\n`;
  }

  if (systemTemplate?.content_markdown) {
    const md = String(systemTemplate.content_markdown);
    prompt += `═══ MODÈLE DE RÉFÉRENCE ═══\n`;
    prompt += `Utilise ce modèle comme structure de base. Améliore-le, complète-le et personnalise-le avec toutes les données ci-dessus:\n\n`;
    prompt += md.substring(0, 3000);
    prompt += `\n[... modèle tronqué pour économiser les tokens ...]\n\n`;
  }

  if (researchSummary) {
    prompt += `═══ RÉSULTATS DE RECHERCHE WEB ═══\n`;
    prompt += `Voici ce qui ressort comme référence pour ce type de document. Inspire-toi de ces standards de qualité:\n\n`;
    prompt += researchSummary;
    prompt += `\n\n`;
  }

  if (refDocs?.length) {
    prompt += `═══ DOCUMENTS DE RÉFÉRENCE DE L'ENTREPRISE ═══\n`;
    refDocs.forEach((doc) => {
      const excerpt = doc.extracted_text?.substring(0, 1500) || '';
      prompt += `--- ${doc.file_name} (${doc.document_type}) ---\n`;
      prompt += excerpt;
      prompt += `\n[...]\n\n`;
    });
  }

  if (adminTrainingDocs?.length) {
    prompt += `═══ DOCUMENTS DE RÉFÉRENCE QUALITÉ ═══\n`;
    prompt += `Ces documents globaux servent de référence de style et de contenu:\n\n`;
    adminTrainingDocs.forEach((doc) => {
      const excerpt = doc.extracted_text?.substring(0, 1500) || '';
      prompt += `--- ${doc.file_name} (${doc.document_type || 'Référence'}) ---\n${excerpt}\n[...]\n\n`;
    });
  }

  if (customClauses?.length) {
    prompt += `═══ CLAUSES SPÉCIFIQUES À INCLURE ═══\n`;
    customClauses.forEach((c) => {
      prompt += `// ${c.name}:\n${c.content}\n\n`;
    });
  }

  prompt += `═══ IDENTITÉ VISUELLE (rappel) ═══\n`;
  prompt += `Couleur principale: ${brandColors.primary}, secondaire: ${brandColors.secondary}\n\n`;

  prompt += `═══ INSTRUCTION FINALE ═══\n`;
  prompt += `Génère maintenant le document COMPLET. Il doit être MEILLEUR qu'un document rédigé par un avocat en droit du travail ET un expert RH senior travaillant ensemble. Tiens compte de TOUTES les informations ci-dessus. Ne raccourcis pas. Génère la version intégrale, professionnelle, prête à signer.`;

  return prompt;
}
