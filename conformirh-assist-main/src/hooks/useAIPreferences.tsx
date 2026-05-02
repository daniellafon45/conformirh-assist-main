import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { UserAIPreferences, UserReferenceDocument, UserCustomClause } from '@/types/database';

/**
 * Hook for AI preferences, reference docs and custom clauses.
 * Pass `companyId` to scope preferences and reference docs to a specific company.
 * Omit it (or pass null/undefined) for the global (user-level) settings.
 */
export function useAIPreferences(companyId?: string | null) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: preferences, isLoading: prefsLoading } = useQuery({
    queryKey: ['ai-preferences', user?.id, companyId ?? 'global'],
    queryFn: async () => {
      if (!user) return null;
      let query = supabase
        .from('user_ai_preferences')
        .select('*')
        .eq('user_id', user.id);

      if (companyId) {
        query = query.eq('company_id', companyId);
      } else {
        query = query.is('company_id', null);
      }

      const { data, error } = await query.maybeSingle();
      if (error && error.code !== 'PGRST116') throw error;

      if (!data) {
        return {
          id: '',
          user_id: user.id,
          company_id: companyId ?? null,
          tone: 'professionnel',
          detail_level: 'equilibre',
          language: 'fr_qc',
          use_vouvoiement: true,
          custom_instructions: '',
          company_website: '',
          company_phone: '',
          company_tagline: '',
          company_extra_info: '',
          custom_api_key: '',
          generation_count: 0,
          updated_at: new Date().toISOString(),
          theme_color: 'blue',
          default_header_left: '{{company_name}}',
          default_header_center: '',
          default_header_right: '{{document_type}}',
          default_footer_left: 'ConformiRH — {{date}}',
          default_footer_center: '{{page_number}}',
          default_footer_right: '⚠️ À réviser par un professionnel',
          header_separator: 'thick',
          footer_separator: 'thin'
        } as UserAIPreferences;
      }
      return data as UserAIPreferences;
    },
    enabled: !!user,
  });

  const { data: refDocs = [], isLoading: docsLoading } = useQuery({
    queryKey: ['reference-documents', user?.id, companyId ?? 'global'],
    queryFn: async () => {
      if (!user) return [];

      if (companyId) {
        // Return global docs + company-specific docs (for AI generation context)
        const { data, error } = await supabase
          .from('user_reference_documents')
          .select('*')
          .eq('user_id', user.id)
          .or(`company_id.eq.${companyId},company_id.is.null`)
          .order('uploaded_at', { ascending: false });
        if (error) throw error;
        return data as UserReferenceDocument[];
      } else {
        // Global view: show only docs without a company_id
        const { data, error } = await supabase
          .from('user_reference_documents')
          .select('*')
          .eq('user_id', user.id)
          .is('company_id', null)
          .order('uploaded_at', { ascending: false });
        if (error) throw error;
        return data as UserReferenceDocument[];
      }
    },
    enabled: !!user,
  });

  const { data: clauses = [], isLoading: clausesLoading } = useQuery({
    queryKey: ['custom-clauses', user?.id, companyId ?? 'global'],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('user_custom_clauses')
        .select('*')
        .eq('user_id', user.id);
      if (companyId) {
        query = query.eq('company_id', companyId);
      } else {
        query = query.is('company_id', null);
      }
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return data as UserCustomClause[];
    },
    enabled: !!user,
  });

  const updatePreferences = useMutation({
    mutationFn: async (updates: Partial<UserAIPreferences>) => {
      if (!user) throw new Error('Not authenticated');

      let checkQuery = supabase
        .from('user_ai_preferences')
        .select('id')
        .eq('user_id', user.id);

      if (companyId) {
        checkQuery = checkQuery.eq('company_id', companyId);
      } else {
        checkQuery = checkQuery.is('company_id', null);
      }

      const { data: existing } = await checkQuery.maybeSingle();

      if (existing) {
        let updateQuery = supabase
          .from('user_ai_preferences')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('user_id', user.id);

        if (companyId) {
          updateQuery = updateQuery.eq('company_id', companyId);
        } else {
          updateQuery = updateQuery.is('company_id', null);
        }

        const { data, error } = await updateQuery.select().single();
        if (error) throw error;
        return data as UserAIPreferences;
      } else {
        const { data, error } = await supabase
          .from('user_ai_preferences')
          .insert({ ...updates, user_id: user.id, company_id: companyId ?? null })
          .select()
          .single();
        if (error) throw error;
        return data as UserAIPreferences;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ai-preferences'] }),
  });

  const addReferenceDocument = useMutation({
    mutationFn: async (doc: Omit<UserReferenceDocument, 'id' | 'uploaded_at'>) => {
      const { data, error } = await supabase
        .from('user_reference_documents')
        .insert(doc)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reference-documents'] }),
  });

  const updateReferenceDocument = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<UserReferenceDocument>) => {
      const { data, error } = await supabase
        .from('user_reference_documents')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reference-documents'] }),
  });

  const deleteReferenceDocument = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('user_reference_documents').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reference-documents'] }),
  });

  const addClause = useMutation({
    mutationFn: async (clause: Omit<UserCustomClause, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('user_custom_clauses')
        .insert({ ...(clause as any), company_id: companyId ?? null })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom-clauses'] }),
  });

  const updateClause = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<UserCustomClause>) => {
      const { data, error } = await supabase
        .from('user_custom_clauses')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom-clauses'] }),
  });

  const deleteClause = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('user_custom_clauses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom-clauses'] }),
  });

  return {
    preferences,
    refDocs,
    clauses,
    isLoading: prefsLoading || docsLoading || clausesLoading,
    prefsLoading,
    updatePreferences,
    addReferenceDocument,
    updateReferenceDocument,
    deleteReferenceDocument,
    addClause,
    updateClause,
    deleteClause
  };
}
