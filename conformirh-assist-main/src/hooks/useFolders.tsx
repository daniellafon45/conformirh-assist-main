import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export interface Folder {
  id: string;
  user_id: string;
  company_id?: string;
  name: string;
  parent_id?: string;
  created_at: string;
  updated_at: string;
}

/** Ordre post-ordre : enfants d’abord, puis le nœud (pour respecter les FK éventuelles). */
export function getFolderSubtreeDeleteOrder(all: Folder[], rootId: string): string[] {
  const byParent = new Map<string | null, Folder[]>();
  for (const f of all) {
    const p = (f.parent_id ?? null) as string | null;
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p)!.push(f);
  }
  const result: string[] = [];
  function walk(id: string) {
    const kids = byParent.get(id) ?? [];
    for (const k of kids) {
      walk(k.id);
    }
    result.push(id);
  }
  walk(rootId);
  return result;
}

export function useFolders() {
  const queryClient = useQueryClient();

  const { data: folders = [], isLoading } = useQuery({
    queryKey: ['folders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('folders')
        .select('*')
        .order('name');

      if (error) throw error;
      return data as Folder[];
    },
  });

  const createFolder = useMutation({
    mutationFn: async ({ name, parent_id, company_id }: Partial<Folder>) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      const { data, error } = await supabase
        .from('folders')
        .insert({
          name,
          parent_id: parent_id || null,
          company_id: company_id || null,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data as Folder;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
    },
  });

  const deleteFolder = useMutation({
    mutationFn: async (rootId: string) => {
      const cached = queryClient.getQueryData<Folder[]>(['folders']) ?? folders;
      const order = getFolderSubtreeDeleteOrder(cached, rootId);
      for (const fid of order) {
        const { error } = await supabase.from('folders').delete().eq('id', fid);
        if (error) throw error;
      }
      return order;
    },
    onSuccess: (deletedIds) => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      if (deletedIds.length > 1) {
        toast.success(`${deletedIds.length} dossiers supprimés`);
      } else {
        toast.success('Dossier supprimé');
      }
    },
  });

  const duplicateFolder = useMutation({
    mutationFn: async (folderId: string) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      let src: Folder | undefined = queryClient.getQueryData<Folder[]>(['folders'])?.find(
        (f) => f.id === folderId
      );
      if (!src) {
        const { data, error } = await supabase.from('folders').select('*').eq('id', folderId).single();
        if (error) throw error;
        src = data as Folder;
      }

      const cached = queryClient.getQueryData<Folder[]>(['folders']) ?? folders;
      const siblings = cached.filter((f) => (f.parent_id ?? null) === (src!.parent_id ?? null));

      const taken = (n: string) => siblings.some((s) => s.name === n);
      let name = `${src!.name} (copie)`;
      let n = 2;
      while (taken(name)) {
        name = `${src!.name} (copie ${n})`;
        n += 1;
      }

      const { data, error } = await supabase
        .from('folders')
        .insert({
          name,
          parent_id: src!.parent_id ?? null,
          company_id: src!.company_id ?? null,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data as Folder;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      toast.success('Dossier dupliqué');
    },
  });

  return {
    folders,
    isLoading,
    createFolder: createFolder.mutateAsync,
    deleteFolder: deleteFolder.mutateAsync,
    duplicateFolder: duplicateFolder.mutateAsync,
  };
}
