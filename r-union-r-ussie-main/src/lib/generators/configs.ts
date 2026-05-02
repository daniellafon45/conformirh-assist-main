import type { GeneratorConfig, GeneratorCategory, UserProfile } from "./types";
import { cond } from "./thresholds";

// ═══════════════════════════════════════════
// CATEGORY: EMBAUCHE & CONTRATS
// ═══════════════════════════════════════════

const cdi: GeneratorConfig = {
  id: "contrat-cdi",
  title: "Contrat de travail à durée indéterminée (CDI)",
  shortTitle: "Contrat CDI",
  description: "Générez un contrat de travail permanent conforme à la LNT, incluant les clauses obligatoires selon votre profil d'entreprise.",
  category: "embauche",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Employeur", "Employé(e)"],
  fields: [
    {
      title: "Parties au contrat",
      fields: [
        { id: "employerName", label: "Nom de l'employeur / entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Le nom légal tel qu'enregistré au Registraire des entreprises du Québec." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", colSpan: 2, placeholder: "Adresse complète", tooltip: "Adresse du siège social ou du lieu principal d'activité." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-0000", tooltip: "Numéro principal de l'entreprise." },
        { id: "employerEmail", label: "Courriel de l'entreprise", type: "text", placeholder: "rh@entreprise.ca", tooltip: "Adresse courriel principale (RH ou direction)." },
        { id: "employeeName", label: "Nom complet de l'employé(e)", type: "text", required: true, placeholder: "Prénom et nom", tooltip: "Nom légal complet de la personne embauchée." },
        { id: "employeeAddress", label: "Adresse de l'employé(e)", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de résidence de l'employé(e) au moment de la signature." },
        { id: "employeePhone", label: "Téléphone de l'employé(e)", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Numéro de téléphone personnel." },
        { id: "employeeEmail", label: "Courriel de l'employé(e)", type: "text", placeholder: "courriel@exemple.ca", tooltip: "Adresse courriel personnelle." },
      ],
    },
    {
      title: "Conditions d'emploi",
      fields: [
        { id: "position", label: "Titre du poste", type: "text", required: true, placeholder: "Ex: Analyste comptable", tooltip: "Titre officiel qui apparaîtra sur le contrat et les documents RH." },
        { id: "department", label: "Département / Service", type: "text", placeholder: "Ex: Comptabilité", tooltip: "Département ou service d'affectation de l'employé(e)." },
        { id: "startDate", label: "Date d'entrée en fonction", type: "date", required: true, tooltip: "Premier jour de travail prévu." },
        { id: "workLocation", label: "Lieu de travail", type: "text", placeholder: "Adresse ou lieu habituel", tooltip: "Lieu principal où l'employé(e) exercera ses fonctions." },
        { id: "probationPeriod", label: "Période d'essai", type: "text", placeholder: "Ex: 3 mois (max. selon LNT)", helperText: "Maximum 3 mois selon la LNT", tooltip: "Durée pendant laquelle l'employeur évalue l'employé. Maximum 3 mois selon la LNT." },
      ],
    },
    {
      title: "Rémunération",
      fields: [
        { id: "salary", label: "Salaire ($/h ou $/an)", type: "text", required: true, placeholder: "Ex: 55 000 $/an ou 28,50 $/h", helperText: "Minimum 16,10 $/h en 2025 (LNT)", tooltip: "Salaire brut proposé. Le minimum légal au Québec est de 16,10 $/h en 2025." },
        { id: "remunerationType", label: "Type(s) de rémunération", type: "textarea", colSpan: 2, placeholder: "Ex: Annuelle + commission ; Horaire + pourboire", helperText: "Listez : Horaire, Hebdomadaire, Annuelle, Commission, Base + commission, Pourboire, Rendement, Forfait", tooltip: "Cochez ou listez le ou les modes de rémunération qui s'appliquent." },
        { id: "tipSharing", label: "Convention de partage des pourboires", type: "select", options: [{ value: "non", label: "Non applicable" }, { value: "oui", label: "Oui — voir précisions" }], tooltip: "Si l'employé reçoit des pourboires, indiquez si une convention de partage existe." },
        { id: "tipSharingDetails", label: "Précisions sur le partage des pourboires", type: "textarea", colSpan: 2, placeholder: "Ex: Pool partagé entre serveurs et bus à 80/20…", tooltip: "Décrivez les modalités si une convention de partage est en place." },
        { id: "payPeriod", label: "Période de paie", type: "select", options: [{ value: "hebdomadaire", label: "Hebdomadaire" }, { value: "bi-hebdomadaire", label: "Aux deux semaines" }, { value: "mensuelle", label: "Mensuelle" }, { value: "autre", label: "Autre" }], tooltip: "Fréquence à laquelle le salaire est versé." },
        { id: "paymentMethod", label: "Mode de versement", type: "select", options: [{ value: "depot_direct", label: "Dépôt direct" }, { value: "cheque", label: "Chèque" }, { value: "comptant", label: "Comptant" }], tooltip: "Mode utilisé pour verser la paie." },
        { id: "monetaryBenefits", label: "Avantages pécuniaires (auto, logement, etc.)", type: "textarea", colSpan: 2, placeholder: "Ex: Voiture de fonction, allocation logement…", tooltip: "Avantages en nature ou allocations qui s'ajoutent au salaire." },
        { id: "salaryReview", label: "Révision salariale prévue", type: "text", placeholder: "Ex: Annuelle, en janvier", tooltip: "Fréquence prévue des révisions de salaire." },
        { id: "benefits", label: "Avantages sociaux", type: "textarea", placeholder: "Assurances, REER, jours de congé supplémentaires...", colSpan: 2, tooltip: "Listez tous les avantages offerts en plus du salaire (assurances, REER, vacances supplémentaires, etc.)." },
      ],
    },
    {
      title: "Conditions de travail",
      fields: [
        { id: "schedule", label: "Horaire de travail", type: "text", colSpan: 2, placeholder: "Ex: Lundi au vendredi, 8h30 à 17h00", tooltip: "Jours et heures de travail réguliers." },
        { id: "weeklyHours", label: "Heures par semaine", type: "number", placeholder: "Ex: 40", min: 0, max: 80, tooltip: "Nombre d'heures hebdomadaires prévues au contrat." },
        { id: "normalWeek", label: "Semaine normale de l'entreprise (heures)", type: "number", placeholder: "Ex: 40", min: 0, max: 80, helperText: "40h selon la LNT", tooltip: "Durée de la semaine normale de travail dans votre entreprise." },
        { id: "scheduleType", label: "Type d'horaire", type: "select", options: [{ value: "fixe", label: "Fixe" }, { value: "variable", label: "Variable" }], tooltip: "Indique si l'horaire est fixe ou variable." },
        { id: "scheduleDetails", label: "Précisions sur l'horaire (jours, modalités)", type: "textarea", colSpan: 2, placeholder: "Ex: Rotation 4 jours / 3 jours…", tooltip: "Détaillez les modalités si l'horaire est variable ou particulier." },
        { id: "mealBreak", label: "Période de repas (minutes)", type: "number", placeholder: "Ex: 30", min: 0, max: 240, tooltip: "Durée de la pause repas accordée à l'employé." },
      ],
    },
    {
      title: "Vacances et congés",
      fields: [
        { id: "vacationDays", label: "Vacances (jours par année)", type: "number", placeholder: "Ex: 10", min: 0, max: 60, tooltip: "Nombre de jours de vacances accordés annuellement." },
        { id: "vacationSeniorityYears", label: "Après combien d'années de service", type: "number", placeholder: "Ex: 3", min: 0, max: 40, tooltip: "Ancienneté à partir de laquelle les vacances bonifiées s'appliquent." },
        { id: "vacationSeniorityWeeks", label: "Semaines de vacances après ce seuil", type: "number", placeholder: "Ex: 3", min: 0, max: 12, tooltip: "Nombre de semaines de vacances après le seuil d'ancienneté." },
        { id: "extraLeaves", label: "Congés supplémentaires accordés", type: "textarea", colSpan: 2, placeholder: "Ex: Congé d'anniversaire, journées personnelles…", tooltip: "Tout congé que l'entreprise offre en plus des minimums légaux." },
        { id: "vacationRefDate", label: "Année de référence des vacances — début", type: "date", tooltip: "Date à laquelle commence l'année de référence pour le calcul des vacances." },
      ],
    },
    {
      title: "Obligations légales conditionnelles",
      fields: [
        { id: "rverClause", label: "Clause RVER incluse dans le contrat", type: "checkbox", condition: cond.emp10, helperText: "Loi sur les RVER — obligatoire pour 10+ employés", tooltip: "Régime volontaire d'épargne-retraite, obligatoire si vous avez 10 employés ou plus." },
        { id: "francisationClause", label: "Clause de francisation incluse", type: "checkbox", condition: cond.emp25, helperText: "Charte de la langue française — obligatoire pour 25+ employés", tooltip: "Obligation de francisation du milieu de travail pour les entreprises de 25+ employés." },
        { id: "formationClause", label: "Clause engagement formation (Loi 90)", type: "checkbox", condition: cond.payroll2M, helperText: "Loi du 1% — masse salariale > 2 000 000 $", tooltip: "Obligation d'investir 1% de la masse salariale en formation si elle dépasse 2M$." },
      ],
    },
    {
      title: "Clauses particulières",
      fields: [
        { id: "uniformProvided", label: "Uniforme fourni par l'employeur", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Indiquez si un uniforme est fourni." },
        { id: "uniformDetails", label: "Description de l'uniforme", type: "text", placeholder: "Ex: Chandail polo + pantalon noir", tooltip: "Précisez l'uniforme si applicable." },
        { id: "toolsProvided", label: "Outils de travail fournis", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Outils fournis par l'employeur." },
        { id: "toolsDetails", label: "Description des outils fournis", type: "text", placeholder: "Ex: Ordinateur portable, casque…", tooltip: "Listez les outils fournis." },
        { id: "ppeProvided", label: "EPI (équipements de protection) fournis", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Équipements de protection individuelle fournis." },
        { id: "ppeDetails", label: "Description des EPI fournis", type: "text", placeholder: "Ex: Bottes, casque, gants…", tooltip: "Listez les EPI fournis." },
        { id: "travelReimbursement", label: "Remboursement des déplacements", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Indiquez si les déplacements sont remboursés." },
        { id: "travelReimbursementDetails", label: "Conditions / taux de remboursement", type: "text", placeholder: "Ex: 0,68 $/km selon barème ARC", tooltip: "Précisez les conditions ou le taux." },
        { id: "groupInsurance", label: "Assurance collective", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Assurance collective offerte." },
        { id: "groupInsuranceDetails", label: "Régime d'assurance et part employé(%)", type: "text", placeholder: "Ex: Régime Sun Life — 40 % employé", tooltip: "Nom du régime et pourcentage payé par l'employé." },
        { id: "confidentiality", label: "Inclure une clause de confidentialité", type: "checkbox", tooltip: "Protège les informations sensibles de l'entreprise. Recommandé pour la plupart des postes." },
        { id: "confidentialityDetails", label: "Précisions confidentialité (durée, info visées)", type: "textarea", colSpan: 2, placeholder: "Ex: 2 ans après la fin du contrat — données clients, propriété intellectuelle…", tooltip: "Précisez la durée et les informations visées." },
        { id: "nonCompete", label: "Inclure une clause de non-concurrence", type: "checkbox", tooltip: "Empêche l'employé de travailler chez un concurrent après son départ. Doit être raisonnable en durée et territoire." },
        { id: "nonCompeteDetails", label: "Non-concurrence — durée, territoire, domaine", type: "textarea", colSpan: 2, placeholder: "Ex: 12 mois, région métropolitaine de Montréal, secteur informatique", helperText: "Doit être limitée dans le temps, l'espace et la nature du travail (Code civil QC).", tooltip: "Précisez la durée, le territoire et le domaine d'activité visé." },
        { id: "nonSolicitation", label: "Inclure une clause de non-sollicitation", type: "checkbox", tooltip: "Empêche l'employé de solliciter clients ou collègues après son départ." },
        { id: "nonSolicitationDetails", label: "Non-sollicitation — durée et type (clients/employés)", type: "textarea", colSpan: 2, placeholder: "Ex: 12 mois — clients et employés", tooltip: "Précisez la durée et la cible (clients, employés, ou les deux)." },
        { id: "ipBelongsToEmployer", label: "Propriété intellectuelle appartient à l'employeur", type: "checkbox", tooltip: "Toute création faite dans le cadre du travail appartient à l'employeur." },
        { id: "cnesstContact", label: "Personne responsable accidents du travail (nom + tél)", type: "text", colSpan: 2, placeholder: "Ex: Marie Tremblay — 514 555-1212", tooltip: "Personne à contacter en cas d'accident de travail." },
        { id: "accidentRegisterLocation", label: "Emplacement du registre d'accidents", type: "text", colSpan: 2, placeholder: "Ex: Bureau de la réception, classeur RH", tooltip: "Lieu physique ou numérique où le registre est conservé." },
        { id: "requiredTrainings", label: "Formations exigées à l'embauche", type: "textarea", colSpan: 2, placeholder: "Ex: SIMDUT, secourisme en milieu de travail…", tooltip: "Formations que l'employé doit compléter à l'embauche." },
        { id: "signatureCity", label: "Lieu de signature du contrat (ville)", type: "text", placeholder: "Ex: Montréal", tooltip: "Ville où le contrat est signé." },
      ],
    },
  ],
  promptInstructions: `Rédige un contrat de travail à durée indéterminée complet avec articles numérotés. Inclus:
- Identification des parties
- Objet du contrat et description du poste
- Rémunération et avantages
- Horaire et lieu de travail
- Période d'essai et conditions
- Obligations de l'employé (loyauté, confidentialité si coché)
- Clause de non-concurrence si cochée (raisonnable en durée et territoire selon jurisprudence QC)
- Préavis légal selon l'art. 82 de la LNT
- Normes minimales applicables (LNT)
- Clauses conditionnelles activées selon le profil
- Recours disponibles à la CNESST`,
};

const cdd: GeneratorConfig = {
  id: "contrat-cdd",
  title: "Contrat de travail à durée déterminée (CDD)",
  shortTitle: "Contrat CDD",
  description: "Créez un contrat à terme fixe avec les clauses de non-renouvellement automatique conformes à la LNT.",
  category: "embauche",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Employeur", "Employé(e)"],
  fields: [
    {
      title: "Parties au contrat",
      fields: [
        { id: "employerName", label: "Nom de l'employeur / entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal tel qu'au Registraire des entreprises." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", colSpan: 2, placeholder: "Adresse complète", tooltip: "Adresse complète du siège social." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-0000", tooltip: "Numéro principal de l'entreprise." },
        { id: "employerEmail", label: "Courriel de l'entreprise", type: "text", placeholder: "rh@entreprise.ca", tooltip: "Adresse courriel principale (RH ou direction)." },
        { id: "employeeName", label: "Nom complet de l'employé(e)", type: "text", required: true, placeholder: "Prénom et nom", tooltip: "Nom légal complet de la personne embauchée." },
        { id: "employeeAddress", label: "Adresse de l'employé(e)", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de résidence actuelle." },
        { id: "employeePhone", label: "Téléphone de l'employé(e)", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Numéro de téléphone personnel." },
        { id: "employeeEmail", label: "Courriel de l'employé(e)", type: "text", placeholder: "courriel@exemple.ca", tooltip: "Adresse courriel personnelle." },
      ],
    },
    {
      title: "Conditions d'emploi",
      fields: [
        { id: "position", label: "Titre du poste", type: "text", required: true, placeholder: "Ex: Chargé(e) de projet", tooltip: "Titre officiel du poste pour la durée du contrat." },
        { id: "startDate", label: "Date de début", type: "date", required: true, startBefore: "endDate", tooltip: "Premier jour de travail." },
        { id: "endDate", label: "Date de fin", type: "date", required: true, endAfter: "startDate", tooltip: "Dernier jour prévu du contrat. Le contrat se termine automatiquement à cette date." },
        { id: "contractReason", label: "Motif du contrat à durée déterminée", type: "textarea", required: true, colSpan: 2, placeholder: "Ex: Remplacement de congé maternité, projet spécifique...", tooltip: "La raison justifiant un contrat à terme. Requis pour la validité légale du CDD." },
        { id: "workLocation", label: "Lieu de travail", type: "text", placeholder: "Adresse ou lieu habituel", tooltip: "Lieu principal d'exercice des fonctions." },
      ],
    },
    {
      title: "Rémunération",
      fields: [
        { id: "salary", label: "Salaire", type: "text", required: true, placeholder: "Ex: 52 000 $/an", helperText: "Minimum 16,10 $/h en 2025", tooltip: "Salaire brut pour la durée du contrat." },
        { id: "remunerationType", label: "Type(s) de rémunération", type: "textarea", colSpan: 2, placeholder: "Ex: Horaire + pourboire ; Annuelle + commission", helperText: "Listez : Horaire, Hebdomadaire, Annuelle, Commission, Base + commission, Pourboire, Rendement, Forfait", tooltip: "Mode(s) de rémunération applicable(s)." },
        { id: "tipSharing", label: "Convention de partage des pourboires", type: "select", options: [{ value: "non", label: "Non applicable" }, { value: "oui", label: "Oui — voir précisions" }], tooltip: "Indiquez si une convention de partage existe." },
        { id: "tipSharingDetails", label: "Précisions sur le partage des pourboires", type: "textarea", colSpan: 2, placeholder: "Ex: Pool partagé entre serveurs et bus à 80/20…", tooltip: "Décrivez les modalités si applicable." },
        { id: "payPeriod", label: "Période de paie", type: "select", options: [{ value: "hebdomadaire", label: "Hebdomadaire" }, { value: "bi-hebdomadaire", label: "Aux deux semaines" }, { value: "mensuelle", label: "Mensuelle" }, { value: "autre", label: "Autre" }], tooltip: "Fréquence de versement du salaire." },
        { id: "paymentMethod", label: "Mode de versement", type: "select", options: [{ value: "depot_direct", label: "Dépôt direct" }, { value: "cheque", label: "Chèque" }, { value: "comptant", label: "Comptant" }], tooltip: "Mode utilisé pour verser la paie." },
        { id: "monetaryBenefits", label: "Avantages pécuniaires (auto, logement, etc.)", type: "textarea", colSpan: 2, placeholder: "Ex: Voiture de fonction, allocation logement…", tooltip: "Avantages en nature ou allocations." },
        { id: "salaryReview", label: "Révision salariale prévue", type: "text", placeholder: "Ex: À mi-contrat", tooltip: "Fréquence de révision salariale, le cas échéant." },
        { id: "benefits", label: "Avantages sociaux", type: "textarea", placeholder: "Assurances, congés...", colSpan: 2, tooltip: "Avantages offerts pendant la durée du contrat." },
      ],
    },
    {
      title: "Conditions de travail",
      fields: [
        { id: "schedule", label: "Horaire de travail", type: "text", colSpan: 2, placeholder: "Ex: 35h/semaine, lundi au vendredi", tooltip: "Horaire hebdomadaire prévu." },
        { id: "weeklyHours", label: "Heures par semaine", type: "number", placeholder: "Ex: 35", min: 0, max: 80, tooltip: "Nombre d'heures hebdomadaires prévues." },
        { id: "normalWeek", label: "Semaine normale de l'entreprise (heures)", type: "number", placeholder: "Ex: 40", min: 0, max: 80, helperText: "40h selon la LNT", tooltip: "Durée de la semaine normale dans votre entreprise." },
        { id: "scheduleType", label: "Type d'horaire", type: "select", options: [{ value: "fixe", label: "Fixe" }, { value: "variable", label: "Variable" }], tooltip: "Indique si l'horaire est fixe ou variable." },
        { id: "scheduleDetails", label: "Précisions sur l'horaire", type: "textarea", colSpan: 2, placeholder: "Ex: Quart de jour, rotation 4/3…", tooltip: "Détaillez les modalités si nécessaire." },
        { id: "mealBreak", label: "Période de repas (minutes)", type: "number", placeholder: "Ex: 30", min: 0, max: 240, tooltip: "Durée de la pause repas." },
      ],
    },
    {
      title: "Vacances et congés",
      fields: [
        { id: "vacationDays", label: "Vacances (jours par année)", type: "number", placeholder: "Ex: 10", min: 0, max: 60, tooltip: "Nombre de jours de vacances accordés annuellement." },
        { id: "vacationSeniorityYears", label: "Après combien d'années de service", type: "number", placeholder: "Ex: 3", min: 0, max: 40, tooltip: "Ancienneté pour vacances bonifiées." },
        { id: "vacationSeniorityWeeks", label: "Semaines de vacances après ce seuil", type: "number", placeholder: "Ex: 3", min: 0, max: 12, tooltip: "Semaines de vacances après le seuil d'ancienneté." },
        { id: "extraLeaves", label: "Congés supplémentaires accordés", type: "textarea", colSpan: 2, placeholder: "Ex: Journées personnelles…", tooltip: "Congés offerts en plus des minimums légaux." },
        { id: "vacationRefDate", label: "Année de référence des vacances — début", type: "date", tooltip: "Date de début de l'année de référence pour les vacances." },
      ],
    },
    {
      title: "Obligations légales conditionnelles",
      fields: [
        { id: "rverClause", label: "Clause RVER", type: "checkbox", condition: cond.emp10, tooltip: "Régime d'épargne-retraite obligatoire pour 10+ employés." },
        { id: "francisationClause", label: "Clause de francisation", type: "checkbox", condition: cond.emp25, tooltip: "Obligation de francisation pour 25+ employés." },
        { id: "formationClause", label: "Clause formation (Loi 90)", type: "checkbox", condition: cond.payroll2M, tooltip: "Obligation de formation si masse salariale > 2M$." },
      ],
    },
    {
      title: "Clauses particulières",
      fields: [
        { id: "uniformProvided", label: "Uniforme fourni par l'employeur", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Indiquez si un uniforme est fourni." },
        { id: "uniformDetails", label: "Description de l'uniforme", type: "text", placeholder: "Ex: Chandail polo + pantalon noir", tooltip: "Précisez l'uniforme si applicable." },
        { id: "toolsProvided", label: "Outils de travail fournis", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Outils fournis par l'employeur." },
        { id: "toolsDetails", label: "Description des outils fournis", type: "text", placeholder: "Ex: Ordinateur portable, casque…", tooltip: "Listez les outils fournis." },
        { id: "ppeProvided", label: "EPI (équipements de protection) fournis", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Équipements de protection fournis." },
        { id: "ppeDetails", label: "Description des EPI fournis", type: "text", placeholder: "Ex: Bottes, casque, gants…", tooltip: "Listez les EPI fournis." },
        { id: "travelReimbursement", label: "Remboursement des déplacements", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Déplacements remboursés ?" },
        { id: "travelReimbursementDetails", label: "Conditions / taux de remboursement", type: "text", placeholder: "Ex: 0,68 $/km selon barème ARC", tooltip: "Précisez les conditions ou le taux." },
        { id: "groupInsurance", label: "Assurance collective", type: "select", options: [{ value: "non", label: "Non" }, { value: "oui", label: "Oui" }], tooltip: "Assurance collective offerte." },
        { id: "groupInsuranceDetails", label: "Régime d'assurance et part employé(%)", type: "text", placeholder: "Ex: Régime Sun Life — 40 % employé", tooltip: "Nom du régime et pourcentage payé par l'employé." },
        { id: "confidentiality", label: "Inclure une clause de confidentialité", type: "checkbox", tooltip: "Protège les informations sensibles de l'entreprise." },
        { id: "confidentialityDetails", label: "Précisions confidentialité (durée, info visées)", type: "textarea", colSpan: 2, placeholder: "Ex: 2 ans après la fin du contrat…", tooltip: "Précisez la durée et les informations visées." },
        { id: "nonCompete", label: "Inclure une clause de non-concurrence", type: "checkbox", tooltip: "Doit être raisonnable en durée et territoire." },
        { id: "nonCompeteDetails", label: "Non-concurrence — durée, territoire, domaine", type: "textarea", colSpan: 2, placeholder: "Ex: 6 mois, région métropolitaine, secteur informatique", helperText: "Doit être limitée dans le temps, l'espace et la nature du travail (Code civil QC).", tooltip: "Précisez la durée, le territoire et le domaine d'activité." },
        { id: "nonSolicitation", label: "Inclure une clause de non-sollicitation", type: "checkbox", tooltip: "Empêche la sollicitation de clients ou collègues." },
        { id: "nonSolicitationDetails", label: "Non-sollicitation — durée et type (clients/employés)", type: "textarea", colSpan: 2, placeholder: "Ex: 12 mois — clients et employés", tooltip: "Précisez la durée et la cible." },
        { id: "ipBelongsToEmployer", label: "Propriété intellectuelle appartient à l'employeur", type: "checkbox", tooltip: "Les créations faites pendant le contrat appartiennent à l'employeur." },
        { id: "cnesstContact", label: "Personne responsable accidents du travail (nom + tél)", type: "text", colSpan: 2, placeholder: "Ex: Marie Tremblay — 514 555-1212", tooltip: "Personne à contacter en cas d'accident de travail." },
        { id: "accidentRegisterLocation", label: "Emplacement du registre d'accidents", type: "text", colSpan: 2, placeholder: "Ex: Bureau de la réception", tooltip: "Lieu physique ou numérique où le registre est conservé." },
        { id: "requiredTrainings", label: "Formations exigées à l'embauche", type: "textarea", colSpan: 2, placeholder: "Ex: SIMDUT, secourisme…", tooltip: "Formations obligatoires à compléter à l'embauche." },
        { id: "signatureCity", label: "Lieu de signature du contrat (ville)", type: "text", placeholder: "Ex: Montréal", tooltip: "Ville où le contrat est signé." },
      ],
    },
  ],
  promptInstructions: `Rédige un contrat de travail à durée déterminée avec articles numérotés. Inclus obligatoirement:
- Non-renouvellement automatique (LNT art. 82)
- Droits en fin de contrat
- Indemnité si non-respect du terme par l'employeur
- Motif légitime du terme
- Mêmes normes minimales que le CDI`,
};

const offerLetter: GeneratorConfig = {
  id: "lettre-offre",
  title: "Lettre d'offre d'emploi",
  shortTitle: "Lettre d'offre",
  description: "Rédigez une lettre d'offre professionnelle et chaleureuse avec conditions d'acceptation.",
  category: "embauche",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Représentant de l'employeur", "Candidat(e) — Acceptation"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, placeholder: "Nom légal", tooltip: "Le nom officiel de votre entreprise." },
        { id: "candidateName", label: "Nom du/de la candidat(e)", type: "text", required: true, placeholder: "Prénom et nom", tooltip: "Nom complet de la personne à qui l'offre est destinée." },
        { id: "position", label: "Poste offert", type: "text", required: true, placeholder: "Titre exact du poste", tooltip: "Le titre exact qui apparaîtra dans la lettre d'offre." },
        { id: "department", label: "Département", type: "text", placeholder: "Service ou département", tooltip: "Service ou équipe où travaillera le/la candidat(e)." },
        { id: "startDate", label: "Date d'entrée en fonction prévue", type: "date", required: true, tooltip: "Premier jour de travail prévu si l'offre est acceptée." },
        { id: "salary", label: "Rémunération proposée", type: "text", required: true, placeholder: "Ex: 65 000 $/an", tooltip: "Salaire brut annuel ou horaire proposé." },
        { id: "benefits", label: "Avantages offerts", type: "textarea", colSpan: 2, placeholder: "Assurances, REER, vacances, télétravail...", tooltip: "Listez tous les avantages pour rendre l'offre attractive." },
        { id: "acceptanceDeadline", label: "Date limite d'acceptation", type: "date", endAfter: "startDate", tooltip: "Date avant laquelle le/la candidat(e) doit répondre. Généralement 5 à 10 jours ouvrables." },
        { id: "conditions", label: "Conditions suspensives", type: "textarea", colSpan: 2, placeholder: "Ex: Vérification des antécédents, références satisfaisantes...", tooltip: "Conditions qui doivent être remplies avant l'entrée en poste (vérification d'antécédents, références, etc.)." },
      ],
    },
  ],
  promptInstructions: `Rédige une lettre d'offre d'emploi professionnelle et chaleureuse. Inclus:
- Félicitations au candidat
- Détail du poste et conditions
- Avantages et rémunération
- Conditions suspensives si présentes
- Date limite d'acceptation
- Ligne de confirmation d'acceptation signée par le candidat
- Ton chaleureux mais professionnel`,
};

const probationEnd: GeneratorConfig = {
  id: "fin-periode-essai",
  title: "Confirmation de fin de période d'essai",
  shortTitle: "Fin période d'essai",
  description: "Confirmez la permanence d'un employé à l'issue de sa période d'essai avec objectifs pour la suite.",
  category: "embauche",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Gestionnaire", "Employé(e)"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Apparaîtra dans l'en-tête, le pied de page et le corps du document." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom complet de l'employé(e) dont la période d'essai se termine." },
        { id: "position", label: "Poste occupé", type: "text", required: true, tooltip: "Poste occupé pendant la période d'essai." },
        { id: "probationEndDate", label: "Date de fin de la période d'essai", type: "date", required: true, tooltip: "Date à laquelle la période d'essai prend fin." },
        { id: "assessment", label: "Appréciation générale", type: "textarea", required: true, colSpan: 2, placeholder: "Performance, intégration, points forts observés...", tooltip: "Résumez la performance et l'intégration de l'employé(e) pendant la période d'essai." },
        { id: "permanenceConfirmed", label: "Confirmer la permanence", type: "checkbox", tooltip: "Cochez pour confirmer que l'employé(e) obtient un poste permanent." },
        { id: "nextObjectives", label: "Objectifs pour les 3 prochains mois", type: "textarea", colSpan: 2, placeholder: "Objectifs de développement et de performance...", tooltip: "Fixez des objectifs clairs pour guider l'employé(e) dans la suite de son parcours." },
      ],
    },
  ],
  promptInstructions: `Rédige une lettre de confirmation de fin de période d'essai. Inclus:
- Confirmation de la permanence (ou non selon le champ)
- Synthèse de l'appréciation
- Objectifs pour les 3 prochains mois
- Ton encourageant et professionnel`,
};

// ═══════════════════════════════════════════
// CATEGORY: GESTION DE LA PERFORMANCE
// ═══════════════════════════════════════════

const disciplinaryNotice: GeneratorConfig = {
  id: "avis-disciplinaire",
  title: "Avis disciplinaire",
  shortTitle: "Avis disciplinaire",
  description: "Rédigez un avis disciplinaire factuel et conforme à la gradation des sanctions (jurisprudence TAT).",
  category: "performance",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Gestionnaire", "Employé(e) — Réception"],
  fields: [
    {
      title: "Informations de l'employé",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Apparaîtra dans l'en-tête, le pied de page et le corps du document." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom complet de l'employé(e) concerné(e)." },
        { id: "position", label: "Poste occupé", type: "text", required: true, tooltip: "Poste actuel de l'employé(e)." },
        { id: "department", label: "Département", type: "text", tooltip: "Service ou département de l'employé(e)." },
        { id: "supervisor", label: "Superviseur", type: "text", required: true, tooltip: "Nom du supérieur immédiat qui émet l'avis." },
      ],
    },
    {
      title: "Détails de l'incident",
      fields: [
        { id: "incidentDates", label: "Date(s) de l'incident", type: "text", required: true, placeholder: "Ex: 15 mars 2025, 22 mars 2025", tooltip: "Date(s) exacte(s) où les faits se sont produits." },
        { id: "incidentDescription", label: "Description factuelle des faits", type: "textarea", required: true, colSpan: 2, placeholder: "Décrivez les faits de manière objective et factuelle, sans jugement...", tooltip: "Décrivez uniquement les faits observables, sans jugement ni interprétation. C'est essentiel pour la validité légale." },
        { id: "sanctionType", label: "Type de sanction", type: "select", required: true, tooltip: "Choisissez selon la gradation des sanctions. Chaque niveau doit être justifié par la gravité des faits.", options: [
          { value: "verbal", label: "Avertissement verbal documenté" },
          { value: "ecrit", label: "Avertissement écrit" },
          { value: "suspension", label: "Suspension" },
          { value: "dernier", label: "Dernier avertissement avant congédiement" },
        ]},
        { id: "suspensionDuration", label: "Durée de la suspension", type: "text", placeholder: "Ex: 3 jours ouvrables", tooltip: "Nombre de jours ouvrables de suspension.",
          condition: (p: any) => true,
        },
        { id: "suspensionPaid", label: "Suspension payée", type: "select", tooltip: "Une suspension payée est souvent utilisée pendant une enquête.", options: [
          { value: "oui", label: "Payée" },
          { value: "non", label: "Non payée" },
        ]},
      ],
    },
    {
      title: "Mesures correctives",
      fields: [
        { id: "correctiveActions", label: "Mesures correctives attendues", type: "textarea", required: true, colSpan: 2, placeholder: "Comportements attendus, actions à prendre...", tooltip: "Ce que l'employé(e) doit changer concrètement. Soyez précis et mesurable." },
        { id: "deadline", label: "Délai pour correction", type: "text", placeholder: "Ex: Immédiat / 30 jours", tooltip: "Délai accordé pour observer les changements demandés." },
        { id: "consequences", label: "Conséquences en cas de récidive", type: "textarea", colSpan: 2, placeholder: "Mesures disciplinaires subséquentes...", tooltip: "Ce qui se passera si le comportement se répète. Essentiel pour la gradation des sanctions." },
      ],
    },
  ],
  promptInstructions: `Rédige un avis disciplinaire strictement factuel et neutre. RÈGLES:
- Aucun jugement de valeur, uniquement des faits observables
- Mentionner le droit de l'employé de répondre par écrit
- Inclure la mention: "La signature atteste la réception du document et non son approbation."
- Référencer la gradation des sanctions (LNT art. 124, jurisprudence TAT)
- Si suspension: préciser durée et si payée/non payée
- Structure: faits → sanction → attentes → conséquences`,
};

const pap: GeneratorConfig = {
  id: "plan-amelioration",
  title: "Plan d'amélioration de la performance (PAP)",
  shortTitle: "Plan d'amélioration",
  description: "Créez un plan structuré avec objectifs SMART, ressources et suivi pour accompagner un employé.",
  category: "performance",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Gestionnaire", "Employé(e)"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Apparaîtra dans l'en-tête, le pied de page et le corps du document." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom de l'employé(e) visé(e) par le plan." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste actuel." },
        { id: "supervisor", label: "Superviseur / Gestionnaire", type: "text", required: true, tooltip: "Personne responsable du suivi du plan." },
        { id: "duration", label: "Durée du plan", type: "select", required: true, tooltip: "Durée pendant laquelle l'employé(e) sera évalué(e). 30 jours pour des corrections simples, 90 jours pour des changements profonds.", options: [
          { value: "30", label: "30 jours" },
          { value: "60", label: "60 jours" },
          { value: "90", label: "90 jours" },
        ]},
      ],
    },
    {
      title: "Performance",
      fields: [
        { id: "unmetObjectives", label: "Objectifs non atteints", type: "textarea", required: true, colSpan: 2, placeholder: "Listez les objectifs de performance non atteints...", tooltip: "Décrivez clairement ce qui n'a pas été atteint par rapport aux attentes du poste." },
        { id: "smartObjectives", label: "Objectifs SMART à atteindre", type: "textarea", required: true, colSpan: 2, placeholder: "Objectifs spécifiques, mesurables, atteignables, réalistes et temporellement définis...", tooltip: "SMART = Spécifique, Mesurable, Atteignable, Réaliste, Temporellement défini. C'est la clé d'un plan efficace." },
        { id: "resources", label: "Ressources offertes", type: "textarea", colSpan: 2, placeholder: "Formation, coaching, mentorat, outils...", tooltip: "Décrivez l'accompagnement mis à disposition pour aider l'employé(e) à réussir." },
        { id: "followUpFrequency", label: "Fréquence des suivis", type: "text", placeholder: "Ex: Hebdomadaire, aux 2 semaines", tooltip: "À quelle fréquence vous rencontrerez l'employé(e) pour faire le point." },
        { id: "failureConsequences", label: "Conséquences si objectifs non atteints", type: "textarea", colSpan: 2, placeholder: "Mesures qui seront prises si les objectifs ne sont pas atteints...", tooltip: "Soyez transparent sur les conséquences possibles (mesure disciplinaire, fin d'emploi, etc.)." },
      ],
    },
  ],
  promptInstructions: `Rédige un plan d'amélioration de la performance (PAP) constructif et orienté solutions. Inclus:
- Tableau de suivi avec objectifs SMART, indicateurs, échéances
- Description des ressources d'accompagnement
- Calendrier de suivis réguliers
- Conséquences clairement énoncées
- Ton constructif, jamais punitif`,
};

const annualReview: GeneratorConfig = {
  id: "evaluation-annuelle",
  title: "Évaluation annuelle de rendement",
  shortTitle: "Évaluation annuelle",
  description: "Produisez une évaluation structurée avec critères notés, synthèse narrative et objectifs SMART.",
  category: "performance",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Gestionnaire", "Employé(e)"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Apparaîtra dans l'en-tête, le pied de page et le corps du document." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom complet de l'employé(e) évalué(e)." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste occupé pendant la période évaluée." },
        { id: "department", label: "Département", type: "text", tooltip: "Service ou département." },
        { id: "evaluator", label: "Évaluateur / Gestionnaire", type: "text", required: true, tooltip: "Personne qui réalise l'évaluation." },
        { id: "periodStart", label: "Début de la période évaluée", type: "date", required: true, startBefore: "periodEnd", tooltip: "Date de début de la période couverte par cette évaluation." },
        { id: "periodEnd", label: "Fin de la période évaluée", type: "date", required: true, endAfter: "periodStart", tooltip: "Date de fin de la période évaluée." },
      ],
    },
    {
      title: "Critères d'évaluation (note de 1 à 5)",
      fields: [
        { id: "criteria", label: "Critères", type: "rating-criteria", colSpan: 2, tooltip: "Notez chaque compétence de 1 (insuffisant) à 5 (exceptionnel). Vous pouvez ajouter ou modifier les critères." },
      ],
    },
    {
      title: "Commentaires",
      fields: [
        { id: "managerComments", label: "Commentaires du gestionnaire", type: "textarea", colSpan: 2, placeholder: "Forces, axes d'amélioration, réalisations marquantes...", tooltip: "Vos observations sur les forces, réalisations et axes d'amélioration de l'employé(e)." },
        { id: "employeeComments", label: "Commentaires de l'employé(e)", type: "textarea", colSpan: 2, placeholder: "Auto-évaluation, aspirations, feedback...", tooltip: "L'employé(e) peut exprimer son auto-évaluation et ses aspirations de carrière." },
        { id: "nextYearObjectives", label: "Objectifs pour l'année suivante", type: "textarea", colSpan: 2, placeholder: "Objectifs SMART pour la prochaine période...", tooltip: "Fixez des objectifs SMART pour la prochaine période d'évaluation." },
      ],
    },
  ],
  promptInstructions: `Rédige une évaluation annuelle de rendement complète. Inclus:
- Tableau d'évaluation avec critères et notes sur 5
- Synthèse narrative des forces et axes d'amélioration
- Section commentaires gestionnaire et employé
- Objectifs SMART pour l'année suivante
- Signatures des deux parties`,
};

// ═══════════════════════════════════════════
// CATEGORY: FIN D'EMPLOI
// ═══════════════════════════════════════════

const resignation: GeneratorConfig = {
  id: "lettre-demission",
  title: "Lettre de démission",
  shortTitle: "Lettre de démission",
  empTitle: "Ma lettre de démission",
  empDescription: "Rédigez votre lettre de démission avec le bon préavis calculé automatiquement selon votre ancienneté.",
  empButtonLabel: "Commencer",
  description: "Rédigez une lettre de démission professionnelle avec calcul automatique du préavis légal (LNT).",
  category: "fin-emploi",
  profile: "emp",
  badge: { label: "Nouveau", variant: "new" },
  infoBadge: "Préavis calculé automatiquement",
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Votre nom complet tel qu'il apparaît sur votre contrat." },
        { id: "position", label: "Poste occupé", type: "text", required: true, tooltip: "Votre titre de poste actuel." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Le nom de votre employeur actuel. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "supervisorName", label: "Nom du supérieur immédiat", type: "text", tooltip: "La personne à qui adresser votre lettre." },
        { id: "yearsOfService", label: "Durée de service (en mois)", type: "number", required: true, placeholder: "Ex: 36", helperText: "Préavis calculé automatiquement : < 3 mois = 1 sem. | 3-12 mois = 2 sem. | 1-5 ans = 4 sem. | 5-10 ans = 6 sem. | 10+ ans = 8 sem.", tooltip: "Nombre total de mois travaillés. Sert à calculer votre préavis légal selon la LNT." },
        { id: "lastDay", label: "Dernier jour souhaité", type: "date", tooltip: "Le dernier jour où vous comptez travailler. Doit respecter le préavis minimum." },
        { id: "reason", label: "Motif (optionnel)", type: "textarea", colSpan: 2, placeholder: "Raison de la démission (facultatif)...", tooltip: "Vous n'êtes pas obligé(e) de donner une raison, mais c'est apprécié pour maintenir de bonnes relations." },
      ],
    },
  ],
  promptInstructions: `Rédige une lettre de démission respectueuse et professionnelle. RÈGLES:
- Calculer automatiquement le préavis légal selon la durée de service (LNT art. 82.1):
  < 3 mois = 1 semaine, 3 mois-1 an = 2 semaines, 1-5 ans = 4 semaines, 5-10 ans = 6 semaines, 10+ ans = 8 semaines
- Inclure le préavis dans la lettre
- Ton respectueux et professionnel, sans amertume
- Proposition de transition ordonnée`,
};

const termination: GeneratorConfig = {
  id: "lettre-licenciement",
  title: "Lettre de licenciement / Mise à pied",
  shortTitle: "Licenciement",
  description: "Générez une lettre de licenciement légalement prudente, conforme aux articles 82, 83 et 124 de la LNT.",
  category: "fin-emploi",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  warning: "Ce document est un modèle. Consultez un conseiller RH (CRHA/CRIA) ou un avocat en droit du travail avant toute mise à pied.",
  hasSignatureBlock: true,
  signatureLabels: ["Représentant de l'employeur", "Employé(e) — Réception"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom de l'employé(e) visé(e) par la fin d'emploi." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste actuel de l'employé(e)." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "reason", label: "Motif", type: "select", required: true, tooltip: "Motif économique ou organisationnel uniquement. Un motif disciplinaire relève de l'avis disciplinaire.", options: [
          { value: "restructuration", label: "Restructuration" },
          { value: "manque_travail", label: "Manque de travail" },
          { value: "fermeture_poste", label: "Fermeture de poste" },
        ]},
        { id: "effectiveDate", label: "Date effective", type: "date", required: true, tooltip: "Dernier jour d'emploi. Doit respecter le préavis légal (LNT art. 82)." },
        { id: "severance", label: "Indemnité de départ", type: "text", placeholder: "Montant ou description", tooltip: "Montant offert en plus des obligations légales. Non obligatoire mais recommandé." },
        { id: "benefitsContinuation", label: "Maintien des avantages", type: "textarea", colSpan: 2, placeholder: "Durée de maintien des assurances, REER, etc.", tooltip: "Précisez combien de temps les assurances et avantages seront maintenus après le départ." },
        { id: "equipmentReturn", label: "Matériel à retourner", type: "textarea", colSpan: 2, placeholder: "Ordinateur, badge, clés, téléphone...", tooltip: "Liste du matériel de l'entreprise que l'employé(e) devra rendre." },
      ],
    },
    {
      title: "Clauses conditionnelles",
      fields: [
        { id: "rverMention", label: "Mention des droits au RVER", type: "checkbox", condition: cond.emp10, tooltip: "Informer l'employé de ses droits concernant son RVER." },
        { id: "formationMention", label: "Accès programme formation (Loi 90)", type: "checkbox", condition: cond.payroll2M, tooltip: "Mentionner les droits d'accès aux programmes de formation." },
      ],
    },
  ],
  promptInstructions: `Rédige une lettre de licenciement / mise à pied. RÈGLES CRITIQUES:
- Langage légalement prudent, éviter toute formulation de congédiement déguisé
- Motif strictement économique/organisationnel (JAMAIS disciplinaire)
- Référencer LNT art. 82, 83, 124 et LATMP
- Inclure préavis ou indemnité compensatoire
- Mention du maintien des assurances
- Clauses conditionnelles selon profil
- Ton empathique mais factuel`,
};

const workCertificate: GeneratorConfig = {
  id: "certificat-travail",
  title: "Certificat de travail",
  shortTitle: "Certificat de travail",
  description: "Générez un certificat de travail sobre et factuel conforme à l'article 84 de la LNT.",
  category: "fin-emploi",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Représentant de l'employeur"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise émettrice." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom complet de l'ancien(ne) employé(e)." },
        { id: "position", label: "Poste occupé", type: "text", required: true, tooltip: "Dernier poste occupé par l'employé(e)." },
        { id: "startDate", label: "Date de début d'emploi", type: "date", required: true, startBefore: "endDate", tooltip: "Date de début du lien d'emploi." },
        { id: "endDate", label: "Date de fin d'emploi", type: "date", required: true, endAfter: "startDate", tooltip: "Dernier jour d'emploi." },
        { id: "workNature", label: "Nature du travail", type: "textarea", required: true, colSpan: 2, placeholder: "Description des fonctions exercées...", tooltip: "Description factuelle des fonctions. Aucune appréciation n'est permise dans un certificat de travail (LNT art. 84)." },
      ],
    },
  ],
  promptInstructions: `Rédige un certificat de travail sobre et factuel. RÈGLES STRICTES:
- Uniquement les éléments requis par l'art. 84 LNT
- Aucune appréciation ni jugement de valeur
- Document sobre, purement factuel
- Mention que le certificat est délivré conformément à l'art. 84 LNT`,
};

// ═══════════════════════════════════════════
// CATEGORY: POLITIQUES & CONFORMITÉ
// ═══════════════════════════════════════════

const harassmentPolicy: GeneratorConfig = {
  id: "politique-harcelement",
  title: "Politique de harcèlement psychologique et sexuel",
  shortTitle: "Politique harcèlement",
  description: "Politique obligatoire pour TOUTES les entreprises. Conforme à la LNT art. 81.18-81.20 et Loi 42 (2024).",
  category: "politiques",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Direction", "Employé(e) — Prise de connaissance"],
  fields: [
    {
      title: "Informations de l'entreprise",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "responsiblePerson", label: "Responsable désigné aux plaintes", type: "text", required: true, placeholder: "Nom et titre de la personne responsable", tooltip: "Personne chargée de recevoir et traiter les plaintes. Obligatoire selon la Loi 42." },
        { id: "complaintProcess", label: "Procédure de plainte (étapes)", type: "textarea", required: true, colSpan: 2, placeholder: "Décrire les étapes de dépôt et traitement d'une plainte...", tooltip: "Décrivez les étapes claires que doit suivre un(e) employé(e) pour déposer une plainte." },
        { id: "processingTimeline", label: "Délais de traitement", type: "text", placeholder: "Ex: 30 jours ouvrables", tooltip: "Délai maximum entre le dépôt d'une plainte et la conclusion de l'enquête." },
        { id: "protectionMeasures", label: "Mesures de protection du plaignant", type: "textarea", colSpan: 2, placeholder: "Confidentialité, non-représailles, accommodements temporaires...", tooltip: "Mesures pour protéger la personne plaignante contre les représailles. Obligatoire." },
        { id: "sanctions", label: "Sanctions prévues", type: "textarea", colSpan: 2, placeholder: "Sanctions graduées en cas de harcèlement avéré...", tooltip: "Sanctions possibles si le harcèlement est confirmé, de l'avertissement au congédiement." },
      ],
    },
    {
      title: "Clauses conditionnelles",
      fields: [
        { id: "sstCommitteeMember", label: "Membre du comité SST responsable du dossier", type: "text", condition: cond.emp20, placeholder: "Nom et fonction", tooltip: "Personne du comité SST impliquée dans le traitement des plaintes." },
      ],
    },
  ],
  promptInstructions: `Rédige une politique de harcèlement psychologique et sexuel complète. OBLIGATOIRE:
- Définitions légales exactes de la LNT (art. 81.18 à 81.20) et Loi 42
- Couverture du harcèlement par des tiers (clients, fournisseurs)
- Délai de prescription de 2 ans (Loi 42)
- Procédure de plainte détaillée étape par étape
- Mesures de protection du plaignant
- Recours disponibles à la CNESST
- Articles numérotés, structure de politique officielle`,
};

const teleworkPolicy: GeneratorConfig = {
  id: "politique-teletravail",
  title: "Politique de télétravail",
  shortTitle: "Politique télétravail",
  description: "Créez une politique de télétravail structurée, conforme à la LNT, LSST et Loi 25.",
  category: "politiques",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Direction", "Employé(e)"],
  fields: [
    {
      title: "Paramètres de la politique",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "eligibility", label: "Critères d'admissibilité", type: "textarea", required: true, colSpan: 2, placeholder: "Quels postes/employés sont admissibles au télétravail...", tooltip: "Précisez quels postes ou catégories d'employés peuvent bénéficier du télétravail." },
        { id: "authorizedDays", label: "Jours autorisés", type: "text", placeholder: "Ex: 2 jours par semaine", tooltip: "Nombre de jours de télétravail autorisés par semaine." },
        { id: "expectedHours", label: "Horaires attendus", type: "text", placeholder: "Ex: 9h à 17h, flexibilité de ±1h", tooltip: "Plage horaire pendant laquelle l'employé(e) doit être joignable." },
        { id: "equipmentProvided", label: "Équipement fourni par l'employeur", type: "textarea", colSpan: 2, placeholder: "Ordinateur, écran, chaise ergonomique...", tooltip: "Matériel que l'entreprise fournit pour le travail à domicile." },
        { id: "employeeExpenses", label: "Frais à la charge de l'employé", type: "textarea", colSpan: 2, placeholder: "Internet, téléphone, espace de travail...", tooltip: "Frais que l'employé(e) assume pour le télétravail." },
        { id: "reimbursedExpenses", label: "Frais remboursés", type: "textarea", colSpan: 2, placeholder: "Montant forfaitaire mensuel, justificatifs requis...", tooltip: "Montants remboursés par l'entreprise (forfait mensuel, internet, etc.)." },
        { id: "dataConfidentiality", label: "Mesures de confidentialité des données", type: "textarea", colSpan: 2, placeholder: "VPN, chiffrement, espace de travail sécurisé...", tooltip: "Mesures de sécurité obligatoires pour protéger les données de l'entreprise (Loi 25)." },
        { id: "disconnectionRight", label: "Politique de droit à la déconnexion", type: "textarea", colSpan: 2, placeholder: "Heures pendant lesquelles aucune réponse n'est attendue...", tooltip: "Heures en dehors desquelles aucune réponse n'est attendue de l'employé(e)." },
        { id: "approvalProcess", label: "Procédure de demande et approbation", type: "textarea", colSpan: 2, placeholder: "Comment demander le télétravail, qui approuve...", tooltip: "Processus pour faire une demande de télétravail et obtenir l'approbation." },
      ],
    },
    {
      title: "Clauses conditionnelles",
      fields: [
        { id: "formationClause", label: "Formations à distance admissibles (Loi 90)", type: "checkbox", condition: cond.payroll2M, tooltip: "Préciser que les formations suivies à distance comptent dans l'obligation de la Loi du 1%." },
      ],
    },
  ],
  promptInstructions: `Rédige une politique de télétravail structurée en articles numérotés. Conforme à:
- LNT (conditions de travail)
- LSST art. 51 (SST à domicile)
- Loi 25 (protection des renseignements personnels)
- Inclure le droit à la déconnexion
- Meilleures pratiques québécoises 2025`,
};

const sstProgram: GeneratorConfig = {
  id: "programme-sst",
  title: "Programme de prévention SST / Plan d'action SST",
  shortTitle: "Programme SST",
  description: "Générez automatiquement un Plan d'action SST (< 20 emp.) ou un Programme de prévention complet (20+ emp.).",
  category: "politiques",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Direction", "Représentant des travailleurs"],
  fields: [
    {
      title: "Identification des risques",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "risks", label: "Risques identifiés", type: "risk-list", colSpan: 2, tooltip: "Listez tous les types de risques présents dans votre milieu de travail." },
        { id: "preventiveMeasures", label: "Mesures préventives", type: "textarea", required: true, colSpan: 2, placeholder: "Mesures mises en place ou prévues...", tooltip: "Mesures concrètes pour réduire ou éliminer chaque risque identifié." },
        { id: "responsibles", label: "Responsables", type: "text", placeholder: "Noms des responsables SST", tooltip: "Personne(s) responsable(s) de la mise en œuvre des mesures." },
        { id: "timelines", label: "Échéanciers", type: "textarea", colSpan: 2, placeholder: "Dates limites pour chaque mesure...", tooltip: "Dates cibles pour la mise en place de chaque mesure préventive." },
      ],
    },
    {
      title: "Comité SST (20+ employés)",
      fields: [
        { id: "sstPresidentName", label: "Président du comité SST", type: "text", condition: cond.emp20, tooltip: "Personne désignée pour présider le comité SST." },
        { id: "meetingFrequency", label: "Fréquence des réunions", type: "text", condition: cond.emp20, placeholder: "Min. trimestrielle", helperText: "Minimum trimestrielle obligatoire", tooltip: "Les réunions du comité SST doivent avoir lieu au minimum chaque trimestre." },
        { id: "workerReps", label: "Nombre de représentants travailleurs", type: "number", condition: cond.emp20, tooltip: "Nombre de représentants des travailleurs dans le comité SST." },
        { id: "firstAidCoordinator", label: "Coordonnées agent de premiers soins", type: "text", condition: cond.emp20, tooltip: "Personne formée en premiers soins, obligatoire sur chaque lieu de travail." },
      ],
    },
    {
      title: "Agent de liaison SST (< 20 employés)",
      fields: [
        { id: "liaisonAgent", label: "Agent de liaison SST désigné", type: "text", condition: cond.empLt20, tooltip: "Personne responsable de la SST pour les petites entreprises (moins de 20 employés)." },
      ],
    },
  ],
  promptInstructions: `Rédige un document SST selon le profil:
- < 20 employés: Plan d'action SST (format allégé)
- ≥ 20 employés: Programme de prévention SST complet
OBLIGATOIRE: Intégrer les 5 facteurs de risques psychosociaux (RPS) de la Loi 27:
1. Charge de travail excessive
2. Manque de reconnaissance
3. Harcèlement psychologique et sexuel
4. Ambiguïté de rôle
5. Manque de soutien social
Conforme à la LSST et Loi 27 (oct. 2025)`,
};

const privacyPolicy: GeneratorConfig = {
  id: "politique-vie-privee",
  title: "Politique de protection des renseignements personnels",
  shortTitle: "Protection données",
  description: "Politique obligatoire conforme à la Loi 25 et Loi 5 (données de santé, juillet 2025).",
  category: "politiques",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Direction", "Responsable de la protection des données"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "dataTypes", label: "Types de données collectées", type: "textarea", required: true, colSpan: 2, placeholder: "Coordonnées, données bancaires, données de performance, données de santé...", tooltip: "Listez toutes les catégories de données personnelles que vous collectez sur vos employés." },
        { id: "collectionPurpose", label: "Finalité de la collecte", type: "textarea", required: true, colSpan: 2, placeholder: "Gestion de la paie, administration des avantages sociaux, évaluation du rendement...", tooltip: "Pourquoi collectez-vous ces données ? La finalité doit être légitime et précise (Loi 25)." },
        { id: "retentionPeriod", label: "Durée de conservation", type: "text", placeholder: "Ex: 7 ans après fin d'emploi", tooltip: "Combien de temps conservez-vous les données. Les données doivent être détruites après cette période." },
        { id: "privacyOfficer", label: "Responsable désigné à la protection", type: "text", required: true, placeholder: "Nom et titre — obligatoire", tooltip: "Personne responsable de la protection des données. Obligatoire selon la Loi 25." },
        { id: "accessProcess", label: "Procédure d'accès et rectification", type: "textarea", colSpan: 2, placeholder: "Comment un employé peut accéder à ses données et demander une correction...", tooltip: "Chaque employé(e) a le droit d'accéder à ses données et de demander une correction." },
        { id: "securityMeasures", label: "Mesures de sécurité en place", type: "textarea", colSpan: 2, placeholder: "Chiffrement, contrôle d'accès, sauvegardes, formation du personnel...", tooltip: "Décrivez les mesures techniques et organisationnelles pour protéger les données." },
      ],
    },
  ],
  promptInstructions: `Rédige une politique de protection des renseignements personnels conforme à:
- Loi 25 (pleinement en vigueur)
- Loi 5 (données de santé, juillet 2025)
- Exigences de la CAI
Inclus obligatoirement:
- Obligation d'anonymisation après fin de la collecte
- Mention des amendes possibles (jusqu'à 25 M$)
- Droits des employés (accès, rectification, suppression)
- Articles numérotés`,
};

const conditionsModification: GeneratorConfig = {
  id: "avis-modification",
  title: "Avis de modification des conditions de travail",
  shortTitle: "Modification conditions",
  description: "Documentez tout changement de conditions avec formulation légalement prudente (LNT art. 97).",
  category: "politiques",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Employeur", "Employé(e) — Consentement"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Employé(e) dont les conditions changent." },
        { id: "position", label: "Poste actuel", type: "text", required: true, tooltip: "Poste occupé actuellement." },
        { id: "modificationType", label: "Nature de la modification", type: "select", required: true, tooltip: "Type de changement apporté aux conditions de travail.", options: [
          { value: "salaire", label: "Salaire" },
          { value: "horaire", label: "Horaire" },
          { value: "lieu", label: "Lieu de travail" },
          { value: "poste", label: "Poste / Fonctions" },
          { value: "avantages", label: "Avantages sociaux" },
        ]},
        { id: "effectiveDate", label: "Date effective", type: "date", required: true, tooltip: "Date à laquelle la modification prend effet." },
        { id: "reason", label: "Raison de la modification", type: "textarea", required: true, colSpan: 2, placeholder: "Justification de la modification...", tooltip: "Expliquez clairement pourquoi ce changement est nécessaire." },
        { id: "impact", label: "Impact sur l'employé", type: "textarea", colSpan: 2, placeholder: "Décrivez l'impact concret de ce changement...", tooltip: "Comment ce changement affecte concrètement l'employé(e) au quotidien." },
      ],
    },
  ],
  promptInstructions: `Rédige un avis de modification des conditions de travail. RÈGLES:
- Formulation légalement prudente (LNT art. 97)
- Documenter le consentement explicite de l'employé
- Éviter toute formulation pouvant constituer une résiliation déguisée
- Inclure une clause de consentement écrit
- Référencer les droits de l'employé en cas de désaccord`,
};

// ═══════════════════════════════════════════
// CATEGORY: RECRUTEMENT
// ═══════════════════════════════════════════

const jobDescription: GeneratorConfig = {
  id: "description-poste",
  title: "Description de poste",
  shortTitle: "Description de poste",
  description: "Créez des descriptions de poste en langage épicène, conformes à la Charte des droits du Québec.",
  category: "recrutement",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  fields: [
    {
      title: "Informations du poste",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom de l'entreprise qui recrute." },
        { id: "jobTitle", label: "Titre du poste", type: "text", required: true, placeholder: "Ex: Analyste financier(ère)", tooltip: "Titre officiel en langage épicène (ex: analyste financier(ère))." },
        { id: "department", label: "Département", type: "text", placeholder: "Service ou département", tooltip: "Service ou département du poste." },
        { id: "supervisor", label: "Supérieur immédiat", type: "text", tooltip: "Personne à qui le poste sera rattaché." },
        { id: "jobSummary", label: "Résumé du poste", type: "textarea", required: true, colSpan: 2, placeholder: "Description générale du rôle et de sa contribution...", tooltip: "Description en 2-3 phrases de la mission principale du poste." },
        { id: "responsibilities", label: "Responsabilités principales", type: "textarea", required: true, colSpan: 2, placeholder: "Listez les responsabilités clés du poste...", tooltip: "Listez les 5-10 responsabilités principales, de la plus importante à la moins importante." },
        { id: "requiredSkills", label: "Compétences requises", type: "textarea", required: true, colSpan: 2, placeholder: "Compétences techniques et comportementales...", tooltip: "Compétences techniques et relationnelles nécessaires pour le poste." },
        { id: "education", label: "Formation requise", type: "text", placeholder: "Ex: Baccalauréat en administration", tooltip: "Niveau de formation minimum exigé." },
        { id: "experience", label: "Expérience requise", type: "text", placeholder: "Ex: 3-5 ans en comptabilité", tooltip: "Années et type d'expérience requises." },
        { id: "schedule", label: "Horaire", type: "text", placeholder: "Ex: 37,5h/semaine, lundi au vendredi", tooltip: "Horaire de travail prévu." },
        { id: "location", label: "Lieu de travail", type: "text", placeholder: "Adresse, télétravail possible...", tooltip: "Lieu principal de travail et politique de télétravail." },
        { id: "salaryRange", label: "Échelle salariale", type: "text", placeholder: "Ex: 55 000 $ - 70 000 $ / an", tooltip: "Fourchette salariale. La transparence salariale est recommandée au Québec." },
      ],
    },
    {
      title: "Clauses conditionnelles",
      fields: [
        { id: "francisationMention", label: "Mention maîtrise du français (OQLF)", type: "checkbox", condition: cond.emp25, tooltip: "Obligatoire pour les entreprises de 25+ employés (Charte de la langue française)." },
        { id: "equityNote", label: "Note d'équité salariale", type: "checkbox", condition: cond.emp10, tooltip: "Mentionner l'alignement avec la Loi sur l'équité salariale (10+ employés)." },
      ],
    },
  ],
  promptInstructions: `Rédige une description de poste professionnelle. RÈGLES:
- Langage épicène obligatoire (ex: analyste financier(ère))
- Conforme à la Charte des droits et libertés du Québec
- Structuré pour affichage interne ou externe
- Si 25+ employés: mentionner la maîtrise du français
- Si 10+ employés: note d'alignement avec grille d'équité salariale
- Aucune exigence discriminatoire`,
};

const interviewGrid: GeneratorConfig = {
  id: "grille-entrevue",
  title: "Grille d'entrevue structurée",
  shortTitle: "Grille d'entrevue",
  description: "Générez des questions comportementales (STAR) et situationnelles avec grille de notation.",
  category: "recrutement",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  fields: [
    {
      title: "Paramètres de l'entrevue",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom de l'entreprise qui recrute." },
        { id: "jobTitle", label: "Titre du poste", type: "text", required: true, tooltip: "Poste pour lequel l'entrevue est préparée." },
        { id: "competencies", label: "Compétences à évaluer", type: "textarea", required: true, colSpan: 2, placeholder: "Listez les compétences clés à évaluer, séparées par des virgules...", tooltip: "Les compétences clés qui seront évaluées pendant l'entrevue (3 à 7 idéalement)." },
        { id: "candidateCount", label: "Nombre de candidats attendus", type: "number", placeholder: "Ex: 5", tooltip: "Nombre de candidats à interviewer. Aide à planifier le temps nécessaire." },
        { id: "interviewType", label: "Type d'entrevue", type: "select", tooltip: "Individuelle: un seul intervieweur. Panel: plusieurs intervieweurs simultanément.", options: [
          { value: "individuelle", label: "Individuelle" },
          { value: "panel", label: "Panel" },
        ]},
      ],
    },
  ],
  promptInstructions: `Rédige une grille d'entrevue structurée. INCLURE OBLIGATOIREMENT:
- Questions comportementales (méthode STAR) pour chaque compétence
- Questions situationnelles
- Grille de notation 1 à 5 avec espace commentaires par question
- Section "QUESTIONS INTERDITES" listant les sujets prohibés par la Charte:
  âge, origine ethnique/nationale, état civil, religion, grossesse,
  orientation sexuelle, handicap, antécédents judiciaires (sauf lien avec l'emploi),
  opinions politiques
- Format tableau avec colonnes: Question | Note (1-5) | Commentaires`,
};

// ═══════════════════════════════════════════
// CATEGORY: FORMATION & DÉVELOPPEMENT
// ═══════════════════════════════════════════

const trainingPlan: GeneratorConfig = {
  id: "plan-formation",
  title: "Plan de formation annuel",
  shortTitle: "Plan de formation",
  description: "Planifiez vos formations avec calcul automatique du budget obligatoire (Loi du 1%).",
  category: "formation",
  profile: "rh",
  badge: { label: "Recommandé", variant: "recommended" },
  fields: [
    {
      title: "Budget et planification",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, tooltip: "Nom légal de l'entreprise." },
        { id: "fiscalYear", label: "Année fiscale", type: "text", required: true, placeholder: "Ex: 2025-2026", tooltip: "Période fiscale couverte par ce plan de formation." },
        { id: "trainingBudget", label: "Budget formation alloué ($)", type: "number", placeholder: "Calculé automatiquement si masse salariale renseignée", helperText: "Le minimum légal est de 1% de la masse salariale (Loi 90)", tooltip: "Budget total dédié à la formation. Doit être au minimum 1% de la masse salariale si > 2M$." },
        { id: "trainings", label: "Formations prévues", type: "training-list", colSpan: 2, tooltip: "Ajoutez chaque formation planifiée avec ses détails (titre, employés visés, durée, coût)." },
      ],
    },
  ],
  promptInstructions: `Rédige un plan de formation annuel structuré. INCLURE:
- Tableau des formations (titre, employés visés, durée, coût, organisme)
- Total investi vs obligation légale (1% de la masse salariale)
- Obligation de conserver les pièces justificatives pendant 6 ans
- Obligation de déclarer à Revenu Québec
- Conforme à la Loi 90 / Loi du 1%`,
};

const trainingRecord: GeneratorConfig = {
  id: "registre-formation",
  title: "Registre de formation",
  shortTitle: "Registre de formation",
  empTitle: "Mon attestation de formation",
  empDescription: "Conservez une trace officielle de vos formations suivies.",
  empButtonLabel: "Commencer",
  description: "Attestation de formation pour le dossier employé et la conformité Loi 90.",
  category: "formation",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Gestionnaire", "Employé(e)"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom de la personne qui a suivi la formation." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste actuel de l'employé(e)." },
        { id: "department", label: "Département", type: "text", tooltip: "Service ou département." },
        { id: "trainingTitle", label: "Titre de la formation", type: "text", required: true, placeholder: "Ex: Formation en santé et sécurité au travail", tooltip: "Nom officiel de la formation suivie." },
        { id: "trainingType", label: "Type", type: "select", required: true, tooltip: "Mode de prestation de la formation.", options: [
          { value: "interne", label: "Interne" },
          { value: "externe", label: "Externe" },
          { value: "en_ligne", label: "En ligne" },
          { value: "conference", label: "Conférence" },
          { value: "mentorat", label: "Mentorat" },
        ]},
        { id: "provider", label: "Organisme / Formateur", type: "text", placeholder: "Nom de l'organisme ou du formateur", tooltip: "Nom de l'organisme ou de la personne qui a dispensé la formation." },
        { id: "trainingDates", label: "Date(s)", type: "text", required: true, placeholder: "Ex: 15-16 mars 2025", tooltip: "Date(s) exacte(s) de la formation." },
        { id: "durationHours", label: "Durée (heures)", type: "number", required: true, placeholder: "Ex: 14", tooltip: "Nombre total d'heures de formation." },
        { id: "location", label: "Lieu ou plateforme", type: "text", placeholder: "Ex: Salle A3 / Zoom / Moodle", tooltip: "Endroit ou plateforme où la formation a eu lieu." },
        { id: "objectives", label: "Objectifs / Compétences développées", type: "textarea", colSpan: 2, placeholder: "Ce que la formation vise à développer...", tooltip: "Ce que l'employé(e) devrait savoir ou savoir faire après la formation." },
        { id: "cost", label: "Coût ($)", type: "number", placeholder: "Ex: 1500", tooltip: "Coût total de la formation (inscription, matériel, déplacement)." },
        { id: "funding", label: "Financement", type: "select", tooltip: "Source de financement. Si Loi 90, l'attestation doit être conservée 6 ans.", options: [
          { value: "entreprise", label: "Entreprise" },
          { value: "loi90", label: "Loi 90" },
          { value: "subvention", label: "Subvention" },
          { value: "employe", label: "Employé" },
        ]},
        { id: "result", label: "Résultat", type: "select", tooltip: "Résultat de la formation pour l'employé(e).", options: [
          { value: "reussi", label: "Réussi" },
          { value: "en_cours", label: "En cours" },
          { value: "abandon", label: "Abandon" },
        ]},
        { id: "linkedToPlan", label: "Lié au plan de développement", type: "checkbox", tooltip: "Cochez si cette formation fait partie du plan de développement individuel." },
        { id: "employeeRating", label: "Évaluation par l'employé (1-5)", type: "number", min: 1, max: 5, tooltip: "Note de satisfaction de l'employé(e) sur la formation (1 = faible, 5 = excellent)." },
        { id: "managerComments", label: "Commentaires gestionnaire", type: "textarea", colSpan: 2, placeholder: "Observations, recommandations...", tooltip: "Vos observations sur la pertinence et l'application de la formation." },
      ],
    },
  ],
  promptInstructions: `Rédige une attestation de formation / registre de formation. Inclus:
- Détails complets de la formation
- Résultat et évaluation
- Si financement Loi 90: ajouter la note "Conserver cette attestation 6 ans pour vérification Revenu Québec."
- Format professionnel avec signatures
- Conforme à la Loi 90`,
};

// ═══════════════════════════════════════════
// CATEGORY: GESTION QUOTIDIENNE RH
// ═══════════════════════════════════════════

const detailedJobDescription: GeneratorConfig = {
  id: "fiche-poste-detaillee",
  title: "Fiche de poste détaillée",
  shortTitle: "Fiche de poste",
  description: "Description complète pour le dossier RH avec répartition du temps par tâche.",
  category: "gestion-quotidienne",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  fields: [
    {
      title: "Informations du poste",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Apparaîtra dans l'en-tête, le pied de page et le corps du document." },
        { id: "jobTitle", label: "Titre officiel", type: "text", required: true, placeholder: "Ex: Analyste financier(ère) senior", tooltip: "Titre officiel du poste tel qu'il apparaît dans l'organigramme." },
        { id: "department", label: "Département", type: "text", required: true, tooltip: "Service ou département de rattachement." },
        { id: "supervisor", label: "Supérieur immédiat", type: "text", required: true, tooltip: "Personne à qui le titulaire du poste rend des comptes." },
        { id: "level", label: "Niveau / Classification / Classe salariale", type: "text", placeholder: "Ex: Niveau 4 / Classe B", tooltip: "Position du poste dans la grille de classification de l'entreprise." },
        { id: "status", label: "Statut", type: "select", required: true, tooltip: "Type d'emploi associé au poste.", options: [
          { value: "plein_temps", label: "Plein temps" },
          { value: "partiel", label: "Temps partiel" },
          { value: "contractuel", label: "Contractuel" },
          { value: "saisonnier", label: "Saisonnier" },
        ]},
        { id: "location", label: "Lieu / Télétravail", type: "text", placeholder: "Bureau + 2 jours télétravail", tooltip: "Lieu de travail principal et politique de télétravail." },
        { id: "summary", label: "Résumé du poste", type: "textarea", required: true, colSpan: 2, placeholder: "Mission principale et contribution au département...", tooltip: "Description en 2-3 phrases de la mission principale du poste." },
        { id: "responsibilities", label: "Responsabilités (tâche + % du temps)", type: "textarea", required: true, colSpan: 2, placeholder: "1. Analyse financière — 40%\n2. Rapports mensuels — 25%\n3. Budget — 20%\n4. Autre — 15%", tooltip: "Listez chaque responsabilité avec le pourcentage de temps consacré. Le total devrait être 100%." },
        { id: "technicalSkills", label: "Compétences techniques requises", type: "textarea", colSpan: 2, placeholder: "Excel avancé, SAP, Power BI...", tooltip: "Outils, logiciels et compétences techniques nécessaires." },
        { id: "softSkills", label: "Compétences relationnelles", type: "textarea", colSpan: 2, placeholder: "Communication, travail d'équipe, leadership...", tooltip: "Qualités humaines et comportementales recherchées." },
        { id: "education", label: "Formation minimale", type: "text", placeholder: "Ex: Baccalauréat en comptabilité", tooltip: "Diplôme minimum exigé pour le poste." },
        { id: "experience", label: "Expérience minimale", type: "text", placeholder: "Ex: 5 ans en analyse financière", tooltip: "Nombre d'années et type d'expérience nécessaires." },
        { id: "certifications", label: "Certifications requises", type: "text", placeholder: "Ex: CPA, CFA...", tooltip: "Certifications professionnelles obligatoires ou préférées." },
        { id: "conditions", label: "Conditions particulières", type: "textarea", colSpan: 2, placeholder: "Déplacements, horaires atypiques...", tooltip: "Conditions de travail particulières (déplacements, horaires, port d'EPI, etc.)." },
        { id: "kpis", label: "KPI / Indicateurs de performance", type: "textarea", colSpan: 2, placeholder: "Délai de production des rapports, taux d'erreur...", tooltip: "Indicateurs mesurables pour évaluer la performance dans ce poste." },
      ],
    },
  ],
  promptInstructions: `Rédige une fiche de poste détaillée pour le dossier RH. Inclus:
- Description complète du poste et de sa mission
- Tableau des responsabilités avec pourcentage de temps
- Graphique recommandé: barres horizontales répartition du temps
- Compétences techniques et relationnelles requises
- Indicateurs de performance (KPI)
- Date de création et de dernière révision
- Format professionnel RH`,
};

const absenceRecord: GeneratorConfig = {
  id: "registre-absences",
  title: "Registre des absences",
  shortTitle: "Registre absences",
  description: "Suivi consolidé des absences et retards pour le dossier de l'employé.",
  category: "gestion-quotidienne",
  profile: "rh",
  badge: { label: "Nouveau", variant: "new" },
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "companyName", label: "Nom de l'entreprise", type: "text", required: true, colSpan: 2, placeholder: "Nom légal de l'entreprise", tooltip: "Nom légal de l'entreprise. Apparaîtra dans l'en-tête, le pied de page et le corps du document." },
        { id: "employeeName", label: "Nom de l'employé(e)", type: "text", required: true, tooltip: "Nom de l'employé(e) dont les absences sont compilées." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste actuel de l'employé(e)." },
        { id: "department", label: "Département", type: "text", tooltip: "Service ou département." },
        { id: "period", label: "Période couverte", type: "text", required: true, placeholder: "Ex: Janvier à Décembre 2025", tooltip: "Période pour laquelle les absences sont compilées." },
        { id: "absences", label: "Détails des absences", type: "textarea", required: true, colSpan: 2, placeholder: "Date | Type | Durée | Justifié (O/N) | Notes\n15/01 | Maladie | 1 jour | Oui | Billet fourni\n...", tooltip: "Listez chaque absence avec sa date, type, durée et justification." },
        { id: "totalDays", label: "Total jours d'absence", type: "number", tooltip: "Nombre total de jours d'absence sur la période." },
        { id: "totalLate", label: "Total retards", type: "number", tooltip: "Nombre total de retards sur la période." },
        { id: "supervisorNotes", label: "Notes du superviseur", type: "textarea", colSpan: 2, placeholder: "Observations, tendances, mesures prises...", tooltip: "Observations du superviseur sur les tendances et les mesures prises." },
      ],
    },
  ],
  promptInstructions: `Rédige un registre d'absences professionnel. Inclus:
- Tableau récapitulatif des absences et retards
- Total par type (maladie, vacances, personnel, etc.)
- Pourcentage d'absentéisme
- Notes du superviseur
- Format factuel pour le dossier RH`,
};

const purchaseOrder: GeneratorConfig = {
  id: "bon-commande",
  title: "Bon de commande interne",
  shortTitle: "Bon de commande",
  empTitle: "Mon bon de commande",
  empDescription: "Demande d'achat avec approbations automatiques selon le montant.",
  empButtonLabel: "Commencer",
  description: "Demande d'achat avec approbations automatiques selon le montant.",
  category: "gestion-quotidienne",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Demandeur", "Approbateur"],
  fields: [
    {
      title: "Demandeur",
      fields: [
        { id: "requesterName", label: "Nom du demandeur", type: "text", required: true, tooltip: "Personne qui fait la demande d'achat." },
        { id: "position", label: "Poste", type: "text", tooltip: "Poste du demandeur." },
        { id: "department", label: "Département", type: "text", required: true, tooltip: "Département qui supportera la dépense." },
        { id: "requestDate", label: "Date de la demande", type: "date", required: true, tooltip: "Date à laquelle la demande est soumise." },
        { id: "requiredDate", label: "Date requise", type: "date", tooltip: "Date à laquelle les articles doivent être livrés." },
      ],
    },
    {
      title: "Articles",
      fields: [
        { id: "supplier", label: "Fournisseur suggéré", type: "text", placeholder: "Nom du fournisseur", tooltip: "Fournisseur recommandé pour cet achat." },
        { id: "items", label: "Articles (Description | Qté | Prix unit.)", type: "textarea", required: true, colSpan: 2, placeholder: "Clavier ergonomique | 5 | 89,99$\nÉcran 27po | 2 | 449,99$\n...", tooltip: "Listez chaque article avec sa description, quantité et prix unitaire. Les totaux seront calculés automatiquement." },
        { id: "reason", label: "Motif de la demande", type: "textarea", colSpan: 2, placeholder: "Justification de l'achat...", tooltip: "Pourquoi cet achat est nécessaire. Important pour l'approbation." },
        { id: "costCenter", label: "Centre de coûts", type: "text", placeholder: "Ex: CC-4521", tooltip: "Code du centre de coûts à imputer." },
        { id: "urgency", label: "Urgence", type: "select", tooltip: "Niveau d'urgence. Les demandes critiques sont traitées en priorité.", options: [
          { value: "normal", label: "Normal" },
          { value: "urgent", label: "Urgent" },
          { value: "critique", label: "Critique" },
        ]},
      ],
    },
  ],
  promptInstructions: `Rédige un bon de commande interne professionnel. Inclus:
- Tableau des articles avec description, quantité, prix unitaire et total
- Calculs automatiques: sous-total, TPS (5%), TVQ (9,975%), Total TTC
- Niveau d'approbation selon montant: < 500$ superviseur, 500$-2000$ directeur, > 2000$ direction générale
- Numéro de bon de commande auto-généré
- Format administratif sobre`,
};

// ═══════════════════════════════════════════
// 10 NOUVEAUX GÉNÉRATEURS
// ═══════════════════════════════════════════

const timesheet: GeneratorConfig = {
  id: "feuille-temps",
  title: "Feuille de temps hebdomadaire",
  shortTitle: "Feuille de temps",
  empTitle: "Ma feuille de temps",
  empDescription: "Saisissez vos heures de la semaine. Les heures supplémentaires sont calculées automatiquement selon la LNT.",
  empButtonLabel: "Commencer",
  description: "Feuille de temps avec calcul automatique des heures normales et supplémentaires (LNT art. 55).",
  category: "temps-deplacements",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  infoBadge: "Heures supp. calculées (LNT art. 55)",
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Votre nom complet." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Votre poste actuel." },
        { id: "department", label: "Département", type: "text", tooltip: "Votre département ou service." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de votre employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "supervisor", label: "Superviseur", type: "text", tooltip: "Nom de votre supérieur immédiat qui approuvera la feuille." },
        { id: "weekStart", label: "Semaine du (lundi)", type: "date", required: true, tooltip: "Date du lundi de la semaine concernée." },
      ],
    },
    {
      title: "Heures par jour",
      fields: [
        { id: "hours", label: "Détail des heures (Jour | Début | Fin | Pause min | Type | Notes)", type: "textarea", required: true, colSpan: 2, placeholder: "Lundi | 8:00 | 17:00 | 60 | Travail | \nMardi | 8:00 | 17:00 | 60 | Travail | \nMercredi | — | — | — | Maladie | Billet fourni\n...", tooltip: "Entrez vos heures pour chaque jour. Les heures normales (max 8h/jour) et supplémentaires seront calculées automatiquement." },
        { id: "employeeComments", label: "Commentaires employé", type: "textarea", colSpan: 2, placeholder: "Remarques sur la semaine...", tooltip: "Ajoutez des précisions sur vos heures si nécessaire." },
        { id: "supervisorComments", label: "Commentaires superviseur", type: "textarea", colSpan: 2, placeholder: "Observations...", tooltip: "Réservé au superviseur pour ses observations." },
      ],
    },
  ],
  promptInstructions: `Rédige une feuille de temps hebdomadaire. RÈGLES:
- Tableau 7 jours avec colonnes: Jour | Début | Fin | Pause | H. normales | H. supp. | Type | Notes
- H. normales = min(heures travaillées, 8h)
- H. supp. = max(0, heures travaillées - 8h)
- Récapitulatif: Total H. normales | Total H. supp. | Total absences | Jours travaillés
- Si total semaine > 40h: mentionner l'obligation de majoration à 1,5x (LNT art. 55)
- Format: tableau + récapitulatif encadré + double signature
- Ton administratif, factuel`,
};

const overtimeRequest: GeneratorConfig = {
  id: "demande-heures-sup",
  title: "Demande d'heures supplémentaires",
  shortTitle: "Heures supplémentaires",
  empTitle: "Demande d'heures supplémentaires",
  empDescription: "Demandez l'autorisation pour des heures sup et choisissez entre rémunération majorée ou congé compensatoire.",
  empButtonLabel: "Commencer",
  description: "Demande d'heures supplémentaires avec choix de compensation (LNT art. 55, 57).",
  category: "demandes",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Votre nom complet." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Votre poste actuel." },
        { id: "department", label: "Département", type: "text", tooltip: "Votre département ou service." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de votre employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "requestedDates", label: "Date(s) demandées", type: "text", required: true, placeholder: "Ex: 15 mars 2025, 16 mars 2025", tooltip: "Date(s) où les heures supplémentaires sont prévues." },
        { id: "startTime", label: "Heure de début", type: "time", required: true, startBefore: "endTime", tooltip: "Heure à laquelle les heures supplémentaires commencent." },
        { id: "endTime", label: "Heure de fin", type: "time", required: true, endAfter: "startTime", tooltip: "Heure de fin prévue des heures supplémentaires." },
        { id: "reason", label: "Motif", type: "select", required: true, tooltip: "Raison principale justifiant les heures supplémentaires.", options: [
          { value: "surcharge", label: "Surcharge de travail" },
          { value: "projet_urgent", label: "Projet urgent" },
          { value: "remplacement", label: "Remplacement" },
          { value: "delai_client", label: "Délai client" },
          { value: "autre", label: "Autre" },
        ]},
        { id: "reasonDetails", label: "Précisions sur le motif", type: "textarea", colSpan: 2, placeholder: "Détails supplémentaires...", tooltip: "Détails supplémentaires pour justifier la demande." },
        { id: "project", label: "Projet / Client concerné", type: "text", placeholder: "Ex: Projet Alpha", tooltip: "Projet ou client pour lequel les heures sont nécessaires." },
        { id: "compensation", label: "Compensation souhaitée", type: "select", required: true, tooltip: "Choisissez entre paiement majoré (1,5x) ou congé compensatoire (à prendre dans les 12 mois).", options: [
          { value: "remuneration", label: "Rémunération majorée 1,5x" },
          { value: "conge", label: "Congé compensatoire" },
        ]},
        { id: "supervisorName", label: "Superviseur approbateur", type: "text", required: true, tooltip: "Nom du superviseur qui doit approuver la demande." },
      ],
    },
  ],
  promptInstructions: `Rédige une demande d'heures supplémentaires. RÈGLES:
- Calculer les heures estimées automatiquement
- Si compensation = congé: ajouter "Le congé compensatoire doit être pris dans les 12 mois suivant les heures effectuées (LNT art. 55)."
- Si > 8h d'heures supp: mentionner qu'une approbation RH supplémentaire est requise
- Référencer LNT art. 55 et 57 (droit de refus des heures supp.)
- Format: formulaire de demande avec signatures`,
};

const expenseReport: GeneratorConfig = {
  id: "rapport-depenses",
  title: "Rapport de dépenses",
  shortTitle: "Rapport de dépenses",
  empTitle: "Mon rapport de dépenses",
  empDescription: "Documentez vos dépenses professionnelles pour remboursement. TPS/TVQ calculées automatiquement.",
  empButtonLabel: "Commencer",
  description: "Rapport de dépenses professionnel avec calcul TPS/TVQ automatique.",
  category: "depenses",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  infoBadge: "TPS/TVQ calculées auto",
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur", "Comptabilité"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Votre nom complet." },
        { id: "position", label: "Poste", type: "text", tooltip: "Votre poste actuel." },
        { id: "department", label: "Département", type: "text", tooltip: "Votre département." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de votre employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "periodStart", label: "Période début", type: "date", required: true, startBefore: "periodEnd", tooltip: "Premier jour de la période de dépenses." },
        { id: "periodEnd", label: "Période fin", type: "date", required: true, endAfter: "periodStart", tooltip: "Dernier jour de la période de dépenses." },
        { id: "project", label: "Projet / Client", type: "text", placeholder: "Ex: Projet Beta / Client XYZ", tooltip: "Projet ou client associé aux dépenses." },
      ],
    },
    {
      title: "Dépenses",
      fields: [
        { id: "expenses", label: "Dépenses (Date | Description | Catégorie | Montant HT)", type: "textarea", required: true, colSpan: 2, placeholder: "15/03 | Taxi aéroport | Transport | 45,00$\n15/03 | Hôtel Marriott | Hébergement | 189,00$\n16/03 | Lunch client | Repas | 62,50$\n...", tooltip: "Entrez chaque dépense sur une ligne. Les TPS (5%) et TVQ (9,975%) seront calculées automatiquement." },
        { id: "advanceReceived", label: "Avance reçue ($)", type: "number", placeholder: "0", tooltip: "Montant d'avance déjà reçu. Sera déduit du remboursement total." },
        { id: "notes", label: "Notes / Justifications", type: "textarea", colSpan: 2, placeholder: "Justifications pour les dépenses hors-norme...", tooltip: "Expliquez les dépenses inhabituelles (repas > 75$, hébergement > 200$/nuit, etc.)." },
      ],
    },
  ],
  promptInstructions: `Rédige un rapport de dépenses professionnel. RÈGLES:
- Tableau: Date | Description | Catégorie | Montant HT | TPS 5% | TVQ 9,975% | Total TTC | Pièce jointe
- Catégories: Transport, Hébergement, Repas, Matériel, Formation, Téléphone, Stationnement, Autre
- Récapitulatif par catégorie
- Calcul: Avance reçue → solde à rembourser
- Alertes: Repas > 75$/personne ou Hébergement > 200$/nuit → avertissement
- Graphique recommandé: camembert par catégorie
- Signatures: employé, superviseur, comptabilité
- Montants avec 2 décimales et $`,
};

const travelLog: GeneratorConfig = {
  id: "fiche-deplacement",
  title: "Fiche de déplacement",
  shortTitle: "Fiche déplacement",
  empTitle: "Mon journal de déplacements",
  empDescription: "Suivez vos déplacements du mois pour le remboursement kilométrique. Taux ARC 2025 intégré : 0,72$/km.",
  empButtonLabel: "Commencer",
  description: "Journal de déplacements avec taux kilométrique ARC 2025 intégré (0,72$/km).",
  category: "temps-deplacements",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  infoBadge: "Taux ARC 2025 intégré",
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Votre nom complet." },
        { id: "position", label: "Poste", type: "text", tooltip: "Votre poste actuel." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de votre employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "month", label: "Mois concerné", type: "text", required: true, placeholder: "Ex: Mars 2025", tooltip: "Le mois pour lequel vous compilez vos déplacements." },
        { id: "vehicleType", label: "Véhicule", type: "select", required: true, tooltip: "Type de véhicule utilisé. Le remboursement kilométrique s'applique au véhicule personnel.", options: [
          { value: "personnel", label: "Personnel" },
          { value: "entreprise", label: "Entreprise" },
          { value: "transport_commun", label: "Transport en commun" },
          { value: "location", label: "Location" },
        ]},
      ],
    },
    {
      title: "Déplacements",
      fields: [
        { id: "trips", label: "Déplacements (Date | Départ | Arrivée | Motif | Client | KM)", type: "textarea", required: true, colSpan: 2, placeholder: "03/03 | Bureau Montréal | Client ABC, Québec | Réunion projet | ABC Inc. | 254\n05/03 | Bureau | Site usine Laval | Inspection | Interne | 38\n...", tooltip: "Entrez chaque déplacement sur une ligne. Taux ARC 2025 : 0,72$/km (0-5000km), 0,64$/km au-delà." },
        { id: "otherTransport", label: "Autres frais de transport ($)", type: "number", placeholder: "Taxi, Uber, stationnement...", tooltip: "Total des frais de transport autres que le kilométrage (taxi, Uber, stationnement, etc.)." },
        { id: "notes", label: "Notes", type: "textarea", colSpan: 2, placeholder: "Remarques complémentaires...", tooltip: "Précisions supplémentaires sur vos déplacements." },
      ],
    },
  ],
  promptInstructions: `Rédige une fiche de déplacement mensuelle. RÈGLES:
- Tableau: Date | Départ | Arrivée | Motif | Client/Projet | KM | Transport ($) | Stationnement ($) | Total
- Récapitulatif: Total KM | Taux ARC 2025 (0,72$/km pour 0-5000km, 0,64$/km au-delà) | Remboursement KM | Autres transports | TOTAL
- Info: "Taux ARC 2025 : 0,72$/km (0-5000km) | 0,64$/km (au-delà de 5000km)"
- Graphique recommandé: barres KM par semaine
- Format professionnel avec signatures`,
};

const leaveRequest: GeneratorConfig = {
  id: "demande-conge",
  title: "Demande de congé",
  shortTitle: "Demande de congé",
  empTitle: "Demande de congé",
  empDescription: "Vacances, maladie, personnel, parental... Vos droits s'affichent automatiquement selon le type de congé choisi.",
  empButtonLabel: "Commencer",
  description: "Demande de congé avec droits légaux affichés automatiquement selon le type (LNT art. 66-70, 79.1, 79.7, 80.1, 81.4).",
  category: "demandes",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  infoBadge: "Vos droits LNT inclus automatiquement",
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Votre nom complet." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Votre poste actuel." },
        { id: "department", label: "Département", type: "text", tooltip: "Votre département." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de votre employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "leaveType", label: "Type de congé", type: "select", required: true, tooltip: "Choisissez le type de congé. Les droits légaux correspondants s'afficheront automatiquement dans le document.", options: [
          { value: "vacances", label: "Vacances" },
          { value: "maladie", label: "Maladie" },
          { value: "personnel", label: "Personnel" },
          { value: "parental", label: "Parental" },
          { value: "maternite", label: "Maternité" },
          { value: "paternite", label: "Paternité" },
          { value: "deuil", label: "Deuil" },
          { value: "sans_solde", label: "Sans solde" },
          { value: "obligations_familiales", label: "Obligations familiales" },
          { value: "ferie_compensatoire", label: "Férié compensatoire" },
          { value: "autre", label: "Autre" },
        ]},
        { id: "startDate", label: "Date de début", type: "date", required: true, startBefore: "endDate", tooltip: "Premier jour du congé." },
        { id: "endDate", label: "Date de fin", type: "date", required: true, endAfter: "startDate", tooltip: "Dernier jour du congé. Les jours ouvrables seront calculés automatiquement." },
        { id: "balance", label: "Solde de congés disponible (jours)", type: "number", placeholder: "Ex: 10", tooltip: "Nombre de jours de congé restants dans votre banque." },
        { id: "replacement", label: "Remplacement prévu", type: "text", placeholder: "Nom de la personne assurant le remplacement", tooltip: "Personne qui vous remplacera pendant votre absence." },
        { id: "transition", label: "Mesures de transition", type: "textarea", colSpan: 2, placeholder: "Dossiers à transférer, priorités en cours...", tooltip: "Décrivez comment vos dossiers seront gérés pendant votre absence." },
      ],
    },
  ],
  promptInstructions: `Rédige une demande de congé. RÈGLES:
- Calculer automatiquement les jours ouvrables entre début et fin
- Afficher les droits légaux selon le type de congé:
  Vacances: "2 sem. après 1 an, 3 sem. après 3 ans (LNT art. 66-70)"
  Maladie: "2 jours payés/an après 3 mois. Billet non exigible pour 3 premières absences (Loi 68, jan. 2025)"
  Parental: "Jusqu'à 52 semaines, emploi protégé (LNT art. 81.4)"
  Deuil: "2 jours payés + 3 sans solde (LNT art. 80.1)"
  Obligations familiales: "10 jours/an dont 2 payés (LNT art. 79.7)"
- Format formulaire avec signatures`,
};

const incidentReport: GeneratorConfig = {
  id: "rapport-incident",
  title: "Rapport d'incident / Accident",
  shortTitle: "Rapport d'incident",
  empTitle: "Signaler un incident",
  empDescription: "Documenter un accident, incident ou situation problématique au travail. Vos droits CNESST sont rappelés automatiquement.",
  empButtonLabel: "Commencer",
  description: "Rapport d'incident/accident conforme LSST art. 62 et Loi 27 avec alertes CNESST automatiques.",
  category: "incidents",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  infoBadge: "Droits CNESST rappelés",
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur", "Responsable SST"],
  fields: [
    {
      title: "Informations de l'employé",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Nom de l'employé(e) concerné(e)." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste actuel." },
        { id: "department", label: "Département", type: "text", tooltip: "Service ou département." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de l'employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
      ],
    },
    {
      title: "Détails de l'incident",
      fields: [
        { id: "incidentDate", label: "Date", type: "date", required: true, tooltip: "Date à laquelle l'incident s'est produit." },
        { id: "incidentTime", label: "Heure", type: "time", required: true, tooltip: "Heure exacte de l'incident." },
        { id: "location", label: "Lieu exact", type: "text", required: true, placeholder: "Ex: Entrepôt B, allée 3", tooltip: "Décrivez précisément l'endroit (bâtiment, étage, zone, etc.)." },
        { id: "incidentType", label: "Type", type: "select", required: true, tooltip: "Catégorisez l'incident. Si Grave/Critique, la CNESST doit être avisée dans les 24h.", options: [
          { value: "accident", label: "Accident" },
          { value: "presque_accident", label: "Presque-accident" },
          { value: "maladie_pro", label: "Maladie professionnelle" },
          { value: "violence", label: "Violence" },
          { value: "harcelement", label: "Harcèlement" },
          { value: "dommage_materiel", label: "Dommage matériel" },
          { value: "autre", label: "Autre" },
        ]},
        { id: "description", label: "Description détaillée des faits", type: "textarea", required: true, colSpan: 2, placeholder: "Décrivez les faits chronologiquement...", tooltip: "Décrivez les faits dans l'ordre chronologique, de manière objective et factuelle." },
        { id: "cause", label: "Cause probable", type: "textarea", colSpan: 2, placeholder: "Ce qui semble avoir causé l'incident...", tooltip: "Votre analyse préliminaire de ce qui a causé l'incident." },
        { id: "equipment", label: "Équipements impliqués", type: "text", placeholder: "Ex: Chariot élévateur, échelle...", tooltip: "Machines, outils ou équipements en cause." },
        { id: "witnesses", label: "Témoins (noms + postes)", type: "textarea", colSpan: 2, placeholder: "Jean Tremblay, Opérateur\nMarie Lavoie, Superviseure", tooltip: "Noms et postes des personnes ayant été témoins de l'incident." },
        { id: "injury", label: "Blessure (description ou «aucune»)", type: "textarea", colSpan: 2, placeholder: "Entorse au poignet droit / Aucune blessure", tooltip: "Décrivez les blessures subies ou indiquez «aucune»." },
        { id: "bodyPart", label: "Partie du corps affectée", type: "text", placeholder: "Ex: Poignet droit", tooltip: "Précisez la partie du corps touchée." },
        { id: "severity", label: "Gravité", type: "select", required: true, tooltip: "Grave ou Critique = obligation d'aviser la CNESST dans les 24h (LSST art. 62).", options: [
          { value: "mineure", label: "Mineure" },
          { value: "moderee", label: "Modérée" },
          { value: "grave", label: "Grave" },
          { value: "critique", label: "Critique" },
        ]},
        { id: "firstAid", label: "Premiers soins administrés", type: "textarea", colSpan: 2, placeholder: "Oui — glace et bandage / Non", tooltip: "Décrivez les premiers soins donnés sur place." },
        { id: "evacuation", label: "Évacuation / Urgences appelées", type: "select", tooltip: "Les services d'urgence ont-ils été appelés ?", options: [
          { value: "non", label: "Non" },
          { value: "oui", label: "Oui" },
        ]},
        { id: "leftWork", label: "L'employé a quitté le travail", type: "select", tooltip: "L'employé(e) a-t-il/elle dû quitter le travail suite à l'incident ?", options: [
          { value: "non", label: "Non" },
          { value: "oui", label: "Oui" },
        ]},
      ],
    },
    {
      title: "Actions correctives",
      fields: [
        { id: "immediateActions", label: "Actions correctives immédiates", type: "textarea", required: true, colSpan: 2, placeholder: "Ce qui a été fait immédiatement...", tooltip: "Mesures prises immédiatement après l'incident pour sécuriser la zone." },
        { id: "preventiveActions", label: "Actions préventives long terme", type: "textarea", colSpan: 2, placeholder: "Mesures pour éviter la récurrence...", tooltip: "Changements à apporter pour éviter que l'incident ne se reproduise." },
        { id: "responsible", label: "Responsable des actions", type: "text", tooltip: "Personne chargée de mettre en œuvre les actions correctives." },
        { id: "deadline", label: "Échéance", type: "date", tooltip: "Date limite pour compléter les actions correctives." },
      ],
    },
  ],
  promptInstructions: `Rédige un rapport d'incident / accident. RÈGLES CRITIQUES:
- Si gravité Grave ou Critique: bandeau rouge "OBLIGATION: Aviser la CNESST dans les 24h (LSST art. 62) — Tél: 1-844-838-0808"
- Si type Violence ou Harcèlement: bandeau orange "Déclencher la procédure de votre politique anti-harcèlement (LNT art. 81.19, Loi 42)"
- Format chronologique factuel
- Sections: Faits → Témoins → Blessures → Premiers soins → Actions correctives → Prévention
- Références: LSST art. 62, Loi 27, LNT art. 81.19
- Triple signature obligatoire`,
};

const absenceNotice: GeneratorConfig = {
  id: "avis-absence",
  title: "Avis d'absence et retard",
  shortTitle: "Avis absence/retard",
  empTitle: "Déclarer une absence ou un retard",
  empDescription: "Documentez officiellement une absence ou un retard pour votre dossier.",
  empButtonLabel: "Commencer",
  description: "Avis d'absence ou de retard pour le dossier de l'employé.",
  category: "incidents",
  profile: "both",
  badge: { label: "Nouveau", variant: "new" },
  hasSignatureBlock: true,
  signatureLabels: ["Employé(e)", "Superviseur"],
  fields: [
    {
      title: "Informations",
      fields: [
        { id: "employeeName", label: "Nom", type: "text", required: true, tooltip: "Nom de l'employé(e) concerné(e)." },
        { id: "position", label: "Poste", type: "text", required: true, tooltip: "Poste actuel." },
        { id: "department", label: "Département", type: "text", tooltip: "Service ou département." },
        { id: "companyName", label: "Nom de l'entreprise", type: "text", tooltip: "Nom de l'employeur. Synchronisé avec l'en-tête / pied de page." },
        { id: "employerAddress", label: "Adresse de l'entreprise", type: "text", placeholder: "Adresse complète", tooltip: "Adresse de l'employeur. Synchronisée avec l'en-tête / pied de page." },
        { id: "employerPhone", label: "Téléphone de l'entreprise", type: "text", placeholder: "Ex: 514 555-1234", tooltip: "Téléphone principal. Synchronisé avec l'en-tête / pied de page." },
        { id: "supervisor", label: "Superviseur", type: "text", required: true, tooltip: "Supérieur immédiat de l'employé(e)." },
        { id: "eventDate", label: "Date", type: "date", required: true, tooltip: "Date de l'absence ou du retard." },
        { id: "eventTime", label: "Heure", type: "time", tooltip: "Heure du retard ou du départ anticipé." },
        { id: "eventType", label: "Type", type: "select", required: true, tooltip: "Nature de l'événement à déclarer.", options: [
          { value: "absence", label: "Absence" },
          { value: "retard", label: "Retard" },
          { value: "depart_anticipe", label: "Départ anticipé" },
        ]},
        { id: "duration", label: "Durée", type: "text", placeholder: "Ex: 1 jour / 2 heures", tooltip: "Durée totale de l'absence ou du retard." },
        { id: "reason", label: "Motif déclaré", type: "textarea", colSpan: 2, placeholder: "Raison de l'absence ou du retard...", tooltip: "Raison invoquée par l'employé(e)." },
        { id: "justified", label: "Justifié", type: "select", tooltip: "L'absence est-elle justifiée avec pièce à l'appui ?", options: [
          { value: "oui", label: "Oui" },
          { value: "non", label: "Non" },
          { value: "a_verifier", label: "À vérifier" },
        ]},
        { id: "documentProvided", label: "Document fourni", type: "select", tooltip: "Type de justificatif fourni. Note: un billet médical n'est plus exigible pour les 3 premières absences maladie de l'année (Loi 68).", options: [
          { value: "billet", label: "Billet médical" },
          { value: "autre", label: "Autre document" },
          { value: "aucun", label: "Aucun" },
        ]},
        { id: "teamImpact", label: "Impact sur l'équipe", type: "textarea", colSpan: 2, placeholder: "Réorganisation requise, retards de projet...", tooltip: "Décrivez comment l'absence a affecté l'équipe ou les projets." },
        { id: "measure", label: "Mesure", type: "select", tooltip: "Action prise suite à cette absence ou ce retard.", options: [
          { value: "sans_consequence", label: "Sans conséquence" },
          { value: "avertissement", label: "Avertissement" },
          { value: "retenue", label: "Retenue" },
          { value: "autre", label: "Autre" },
        ]},
        { id: "supervisorComments", label: "Commentaires superviseur", type: "textarea", colSpan: 2, placeholder: "Observations...", tooltip: "Observations et commentaires du superviseur sur la situation." },
      ],
    },
  ],
  promptInstructions: `Rédige un avis d'absence ou de retard. RÈGLES:
- Note légale automatique: "Billet médical non exigible pour les 3 premières absences maladie de 3 jours consécutifs par année (Loi 68, jan. 2025)"
- Ton factuel et neutre
- Format administratif sobre
- Signatures employé et superviseur`,
};

// ═══════════════════════════════════════════
// ORGANIZED CATEGORIES WITH PROFILES
// ═══════════════════════════════════════════

export const GENERATOR_CATEGORIES: GeneratorCategory[] = [
  {
    id: "reunions",
    title: "Réunions & Administration",
    generators: [
      {
        id: "proces-verbal",
        title: "Procès-verbal de réunion",
        shortTitle: "Procès-verbal",
        description: "Générez automatiquement des procès-verbaux professionnels pour vos réunions d'équipe, de direction ou de conseil d'administration.",
        category: "reunions",
        profile: "both",
        badge: { label: "Disponible", variant: "available" },
        fields: [],
        promptInstructions: "",
      },
    ],
  },
  {
    id: "embauche",
    title: "Embauche & Contrats",
    generators: [cdi, cdd, offerLetter, probationEnd],
  },
  {
    id: "performance",
    title: "Gestion de la performance",
    generators: [disciplinaryNotice, pap, annualReview],
  },
  {
    id: "fin-emploi",
    title: "Fin d'emploi",
    generators: [resignation, termination, workCertificate],
  },
  {
    id: "politiques",
    title: "Politiques & Conformité",
    generators: [harassmentPolicy, teleworkPolicy, sstProgram, privacyPolicy, conditionsModification],
  },
  {
    id: "recrutement",
    title: "Recrutement",
    generators: [jobDescription, interviewGrid],
  },
  {
    id: "formation",
    title: "Formation & Développement",
    generators: [trainingPlan, trainingRecord],
  },
  {
    id: "gestion-quotidienne",
    title: "Gestion quotidienne RH",
    generators: [detailedJobDescription, absenceRecord, purchaseOrder],
  },
  {
    id: "demandes",
    title: "Mes demandes",
    generators: [leaveRequest, overtimeRequest],
  },
  {
    id: "temps-deplacements",
    title: "Mon temps & Mes déplacements",
    generators: [timesheet, travelLog],
  },
  {
    id: "depenses",
    title: "Mes dépenses",
    generators: [expenseReport],
  },
  {
    id: "incidents",
    title: "Incidents & Signalements",
    generators: [incidentReport, absenceNotice],
  },
];

export function getGeneratorById(id: string): GeneratorConfig | undefined {
  for (const cat of GENERATOR_CATEGORIES) {
    const gen = cat.generators.find((g) => g.id === id);
    if (gen) return gen;
  }
  return undefined;
}

export function getCategoryForGenerator(id: string): GeneratorCategory | undefined {
  return GENERATOR_CATEGORIES.find((cat) => cat.generators.some((g) => g.id === id));
}

export function getFilteredCategories(profile: "rh" | "emp"): GeneratorCategory[] {
  return GENERATOR_CATEGORIES
    .map((cat) => ({
      ...cat,
      generators: cat.generators.filter((g) => g.profile === "both" || g.profile === profile),
    }))
    .filter((cat) => cat.generators.length > 0);
}
