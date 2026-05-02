import { useMemo } from 'react';
import { useJobs } from './useJobs';
import { useDocuments } from './useDocuments';
import { useCompany } from './useCompany';
import { useFolders } from './useFolders';
import {
  COMPANY_REFERENCE_MODELS_FOLDER_NAME,
  companyReferenceModelsVirtualFolderId,
} from '@/lib/company-reference-models-folder';

export interface VFolder {
  id: string;
  name: string;
  parentId: string | null;
  isSystem: boolean;
  systemType?:
    | 'company-root'
    | 'company-rh'
    | 'company-sst'
    | 'company-reference-models'
    | 'job-root'
    | 'job-rh'
    | 'job-offre'
    | 'job-contrat';
  jobId?: string;
  companyId?: string;
  count?: number; // Visual count of documents inside (direct or indirect)
}

export function useVirtualFileSystem() {
  const { jobs } = useJobs(true);
  const { documents } = useDocuments(undefined, { allCompanies: true });
  const { companies, activeCompanyId } = useCompany();
  const {
    folders: dbFolders,
    createFolder: saveFolderToDb,
    deleteFolder: removeFolderFromDb,
    duplicateFolder: copyFolderInDb,
  } = useFolders();

  const folders = useMemo(() => {
    const list: VFolder[] = [];

    // 1. Company roots + system folders (toutes les entreprises du profil — bibliothèque multi-société)
    companies.forEach((company) => {
      const companyRootId = `comp-${company.id}`;
      list.push({
        id: companyRootId,
        name: company.name || 'Mon Entreprise',
        parentId: null,
        isSystem: true,
        systemType: 'company-root',
        companyId: company.id,
      });
      list.push({ id: `comp-rh-${company.id}`, name: 'Politiques & Documents RH', parentId: companyRootId, isSystem: true, systemType: 'company-rh', companyId: company.id });
      list.push({ id: `comp-sst-${company.id}`, name: 'SST & Prévention', parentId: companyRootId, isSystem: true, systemType: 'company-sst', companyId: company.id });
      list.push({
        id: companyReferenceModelsVirtualFolderId(company.id),
        name: COMPANY_REFERENCE_MODELS_FOLDER_NAME,
        parentId: companyRootId,
        isSystem: true,
        systemType: 'company-reference-models',
        companyId: company.id,
      });
    });
    
    // 3. For each Job, create systematic folders
    jobs.forEach(job => {
      const jobName = job.is_generic ? (job.role_title || 'Poste sans titre') : `${job.employee_first_name || ''} ${job.employee_last_name || ''}`.trim() || 'Employé non nommé';
      const jobRootId = `job-${job.id}`;
      const companyRootId = `comp-${job.company_id}`;

      // Job Root
      list.push({
        id: jobRootId,
        name: `Dossier: ${jobName}`,
        parentId: companyRootId, // Child of the company
        isSystem: true,
        systemType: 'job-root',
        jobId: job.id
      });

      // Systematic sub-folders per job
      list.push({ id: `${jobRootId}-rh`, name: 'Documents RH', parentId: jobRootId, isSystem: true, systemType: 'job-rh', jobId: job.id });
      list.push({ id: `${jobRootId}-offre`, name: "Offres d'emplois & Pré-embauche", parentId: jobRootId, isSystem: true, systemType: 'job-offre', jobId: job.id });
      list.push({ id: `${jobRootId}-contrat`, name: 'Contrats & Ententes', parentId: jobRootId, isSystem: true, systemType: 'job-contrat', jobId: job.id });
    });

    // 4. Dossiers base — sauf le dossier canonique « Documents modèles chargés » (déjà exposé en virtuel comp-refmodels-*)
    dbFolders.forEach((folder) => {
      const p = folder.parent_id || '';
      if (
        folder.name === COMPANY_REFERENCE_MODELS_FOLDER_NAME &&
        folder.company_id &&
        p === `comp-${folder.company_id}`
      ) {
        return;
      }
      list.push({
        id: folder.id,
        name: folder.name,
        parentId: folder.parent_id || null,
        isSystem: false,
        companyId: folder.company_id,
      });
    });

    return list;
  }, [companies, jobs, dbFolders]);

  const createFolder = async (name: string, parentId: string | null) => {
    // If we're creating a folder inside a system company-tree, 
    // we should ideally associate it with that company
    const parentFolder = folders.find((f) => f.id === parentId);
    const companyId =
      parentFolder?.companyId || activeCompanyId || companies[0]?.id;
    
    // Check if parentId is a system ID (like comp-123 or job-123)
    // Actually, we'll just store the parentId exactly as is
    const newFolder = await saveFolderToDb({
      name,
      parent_id: parentId as any,
      company_id: companyId
    });
    return newFolder.id;
  };

  const deleteFolder = async (id: string) => removeFolderFromDb(id);

  const duplicateFolder = async (id: string) => copyFolderInDb(id);

  const getSubFolders = (parentId: string | null) => {
    return folders.filter(f => f.parentId === parentId);
  };

  const getFolderParents = (folderId: string): VFolder[] => {
    const arr: VFolder[] = [];
    let current = folders.find(f => f.id === folderId);
    while (current) {
      arr.unshift(current);
      current = folders.find(f => f.id === current!.parentId);
    }
    return arr;
  };

  // Maps documents to their folder and determines counts
  const categorizeDocument = (doc: any): string => {
    if (!companies.length) return '';

    if (doc.is_company_wide || !doc.job_id) {
      // Company wide docs
      const sstKeywords = ['sst', 'accident', 'prevention'];
      const cid = doc.company_id || jobs.find(j => j.id === doc.job_id)?.company_id;
      if (!cid) return '';
      if (sstKeywords.some(k => (doc.document_type || '').includes(k))) {
        return `comp-sst-${cid}`;
      }
      return `comp-rh-${cid}`;
    }

    // Job specific docs
    const jobRootId = `job-${doc.job_id}`;
    const offreKeys = ['offre', 'verification'];
    const contratKeys = ['contrat', 'entente', 'nda', 'fin-emploi'];
    
    if (offreKeys.some(k => (doc.document_type || '').includes(k))) return `${jobRootId}-offre`;
    if (contratKeys.some(k => (doc.document_type || '').includes(k))) return `${jobRootId}-contrat`;
    
    return `${jobRootId}-rh`;
  };

  const getFolderDocuments = (folderId: string) => {
    // Return all documents that map directly to this folder,
    // OR recursively return documents from all subfolders.
    // For a file manager, usually clicking a folder shows ONLY direct contents.
    // However, if we click a job root, maybe it shows nothing, because they are inside subfolders!
    return documents.filter(doc => categorizeDocument(doc) === folderId);
  };

  return {
    folders,
    createFolder,
    deleteFolder,
    duplicateFolder,
    getSubFolders,
    getFolderParents,
    getFolderDocuments,
    categorizeDocument,
    companyRootId: activeCompanyId ? `comp-${activeCompanyId}` : null,
  };
}
