import { Icon } from '@/components/ui/icon';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useVirtualFileSystem } from '@/hooks/useVirtualFileSystem';
import { useCompany } from '@/hooks/useCompany';
import { useDocuments } from '@/hooks/useDocuments';
import { useJobs } from '@/hooks/useJobs';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { allDocumentTypes } from '@/lib/document-types';
import {
  buildLibraryBrowserItems,
  filterLibraryBrowserItems,
  LIBRARY_BROWSER_TABS,
  type LibraryBrowserActiveFolder,
  type LibraryBrowserItem,
} from '@/lib/library-browser-items';
import { LibraryFolderCardRow, LibraryTemplatePickerCard } from '@/components/library/LibraryExplorerUi';
import type { JobDocument, UserReferenceDocument } from '@/types/database';
import type { Job } from '@/types/database';

export type LibraryPickResult = {
  templateId: string;
  label: string;
  kind: 'catalog' | 'user_document' | 'user_template' | 'reference_document';
};

function docBelongsToCompany(
  doc: JobDocument & { company_id?: string | null; folder_id?: string | null },
  companyId: string,
  jobs: Job[]
): boolean {
  if (doc.company_id === companyId) return true;
  if (doc.job_id) {
    const j = jobs.find((x) => x.id === doc.job_id);
    return j?.company_id === companyId;
  }
  return false;
}

type CompanyTemplateRow = {
  id: string;
  title: string;
  description: string | null;
  library_virtual_folder_id: string | null;
  updated_at: string;
};

interface LibraryPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contextDocTitle: string;
  contextDocTypeId: string;
  companyId: string | null;
  selectedTemplateId: string | undefined;
  onSelect: (pick: LibraryPickResult) => void;
}

export function LibraryPickerDialog({
  open,
  onOpenChange,
  contextDocTitle,
  contextDocTypeId,
  companyId,
  selectedTemplateId,
  onSelect,
}: LibraryPickerDialogProps) {
  const { user } = useAuth();
  const { jobs } = useJobs(true);
  const { companies } = useCompany();
  const { documents: userDocs } = useDocuments(undefined, { allCompanies: true });
  const { folders, getSubFolders, getFolderParents, createFolder } = useVirtualFileSystem();

  const [search, setSearch] = useState('');
  const [activeFolder, setActiveFolder] = useState<LibraryBrowserActiveFolder>('all');
  const [currentVFolderId, setCurrentVFolderId] = useState<string | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  /** Entreprise associée au dossier ouvert (comme la page /bibliotheque) ; sinon entreprise du job. */
  const effectiveCompanyId = useMemo(() => {
    if (!currentVFolderId) return companyId;
    let cur = folders.find((f) => f.id === currentVFolderId);
    while (cur) {
      if (cur.companyId) return cur.companyId;
      if (!cur.parentId) break;
      cur = folders.find((f) => f.id === cur.parentId);
    }
    return companyId;
  }, [currentVFolderId, folders, companyId]);

  const { data: companyTemplates = [] } = useQuery({
    queryKey: ['library-picker-templates', effectiveCompanyId, user?.id],
    queryFn: async () => {
      if (!user?.id || !effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('document_templates')
        .select('id, title, description, library_virtual_folder_id, updated_at')
        .eq('user_id', user.id)
        .eq('company_id', effectiveCompanyId)
        .eq('is_system_template', false)
        .eq('is_archived', false)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as CompanyTemplateRow[];
    },
    enabled: !!user?.id && !!effectiveCompanyId && open,
  });

  const { data: libraryImports = [] } = useQuery({
    queryKey: ['library-imports', effectiveCompanyId, user?.id, 'picker'],
    queryFn: async () => {
      if (!user?.id || !effectiveCompanyId) return [];
      const { data, error } = await supabase
        .from('document_templates')
        .select('id, title, description, library_virtual_folder_id, updated_at')
        .eq('user_id', user.id)
        .eq('company_id', effectiveCompanyId)
        .not('library_virtual_folder_id', 'is', null)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as CompanyTemplateRow[];
    },
    enabled: !!user?.id && !!effectiveCompanyId && open,
  });

  const { data: profileRefDocs = [] } = useQuery({
    queryKey: ['library-picker-refs', companyId, user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      let q = supabase
        .from('user_reference_documents')
        .select('*')
        .eq('user_id', user.id)
        .order('uploaded_at', { ascending: false });
      if (companyId) {
        q = q.or(`company_id.eq.${companyId},company_id.is.null`);
      } else {
        q = q.is('company_id', null);
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as UserReferenceDocument[];
    },
    enabled: !!user?.id && open,
  });

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setActiveFolder('all');
    setCurrentVFolderId(null);
    setIsCreatingFolder(false);
    setNewFolderName('');
  }, [open, contextDocTypeId]);

  const companyScopedDocs = useMemo(() => {
    if (!effectiveCompanyId) return [];
    return userDocs.filter((d) =>
      docBelongsToCompany(d as JobDocument & { company_id?: string | null }, effectiveCompanyId, jobs)
    );
  }, [userDocs, effectiveCompanyId, jobs]);

  const standaloneUserTemplates = useMemo(
    () => companyTemplates.filter((t) => !t.library_virtual_folder_id),
    [companyTemplates]
  );

  const libraryItems = useMemo(
    () =>
      buildLibraryBrowserItems({
        documentTypes: allDocumentTypes,
        libraryImports,
        standaloneUserTemplates,
        userDocs: companyScopedDocs,
      }),
    [libraryImports, standaloneUserTemplates, companyScopedDocs]
  );

  const filteredGridItems = useMemo(
    () => filterLibraryBrowserItems(libraryItems, search, activeFolder, currentVFolderId),
    [libraryItems, search, activeFolder, currentVFolderId]
  );

  const sortedGridItems = useMemo(() => {
    const arr = [...filteredGridItems];
    arr.sort((a, b) => {
      if (a.id === contextDocTypeId) return -1;
      if (b.id === contextDocTypeId) return 1;
      return a.title.localeCompare(b.title, 'fr');
    });
    return arr;
  }, [filteredGridItems, contextDocTypeId]);

  const qLower = search.trim().toLowerCase();

  const matchesSearch = useCallback(
    (title: string, extra?: string) => {
      if (!qLower) return true;
      return (
        title.toLowerCase().includes(qLower) || (extra && extra.toLowerCase().includes(qLower))
      );
    },
    [qLower]
  );

  const filteredProfileRefs = useMemo(() => {
    return profileRefDocs.filter((r) =>
      matchesSearch(r.file_name, r.document_type || '')
    );
  }, [profileRefDocs, matchesSearch]);

  /** Même racine que la page TemplateLibrary : une carte par entreprise (parentId null). */
  const subFoldersAtLibraryRoot = useMemo(
    () => folders.filter((f) => f.parentId === null),
    [folders]
  );

  const currentPath = currentVFolderId ? getFolderParents(currentVFolderId) : [];
  const currentSubFoldersList = currentVFolderId ? getSubFolders(currentVFolderId) : [];

  const handleCreateFolder = useCallback(async () => {
    if (!newFolderName.trim()) return;
    const parent = currentVFolderId;
    try {
      await createFolder(newFolderName.trim(), parent);
      toast.success('Dossier créé');
      setNewFolderName('');
      setIsCreatingFolder(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Impossible de créer le dossier');
    }
  }, [newFolderName, currentVFolderId, createFolder]);

  const finishPick = (pick: LibraryPickResult) => {
    onSelect(pick);
    onOpenChange(false);
    toast.success(`Inspiration : « ${pick.label} »`);
  };

  const handlePickCatalog = (typeId: string, title: string) => {
    finishPick({ templateId: typeId, label: title, kind: 'catalog' });
  };

  const handlePickUserDoc = (doc: JobDocument) => {
    finishPick({ templateId: doc.id, label: doc.title, kind: 'user_document' });
  };

  const handlePickTemplate = (t: CompanyTemplateRow) => {
    finishPick({ templateId: t.id, label: t.title, kind: 'user_template' });
  };

  const handlePickRef = (r: UserReferenceDocument) => {
    finishPick({ templateId: r.id, label: r.file_name, kind: 'reference_document' });
  };

  const handlePickBrowserItem = (item: LibraryBrowserItem) => {
    if (item.isStatic) {
      handlePickCatalog(item.id, item.title);
      return;
    }
    if (item.jobDocument) {
      handlePickUserDoc(item.jobDocument);
      return;
    }
    handlePickTemplate({
      id: item.id,
      title: item.title,
      description: item.description,
      library_virtual_folder_id: item.folder_id ?? null,
      updated_at: item.updated_at || new Date().toISOString(),
    });
  };

  const setTab = (id: LibraryBrowserActiveFolder) => {
    setActiveFolder(id);
    setCurrentVFolderId(null);
    if (id !== 'company') setIsCreatingFolder(false);
  };

  const showCompanyRootExplorer =
    activeFolder === 'company' && !currentVFolderId && companies.length > 0;

  const showCompanyNestedExplorer = activeFolder === 'company' && !!currentVFolderId;

  const showCardGrid =
    activeFolder !== 'profile' &&
    !(activeFolder === 'company' && !currentVFolderId) &&
    sortedGridItems.length > 0;

  const showEmptyGrid =
    activeFolder !== 'profile' &&
    !(activeFolder === 'company' && !currentVFolderId) &&
    sortedGridItems.length === 0 &&
    !(activeFolder === 'all' && filteredProfileRefs.length > 0);

  const sectionLabel = (text: string) => (
    <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 pt-2 pb-1">{text}</p>
  );

  const renderProfileRow = (r: UserReferenceDocument) => (
    <div key={r.id} className="relative group/card">
      <button
        type="button"
        onClick={() => handlePickRef(r)}
        className={cn(
          'w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3',
          selectedTemplateId === r.id
            ? 'border-primary bg-primary/5 shadow-sm'
            : 'border-slate-200 bg-white hover:border-primary/25'
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-black text-slate-800 text-sm truncate">{r.file_name}</p>
            <Badge
              variant="secondary"
              className="h-5 px-2 text-[8px] font-black uppercase shrink-0 bg-slate-100 text-slate-600"
            >
              Profil
            </Badge>
          </div>
          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
              <Icon name="event" className="h-3 w-3" />
              {new Date(r.uploaded_at).toISOString().slice(0, 10)}
            </span>
          </div>
        </div>
        <div
          className={cn(
            'h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0',
            selectedTemplateId === r.id
              ? 'bg-primary border-primary text-primary-foreground'
              : 'border-slate-300 bg-white'
          )}
        >
          {selectedTemplateId === r.id && <Icon name="check" className="h-4 w-4" />}
        </div>
      </button>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[calc(100%-2rem)] rounded-2xl border border-slate-200 shadow-2xl p-0 gap-0 overflow-hidden max-h-[min(90vh,820px)] flex flex-col">
        <DialogHeader className="p-5 pb-4 border-b border-slate-100 bg-white shrink-0 space-y-0">
          <div className="flex items-start gap-3 pr-8">
            <div className="h-10 w-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Icon name="book_open" className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-black text-slate-900 leading-tight text-left">
                Bibliothèque : {contextDocTitle}
              </DialogTitle>
              <DialogDescription className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1 text-left leading-snug">
                Modèles d&apos;inspiration — même vue que la bibliothèque (catalogue, dossiers entreprise,
                documents)
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-4 py-3 bg-white border-b border-slate-100 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Input
                placeholder="Rechercher un modèle..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-12 rounded-2xl border-slate-200 shadow-sm focus-visible:ring-2 focus-visible:ring-ring text-sm"
              />
              <Icon
                name="search"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none"
              />
            </div>
            {activeFolder === 'company' && (
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-12 w-12 shrink-0 rounded-2xl border-slate-200"
                disabled={companies.length === 0}
                onClick={() => {
                  if (companies.length === 0) {
                    toast.info('Créez une entreprise pour gérer les dossiers');
                    return;
                  }
                  setIsCreatingFolder(true);
                }}
              >
                <Icon name="create_new_folder" className="h-5 w-5 text-slate-600" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100/50 rounded-2xl w-full sm:w-fit border border-slate-200/50">
            {LIBRARY_BROWSER_TABS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setTab(cat.id)}
                className={cn(
                  'px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2',
                  activeFolder === cat.id
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-[1.02]'
                    : 'text-slate-600 hover:bg-white hover:shadow-sm'
                )}
              >
                <Icon name={cat.icon} className="h-4 w-4" />
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50/50 p-4 space-y-4">
          {activeFolder === 'company' && companies.length === 0 && (
            <p className="text-center text-sm text-slate-500 py-4">
              Aucune entreprise sur le compte. Ajoutez-en une pour utiliser les dossiers entreprise.
            </p>
          )}

          {activeFolder === 'all' && (
            <>
              {sectionLabel('Profil — références IA')}
              {filteredProfileRefs.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2">Aucune référence enregistrée sur le profil.</p>
              ) : (
                <div className="space-y-2">{filteredProfileRefs.map((r) => renderProfileRow(r))}</div>
              )}
            </>
          )}

          {activeFolder === 'profile' && (
            <>
              {sectionLabel('Documents de référence (profil)')}
              {filteredProfileRefs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Aucun document dans Paramètres → Personnalisation IA. Ajoutez-en pour les retrouver ici.
                </p>
              ) : (
                <div className="space-y-2">{filteredProfileRefs.map((r) => renderProfileRow(r))}</div>
              )}
            </>
          )}

          {showCompanyRootExplorer && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {subFoldersAtLibraryRoot.map((sub) => (
                <LibraryFolderCardRow
                  key={sub.id}
                  listVariant="root"
                  sub={sub}
                  pickerMode
                  onOpen={() => setCurrentVFolderId(sub.id)}
                  onDuplicate={() => {}}
                  onDelete={() => {}}
                />
              ))}
              {isCreatingFolder ? (
                <div className="flex flex-col gap-2 p-3 rounded-[20px] border-2 border-dashed border-primary/40 bg-primary/5">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Nom du dossier..."
                    className="h-8 px-3 text-xs font-bold rounded-lg border-slate-200"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && void handleCreateFolder()}
                  />
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => void handleCreateFolder()} className="h-7 w-full text-[10px] font-black">
                      Créer
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setIsCreatingFolder(false)} className="h-7 w-7 text-slate-400 hover:text-red-500">
                      <Icon name="close" className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsCreatingFolder(true)}
                  className="flex items-center gap-3 p-4 rounded-[20px] border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-primary/5 transition-all text-slate-400 hover:text-primary min-h-[5.5rem]"
                >
                  <Icon name="create_new_folder" className="h-5 w-5" />
                  <span className="text-[11px] font-black uppercase">Nouveau dossier</span>
                </button>
              )}
            </div>
          )}

          {showCompanyRootExplorer && subFoldersAtLibraryRoot.length === 0 && !isCreatingFolder && (
            <p className="text-xs text-slate-500 text-center py-2">Aucune entreprise à afficher.</p>
          )}

          {showCompanyNestedExplorer && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setCurrentVFolderId(null)}
                  className="text-slate-500 font-bold border border-slate-200 shrink-0"
                >
                  <Icon name="home" className="h-4 w-4" />
                </Button>
                {currentPath.map((folder, index) => (
                  <div key={folder.id} className="flex items-center gap-2 shrink-0">
                    <Icon name="chevron_right" className="h-4 w-4 text-slate-300" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentVFolderId(folder.id)}
                      className={cn(
                        'font-black tracking-tight uppercase text-[10px] shrink-0',
                        index === currentPath.length - 1
                          ? 'bg-secondary text-primary hover:bg-secondary/80'
                          : 'text-slate-500 hover:text-slate-900'
                      )}
                    >
                      <Icon
                        name={
                          folder.isSystem
                            ? folder.systemType?.includes('job')
                              ? 'folder_shared'
                              : 'folder_special'
                            : 'folder'
                        }
                        className="h-3.5 w-3.5 mr-1"
                      />
                      {folder.name}
                    </Button>
                  </div>
                ))}
              </div>

              <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Icon name="snippet_folder" className="h-4 w-4" /> Sous-dossiers
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {currentSubFoldersList.map((sub) => (
                    <LibraryFolderCardRow
                      key={sub.id}
                      listVariant="nested"
                      sub={sub}
                      pickerMode
                      onOpen={() => setCurrentVFolderId(sub.id)}
                      onDuplicate={() => {}}
                      onDelete={() => {}}
                    />
                  ))}
                  {isCreatingFolder ? (
                    <div className="flex flex-col gap-2 p-3 rounded-[20px] border-2 border-dashed border-primary/40 bg-primary/5">
                      <input
                        type="text"
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        placeholder="Nom du dossier..."
                        className="h-8 px-3 text-xs font-bold rounded-lg border-slate-200"
                        autoFocus
                        onKeyDown={(e) => e.key === 'Enter' && void handleCreateFolder()}
                      />
                      <div className="flex items-center gap-2">
                        <Button size="sm" onClick={() => void handleCreateFolder()} className="h-7 w-full text-[10px] font-black">
                          Créer
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => setIsCreatingFolder(false)} className="h-7 w-7 text-slate-400 hover:text-red-500">
                          <Icon name="close" className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsCreatingFolder(true)}
                      className="flex items-center gap-3 p-4 rounded-[20px] border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-primary/5 transition-all text-slate-400 hover:text-primary min-h-[5.5rem]"
                    >
                      <Icon name="create_new_folder" className="h-5 w-5" />
                      <span className="text-[11px] font-black uppercase">Nouveau dossier</span>
                    </button>
                  )}
                </div>
                {currentSubFoldersList.length === 0 && !isCreatingFolder && (
                  <p className="text-xs text-slate-400 text-center py-3">Aucun sous-dossier.</p>
                )}
              </div>
            </div>
          )}

          {showCardGrid && (
            <>
              {activeFolder === 'all'
                ? sectionLabel('Modèles et documents')
                : sectionLabel('Sélection')}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedGridItems.map((item) => (
                  <LibraryTemplatePickerCard
                    key={item.id}
                    item={item}
                    selected={selectedTemplateId === item.id}
                    onPick={() => handlePickBrowserItem(item)}
                  />
                ))}
              </div>
            </>
          )}

          {showEmptyGrid && activeFolder !== 'profile' && (
            <div className="py-12 text-center space-y-2">
              <Icon name="search_off" className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-slate-500 font-bold text-sm">Aucun modèle trouvé</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Modifiez la recherche ou l&apos;onglet, ou ouvrez un dossier entreprise.
              </p>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-100/80 border-t border-slate-200 flex justify-end shrink-0">
          <Button
            type="button"
            variant="ghost"
            className="text-sm font-bold text-primary hover:text-primary/90"
            onClick={() => onOpenChange(false)}
          >
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
