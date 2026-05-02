import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type AdminLibraryTemplate = {
  id: string;
  document_type: string;
  title: string;
  description: string | null;
  updated_at: string | null;
  generated_at: string | null;
  is_system_template: boolean;
  is_archived?: boolean | null;
};

export function useAdminLibraryTemplates() {
  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['admin-library-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_templates')
        .select('id, document_type, title, description, updated_at, generated_at, is_system_template, is_archived')
        .eq('is_system_template', true)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return ((data || []) as AdminLibraryTemplate[]).filter((t) => t.is_archived !== true);
    },
  });

  return { templates, isLoading };
}

