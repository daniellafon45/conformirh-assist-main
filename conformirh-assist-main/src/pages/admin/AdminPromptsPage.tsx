import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export function AdminPromptsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [isActive, setIsActive] = useState(true);

  const { data = [] } = useQuery({
    queryKey: ['admin-prompts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_system_prompts').select('*').order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = { name, content, is_active: isActive } as any;
      if (editing) {
        const { error } = await supabase.from('admin_system_prompts').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('admin_system_prompts').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-prompts'] });
    },
  });

  const delMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('admin_system_prompts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-prompts'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <h2 className="text-xl font-black">Prompts système</h2>
        <Button onClick={() => { setEditing(null); setName(''); setContent(''); setIsActive(true); setOpen(true); }}>+ Nouveau prompt</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Liste des prompts</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {data.map((p: any) => (
            <div key={p.id} className="border rounded-lg p-3 flex justify-between gap-3">
              <div>
                <p className="font-semibold">{p.name}</p>
                <p className="text-xs text-slate-500">{p.is_active ? 'Actif' : 'Inactif'}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEditing(p); setName(p.name || ''); setContent(p.content || ''); setIsActive(!!p.is_active); setOpen(true); }}>Modifier</Button>
                <Button size="sm" variant="outline" onClick={() => delMutation.mutate(p.id)}>Supprimer</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Modifier' : 'Nouveau'} prompt</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Nom" value={name} onChange={(e) => setName(e.target.value)} />
            <textarea className="w-full h-56 border rounded-md p-2" value={content} onChange={(e) => setContent(e.target.value)} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Actif
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button onClick={() => saveMutation.mutate()}>Enregistrer</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

