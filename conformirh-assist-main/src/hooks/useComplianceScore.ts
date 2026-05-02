import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { fetchComplianceScore } from '@/lib/compliance-score';

export function useComplianceScore() {
  const { user } = useAuth();
  const { activeCompany } = useCompany();

  return useQuery({
    queryKey: ['compliance-score', user?.id, activeCompany?.id, activeCompany?.company_size, activeCompany?.legal_jurisdiction],
    queryFn: () =>
      fetchComplianceScore(user!.id, activeCompany!.id, activeCompany ?? null),
    enabled: !!user?.id && !!activeCompany?.id,
    staleTime: 30_000,
  });
}
