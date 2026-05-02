export type CompanySize = '1-5' | '6-9' | '10-19' | '20-49' | '50-99' | '100+';
export type LegalJurisdiction = 'provincial_qc' | 'federal_ca' | 'both';
export type ContractType = 'temps_plein' | 'temps_partiel' | 'contractuel' | 'saisonnier' | 'stage';
export type SalaryFrequency = 'horaire' | 'hebdomadaire' | 'annuel';
export type WorkLocation = 'presentiel' | 'teletravail' | 'hybride';
export type JobStatus = 'draft' | 'pending' | 'generating' | 'complete' | 'error';
export type DocumentStatus =
  | 'pending'
  | 'researching'
  | 'generating'
  | 'converting'
  | 'exporting_pdf'
  | 'exporting_docx'
  | 'complete'
  | 'error';
export type DocumentSource = 'generated' | 'existing' | 'template';

export interface Company {
  id: string;
  user_id: string;
  name: string;
  sector: string;
  province: string;
  address: string | null;
  company_size: CompanySize;
  legal_jurisdiction: LegalJurisdiction;
  has_union: boolean;
  has_collective_agreement: boolean;
  multi_province: boolean;
  prp_responsible_name: string | null;
  prp_responsible_title: string | null;
  prp_responsible_email: string | null;
  prp_is_delegate: boolean;
  hr_contact_name: string | null;
  hr_contact_title: string | null;
  hr_contact_email: string | null;
  created_at: string;
  updated_at: string;
  logo_url?: string | null;
  website_url?: string | null;
  company_neq?: string | null;
  company_tvq?: string | null;
  company_tps?: string | null;
  annual_revenue?: number | null;
  total_payroll?: number | null;
}

export interface Job {
  id: string;
  user_id: string;
  company_id: string;
  is_generic: boolean;
  employee_first_name: string | null;
  employee_last_name: string | null;
  role_title: string | null;
  contract_type: ContractType | null;
  start_date: string | null;
  salary_amount: number | null;
  salary_frequency: SalaryFrequency | null;
  probation_period: string | null;
  work_location: WorkLocation | null;
  supervisor_name: string | null;
  professional_email: string | null;
  is_foreign_worker: boolean;
  job_company_size: string | null;
  job_legal_jurisdiction: string | null;
  job_has_union: boolean | null;
  annual_turnover: number | null;
  total_payroll: number | null;
  employee_email?: string | null;
  selected_template_ids?: Record<string, string>;
  training_docs?: string[];
  /** Instructions rédigées à la création du dossier (étape documents modèle). */
  custom_generation_instructions?: string | null;
  status: JobStatus;
  created_at: string;
  updated_at: string;
}

export interface JobDocument {
  id: string;
  job_id: string | null;
  user_id: string;
  document_type: string;
  title: string;
  content_markdown: string;
  source: DocumentSource;
  is_company_wide: boolean;
  is_base_model: boolean;
  status: DocumentStatus;
  laws_applied: string[];
  needs_legal_review: boolean;
  tiptap_json: any | null;
  layout_type: 'formal' | 'letter' | 'generic';
  header_left: string | null;
  header_center: string | null;
  header_right: string | null;
  footer_left: string | null;
  footer_center: string | null;
  footer_right: string | null;
  header_separator: 'thick' | 'thin' | 'none';
  footer_separator: 'thick' | 'thin' | 'none';
  created_at: string;
  updated_at: string;
  status_message?: string | null;
  pdf_url?: string | null;
  docx_url?: string | null;
  brand_primary_color?: string | null;
  brand_secondary_color?: string | null;
  generated_at?: string | null;
}

export interface DocumentTypeInfo {
  id: string;
  icon: string;
  title: string;
  description: string;
  legalNote: string;
  isEmployeeSpecific: boolean;
  isRequired?: boolean;
  requiredForSize?: CompanySize[];
  isCompanyWide?: boolean;
  conditionalOn?: string;
  isBaseModel?: boolean;
  content?: string;
}

export interface UserReferenceDocument {
  id: string;
  user_id: string;
  company_id?: string | null;
  job_id?: string | null;
  folder_id?: string | null;
  file_name: string;
  file_path: string;
  file_size: number | null;
  file_type: string | null;
  document_type: string | null;
  extracted_text: string | null;
  is_active: boolean;
  uploaded_at: string;
}

export interface UserAIPreferences {
  id: string;
  user_id: string;
  company_id?: string | null;
  tone: string;
  detail_level: string;
  language: string;
  use_vouvoiement: boolean;
  custom_instructions: string | null;
  company_website: string | null;
  company_phone: string | null;
  company_tagline: string | null;
  company_extra_info: string | null;
  custom_api_key: string | null;
    generation_count: number;
  updated_at: string;
  theme_color: string | null;
  default_header_left: string | null;
  default_header_center: string | null;
  default_header_right: string | null;
  default_footer_left: string | null;
  default_footer_center: string | null;
  default_footer_right: string | null;
  header_separator: 'thick' | 'thin' | 'none';
  footer_separator: 'thick' | 'thin' | 'none';
}

export interface UserCustomClause {
  id: string;
  user_id: string;
  company_id?: string | null;
  name: string;
  content: string;
  applies_to: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type LegalWatchStatus = 'pending' | 'applied' | 'ignored';

/** Ligne `admin_legal_watch` (console admin). */
export interface AdminLegalWatchRow {
  id: string;
  title: string;
  summary: string | null;
  suggested_prompt: string | null;
  status: LegalWatchStatus | string | null;
  detected_at: string;
}
