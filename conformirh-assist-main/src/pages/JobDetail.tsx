import { Icon } from '@/components/ui/icon';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useJob } from '@/hooks/useJobs';
import { useDocuments } from '@/hooks/useDocuments';
import { useCompany } from '@/hooks/useCompany';
import { runFullDocumentGeneration } from '@/lib/document-generation-pipeline';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { getDocumentTypeInfo } from '@/lib/document-types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import type { JobDocument, UserReferenceDocument } from '@/types/database';

function openExportUrl(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

async function signedRefDownloadUrl(filePath: string) {
  const { data, error } = await supabase.storage.from('user-references').createSignedUrl(filePath, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

const statusConfig: Record<string, { label: string; icon: string; className: string }> = {
  pending: { label: 'En attente', icon: 'schedule', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  researching: { label: 'Recherche…', icon: 'search', className: 'bg-violet-50 text-violet-700 border-violet-100 animate-pulse' },
  generating: { label: 'Génération…', icon: 'sync', className: 'bg-blue-50 text-blue-600 border-blue-100 animate-pulse' },
  converting: { label: 'Mise en forme…', icon: 'article', className: 'bg-cyan-50 text-cyan-700 border-cyan-100 animate-pulse' },
  exporting_pdf: { label: 'PDF…', icon: 'picture_as_pdf', className: 'bg-rose-50 text-rose-700 border-rose-100 animate-pulse' },
  exporting_docx: { label: 'Word…', icon: 'description', className: 'bg-indigo-50 text-indigo-700 border-indigo-100 animate-pulse' },
  complete: { label: 'Prêt', icon: 'check_circle', className: 'bg-green-50 text-green-700 border-green-200' },
  error: { label: 'Erreur', icon: 'error_outline', className: 'bg-red-50 text-red-700 border-red-200' },
};

const contractLabels: Record<string, string> = {
  temps_plein: 'Temps plein',
  temps_partiel: 'Temps partiel',
  contractuel: 'Contractuel',
  saisonnier: 'Saisonnier',
  stage: 'Stage',
};

const locationLabels: Record<string, string> = {
  presentiel: 'Présentiel',
  teletravail: 'Télétravail',
  hybride: 'Hybride',
};

const freqLabels: Record<string, string> = {
  horaire: '/h',
  hebdomadaire: '/sem',
  annuel: '/an',
};

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: job, isLoading: jobLoading } = useJob(id);
  const { documents, isLoading: docsLoading, updateDocument } = useDocuments(id);
  const { activeCompany: company } = useCompany();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);

  const { data: jobRefDocs = [] } = useQuery({
    queryKey: ['job-reference-documents', id, user?.id],
    queryFn: async () => {
      if (!user?.id || !id) return [];
      const { data, error } = await supabase
        .from('user_reference_documents')
        .select('*')
        .eq('user_id', user.id)
        .eq('job_id', id)
        .order('uploaded_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as UserReferenceDocument[];
    },
    enabled: !!user?.id && !!id,
  });

  useEffect(() => {
    if (!id || !user) return;
    const channel = supabase
      .channel(`job_docs_${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'job_documents', filter: `job_id=eq.${id}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['documents', user.id, id] });
          queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user, queryClient]);

  const generatePendingDocs = useCallback(async () => {
    if (!job || !company || !user || generating) return;

    const pendingDocs = documents.filter((d) => d.status === 'pending');
    if (pendingDocs.length === 0) return;

    setGenerating(true);

    for (const doc of pendingDocs) {
      try {
        await runFullDocumentGeneration(doc.id, job.id, user.id, doc.document_type);
      } catch (err) {
        console.error(`Error generating ${doc.title}:`, err);
      }
    }

    await supabase.from('jobs').update({ status: 'complete', updated_at: new Date().toISOString() }).eq('id', job.id);

    setGenerating(false);
    toast.success('🎉 Tous les documents sont prêts !');
    await queryClient.invalidateQueries({ queryKey: ['documents', user.id, job.id] });
    await queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
  }, [job, company, documents, generating, user, queryClient]);

  useEffect(() => {
    if (documents.length > 0 && documents.some((d) => d.status === 'pending')) {
      void generatePendingDocs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documents.length]);

  if (jobLoading || docsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Icon name="loader2" className="h-8 w-8 animate-spin text-accent"/>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Job introuvable</p>
        <Link to="/jobs"><Button variant="outline" className="mt-4">Retour aux jobs</Button></Link>
      </div>
    );
  }

  const allComplete = documents.length > 0 && documents.every(d => d.status === 'complete');
  const hasErrors = documents.some(d => d.status === 'error');
  const isGenerating = documents.some(d =>
    ['pending', 'researching', 'generating', 'converting', 'exporting_pdf', 'exporting_docx'].includes(d.status)
  );

  const handleDownloadAllExports = () => {
    const complete = documents.filter((d) => d.status === 'complete');
    let delay = 0;
    let count = 0;
    for (const d of complete) {
      if (d.pdf_url) {
        count++;
        setTimeout(() => openExportUrl(d.pdf_url!), delay);
        delay += 500;
      }
      if (d.docx_url) {
        count++;
        setTimeout(() => openExportUrl(d.docx_url!), delay);
        delay += 500;
      }
    }
    if (count === 0) {
      toast.info('Aucun fichier PDF ou Word enregistré pour ce job (vérifiez DocRaptor et l’upload Storage).');
    }
  };

  const handleRetryDoc = async (doc: JobDocument) => {
    if (!job || !user) return;
    try {
      await supabase
        .from('job_documents')
        .update({ status: 'pending', status_message: 'Relance de la génération…' })
        .eq('id', doc.id);
      await queryClient.invalidateQueries({ queryKey: ['documents', user.id, job.id] });
      await queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      await runFullDocumentGeneration(doc.id, job.id, user.id, doc.document_type);
      await queryClient.invalidateQueries({ queryKey: ['documents', user.id, job.id] });
      await queryClient.invalidateQueries({ queryKey: ['company-job-doc-stats'] });
      toast.success('Document régénéré');
    } catch {
      toast.error('Impossible de régénérer ce document');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link to="/jobs" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2">
            <Icon name="arrow_left" className="h-3.5 w-3.5"/> Tous les jobs
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-100">
              <Icon name={job.is_generic ? "description" : "person"} className="h-6 w-6"/>
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                {job.is_generic ? 'Job générique' : `${job.employee_first_name} ${job.employee_last_name}`}
              </h1>
              <p className="text-muted-foreground text-sm">
                {job.role_title || 'Poste non spécifié'} · {contractLabels[job.contract_type || ''] || ''}
              </p>
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm">Modifier</Button>
      </div>

      {/* Employee info strip */}
      {!job.is_generic && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {job.start_date && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 shadow-sm">
              <Icon name="event" className="h-4 w-4 text-blue-600"/>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Entrée</p>
                <p className="text-xs font-bold text-slate-900">{new Date(job.start_date).toLocaleDateString('fr-CA')}</p>
              </div>
            </div>
          )}
          {job.salary_amount && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 shadow-sm">
              <Icon name="payments" className="h-4 w-4 text-blue-600"/>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Salaire</p>
                <p className="text-xs font-bold text-slate-900">{Number(job.salary_amount).toLocaleString('fr-CA')}${freqLabels[job.salary_frequency || ''] || ''}</p>
              </div>
            </div>
          )}
          {job.work_location && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 shadow-sm">
              <Icon name="location_on" className="h-4 w-4 text-blue-600"/>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Lieu</p>
                <p className="text-xs font-bold text-slate-900">{locationLabels[job.work_location] || ''}</p>
              </div>
            </div>
          )}
          {job.probation_period && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 shadow-sm">
              <Icon name="timer" className="h-4 w-4 text-blue-600"/>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Probation</p>
                <p className="text-xs font-bold text-slate-900">{job.probation_period.replace('_', ' ')}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Success / generating banner */}
      {allComplete && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <Icon name="verified" className="h-5 w-5 text-green-600" />
            <p className="text-green-700 font-bold text-sm">Tous les documents sont prêts !</p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-green-700 border-green-300 gap-2"
              onClick={handleDownloadAllExports}
            >
              <Icon name="inventory_2" className="h-4 w-4" /> Tout télécharger (PDF / Word)
            </Button>
          </div>
        </div>
      )}
      {isGenerating && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-center gap-3">
          <Icon name="loader2" className="h-5 w-5 animate-spin text-teal-600"/>
          <p className="text-teal-700 font-medium">Génération des documents en cours...</p>
        </div>
      )}

      {(jobRefDocs.length > 0 || (job.custom_generation_instructions || '').trim()) && (
        <Card className="border-2 border-dashed border-primary/20 bg-primary/5 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Icon name="psychology" className="h-5 w-5 text-primary" />
              Documents modèle et instructions
            </CardTitle>
            <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wide">
              Fichiers et consignes fournis à la création de ce dossier (utilisés pour la génération IA)
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {(job.custom_generation_instructions || '').trim() && (
              <div className="rounded-xl border border-primary/15 bg-white p-4">
                <p className="text-[10px] font-black uppercase text-slate-500 mb-2">Instructions personnalisées</p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap">{job.custom_generation_instructions}</p>
              </div>
            )}
            {jobRefDocs.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase text-slate-500">Documents modèle ({jobRefDocs.length})</p>
                <ul className="space-y-2">
                  {jobRefDocs.map((ref) => (
                    <li
                      key={ref.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon name="description" className="h-5 w-5 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{ref.file_name}</p>
                          <p className="text-[10px] text-slate-500">
                            {ref.document_type || 'Référence'} ·{' '}
                            {ref.uploaded_at ? new Date(ref.uploaded_at).toLocaleString('fr-CA') : ''}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="shrink-0 gap-1.5"
                        onClick={async () => {
                          const url = await signedRefDownloadUrl(ref.file_path);
                          if (url) openExportUrl(url);
                          else toast.error('Téléchargement impossible');
                        }}
                      >
                        <Icon name="download" className="h-3.5 w-3.5" />
                        Télécharger
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Documents list */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-lg">📄 Documents ({documents.length})</CardTitle>
          <Link to={`/jobs/${job.id}`}>
            <Button size="sm" variant="outline" className="gap-1.5">
              <Icon name="plus" className="h-3.5 w-3.5"/> Ajouter un document
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {documents.map(doc => {
              const status = statusConfig[doc.status] || statusConfig.pending;
              const docInfo = getDocumentTypeInfo(doc.document_type);
              return (
                <div key={doc.id} className="flex items-center justify-between p-3.5 rounded-lg border hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                      <Icon name={docInfo?.icon || 'description'} className="h-5 w-5 text-slate-700" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 leading-tight">{doc.title}</p>
                      {doc.status_message && doc.status !== 'complete' && (
                        <p className="text-[11px] text-muted-foreground mt-0.5 max-w-md">{doc.status_message}</p>
                      )}
                      {doc.needs_legal_review && (
                        <span className="text-[10px] text-amber-600 font-bold flex items-center gap-1 mt-0.5">
                          <Icon name="warning" className="h-3 w-3" /> Sections à réviser
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn("text-[10px] font-black tracking-tight px-2 py-1 gap-1 flex items-center", status.className)}>
                      <Icon name={status.icon} className="h-3 w-3" />
                      {status.label}
                    </Badge>
                    {doc.status === 'complete' && (
                      <>
                        <Link to={`/documents/${doc.id}`}>
                          <Button size="sm" variant="ghost" className="h-8 px-2" title="Éditer">
                            <Icon name="edit" className="h-3.5 w-3.5"/>
                          </Button>
                        </Link>
                        {doc.pdf_url && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-rose-700"
                            title="Télécharger le PDF"
                            onClick={() => openExportUrl(doc.pdf_url!)}
                          >
                            <Icon name="picture_as_pdf" className="h-3.5 w-3.5"/>
                          </Button>
                        )}
                        {doc.docx_url && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-indigo-700"
                            title="Télécharger Word"
                            onClick={() => openExportUrl(doc.docx_url!)}
                          >
                            <Icon name="description" className="h-3.5 w-3.5"/>
                          </Button>
                        )}
                      </>
                    )}
                    {doc.status === 'error' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs gap-1 text-red-600"
                        onClick={() => void handleRetryDoc(doc)}
                      >
                        <Icon name="refresh_cw" className="h-3 w-3"/> Réessayer
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            {documents.length === 0 && (
              <p className="text-center text-muted-foreground py-8 text-sm">Aucun document pour ce job</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
