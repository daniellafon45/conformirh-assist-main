export interface HFTemplate {
  id: string;
  name: string;
  group: string;
  html: string;
}

// Tokens: {{NOM_ENTREPRISE}}, {{ADRESSE}}, {{TELEPHONE}}, {{EMAIL}}, {{SITE_WEB}}, {{LOGO}},
//         {{PAGE_ACTUELLE}}, {{TOTAL_PAGES}}, {{DATE_GENERATION}}, {{REF_DOCUMENT}}, {{VERSION}},
//         {{NOM_EMPLOYE}}, {{ANNEE}}, {{CONFIDENTIEL}}, {{DATE_SIGNATURE}}, {{DEPARTEMENT}}

export const HEADER_TEMPLATES: HFTemplate[] = [
  // GROUPE 1 : PROFESSIONNEL
  {
    id: "H-01", name: "Classique Corporate", group: "Professionnel",
    html: `<div style="display:flex;align-items:center;gap:12px;padding-bottom:8px">
<div>{{LOGO}}</div>
<div style="flex:1"><div style="font-weight:bold;font-size:13pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{ADRESSE}} | {{TELEPHONE}} | {{EMAIL}}</div></div></div>
<div style="border-top:2px solid var(--brand-primary,#1a365d);margin-top:4px"></div>`,
  },
  {
    id: "H-02", name: "Executive", group: "Professionnel",
    html: `<div style="display:flex;justify-content:space-between;align-items:center">
<div style="font-weight:bold;font-size:13pt">{{NOM_ENTREPRISE}}</div>
<div>{{LOGO}}</div></div>
<div style="border-top:1px solid #999;margin:6px 0"></div>
<div style="display:flex;justify-content:space-between;font-size:9pt;color:#555">
<span>{{ADRESSE}}</span><span>{{TELEPHONE}} | {{EMAIL}}</span></div>`,
  },
  {
    id: "H-03", name: "Sobre Bicolore", group: "Professionnel",
    html: `<div style="border-left:4px solid var(--brand-primary,#2563eb);padding-left:10px">
<div style="font-size:9pt;color:#333"><strong>{{NOM_ENTREPRISE}}</strong> — {{ADRESSE}} — {{TELEPHONE}}</div>
<div style="border-top:2px double var(--brand-primary,#2563eb);margin-top:6px"></div></div>`,
  },
  {
    id: "H-04", name: "Bandeau Plein", group: "Professionnel",
    html: `<div style="background:var(--brand-primary,#1e3a5f);color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;border-radius:2px">
<div>{{LOGO}}</div>
<div style="font-weight:bold;font-size:13pt">{{NOM_ENTREPRISE}}</div></div>`,
  },
  {
    id: "H-05", name: "Double Ligne", group: "Professionnel",
    html: `<div style="border-top:2px double var(--brand-primary,#333);border-bottom:2px double var(--brand-primary,#333);padding:8px 0;text-align:center">
<div style="display:flex;align-items:center;justify-content:center;gap:12px">
<div>{{LOGO}}</div>
<div style="font-weight:bold;font-size:13pt">{{NOM_ENTREPRISE}}</div></div></div>`,
  },
  {
    id: "H-06", name: "Colonne Colorée", group: "Professionnel",
    html: `<div style="display:flex;gap:0">
<div style="width:6px;background:var(--brand-primary,#2563eb);border-radius:3px;margin-right:12px"></div>
<div style="flex:1"><div style="font-weight:bold;font-size:12pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{ADRESSE}} — {{TELEPHONE}} — {{EMAIL}}</div>
<div style="border-top:1px solid #ddd;margin-top:6px"></div></div></div>`,
  },
  // GROUPE 2 : INSTITUTIONNEL
  {
    id: "H-07", name: "Centré Officiel", group: "Institutionnel",
    html: `<div style="text-align:center">
<div style="margin-bottom:4px">{{LOGO}}</div>
<div style="font-weight:bold;font-size:13pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{ADRESSE}} | {{TELEPHONE}} | {{EMAIL}}</div>
<div style="border-top:2px double #333;margin-top:8px"></div></div>`,
  },
  {
    id: "H-08", name: "Gouvernemental", group: "Institutionnel",
    html: `<div style="border-top:2px double #333;border-bottom:2px double #333;padding:8px 0;text-align:center">
<div style="font-weight:bold;font-size:13pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{ADRESSE}} — {{TELEPHONE}} — {{EMAIL}}</div></div>`,
  },
  {
    id: "H-09", name: "Sceau Central", group: "Institutionnel",
    html: `<div style="display:flex;align-items:center;justify-content:center;gap:20px;font-size:9pt;color:#555">
<span>{{ADRESSE}} — {{TELEPHONE}}</span>
<div>{{LOGO}}</div>
<span>{{EMAIL}} — {{SITE_WEB}}</span></div>
<div style="border-top:2px double #333;margin-top:6px"></div>`,
  },
  {
    id: "H-10", name: "Académique", group: "Institutionnel",
    html: `<div style="display:flex;justify-content:space-between;align-items:flex-start">
<div><div style="font-weight:bold;font-size:12pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{DEPARTEMENT}}</div></div>
<div>{{LOGO}}</div></div>
<div style="border-top:1px solid #aaa;margin-top:6px;position:relative">
<span style="position:absolute;left:0;top:-4px;font-size:8pt;color:#aaa">·</span>
<span style="position:absolute;right:0;top:-4px;font-size:8pt;color:#aaa">·</span></div>`,
  },
  // GROUPE 3 : MODERNE
  {
    id: "H-11", name: "Minimaliste Ligne", group: "Moderne",
    html: `<div style="display:flex;align-items:center;gap:8px">
<span style="font-weight:bold;font-size:11pt;white-space:nowrap">{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ccc"></div></div>`,
  },
  {
    id: "H-12", name: "Moderne Split", group: "Moderne",
    html: `<div style="display:flex;align-items:center;gap:10px">
<div>{{LOGO}}</div>
<div style="width:2px;height:30px;background:var(--brand-primary,#2563eb);border-radius:1px"></div>
<div><div style="font-weight:bold;font-size:11pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{TELEPHONE}} — {{EMAIL}}</div></div></div>`,
  },
  {
    id: "H-13", name: "Point Accent", group: "Moderne",
    html: `<div style="display:flex;justify-content:space-between;align-items:center">
<div style="display:flex;align-items:center;gap:6px">
<span style="color:var(--brand-primary,#2563eb);font-size:14pt;line-height:1">•</span>
<span style="font-weight:bold;font-size:11pt">{{NOM_ENTREPRISE}}</span></div>
<span style="font-size:9pt;color:#555">{{TELEPHONE}} | {{EMAIL}}</span></div>
<div style="border-top:1px dotted #bbb;margin-top:6px"></div>`,
  },
  {
    id: "H-14", name: "Gradient Line", group: "Moderne",
    html: `<div style="display:flex;align-items:center;gap:12px;padding-bottom:6px">
<div>{{LOGO}}</div>
<span style="font-weight:bold;font-size:11pt">{{NOM_ENTREPRISE}}</span></div>
<div style="height:3px;background:linear-gradient(to right,var(--brand-primary,#2563eb),transparent);border-radius:2px"></div>`,
  },
  {
    id: "H-15", name: "Sans Ligne", group: "Moderne",
    html: `<div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px">
<div>{{LOGO}}</div>
<div style="text-align:right"><div style="font-weight:bold;font-size:11pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{TELEPHONE}} — {{EMAIL}}</div></div></div>`,
  },
  // GROUPE 4 : RH & LÉGAL
  {
    id: "H-16", name: "RH Officiel", group: "RH & Légal",
    html: `<div style="display:flex;justify-content:space-between;align-items:flex-start">
<div style="display:flex;align-items:center;gap:10px">
<div>{{LOGO}}</div>
<div><div style="font-weight:bold;font-size:12pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">Service des RH</div></div></div>
<div style="text-align:right;font-size:9pt;color:#555">
<div>Réf : {{REF_DOCUMENT}}</div><div>{{DATE_GENERATION}}</div></div></div>
<div style="border-top:2px double #333;margin-top:6px"></div>`,
  },
  {
    id: "H-17", name: "Confidentiel Flag", group: "RH & Légal",
    html: `<div style="display:flex;justify-content:space-between;align-items:center">
<div style="display:flex;align-items:center;gap:10px">
<div>{{LOGO}}</div>
<span style="font-weight:bold;font-size:12pt">{{NOM_ENTREPRISE}}</span></div>
<span style="background:var(--brand-primary,#dc2626);color:#fff;padding:2px 10px;font-size:9pt;font-weight:bold;border-radius:2px">CONFIDENTIEL</span></div>
<div style="border-top:2px double #333;margin-top:6px"></div>`,
  },
  {
    id: "H-18", name: "Double Colonne RH", group: "RH & Légal",
    html: `<div style="display:flex;gap:0">
<div style="flex:1;padding-right:10px;border-right:1px solid #ccc">
<div style="font-weight:bold;font-size:11pt">{{NOM_ENTREPRISE}}</div>
<div style="font-size:9pt;color:#555">{{ADRESSE}}</div>
<div style="font-size:9pt;color:#555">{{TELEPHONE}} — {{EMAIL}}</div></div>
<div style="flex:1;padding-left:10px;font-size:9pt;color:#555">
<div>Document : {{REF_DOCUMENT}}</div>
<div>Date : {{DATE_GENERATION}}</div></div></div>
<div style="border-top:2px double #333;margin-top:6px"></div>`,
  },
  {
    id: "H-19", name: "Letterhead Classique", group: "RH & Légal",
    html: `<div style="text-align:center">
<div style="margin-bottom:6px">{{LOGO}}</div>
<div style="font-weight:bold;font-size:14pt">{{NOM_ENTREPRISE}}</div>
<div style="border-top:1px solid #aaa;margin:8px auto;width:60%"></div>
<div style="font-size:9pt;color:#555;display:flex;justify-content:center;gap:16px">
<span>{{ADRESSE}}</span><span>{{TELEPHONE}}</span><span>{{EMAIL}}</span></div></div>`,
  },
  {
    id: "H-20", name: "Compact Pro", group: "RH & Légal",
    html: `<div style="display:flex;justify-content:space-between;align-items:center;font-size:9pt">
<div style="display:flex;align-items:center;gap:8px">
<div>{{LOGO}}</div>
<span><strong>{{NOM_ENTREPRISE}}</strong> · {{ADRESSE}} · {{TELEPHONE}} · {{EMAIL}}</span></div>
<span style="color:#555">{{DATE_GENERATION}}</span></div>
<div style="border-top:2px double #333;margin-top:4px"></div>`,
  },
];

export const FOOTER_TEMPLATES: HFTemplate[] = [
  // GROUPE 1 : STANDARD
  {
    id: "F-01", name: "Standard RH", group: "Standard",
    html: `<div style="border-top:2px double #333;padding-top:6px;display:flex;justify-content:space-between;font-size:8pt;color:#555">
<span>Confidentiel — {{NOM_ENTREPRISE}}</span><span>{{VERSION}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  {
    id: "F-02", name: "Tiret Central", group: "Standard",
    html: `<div style="border-top:2px double #333;padding-top:6px;display:flex;align-items:center;font-size:8pt;color:#555">
<span style="white-space:nowrap">{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ccc;margin:0 8px"></div>
<span style="white-space:nowrap">Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  {
    id: "F-03", name: "Triple Zone", group: "Standard",
    html: `<div style="border-top:1px solid #ccc;padding-top:6px;display:flex;justify-content:space-between;font-size:8pt;color:#555">
<span>© {{ANNEE}} {{NOM_ENTREPRISE}}</span><span>Réf : {{REF_DOCUMENT}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  {
    id: "F-04", name: "Discret", group: "Standard",
    html: `<div style="border-top:1px dotted #ccc;padding-top:6px;text-align:center;font-size:8pt;color:#888">
Page {{PAGE_ACTUELLE}} de {{TOTAL_PAGES}} — {{DATE_GENERATION}}</div>`,
  },
  {
    id: "F-05", name: "Bold Footer", group: "Standard",
    html: `<div style="background:var(--brand-primary,#1e3a5f);color:#fff;padding:6px 14px;display:flex;justify-content:space-between;font-size:8pt;border-radius:2px">
<span>Confidentiel — {{NOM_ENTREPRISE}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  // GROUPE 2 : LÉGAL & CONFORMITÉ
  {
    id: "F-06", name: "Mention Légale", group: "Légal & Conformité",
    html: `<div style="border-top:2px double #333;padding-top:6px;font-size:8pt;color:#555">
<div>Ce document ne constitue pas un avis juridique.</div>
<div style="display:flex;justify-content:space-between;margin-top:2px">
<span>{{NOM_ENTREPRISE}} — {{DATE_GENERATION}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div></div>`,
  },
  {
    id: "F-07", name: "LNT Conforme", group: "Légal & Conformité",
    html: `<div style="border-top:2px double #333;padding-top:6px;font-size:8pt;color:#555">
<div>Conforme LNT Québec {{ANNEE}}</div>
<div style="display:flex;align-items:center;margin-top:2px">
<span style="white-space:nowrap">{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ccc;margin:0 8px"></div>
<span style="white-space:nowrap">Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div></div>`,
  },
  {
    id: "F-08", name: "Double Mention", group: "Légal & Conformité",
    html: `<div style="font-size:8pt;color:#555">
<div>Confidentiel — Ne pas reproduire</div>
<div style="border-top:1px solid #ccc;margin:4px 0"></div>
<div style="display:flex;align-items:center">
<span style="white-space:nowrap">{{NOM_ENTREPRISE}} — {{VERSION}}</span>
<div style="flex:1;border-top:1px solid #ccc;margin:0 8px"></div>
<span style="white-space:nowrap">Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div></div>`,
  },
  {
    id: "F-09", name: "Réf Document", group: "Légal & Conformité",
    html: `<div style="border-top:2px double #333;padding-top:6px;display:flex;justify-content:space-between;font-size:8pt;color:#555">
<span>Réf : {{REF_DOCUMENT}}</span><span>{{DATE_GENERATION}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  {
    id: "F-10", name: "Confidentiel Flag", group: "Légal & Conformité",
    html: `<div style="border-top:2px double #333;padding-top:6px;display:flex;align-items:center;font-size:8pt;color:#555">
<span style="background:var(--brand-primary,#dc2626);color:#fff;padding:1px 8px;font-size:7pt;font-weight:bold;border-radius:2px;margin-right:8px">CONFIDENTIEL</span>
<span>{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ccc;margin:0 8px"></div>
<span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  // GROUPE 3 : MODERNE
  {
    id: "F-11", name: "Minimaliste", group: "Moderne",
    html: `<div style="display:flex;justify-content:space-between;font-size:8pt;color:#888;padding-top:12px">
<span>{{NOM_ENTREPRISE}}</span><span>Page {{PAGE_ACTUELLE}}</span></div>`,
  },
  {
    id: "F-12", name: "Point Séparateur", group: "Moderne",
    html: `<div style="border-top:1px dotted #ccc;padding-top:6px;font-size:8pt;color:#555">
{{NOM_ENTREPRISE}} · {{DATE_GENERATION}} · Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</div>`,
  },
  {
    id: "F-13", name: "Gradient Bottom", group: "Moderne",
    html: `<div style="height:3px;background:linear-gradient(to right,var(--brand-primary,#2563eb),transparent);border-radius:2px;margin-bottom:6px"></div>
<div style="display:flex;justify-content:space-between;font-size:8pt;color:#555">
<span>{{NOM_ENTREPRISE}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  {
    id: "F-14", name: "Ligne Accent", group: "Moderne",
    html: `<div style="display:flex;align-items:center;font-size:8pt;color:#555;gap:8px">
<span style="white-space:nowrap">{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ccc"></div>
<span style="white-space:nowrap">Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span>
<div style="width:40px;height:3px;background:var(--brand-primary,#2563eb);border-radius:2px"></div></div>`,
  },
  {
    id: "F-15", name: "Split Moderne", group: "Moderne",
    html: `<div style="display:flex;align-items:center;font-size:8pt;color:#555;gap:8px">
<span>{{NOM_ENTREPRISE}}</span>
<div style="width:2px;height:14px;background:var(--brand-primary,#2563eb);border-radius:1px"></div>
<span>© {{ANNEE}}</span>
<div style="width:2px;height:14px;background:var(--brand-primary,#2563eb);border-radius:1px"></div>
<span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  // GROUPE 4 : RH SPÉCIALISÉ
  {
    id: "F-16", name: "RH Complet", group: "RH Spécialisé",
    html: `<div style="border-top:2px double #333;padding-top:6px;font-size:8pt;color:#555">
<div style="display:flex;justify-content:space-between">
<span>{{NOM_ENTREPRISE}} — RH</span><span>{{REF_DOCUMENT}}</span><span>Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>
<div style="margin-top:2px">Confidentiel — {{DATE_GENERATION}}</div></div>`,
  },
  {
    id: "F-17", name: "Version Track", group: "RH Spécialisé",
    html: `<div style="border-top:1px solid #ccc;padding-top:6px;display:flex;align-items:center;font-size:8pt;color:#555">
<span>{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ddd;margin:0 6px"></div>
<span>{{VERSION}}</span>
<div style="flex:1;border-top:1px solid #ddd;margin:0 6px"></div>
<span>{{DATE_GENERATION}}</span>
<div style="width:20px;border-top:1px solid #ddd;margin:0 6px"></div>
<span>{{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div>`,
  },
  {
    id: "F-18", name: "Signature Track", group: "RH Spécialisé",
    html: `<div style="border-top:2px double #333;padding-top:6px;font-size:8pt;color:#555">
<div style="display:flex;align-items:center">
<span>Signé le : ________________</span>
<div style="flex:1;border-top:1px solid #ccc;margin:0 8px"></div>
<span>Page {{PAGE_ACTUELLE}}</span></div>
<div style="display:flex;justify-content:space-between;margin-top:2px">
<span>{{NOM_ENTREPRISE}}</span><span>Réf : {{REF_DOCUMENT}}</span></div></div>`,
  },
  {
    id: "F-19", name: "Bilingue", group: "RH Spécialisé",
    html: `<div style="border-top:2px double #333;padding-top:6px;font-size:8pt;color:#555">
<div>Confidentiel / Confidential</div>
<div style="display:flex;align-items:center;margin-top:2px">
<span style="white-space:nowrap">{{NOM_ENTREPRISE}}</span>
<div style="flex:1;border-top:1px solid #ccc;margin:0 8px"></div>
<span style="white-space:nowrap">Page {{PAGE_ACTUELLE}}/{{TOTAL_PAGES}}</span></div></div>`,
  },
  {
    id: "F-20", name: "Archive", group: "RH Spécialisé",
    html: `<div style="border-top:2px double #333;border-bottom:2px double #333;padding:4px 0;font-size:8pt;color:#555;text-align:center">
ARCHIVÉ — {{NOM_ENTREPRISE}} — {{DATE_GENERATION}} — Réf : {{REF_DOCUMENT}}</div>`,
  },
];

export const DIVIDER_STYLES = [
  { id: "simple", label: "Tiret simple", css: "border-top:1px solid #333" },
  { id: "double", label: "Tiret double", css: "border-top:3px double #333" },
  { id: "dotted", label: "Pointillé", css: "border-top:1px dotted #999" },
  { id: "dashed", label: "Tireté", css: "border-top:1px dashed #999" },
  { id: "decorative", label: "Décoratif", css: "border-top:1px solid #333;position:relative" },
  { id: "thick", label: "Épais", css: "border-top:3px solid #333" },
  { id: "gradient", label: "Dégradé", css: "height:3px;background:linear-gradient(to right,var(--brand-primary,#333),transparent);border:none" },
];

export const VARIABLE_TOKENS = [
  { token: "{{PAGE_ACTUELLE}}", label: "N° page", description: "Numéro de la page courante" },
  { token: "{{TOTAL_PAGES}}", label: "Total pages", description: "Nombre total de pages" },
  { token: "{{DATE_GENERATION}}", label: "Date du jour", description: "Date de génération" },
  { token: "{{NOM_ENTREPRISE}}", label: "Nom entreprise", description: "Nom de l'entreprise" },
  { token: "{{REF_DOCUMENT}}", label: "Référence", description: "Référence du document" },
  { token: "{{VERSION}}", label: "Version", description: "Version du document (v1.0)" },
  { token: "{{NOM_EMPLOYE}}", label: "Nom employé", description: "Nom de l'employé(e)" },
  { token: "{{ANNEE}}", label: "Année", description: "Année en cours" },
  { token: "{{CONFIDENTIEL}}", label: "CONFIDENTIEL", description: "Mention confidentiel" },
  { token: "{{DATE_SIGNATURE}}", label: "Date signature", description: "Ligne de signature" },
];

export const HEADER_GROUPS = ["Professionnel", "Institutionnel", "Moderne", "RH & Légal"];
export const FOOTER_GROUPS = ["Standard", "Légal & Conformité", "Moderne", "RH Spécialisé"];
