import { DocumentTypeInfo } from '@/types/database';

// Employee-specific documents (Section A in job wizard)
export const employeeDocuments: DocumentTypeInfo[] = [
  {
    id: 'contrat-travail',
    icon: 'description',
    title: 'Contrat de travail',
    description: 'Contrat d\'emploi conforme aux normes du travail',
    legalNote: 'OBLIGATOIRE — LNT art. 83.1 (mentions obligatoires incluses auto.)',
    isEmployeeSpecific: true,
    isRequired: true,
    isBaseModel: true,
    content: `# CONTRAT DE TRAVAIL

**ENTRE :** {{company_name}}, société dûment constituée, ayant son siège social au {{company_address}} (ci-après l'« Employeur »).
**ET :** {{employee_name}}, résidant au [ADRESSE_EMPLOYÉ] (ci-après l'« Employé »).

### 1. ENGAGEMENT ET FONCTIONS
L'Employeur engage l'Employé à titre de **{{role_title}}**. À ce titre, l'Employé s'engage à exécuter toutes les tâches liées à son poste sous la supervision de {{supervisor_name}}.

### 2. DURÉE ET PÉRIODE D'ESSAI
Le présent contrat débute le {{start_date}}. Une période d'essai de {{probation_period}} mois est prévue, durant laquelle chacune des parties pourra mettre fin à l'emploi conformément à l'article 82.1 de la LNT.

### 3. RÉMUNÉRATION ET AVANTAGES
L'Employeur versera à l'Employé un salaire de {{salary_amount}}$ {{salary_frequency}}. Le paiement s'effectuera par dépôt direct.

### 4. LIEU ET HORAIRE DE TRAVAIL
Le travail s'effectuera en mode {{work_location}}. L'horaire normal est de [HEURES] heures par semaine.

### 5. PROTECTION DES DONNÉES (LOI 25)
L'Employé consent à la collecte et au traitement de ses renseignements personnels nécessaires à la gestion de l'emploi, sous la responsabilité de {{prp_responsible_name}} ({{prp_responsible_email}}).

---
Fait à [VILLE], le {{current_date}}.

Employeur : ____________________ Employé : ____________________`
  },
  {
    id: 'lettre-offre',
    icon: 'mail',
    title: 'Lettre d\'offre d\'emploi',
    description: 'Offre formelle d\'emploi au candidat',
    legalNote: 'Bonne pratique — confirme les conditions avant signature',
    isEmployeeSpecific: true,
    isRequired: true,
  },
  {
    id: 'formulaire-embauche',
    icon: 'person_add',
    title: 'Formulaire d\'embauche (fiche employé)',
    description: 'Collecte d\'informations pour nouvel employé',
    legalNote: 'Requis pour dossier RH — inclut consentement Loi 25',
    isEmployeeSpecific: true,
    isRequired: true,
  },
  {
    id: 'description-poste',
    icon: 'assignment',
    title: 'Description de poste',
    description: 'Fiche détaillée du rôle et responsabilités',
    legalNote: 'Recommandé pour clarté des attentes et gestion de performance',
    isEmployeeSpecific: true,
  },
  {
    id: 'adhesion-avantages',
    icon: 'health_and_safety',
    title: 'Formulaire d\'adhésion aux avantages sociaux',
    description: 'Inscription aux régimes d\'assurance et REER',
    legalNote: 'Requis si régime collectif d\'assurance ou REER collectif',
    isEmployeeSpecific: true,
  },
  {
    id: 'verification-antecedents',
    icon: 'manage_search',
    title: 'Autorisation de vérification des antécédents',
    description: 'Consentement pour vérification avant embauche',
    legalNote: 'Obligatoire avant toute vérification (Charte QC art. 5, Loi 25)',
    isEmployeeSpecific: true,
  },
  {
    id: 'accord-nda',
    icon: 'lock',
    title: 'Accord de non-divulgation (NDA)',
    description: 'Protection des informations confidentielles',
    legalNote: 'Recommandé pour postes avec accès à information confidentielle',
    isEmployeeSpecific: true,
  },
  {
    id: 'politique-teletravail-personnalisee',
    icon: 'home_work',
    title: 'Politique de télétravail personnalisée',
    description: 'Entente de télétravail spécifique à l\'employé',
    legalNote: 'LNT art. 85.2: l\'employeur doit assumer les frais du télétravail',
    isEmployeeSpecific: true,
    conditionalOn: 'teletravail',
  },
  {
    id: 'non-concurrence',
    icon: 'gavel',
    title: 'Entente de non-concurrence / non-sollicitation',
    description: 'Restrictions post-emploi',
    legalNote: 'Clause valide si raisonnable en durée, territoire, objet (C.c.Q.)',
    isEmployeeSpecific: true,
  },
];

// Company-wide documents (Section B in job wizard)
export const companyDocuments: DocumentTypeInfo[] = [
  {
    id: 'manuel-employe',
    icon: 'menu_book',
    title: 'Manuel de l\'employé',
    description: 'Politiques internes et règles de l\'entreprise',
    legalNote: 'Fortement recommandé — couvre LNT, harcèlement, SST, confidentialité (Loi 25)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
  {
    id: 'politique-harcelement',
    icon: 'notification_important',
    title: 'Politique de prévention du harcèlement',
    description: 'Prévention et traitement du harcèlement',
    legalNote: 'OBLIGATOIRE pour tout employeur au Québec (LNT art. 81.19)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
    isRequired: true,
    isBaseModel: true,
    content: `# POLITIQUE DE PRÉVENTION DU HARCÈLEMENT ET DE LA VIOLENCE

**ENTREPRISE :** {{company_name}}
**DATE D'ENTRÉE EN VIGUEUR :** {{current_date}}

### 1. ÉNONCÉ D'ENGAGEMENT
{{company_name}} s'engage à offrir un milieu de travail sain, sécuritaire et exempt de toute forme de harcèlement ou de violence, conformément à l'article 81.19 de la *Loi sur les normes du travail*.

### 2. DÉFINITIONS
Le harcèlement psychologique se définit comme une conduite vexatoire se manifestant par des comportements, des paroles ou des actes répétés, qui sont hostiles ou non désirés.

### 3. PROCÉDURE DE PLAINTE
Toute personne croyant être victime de harcèlement peut s'adresser à {{hr_contact_name}} ({{hr_contact_email}}). Les plaintes seront traitées avec diligence et confidentialité.

### 4. PROTECTION CONTRE LES REPRÉSAILLES
Aucune forme de représailles ne sera tolérée envers quiconque aura formulé une plainte de bonne foi ou collaboré à une enquête.`
  },
  {
    id: 'politique-confidentialite-loi25',
    icon: 'admin_panel_settings',
    title: 'Politique de confidentialité et protection des données (Loi 25)',
    description: 'Gouvernance des renseignements personnels',
    legalNote: 'OBLIGATOIRE depuis sept. 2023 — mentionne le responsable PRP automatiquement',
    isEmployeeSpecific: false,
    isCompanyWide: true,
    isRequired: true,
  },
  {
    id: 'politique-sst',
    icon: 'engineering',
    title: 'Politique de santé et sécurité au travail',
    description: 'Obligations SST de l\'employeur',
    legalNote: 'Obligatoire — LSST art. 51 (obligations employeur SST)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
    isRequired: true,
  },
  {
    id: 'code-conduite',
    icon: 'gavel',
    title: 'Code de conduite et éthique professionnelle',
    description: 'Règles de conduite professionnelle',
    legalNote: 'Recommandé — protège l\'entreprise en cas de litige disciplinaire',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
  {
    id: 'politique-equite-salariale',
    icon: 'balance',
    title: 'Politique d\'équité salariale',
    description: 'Structure d\'équité salariale',
    legalNote: 'Obligatoire si 10+ emp. avec mixité (Loi sur l\'équité salariale)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
  {
    id: 'politique-deconnexion',
    icon: 'do_not_disturb_on',
    title: 'Politique de déconnexion',
    description: 'Droit à la déconnexion numérique',
    legalNote: 'Obligatoire pour employeurs fédéraux (L.C. 2024, c. 17). Fortement recommandée au provincial',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
  {
    id: 'politique-ti',
    icon: 'devices',
    title: 'Politique sur l\'utilisation des technologies (TI)',
    description: 'Encadrement de l\'utilisation des outils technologiques',
    legalNote: 'Encadre la surveillance en milieu de travail (Loi 25 art. 8.1)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
  {
    id: 'programme-prevention-sst',
    icon: 'security',
    title: 'Programme de prévention SST',
    description: 'Programme formel de prévention en santé-sécurité',
    legalNote: 'Obligatoire selon secteur et taille (LSST art. 59)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
  {
    id: 'politique-formation',
    icon: 'school',
    title: 'Politique de formation et développement',
    description: 'Plan de formation et développement des compétences',
    legalNote: 'Obligatoire si masse salariale >2M$ — Loi du 1% (c. D-7.1)',
    isEmployeeSpecific: false,
    isCompanyWide: true,
  },
];

// Additional document types for "Ajouter un document"
export const additionalDocumentTypes: DocumentTypeInfo[] = [
  {
    id: 'avertissement-disciplinaire',
    icon: 'warning',
    title: 'Avertissement disciplinaire',
    description: 'Avertissement verbal, écrit ou final',
    legalNote: 'Document essentiel pour le dossier disciplinaire progressif',
    isEmployeeSpecific: true,
  },
  {
    id: 'plan-amelioration-performance',
    icon: 'trending_up',
    title: 'Plan d\'amélioration de la performance (PIP)',
    description: 'Plan structuré d\'amélioration avec objectifs mesurables',
    legalNote: 'Recommandé avant toute mesure disciplinaire grave',
    isEmployeeSpecific: true,
  },
  {
    id: 'fin-probation',
    icon: 'task_alt',
    title: 'Confirmation de fin de période de probation',
    description: 'Confirmation officielle de la réussite de la période de probation',
    legalNote: 'Recommandé — confirme le statut permanent de l\'employé',
    isEmployeeSpecific: true,
  },
  {
    id: 'lettre-promotion',
    icon: 'celebration',
    title: 'Lettre de promotion / changement de poste',
    description: 'Notification formelle de promotion ou mutation',
    legalNote: 'LNT art. 97: modifications substantielles = risque congédiement déguisé',
    isEmployeeSpecific: true,
  },
  {
    id: 'modification-conditions',
    icon: 'history_edu',
    title: 'Lettre de modification des conditions de travail',
    description: 'Notification de changement aux conditions d\'emploi',
    legalNote: 'LNT art. 97: modifications substantielles = risque congédiement déguisé',
    isEmployeeSpecific: true,
  },
  {
    id: 'renouvellement-contrat',
    icon: 'update',
    title: 'Renouvellement de contrat',
    description: 'Renouvellement d\'un contrat à durée déterminée',
    legalNote: 'Bonne pratique — clause de durée et conditions mises à jour',
    isEmployeeSpecific: true,
  },
  {
    id: 'lettre-fin-emploi',
    icon: 'logout',
    title: 'Lettre de fin d\'emploi / licenciement',
    description: 'Avis de cessation d\'emploi',
    legalNote: 'LNT art. 82: délais de préavis calculés automatiquement selon ancienneté',
    isEmployeeSpecific: true,
  },
  {
    id: 'certificat-emploi',
    icon: 'badge',
    title: 'Certificat d\'emploi / lettre de référence',
    description: 'Attestation d\'emploi pour l\'ancien employé',
    legalNote: 'LNT art. 84: l\'employeur doit remettre un certificat de travail sur demande',
    isEmployeeSpecific: true,
  },
  {
    id: 'entente-depart',
    icon: 'handshake',
    title: 'Entente de départ / quittance',
    description: 'Accord de séparation et quittance mutuelle',
    legalNote: 'Recommandé par CNT pour finaliser toute rupture d\'emploi',
    isEmployeeSpecific: true,
  },
  {
    id: 'mise-en-garde',
    icon: 'report_problem',
    title: 'Mise en garde formelle',
    description: 'Avertissement formel documenté',
    legalNote: 'Étape clé dans le processus disciplinaire progressif',
    isEmployeeSpecific: true,
  },
  {
    id: 'convocation-disciplinaire',
    icon: 'event_repeat',
    title: 'Convocation à une rencontre disciplinaire',
    description: 'Convocation formelle à une rencontre disciplinaire',
    legalNote: 'L\'employé doit être informé de l\'objet de la rencontre',
    isEmployeeSpecific: true,
  },
  {
    id: 'rapport-accident-cnesst',
    icon: 'medical_services',
    title: 'Rapport d\'accident de travail (CNESST)',
    description: 'Déclaration d\'accident de travail',
    legalNote: 'Obligatoire sous LATMP — déclaration dans les 48h à la CNESST',
    isEmployeeSpecific: true,
  },
  {
    id: 'evaluation-performance',
    icon: 'query_stats',
    title: 'Évaluation de performance',
    description: 'Évaluation annuelle ou semi-annuelle',
    legalNote: 'Bonne pratique — documente objectifs et performance',
    isEmployeeSpecific: true,
  },
  {
    id: 'plan-formation-individuel',
    icon: 'history_edu',
    title: 'Plan de formation individuel (Loi du 1%)',
    description: 'Plan de développement des compétences individuel',
    legalNote: 'Loi du 1% (c. D-7.1) — masse salariale >2M$',
    isEmployeeSpecific: true,
  },
];

export const allDocumentTypes = [...employeeDocuments, ...companyDocuments, ...additionalDocumentTypes];

export function getDocumentTypeInfo(typeId: string): DocumentTypeInfo | undefined {
  return allDocumentTypes.find(d => d.id === typeId);
}

// Compliance items for the compliance dashboard
export const complianceItems = [
  {
    id: 'politique-harcelement',
    label: 'Politique de prévention du harcèlement',
    law: 'LNT art. 81.19',
    required: true,
    requiredFor: 'TOUTES entreprises',
  },
  {
    id: 'politique-sst',
    label: 'Programme SST de base',
    law: 'LSST art. 51',
    required: true,
    requiredFor: 'TOUTES entreprises',
  },
  {
    id: 'politique-confidentialite-loi25',
    label: 'Politique confidentialité / Loi 25',
    law: 'Loi 25, art. 3.1',
    required: true,
    requiredFor: 'TOUTES entreprises',
  },
  {
    id: 'prp-designe',
    label: 'Responsable PRP désigné',
    law: 'Loi 25',
    required: true,
    requiredFor: 'TOUTES entreprises',
    isProfileCheck: true,
  },
  {
    id: 'programme-prevention-sst',
    label: 'Comité SST',
    law: 'LSST art. 68',
    required: false,
    requiredFor: 'si 20+ employés',
    requiredSize: ['20-49', '50-99', '100+'] as string[],
  },
  {
    id: 'politique-equite-salariale',
    label: 'Programme équité salariale',
    law: 'Loi sur l\'équité salariale',
    required: false,
    requiredFor: 'si 50+ employés',
    requiredSize: ['50-99', '100+'] as string[],
  },
  {
    id: 'politique-deconnexion',
    label: 'Politique de déconnexion',
    law: 'L.C. 2024, c. 17',
    required: false,
    requiredFor: 'si compétence fédérale',
    requiredJurisdiction: 'federal_ca',
  },
];

// Template library items
export const templateLibrary: DocumentTypeInfo[] = [
  ...employeeDocuments,
  ...companyDocuments,
];
