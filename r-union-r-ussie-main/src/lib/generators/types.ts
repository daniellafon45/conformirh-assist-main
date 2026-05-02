export interface CompanyProfile {
  companyName?: string;
  employeeCount: number;
  annualPayroll: number;
  sector: string;
  website?: string;
  address?: string;
  phone?: string;
  email?: string;
  customHeader?: string;
  customFooter?: string;
}

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  id: string;
  label: string;
  type: "text" | "textarea" | "date" | "time" | "number" | "select" | "radio" | "checkbox" | "participants" | "rating-criteria" | "risk-list" | "training-list";
  placeholder?: string;
  required?: boolean;
  options?: FieldOption[];
  colSpan?: 1 | 2;
  condition?: (profile: CompanyProfile) => boolean;
  helperText?: string;
  tooltip?: string;
  min?: number;
  max?: number;
  prefix?: string;
  suffix?: string;
  /** ID du champ date de début : ce champ (date de fin) doit être >= à cette date. */
  endAfter?: string;
  /** ID du champ date de fin : ce champ (date de début) doit être <= à cette date. */
  startBefore?: string;
}

export interface FieldSection {
  title: string;
  fields: FieldConfig[];
}

export type UserProfile = "rh" | "emp" | "both";

export interface GeneratorConfig {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  category: string;
  profile: UserProfile;
  badge?: { label: string; variant: "available" | "new" | "recommended" };
  infoBadge?: string;
  warning?: string;
  empTitle?: string;
  empDescription?: string;
  empButtonLabel?: string;
  fields: FieldSection[];
  hasSignatureBlock?: boolean;
  signatureLabels?: string[];
  promptInstructions: string;
}

export interface GeneratorCategory {
  id: string;
  title: string;
  generators: GeneratorConfig[];
}

export const SECTORS: FieldOption[] = [
  { value: "manufacturier", label: "Manufacturier" },
  { value: "construction", label: "Construction" },
  { value: "services", label: "Services" },
  { value: "commerce", label: "Commerce de détail" },
  { value: "sante", label: "Santé" },
  { value: "ti", label: "Technologies de l'information" },
  { value: "autre", label: "Autre" },
];

export const SANCTION_TYPES: FieldOption[] = [
  { value: "verbal", label: "Avertissement verbal documenté" },
  { value: "ecrit", label: "Avertissement écrit" },
  { value: "suspension", label: "Suspension" },
  { value: "dernier", label: "Dernier avertissement avant congédiement" },
];

export const PAP_DURATIONS: FieldOption[] = [
  { value: "30", label: "30 jours" },
  { value: "60", label: "60 jours" },
  { value: "90", label: "90 jours" },
];

export const INTERVIEW_TYPES: FieldOption[] = [
  { value: "individuelle", label: "Individuelle" },
  { value: "panel", label: "Panel" },
];

export const MODIFICATION_TYPES: FieldOption[] = [
  { value: "salaire", label: "Salaire" },
  { value: "horaire", label: "Horaire" },
  { value: "lieu", label: "Lieu de travail" },
  { value: "poste", label: "Poste / Fonctions" },
  { value: "avantages", label: "Avantages sociaux" },
];

export const FRANCISATION_STATUS: FieldOption[] = [
  { value: "oui", label: "Oui" },
  { value: "non", label: "Non" },
  { value: "en_cours", label: "En cours" },
];
