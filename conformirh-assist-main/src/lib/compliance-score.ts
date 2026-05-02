import { supabase } from '@/lib/supabase';
import type { Company } from '@/types/database';

/** Types obligatoires (documents réellement générés dans job_documents, status complete). */
export const COMPLIANCE_MANDATORY_DOC_TYPES = [
  'politique-harcelement',
  'politique-confidentialite-loi25',
  'politique-sst',
] as const;

export function getRequiredComplianceDocTypes(
  company: Pick<Company, 'company_size' | 'legal_jurisdiction'> | null | undefined,
): string[] {
  const required = [...COMPLIANCE_MANDATORY_DOC_TYPES];
  if (!company) return required;
  const size = company.company_size;
  if (['20-49', '50-99', '100+'].includes(size)) {
    required.push('programme-prevention-sst');
  }
  if (['50-99', '100+'].includes(size)) {
    required.push('politique-equite-salariale');
  }
  if (company.legal_jurisdiction === 'federal_ca') {
    required.push('politique-deconnexion');
  }
  return required;
}

export type ComplianceScoreResult = {
  score: number;
  completed: string[];
  missing: string[];
  total: number;
  /** Documents générés (complete), tous types, liés aux jobs de l’entreprise — pour l’affichage neutre si aucune preuve. */
  totalCompleteGeneratedDocs: number;
};

export async function fetchComplianceScore(
  userId: string,
  companyId: string,
  company: Pick<Company, 'company_size' | 'legal_jurisdiction'> | null | undefined,
): Promise<ComplianceScoreResult> {
  const allRequired = getRequiredComplianceDocTypes(company);

  const { data: jobsData, error: jobsErr } = await supabase
    .from('jobs')
    .select('id')
    .eq('user_id', userId)
    .eq('company_id', companyId);
  if (jobsErr) throw jobsErr;
  const jobIds = (jobsData || []).map((j) => j.id);

  if (jobIds.length === 0) {
    return {
      score: 0,
      completed: [],
      missing: allRequired,
      total: allRequired.length,
      totalCompleteGeneratedDocs: 0,
    };
  }

  const { count: completeAny, error: countErr } = await supabase
    .from('job_documents')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'complete')
    .in('job_id', jobIds);
  if (countErr) throw countErr;

  const { data: generatedDocs, error: docErr } = await supabase
    .from('job_documents')
    .select('document_type')
    .eq('user_id', userId)
    .eq('status', 'complete')
    .in('job_id', jobIds)
    .in('document_type', allRequired);
  if (docErr) throw docErr;

  const completedTypes = [...new Set((generatedDocs || []).map((d) => d.document_type))];
  const missing = allRequired.filter((t) => !completedTypes.includes(t));
  const score =
    allRequired.length === 0
      ? 100
      : Math.round((completedTypes.length / allRequired.length) * 100);

  return {
    score,
    completed: completedTypes,
    missing,
    total: allRequired.length,
    totalCompleteGeneratedDocs: completeAny ?? 0,
  };
}

export function complianceGaugeColor(score: number, neutral: boolean): string {
  if (neutral) return '#9CA3AF';
  if (score === 100) return '#2A9D8F';
  if (score >= 75) return '#2563EB';
  if (score >= 50) return '#E9C46A';
  return '#E63946';
}

/** Message court (FR) sous le score — tableau de bord / conformité. */
export function complianceStatusMessageFr(score: number, neutral: boolean): string {
  if (neutral) {
    return 'Créez votre premier document pour commencer votre conformité';
  }
  if (score === 100) return 'Entièrement conforme ✓';
  if (score >= 75) return 'Presque conforme';
  if (score >= 50) return 'Conformité partielle';
  return 'Documents obligatoires manquants';
}
