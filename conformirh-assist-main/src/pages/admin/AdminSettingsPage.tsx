import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState, useEffect } from 'react';

export function AdminSettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-settings-main'],
    queryFn: async () => {
      const { data } = await supabase.from('admin_settings').select('*').in('key', ['admin_email', 'global_training_instructions']);
      return data || [];
    },
  });

  const [adminEmail, setAdminEmail] = useState('');
  useEffect(() => {
    const row = (data || []).find((x: any) => x.key === 'admin_email');
    setAdminEmail(row?.value || '');
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('admin_settings')
        .upsert({ key: 'admin_email', value: adminEmail, updated_at: new Date().toISOString() } as any, { onConflict: 'key' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-settings-main'] }),
  });

  return (
    <Card>
      <CardHeader><CardTitle>Paramètres admin</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Input value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Email admin principal" />
        <Button onClick={() => save.mutate()}>Enregistrer</Button>
      </CardContent>
    </Card>
  );
}

