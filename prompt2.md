━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AGENT IA DE GÉNÉRATION DE DOCUMENTS RH
ULTRA-COMPLET — API CLAUDE AVEC WEB SEARCH
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ARCHITECTURE DECISION — READ FIRST:
Use the Anthropic Claude API directly with the web_search 
tool enabled. Do NOT use n8n for document generation.
n8n is only used for post-generation automation 
(email delivery, Drive sync, alerts).

The document generation agent is a single Claude API call
with a rich context window containing:
  1. The system template from admin DB
  2. All company documents and profile data
  3. Web search results for similar documents
  4. Brand colors and style information
  5. All active admin system prompts
  6. User AI preferences and custom clauses

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 1 — AGENT ARCHITECTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The generation agent runs in 2 phases:

PHASE A — RESEARCH (before writing):
  Uses Claude API with web_search tool to gather:
  - Best similar documents found online
  - Current legal requirements for this document type
  - Industry standards and best practices
  This phase produces a research summary injected into Phase B.

PHASE B — GENERATION (the actual document):
  Uses Claude API with the full context:
  - Research summary from Phase A
  - System template
  - Company data
  - All reference documents
  Produces the final complete document in Markdown.

Then post-process:
  - Convert Markdown → TipTap JSON (for editor)
  - Convert Markdown → PDF via DocRaptor
  - Convert Markdown → DOCX via docx.js
  - Save all 3 versions to Supabase + Storage

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 2 — PHASE A: RESEARCH AGENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function runResearchPhase(documentType, jobData, company) {

  const searchQueries = buildSearchQueries(documentType, company);
  
  const response = await fetch(
    'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 3000,
        tools: [{
          type: 'web_search_20250305',
          name: 'web_search',
          max_uses: 5,
        }],
        system: `Tu es un chercheur expert en documents RH 
québécois et canadiens. Ta mission est de trouver les meilleurs 
exemples de [${documentType}] disponibles en ligne pour servir 
de référence de qualité et de style. Analyse aussi les exigences 
légales actuelles. Produis un résumé structuré de ta recherche 
que tu transmettras à un rédacteur.`,
        messages: [{
          role: 'user',
          content: `Recherche les meilleurs exemples et standards 
pour: ${getDocumentTypeLabel(documentType)}

Entreprise: ${company.name}
Secteur: ${company.sector}
Province: ${company.province}
Taille: ${company.company_size} employés
Juridiction: ${company.legal_jurisdiction}

Effectue ces recherches:
${searchQueries.map((q, i) => `${i+1}. "${q}"`).join('\n')}

Produis ensuite un résumé structuré contenant:
A) Les meilleures pratiques de rédaction trouvées
B) Les éléments légaux obligatoires pour ${company.province}
C) Le style et ton recommandés pour ce type de document
D) Les sections incontournables à inclure
E) Les erreurs courantes à éviter`,
        }],
      }),
    }
  );

  const data = await response.json();
  // Extract text from response (may include tool_use blocks)
  const researchSummary = data.content
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('\n');

  return researchSummary;
}

function buildSearchQueries(documentType, company) {
  const docLabel = getDocumentTypeLabel(documentType);
  const province = company.province || 'Québec';
  const sector = company.sector || '';
  
  const queryMap = {
    'lettre_offre_emploi': [
      `modèle lettre offre emploi ${province} 2025 professionnel`,
      `offre emploi ${sector} québec exemple bien rédigé`,
      `job offer letter Quebec best practices 2025`,
      `lettre offre emploi loi normes travail québec obligations`,
    ],
    'contrat_travail': [
      `contrat travail québec 2025 modèle complet`,
      `clauses obligatoires contrat emploi LNT québec`,
      `employment contract Quebec best practices 2025`,
    ],
    'politique_harcelement': [
      `politique prévention harcèlement québec modèle 2025`,
      `LNT art 81.19 politique harcèlement exemple entreprise`,
    ],
    'description_poste': [
      `description poste ${sector} québec modèle professionnel`,
      `job description best practices Quebec bilingual`,
    ],
    // Add for all 30 document types...
    'default': [
      `${docLabel} québec modèle professionnel 2025`,
      `${docLabel} exemple bien rédigé entreprise québécoise`,
      `${docLabel} loi conformité québec canada`,
    ],
  };
  
  return queryMap[documentType] || queryMap['default'];
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 3 — PHASE B: GENERATION AGENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function runGenerationPhase(
  documentType,
  jobData,
  company,
  researchSummary,
  systemTemplate,
  userPrefs,
  adminPrompts,
  refDocs,
  brandColors
) {

  // Build the complete layered system prompt
  const systemPrompt = buildGenerationSystemPrompt(
    adminPrompts, 
    userPrefs, 
    brandColors, 
    company
  );

  // Build the rich user prompt with all context
  const userPrompt = buildGenerationUserPrompt(
    documentType,
    jobData,
    company,
    researchSummary,
    systemTemplate,
    refDocs,
    brandColors
  );

  const response = await fetch(
    'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 8000,
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: userPrompt,
        }],
      }),
    }
  );

  const data = await response.json();
  return data.content[0].text;
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 4 — SYSTEM PROMPT (layered, 5 couches)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function buildGenerationSystemPrompt(
  adminPrompts, userPrefs, brandColors, company
) {
  let prompt = '';

  // ═══ LAYER 1 — Core legal expertise ═══
  prompt += `
Tu es le meilleur expert en rédaction de documents RH et en 
droit du travail au Québec et au Canada. Tu surpasses n'importe 
quel avocat spécialisé, consultant RH ou rédacteur professionnel 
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

  // ═══ LAYER 2 — Admin legal directives ═══
  if (adminPrompts?.length) {
    prompt += `\n\n═══ DIRECTIVES LÉGALES ACTIVES ═══\n`;
    adminPrompts.forEach(p => {
      prompt += `\n// ${p.name}:\n${p.content}\n`;
    });
  }

  // ═══ LAYER 3 — User writing preferences ═══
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

  // ═══ LAYER 4 — Brand colors ═══
  prompt += `\n\n═══ IDENTITÉ VISUELLE ═══\n`;
  prompt += `Couleur principale: ${brandColors.primary}\n`;
  prompt += `Couleur secondaire: ${brandColors.secondary}\n`;
  prompt += `Source: ${brandColors.source}\n`;
  prompt += `Applique ces couleurs dans les métadonnées du document `;
  prompt += `pour que le rendu TipTap les utilise sur les titres, `;
  prompt += `tableaux et lignes de séparation.\n`;

  return prompt;
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 5 — USER PROMPT (contexte complet injecté)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function buildGenerationUserPrompt(
  documentType, jobData, company, 
  researchSummary, systemTemplate, refDocs, brandColors
) {
  let prompt = '';

  // ─── Section 1: Task ───
  prompt += `Génère un ${getDocumentTypeLabel(documentType)} 
COMPLET et PROFESSIONNEL pour ${company.name}.\n\n`;

  // ─── Section 2: Company profile ───
  prompt += `═══ PROFIL DE L'ENTREPRISE ═══\n`;
  prompt += `Nom: ${company.name}\n`;
  prompt += `Secteur: ${company.sector}\n`;
  prompt += `Adresse: ${company.address}\n`;
  prompt += `Province: ${company.province}\n`;
  prompt += `Taille: ${company.company_size} employés\n`;
  prompt += `Juridiction: ${company.legal_jurisdiction === 'federal_ca' 
    ? 'FÉDÉRALE — Code canadien du travail s\'applique' 
    : 'PROVINCIALE — LNT Québec s\'applique'}\n`;
  prompt += `Syndicat: ${company.has_union ? 'Oui' : 'Non'}\n`;
  if (company.has_union) {
    prompt += `Convention collective: ${company.has_collective_agreement 
      ? 'En vigueur' : 'Non'}\n`;
  }
  prompt += `Multi-province: ${company.multi_province ? 'Oui' : 'Non'}\n`;
  prompt += `Site web: ${company.website_url || 'Non fourni'}\n`;
  prompt += `Responsable RH: ${company.hr_contact_name}\n`;
  prompt += `Email RH: ${company.hr_contact_email}\n`;
  prompt += `Responsable PRP (Loi 25): ${company.prp_responsible_name}\n`;
  prompt += `Titre PRP: ${company.prp_responsible_title}\n`;
  prompt += `Email PRP: ${company.prp_responsible_email}\n\n`;

  // ─── Section 3: Job/employee data ───
  if (jobData && !jobData.is_generic) {
    prompt += `═══ DONNÉES DE L'EMPLOYÉ ═══\n`;
    prompt += `Nom: ${jobData.employee_first_name} ${jobData.employee_last_name}\n`;
    prompt += `Poste: ${jobData.role_title}\n`;
    prompt += `Type de contrat: ${jobData.contract_type}\n`;
    prompt += `Date d'entrée: ${formatDateFR(jobData.start_date)}\n`;
    prompt += `Salaire: ${jobData.salary_amount} $ `;
    prompt += `(${jobData.salary_frequency})\n`;
    
    // Legal salary check
    const minWage = getCurrentMinWage(company.province);
    const hourlyEquivalent = toHourlyRate(
      jobData.salary_amount, jobData.salary_frequency
    );
    if (hourlyEquivalent < minWage) {
      prompt += `⚠️ ALERTE: Le salaire est inférieur au minimum légal `;
      prompt += `de ${minWage}$/h (LNT, art. 40). `;
      prompt += `Mentionne cette non-conformité dans les notes.\n`;
    }
    
    prompt += `Probation: ${jobData.probation_period || 'Aucune'}\n`;
    prompt += `Lieu de travail: ${jobData.work_location}\n`;
    prompt += `Superviseur: ${jobData.supervisor_name || 'À définir'}\n`;
    prompt += `Travailleur étranger: ${jobData.is_foreign_worker 
      ? 'Oui — obligations MIDI + CNESST s\'appliquent' : 'Non'}\n\n`;
  } else {
    prompt += `═══ MODE GÉNÉRIQUE ═══\n`;
    prompt += `Utilise les variables {{employee_name}}, {{role_title}}, `;
    prompt += `{{start_date}}, {{salary_amount}}, {{salary_frequency}}, `;
    prompt += `{{probation_period}}, {{work_location}} comme placeholders.\n\n`;
  }

  // ─── Section 4: System template ───
  if (systemTemplate) {
    prompt += `═══ MODÈLE DE RÉFÉRENCE ═══\n`;
    prompt += `Utilise ce modèle comme structure de base. `;
    prompt += `Améliore-le, complète-le et personnalise-le `;
    prompt += `avec toutes les données ci-dessus:\n\n`;
    prompt += systemTemplate.content_markdown.substring(0, 3000);
    prompt += `\n[... modèle tronqué pour économiser les tokens ...]\n\n`;
  }

  // ─── Section 5: Research results ───
  if (researchSummary) {
    prompt += `═══ RÉSULTATS DE RECHERCHE WEB ═══\n`;
    prompt += `Voici ce que j'ai trouvé de mieux en ligne `;
    prompt += `comme référence pour ce type de document. `;
    prompt += `Inspire-toi de ces standards de qualité:\n\n`;
    prompt += researchSummary;
    prompt += `\n\n`;
  }

  // ─── Section 6: Company reference documents ───
  if (refDocs?.length) {
    prompt += `═══ DOCUMENTS DE RÉFÉRENCE DE L'ENTREPRISE ═══\n`;
    prompt += `Ces documents ont été fournis par l'entreprise. `;
    prompt += `Respecte leur style, ton et vocabulaire:\n\n`;
    refDocs.forEach(doc => {
      const excerpt = doc.extracted_text?.substring(0, 1500) || '';
      prompt += `--- ${doc.file_name} (${doc.document_type}) ---\n`;
      prompt += excerpt;
      prompt += `\n[...]\n\n`;
    });
  }

  // ─── Section 7: User custom clauses ───
  if (jobData?.customClauses?.length) {
    prompt += `═══ CLAUSES SPÉCIFIQUES À INCLURE ═══\n`;
    jobData.customClauses.forEach(c => {
      prompt += `// ${c.name}:\n${c.content}\n\n`;
    });
  }

  // ─── Section 8: Final instruction ───
  prompt += `═══ INSTRUCTION FINALE ═══\n`;
  prompt += `Génère maintenant le document COMPLET. `;
  prompt += `Il doit être MEILLEUR qu'un document rédigé par `;
  prompt += `un avocat en droit du travail ET un expert RH senior `;
  prompt += `travaillant ensemble. `;
  prompt += `Tiens compte de TOUTES les informations ci-dessus. `;
  prompt += `Ne raccourcis pas. Génère la version intégrale, `;
  prompt += `professionnelle, prête à signer.`;

  return prompt;
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 6 — ORCHESTRATOR: FULL PIPELINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

This is the main function called when a user generates 
a document from a job.

async function generateDocument(docId, documentType, 
                                 jobId, userId) {
  // Update status to 'generating'
  await supabase.from('job_documents')
    .update({ status: 'generating' })
    .eq('id', docId);

  try {
    // 1. Load all context in parallel
    const [
      jobData, company, userPrefs, adminPrompts,
      refDocs, customClauses, systemTemplate
    ] = await Promise.all([
      loadJobData(jobId),
      loadCompanyData(userId),
      loadUserPrefs(userId),
      loadActiveAdminPrompts(documentType),
      loadUserRefDocs(userId),
      loadUserCustomClauses(userId, documentType),
      loadSystemTemplate(documentType),
    ]);

    // 2. Detect brand colors
    const brandColors = await getBrandColors(company);

    // 3. PHASE A — Research
    await updateDocStatus(docId, 'researching',
      '🔍 Recherche des meilleures pratiques...');
    const researchSummary = await runResearchPhase(
      documentType, jobData, company
    );

    // 4. PHASE B — Generation
    await updateDocStatus(docId, 'generating',
      '✍️ Rédaction du document...');
    const markdown = await runGenerationPhase(
      documentType, jobData, company,
      researchSummary, systemTemplate,
      userPrefs, adminPrompts, refDocs, brandColors
    );

    // 5. Post-process: add structure
    const structured = addDocumentStructure(
      markdown, documentType, company,
      systemTemplate.needs_cover_page,
      systemTemplate.needs_toc
    );

    // 6. Resolve header/footer
    const resolved = resolveHeaderFooter(
      {}, userPrefs, company, jobData
    );

    // 7. Convert to TipTap JSON
    await updateDocStatus(docId, 'converting',
      '📄 Mise en forme du document...');
    const layout = detectDocumentLayout(structured);
    const tiptapJson = markdownToTipTap(
      structured, layout.type,
      { primaryColor: brandColors.primary,
        secondaryColor: brandColors.secondary,
        logoUrl: company.logo_url }
    );

    // 8. Generate PDF via DocRaptor
    await updateDocStatus(docId, 'exporting_pdf',
      '📕 Génération du PDF...');
    const pdfBuffer = await generatePDF(
      structured, resolved, company, brandColors
    );
    const pdfUrl = await uploadToStorage(
      pdfBuffer, userId, docId, 'pdf'
    );

    // 9. Generate DOCX via docx.js
    await updateDocStatus(docId, 'exporting_docx',
      '📘 Génération du fichier Word...');
    const docxBuffer = await generateDOCX(
      tiptapJson, resolved, company, brandColors
    );
    const docxUrl = await uploadToStorage(
      docxBuffer, userId, docId, 'docx'
    );

    // 10. Save everything to Supabase
    await supabase.from('job_documents').update({
      content_markdown:      structured,
      tiptap_json:           tiptapJson,
      layout_type:           layout.type,
      status:                'complete',
      pdf_url:               pdfUrl,
      docx_url:              docxUrl,
      brand_primary_color:   brandColors.primary,
      brand_secondary_color: brandColors.secondary,
      header_left:           resolved.header.left,
      header_center:         resolved.header.center,
      header_right:          resolved.header.right,
      footer_left:           resolved.footer.left,
      footer_center:         resolved.footer.center,
      footer_right:          resolved.footer.right,
      laws_applied:          extractLawsFromMarkdown(structured),
      needs_legal_review:    checkNeedsReview(structured, company),
      generated_at:          new Date().toISOString(),
    }).eq('id', docId);

  } catch (error) {
    await supabase.from('job_documents')
      .update({ status: 'error' })
      .eq('id', docId);
    throw error;
  }
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 7 — PDF GENERATION (DocRaptor)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function generatePDF(markdown, resolved, 
                            company, brandColors) {
  // Convert Markdown to HTML first
  const { marked } = require('marked');
  const bodyHTML = marked(markdown);

  // Build full HTML with styles
  const fullHTML = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    @page {
      margin: 48px 72px;
      @top-left   { content: "${resolved.header.left}"; 
                    font-size: 9pt; color: #9CA3AF; }
      @top-center { content: "${resolved.header.center}"; 
                    font-size: 9pt; color: #9CA3AF; }
      @top-right  { content: "${resolved.header.right}"; 
                    font-size: 9pt; color: #9CA3AF; }
      @bottom-left { content: "${resolved.footer.left}"; 
                     font-size: 8pt; color: #9CA3AF; }
      @bottom-center { content: counter(page) " / " counter(pages); 
                       font-size: 8pt; color: #9CA3AF; }
      @bottom-right { content: "${resolved.footer.right}"; 
                      font-size: 8pt; color: #9CA3AF; }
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
  ${company.logo_url ? 
    `<img src="${company.logo_url}" class="cover-logo" 
          alt="${company.name}">` : ''}
  ${bodyHTML}
</body>
</html>`;

  // Call DocRaptor API
  const response = await fetch('https://docraptor.com/docs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_credentials: process.env.DOCRAPTOR_API_KEY,
      doc: {
        test: process.env.NODE_ENV !== 'production',
        document_type: 'pdf',
        document_content: fullHTML,
        prince_options: {
          media: 'print',
          baseurl: 'https://conformirh.com',
        },
      },
    }),
  });

  return Buffer.from(await response.arrayBuffer());
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 8 — DOCX GENERATION (docx.js)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function generateDOCX(tiptapJson, resolved, 
                              company, brandColors) {
  const { Document, Packer, Paragraph, TextRun, 
          Table, TableRow, TableCell, Header, Footer,
          AlignmentType, HeadingLevel, BorderStyle, 
          WidthType, ShadingType, ImageRun,
          PageNumber, NumberFormat } = require('docx');

  // Convert TipTap JSON nodes to docx.js nodes
  const children = convertTipTapToDocx(
    tiptapJson, brandColors
  );

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1080, right: 1080, 
                    bottom: 1080, left: 1080 },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              children: [
                new TextRun({ 
                  text: resolved.header.left, 
                  font: 'Arial', size: 18, 
                  color: brandColors.primary.replace('#',''),
                  bold: true,
                }),
                new TextRun({ 
                  text: '\t\t' + resolved.header.right, 
                  font: 'Arial', size: 18, color: '9CA3AF',
                }),
              ],
              border: { bottom: { 
                style: BorderStyle.SINGLE, 
                size: 6, 
                color: brandColors.primary.replace('#',''),
              }},
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              children: [
                new TextRun({ 
                  text: resolved.footer.left + '\t', 
                  font: 'Arial', size: 16, color: '9CA3AF',
                }),
                new TextRun({ 
                  text: 'Page ', 
                  font: 'Arial', size: 16, color: '9CA3AF',
                }),
                new TextRun({ 
                  children: [PageNumber.CURRENT], 
                  font: 'Arial', size: 16, color: '9CA3AF',
                }),
                new TextRun({ 
                  text: ' / ', 
                  font: 'Arial', size: 16, color: '9CA3AF',
                }),
                new TextRun({ 
                  children: [PageNumber.TOTAL_PAGES], 
                  font: 'Arial', size: 16, color: '9CA3AF',
                }),
              ],
              border: { top: { 
                style: BorderStyle.SINGLE, 
                size: 4, color: 'E5E7EB',
              }},
            }),
          ],
        }),
      },
      children,
    }],
  });

  return await Packer.toBuffer(doc);
}

// Convert TipTap JSON to docx.js nodes
function convertTipTapToDocx(tiptapJson, brandColors) {
  const nodes = tiptapJson?.content || [];
  const results = [];
  const primary = brandColors.primary.replace('#', '');

  nodes.forEach(node => {
    switch (node.type) {
      case 'heading':
        results.push(new Paragraph({
          heading: node.attrs.level === 1 
            ? HeadingLevel.HEADING_1 
            : node.attrs.level === 2 
              ? HeadingLevel.HEADING_2 
              : HeadingLevel.HEADING_3,
          children: node.content?.map(c => 
            new TextRun({ 
              text: c.text, 
              font: 'Times New Roman',
              bold: true,
              color: primary,
            })
          ) || [],
        }));
        break;

      case 'paragraph':
        results.push(new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          children: (node.content || []).map(c => 
            new TextRun({
              text: c.text || '',
              font: 'Times New Roman',
              size: 22,
              bold: c.marks?.some(m => m.type === 'bold'),
              italics: c.marks?.some(m => m.type === 'italic'),
              underline: c.marks?.some(m => m.type === 'underline')
                ? {} : undefined,
            })
          ),
        }));
        break;

      case 'horizontalRule':
        results.push(new Paragraph({
          border: { bottom: { 
            style: BorderStyle.SINGLE, 
            size: 4, color: primary,
          }},
          children: [],
        }));
        break;

      case 'bulletList':
      case 'orderedList':
        (node.content || []).forEach(item => {
          results.push(new Paragraph({
            numbering: { 
              reference: node.type === 'bulletList' 
                ? 'bullets' : 'numbers', 
              level: 0 
            },
            children: (item.content?.[0]?.content || [])
              .map(c => new TextRun({ 
                text: c.text || '', 
                font: 'Times New Roman', 
                size: 22 
              })),
          }));
        });
        break;

      case 'blockquote':
        (node.content || []).forEach(p => {
          results.push(new Paragraph({
            shading: { 
              fill: 'FEF3C7', 
              type: ShadingType.CLEAR 
            },
            border: { 
              left: { 
                style: BorderStyle.SINGLE, 
                size: 12, color: 'F59E0B',
              } 
            },
            children: (p.content || []).map(c => 
              new TextRun({ 
                text: c.text || '', 
                font: 'Times New Roman', 
                size: 20, 
                italics: true,
              })
            ),
          }));
        });
        break;
    }
  });

  return results;
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 9 — LEGAL VALIDATION HELPERS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Current minimum wages by province (update annually May 1)
function getCurrentMinWage(province) {
  const wages = {
    'QC': 15.75,   // Québec 2025
    'ON': 17.20,   // Ontario 2025
    'BC': 17.40,   // British Columbia 2025
    'AB': 15.00,   // Alberta 2025
    'MB': 15.80,   // Manitoba 2025
    'default': 15.75,
  };
  return wages[province] || wages['default'];
}

function toHourlyRate(amount, frequency) {
  switch (frequency) {
    case 'horaire': return amount;
    case 'hebdomadaire': return amount / 40;
    case 'annuel': return amount / 52 / 40;
    default: return amount;
  }
}

// Extract law references cited in the document
function extractLawsFromMarkdown(markdown) {
  const laws = [];
  const patterns = [
    /LNT,?\s*art\.?\s*[\d.]+/gi,
    /LSST,?\s*art\.?\s*[\d.]+/gi,
    /LATMP,?\s*art\.?\s*[\d.]+/gi,
    /Loi\s*25/gi,
    /C\.c\.Q\.?/gi,
    /Charte\s*QC/gi,
    /Code\s*canadien/gi,
    /LPRPDE/gi,
  ];
  patterns.forEach(p => {
    const matches = markdown.match(p) || [];
    laws.push(...matches);
  });
  return [...new Set(laws)];
}

// Flag for legal review if high-risk clauses detected
function checkNeedsReview(markdown, company) {
  const highRiskKeywords = [
    'non-concurrence', 'non-sollicitation',
    'clause de non-compétition', 'congédiement',
    'fin d\'emploi', 'travailleur étranger',
    'convention collective',
  ];
  return highRiskKeywords.some(kw => 
    markdown.toLowerCase().includes(kw.toLowerCase())
  ) || company.legal_jurisdiction === 'federal_ca';
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 10 — LIVE STATUS UPDATES (user sees progress)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function updateDocStatus(docId, status, message) {
  await supabase.from('job_documents').update({
    status,
    status_message: message,
  }).eq('id', docId);
  // Supabase Realtime will push this to the frontend automatically
}

Add status_message column:
ALTER TABLE job_documents 
  ADD COLUMN IF NOT EXISTS status_message TEXT;

Frontend: subscribe to Supabase Realtime on this document row.
Show the status_message in the progress tracker UI:
  🔍 Recherche des meilleures pratiques en ligne...
  ✍️ Rédaction du document...
  📄 Mise en forme du document...
  📕 Génération du PDF...
  📘 Génération du fichier Word...
  ✅ Document prêt!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PART 11 — IMPLEMENTATION ORDER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1.  Add status_message column to job_documents (SQL)
2.  Build loadJobData(), loadCompanyData(), 
    loadUserPrefs(), loadActiveAdminPrompts(),
    loadUserRefDocs(), loadUserCustomClauses(),
    loadSystemTemplate() helper functions
3.  Build buildSearchQueries() for all 30 doc types
4.  Build runResearchPhase() with web_search tool
5.  Build buildGenerationSystemPrompt() (5 layers)
6.  Build buildGenerationUserPrompt() with full context
7.  Build runGenerationPhase()
8.  Build addDocumentStructure() post-processor
9.  Build generatePDF() via DocRaptor
10. Build convertTipTapToDocx() converter
11. Build generateDOCX() via docx.js
12. Build uploadToStorage() to Supabase Storage
13. Build extractLawsFromMarkdown() validator
14. Build checkNeedsReview() validator
15. Build getCurrentMinWage() with 2025 values
16. Build updateDocStatus() with Realtime
17. Wire generateDocument() orchestrator end-to-end
18. Subscribe frontend to Realtime for live status updates
19. Test with: contrat de travail + lettre d'offre + politique
20. Verify PDF and DOCX quality match the TipTap view