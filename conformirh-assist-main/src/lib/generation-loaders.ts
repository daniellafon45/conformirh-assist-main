import { supabase } from '@/lib/supabase';
import type { Company, Job, UserAIPreferences, UserCustomClause, UserReferenceDocument } from '@/types/database';
import { jobDocumentTypeToSnake } from '@/lib/generation-utils';

export async function loadJobData(jobId: string): Promise<Job | null> {
  const { data, error } = await supabase.from('jobs').select('*').eq('id', jobId).single();
  if (error) return null;
  return data as Job;
}

export async function loadCompanyData(userId: string): Promise<Company | null> {
  const { data, error } = await supabase.from('companies').select('*').eq('user_id', userId).single();
  if (error) return null;
  return data as Company;
}

export async function loadUserPrefs(userId: string): Promise<UserAIPreferences | null> {
  const { data } = await supabase.from('user_ai_preferences').select('*').eq('user_id', userId).maybeSingle();
  return data as UserAIPreferences | null;
}

export type AdminPromptRow = { name: string; content: string };
export type AdminTrainingDocRow = { file_name: string; document_type: string | null; extracted_text: string | null };

export async function loadActiveAdminPrompts(_documentType: string): Promise<AdminPromptRow[]> {
  const { data, error } = await supabase.from('admin_system_prompts').select('name, content').eq('is_active', true);
  if (error) return [];
  return (data || []) as AdminPromptRow[];
}

export async function loadActiveAdminTrainingDocs(): Promise<AdminTrainingDocRow[]> {
  const { data, error } = await supabase
    .from('admin_training_documents')
    .select('file_name, document_type, extracted_text')
    .eq('is_active', true);
  if (error) return [];
  return (data || []) as AdminTrainingDocRow[];
}

export async function loadGlobalTrainingInstructions(): Promise<string> {
  const { data, error } = await supabase
    .from('admin_settings')
    .select('value')
    .eq('key', 'global_training_instructions')
    .maybeSingle();
  if (error) return '';
  return String((data as any)?.value || '');
}

export async function loadUserRefDocs(
  userId: string,
  scope?: { jobId?: string; companyId?: string | null }
): Promise<UserReferenceDocument[]> {
  const { data, error } = await supabase.from('user_reference_documents').select('*').eq('user_id', userId);
  if (error) return [];
  const list = (data || []) as UserReferenceDocument[];
  if (!scope?.jobId) return list;

  const jobRefs = list.filter((d) => d.job_id === scope.jobId);
  const rest = list.filter((d) => d.job_id !== scope.jobId);
  const forCompany = rest.filter(
    (d) => d.company_id === scope.companyId || d.company_id == null || d.company_id === undefined
  );
  return [...jobRefs, ...forCompany];
}

export async function loadUserCustomClauses(userId: string, documentTypeUi: string): Promise<UserCustomClause[]> {
  const snake = jobDocumentTypeToSnake(documentTypeUi);
  const { data, error } = await supabase.from('user_custom_clauses').select('*').eq('user_id', userId);
  if (error) return [];
  return (data || []).filter(
    (c: UserCustomClause) =>
      c.is_active && (c.applies_to.includes('all') || c.applies_to.includes(documentTypeUi) || c.applies_to.includes(snake))
  );
}

export async function loadSystemTemplate(documentTypeUi: string): Promise<Record<string, unknown> | null> {
  const snake = jobDocumentTypeToSnake(documentTypeUi);
  const { data, error } = await supabase
    .from('document_templates')
    .select('*')
    .eq('is_system_template', true)
    .eq('document_type', snake)
    .maybeSingle();
  if (error || !data) return null;
  return data as Record<string, unknown>;
}
