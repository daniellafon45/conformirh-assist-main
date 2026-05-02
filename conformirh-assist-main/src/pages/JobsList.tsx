import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/ui/icon';
import { Link } from 'react-router-dom';
import { useJobs } from '@/hooks/useJobs';
import { useDocuments } from '@/hooks/useDocuments';
import { useCompanyJobDocStats } from '@/hooks/useCompanyJobDocStats';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCompany } from '@/hooks/useCompany';
import { toast } from 'sonner';


export function JobsListPage() {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language === 'en_ca' ? 'en-CA' : 'fr-CA';

  const statusBadge = useMemo(
    () => ({
      draft: { label: t('jobs.status_draft'), icon: 'edit_note', className: 'bg-slate-100 text-slate-600' },
      pending: { label: t('jobs.status_pending'), icon: 'schedule', className: 'bg-amber-50 text-amber-700 border-amber-100' },
      generating: { label: t('jobs.status_generating'), icon: 'sync', className: 'bg-primary/10 text-primary border-primary/25' },
      complete: { label: t('jobs.status_complete'), icon: 'check_circle', className: 'bg-green-50 text-green-700 border-green-100' },
      error: { label: t('jobs.status_error'), icon: 'error', className: 'bg-red-50 text-red-700 border-red-100' },
    }),
    [t],
  );

  const contractLabels = useMemo(
    () => ({
      temps_plein: t('jobs.contract_temps_plein'),
      temps_partiel: t('jobs.contract_temps_partiel'),
      contractuel: t('jobs.contract_contractuel'),
      saisonnier: t('jobs.contract_saisonnier'),
      stage: t('jobs.contract_stage'),
    }),
    [t],
  );

  const { jobs, isLoading: jobsLoading, deleteJob } = useJobs(true);
  const { documents, isLoading: docsLoading } = useDocuments(undefined, { allCompanies: true });
  const { data: statsByCompany = {}, isLoading: statsLoading } = useCompanyJobDocStats();
  const { companies, activeCompanyId, isLoading: companyLoading, deleteCompany } = useCompany();
  const [expandedCompanies, setExpandedCompanies] = useState<Record<string, boolean>>({});
  const [activeCompanyFolder, setActiveCompanyFolder] = useState<Record<string, string>>({});

  const isLoading = jobsLoading || companyLoading || docsLoading || statsLoading;

  const companyEntries = useMemo(() => {
    const acc = jobs.reduce((a, job) => {
      const cid = job.company_id || 'default';
      if (!a[cid]) a[cid] = [];
      a[cid].push(job);
      return a;
    }, {} as Record<string, typeof jobs>);

    const entries: Array<[string, typeof jobs]> = [];
    const sorted = [...companies].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
    const seen = new Set<string>();

    for (const c of sorted) {
      entries.push([c.id, acc[c.id] ?? []]);
      seen.add(c.id);
    }

    const orphanCompanyIds = Object.keys(acc).filter(
      (id) => id !== 'default' && !seen.has(id) && (acc[id]?.length ?? 0) > 0,
    );
    orphanCompanyIds.sort();
    for (const id of orphanCompanyIds) {
      entries.push([id, acc[id]]);
    }

    if (acc.default?.length) {
      entries.push(['default', acc.default]);
    }

    return entries;
  }, [companies, jobs]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Icon name="loader2" className="h-8 w-8 animate-spin text-primary"/>
      </div>
    );
  }

  const toggleCompany = (id: string) => {
    setExpandedCompanies(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('jobs.title')}</h1>
          <p className="text-muted-foreground text-sm mt-1">{t('jobs.subtitle')}</p>
        </div>
        <Link to="/jobs/nouveau">
          <Button className="bg-primary hover:bg-primary/90 text-white gap-2 h-11 px-6 rounded-xl shadow-lg shadow-primary/10 transition-all font-black">
            <Icon name="add" className="h-5 w-5 text-white"/> {t('jobs.new_job')}
          </Button>
        </Link>
      </div>

      {companyEntries.length === 0 ? (
        <Card className="border-dashed border-2 rounded-2xl bg-slate-50/50">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-6">
               <Icon name="business" className="h-8 w-8 text-slate-300"/>
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">{t('jobs.no_jobs_title')}</h3>
            <p className="text-slate-500 text-sm mb-8 max-w-sm">{t('jobs.no_jobs_body')}</p>
            <Link to="/jobs/nouveau">
              <Button className="bg-primary hover:bg-primary/90 text-white rounded-xl h-12 px-8 font-black shadow-lg shadow-primary/10 transition-all">
                {t('jobs.first_job_cta')}
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {companyEntries.map(([companyId, companyJobs]) => {
            const isExpanded = expandedCompanies[companyId];
            const displayCompany = companies.find(c => c.id === companyId) || { name: t('jobs.default_company'), logo_url: null };
            const s = statsByCompany[companyId] ?? {
              jobs: companyJobs.length,
              docsEmployee: 0,
              docsRH: 0,
              docsTotal: 0,
            };

            return (
              <Card key={companyId} className="border-slate-100 shadow-sm overflow-hidden rounded-2xl transition-all duration-300">
                <CardContent className="p-0">
                  {/* Header de l'entreprise */}
                  <div 
                    className={cn(
                      "p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors",
                      isExpanded && "bg-slate-50 border-b border-slate-100"
                    )}
                    onClick={() => toggleCompany(companyId)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-white shadow-sm border border-slate-100 flex items-center justify-center overflow-hidden">
                        {displayCompany.logo_url ? (
                          <img src={displayCompany.logo_url} alt="Logo" className="w-full h-full object-contain p-2" />
                        ) : (
                          <Icon name="business" className="h-7 w-7 text-primary" />
                        )}
                      </div>
                      <div>
                        <h2 className="text-lg font-black text-slate-800">{displayCompany.name}</h2>
                        <p className="text-xs font-medium text-slate-400 mt-1">
                          {t('jobs.employee_stats', { jobs: s.jobs, empDocs: s.docsEmployee, rhDocs: s.docsRH })}
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className={cn("rounded-xl transition-transform", isExpanded && "rotate-180")}>
                      <Icon name="expand_more" className="h-6 w-6 text-slate-400" />
                    </Button>
                  </div>

                  {/* Liste des jobs (Employés) et Documents Généraux - Affichée si étendu */}
                  <div className={cn(
                    "p-5 bg-slate-50/50 space-y-6",
                    !isExpanded && "hidden"
                  )}>
                    {/* Barre d'Actions de l'entreprise */}
                    <div className="flex items-center justify-between pb-2 flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                         <Link to="/jobs/nouveau">
                           <Button className="h-9 px-4 bg-primary hover:bg-primary/90 text-white rounded-xl text-[10px] font-black gap-2 shadow-sm">
                             <Icon name="person_add" className="h-4 w-4" /> {t('jobs.btn_new_employee')}
                           </Button>
                         </Link>
                         <Link to="/jobs/nouveau?mode=document">
                           <Button variant="outline" className="h-9 px-4 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-[10px] font-black gap-2 shadow-sm">
                             <Icon name="note_add" className="h-4 w-4" /> {t('jobs.btn_new_document')}
                           </Button>
                         </Link>
                      </div>
                      
                      {companyId !== 'default' && (
                        <div className="flex items-center gap-3">
                          <Button 
                            variant="ghost" 
                            disabled={activeCompanyId === companyId}
                            className="h-9 px-4 text-red-500 hover:bg-red-50 hover:text-red-700 disabled:text-slate-400 disabled:hover:bg-transparent disabled:cursor-not-allowed rounded-xl text-[10px] font-black gap-2 shadow-sm transition-colors border border-transparent hover:border-red-100"
                            onClick={async () => {
                              if (activeCompanyId === companyId) {
                                toast.error(t('jobs.toast_cannot_delete_primary'));
                                return;
                              }
                              if (window.confirm(t('jobs.confirm_delete_company', { name: displayCompany.name }))) {
                                try {
                                  await deleteCompany.mutateAsync(companyId);
                                  toast.success(t('jobs.toast_company_deleted'));
                                } catch (e: any) {
                                  toast.error(e.message || t('jobs.toast_company_delete_error'));
                                }
                              }
                            }}
                          >
                            <Icon name="delete_forever" className="h-4 w-4" />
                            {activeCompanyId === companyId ? t('jobs.btn_company_primary') : t('jobs.btn_delete_company')}
                          </Button>
                        </div>
                      )}
                    </div>

                    {companyJobs.length === 0 ? (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white/80 px-4 py-4 text-sm text-muted-foreground">
                        <Icon name="info" className="h-5 w-5 shrink-0 text-primary" />
                        <span className="flex-1">{t('jobs.no_jobs_for_company')}</span>
                        <Link
                          to="/jobs/nouveau"
                          className="font-black text-primary underline underline-offset-2 shrink-0"
                        >
                          {t('jobs.create_job_for_company_cta')}
                        </Link>
                      </div>
                    ) : (
                      <>
                    {/* Section Dossiers Employés */}
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 px-1">
                        <Icon name="badge" className="h-4 w-4" /> {t('jobs.section_employee_folders')}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {companyJobs.map(job => {
                          const jobDocs = documents.filter(d => d.job_id === job.id && !d.is_company_wide);
                          const status = statusBadge[job.status] || statusBadge.draft;
                          
                          return (
                            <Card key={job.id} className="border-white shadow-sm hover:shadow-md transition-all group rounded-2xl bg-white">
                              <CardContent className="p-5">
                                <div className="flex items-start justify-between mb-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center border border-primary/10">
                                       <Icon name={job.is_generic ? 'description' : 'person'} className="h-5 w-5 text-primary" />
                                    </div>
                                    <div>
                                      <h3 className="font-black text-slate-800 text-sm">
                                        {job.is_generic ? t('jobs.generic_job') : `${job.employee_first_name} ${job.employee_last_name}`}
                                      </h3>
                                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">
                                        {job.role_title || t('jobs.role_undefined')}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge className={cn("text-[9px] font-black h-5 px-2 rounded-lg gap-1 border shadow-none", status.className)}>
                                    <Icon name={status.icon} className="h-3 w-3" />
                                    {status.label}
                                  </Badge>
                                </div>

                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-5 pb-3 border-b border-slate-50">
                                  <span className="flex items-center gap-1"><Icon name="calendar_today" className="h-3 w-3" /> {new Date(job.created_at).toLocaleDateString(dateLocale)}</span>
                                  <span className="flex items-center gap-1"><Icon name="file_present" className="h-3 w-3" /> {t('jobs.doc_count', { count: jobDocs.length })}</span>
                                </div>

                                <div className="flex gap-2">
                                  <Link to={`/jobs/${job.id}`} className="flex-1">
                                    <Button variant="outline" size="sm" className="w-full h-9 rounded-xl gap-2 text-[10px] font-black border-slate-100 hover:bg-primary hover:text-white hover:border-primary transition-all">
                                      <Icon name="visibility" className="h-3.5 w-3.5"/> {t('jobs.open')}
                                    </Button>
                                  </Link>
                                  <Button variant="outline" size="sm" className="h-9 w-9 rounded-xl border-slate-100 text-slate-400 hover:text-primary hover:bg-primary/5">
                                    <Icon name="download" className="h-4 w-4"/>
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 w-9 rounded-xl border-slate-100 text-slate-300 hover:text-red-500 hover:bg-red-50"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm(t('jobs.confirm_delete_job'))) deleteJob.mutate(job.id);
                                    }}
                                  >
                                    <Icon name="delete" className="h-4 w-4"/>
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </div>

                    {/* Section Documents RH de l'entreprise */}
                    {(() => {
                      const companyJobIds = new Set(companyJobs.map(j => j.id));
                      const generalDocs = documents.filter(d => companyJobIds.has(String(d.job_id)) && d.is_company_wide);
                      
                      const predefinedFolders = [
                        { id: 'f1', label: t('jobs.folder_policies'), keywords: ['politique-harcelement', 'manuel-employe', 'code-conduite', 'politique-equite-salariale', 'politique-formation'] },
                        { id: 'f2', label: t('jobs.folder_sst'), keywords: ['politique-sst', 'programme-prevention-sst', 'rapport-accident-cnesst'] },
                        { id: 'f3', label: t('jobs.folder_law25'), keywords: ['politique-confidentialite-loi25', 'politique-deconnexion', 'politique-ti'] },
                        { id: 'f4', label: t('jobs.folder_marketing'), keywords: ['marketing'] },
                      ];

                      const getFolderCounts = () => {
                        const counts: Record<string, number> = { f1: 0, f2: 0, f3: 0, f4: 0, autres: 0 };
                        generalDocs.forEach(doc => {
                          let found = false;
                          for (const f of predefinedFolders) {
                            if (f.keywords.includes(doc.document_type)) {
                              counts[f.id]++;
                              found = true;
                              break;
                            }
                          }
                          if (!found && doc.document_type) counts['f1']++; // Default to Politiques Générales for now
                        });
                        return counts;
                      };

                      const folderCounts = getFolderCounts();

                      return (
                        <div className="space-y-3 pt-6 border-t border-slate-100">
                          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 px-1">
                            <Icon name="folder_shared" className="h-4 w-4" /> {t('jobs.section_hr_docs', { name: displayCompany.name })}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-left-4 duration-500">
                            {predefinedFolders.map(folder => {
                              const isActive = activeCompanyFolder[companyId] === folder.id;
                              return (
                                <button 
                                  key={folder.id} 
                                  className={cn(
                                    "flex items-center gap-4 p-4 rounded-[20px] bg-white border shadow-sm transition-all group cursor-pointer text-left",
                                    isActive ? "border-primary ring-2 ring-primary/10 shadow-md" : "border-slate-100 hover:shadow-md hover:border-primary/20"
                                  )}
                                  onClick={() => setActiveCompanyFolder(prev => ({
                                    ...prev,
                                    [companyId]: prev[companyId] === folder.id ? '' : folder.id
                                  }))}
                                >
                                  <div className={cn(
                                    "h-12 w-12 rounded-xl flex items-center justify-center transition-all shrink-0",
                                    isActive ? "bg-amber-500 text-white shadow-lg shadow-amber-200" : "bg-amber-50 text-amber-500 group-hover:bg-amber-500 group-hover:text-white"
                                  )}>
                                    <Icon name={isActive ? "folder_open" : "folder"} className="h-6 w-6" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-black text-slate-800 text-xs truncate uppercase tracking-tight">{folder.label}</p>
                                    <p className="text-[10px] text-slate-400 font-bold">{t('jobs.doc_count', { count: folderCounts[folder.id] })}</p>
                                  </div>
                                  <Icon 
                                    name="chevron_right" 
                                    className={cn(
                                      "h-4 w-4 transition-all shrink-0",
                                      isActive ? "text-primary rotate-90" : "text-slate-300 group-hover:text-primary/70"
                                    )} 
                                  />
                                </button>
                              );
                            })}
                            <button 
                              className="flex items-center gap-3 p-4 rounded-[20px] border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition-all text-slate-400 hover:text-blue-600"
                            >
                              <Icon name="create_new_folder" className="h-5 w-5 shrink-0" />
                              <span className="text-xs font-black uppercase">{t('jobs.new_folder')}</span>
                            </button>
                          </div>

                          {/* Expansion du dossier actif */}
                          {activeCompanyFolder[companyId] && (
                            <div className="mt-6 p-5 bg-white border border-slate-100 rounded-3xl shadow-sm animate-in fade-in slide-in-from-top-2">
                              {(() => {
                                const activeFolder = predefinedFolders.find(f => f.id === activeCompanyFolder[companyId]);
                                if (!activeFolder) return null;

                                const docsInSelectedFolder = generalDocs.filter(doc => {
                                  let found = false;
                                  for (const f of predefinedFolders) {
                                    if (f.keywords.includes(doc.document_type)) {
                                      found = true;
                                      return f.id === activeFolder.id;
                                    }
                                  }
                                  // Default logic if not found in any keyword list
                                  if (!found && doc.document_type) return 'f1' === activeFolder.id;
                                  return false;
                                });

                                return (
                                  <div>
                                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-50">
                                      <h4 className="text-xs font-black text-slate-800 uppercase flex items-center gap-2">
                                        <Icon name="folder_open" className="h-4 w-4 text-amber-500" />
                                        Contenu : {activeFolder.label}
                                      </h4>
                                      <Badge variant="outline" className="text-[10px] font-bold">
                                        {docsInSelectedFolder.length} documents
                                      </Badge>
                                    </div>
                                    
                                    {docsInSelectedFolder.length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {docsInSelectedFolder.map(doc => (
                                          <Card key={doc.id} className="border-slate-100 shadow-sm hover:shadow-md transition-all group rounded-2xl bg-slate-50/50 hover:bg-white border-primary/5">
                                            <CardContent className="p-4">
                                              <div className="flex items-center gap-3 mb-3">
                                                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-inner">
                                                  <Icon name="description" className="h-5 w-5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                  <h5 className="font-black text-slate-800 text-xs truncate" title={doc.title}>
                                                    {doc.title}
                                                  </h5>
                                                  <p className="text-[9px] font-bold text-slate-400 mt-0.5">
                                                    {t('jobs.generated_on', {
                                                      date: new Date(doc.created_at).toLocaleDateString(dateLocale),
                                                    })}
                                                  </p>
                                                </div>
                                              </div>
                                              <div className="flex gap-2">
                                                <Link to={`/editeur/${doc.id}`} className="flex-1">
                                                  <Button variant="outline" size="sm" className="w-full h-8 rounded-lg gap-2 text-[9px] font-black border-slate-200 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all">
                                                    <Icon name="edit" className="h-3 w-3"/>
                                                    OUVRIR
                                                  </Button>
                                                </Link>
                                                <Button variant="outline" size="sm" className="h-8 w-8 rounded-lg border-slate-200 text-slate-500 hover:text-primary bg-white">
                                                  <Icon name="download" className="h-3.5 w-3.5"/>
                                                </Button>
                                              </div>
                                            </CardContent>
                                          </Card>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-center py-10 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                        <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mx-auto mb-3">
                                          <Icon name="folder_off" className="h-6 w-6 text-slate-300" />
                                        </div>
                                        <p className="text-sm font-bold text-slate-600 mb-1">Dossier vide</p>
                                        <p className="text-xs text-slate-400 mb-4">Aucun document n'a été classé dans cette catégorie.</p>
                                        <Link to="/jobs/nouveau?mode=document">
                                          <Button size="sm" className="h-8 bg-white border border-slate-200 text-slate-700 hover:bg-primary/5 hover:text-primary hover:border-primary/20 text-[10px] font-black rounded-lg">
                                            <Icon name="add" className="h-3 w-3 mr-1" /> GÉNÉRER UN DOCUMENT
                                          </Button>
                                        </Link>
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
