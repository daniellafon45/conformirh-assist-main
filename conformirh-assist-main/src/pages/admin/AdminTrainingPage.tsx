import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { extractTextFromFile } from '@/lib/file-parser';
import { toast } from 'sonner';

export function AdminTrainingPage() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [instructions, setInstructions] = useState('');

  const { data: docs = [] } = useQuery({
    queryKey: ['admin-training-docs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_training_documents').select('*').order('uploaded_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const { data: settings } = useQuery({
    queryKey: ['admin-settings-training'],
    queryFn: async () => {
      const { data } = await supabase.from('admin_settings').select('*').eq('key', 'global_training_instructions').maybeSingle();
      return data as any;
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) {
        const path = `admin/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const up = await supabase.storage.from('admin-training-docs').upload(path, file, { upsert: true });
        if (up.error) throw up.error;
        const extracted = await extractTextFromFile(file).catch(() => '');
        const { error } = await supabase.from('admin_training_documents').insert({
          file_name: file.name,
          file_path: path,
          document_type: 'Référence',
          extracted_text: extracted,
          is_active: true,
        } as any);
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      toast.success('Documents d’entraînement importés');
      await qc.invalidateQueries({ queryKey: ['admin-training-docs'] });
    },
    onError: (e: any) => toast.error(e.message || 'Erreur upload'),
  });

  const saveInstructions = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('admin_settings').upsert(
        { key: 'global_training_instructions', value: instructions, updated_at: new Date().toISOString() } as any,
        { onConflict: 'key' }
      );
      if (error) throw error;
    },
    onSuccess: () => toast.success('Instructions enregistrées'),
  });

  const toggleDoc = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from('admin_training_documents').update({ is_active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-training-docs'] }),
  });

  const deleteDoc = useMutation({
    mutationFn: async ({ id, file_path }: { id: string; file_path: string }) => {
      await supabase.storage.from('admin-training-docs').remove([file_path]);
      const { error } = await supabase.from('admin_training_documents').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-training-docs'] }),
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Documents de référence globaux</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Input ref={fileRef} type="file" multiple accept=".pdf,.doc,.docx,.txt" />
          <Button
            onClick={() => {
              const files = Array.from(fileRef.current?.files || []);
              if (!files.length) return toast.error('Choisir au moins un fichier');
              uploadMutation.mutate(files);
            }}
          >
            Importer les fichiers
          </Button>

          <div className="space-y-2">
            {docs.map((d: any) => (
              <div key={d.id} className="border rounded-lg p-3 flex items-center justify-between">
                <div>
                  <p className="font-medium">{d.file_name}</p>
                  <p className="text-xs text-slate-500">{d.document_type || 'Référence'} · {d.is_active ? 'Actif' : 'Inactif'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => toggleDoc.mutate({ id: d.id, is_active: !d.is_active })}>
                    {d.is_active ? 'Désactiver' : 'Activer'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => deleteDoc.mutate({ id: d.id, file_path: d.file_path })}>Supprimer</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Instructions d'entraînement globales</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <textarea
            className="w-full h-48 border rounded-md p-2"
            value={instructions || settings?.value || ''}
            onChange={(e) => setInstructions(e.target.value)}
          />
          <Button onClick={() => saveInstructions.mutate()}>Enregistrer les instructions</Button>
        </CardContent>
      </Card>
    </div>
  );
}

