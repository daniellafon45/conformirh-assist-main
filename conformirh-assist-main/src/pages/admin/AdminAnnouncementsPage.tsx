import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export function AdminAnnouncementsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({
    title: '',
    content: '',
    type: 'info',
    start_at: '',
    end_at: '',
    is_active: true,
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data = [] } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_announcements').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...form } as any;
      if (editingId) {
        const { error } = await supabase.from('admin_announcements').update(payload).eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('admin_announcements').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-announcements'] });
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('admin_announcements').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-announcements'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <h2 className="text-xl font-black">Annonces utilisateurs</h2>
        <Button onClick={() => { setEditingId(null); setForm({ title:'', content:'', type:'info', start_at:'', end_at:'', is_active:true }); setOpen(true); }}>+ Nouvelle annonce</Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Liste</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {data.map((a: any) => (
            <div key={a.id} className="border rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="font-semibold">{a.title}</p>
                <p className="text-xs text-slate-500">{a.type} · {a.is_active ? 'Actif' : 'Inactif'}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEditingId(a.id); setForm(a); setOpen(true); }}>Modifier</Button>
                <Button size="sm" variant="outline" onClick={() => del.mutate(a.id)}>Supprimer</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Annonce</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Titre" value={form.title} onChange={(e) => setForm((p: any) => ({ ...p, title: e.target.value }))} />
            <Input placeholder="Type (info|warning|new|urgent)" value={form.type} onChange={(e) => setForm((p: any) => ({ ...p, type: e.target.value }))} />
            <Input type="datetime-local" value={form.start_at || ''} onChange={(e) => setForm((p: any) => ({ ...p, start_at: e.target.value }))} />
            <Input type="datetime-local" value={form.end_at || ''} onChange={(e) => setForm((p: any) => ({ ...p, end_at: e.target.value }))} />
            <textarea className="w-full h-40 border rounded-md p-2" value={form.content || ''} onChange={(e) => setForm((p: any) => ({ ...p, content: e.target.value }))} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm((p: any) => ({ ...p, is_active: e.target.checked }))} />
              Actif
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button onClick={() => save.mutate()}>Publier</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

