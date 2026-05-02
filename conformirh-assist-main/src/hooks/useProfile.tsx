import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

export type UserProfile = {
  id: string;
  email?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  role?: 'user' | 'admin' | string | null;
  active_company_id?: string | null;
  onboarding_completed?: boolean | null;
  first_job_created?: boolean | null;
  interface_language?: string | null;
  theme_preset?: string | null;
  theme_color?: string | null;
  two_factor_enabled?: boolean | null;
  two_factor_verified_at?: string | null;
};

export function useProfile() {
  const { user } = useAuth();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const FULL_SELECT =
        'id,email,first_name,last_name,role,active_company_id,onboarding_completed,first_job_created,interface_language,theme_preset,theme_color,two_factor_enabled,two_factor_verified_at';
      const BASIC_SELECT =
        'id,email,first_name,last_name,role,active_company_id,onboarding_completed,interface_language,theme_preset,theme_color,two_factor_enabled,two_factor_verified_at';

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select(FULL_SELECT)
          .eq('id', user.id)
          .maybeSingle();
        if (error) throw error;
        return (data || null) as UserProfile | null;
      } catch (err: any) {
        const msg = String(err?.message || '').toLowerCase();
        const code = String(err?.code || '');
        const missingFirstJobCreated = code === '42703' || msg.includes('first_job_created');
        if (!missingFirstJobCreated) {
          return null;
        }

        const { data, error } = await supabase
          .from('profiles')
          .select(BASIC_SELECT)
          .eq('id', user.id)
          .maybeSingle();
        if (error) return null;
        return { ...(data || {}), first_job_created: false } as UserProfile | null;
      }
    },
    enabled: !!user,
  });

  return { profile, isLoading };
}

