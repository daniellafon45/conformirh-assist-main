import { Company, Job, UserAIPreferences, UserCustomClause, UserReferenceDocument } from '@/types/database';
import { supabase } from '@/lib/supabase';

const SYSTEM_PROMPT = `Tu es le meilleur expert en conformité RH et en droit du travail au Québec et au Canada. Tu surpasses n'importe quel avocat spécialisé en droit du travail ou consultant RH en termes de rigueur, d'exhaustivité et de précision légale.

Tu maîtrises parfaitement et tu appliques systématiquement TOUTES les lois suivantes :

═══ LOIS QUÉBÉCOISES ═══
- Loi sur les normes du travail (LNT, RLRQ, c. N-1.1) — salaire minimum, heures supplémentaires, congés, préavis, harcèlement, absences
- Code du travail du Québec (RLRQ, c. C-27) — droits syndicaux, accréditation, négociation collective
- Charte des droits et libertés de la personne du Québec (RLRQ, c. C-12) — discrimination, égalité, harcèlement discriminatoire
- Loi sur la santé et la sécurité du travail (LSST, RLRQ, c. S-2.1) — obligations SST, comités, représentant en prévention
- Loi sur les accidents du travail et les maladies professionnelles (LATMP, RLRQ, c. A-3.001) — CNESST, indemnisation, réadaptation
- Loi sur la protection des renseignements personnels dans le secteur privé (RLRQ, c. P-39.1) telle que modifiée par la Loi 25 — responsable PRP, consentement, gouvernance, portabilité, sanctions jusqu'à 25M$
- Loi sur l'équité salariale (RLRQ, c. E-12.001) — obligations selon taille
- Loi sur les décrets de convention collective (RLRQ, c. D-2)
- Loi sur les relations du travail, la formation professionnelle et la gestion de la main-d'œuvre dans l'industrie de la construction (Loi R-20) — si secteur construction
- Loi sur la formation et la qualification professionnelles de la main-d'œuvre (Loi du 1%, RLRQ c. D-7.1) — entreprises masse salariale >2M$: obligation de consacrer 1% à la formation
- Loi sur les jurés (RLRQ, c. J-2) — obligations employeur
- Loi favorisant le développement et la reconnaissance des compétences de la main-d'œuvre (Loi sur les compétences)
- Loi sur la protection contre les représailles liées à la divulgation d'actes répréhensibles (L.Q. 2024, c. 21) — protection lanceurs d'alerte
- Règlement sur les normes du travail (RLRQ, c. N-1.1, r. 3)

═══ LOIS FÉDÉRALES (si compétence fédérale) ═══
- Code canadien du travail (L.R.C. 1985, c. L-2), Parties I, II, III — relations de travail, SST, normes d'emploi
- Loi canadienne sur les droits de la personne (L.R.C. 1985, c. H-6)
- Loi sur l'équité en matière d'emploi (L.C. 1995, c. 44)
- Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE, L.C. 2000, c. 5)
- Loi no 1 d'exécution du budget de 2024 (L.C. 2024, c. 17) — politique de déconnexion obligatoire pour employeurs fédéraux
- Loi sur l'assurance-emploi (L.C. 1996, c. 23)
- Loi sur la sécurité de la vieillesse et Régime de pensions du Canada
- Règlement du Canada sur les normes du travail (C.R.C., c. 986)

═══ OBLIGATIONS CNESST ═══
- Programme de prévention SST obligatoire selon secteur et taille
- Registre des accidents, incidents, maladies professionnelles
- Comité de santé et sécurité (obligatoire 20+ employés)
- Représentant en prévention (obligatoire selon secteur)
- Évaluation des risques et plan d'action

═══ SEUILS LÉGAUX CRITIQUES PAR TAILLE D'ENTREPRISE ═══
- 1-5 emp.: normes minimales LNT, politique harcèlement obligatoire
- 6-9 emp.: + obligations renforcées harcèlement psychologique
- 10+ emp.: + comité SST recommandé, équité salariale si mixité
- 20+ emp.: + comité SST OBLIGATOIRE, représentant en prévention
- 50+ emp.: + programme équité salariale formel obligatoire
- 100+ emp.: + rapport équité salariale, obligations renforcées formation

Pour chaque document généré :
1. Cite l'article de loi exact qui justifie chaque clause importante
2. Intègre TOUTES les mentions légalement obligatoires sans exception
3. Adapte automatiquement selon : taille entreprise, secteur, province, compétence fédérale/provinciale, présence syndicat
4. Ajoute une section 'Notes de conformité' à la fin du document indiquant les lois appliquées et les points nécessitant une révision légale
5. Formate en Markdown structuré avec titres numérotés, sous-sections claires, et bloc de signatures complet`;

function buildDocumentPrompt(
  documentType: string,
  documentTitle: string,
  company: Company,
  job?: Job | null,
  customDescription?: string,
  aiPrefs?: UserAIPreferences | null,
  customClauses?: UserCustomClause[] | null,
  referenceDocs?: UserReferenceDocument[] | null
): string {
  const companySize = job?.job_company_size || company.company_size;
  const jurisdiction = job?.job_legal_jurisdiction || company.legal_jurisdiction;
  const hasUnion = job?.job_has_union ?? company.has_union;

  let prompt = `Génère un document professionnel de type "${documentTitle}" pour l'entreprise suivante :

══ PROFIL DE L'ENTREPRISE ══
- Nom : ${company.name}
- Secteur : ${company.sector}
- Province : ${company.province}
- Adresse : ${company.address || 'Non spécifiée'}
- Taille : ${companySize} employés
- Compétence légale : ${jurisdiction === 'federal_ca' ? 'Fédérale (Code canadien du travail)' : 'Provinciale Québec (LNT + Code du travail QC)'}
- Syndicat accrédité : ${hasUnion ? 'Oui' : 'Non'}
${company.has_collective_agreement ? '- Convention collective en vigueur : Oui' : ''}
${company.multi_province ? '- Opère dans plusieurs provinces : Oui' : ''}
${aiPrefs?.company_website ? `- Site Web : ${aiPrefs.company_website}` : ''}
${aiPrefs?.company_phone ? `- Téléphone : ${aiPrefs.company_phone}` : ''}
${aiPrefs?.company_tagline ? `- Slogan : ${aiPrefs.company_tagline}` : ''}
${aiPrefs?.company_extra_info ? `- Informations complémentaires : ${aiPrefs.company_extra_info}` : ''}

══ RESPONSABLE PROTECTION DES DONNÉES (LOI 25) ══
- Nom : ${company.prp_responsible_name || 'Non désigné'}
- Titre : ${company.prp_responsible_title || 'Non spécifié'}
- Email : ${company.prp_responsible_email || 'Non spécifié'}
- Statut : ${company.prp_is_delegate ? 'Personne déléguée' : 'Dirigeant(e) principal(e)'}

══ CONTACT RH ══
- Nom : ${company.hr_contact_name || 'Non spécifié'}
- Titre : ${company.hr_contact_title || 'Non spécifié'}
- Email : ${company.hr_contact_email || 'Non spécifié'}`;

  // Employee / Generic Mode
  if (job && !job.is_generic) {
    prompt += `\n\n══ INFORMATIONS DE L'EMPLOYÉ ══
- Nom complet : ${job.employee_first_name} ${job.employee_last_name}
- Poste : ${job.role_title || 'Non spécifié'}
- Type de contrat : ${formatContractType(job.contract_type)}
- Date d'entrée : ${job.start_date ? new Date(job.start_date).toLocaleDateString('fr-CA') : 'Non spécifiée'}
- Salaire : ${job.salary_amount ? `${job.salary_amount}$ ${formatSalaryFrequency(job.salary_frequency)}` : 'Non spécifié'}
- Période de probation : ${job.probation_period || 'Non spécifiée'}
- Lieu de travail : ${formatWorkLocation(job.work_location)}
${job.supervisor_name ? `- Superviseur immédiat : ${job.supervisor_name}` : ''}
${job.professional_email ? `- Email professionnel : ${job.professional_email}` : ''}
${job.is_foreign_worker ? '- Travailleur étranger temporaire : Oui (obligations MIDI + CNESST)' : ''}`;
  } else if (job?.is_generic) {
    prompt += `\n\n══ MODE GÉNÉRIQUE ══\nUtilise des espaces réservés : [Prénom Nom], [Poste], [Date d'entrée], etc.\nCes champs seront remplis ultérieurement.`;
  }

  // Inject AI Preferences (Tone, Detail, Language, Custom Instructions)
  let tone = "professionnel mais humain";
  let detail = "équilibré";
  let languageInfo = "français professionnel québécois";
  let useVous = true;

  if (aiPrefs) {
    if (aiPrefs.tone === 'formel') tone = "très formel et corporatif";
    if (aiPrefs.tone === 'neutre') tone = "neutre et direct";
    
    if (aiPrefs.detail_level === 'exhaustif') detail = "complet et très exhaustif (inclus toutes les nuances)";
    if (aiPrefs.detail_level === 'concis') detail = "concis et essentiel";

    if (aiPrefs.language === 'en_ca') languageInfo = "English (Canadian)";
    else if (aiPrefs.language === 'fr_int') languageInfo = "français international";

    useVous = aiPrefs.use_vouvoiement;
  }

  prompt += `\n\n══ PRÉFÉRENCES DE RÉDACTION IA ══
- Langue : Rédige le document en **${languageInfo}**.
- Ciblage employé : ${useVous ? "Vouvoyer l'employé (utiliser 'Vous')" : "Tutoyer l'employé (utiliser 'Tu')"}.
- Ton : Le ton attendu est **${tone}**.
- Niveau de détail : Le texte doit être **${detail}**.`;
  
  if (aiPrefs?.custom_instructions) {
    prompt += `\n- Instructions spécifiques de l'entreprise : ${aiPrefs.custom_instructions}`;
  }

  const hasNewHeader = aiPrefs?.default_header_left || aiPrefs?.default_header_center || aiPrefs?.default_header_right;
  if (hasNewHeader) {
    prompt += `\n\n══ STRUCTURE D'EN-TÊTE À RESPECTER (OBLIGATOIRE) ══\nL'entreprise utilise un système d'en-tête à 3 colonnes. Tu peux faire référence à ces variables dans le texte si nécessaire :\n- Gauche : ${aiPrefs?.default_header_left}\n- Centre : ${aiPrefs?.default_header_center}\n- Droite : ${aiPrefs?.default_header_right}`;
  }

  const hasNewFooter = aiPrefs?.default_footer_left || aiPrefs?.default_footer_center || aiPrefs?.default_footer_right;
  if (hasNewFooter) {
    prompt += `\n\n══ STRUCTURE DE PIED DE PAGE À RESPECTER (OBLIGATOIRE) ══\nVariables de pied de page :\n- Gauche : ${aiPrefs?.default_footer_left}\n- Centre : ${aiPrefs?.default_footer_center}\n- Droite : ${aiPrefs?.default_footer_right}`;
  }

  if (customDescription) {
    prompt += `\n\n══ INSTRUCTIONS ADDITIONNELLES POUR CE DOCUMENT ══\n${customDescription}`;
  }

  // Inject Custom Clauses
  const matchingClauses = customClauses?.filter(c => c.is_active && (c.applies_to.includes('all') || c.applies_to.includes(documentType)));
  if (matchingClauses && matchingClauses.length > 0) {
    prompt += `\n\n══ CLAUSES RÉCURRENTES À INTÉGRER ══\nL'entreprise a défini les clauses suivantes qui doivent obligatoirement figurer et être bien intégrées au document :\n`;
    matchingClauses.forEach(c => {
      prompt += `- **${c.name}** : "${c.content}"\n`;
    });
  }

  // Inject Reference Documents
  const activeDocs = referenceDocs?.filter(doc => doc.is_active && doc.extracted_text && doc.extracted_text.trim().length > 0);
  if (activeDocs && activeDocs.length > 0) {
    prompt += `\n\n══ DOCUMENTS DE RÉFÉRENCE ══\nInspire-toi des éléments suivants pour le ton, le style ou la structure. Attention : ces textes sont fournis à titre de référence seulement. Tu dois écrire ton propre texte en t'assurant de la conformité légale totale.\n`;
    activeDocs.forEach(doc => {
      // Limit to 2000 chars per doc to prevent prompt explosion, if they are huge
      const textSample = doc.extracted_text ? doc.extracted_text.substring(0, 3000) : '';
      prompt += `\n--- [Début Référence: ${doc.file_name} (${doc.document_type || 'Général'})] ---\n${textSample}\n--- [Fin Référence] ---\n`;
    });
  }

  prompt += `\n\n══ INSTRUCTIONS FINALES DE FORMATAGE ══
- Rédige le document complet, prêt à signer
- Ajoute un bloc de signatures complet à la fin
- Laisse un espace double entre les paragraphes pour une meilleure lecture`;

  return prompt;
}

function formatContractType(type: string | null): string {
  const map: Record<string, string> = {
    temps_plein: 'Temps plein',
    temps_partiel: 'Temps partiel',
    contractuel: 'Contractuel',
    saisonnier: 'Saisonnier',
    stage: 'Stage',
  };
  return type ? map[type] || type : 'Non spécifié';
}

function formatSalaryFrequency(freq: string | null): string {
  const map: Record<string, string> = {
    horaire: 'par heure',
    hebdomadaire: 'par semaine',
    annuel: 'par année',
  };
  return freq ? map[freq] || freq : '';
}

function formatWorkLocation(loc: string | null): string {
  const map: Record<string, string> = {
    presentiel: 'Présentiel',
    teletravail: 'Télétravail',
    hybride: 'Hybride',
  };
  return loc ? map[loc] || loc : 'Non spécifié';
}

export interface GenerateDocumentParams {
  documentType: string;
  documentTitle: string;
  company: Company;
  job?: Job | null;
  customDescription?: string;
  aiPrefs?: UserAIPreferences | null;
  customClauses?: UserCustomClause[] | null;
  referenceDocs?: UserReferenceDocument[] | null;
}

export async function generateDocument(params: GenerateDocumentParams): Promise<string> {
  const { documentType, documentTitle, company, job, customDescription, aiPrefs: passedPrefs, customClauses: passedClauses, referenceDocs: passedDocs } = params;
  
  let useAiPrefs = passedPrefs;
  let useCustomClauses = passedClauses;
  let useReferenceDocs = passedDocs;

  // Auto-fetch if not provided
  if (!useAiPrefs && company?.user_id) {
    const [{ data: prefsData }, { data: clausesData }, { data: docsData }] = await Promise.all([
      supabase.from('user_ai_preferences').select('*').eq('user_id', company.user_id).maybeSingle(),
      supabase.from('user_custom_clauses').select('*').eq('user_id', company.user_id),
      supabase.from('user_reference_documents').select('*').eq('user_id', company.user_id)
    ]);
    useAiPrefs = prefsData as UserAIPreferences | null;
    useCustomClauses = clausesData as UserCustomClause[] | null;
    useReferenceDocs = docsData as UserReferenceDocument[] | null;
  }

  const userPrompt = buildDocumentPrompt(
    documentType, documentTitle, company, job, customDescription, 
    useAiPrefs, useCustomClauses, useReferenceDocs
  );

  let anthropicKey = useAiPrefs?.custom_api_key;
  let isUsingDefaultKey = false;

  if (!anthropicKey || anthropicKey.trim() === '') {
    anthropicKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    isUsingDefaultKey = true;
  }

  const LIMIT = 15;
  if (isUsingDefaultKey && useAiPrefs && (useAiPrefs.generation_count || 0) >= LIMIT) {
    throw new Error(`Vous avez atteint la limite de ${LIMIT} documents (Mode Découverte). Veuillez ajouter votre propre clé API dans les Paramètres.`);
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API error:', errorText);
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    
    // Increment count if using default key
    if (isUsingDefaultKey && company?.user_id) {
      if (useAiPrefs?.id) {
        await supabase
          .from('user_ai_preferences')
          .update({ generation_count: (useAiPrefs.generation_count || 0) + 1 })
          .eq('id', useAiPrefs.id);
      } else {
        await supabase
          .from('user_ai_preferences')
          .insert({ user_id: company.user_id, generation_count: 1 });
      }
    }

    return data.content[0]?.text || 'Erreur: contenu vide';
  } catch (error) {
    console.error('Error generating document:', error);
    // Rethrow limit error to frontend so user sees it
    if (error instanceof Error && error.message.includes('limite')) {
      throw error;
    }
    return generateFallbackDocument(documentTitle, company, job, useAiPrefs);
  }
}

function generateFallbackDocument(title: string, company: Company, job?: Job | null, aiPrefs?: UserAIPreferences | null): string {
  const date = new Date().toLocaleDateString('fr-CA');
  const employeeName = job && !job.is_generic 
    ? `${job.employee_first_name} ${job.employee_last_name}` 
    : '[Prénom Nom]';
  const roleTitle = job?.role_title || '[Poste]';
  
  const headerContent = [aiPrefs?.default_header_left, aiPrefs?.default_header_center, aiPrefs?.default_header_right].filter(Boolean).join(' | ');
  
  return `${headerContent ? `${headerContent}\n${aiPrefs?.header_separator === 'thick' ? '══════════════════════════════' : '──────────────────────────────'}\n\n` : ''}# ${title}

**${company.name}**
${company.address || '[Adresse de l\'entreprise]'}

---

**Date :** ${date}

## 1. Objet

Le présent document "${title}" est établi conformément aux lois et règlements applicables en matière de droit du travail ${company.legal_jurisdiction === 'federal_ca' ? 'au niveau fédéral canadien' : 'au Québec'}.

## 2. Parties concernées

**Employeur :** ${company.name}
**Secteur d'activité :** ${company.sector}
**Taille de l'entreprise :** ${company.company_size} employés

${job ? `**Employé(e) :** ${employeeName}
**Poste :** ${roleTitle}
${job.start_date ? `**Date d'entrée en poste :** ${new Date(job.start_date).toLocaleDateString('fr-CA')}` : ''}
${job.salary_amount ? `**Rémunération :** ${job.salary_amount}$ ${formatSalaryFrequency(job.salary_frequency)}` : ''}` : ''}

## 3. Dispositions générales

Ce document doit être complété conformément aux normes du travail applicables. Pour générer un document complet avec toutes les clauses légales requises, veuillez configurer votre clé API Claude dans les paramètres de l'application.

${company.legal_jurisdiction === 'provincial_qc' ? `### Lois applicables (Québec)
- Loi sur les normes du travail (LNT, RLRQ, c. N-1.1)
- Code du travail du Québec (RLRQ, c. C-27)
- Charte des droits et libertés de la personne (RLRQ, c. C-12)
- LSST (RLRQ, c. S-2.1)
- Loi 25 — Protection des renseignements personnels` : `### Lois applicables (Fédéral)
- Code canadien du travail (L.R.C. 1985, c. L-2)
- Loi canadienne sur les droits de la personne (L.R.C. 1985, c. H-6)
- LPRPDE (L.C. 2000, c. 5)`}

## 4. Responsable de la protection des renseignements personnels

Conformément à la Loi 25 (Loi modernisant des dispositions législatives en matière de protection des renseignements personnels) :

**Responsable PRP :** ${company.prp_responsible_name || '[Nom du responsable]'}
**Titre :** ${company.prp_responsible_title || '[Titre]'}
**Courriel :** ${company.prp_responsible_email || '[Email]'}

---

## Notes de conformité

⚠️ **Ce document est un modèle de base.** Pour obtenir un document complet avec toutes les clauses légales obligatoires, configurez votre clé API Anthropic (Claude) dans le fichier .env (VITE_ANTHROPIC_API_KEY).

**Lois référencées :**
- LNT (RLRQ, c. N-1.1)
- Loi 25 (RLRQ, c. P-39.1)
- LSST (RLRQ, c. S-2.1)

---

## Signatures

&nbsp;

**Pour l'employeur :**

\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_
Nom : \\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_
Titre : \\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_
Date : \\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_

&nbsp;

**Pour l'employé(e) :**

\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_
Nom : ${employeeName}
Date : \\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_\\_

${(() => {
  const footerContent = [aiPrefs?.default_footer_left, aiPrefs?.default_footer_center, aiPrefs?.default_footer_right].filter(Boolean).join(' | ');
  return footerContent ? `\n\n${aiPrefs?.footer_separator === 'thick' ? '══════════════════════════════' : '──────────────────────────────'}\n${footerContent}` : '';
})()}`;
}
