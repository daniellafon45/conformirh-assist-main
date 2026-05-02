-- Données de démonstration pour la veille légale (idempotent par titre).
INSERT INTO public.admin_legal_watch (title, summary, suggested_prompt, status)
SELECT
  'Loi 25 — transparence et consentement (rappel 2026)',
  'Vérifier que les politiques de confidentialité et les formulaires de consentement à la collecte de renseignements personnels sont à jour pour les employés.',
  'Tu intègres les exigences de la Loi 25 (modernisation des dispositions sur la protection des renseignements personnels) : mention du responsable de la protection des renseignements personnels, finalités de collecte, droits d''accès et de rectification, conservation et destruction sécurisée.',
  'pending'
WHERE NOT EXISTS (
  SELECT 1 FROM public.admin_legal_watch WHERE title = 'Loi 25 — transparence et consentement (rappel 2026)'
);

INSERT INTO public.admin_legal_watch (title, summary, suggested_prompt, status)
SELECT
  'SST — programme de prévention (LSST art. 51)',
  'Les employeurs québécois doivent maintenir un programme de prévention en santé et sécurité adapté à la taille et au secteur.',
  'Tu rédiges ou mets à jour les sections SST du document en te référant aux obligations de l''employeur en vertu de la LSST (art. 51 et suivants) : identification des risques, mesures de contrôle, formation et participation des travailleurs.',
  'pending'
WHERE NOT EXISTS (
  SELECT 1 FROM public.admin_legal_watch WHERE title = 'SST — programme de prévention (LSST art. 51)'
);

INSERT INTO public.admin_legal_watch (title, summary, suggested_prompt, status)
SELECT
  'Code du travail fédéral — politique de déconnexion',
  'Pour les employeurs sous juridiction fédérale, la L.C. 2024, c. 17 peut imposer une politique écrite sur le droit à la déconnexion.',
  'Lorsque l''employeur relève du régime fédéral, ajoute ou actualise une politique de déconnexion conforme aux attentes du Code canadien du travail et aux lignes directrices publiées en matière de droit à la déconnexion numérique.',
  'pending'
WHERE NOT EXISTS (
  SELECT 1 FROM public.admin_legal_watch WHERE title = 'Code du travail fédéral — politique de déconnexion'
);
