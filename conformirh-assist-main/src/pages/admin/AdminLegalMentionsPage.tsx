import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const keys = [
  { key: 'disclaimer', label: 'Clause de non-responsabilité' },
  { key: 'privacy', label: 'Politique de confidentialité' },
  { key: 'terms', label: "Conditions d'utilisation" },
  { key: 'legal_notice', label: 'Avis juridique général' },
];

export function AdminLegalMentionsPage() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ['admin-legal-content'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_legal_content').select('*').order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const save = useMutation({
    mutationFn: async ({ key, content }: { key: string; content: string }) => {
      const { error } = await supabase
        .from('admin_legal_content')
        .upsert({ section_key: key, content, updated_at: new Date().toISOString() } as any, { onConflict: 'section_key' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-legal-content'] });
      toast.success('Section enregistrée');
    },
  });

  const map = useMemo(() => {
    const m = new Map<string, any>();
    data.forEach((d: any) => m.set(d.section_key, d));
    return m;
  }, [data]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-black">Mentions légales</h2>
      {keys.map((s) => {
        const row = map.get(s.key);
        return (
          <Card key={s.key}>
            <CardHeader><CardTitle>{s.label}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <textarea
                className="w-full h-40 border rounded-md p-2"
                defaultValue={row?.content || ''}
                onBlur={(e) => save.mutate({ key: s.key, content: e.target.value })}
              />
              <Button size="sm" onClick={(e) => {
                const ta = (e.currentTarget.parentElement?.querySelector('textarea') as HTMLTextAreaElement | null);
                save.mutate({ key: s.key, content: ta?.value || '' });
              }}>Enregistrer</Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

