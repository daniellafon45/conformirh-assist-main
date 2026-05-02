import type { DocumentTypeInfo } from '@/types/database';
import type { JobDocument } from '@/types/database';

/** Onglets alignés sur la page Bibliothèque (+ profil réservé à la modale). */
export type LibraryBrowserActiveFolder = 'all' | 'employee' | 'company' | 'hr' | 'profile';

export const LIBRARY_BROWSER_TABS: {
  id: LibraryBrowserActiveFolder;
  label: string;
  icon: string;
}[] = [
  { id: 'all', label: 'Tous', icon: 'apps' },
  { id: 'employee', label: 'Modèles Employé', icon: 'assignment_ind' },
  { id: 'company', label: 'Dossiers Entreprise', icon: 'folder_shared' },
  { id: 'hr', label: 'Disciplinaire & RH', icon: 'gavel' },
  { id: 'profile', label: 'Profil', icon: 'circle_user_round' },
];

export const LIBRARY_BROWSER_TABS_PAGE = LIBRARY_BROWSER_TABS.filter((t) => t.id !== 'profile');

export interface LibraryImportRow {
  id: string;
  title: string;
  description: string | null;
  library_virtual_folder_id: string | null;
  updated_at: string;
}

export interface LibraryBrowserItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  isStatic: boolean;
  isLibraryImport: boolean;
  document_type?: string;
  folder_id?: string | null;
  status?: string;
  is_base_model?: boolean;
  source?: JobDocument['source'];
  is_company_wide?: boolean;
  isEmployeeSpecific?: boolean;
  isRequired?: boolean;
  legalNote?: string;
  updated_at?: string;
  jobDocument?: JobDocument;
}

const HR_DOC_IDS = [
  'avertissement-disciplinaire',
  'plan-amelioration-performance',
  'lettre-fin-emploi',
  'renouvellement-contrat',
  'certificat-emploi',
  'evaluation-performance',
] as const;

export function buildLibraryBrowserItems({
  documentTypes,
  libraryImports,
  standaloneUserTemplates,
  userDocs,
}: {
  documentTypes: DocumentTypeInfo[];
  libraryImports: LibraryImportRow[];
  standaloneUserTemplates?: LibraryImportRow[];
  userDocs: JobDocument[];
}): LibraryBrowserItem[] {
  const importIds = new Set(libraryImports.map((t) => t.id));

  const staticItems: LibraryBrowserItem[] = documentTypes.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description || '',
    icon: t.icon,
    isStatic: true,
    isLibraryImport: false,
    document_type: t.id,
    folder_id: undefined,
    isEmployeeSpecific: t.isEmployeeSpecific,
    isRequired: t.isRequired,
    legalNote: t.legalNote,
  }));

  const importItems: LibraryBrowserItem[] = libraryImports.map((t) => ({
    id: t.id,
    title: t.title,
    description:
      t.description || 'Fichier importé · texte disponible pour l’IA · ouverture dans l’éditeur',
    icon: 'upload_file',
    isStatic: false,
    isLibraryImport: true,
    document_type: 'document-importe',
    folder_id: t.library_virtual_folder_id,
    status: 'complete',
    is_base_model: false,
    source: 'template',
    is_company_wide: true,
    updated_at: t.updated_at,
  }));

  const standalone = (standaloneUserTemplates ?? []).filter((t) => !importIds.has(t.id));
  const standaloneItems: LibraryBrowserItem[] = standalone.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description || 'Modèle enregistré dans votre bibliothèque',
    icon: 'description',
    isStatic: false,
    isLibraryImport: false,
    document_type: 'modele-utilisateur',
    folder_id: t.library_virtual_folder_id,
    status: 'complete',
    is_base_model: false,
    source: 'template',
    is_company_wide: true,
    updated_at: t.updated_at,
  }));

  const docItems: LibraryBrowserItem[] = userDocs.map((d) => ({
    id: d.id,
    title: d.title,
    description: `Document ${d.status === 'complete' ? 'généré' : 'en cours'} · Mis à jour le ${new Date(d.updated_at).toLocaleDateString()}`,
    icon: 'description',
    isStatic: false,
    isLibraryImport: false,
    document_type: d.document_type,
    folder_id: (d as JobDocument & { folder_id?: string | null }).folder_id,
    status: d.status,
    is_base_model: d.is_base_model,
    source: d.source,
    is_company_wide: d.is_company_wide,
    jobDocument: d,
  }));

  return [...staticItems, ...importItems, ...standaloneItems, ...docItems];
}

export function filterLibraryBrowserItems(
  items: LibraryBrowserItem[],
  search: string,
  activeFolder: LibraryBrowserActiveFolder,
  currentVFolderId: string | null
): LibraryBrowserItem[] {
  const q = search.trim().toLowerCase();

  return items.filter((item) => {
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q);

    if (currentVFolderId) {
      return matchesSearch && item.folder_id === currentVFolderId;
    }

    if (activeFolder === 'profile') {
      return false;
    }

    let matchesCategory = false;

    if (activeFolder === 'all') {
      matchesCategory = true;
    } else if (activeFolder === 'employee') {
      matchesCategory =
        !!item.isEmployeeSpecific &&
        !['avertissement-disciplinaire', 'plan-amelioration-performance', 'lettre-fin-emploi'].includes(
          item.id
        );
    } else if (activeFolder === 'hr') {
      matchesCategory = HR_DOC_IDS.includes(item.id as (typeof HR_DOC_IDS)[number]);
    } else if (activeFolder === 'company') {
      matchesCategory = !item.isEmployeeSpecific;
    } else {
      matchesCategory = true;
    }

    return matchesSearch && matchesCategory;
  });
}

export function isLibraryModelCard(item: {
  isStatic?: boolean;
  isLibraryImport?: boolean;
  is_base_model?: boolean;
  source?: JobDocument['source'];
  is_company_wide?: boolean;
}): boolean {
  if (item.isLibraryImport) return false;
  if (item.isStatic) return true;
  return (
    !!item.is_base_model ||
    item.source === 'template' ||
    (item.source === 'generated' && !!item.is_company_wide)
  );
}
