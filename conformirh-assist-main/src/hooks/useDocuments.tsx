import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { JobDocument } from '@/types/database';
import { useAuth } from './useAuth';
import { useCompany } from './useCompany';

export type UseDocumentsOptions = {
  /** Tous les jobs de l'utilisateur (toutes entreprises) — ex. page « Tous les jobs » */
  allCompanies?: boolean;
};

export function useDocuments(jobId?: string, options?: UseDocumentsOptions) {
  const { user } = useAuth();
  const { activeCompanyId } = useCompany();
  const allCompanies = options?.allCompanies === true;
  const queryClient = useQueryClient();

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['documents', user?.id, jobId, allCompanies ? 'all_companies' : activeCompanyId ?? 'all'],
    queryFn: async () => {
      if (!user) return [];
      if (!allCompanies && !activeCompanyId) return [];

      let query = supabase.from('job_documents').select('*').eq('user_id', user.id);

      if (jobId) {
        query = query.eq('job_id', jobId);
      } else if (allCompanies) {
        // Vue profil globale : tous les documents utilisateur, sans dépendre de la table jobs.
        const { data, error } = await query.order('created_at', { ascending: false });
        if (error) throw error;
        return data as JobDocument[];
      } else {
        let jobIds: string[] = [];
        const { data: jobsRows, error: jobsErr } = await supabase
          .from('jobs')
          .select('id')
          .eq('user_id', user.id)
          .eq('company_id', activeCompanyId!);
        if (jobsErr) throw jobsErr;
        jobIds = (jobsRows || []).map((j: any) => j.id);
        if (jobIds.length > 0) {
          query = query.in('job_id', jobIds);
        } else {
          return [];
        }
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return data as JobDocument[];
    },
    enabled: !!user && (allCompanies || !!activeCompanyId),
  });

  const createDocument = useMutation({
    mutationFn: async (doc: Partial<JobDocument>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('job_documents')
        .insert({ ...doc, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data as JobDocument;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
    },
  });

  const updateDocument = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<JobDocument>) => {
      const { data, error } = await supabase
        .from('job_documents')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as JobDocument;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
    },
  });

  const deleteDocument = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('job_documents').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
    },
  });

  return { documents, isLoading, createDocument, updateDocument, deleteDocument };
}

export function useDocument(id: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['document', id],
    queryFn: async () => {
      if (!user || !id) return null;
      const { data, error } = await supabase
        .from('job_documents')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as JobDocument;
    },
    enabled: !!user && !!id,
  });
}
