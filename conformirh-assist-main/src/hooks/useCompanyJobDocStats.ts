import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

/** Stats documents par entreprise — même logique que le regroupement jobs (company_id || 'default'). */
export type CompanyDocStatBucket = {
  jobs: number;
  docsEmployee: number;
  docsRH: number;
  docsTotal: number;
};

/**
 * Source unique pour les compteurs jobs / docs employés / docs RH par entreprise,
 * alignée sur `jobs` + `job_documents` (user_id).
 */
export function useCompanyJobDocStats() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['company-job-doc-stats', user?.id],
    queryFn: async (): Promise<Record<string, CompanyDocStatBucket>> => {
      if (!user) return {};

      const { data: jobs, error: ej } = await supabase
        .from('jobs')
        .select('id, company_id')
        .eq('user_id', user.id);
      if (ej) throw ej;

      const { data: docs, error: ed } = await supabase
        .from('job_documents')
        .select('job_id, is_company_wide')
        .eq('user_id', user.id);
      if (ed) throw ed;

      const stats: Record<string, CompanyDocStatBucket> = {};
      const jobToBucket: Record<string, string> = {};

      for (const j of jobs || []) {
        const bucket = (j.company_id as string | null) || 'default';
        if (!stats[bucket]) {
          stats[bucket] = { jobs: 0, docsEmployee: 0, docsRH: 0, docsTotal: 0 };
        }
        stats[bucket].jobs += 1;
        jobToBucket[String(j.id)] = bucket;
      }

      for (const d of docs || []) {
        const jid = String(d.job_id);
        const bucket = jobToBucket[jid];
        if (!bucket || !stats[bucket]) continue;
        stats[bucket].docsTotal += 1;
        if (d.is_company_wide) stats[bucket].docsRH += 1;
        else stats[bucket].docsEmployee += 1;
      }

      return stats;
    },
    enabled: !!user,
  });
}
