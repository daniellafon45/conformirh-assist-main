import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

type ProfileRoleRow = { role: string | null };

export function useAdminRole() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-role', user?.id],
    queryFn: async () => {
      if (!user) return { isAdmin: false, role: null as string | null };
      const { data, error } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (error) return { isAdmin: false, role: null as string | null };
      const role = (data as ProfileRoleRow | null)?.role ?? null;
      return { isAdmin: role === 'admin', role };
    },
    enabled: !!user,
  });

  return {
    isAdmin: data?.isAdmin === true,
    role: data?.role ?? null,
    isLoading,
  };
}

