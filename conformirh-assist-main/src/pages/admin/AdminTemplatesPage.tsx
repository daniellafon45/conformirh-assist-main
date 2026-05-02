import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

type AdminTemplate = {
  id: string;
  title: string;
  document_type: string;
  description: string | null;
  is_mandatory: boolean | null;
  law_reference: string | null;
  law_note: string | null;
  content_markdown: string | null;
  is_archived: boolean | null;
  updated_at: string | null;
};

export function AdminTemplatesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTemplate | null>(null);
  const [form, setForm] = useState({
    title: '',
    document_type: '',
    description: '',
    is_mandatory: false,
    law_reference: '',
    law_note: '',
    content_markdown: '',
  });

  const { data = [], isLoading } = useQuery({
    queryKey: ['admin-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_templates')
        .select('id,title,document_type,description,is_mandatory,law_reference,law_note,content_markdown,is_archived,updated_at')
        .eq('is_system_template', true)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data || []) as AdminTemplate[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title,
        document_type: form.document_type,
        description: form.description || null,
        is_mandatory: form.is_mandatory,
        law_reference: form.law_reference || null,
        law_note: form.law_note || null,
        content_markdown: form.content_markdown || '',
        is_system_template: true,
        is_archived: false,
      } as any;
      if (editing) {
        const { error } = await supabase.from('document_templates').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('document_templates').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      setOpen(false);
      setEditing(null);
      toast.success('Modèle sauvegardé');
      await qc.invalidateQueries({ queryKey: ['admin-templates'] });
    },
    onError: (e: any) => toast.error(e.message || 'Erreur de sauvegarde'),
  });

  const archiveMutation = useMutation({
    mutationFn: async ({ id, is_archived }: { id: string; is_archived: boolean }) => {
      const { error } = await supabase.from('document_templates').update({ is_archived }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-templates'] }),
  });

  const totals = useMemo(() => ({ total: data.length, active: data.filter((d) => !d.is_archived).length }), [data]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black">Modèles de documents ({totals.total})</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => toast.info('Regénération IA globale: à brancher avec Claude')}>
            Regénérer tous les modèles avec l'IA
          </Button>
          <Button onClick={() => { setEditing(null); setForm({ title:'', document_type:'', description:'', is_mandatory:false, law_reference:'', law_note:'', content_markdown:'' }); setOpen(true); }}>
            + Ajouter un modèle
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Liste des modèles système (actifs: {totals.active})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {isLoading ? <p>Chargement…</p> : data.map((m) => (
            <div key={m.id} className="border rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">{m.title}</p>
                <p className="text-xs text-slate-500">{m.document_type} {m.is_mandatory ? '• Obligatoire' : ''} {m.is_archived ? '• Archivé' : ''}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => {
                  setEditing(m);
                  setForm({
                    title: m.title || '',
                    document_type: m.document_type || '',
                    description: m.description || '',
                    is_mandatory: !!m.is_mandatory,
                    law_reference: m.law_reference || '',
                    law_note: m.law_note || '',
                    content_markdown: m.content_markdown || '',
                  });
                  setOpen(true);
                }}>Modifier</Button>
                <Button size="sm" variant="outline" onClick={() => toast.info('Regénération IA individuelle: à brancher avec Claude')}>
                  Regénérer
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => archiveMutation.mutate({ id: m.id, is_archived: !m.is_archived })}
                >
                  {m.is_archived ? 'Restaurer' : 'Archiver'}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{editing ? 'Modifier modèle' : 'Ajouter un modèle'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Nom du modèle</Label>
              <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div>
              <Label>Type de document</Label>
              <Input value={form.document_type} onChange={(e) => setForm((p) => ({ ...p, document_type: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <Label>Description</Label>
              <Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <Label>Référence légale</Label>
              <Input value={form.law_reference} onChange={(e) => setForm((p) => ({ ...p, law_reference: e.target.value }))} />
            </div>
            <div>
              <Label>Note légale</Label>
              <Input value={form.law_note} onChange={(e) => setForm((p) => ({ ...p, law_note: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <Label>Contenu Markdown</Label>
              <textarea
                className="w-full h-64 border rounded-md p-2 text-sm"
                value={form.content_markdown}
                onChange={(e) => setForm((p) => ({ ...p, content_markdown: e.target.value }))}
              />
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={form.is_mandatory}
                onChange={(e) => setForm((p) => ({ ...p, is_mandatory: e.target.checked }))}
              />
              Obligatoire
            </label>
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

