import { useQuery } from '@tanstack/react-query';
import { useAuth } from './useAuth';
import { fetchLibraryTemplates, type LibraryTemplate } from '@/lib/library-templates';

export type UserLibraryTemplate = LibraryTemplate & {
  user_id?: string;
  generated_at?: string | null;
  is_system_template?: boolean;
  is_archived?: boolean | null;
};

/** Modèles utilisateur (copies bibliothèque), hors modèles système globaux et hors archivés. */
export function useUserLibraryTemplates() {
  const { user } = useAuth();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['user-library-templates', user?.id],
    queryFn: async () => {
      const { data } = await fetchLibraryTemplates(user!.id);
      return data;
    },
    enabled: !!user,
  });

  return { templates, isLoading };
}
