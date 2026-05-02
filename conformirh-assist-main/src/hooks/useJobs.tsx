import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Job } from '@/types/database';
import { useAuth } from './useAuth';
import { useCompany } from './useCompany';

export function useJobs(includeAllCompanies: boolean = false) {
  const { user } = useAuth();
  const { activeCompanyId } = useCompany();
  const queryClient = useQueryClient();

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['jobs', user?.id, includeAllCompanies ? 'all_companies' : activeCompanyId ?? 'all'],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('jobs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (!includeAllCompanies) {
        query = query.eq('company_id', activeCompanyId || '');
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as Job[];
    },
    enabled: !!user && (includeAllCompanies || !!activeCompanyId),
  });

  const createJob = useMutation({
    mutationFn: async (jobData: Partial<Job>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('jobs')
        .insert({ ...jobData, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data as Job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
    },
  });

  const updateJob = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Job>) => {
      const { data, error } = await supabase
        .from('jobs')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
    },
  });

  const deleteJob = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('jobs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
    },
  });

  return { jobs, isLoading, createJob, updateJob, deleteJob };
}

export function useJob(id: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      if (!user || !id) return null;
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as Job;
    },
    enabled: !!user && !!id,
  });
}
