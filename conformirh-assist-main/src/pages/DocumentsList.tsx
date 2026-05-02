import { Icon } from '@/components/ui/icon';
import { Link } from 'react-router-dom';
import { useDocuments } from '@/hooks/useDocuments';
import { getDocumentTypeInfo } from '@/lib/document-types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useEffect, useMemo, useState } from 'react';
import type { JobDocument } from '@/types/database';
import { useAuth } from '@/hooks/useAuth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchLibraryTemplates,
  ensureLibraryTemplates,
  loadDocumentTabCounts,
  mergeLibraryTemplatesWithCatalog,
  type LibraryTemplate,
  type LibraryEmptyReason,
} from '@/lib/library-templates';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

const DEFAULT_LIBRARY_QUERY_DATA: {
  templates: LibraryTemplate[];
  emptyReason: LibraryEmptyReason;
  syncAttempted: boolean;
} = {
  templates: mergeLibraryTemplatesWithCatalog([]),
  emptyReason: null,
  syncAttempted: false,
};

function isTemplateUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function matchesSearchQuery(title: string, documentType: string, search: string) {
  const q = search.toLowerCase();
  return title.toLowerCase().includes(q) || documentType.toLowerCase().includes(q);
}

function formatDocDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function humanizeDocumentType(documentType: string) {
  return getDocumentTypeInfo(documentType)?.title || documentType.replace(/_/g, ' ');
}

function templateStatutBadge(t: LibraryTemplate, tfn: TFunction) {
  if (t.is_user_created) {
    return { label: tfn('documents.tpl_my_model'), className: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  }
  if (t.admin_template_id) {
    return { label: tfn('documents.tpl_standard'), className: 'bg-blue-100 text-blue-800 border-blue-300' };
  }
  if (!isTemplateUuid(t.id)) {
    return { label: tfn('documents.tpl_catalog'), className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
  return { label: tfn('documents.tpl_generic'), className: 'bg-slate-100 text-slate-700 border-slate-300' };
}

function LibraryTemplateTableRow({
  tm,
  t,
  locale,
  onDeleteTemplate,
}: {
  tm: LibraryTemplate;
  t: TFunction;
  locale: string;
  onDeleteTemplate: (id: string) => void;
}) {
  const docInfo = getDocumentTypeInfo(tm.document_type);
  const statut = templateStatutBadge(tm, t);
  const when = tm.updated_at || tm.created_at;
  const canDelete = !!tm.is_user_created && isTemplateUuid(tm.id);
  return (
    <tr className="border-b hover:bg-muted/20 transition-colors bg-muted/5">
      <td className="p-3">
        <div className="flex items-center gap-2.5">
          {docInfo?.icon ? (
            <Icon name={docInfo.icon} className="h-5 w-5 text-primary" />
          ) : (
            <span className="text-base text-primary">📝</span>
          )}
          <div className="min-w-0">
            <span className="text-sm font-medium">{tm.title}</span>
            <div className="mt-1">
              <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                <Icon name="collections_bookmark" className="h-3 w-3 mr-1" />
                {t('documents.badge_library_model')}
              </Badge>
            </div>
          </div>
        </div>
      </td>
      <td className="p-3 hidden sm:table-cell">
        <span className="text-xs text-muted-foreground">{humanizeDocumentType(tm.document_type)}</span>
      </td>
      <td className="p-3 hidden md:table-cell">
        <span className="text-xs text-muted-foreground">{formatDocDate(when, locale)}</span>
      </td>
      <td className="p-3">
        <Badge variant="outline" className={`text-[10px] ${statut.className}`}>
          {statut.label}
        </Badge>
      </td>
      <td className="p-3 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label={t('documents.col_actions')}>
              <Icon name="more_vertical" className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem asChild>
              <Link to={`/documents/templates/${tm.id}/edit`}>{t('documents.action_open')}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={`/jobs/nouveau?template=${encodeURIComponent(tm.document_type)}`}>
                {t('documents.action_use')}
              </Link>
            </DropdownMenuItem>
            {canDelete ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => {
                    if (confirm(t('documents.confirm_delete_tpl'))) onDeleteTemplate(tm.id);
                  }}
                >
                  {t('documents.action_delete')}
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}

function isLibraryDocument(d: JobDocument) {
  return d.source === 'template' || d.is_base_model || (d.source === 'generated' && d.is_company_wide);
}

export function DocumentsListPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en_ca' ? 'en-CA' : 'fr-CA';
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { documents, isLoading, deleteDocument } = useDocuments(undefined, { allCompanies: true });
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'pending' | 'complete' | 'error' | 'library' | 'generated'
  >('all');

  const statusLabels = useMemo(
    () => ({
      pending: { label: t('documents.tab_pending'), className: 'bg-muted text-muted-foreground' },
      generating: { label: t('documents.generating_short'), className: 'bg-teal-100 text-teal-700' },
      complete: { label: t('documents.status_complete'), className: 'bg-green-100 text-green-700' },
      error: { label: t('documents.badge_error'), className: 'bg-red-100 text-red-700' },
    }),
    [t],
  );

  const { data: tabCounts } = useQuery({
    queryKey: ['documents-tab-counts', user?.id],
    queryFn: () => loadDocumentTabCounts(user!.id),
    enabled: !!user?.id,
    staleTime: 30_000,
  });

  const libraryQuery = useQuery({
    queryKey: ['documents-library-tab', user?.id],
    queryFn: async () => {
      const { data, count } = await fetchLibraryTemplates(user!.id);
      let merged = mergeLibraryTemplatesWithCatalog(data);
      let emptyReason: LibraryEmptyReason = null;
      let syncAttempted = false;

      if ((count ?? 0) === 0) {
        const ensured = await ensureLibraryTemplates(user!.id);
        emptyReason = ensured.emptyReason;
        syncAttempted = ensured.syncAttempted;
        if (ensured.refetch?.data) {
          merged = mergeLibraryTemplatesWithCatalog(ensured.refetch.data);
        }
      }

      return { templates: merged, emptyReason, syncAttempted };
    },
    initialData: DEFAULT_LIBRARY_QUERY_DATA,
    enabled: !!user?.id,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!user?.id || !libraryQuery.isFetched) return;
    void queryClient.invalidateQueries({ queryKey: ['documents-tab-counts', user.id] });
  }, [user?.id, libraryQuery.isFetched, libraryQuery.dataUpdatedAt, queryClient]);

  const deleteTemplate = useMutation({
    mutationFn: async (id: string) => {
      if (!user) throw new Error(t('common.not_signed_in'));
      const { error } = await supabase.from('document_templates').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('documents.toast_tpl_deleted'));
      await queryClient.invalidateQueries({ queryKey: ['documents-library-tab', user?.id] });
      await queryClient.invalidateQueries({ queryKey: ['documents-tab-counts', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message || t('common.error')),
  });

  const catalogSize = DEFAULT_LIBRARY_QUERY_DATA.templates.length;
  const counts = tabCounts ?? {
    all: documents.length + catalogSize,
    pending: documents.filter((d) => d.status === 'pending' || d.status === 'generating').length,
    complete: documents.filter((d) => d.status === 'complete').length,
    error: documents.filter((d) => d.status === 'error').length,
    library: catalogSize,
    generated: documents.filter((d) => d.source === 'generated').length,
  };

  const libraryRowsFiltered = useMemo(() => {
    const list = libraryQuery.data?.templates ?? DEFAULT_LIBRARY_QUERY_DATA.templates;
    return list.filter((tm) => matchesSearchQuery(tm.title, tm.document_type, search));
  }, [libraryQuery.data?.templates, search]);

  const jobRowsFiltered = useMemo(() => {
    return documents.filter((doc) => {
      if (!matchesSearchQuery(doc.title, doc.document_type, search)) return false;
      if (activeFilter === 'all') return true;
      if (activeFilter === 'pending') return doc.status === 'pending' || doc.status === 'generating';
      if (activeFilter === 'complete') return doc.status === 'complete';
      if (activeFilter === 'error') return doc.status === 'error';
      if (activeFilter === 'library') return false;
      if (activeFilter === 'generated') return doc.source === 'generated';
      return true;
    });
  }, [documents, search, activeFilter]);

  const libraryTemplatesFiltered = activeFilter === 'library' ? libraryRowsFiltered : [];
  const libraryRowsForAllTab = activeFilter === 'all' ? libraryRowsFiltered : [];

  const libraryTotalCount = libraryQuery.data?.templates.length ?? DEFAULT_LIBRARY_QUERY_DATA.templates.length;
  const listEmptyLibrary =
    activeFilter === 'library' && libraryTemplatesFiltered.length === 0 && !libraryQuery.isPending;
  const listEmptyAllTab =
    activeFilter === 'all' &&
    jobRowsFiltered.length === 0 &&
    libraryRowsForAllTab.length === 0 &&
    !libraryQuery.isPending;
  const listEmptyJobsNonAll =
    activeFilter !== 'library' && activeFilter !== 'all' && jobRowsFiltered.length === 0;

  const emptyReason = libraryQuery.data?.emptyReason ?? null;
  const libraryPending = libraryQuery.isPending;

  const handleRefreshLibrary = () => {
    void queryClient.invalidateQueries({ queryKey: ['documents-library-tab', user?.id] });
    void queryClient.invalidateQueries({ queryKey: ['documents-tab-counts', user?.id] });
  };

  const tabDefs = useMemo(
    () => [
      { id: 'all' as const, label: t('documents.tab_all'), count: counts.all, icon: 'apps' },
      { id: 'pending' as const, label: t('documents.tab_pending'), count: counts.pending, icon: 'schedule' },
      { id: 'complete' as const, label: t('documents.tab_complete'), count: counts.complete, icon: 'check_circle' },
      { id: 'error' as const, label: t('documents.tab_errors'), count: counts.error, icon: 'error' },
      { id: 'library' as const, label: t('documents.tab_library'), count: counts.library, icon: 'collections_bookmark' },
      { id: 'generated' as const, label: t('documents.tab_generated'), count: counts.generated, icon: 'auto_awesome' },
    ],
    [t, counts],
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Icon name="loader2" className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('documents.title')}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t('documents.subtitle', { count: counts.all })}
          </p>
        </div>
      </div>

      <div className="relative">
        <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('documents.search')}
          className="pl-10 h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabDefs.map((f) => (
          <Button
            key={f.id}
            variant={activeFilter === f.id ? 'default' : 'outline'}
            size="sm"
            className="h-8 rounded-lg text-xs gap-1.5"
            onClick={() => setActiveFilter(f.id)}
          >
            <Icon name={f.icon} className="h-3.5 w-3.5" />
            {f.label}
            <span className="ml-1 rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-bold">{f.count}</span>
          </Button>
        ))}
      </div>

      <Card className="border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground">{t('documents.col_document')}</th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground hidden sm:table-cell">
                  {t('documents.col_type')}
                </th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">
                  {t('documents.col_date')}
                </th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground">{t('documents.col_status')}</th>
                <th className="text-right p-3 text-xs font-semibold text-muted-foreground">{t('documents.col_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {activeFilter === 'library' ? (
                libraryPending ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center">
                      <Icon name="loader2" className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">{t('documents.syncing')}</p>
                    </td>
                  </tr>
                ) : (
                  libraryTemplatesFiltered.map((tm) => (
                    <LibraryTemplateTableRow
                      key={`lib-${tm.document_type}-${tm.id}`}
                      tm={tm}
                      t={t}
                      locale={locale}
                      onDeleteTemplate={(id) => deleteTemplate.mutate(id)}
                    />
                  ))
                )
              ) : (
                <>
                {jobRowsFiltered.map((doc) => {
                  const docInfo = getDocumentTypeInfo(doc.document_type);
                  const status = statusLabels[doc.status] || statusLabels.complete;
                  return (
                    <tr key={doc.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {docInfo?.icon ? (
                            <Icon name={docInfo.icon} className="h-5 w-5 text-primary" />
                          ) : (
                            <span className="text-base text-primary">📝</span>
                          )}
                          <div className="min-w-0">
                            <span className="text-sm font-medium">{doc.title}</span>
                            {isLibraryDocument(doc) && (
                              <div className="mt-1">
                                <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                                  <Icon name="collections_bookmark" className="h-3 w-3 mr-1" />
                                  {t('documents.badge_library_doc')}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 hidden sm:table-cell">
                        <span className="text-xs text-muted-foreground">{docInfo?.title || doc.document_type}</span>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {new Date(doc.updated_at).toLocaleDateString(locale)}
                        </span>
                      </td>
                      <td className="p-3">
                        <Badge className={`text-[10px] ${status.className}`}>{status.label}</Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          {doc.status === 'complete' && (
                            <Link to={`/documents/${doc.id}`}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-slate-500 hover:text-primary hover:bg-primary/5 transition-colors"
                              >
                                <Icon name="edit" className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-slate-500 hover:text-primary hover:bg-primary/5 transition-colors"
                          >
                            <Icon name="download" className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-slate-500 hover:text-primary hover:bg-primary/5 transition-colors"
                          >
                            <Icon name="copy" className="h-3.5 w-3.5" />
                          </Button>
                          {!doc.is_base_model && doc.source !== 'generated' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                              onClick={() => {
                                if (confirm(t('documents.confirm_delete_doc'))) {
                                  deleteDocument.mutate(doc.id);
                                }
                              }}
                            >
                              <Icon name="trash2" className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {activeFilter === 'all' &&
                  libraryRowsForAllTab.map((tm) => (
                    <LibraryTemplateTableRow
                      key={`all-lib-${tm.document_type}-${tm.id}`}
                      tm={tm}
                      t={t}
                      locale={locale}
                      onDeleteTemplate={(id) => deleteTemplate.mutate(id)}
                    />
                  ))}
                </>
              )}
            </tbody>
          </table>

          {activeFilter === 'library' && !libraryPending && listEmptyLibrary && (
            <div className="text-center py-12 px-4 space-y-4">
              {libraryTotalCount > 0 && search.trim() ? (
                <>
                  <Icon name="search" className="h-10 w-10 text-muted-foreground/20 mx-auto" />
                  <p className="text-muted-foreground text-sm">{t('documents.library_search_none')}</p>
                </>
              ) : emptyReason === 'admin_templates_missing' ? (
                <>
                  <Icon name="collections_bookmark" className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">{t('documents.library_admin_missing')}</p>
                </>
              ) : emptyReason === 'no_company' ? (
                <>
                  <Icon name="building2" className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">{t('documents.library_no_company')}</p>
                  <Button asChild variant="default">
                    <Link to="/entreprises">{t('documents.library_create_company')}</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Icon name="file_text" className="h-10 w-10 text-muted-foreground/20 mx-auto" />
                  <p className="text-muted-foreground text-sm">{t('documents.library_empty')}</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => handleRefreshLibrary()}>
                    <Icon name="refresh_cw" className="h-4 w-4 mr-2" />
                    {t('documents.library_refresh')}
                  </Button>
                </>
              )}
            </div>
          )}

          {activeFilter === 'all' && listEmptyAllTab && (
            <div className="text-center py-12 px-4">
              <Icon name="file_text" className="h-10 w-10 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                {search ? t('documents.empty_search') : t('documents.empty_all')}
              </p>
            </div>
          )}

          {listEmptyJobsNonAll && (
            <div className="text-center py-12">
              <Icon name="file_text" className="h-10 w-10 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">
                {search ? t('documents.empty_search') : t('documents.empty')}
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
