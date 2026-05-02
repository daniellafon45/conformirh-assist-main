import {
  createContext,
  useEffect,
  type ReactNode,
} from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Company } from '@/types/database';
import { useAuth } from '@/hooks/useAuth';
import { syncTemplatesToCompany } from '@/lib/user-sync';
import { findCompanyByProfileId } from '@/lib/company-utils';
import { ensureCompanyReferenceModelsFolder } from '@/lib/company-reference-models-folder';

type NormalizedLegalJurisdiction = 'provincial_qc' | 'federal_ca' | 'both';

const ALLOWED_LEGAL_JURISDICTION: NormalizedLegalJurisdiction[] = ['provincial_qc', 'federal_ca', 'both'];
function normalizeLegalJurisdiction(input: unknown): NormalizedLegalJurisdiction {
  if (input == null) return 'provincial_qc';
  const s = String(input).trim().toLowerCase();
  if (ALLOWED_LEGAL_JURISDICTION.includes(s as NormalizedLegalJurisdiction)) {
    return s as NormalizedLegalJurisdiction;
  }
  if (s === 'provincial' || s === 'qc' || s === 'provinciale') return 'provincial_qc';
  if (s === 'federal' || s === 'ca' || s === 'federale') return 'federal_ca';
  if (
    s === 'both_ca' ||
    s === 'both_qc' ||
    s === 'both_qc_ca' ||
    s === 'provincial_federal' ||
    s === 'federal_provincial' ||
    s === 'qc+ca' ||
    s === 'ca+qc' ||
    s.includes('both')
  ) {
    return 'both';
  }
  return 'provincial_qc';
}

function getJurisdictionCandidates(input: unknown): string[] {
  const normalized = normalizeLegalJurisdiction(input);
  const map: Record<NormalizedLegalJurisdiction, string[]> = {
    provincial_qc: ['provincial_qc', 'provincial', 'qc'],
    federal_ca: ['federal_ca', 'federal', 'ca'],
    both: ['both', 'provincial_qc', 'federal_ca', 'provincial', 'federal'],
  };
  return map[normalized];
}

function useCompanyValue() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: profileActiveCompanyId,
    isFetched: profileActiveFetched,
  } = useQuery({
    queryKey: ['profile-active-company', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('active_company_id')
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      return (data as any)?.active_company_id ?? null;
    },
    enabled: !!user,
  });

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['companies', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as Company[];
    },
    enabled: !!user,
  });

  /** Si le profil n'a pas d'entreprise active mais que des entreprises existent, on persiste la première. */
  useEffect(() => {
    if (!user?.id || !profileActiveFetched || isLoading) return;
    if (profileActiveCompanyId != null) return;
    if (companies.length === 0) return;
    const firstId = companies[0].id;
    let cancelled = false;
    (async () => {
      const { error } = await supabase
        .from('profiles')
        .update({ active_company_id: firstId })
        .eq('id', user.id);
      if (!cancelled && !error) {
        queryClient.invalidateQueries({ queryKey: ['profile-active-company'] });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, profileActiveFetched, profileActiveCompanyId, isLoading, companies, queryClient]);

  const company = companies[0] ?? null;
  const activeCompany =
    findCompanyByProfileId(companies, profileActiveCompanyId) ?? company ?? null;
  /** Toujours refléter l’id persisté dans le profil si présent (évite un retour visuel sur la 1ʳᵉ entreprise). */
  const activeCompanyId =
    profileActiveCompanyId != null && profileActiveCompanyId !== ''
      ? (findCompanyByProfileId(companies, profileActiveCompanyId)?.id ?? profileActiveCompanyId)
      : (activeCompany?.id ?? null);

  const createCompany = useMutation({
    mutationFn: async (companyData: Partial<Company>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('companies')
        .insert({ ...companyData, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      const created = data as Company;
      if (created?.id) {
        await ensureCompanyReferenceModelsFolder(supabase, user.id, created.id);
      }
      return created;
    },
    onSuccess: async (created) => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      if (user?.id && created?.id) {
        await supabase
          .from('profiles')
          .update({ active_company_id: created.id })
          .eq('id', user.id);
        queryClient.invalidateQueries({ queryKey: ['profile-active-company'] });
      }
    },
  });

  const updateCompany = useMutation({
    mutationFn: async (companyData: Partial<Company>) => {
      if (!user) throw new Error('Not authenticated');
      const target = activeCompany ?? company;
      if (!target?.id) throw new Error("Aucune entreprise sélectionnée");
      const { data, error } = await supabase
        .from('companies')
        .update({ ...companyData, updated_at: new Date().toISOString() })
        .eq('id', target.id)
        .eq('user_id', user.id)
        .select()
        .single();
      if (error) throw error;
      return data as Company;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['companies'] }),
  });

  const deleteCompany = useMutation({
    mutationFn: async (companyId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('companies')
        .delete()
        .eq('id', companyId)
        .eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['profile-active-company'] });
    },
  });

  const findOrCreateCompanyByName = useMutation({
    mutationFn: async ({
      name,
      defaults,
    }: {
      name: string;
      defaults?: Partial<Company>;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const normalized = (name || '').trim();
      if (!normalized) throw new Error("Nom d'entreprise requis");

      const existing = companies.find(
        (c) => (c.name || '').trim().toLowerCase() === normalized.toLowerCase()
      );
      if (existing) {
        await supabase
          .from('profiles')
          .update({ active_company_id: existing.id })
          .eq('id', user.id);
        return existing;
      }

      const basePayload = {
        user_id: user.id,
        name: normalized,
        sector: defaults?.sector || company?.sector || 'Autre',
        province: defaults?.province || company?.province || 'Québec',
        company_size: (defaults?.company_size || company?.company_size || '1-5') as any,
        address: defaults?.address ?? company?.address ?? null,
        has_union: defaults?.has_union ?? company?.has_union ?? false,
        has_collective_agreement: defaults?.has_collective_agreement ?? company?.has_collective_agreement ?? false,
        multi_province: defaults?.multi_province ?? company?.multi_province ?? false,
        prp_responsible_name: defaults?.prp_responsible_name ?? company?.prp_responsible_name ?? null,
        prp_responsible_title: defaults?.prp_responsible_title ?? company?.prp_responsible_title ?? null,
        prp_responsible_email: defaults?.prp_responsible_email ?? company?.prp_responsible_email ?? null,
        prp_is_delegate: defaults?.prp_is_delegate ?? company?.prp_is_delegate ?? false,
        hr_contact_name: defaults?.hr_contact_name ?? company?.hr_contact_name ?? null,
        hr_contact_title: defaults?.hr_contact_title ?? company?.hr_contact_title ?? null,
        hr_contact_email: defaults?.hr_contact_email ?? company?.hr_contact_email ?? null,
        website_url: defaults?.website_url ?? company?.website_url ?? null,
        company_neq: defaults?.company_neq ?? company?.company_neq ?? null,
        company_tvq: defaults?.company_tvq ?? company?.company_tvq ?? null,
        company_tps: defaults?.company_tps ?? company?.company_tps ?? null,
      };

      const jurisdictionCandidates = getJurisdictionCandidates(
        defaults?.legal_jurisdiction ?? company?.legal_jurisdiction ?? 'provincial_qc'
      );

      let lastError: any = null;
      for (const candidate of jurisdictionCandidates) {
        const { data, error } = await supabase
          .from('companies')
          .insert({
            ...basePayload,
            legal_jurisdiction: candidate as any,
          })
          .select()
          .single();
        if (!error && data) {
          const created = data as Company;
          await supabase
            .from('profiles')
            .update({ active_company_id: created.id })
            .eq('id', user.id);
          await ensureCompanyReferenceModelsFolder(supabase, user.id, created.id);
          return created;
        }
        lastError = error;

        const msg = String(error?.message || '');
        if (msg.includes('companies_user_id_key')) {
          throw new Error(
            "Contrainte DB détectée: companies_user_id_key. Activez la migration multi-entreprises pour autoriser plusieurs entreprises par utilisateur."
          );
        }
        if (!msg.includes('companies_legal_jurisdiction_check')) {
          throw error;
        }
      }

      throw lastError || new Error("Impossible de créer l'entreprise");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['profile-active-company'] });
    },
  });

  const setActiveCompany = useMutation({
    mutationFn: async (companyId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('profiles')
        .update({ active_company_id: companyId })
        .eq('id', user.id);
      if (error) throw error;
    },
    onMutate: async (companyId: string) => {
      if (!user?.id) return undefined;
      const key = ['profile-active-company', user.id] as const;
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<string | null>(key);
      queryClient.setQueryData(key, companyId);
      return { previous };
    },
    onError: (_err, _companyId, context) => {
      if (!user?.id) return;
      const key = ['profile-active-company', user.id] as const;
      if (context?.previous !== undefined) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSuccess: (_data, companyId) => {
      if (user?.id && companyId) {
        localStorage.setItem(`conformirh_active_company_${user.id}`, companyId);
        const key = ['profile-active-company', user.id] as const;
        // Valeur confirmée côté serveur : figer le cache (un refetch tout de suite peut encore renvoyer l’ancien active_company_id).
        queryClient.setQueryData(key, companyId);
        queryClient.invalidateQueries({ queryKey: key, refetchType: 'none' });
      }
      if (user?.id) {
        queryClient.invalidateQueries({ queryKey: ['user-profile', user.id] });
        queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      }
      queryClient.invalidateQueries({ queryKey: ['compliance-score'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['ai-preferences'] });
      queryClient.invalidateQueries({ queryKey: ['reference-documents'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['user-library-templates'] });
    },
  });

  const createCompanyAndInitialize = useMutation({
    mutationFn: async (companyData: Partial<Company> & { name: string }) => {
      if (!user) throw new Error('Not authenticated');
      let created: Company;
      try {
        created = await createCompany.mutateAsync(companyData);
      } catch (e: any) {
        const msg = String(e?.message || '');
        if (msg.includes('companies_user_id_key')) {
          throw new Error(
            "Contrainte DB détectée: companies_user_id_key. Activez la migration multi-entreprises pour autoriser plusieurs entreprises par utilisateur."
          );
        }
        throw e;
      }

      await supabase.from('user_ai_preferences').upsert(
        {
          user_id: user.id,
          company_id: created.id,
          tone: 'professionnel_humain',
          detail_level: 'equilibre',
          language: 'fr_qc',
          use_vouvoiement: true,
          default_header_left: created.name,
          default_header_center: '',
          default_header_right: '{{document_type}}',
          default_footer_left: 'ConformiRH — {{date}}',
          default_footer_center: '{{page_number}}',
          default_footer_right: '⚠️ À réviser par un professionnel',
          header_separator: 'thick',
          footer_separator: 'thin',
          updated_at: new Date().toISOString(),
        } as any,
        { onConflict: 'user_id,company_id' }
      );

      await supabase.from('library_company_folders').upsert(
        {
          user_id: user.id,
          company_id: created.id,
          folder_name: created.name,
        } as any,
        { onConflict: 'user_id,company_id' }
      );

      await syncTemplatesToCompany(user.id, created.id);

      await supabase
        .from('profiles')
        .update({ active_company_id: created.id })
        .eq('id', user.id);

      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['profile-active-company'] });
      queryClient.invalidateQueries({ queryKey: ['ai-preferences'] });
      queryClient.invalidateQueries({ queryKey: ['reference-documents'] });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      queryClient.invalidateQueries({ queryKey: ['user-library-templates'] });
    },
  });

  return {
    company,
    companies,
    activeCompany,
    activeCompanyId,
    isLoading,
    createCompany,
    createCompanyAndInitialize,
    updateCompany,
    deleteCompany,
    findOrCreateCompanyByName,
    setActiveCompany,
  };
}

export type CompanyContextValue = ReturnType<typeof useCompanyValue>;

export const CompanyContext = createContext<CompanyContextValue | null>(null);

export function CompanyProvider({ children }: { children: ReactNode }) {
  const value = useCompanyValue();
  return (
    <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
  );
}
