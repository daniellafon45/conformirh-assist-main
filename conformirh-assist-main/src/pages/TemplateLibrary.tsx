import { Icon } from '@/components/ui/icon';
import { allDocumentTypes } from '@/lib/document-types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useCompany } from '@/hooks/useCompany';
import { useVirtualFileSystem } from '@/hooks/useVirtualFileSystem';
import { useDocuments } from '@/hooks/useDocuments';
import type { JobDocument, UserReferenceDocument } from '@/types/database';
import {
  COMPANY_REFERENCE_MODELS_FOLDER_NAME,
  ensureCompanyReferenceModelsFolder,
  parseCompanyIdFromReferenceModelsVirtualFolder,
} from '@/lib/company-reference-models-folder';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { extractTextFromFile } from '@/lib/file-parser';
import { LibraryFolderAssistantDialog } from '@/components/LibraryFolderAssistantDialog';
import { LibraryFolderCardRow } from '@/components/library/LibraryExplorerUi';
import {
  buildLibraryBrowserItems,
  filterLibraryBrowserItems,
  isLibraryModelCard,
  LIBRARY_BROWSER_TABS_PAGE,
  type LibraryBrowserActiveFolder,
} from '@/lib/library-browser-items';

export function TemplateLibraryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { activeCompany: company } = useCompany();
  const {
    folders: vfsFolders,
    getSubFolders,
    getFolderParents,
    createFolder,
    deleteFolder,
    duplicateFolder,
  } = useVirtualFileSystem();
  const { documents: userDocs } = useDocuments(undefined, { allCompanies: true });
  
  const [search, setSearch] = useState('');
  const [activeFolder, setActiveFolder] = useState<LibraryBrowserActiveFolder>('all');
  
  // File System State
  const [currentVFolderId, setCurrentVFolderId] = useState<string | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const libraryFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingLibrary, setUploadingLibrary] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPreselectId, setAssistantPreselectId] = useState<string | null>(null);

  const { data: libraryImports = [] } = useQuery({
    queryKey: ['library-imports', company?.id, user?.id],
    queryFn: async () => {
      if (!user?.id || !company?.id) return [];
      const { data, error } = await supabase
        .from('document_templates')
        .select('id, title, description, content_markdown, library_virtual_folder_id, updated_at, created_at')
        .eq('user_id', user.id)
        .eq('company_id', company.id)
        .not('library_virtual_folder_id', 'is', null)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user?.id && !!company?.id,
  });

  const currentFolderLabel = useMemo(() => {
    if (!currentVFolderId) return 'Bibliothèque';
    return vfsFolders.find((f) => f.id === currentVFolderId)?.name ?? 'Dossier';
  }, [currentVFolderId, vfsFolders]);

  const isLibraryDbFolderId = useMemo(
    () =>
      !!currentVFolderId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(currentVFolderId),
    [currentVFolderId]
  );

  const refModelsCompanyId = useMemo(
    () => parseCompanyIdFromReferenceModelsVirtualFolder(currentVFolderId),
    [currentVFolderId]
  );

  const showFolderRefDocsPanel =
    !!user?.id &&
    activeFolder === 'company' &&
    (isLibraryDbFolderId || !!refModelsCompanyId);

  useEffect(() => {
    if (!user?.id || !refModelsCompanyId) return;
    void ensureCompanyReferenceModelsFolder(supabase, user.id, refModelsCompanyId).then(() => {
      void queryClient.invalidateQueries({ queryKey: ['folders'] });
      void queryClient.invalidateQueries({
        queryKey: ['folder-reference-documents', currentVFolderId, user.id],
      });
    });
  }, [refModelsCompanyId, user?.id, currentVFolderId, queryClient]);

  const { data: folderRefDocs = [] } = useQuery({
    queryKey: ['folder-reference-documents', currentVFolderId, user?.id],
    queryFn: async () => {
      if (!user?.id || !currentVFolderId) return [];

      let folderUuid: string | null = null;

      if (isLibraryDbFolderId) {
        folderUuid = currentVFolderId;
      } else if (refModelsCompanyId) {
        const { data: row, error: foldErr } = await supabase
          .from('folders')
          .select('id')
          .eq('user_id', user.id)
          .eq('company_id', refModelsCompanyId)
          .eq('parent_id', `comp-${refModelsCompanyId}`)
          .eq('name', COMPANY_REFERENCE_MODELS_FOLDER_NAME)
          .maybeSingle();
        if (foldErr) throw foldErr;
        folderUuid = (row?.id as string) ?? null;
      }

      if (!folderUuid) return [];

      const { data, error } = await supabase
        .from('user_reference_documents')
        .select('*')
        .eq('user_id', user.id)
        .eq('folder_id', folderUuid)
        .order('uploaded_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as UserReferenceDocument[];
    },
    enabled: showFolderRefDocsPanel,
  });

  const assistantDocumentsInFolder = useMemo(() => {
    if (!currentVFolderId) return [];
    return libraryImports
      .filter((row) => row.library_virtual_folder_id === currentVFolderId)
      .map((row) => ({
        id: row.id,
        title: row.title,
        content_markdown: row.content_markdown,
      }));
  }, [libraryImports, currentVFolderId]);

  const handleLibraryImportUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || !company?.id || !currentVFolderId) return;
    setUploadingLibrary(true);
    try {
      const extracted = await extractTextFromFile(file);
      const timestamp = Date.now();
      const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const storagePath = `${user.id}/library/${company.id}/${currentVFolderId}/${timestamp}-${safeName}`;
      const { error: upErr } = await supabase.storage.from('user-references').upload(storagePath, file);
      if (upErr) throw upErr;
      const baseName = file.name.replace(/\.[^.]+$/, '') || file.name;
      const md = `# ${baseName}\n\n> Document importé (${file.name}). Texte extrait pour l’assistant IA et l’édition dans ConformiRH.\n\n${extracted}`;
      const { data, error } = await supabase
        .from('document_templates')
        .insert({
          user_id: user.id,
          company_id: company.id,
          document_type: 'document-importe',
          title: baseName,
          description: `Import · ${file.name}`,
          content_markdown: md,
          tiptap_json: null,
          layout_type: 'generic',
          is_system_template: false,
          is_user_created: true,
          is_archived: false,
          admin_template_id: null,
          dynamic_parts_applied: false,
          generated_at: new Date().toISOString(),
          version: 1,
          library_virtual_folder_id: currentVFolderId,
          import_storage_path: storagePath,
        } as Record<string, unknown>)
        .select('id')
        .single();
      if (error || !data?.id) throw error ?? new Error('Enregistrement impossible');
      await queryClient.invalidateQueries({ queryKey: ['library-imports', company.id] });
      toast.success('Document importé');
      navigate(`/documents/templates/${data.id}/edit`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Import impossible');
    } finally {
      setUploadingLibrary(false);
    }
  };

  const libraryItems = useMemo(
    () =>
      buildLibraryBrowserItems({
        documentTypes: allDocumentTypes,
        libraryImports,
        standaloneUserTemplates: [],
        userDocs,
      }),
    [libraryImports, userDocs]
  );

  const filteredTemplates = useMemo(
    () =>
      filterLibraryBrowserItems(libraryItems, search, activeFolder, currentVFolderId),
    [libraryItems, search, activeFolder, currentVFolderId]
  );

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    
    // Si currentVFolderId est null, ça va créer un dossier à la racine (dossier indépendant)
    createFolder(newFolderName.trim(), currentVFolderId);
    setNewFolderName('');
    setIsCreatingFolder(false);
    toast.success('Dossier créé avec succès');
  };

  const currentPath = currentVFolderId ? getFolderParents(currentVFolderId) : [];
  const currentSubFoldersList = currentVFolderId ? getSubFolders(currentVFolderId) : [];

  const adjustFolderNavAfterDelete = (deletedIds: string[]) => {
    const deletedSet = new Set(deletedIds);
    let nav: string | null = currentVFolderId;
    while (nav && deletedSet.has(nav)) {
      const vf = vfsFolders.find((f) => f.id === nav);
      nav = vf?.parentId ?? null;
    }
    setCurrentVFolderId(nav);
  };

  const handleDuplicateFolder = async (folderId: string) => {
    try {
      await duplicateFolder(folderId);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Impossible de dupliquer le dossier');
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    if (
      !window.confirm(
        'Supprimer ce dossier personnalisé ? Les sous-dossiers éventuels seront aussi supprimés. Les modèles restent dans la bibliothèque mais peuvent perdre leur association au dossier.'
      )
    ) {
      return;
    }
    try {
      const deletedIds = await deleteFolder(folderId);
      adjustFolderNavAfterDelete(deletedIds);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Impossible de supprimer le dossier');
    }
  };

  const createUserTemplate = async ({
    name,
    instructions,
  }: {
    name: string;
    instructions?: string;
  }) => {
    if (!user?.id) {
      toast.error('Session invalide');
      return;
    }
    if (!company?.id) {
      toast.error('Aucune entreprise active');
      return;
    }
    const baseContent = instructions
      ? `# ${name}\n\n## Instructions IA\n${instructions}\n\n## Contenu\n`
      : `# ${name}\n\n## Contenu\n`;
    const { data, error } = await supabase
      .from('document_templates')
      .insert({
        user_id: user.id,
        company_id: company.id,
        document_type: 'modele-utilisateur',
        title: name,
        description: instructions ? 'Créé avec IA' : 'Créé manuellement',
        content_markdown: baseContent,
        tiptap_json: `<h1>${name}</h1><p></p>`,
        layout_type: 'generic',
        is_system_template: false,
        is_user_created: true,
        is_archived: false,
        admin_template_id: null,
        dynamic_parts_applied: true,
        generated_at: new Date().toISOString(),
        version: 1,
      } as any)
      .select('id')
      .single();
    if (error || !data?.id) {
      toast.error("Impossible de créer le modèle");
      return;
    }
    toast.success('Modèle créé');
    navigate(`/documents/templates/${data.id}/edit`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex-1">
          <h1 className="text-3xl font-black flex items-center gap-3 text-foreground tracking-tight">
            <Icon name="local_library" className="h-8 w-8 text-primary"/> Bibliothèque de modèles
          </h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium leading-relaxed max-w-lg">
            Gérez vos documents d'embauche et politiques d'entreprise. Organisez-les par dossier pour une meilleure structure.
          </p>
          
          <div className="flex items-center gap-2 mt-6">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="h-10 rounded-xl font-black text-xs gap-2 px-6 shadow-lg shadow-primary/20">
                  <Icon name="add" className="h-4 w-4"/> Nouveau modèle
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="rounded-xl">
                <DropdownMenuItem
                  onSelect={async () => {
                    const name = window.prompt('Nom du modèle') || 'Nouveau modèle';
                    await createUserTemplate({ name });
                  }}
                >
                  <Icon name="edit" className="h-4 w-4 mr-2" /> Créer depuis zéro
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={async () => {
                    const name = window.prompt('Nom du modèle IA') || 'Modèle IA';
                    const instructions = window.prompt('Instructions IA') || '';
                    await createUserTemplate({ name, instructions });
                  }}
                >
                  <Icon name="auto_awesome" className="h-4 w-4 mr-2" /> Générer avec l'IA
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => toast.info('Import fichier à venir')}>
                  <Icon name="upload_file" className="h-4 w-4 mr-2" /> Importer un fichier
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/jobs/nouveau?mode=document">
                    <Icon name="article" className="h-4 w-4 mr-2" /> Nouveau document
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button 
              variant="outline" 
              className="h-10 rounded-xl border-slate-200 text-slate-600 font-bold text-xs gap-2 px-6 hover:bg-slate-50 transition-all active:scale-95" 
              onClick={() => {
                const name = window.prompt("Nom du nouveau dossier :");
                if (name) {
                  createFolder(name, currentVFolderId);
                  toast.success(`Dossier "${name}" créé`);
                }
              }}
            >
              <Icon name="create_new_folder" className="h-4 w-4"/> Nouveau dossier
            </Button>
          </div>
        </div>

        <div className="relative w-full md:w-80">
          <Input 
            placeholder="Rechercher un modèle..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-12 rounded-2xl border-slate-200 shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Icon name="search" className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100/50 rounded-2xl w-fit border border-slate-200/50">
        {LIBRARY_BROWSER_TABS_PAGE.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveFolder(cat.id)}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2",
              activeFolder === cat.id 
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-[1.02]" 
                : "text-slate-600 hover:bg-white hover:shadow-sm"
            )}
          >
            <Icon name={cat.icon} className="h-4 w-4" />
            {cat.label}
          </button>
        ))}
      </div>

      {/* Racine de l'explorateur (Quand on est dans le Dossier Entreprise et qu'aucun dossier n'est ouvert) */}
      {activeFolder === 'company' && !currentVFolderId && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-left-4 duration-500">
          {getSubFolders(null).map((sub) => (
            <LibraryFolderCardRow
              key={sub.id}
              listVariant="root"
              sub={sub}
              onOpen={() => setCurrentVFolderId(sub.id)}
              onDuplicate={() => void handleDuplicateFolder(sub.id)}
              onDelete={() => void handleDeleteFolder(sub.id)}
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
                onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
              />
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={handleCreateFolder} className="h-7 w-full text-[10px] font-black">Créer</Button>
                <Button size="icon" variant="ghost" onClick={() => setIsCreatingFolder(false)} className="h-7 w-7 text-slate-400 hover:text-red-500">
                  <Icon name="close" className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => setIsCreatingFolder(true)}
              className="flex items-center gap-3 p-4 rounded-[20px] border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-primary/5 transition-all text-slate-400 hover:text-primary"
            >
              <Icon name="create_new_folder" className="h-5 w-5" />
              <span className="text-[11px] font-black uppercase">Nouveau dossier</span>
            </button>
          )}
        </div>
      )}

      {/* Explorateur de dossiers (Quand on est à l'intérieur d'un dossier) */}
      {activeFolder === 'company' && currentVFolderId && (
        <div className="space-y-6 animate-in fade-in slide-in-from-left-2 pb-4">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            <Button variant="ghost" size="sm" onClick={() => setCurrentVFolderId(null)} className="text-slate-500 font-bold border border-slate-200">
              <Icon name="home" className="h-4 w-4" />
            </Button>
            {currentPath.map((folder, index) => (
              <div key={folder.id} className="flex items-center gap-2 shrink-0">
                <Icon name="chevron_right" className="h-4 w-4 text-slate-300" />
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setCurrentVFolderId(folder.id)}
                  className={cn("font-black tracking-tight uppercase text-[10px]", index === currentPath.length - 1 ? "bg-secondary text-primary hover:bg-secondary/80" : "text-slate-500 hover:text-slate-900")}
                >
                  <Icon name={folder.isSystem ? (folder.systemType?.includes('job') ? 'folder_shared' : 'folder_special') : 'folder'} className="h-3.5 w-3.5 mr-1" />
                  {folder.name}
                </Button>
              </div>
            ))}
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <input
              ref={libraryFileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={(ev) => void handleLibraryImportUpload(ev)}
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Icon name="snippet_folder" className="h-4 w-4" /> Sous-dossiers
              </h3>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  disabled={uploadingLibrary || !company?.id}
                  className="rounded-xl font-black text-[10px] uppercase gap-2 h-9"
                  onClick={() => libraryFileInputRef.current?.click()}
                >
                  {uploadingLibrary ? (
                    <>
                      <Icon name="loader2" className="h-3.5 w-3.5 animate-spin" />
                      Import…
                    </>
                  ) : (
                    <>
                      <Icon name="upload_file" className="h-3.5 w-3.5" />
                      Importer PDF / Word
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {currentSubFoldersList.map((sub) => (
                <LibraryFolderCardRow
                  key={sub.id}
                  listVariant="nested"
                  sub={sub}
                  onOpen={() => setCurrentVFolderId(sub.id)}
                  onDuplicate={() => void handleDuplicateFolder(sub.id)}
                  onDelete={() => void handleDeleteFolder(sub.id)}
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
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                  />
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={handleCreateFolder} className="h-7 w-full text-[10px] font-black">Créer</Button>
                    <Button size="icon" variant="ghost" onClick={() => setIsCreatingFolder(false)} className="h-7 w-7 text-slate-400 hover:text-red-500">
                      <Icon name="close" className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => setIsCreatingFolder(true)}
                  className="flex items-center gap-3 p-4 rounded-[20px] border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-primary/5 transition-all text-slate-400 hover:text-primary"
                >
                  <Icon name="create_new_folder" className="h-5 w-5" />
                  <span className="text-[11px] font-black uppercase">Nouveau dossier</span>
                </button>
              )}
            </div>
            
            {(currentSubFoldersList.length === 0 && !isCreatingFolder) && (
              <div className="py-4 text-center mt-4">
                <p className="text-xs text-slate-400">Ce dossier est vide.</p>
              </div>
            )}
          </div>

          {folderRefDocs.length > 0 && (
            <div className="mt-6 p-5 rounded-2xl border-2 border-dashed border-primary/25 bg-primary/5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Icon name="psychology" className="h-5 w-5 text-primary" />
                  {COMPANY_REFERENCE_MODELS_FOLDER_NAME}
                </p>
                {folderRefDocs[0]?.job_id && (
                  <Link
                    to={`/jobs/${folderRefDocs[0].job_id}`}
                    className="text-xs font-bold text-primary hover:underline shrink-0"
                  >
                    Ouvrir le dossier employé →
                  </Link>
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-bold uppercase">
                Fichiers fournis à la création du job — utilisés comme contexte pour la génération
              </p>
              <ul className="space-y-2">
                {folderRefDocs.map((ref) => (
                  <li
                    key={ref.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon name="description" className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs font-bold text-slate-800 truncate">{ref.file_name}</span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="shrink-0 h-8 text-[10px] font-bold gap-1"
                      onClick={async () => {
                        const { data, error } = await supabase.storage
                          .from('user-references')
                          .createSignedUrl(ref.file_path, 3600);
                        if (error || !data?.signedUrl) {
                          toast.error('Téléchargement impossible');
                          return;
                        }
                        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      <Icon name="download" className="h-3 w-3" />
                      Télécharger
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <LibraryFolderAssistantDialog
        open={assistantOpen}
        onOpenChange={(open) => {
          setAssistantOpen(open);
          if (!open) setAssistantPreselectId(null);
        }}
        documents={assistantDocumentsInFolder}
        folderLabel={currentFolderLabel}
        initialDocumentId={assistantPreselectId}
      />

      {(!currentVFolderId && activeFolder === 'company') || filteredTemplates.length === 0 ? (
        filteredTemplates.length === 0 && activeFolder !== 'company' && (
          <div className="py-20 text-center space-y-3">
            <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <Icon name="search_off" className="h-8 w-8 text-slate-300" />
            </div>
            <p className="text-slate-500 font-bold">Aucun modèle trouvé</p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto italic">Essayez de modifier votre recherche ou de changer de catégorie.</p>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => {
            const card = template as typeof template & {
              isStatic?: boolean;
              isLibraryImport?: boolean;
              is_base_model?: boolean;
              source?: JobDocument['source'];
              is_company_wide?: boolean;
              document_type?: string;
              isRequired?: boolean;
              legalNote?: string;
            };
            const libraryModel = isLibraryModelCard(card);

            return (
            <Card key={template.id} className="border-0 shadow-xl shadow-slate-200/40 hover:shadow-2xl hover:shadow-primary/20 transition-all duration-300 group cursor-pointer rounded-[24px] overflow-hidden flex flex-col">
              <CardContent className="p-6 flex flex-col h-full bg-white">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center justify-center h-14 w-14 rounded-2xl bg-secondary border border-primary/15 group-hover:bg-primary group-hover:border-primary transition-all duration-300 shadow-sm">
                    <Icon name={template.icon} className="h-7 w-7 text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <div className="flex items-center gap-1.5 focus-within:z-30">
                    {card.isRequired && (
                      <span className="text-[9px] px-2 py-1 rounded-full bg-red-50 text-red-600 font-black tracking-wider flex items-center gap-1 border border-red-100 shadow-sm">
                        <Icon name="priority_high" className="h-2.5 w-2.5" weight={900} />
                        OBLIGATOIRE
                      </span>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10"
                          onClick={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          <span className="sr-only">Plus d&apos;actions</span>
                          <Icon name="more_vert" className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-52 rounded-xl border-slate-100 py-1.5 shadow-xl z-[100]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!libraryModel && (
                          <DropdownMenuItem
                            className="text-[11px] font-bold gap-2 cursor-pointer"
                            onSelect={() => toast.info('Déplacement du document…')}
                          >
                            <Icon name="drive_file_move" className="h-3.5 w-3.5" /> Déplacer
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-[11px] font-bold gap-2 cursor-pointer"
                          onSelect={() => toast.info('Duplication en cours…')}
                        >
                          <Icon name="content_copy" className="h-3.5 w-3.5" /> Dupliquer
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-[11px] font-bold gap-2 cursor-pointer"
                          onSelect={() => toast.info('Copie vers un autre dossier…')}
                        >
                          <Icon name="copy_all" className="h-3.5 w-3.5" /> Copier vers…
                        </DropdownMenuItem>
                        {libraryModel ? (
                          <>
                            <DropdownMenuSeparator />
                            <div className="px-2 py-1.5 text-[10px] font-bold text-muted-foreground flex items-center gap-2">
                              <Icon name="lock" className="h-3 w-3 shrink-0" />
                              Déplacement et suppression désactivés pour les modèles de bibliothèque
                            </div>
                          </>
                        ) : (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-[11px] font-bold gap-2 text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
                              onSelect={() => toast.error('Suppression du document')}
                            >
                              <Icon name="delete" className="h-3.5 w-3.5" /> Supprimer
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <h3 className="font-black text-slate-900 group-hover:text-primary transition-colors text-lg tracking-tight mb-2 leading-tight">
                  {template.title}
                </h3>
                
                <p className="text-xs text-slate-500 leading-relaxed font-medium mb-4 line-clamp-2">
                  {template.description}
                </p>

                <div className="mt-auto space-y-4">
                  {card.legalNote && (
                    <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100 group-hover:bg-primary/5 group-hover:border-primary/15 transition-colors">
                      <p className="text-[10px] text-slate-600 group-hover:text-primary leading-snug font-bold italic flex items-start gap-1.5">
                        <Icon name="gavel" className="h-3 w-3 mt-0.5 shrink-0 opacity-50" />
                        {card.legalNote}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 mt-auto">
                    {card.isLibraryImport ? (
                      <>
                        <Link to={`/documents/templates/${template.id}/edit`} className="col-span-2 block w-full">
                          <Button className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] gap-1.5 transition-all shadow-sm active:scale-95 uppercase tracking-wider">
                            Ouvrir dans la plateforme <Icon name="arrow_forward" className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-10 rounded-xl bg-secondary hover:bg-secondary/80 text-primary border-primary/15 font-bold text-[10px] gap-1.5 uppercase tracking-wider"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAssistantPreselectId(String(template.id));
                            setAssistantOpen(true);
                          }}
                        >
                          <Icon name="auto_awesome" className="h-3.5 w-3.5" /> Assistant IA
                        </Button>
                        <Link to={`/documents/templates/${template.id}/edit`} className="block w-full">
                          <Button
                            variant="outline"
                            className="w-full h-10 rounded-xl border-slate-200 font-bold text-[10px] gap-1.5 uppercase tracking-wider"
                          >
                            Modifier <Icon name="edit" className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link to={card.isStatic ? `/jobs/nouveau?template=${card.document_type || template.id}` : `/documents/${template.id}`} className="block w-full">
                          <Button className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] gap-1.5 transition-all shadow-sm active:scale-95 uppercase tracking-wider">
                            {card.isStatic ? 'Utiliser' : 'Voir'} <Icon name="arrow_forward" className="h-3.5 w-3.5"/>
                          </Button>
                        </Link>
                        <Link to={card.isStatic ? `/documents/templates/${template.id}/edit` : `/documents/${template.id}`} className="block w-full">
                          <Button variant="outline" className="w-full h-10 rounded-xl bg-secondary hover:bg-secondary/80 text-primary border-primary/15 font-bold text-[10px] gap-1.5 transition-all active:scale-95 uppercase tracking-wider">
                            Modifier <Icon name="edit" className="h-3.5 w-3.5"/>
                          </Button>
                        </Link>
                      </>
                    )}
                  </div>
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
