━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BIBLIOTHÈQUE DE MODÈLES — ÉTAPE 1 : GÉNÉRATION BASE ADMIN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

IMPORTANT — READ FIRST:
There are 2 distinct phases. Do Phase 1 NOW.
Do NOT build the admin dashboard yet — it comes later.

PHASE 1 (this prompt): Generate all 30 system templates 
and store them in the admin database as the master source.

PHASE 2 (later, separate prompt): Build the admin dashboard 
UI to manage these templates, then wire the user sync pipeline.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — DATABASE SETUP (run in Supabase SQL Editor)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Make sure document_templates table has all needed columns
ALTER TABLE document_templates
  ADD COLUMN IF NOT EXISTS is_system_template    BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS admin_template_id     UUID 
    REFERENCES document_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS content_markdown      TEXT,
  ADD COLUMN IF NOT EXISTS tiptap_json           JSONB,
  ADD COLUMN IF NOT EXISTS layout_type           TEXT DEFAULT 'generic',
  ADD COLUMN IF NOT EXISTS is_mandatory          BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS law_reference         TEXT,
  ADD COLUMN IF NOT EXISTS law_note              TEXT,
  ADD COLUMN IF NOT EXISTS brand_primary_color   TEXT,
  ADD COLUMN IF NOT EXISTS brand_secondary_color TEXT,
  ADD COLUMN IF NOT EXISTS header_left           TEXT,
  ADD COLUMN IF NOT EXISTS header_center         TEXT,
  ADD COLUMN IF NOT EXISTS header_right          TEXT,
  ADD COLUMN IF NOT EXISTS footer_left           TEXT,
  ADD COLUMN IF NOT EXISTS footer_center         TEXT,
  ADD COLUMN IF NOT EXISTS footer_right          TEXT,
  ADD COLUMN IF NOT EXISTS header_separator      TEXT DEFAULT 'thick',
  ADD COLUMN IF NOT EXISTS footer_separator      TEXT DEFAULT 'thin',
  ADD COLUMN IF NOT EXISTS logo_url              TEXT,
  ADD COLUMN IF NOT EXISTS dynamic_parts_applied BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS generated_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS version               INTEGER DEFAULT 1;

-- RLS: block delete and update on system templates by users
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No delete system templates"
ON document_templates FOR DELETE
USING (is_system_template = false AND auth.uid() = user_id);

CREATE POLICY "Users update own templates only"
ON document_templates FOR UPDATE
USING (is_system_template = false AND auth.uid() = user_id);

CREATE POLICY "Everyone reads system templates"
ON document_templates FOR SELECT
USING (is_system_template = true OR auth.uid() = user_id);

-- Service role (used by the generation script) bypasses RLS
-- so admin generation can INSERT system templates freely

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — GENERATION SCRIPT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Build a function called generateAllSystemTemplates() that:

1. Loops through the 30 template definitions below
2. Calls Claude API for each one
3. Post-processes the result (cover page, TOC, signatures)
4. Converts Markdown → TipTap JSON
5. Saves to document_templates with is_system_template = true
   and user_id = NULL (these belong to no user, they are global)

Call this function ONCE on app initialization via a 
one-time setup route: GET /api/setup/generate-templates
Protect this route with a secret token in the headers:
  Authorization: Bearer SETUP_SECRET_TOKEN
  (store SETUP_SECRET_TOKEN in .env)

After generation completes, this route should be disabled
or return "Already generated" if templates already exist.

async function generateAllSystemTemplates() {
  
  // Check if already generated
  const { count } = await supabase
    .from('document_templates')
    .select('id', { count: 'exact' })
    .eq('is_system_template', true);
  
  if (count >= 30) {
    console.log('System templates already generated. Skipping.');
    return;
  }

  for (const template of SYSTEM_TEMPLATES_CONFIG) {
    console.log(`Generating: ${template.title}...`);

    // 1. Call Claude API
    const markdown = await callClaudeForTemplate(template);

    // 2. Post-process: add cover page, TOC, signatures
    const structured = addDocumentStructure(
      markdown, 
      template.document_type,
      template.needs_cover_page,
      template.needs_toc
    );

    // 3. Convert to TipTap JSON
    const layout = detectDocumentLayout(structured);
    const tiptapJson = markdownToTipTap(structured, layout.type);

    // 4. Save to Supabase as system template
    await supabase.from('document_templates').insert({
      user_id:            null,       // ← no user, global template
      is_system_template: true,
      document_type:      template.document_type,
      title:              template.title,
      description:        template.description,
      content_markdown:   structured,
      tiptap_json:        tiptapJson,
      layout_type:        layout.type,
      is_mandatory:       template.is_mandatory,
      law_reference:      template.law_reference,
      law_note:           template.law_note,
      // Default header/footer with variables (not yet resolved)
      // These will be resolved per-user when copying to their profile
      header_left:        '{{company_name}}',
      header_center:      '',
      header_right:       '{{document_type}}',
      footer_left:        'ConformiRH — {{current_date}}',
      footer_center:      'Page {{page_number}}',
      footer_right:       '⚠️ À réviser par un professionnel',
      header_separator:   'thick',
      footer_separator:   'thin',
      dynamic_parts_applied: false,  // ← not yet resolved for any user
      generated_at:       new Date().toISOString(),
      version:            1,
    });

    console.log(`✅ ${template.title} saved.`);
    
    // Small delay between API calls to avoid rate limiting
    await new Promise(r => setTimeout(r, 1500));
  }

  console.log('All 30 system templates generated successfully.');
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — CLAUDE API CALL FOR EACH TEMPLATE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function callClaudeForTemplate(template) {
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
        max_tokens: 4000,
        system: MASTER_SYSTEM_PROMPT,
        messages: [{
          role: 'user',
          content: `Génère un modèle complet de ${template.title} 
pour {{company_name}}, une PME québécoise.

${template.specific_instructions}

Structure attendue: ${template.structure}
Longueur cible: ${template.target_length}

Génère le document complet maintenant, en Markdown structuré, 
prêt à être utilisé tel quel.`,
        }],
      }),
    }
  );

  const data = await response.json();
  return data.content[0].text;
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — MASTER SYSTEM PROMPT (used for all 30)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const MASTER_SYSTEM_PROMPT = `
Tu es le meilleur rédacteur de documents RH professionnels 
au Québec et au Canada. Tu rédiges des modèles de référence 
qui seront utilisés comme base par des PME québécoises.

RÈGLES DE RÉDACTION ABSOLUES:

1. LANGUE ET TON: Français québécois professionnel, clair et 
   humain. Compréhensible par un dirigeant de PME sans formation 
   juridique. Ton professionnel mais chaleureux, jamais froid 
   ni robotique.

2. PONCTUATION CRITIQUE: N'utilise JAMAIS le tiret long '–' 
   ou '—' dans le texte courant. Remplace systématiquement 
   par une virgule ',' ou restructure la phrase pour l'éliminer 
   complètement.

3. RÉFÉRENCES LÉGALES: Chaque clause importante cite l'article 
   de loi exact entre parenthèses: (LNT, art. 83.1) ou 
   (Loi 25, art. 3.1). Les lois sont citées en entier à la 
   première mention.

4. INSPIRATION: Inspire-toi des meilleurs documents RH 
   québécois: modèles du Ministère du Travail du Québec, 
   ressources de l'Ordre des CRHA, pratiques des grandes 
   entreprises québécoises (Desjardins, Hydro-Québec, Bell). 
   Le résultat doit être au même niveau de qualité.

5. VARIABLES DYNAMIQUES OBLIGATOIRES: Utilise TOUJOURS ces 
   variables exactes pour les parties personnalisables. 
   Ne mets jamais de texte fixe à la place:
   
   {{company_name}}      → nom de l'entreprise
   {{company_address}}   → adresse complète
   {{company_phone}}     → téléphone
   {{company_website}}   → site web
   {{hr_contact_name}}   → responsable RH
   {{hr_contact_email}}  → email RH
   {{prp_name}}          → responsable protection des données
   {{prp_title}}         → titre du responsable PRP
   {{prp_email}}         → email du responsable PRP
   {{province}}          → province (défaut: Québec)
   {{current_date}}      → date du jour
   {{current_year}}      → année courante
   {{employee_name}}     → nom de l'employé
   {{role_title}}        → titre du poste
   {{start_date}}        → date d'entrée en poste
   {{salary_amount}}     → montant du salaire
   {{salary_frequency}}  → fréquence (horaire/annuel)
   {{probation_period}}  → durée de probation
   {{work_location}}     → lieu de travail
   {{supervisor_name}}   → nom du superviseur

6. FORMAT MARKDOWN STRUCTURÉ:
   # pour le titre principal (page de garde)
   ## pour les sections numérotées
   ### pour les sous-sections
   | tables | pour les tableaux
   --- pour les lignes de signature et séparateurs de page
   > pour les notes de conformité
   [CHAMP À COMPLÉTER] pour les champs spécifiques 
   non couverts par les variables

7. LONGUEUR: Ne raccourcis pas. Un contrat fait 8 à 12 pages. 
   Un manuel fait 20 à 30 pages. Génère la version complète 
   et professionnelle.

8. FIN DE DOCUMENT: Termine TOUJOURS par:
   > **Notes de conformité** — liste des lois appliquées, 
   recommandation de révision par un avocat ou CRHA, 
   date de génération.
`;

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 5 — POST-PROCESSING (cover page, TOC, signatures)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function addDocumentStructure(markdown, docType, 
                               needsCoverPage, needsTOC) {
  let final = '';

  // ── COVER PAGE ──
  if (needsCoverPage) {
    final += `# {{document_title}}\n\n`;
    final += `![Logo {{company_name}}]({{logo_url}})\n\n`;
    final += `**{{company_name}}**\n\n`;
    final += `*Document confidentiel, à usage interne*\n\n`;
    final += `Version 1.0, {{current_date}}\n\n`;
    final += `---\n\n`;
  }

  // ── TABLE OF CONTENTS ──
  if (needsTOC) {
    final += `## Table des matières\n\n`;
    const sections = markdown.match(/^## .+$/gm) || [];
    sections.forEach((s, i) => {
      final += `${i + 1}. ${s.replace('## ', '')}\n`;
    });
    final += `\n---\n\n`;
  }

  // ── MAIN CONTENT ──
  final += markdown;

  // ── SIGNATURE BLOCK ──
  final += `\n\n---\n\n`;
  final += `## Signatures\n\n`;
  final += `**Pour {{company_name}}**\n\n`;
  final += `Nom: {{hr_contact_name}}\n\n`;
  final += `Titre: [TITRE DU SIGNATAIRE]\n\n`;
  final += `Signature: ___________________________\n\n`;
  final += `Date: ________________________________\n\n\n`;
  final += `**Pour l'employé** *(si applicable)*\n\n`;
  final += `Nom: {{employee_name}}\n\n`;
  final += `Signature: ___________________________\n\n`;
  final += `Date: ________________________________\n\n\n`;

  // ── COMPLIANCE NOTES ──
  final += `> **Notes de conformité** — Ce document a été `;
  final += `généré par ConformiRH pour {{company_name}}, `;
  final += `conformément aux lois applicables au Québec et `;
  final += `au Canada. Il est recommandé de le faire réviser `;
  final += `par un avocat spécialisé en droit du travail ou `;
  final += `un CRHA avant utilisation. `;
  final += `Généré le {{current_date}}.\n`;

  return final;
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 6 — USER PROFILE SYNC (fires after onboarding)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

This runs AFTER the user completes the onboarding wizard 
and their company profile exists in the database.
Call it from the frontend right after saving company profile.

async function syncTemplatesToUserProfile(userId) {

  // 1. Fetch all 30 system templates from admin DB
  const { data: systemTemplates } = await supabase
    .from('document_templates')
    .select('*')
    .eq('is_system_template', true);

  // 2. Fetch user's company profile
  const { data: company } = await supabase
    .from('companies')
    .select('*')
    .eq('user_id', userId)
    .single();

  // 3. Fetch user's AI preferences (header/footer settings)
  const { data: prefs } = await supabase
    .from('user_ai_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();

  // 4. Detect brand colors from logo or website
  const brandColors = await getBrandColors(company);

  // 5. Build the variables map for this company
  const vars = {
    '{{company_name}}':      company.name || '[NOM DE L\'ENTREPRISE]',
    '{{company_address}}':   company.address || '[ADRESSE]',
    '{{company_phone}}':     company.phone || '[TÉLÉPHONE]',
    '{{company_website}}':   company.website_url || '[SITE WEB]',
    '{{hr_contact_name}}':   company.hr_contact_name || '[RESPONSABLE RH]',
    '{{hr_contact_email}}':  company.hr_contact_email || '[EMAIL RH]',
    '{{prp_name}}':          company.prp_responsible_name || '[RESPONSABLE PRP]',
    '{{prp_title}}':         company.prp_responsible_title || '[TITRE PRP]',
    '{{prp_email}}':         company.prp_responsible_email || '[EMAIL PRP]',
    '{{province}}':          company.province || 'Québec',
    '{{current_date}}':      formatDateFR(new Date()),
    '{{current_year}}':      new Date().getFullYear().toString(),
    '{{logo_url}}':          company.logo_url || '',
    '{{primary_color}}':     brandColors.primary,
    '{{secondary_color}}':   brandColors.secondary,
  };

  // 6. Resolve header/footer from user prefs or smart defaults
  const headerLeft   = prefs?.default_header_left
                    || company.name 
                    || '{{company_name}}';
  const headerCenter = prefs?.default_header_center || '';
  const headerRight  = prefs?.default_header_right  || '';
  const footerLeft   = prefs?.default_footer_left
                    || `ConformiRH — ${formatDateFR(new Date())}`;
  const footerCenter = prefs?.default_footer_center || 'Page {{page_number}}';
  const footerRight  = prefs?.default_footer_right
                    || '⚠️ À réviser par un professionnel';

  // 7. For each system template, apply variables and save user copy
  for (const template of systemTemplates) {

    // Replace all {{variables}} in content
    let content = template.content_markdown || '';
    Object.entries(vars).forEach(([key, value]) => {
      content = content.replaceAll(key, value);
    });

    // Regenerate TipTap JSON with resolved content + brand colors
    const layout = detectDocumentLayout(content);
    const tiptapJson = markdownToTipTap(content, layout.type, {
      primaryColor:   brandColors.primary,
      secondaryColor: brandColors.secondary,
      logoUrl:        company.logo_url || null,
    });

    // Save personalized copy to user's library
    await supabase.from('document_templates').insert({
      user_id:               userId,
      admin_template_id:     template.id,
      document_type:         template.document_type,
      title:                 template.title,
      description:           template.description,
      content_markdown:      content,
      tiptap_json:           tiptapJson,
      layout_type:           layout.type,
      is_system_template:    false,      // user copy, NOT system
      is_mandatory:          template.is_mandatory,
      law_reference:         template.law_reference,
      law_note:              template.law_note,
      brand_primary_color:   brandColors.primary,
      brand_secondary_color: brandColors.secondary,
      logo_url:              company.logo_url || null,
      header_left:           headerLeft,
      header_center:         headerCenter,
      header_right:          headerRight,
      footer_left:           footerLeft,
      footer_center:         footerCenter,
      footer_right:          footerRight,
      header_separator:      prefs?.header_separator || 'thick',
      footer_separator:      prefs?.footer_separator || 'thin',
      dynamic_parts_applied: true,
      generated_at:          new Date().toISOString(),
      version:               1,
    });
  }
}

// Call this from the frontend after onboarding Step 3:
// After user clicks "Enregistrer mon profil d'entreprise"
// → show progress modal:
//   "📚 Préparation de votre bibliothèque personnalisée..."
//   "✅ 30 modèles personnalisés avec les couleurs 
//    et informations de [company.name]"
// → then redirect to /dashboard

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 7 — BRAND COLORS DETECTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function getBrandColors(company) {

  // SOURCE 1 — Logo uploaded in company profile
  if (company.logo_url) {
    try {
      const ColorThief = require('colorthief');
      const [r, g, b] = await ColorThief.getColor(company.logo_url);
      const primary = rgbToHex(r, g, b);
      const palette = await ColorThief.getPalette(company.logo_url, 2);
      const secondary = rgbToHex(...palette[1]);
      return { primary, secondary, source: 'logo' };
    } catch {}
  }

  // SOURCE 2 — Website theme-color meta tag
  if (company.website_url) {
    try {
      const res = await fetch(company.website_url, {
        headers: { 'User-Agent': 'ConformiRH/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      const html = await res.text();
      const match = html.match(
        /<meta[^>]+name=["']theme-color["'][^>]+content=["'](#[0-9a-fA-F]{3,6})["']/i
      );
      if (match) {
        return { primary: match[1], secondary: '#457B9D', 
                 source: 'website' };
      }
    } catch {}
  }

  // SOURCE 3 — ConformiRH fallback
  return { primary: '#1A1A2E', secondary: '#457B9D', 
           source: 'default' };
}

Apply brand colors in TipTap rendering:
  H1 title border-bottom:     → brand.primary
  H2 section color:           → brand.primary
  Table header background:    → brand.primary
  Cover page title color:     → brand.primary
  Cover page company name:    → brand.primary, bold
  Header left text:           → brand.primary, bold
  Signature line color:       → brand.primary

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 8 — THE 30 TEMPLATES CONFIG ARRAY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const SYSTEM_TEMPLATES_CONFIG = [
{
  document_type: 'contrat_travail',
  title: 'Contrat de travail',
  description: 'Contrat d\'emploi conforme aux normes du travail',
  is_mandatory: true,
  law_reference: 'LNT, art. 83.1',
  law_note: 'OBLIGATOIRE — LNT art. 83.1 (mentions obligatoires incluses auto.)',
  needs_cover_page: true,
  needs_toc: true,
  target_length: '8 à 12 pages',
  structure: 'Page de garde avec logo, table des matières, 10 sections numérotées, page de signatures',
  specific_instructions: `Inclus: identification des parties avec {{company_name}} 
et {{company_address}}, poste {{role_title}}, lieu de travail {{work_location}}, 
horaire, salaire {{salary_amount}} {{salary_frequency}}, avantages sociaux, 
période de probation {{probation_period}} (LNT, art. 82.1), confidentialité, 
propriété intellectuelle, clauses de résiliation et préavis selon ancienneté 
(LNT, art. 82 à 83), juridiction du Québec. Section télétravail si applicable.`
},
{
  document_type: 'lettre_offre_emploi',
  title: 'Lettre d\'offre d\'emploi',
  description: 'Offre formelle d\'emploi au candidat',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Bonne pratique — confirme les conditions avant signature',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages',
  structure: 'Format lettre professionnelle, en-tête avec logo {{company_name}}, corps, signature {{hr_contact_name}}',
  specific_instructions: `Format lettre formelle de {{company_name}}. Date en haut 
à droite. Destinataire: {{employee_name}}. Confirmation du poste {{role_title}}, 
date d'entrée {{start_date}}, salaire {{salary_amount}}, avantages, conditions, 
délai d'acceptation de 5 jours ouvrables. Ton chaleureux et accueillant.`
},
{
  document_type: 'formulaire_embauche',
  title: 'Formulaire d\'embauche (fiche employé)',
  description: 'Collecte d\'informations pour nouvel employé',
  is_mandatory: false,
  law_reference: 'Loi 25, art. 3.1',
  law_note: 'Requis pour dossier RH — inclut consentement Loi 25',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format formulaire avec sections et cases, consentement signé à la fin',
  specific_instructions: `Sections: coordonnées personnelles, adresse, NAS, 
contacts d'urgence, informations bancaires pour dépôt direct, documents fournis 
(identité, droit de travail), consentement Loi 25 pour collecte des données 
(art. 3.1) avec mention de {{prp_name}} comme responsable PRP, déclaration 
sur l'honneur signée.`
},
{
  document_type: 'description_poste',
  title: 'Description de poste',
  description: 'Fiche détaillée du rôle et responsabilités',
  is_mandatory: false,
  law_reference: 'Charte QC, art. 10',
  law_note: 'Recommandé pour clarté des attentes et gestion de performance',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages',
  structure: 'Format fiche sans page de garde, en-tête {{company_name}}, sections claires',
  specific_instructions: `En-tête {{company_name}}. Inclus: titre {{role_title}}, 
département, supérieur {{supervisor_name}}, résumé en 3 lignes, responsabilités 
(8 à 12 points), qualifications requises (formation, expérience, compétences), 
conditions de travail, date de révision. Évite le langage discriminatoire 
(Charte QC, art. 10).`
},
{
  document_type: 'manuel_employe',
  title: 'Manuel de l\'employé',
  description: 'Politiques internes et règles de l\'entreprise',
  is_mandatory: false,
  law_reference: 'LNT, art. 81.19',
  law_note: 'Fortement recommandé — couvre LNT, harcèlement, SST, confidentialité (Loi 25)',
  needs_cover_page: true,
  needs_toc: true,
  target_length: '20 à 30 pages',
  structure: 'Page de garde avec logo, table des matières détaillée, 12 à 15 sections, accusé de réception signé',
  specific_instructions: `Mot de bienvenue chaleureux de {{company_name}}, valeurs 
et culture, horaires et présence, politique de harcèlement obligatoire (LNT, art. 81.19), 
SST (LSST, art. 51), confidentialité et Loi 25 avec {{prp_name}} comme responsable PRP, 
utilisation des technologies, avantages sociaux, procédures disciplinaires progressives, 
procédure de plainte, droit à la déconnexion, accusé de réception.`
},
{
  document_type: 'politique_harcelement',
  title: 'Politique de prévention du harcèlement',
  description: 'Prévention et traitement du harcèlement',
  is_mandatory: true,
  law_reference: 'LNT, art. 81.19',
  law_note: 'OBLIGATOIRE pour tout employeur au Québec (LNT art. 81.19)',
  needs_cover_page: true,
  needs_toc: false,
  target_length: '6 à 8 pages',
  structure: 'Page de garde {{company_name}}, 8 sections, formulaire de plainte en annexe, signatures',
  specific_instructions: `Engagement de {{company_name}}, définition du harcèlement 
psychologique et sexuel avec exemples concrets, comportements interdits, procédure 
de plainte étape par étape, délais de traitement (60 jours), mesures de protection 
du plaignant, sanctions possibles, responsable des plaintes {{hr_contact_name}}, 
formulaire de plainte en annexe.`
},
{
  document_type: 'politique_confidentialite_loi25',
  title: 'Politique de confidentialité et protection des données (Loi 25)',
  description: 'Gouvernance des renseignements personnels',
  is_mandatory: true,
  law_reference: 'Loi 25, art. 3.1',
  law_note: 'OBLIGATOIRE depuis sept. 2023 — mentionne le responsable PRP automatiquement',
  needs_cover_page: true,
  needs_toc: false,
  target_length: '5 à 7 pages',
  structure: 'Page de garde {{company_name}}, 10 sections, date entrée en vigueur, signatures',
  specific_instructions: `Types de renseignements collectés par {{company_name}}, 
finalités, durée de conservation, mesures de sécurité, droits des personnes 
(accès, rectification, portabilité depuis 2024), responsable PRP: {{prp_name}}, 
{{prp_title}}, {{prp_email}}, procédure en cas d'incident, transfert hors Québec. 
Sanctions: jusqu'à 25M$ ou 4% du CA mondial.`
},
{
  document_type: 'politique_sst',
  title: 'Politique de santé et sécurité au travail',
  description: 'Obligations SST de l\'employeur',
  is_mandatory: true,
  law_reference: 'LSST, art. 51',
  law_note: 'Obligatoire — LSST art. 51 (obligations employeur SST)',
  needs_cover_page: true,
  needs_toc: false,
  target_length: '6 à 8 pages',
  structure: 'Page de garde, 9 sections, registre accidents en annexe, signatures',
  specific_instructions: `Déclaration de {{company_name}}, droits et obligations des 
travailleurs, identification des risques, mesures préventives, procédure en cas 
d'accident (LATMP, déclaration 48h à la CNESST), comité SST si 20+ employés, 
programme de prévention, premiers soins, SIMDUT si applicable.`
},
{
  document_type: 'nda',
  title: 'Accord de non-divulgation (NDA)',
  description: 'Protection des informations confidentielles',
  is_mandatory: false,
  law_reference: 'C.c.Q.',
  law_note: 'Recommandé pour postes avec accès à information confidentielle',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format contrat court, signatures des deux parties',
  specific_instructions: `Accord unilatéral et mutuel. Définition précise des 
informations confidentielles de {{company_name}}, obligations des parties, exceptions 
(domaine public, obligation légale), durée recommandée 2 ans post-emploi, sanctions 
en cas de violation (C.c.Q.), juridiction du Québec.`
},
{
  document_type: 'politique_teletravail',
  title: 'Politique de télétravail personnalisée',
  description: 'Entente de télétravail spécifique à l\'employé',
  is_mandatory: false,
  law_reference: 'LNT, art. 85.2',
  law_note: 'LNT art. 85.2: l\'employeur doit assumer les frais du télétravail',
  needs_cover_page: true,
  needs_toc: false,
  target_length: '4 à 5 pages',
  structure: 'Page de garde simple {{company_name}}, 8 sections, annexe inventaire, signatures',
  specific_instructions: `LNT, art. 85.2: {{company_name}} assume les frais. 
Critères d'admissibilité, horaire et disponibilité, équipement fourni et frais 
remboursables, sécurité des données (Loi 25), santé et sécurité à domicile (LSST), 
droit à la déconnexion, révocation possible.`
},
{
  document_type: 'non_concurrence',
  title: 'Entente de non-concurrence / non-sollicitation',
  description: 'Restrictions post-emploi',
  is_mandatory: false,
  law_reference: 'C.c.Q., art. 2089',
  law_note: 'Clause valide si raisonnable en durée, territoire, objet (C.c.Q.)',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format avenant, 5 clauses précises, signatures',
  specific_instructions: `C.c.Q., art. 2089: clause valide si limitée en durée 
(max 1 à 2 ans), territoire (région précise), objet (secteur spécifique). Inclus 
clause de non-sollicitation des clients et employés de {{company_name}}. Explique 
les limites pour qu'elle soit exécutoire.`
},
{
  document_type: 'formulaire_avantages_sociaux',
  title: 'Formulaire d\'adhésion aux avantages sociaux',
  description: 'Inscription aux régimes d\'assurance et REER',
  is_mandatory: false,
  law_reference: 'Loi 25',
  law_note: 'Requis si régime collectif d\'assurance ou REER collectif',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format formulaire par régime, signatures',
  specific_instructions: `En-tête {{company_name}}. Adhésion aux régimes: assurance 
collective (vie, invalidité, médicaments, dentaire), REER collectif, PAE. 
Choix de couverture, désignation de bénéficiaire, consentement partage données 
avec l'assureur (Loi 25) mentionnant {{prp_name}}.`
},
{
  document_type: 'autorisation_antecedents',
  title: 'Autorisation de vérification des antécédents',
  description: 'Consentement pour vérification avant embauche',
  is_mandatory: false,
  law_reference: 'Charte QC, art. 5, Loi 25',
  law_note: 'Obligatoire avant toute vérification (Charte QC art. 5, Loi 25)',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 page',
  structure: 'Format consentement 1 page, signature',
  specific_instructions: `OBLIGATOIRE avant vérification (Charte QC, art. 5, Loi 25). 
En-tête {{company_name}}. Types de vérifications demandées, finalité pour le poste 
{{role_title}}, durée de conservation des données, droit au retrait du consentement, 
coordonnées de {{prp_name}} pour exercer ses droits.`
},
{
  document_type: 'code_conduite',
  title: 'Code de conduite et éthique professionnelle',
  description: 'Règles de conduite professionnelle',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Recommandé — protège l\'entreprise en cas de litige disciplinaire',
  needs_cover_page: true,
  needs_toc: false,
  target_length: '5 à 7 pages',
  structure: 'Page de garde avec logo, 10 sections, accusé de lecture signé',
  specific_instructions: `Valeurs fondamentales de {{company_name}}, comportements 
attendus, conflits d'intérêts, utilisation des ressources de {{company_name}}, 
réseaux sociaux et image de l'entreprise, cadeaux et avantages, signalement 
d'irrégularités, sanctions progressives. Ton inspirant.`
},
{
  document_type: 'politique_equite_salariale',
  title: 'Politique d\'équité salariale',
  description: 'Structure d\'équité salariale',
  is_mandatory: false,
  law_reference: 'Loi sur l\'équité salariale',
  law_note: 'Obligatoire si 10+ emp. avec mixité (Loi sur l\'équité salariale)',
  needs_cover_page: true,
  needs_toc: false,
  target_length: '4 à 5 pages',
  structure: 'Page de garde, 7 sections, signatures',
  specific_instructions: `OBLIGATOIRE si 10+ employés avec mixité. Objectif de la 
politique de {{company_name}}, comité d'équité salariale, méthode d'évaluation 
des emplois, calendrier d'affichage des résultats, maintien tous les 5 ans, 
recours CNESST disponibles.`
},
{
  document_type: 'politique_deconnexion',
  title: 'Politique de déconnexion',
  description: 'Droit à la déconnexion numérique',
  is_mandatory: false,
  law_reference: 'L.C. 2024, c. 17',
  law_note: 'Obligatoire pour employeurs fédéraux (L.C. 2024, c. 17). Fortement recommandée au provincial',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '3 à 4 pages',
  structure: 'Page de garde simple, 6 sections, signatures',
  specific_instructions: `OBLIGATOIRE employeurs fédéraux (L.C. 2024, c. 17). 
Droit de ne pas répondre hors heures de travail, plages horaires protégées, 
exceptions d'urgence définies, outils numériques concernés (courriel, Slack, Teams), 
protection contre les représailles, responsable {{hr_contact_name}}.`
},
{
  document_type: 'politique_ti',
  title: 'Politique sur l\'utilisation des technologies (TI)',
  description: 'Encadrement de l\'utilisation des outils technologiques',
  is_mandatory: false,
  law_reference: 'Loi 25, art. 8.1',
  law_note: 'Encadre la surveillance en milieu de travail (Loi 25 art. 8.1)',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '4 à 5 pages',
  structure: 'Page de garde, 8 sections, accusé de lecture',
  specific_instructions: `Loi 25, art. 8.1: encadrement de la surveillance. 
Équipements de {{company_name}} autorisés, utilisation personnelle permise et interdite, 
surveillance et monitoring avec consentement préalable, réseaux sociaux et image, 
cybersécurité et mots de passe, données personnelles sur appareils, sanctions.`
},
{
  document_type: 'programme_prevention_sst',
  title: 'Programme de prévention SST',
  description: 'Programme formel de prévention en santé-sécurité',
  is_mandatory: false,
  law_reference: 'LSST, art. 59',
  law_note: 'Obligatoire selon secteur et taille (LSST art. 59)',
  needs_cover_page: true,
  needs_toc: true,
  target_length: '8 à 10 pages',
  structure: 'Page de garde, 10 sections, annexes registres, signatures',
  specific_instructions: `OBLIGATOIRE selon secteur (LSST, art. 59). Identification 
des risques par poste chez {{company_name}}, mesures de prévention, équipements de 
protection, formation SST obligatoire, procédures d'urgence, registre des incidents, 
rôles du comité SST.`
},
{
  document_type: 'politique_formation',
  title: 'Politique de formation et développement',
  description: 'Plan de formation et développement des compétences',
  is_mandatory: false,
  law_reference: 'Loi du 1%, c. D-7.1',
  law_note: 'Obligatoire si masse salariale >2M$ — Loi du 1% (c. D-7.1)',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '4 à 5 pages',
  structure: 'Page de garde, 7 sections, formulaire de demande en annexe',
  specific_instructions: `OBLIGATOIRE si masse salariale >2M$ (Loi du 1%, c. D-7.1). 
Engagement de {{company_name}} à investir 1% de la masse salariale, types de formations 
admissibles, processus de demande auprès de {{hr_contact_name}}, remboursement des frais, 
formations obligatoires vs volontaires, plan annuel.`
},
{
  document_type: 'avertissement_disciplinaire',
  title: 'Avertissement disciplinaire',
  description: 'Avertissement verbal, écrit ou final',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Document essentiel pour le dossier disciplinaire progressif',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages par version',
  structure: '3 formulaires distincts (verbal, écrit, final), signatures {{hr_contact_name}}',
  specific_instructions: `3 versions: verbal documenté, écrit, final. En-tête 
{{company_name}}. Faits reprochés précis (date, heure, description), politique 
de {{company_name}} enfreinte, attentes claires, conséquences si récidive, droit 
de l'employé à répondre et à être accompagné, signature ou note de refus.`
},
{
  document_type: 'pip',
  title: 'Plan d\'amélioration de la performance (PIP)',
  description: 'Plan structuré d\'amélioration avec objectifs mesurables',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Recommandé avant toute mesure disciplinaire grave',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format tableau avec sections de suivi, signatures',
  specific_instructions: `Contexte et raison du PIP chez {{company_name}}, objectifs 
SMART avec échéances précises, ressources offertes par {{company_name}} (formation, 
coaching), calendrier suivis hebdomadaires avec {{supervisor_name}}, critères de 
réussite mesurables, conséquences claires si objectifs non atteints.`
},
{
  document_type: 'confirmation_fin_probation',
  title: 'Confirmation de fin de période de probation',
  description: 'Confirmation officielle de la réussite de la période de probation',
  is_mandatory: false,
  law_reference: 'LNT, art. 124',
  law_note: 'Recommandé — confirme le statut permanent de l\'employé',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 page',
  structure: 'Format lettre avec en-tête {{company_name}} et logo, 1 page',
  specific_instructions: `Lettre chaleureux de {{company_name}} confirmant la 
réussite de la probation. Félicitations sincères, rappel des droits acquis 
(LNT, art. 124), ajustements de salaire ou avantages éventuels, invitation 
à continuer à grandir avec {{company_name}}.`
},
{
  document_type: 'lettre_promotion',
  title: 'Lettre de promotion / changement de poste',
  description: 'Notification formelle de promotion ou mutation',
  is_mandatory: false,
  law_reference: 'LNT, art. 97',
  law_note: 'LNT art. 97: modifications substantielles = risque congédiement déguisé',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages',
  structure: 'Format lettre, en-tête avec logo, signature {{hr_contact_name}}',
  specific_instructions: `En-tête {{company_name}} avec logo. Félicitations sincères, 
nouveau titre {{role_title}}, nouvelles responsabilités, nouveau salaire {{salary_amount}}, 
date d'effet {{start_date}}, avantages modifiés. Ton valorisant et motivant, 
souligne la confiance de {{company_name}}.`
},
{
  document_type: 'lettre_modification_conditions',
  title: 'Lettre de modification des conditions de travail',
  description: 'Notification de changement aux conditions d\'emploi',
  is_mandatory: false,
  law_reference: 'LNT, art. 97',
  law_note: 'LNT art. 97: modifications substantielles = risque congédiement déguisé',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages',
  structure: 'Format lettre formelle, accusé de réception signé',
  specific_instructions: `LNT, art. 97: modifications substantielles peuvent constituer 
un congédiement déguisé si refus. En-tête {{company_name}}. Nature précise de la 
modification, date d'effet, délai de réponse de 10 jours ouvrables, recours CNT. 
Ton neutre et factuel.`
},
{
  document_type: 'renouvellement_contrat',
  title: 'Renouvellement de contrat',
  description: 'Renouvellement d\'un contrat à durée déterminée',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Bonne pratique — clause de durée et conditions mises à jour',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages',
  structure: 'Format avenant court, signatures',
  specific_instructions: `En-tête {{company_name}} avec logo. Rappel du contrat 
original (date et poste), nouvelles dates de début et fin, conditions maintenues 
ou modifiées avec {{salary_amount}} mis à jour, clause sur transformation possible 
en contrat indéterminé selon jurisprudence québécoise.`
},
{
  document_type: 'lettre_fin_emploi',
  title: 'Lettre de fin d\'emploi / licenciement',
  description: 'Avis de cessation d\'emploi',
  is_mandatory: false,
  law_reference: 'LNT, art. 82',
  law_note: 'LNT art. 82: délais de préavis calculés automatiquement selon ancienneté',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 à 2 pages',
  structure: 'Format lettre formelle, en-tête avec logo, accusé de réception',
  specific_instructions: `LNT, art. 82: préavis selon ancienneté (1 sem. par année, 
max 8 sem.) ou indemnité compensatoire. En-tête {{company_name}}. Motif général si 
applicable (sans admettre faute de l'employeur), date effective, indemnités dues, 
remise des biens, confidentialité post-emploi.`
},
{
  document_type: 'certificat_emploi',
  title: 'Certificat d\'emploi / lettre de référence',
  description: 'Attestation d\'emploi pour l\'ancien employé',
  is_mandatory: false,
  law_reference: 'LNT, art. 84',
  law_note: 'LNT art. 84: l\'employeur doit remettre un certificat de travail sur demande',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 page',
  structure: 'Format certificat officiel avec sceau ou signature, 1 page',
  specific_instructions: `LNT, art. 84: sur demande obligatoire. En-tête officiel 
{{company_name}} avec logo et {{company_address}}. Inclus UNIQUEMENT: nom de 
{{company_name}}, {{employee_name}}, {{role_title}}, dates d'emploi. 
RIEN d'autre sans consentement (pas de raison de départ, pas d'évaluation).`
},
{
  document_type: 'entente_depart',
  title: 'Entente de départ / quittance',
  description: 'Accord de séparation et quittance mutuelle',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Recommandé par CNT pour finaliser toute rupture d\'emploi',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format contrat, 5 clauses numérotées, signatures des deux parties',
  specific_instructions: `Recommandé CNT pour toute rupture. Entre {{company_name}} 
et {{employee_name}}. Sommes dues (préavis, vacances, heures supp.), indemnité 
négociée, quittance complète et finale de {{company_name}}, clause de non-divulgation 
et non-disparagement mutuelles, remise des biens.`
},
{
  document_type: 'mise_en_garde',
  title: 'Mise en garde formelle',
  description: 'Avertissement formel documenté',
  is_mandatory: false,
  law_reference: null,
  law_note: 'Étape clé dans le processus disciplinaire progressif',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 page',
  structure: 'Format note interne, signatures',
  specific_instructions: `En-tête {{company_name}}. Comportement observé précis, 
date et contexte, attente claire de l'employeur, délai pour amélioration, note 
que ce document sera versé au dossier de {{employee_name}}. Ton ferme mais respectueux.`
},
{
  document_type: 'convocation_disciplinaire',
  title: 'Convocation à une rencontre disciplinaire',
  description: 'Convocation formelle à une rencontre disciplinaire',
  is_mandatory: false,
  law_reference: null,
  law_note: 'L\'employé doit être informé de l\'objet de la rencontre',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '1 page',
  structure: 'Format lettre courte, en-tête {{company_name}}',
  specific_instructions: `L'employé doit connaître l'objet de la rencontre 
(jurisprudence QC). En-tête {{company_name}}. Date, heure, lieu, objet général 
de la rencontre, droit d'être accompagné d'un représentant ou collègue si désiré, 
liste des documents à apporter.`
},
{
  document_type: 'rapport_accident_cnesst',
  title: 'Rapport d\'accident de travail (CNESST)',
  description: 'Déclaration d\'accident de travail',
  is_mandatory: false,
  law_reference: 'LATMP',
  law_note: 'Obligatoire sous LATMP — déclaration dans les 48h à la CNESST',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format formulaire officiel CNESST, toutes les sections requises',
  specific_instructions: `OBLIGATOIRE LATMP: déclaration 48h à la CNESST. 
En-tête {{company_name}} avec {{company_address}}. Informations travailleur, 
description précise de l'accident (où, quand, comment), nature de la blessure, 
témoins, premiers soins, mesures correctives prises par {{company_name}}, 
signature {{hr_contact_name}}. Référence au formulaire ADR-001.`
},
{
  document_type: 'evaluation_performance',
  title: 'Évaluation de performance',
  description: 'Évaluation annuelle ou semi-annuelle',
  is_mandatory: false,
  law_reference: 'Charte QC, art. 10',
  law_note: 'Bonne pratique — documente objectifs et performance',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '3 à 4 pages',
  structure: 'En-tête avec logo, grilles de notation, section commentaires, double signature',
  specific_instructions: `En-tête {{company_name}} avec logo. Période évaluée, 
objectifs fixés vs atteints (tableau), grille de compétences 1 à 5 avec descripteurs, 
points forts, axes d'amélioration constructifs, objectifs SMART prochaine période, 
plan de développement, commentaires libres de {{employee_name}}. 
Éviter tout biais discriminatoire (Charte QC, art. 10).`
},
{
  document_type: 'plan_formation_individuel',
  title: 'Plan de formation individuel (Loi du 1%)',
  description: 'Plan de développement des compétences individuel',
  is_mandatory: false,
  law_reference: 'Loi du 1%, c. D-7.1',
  law_note: 'Loi du 1% (c. D-7.1) — masse salariale >2M$',
  needs_cover_page: false,
  needs_toc: false,
  target_length: '2 à 3 pages',
  structure: 'Format plan avec tableau, signatures',
  specific_instructions: `Loi du 1% (c. D-7.1). Besoins identifiés pour 
{{employee_name}}, formations planifiées (internes et externes) chez {{company_name}}, 
dates, coûts, fournisseurs, objectifs d'apprentissage, méthode d'évaluation des acquis, 
suivi et validation par {{supervisor_name}}.`
},
];

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 9 — IMPLEMENTATION ORDER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

DO THIS NOW — IN THIS EXACT ORDER:

1.  Run SQL migrations in Supabase SQL Editor (Step 1)
2.  Build SYSTEM_TEMPLATES_CONFIG array (Step 8)
3.  Build MASTER_SYSTEM_PROMPT constant (Step 4)
4.  Build callClaudeForTemplate() function (Step 3)
5.  Build addDocumentStructure() post-processor (Step 5)
6.  Build generateAllSystemTemplates() function (Step 2)
7.  Create protected setup route: GET /api/setup/generate-templates
8.  Call the route ONCE to generate all 30 templates
9.  Verify in Supabase: 30 rows in document_templates 
    where is_system_template = true and user_id = null
10. Build getBrandColors() for future use (Step 7)
11. Build syncTemplatesToUserProfile() (Step 6)
12. Wire syncTemplatesToUserProfile() to fire after 
    onboarding Step 3 completion
13. Test with one real user signup: verify 30 personalized 
    copies appear in their library with company data applied

DO NOT BUILD YET:
- Admin dashboard UI (comes in a future prompt)
- Template management interface (comes later)
- "Regénérer les modèles" button (comes with admin dashboard)