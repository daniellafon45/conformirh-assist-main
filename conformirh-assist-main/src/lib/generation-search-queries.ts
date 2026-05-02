import { getDocumentTypeLabel } from '@/lib/generation-utils';

const queryMap: Record<string, string[]> = {
  contrat_travail: [
    'contrat travail québec 2026 modèle complet',
    'clauses obligatoires contrat emploi LNT québec',
    'employment contract Quebec best practices 2026',
  ],
  lettre_offre_emploi: [
    'modèle lettre offre emploi Québec 2026 professionnel',
    'offre emploi québec exemple bien rédigé',
    'job offer letter Quebec best practices 2026',
    'lettre offre emploi loi normes travail québec obligations',
  ],
  formulaire_embauche: [
    'formulaire embauche québec Loi 25 consentement',
    'fiche employé nouvelle embauche modèle québec',
  ],
  description_poste: [
    'description poste québec modèle professionnel',
    'job description best practices Quebec',
  ],
  manuel_employe: [
    'manuel employé québec politiques internes modèle',
    'employee handbook Quebec LNT harcèlement',
  ],
  politique_harcelement: [
    'politique prévention harcèlement québec modèle 2026',
    'LNT art 81.19 politique harcèlement exemple entreprise',
  ],
  politique_confidentialite_loi25: [
    'politique confidentialité Loi 25 québec modèle',
    'responsable PRP politique entreprise québec',
  ],
  politique_sst: [
    'politique santé sécurité travail LSST québec',
    'obligations employeur SST québec CNESST',
  ],
  nda: [
    'accord confidentialité NDA québec modèle',
    'clause non-divulgation emploi québec',
  ],
  politique_teletravail: [
    'politique télétravail LNT 85.2 québec',
    'entente télétravail modèle québec',
  ],
  non_concurrence: [
    'clause non-concurrence québec C.c.Q. 2089',
    'non-sollicitation modèle québec',
  ],
  formulaire_avantages_sociaux: [
    'adhésion régime collectif assurance québec',
    'formulaire REER collectif employeur',
  ],
  autorisation_antecedents: [
    'autorisation vérification antécédents Charte QC Loi 25',
  ],
  code_conduite: [
    'code conduite éthique entreprise québec modèle',
  ],
  politique_equite_salariale: [
    'politique équité salariale québec loi',
  ],
  politique_deconnexion: [
    'politique déconnexion numérique Canada fédéral 2024',
  ],
  politique_ti: [
    'politique utilisation TI surveillance milieu travail Loi 25',
  ],
  programme_prevention_sst: [
    'programme prévention SST LSST québec modèle',
  ],
  politique_formation: [
    'politique formation Loi du 1% québec',
  ],
  avertissement_disciplinaire: [
    'avertissement disciplinaire modèle québec dossier RH',
  ],
  pip: [
    'plan amélioration performance PIP modèle québec',
  ],
  confirmation_fin_probation: [
    'lettre confirmation fin probation québec',
  ],
  lettre_promotion: [
    'lettre promotion changement poste LNT 97 québec',
  ],
  lettre_modification_conditions: [
    'modification conditions emploi préavis LNT 97 québec',
  ],
  renouvellement_contrat: [
    'renouvellement contrat durée déterminée québec',
  ],
  lettre_fin_emploi: [
    'lettre fin emploi préavis LNT 82 québec',
  ],
  certificat_emploi: [
    'certificat emploi LNT 84 québec',
  ],
  entente_depart: [
    'entente départ quittance CNT québec',
  ],
  mise_en_garde: [
    'mise en garde disciplinaire modèle québec',
  ],
  convocation_disciplinaire: [
    'convocation rencontre disciplinaire québec',
  ],
  rapport_accident_cnesst: [
    'déclaration accident travail CNESST LATMP 48h',
  ],
  evaluation_performance: [
    'évaluation performance employé Charte QC modèle',
  ],
  plan_formation_individuel: [
    'plan formation individuel Loi 1% québec',
  ],
};

export function buildSearchQueries(documentTypeSnake: string, company: { sector?: string | null; province?: string | null }): string[] {
  const docLabel = getDocumentTypeLabel(documentTypeSnake);
  const province = company.province || 'Québec';
  const sector = company.sector || '';

  const specific = queryMap[documentTypeSnake];
  if (specific) {
    return specific.map((q) => q.replace(/\bquébec\b/gi, province).replace(/\bsecteur\b/gi, sector || 'entreprise'));
  }

  return [
    `${docLabel} ${province} modèle professionnel 2026`,
    `${docLabel} exemple bien rédigé entreprise québécoise`,
    `${docLabel} loi conformité québec canada`,
  ];
}
