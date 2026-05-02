import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { AdminLegalWatchRow, LegalWatchStatus } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function statusBadgeClass(status: string | null | undefined): string {
  const s = (status || 'pending').toLowerCase();
  if (s === 'applied') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (s === 'ignored') return 'bg-slate-100 text-slate-600 border-slate-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

function statusLabel(status: string | null | undefined): string {
  const s = (status || 'pending').toLowerCase();
  if (s === 'applied') return 'Appliqué';
  if (s === 'ignored') return 'Ignoré';
  return 'En attente';
}

export function AdminLegalWatchPage() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<AdminLegalWatchRow | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [suggestedPrompt, setSuggestedPrompt] = useState('');

  const {
    data = [],
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-legal-watch'],
    queryFn: async (): Promise<AdminLegalWatchRow[]> => {
      const { data: rows, error: qErr } = await supabase
        .from('admin_legal_watch')
        .select('*')
        .order('detected_at', { ascending: false });
      if (qErr) throw qErr;
      return (rows || []) as AdminLegalWatchRow[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const t = title.trim();
      if (!t) throw new Error('Le titre est obligatoire.');
      const { error: insErr } = await supabase.from('admin_legal_watch').insert({
        title: t,
        summary: summary.trim() || null,
        suggested_prompt: suggestedPrompt.trim() || null,
        status: 'pending' satisfies LegalWatchStatus,
      });
      if (insErr) throw insErr;
    },
    onSuccess: () => {
      toast.success('Alerte créée');
      setCreateOpen(false);
      setTitle('');
      setSummary('');
      setSuggestedPrompt('');
      qc.invalidateQueries({ queryKey: ['admin-legal-watch'] });
    },
    onError: (e: Error) => {
      toast.error(e.message || 'Impossible de créer l’alerte');
    },
  });

  const markMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error: upErr } = await supabase.from('admin_legal_watch').update({ status }).eq('id', id);
      if (upErr) throw upErr;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['admin-legal-watch'] });
      if (v.status === 'ignored') toast.success('Alerte ignorée');
    },
    onError: (e: Error) => {
      toast.error(e.message || 'Mise à jour impossible');
    },
  });

  const applyMutation = useMutation({
    mutationFn: async (item: AdminLegalWatchRow) => {
      const content = (item.suggested_prompt || item.summary || '').trim();
      if (!content) {
        throw new Error('Ajoutez un résumé ou un prompt suggéré avant d’appliquer.');
      }
      const { error: insErr } = await supabase.from('admin_system_prompts').insert({
        name: item.title.slice(0, 200),
        content,
        is_active: true,
      });
      if (insErr) throw insErr;
      const { error: upErr } = await supabase.from('admin_legal_watch').update({ status: 'applied' }).eq('id', item.id);
      if (upErr) throw upErr;
    },
    onSuccess: () => {
      toast.success('Prompt ajouté aux prompts système');
      qc.invalidateQueries({ queryKey: ['admin-legal-watch'] });
      qc.invalidateQueries({ queryKey: ['admin-prompts'] });
    },
    onError: (e: Error) => {
      toast.error(e.message || 'Impossible d’appliquer le prompt');
    },
  });

  const canApply = (item: AdminLegalWatchRow) =>
    Boolean((item.suggested_prompt || item.summary || '').trim()) && item.status !== 'applied';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900">Veille légale</h2>
          <p className="text-sm text-slate-500 mt-1">
            Alertes et suggestions de prompts liés aux évolutions légales (Québec / Canada).
          </p>
        </div>
        <Button
          className="shrink-0"
          onClick={() => {
            setTitle('');
            setSummary('');
            setSuggestedPrompt('');
            setCreateOpen(true);
          }}
        >
          <Icon name="add" className="h-4 w-4 mr-2" />
          Nouvelle alerte
        </Button>
      </div>

      {isPending && (
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
          <Icon name="loader2" className="h-10 w-10 animate-spin text-primary mb-3" />
          <p className="text-sm text-slate-600">Chargement des alertes…</p>
        </div>
      )}

      {isError && !isPending && (
        <Card className="border-red-200 bg-red-50/40">
          <CardContent className="pt-6 space-y-3">
            <p className="text-sm font-semibold text-red-900">Impossible de charger la veille légale</p>
            <p className="text-xs text-red-800/90">{error instanceof Error ? error.message : String(error)}</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}

      {!isPending && !isError && data.length === 0 && (
        <Card className="border-dashed border-2 border-slate-200 bg-white">
          <CardContent className="py-16 text-center space-y-3">
            <Icon name="gavel" className="h-12 w-12 text-slate-300 mx-auto" />
            <p className="text-slate-700 font-medium">Aucune alerte pour l’instant</p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Créez une alerte manuelle (titre, résumé, prompt suggéré) ou importez des données via les migrations de
              démonstration.
            </p>
            <Button onClick={() => setCreateOpen(true)}>Nouvelle alerte</Button>
          </CardContent>
        </Card>
      )}

      {!isPending && !isError && data.length > 0 && (
        <div className="space-y-4">
          {data.map((item) => {
            const applying = applyMutation.isPending && applyMutation.variables?.id === item.id;
            const marking = markMutation.isPending && markMutation.variables?.id === item.id;
            const busy = applying || marking;
            const detected = item.detected_at
              ? new Date(item.detected_at).toLocaleString('fr-CA', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
              : '—';

            return (
              <Card key={item.id} className="overflow-hidden border-slate-200 shadow-sm">
                <CardHeader className="pb-2 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="text-base font-bold text-slate-900 pr-2">{item.title}</CardTitle>
                    <Badge variant="outline" className={cn('shrink-0 font-semibold', statusBadgeClass(item.status))}>
                      {statusLabel(item.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">Détecté le {detected}</p>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  {item.summary ? (
                    <p className="text-sm text-slate-700 line-clamp-3">{item.summary}</p>
                  ) : (
                    <p className="text-sm text-slate-400 italic">Aucun résumé</p>
                  )}
                  {item.suggested_prompt && (
                    <div>
                      <button
                        type="button"
                        className="text-xs font-bold text-primary hover:underline"
                        onClick={() => setDetailItem(item)}
                      >
                        Voir le prompt suggéré
                      </button>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      disabled={!canApply(item) || busy || item.status === 'applied'}
                      onClick={() => applyMutation.mutate(item)}
                    >
                      {applying ? (
                        <>
                          <Icon name="loader2" className="h-3.5 w-3.5 mr-1 animate-spin" />
                          Application…
                        </>
                      ) : (
                        'Appliquer ce prompt'
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || item.status === 'ignored' || item.status === 'applied'}
                      onClick={() => markMutation.mutate({ id: item.id, status: 'ignored' })}
                    >
                      {marking && markMutation.variables?.status === 'ignored' ? (
                        <>
                          <Icon name="loader2" className="h-3.5 w-3.5 mr-1 animate-spin" />
                          …
                        </>
                      ) : (
                        'Ignorer'
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nouvelle alerte</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="lw-title">Titre</Label>
              <Input
                id="lw-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Mise à jour Loi 25 — art. 3.1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lw-summary">Résumé</Label>
              <Textarea
                id="lw-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Contexte et impact pour les employeurs québécois…"
                rows={4}
                className="resize-y min-h-[100px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lw-prompt">Prompt suggéré (optionnel)</Label>
              <Textarea
                id="lw-prompt"
                value={suggestedPrompt}
                onChange={(e) => setSuggestedPrompt(e.target.value)}
                placeholder="Texte à insérer comme nouveau prompt système si vous appliquez l’alerte…"
                rows={5}
                className="resize-y min-h-[120px] font-mono text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !title.trim()}
            >
              {createMutation.isPending ? (
                <>
                  <Icon name="loader2" className="h-4 w-4 mr-2 animate-spin" />
                  Enregistrement…
                </>
              ) : (
                'Créer'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!detailItem} onOpenChange={(o) => !o && setDetailItem(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{detailItem?.title}</DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 min-h-0 space-y-3">
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{detailItem?.suggested_prompt}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailItem(null)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
