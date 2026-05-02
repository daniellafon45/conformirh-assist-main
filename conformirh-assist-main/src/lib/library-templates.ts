import { supabase } from '@/lib/supabase';
import { syncTemplatesToCompany } from '@/lib/user-sync';
import { allDocumentTypes } from '@/lib/document-types';

/** Lignes non archivées : `is_archived` null ou false (données héritées). */
export const LIBRARY_NOT_ARCHIVED = 'is_archived.is.null,is_archived.eq.false';

export type LibraryTemplate = {
  id: string;
  title: string;
  document_type: string;
  description: string | null;
  is_user_created: boolean | null;
  is_mandatory: boolean | null;
  law_reference: string | null;
  law_note: string | null;
  admin_template_id: string | null;
  source_document_id: string | null;
  brand_primary_color: string | null;
  company_id: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type LibraryEmptyReason = 'admin_templates_missing' | 'no_company' | null;

/**
 * Fusionne les lignes `document_templates` utilisateur avec le catalogue applicatif (`allDocumentTypes`).
 * Garantit l’affichage de tous les types de modèles même si la sync DB n’a pas encore créé de lignes.
 * Les entrées catalogue utilisent `id === document_type` (ex. contrat-travail), reconnues par DocumentEditor.
 */
export function mergeLibraryTemplatesWithCatalog(db: LibraryTemplate[]): LibraryTemplate[] {
  const byType = new Map<string, LibraryTemplate>();
  for (const row of db) {
    const dt = row.document_type;
    if (!dt) continue;
    const cur = byType.get(dt);
    if (!cur) {
      byType.set(dt, row);
      continue;
    }
    const prefer = (row.updated_at || '') > (cur.updated_at || '') ? row : cur;
    byType.set(dt, prefer);
  }

  const merged: LibraryTemplate[] = [];
  for (const def of allDocumentTypes) {
    const existing = byType.get(def.id);
    if (existing) {
      merged.push(existing);
      byType.delete(def.id);
    } else {
      merged.push({
        id: def.id,
        title: def.title,
        document_type: def.id,
        description: def.description ?? null,
        is_user_created: false,
        is_mandatory: def.isRequired ?? null,
        law_reference: null,
        law_note: def.legalNote ?? null,
        admin_template_id: null,
        source_document_id: null,
        brand_primary_color: null,
        company_id: null,
        created_at: null,
        updated_at: null,
      });
    }
  }
  const rest = [...byType.values()].sort((a, b) =>
    (a.document_type || '').localeCompare(b.document_type || '')
  );
  merged.push(...rest);
  return merged;
}

/** Nombre de lignes après fusion (catalogue + types personnalisés hors catalogue). */
export function mergedLibraryCountFromDocumentTypes(dbTypes: string[]): number {
  const catalogIds = new Set(allDocumentTypes.map((d) => d.id));
  const extras = dbTypes.filter((t) => !!t && !catalogIds.has(t));
  return allDocumentTypes.length + extras.length;
}

export async function fetchLibraryTemplates(userId: string): Promise<{ data: LibraryTemplate[]; count: number }> {
  const { data, error, count } = await supabase
    .from('document_templates')
    .select(
      `
      id,
      title,
      document_type,
      description,
      is_user_created,
      is_mandatory,
      law_reference,
      law_note,
      admin_template_id,
      source_document_id,
      brand_primary_color,
      company_id,
      created_at,
      updated_at
    `,
      { count: 'exact' }
    )
    .eq('user_id', userId)
    .eq('is_system_template', false)
    .or(LIBRARY_NOT_ARCHIVED)
    .order('document_type', { ascending: true });

  if (error) {
    console.error('fetchLibraryTemplates error:', error);
    return { data: [], count: 0 };
  }

  return { data: (data || []) as LibraryTemplate[], count: count ?? (data?.length ?? 0) };
}

export async function ensureLibraryTemplates(userId: string): Promise<{
  emptyReason: LibraryEmptyReason;
  refetch: { data: LibraryTemplate[]; count: number } | null;
}> {
  const { count, error: countErr } = await supabase
    .from('document_templates')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_system_template', false)
    .or(LIBRARY_NOT_ARCHIVED);

  if (countErr) {
    console.error('ensureLibraryTemplates count error:', countErr);
    return { emptyReason: null, refetch: null };
  }

  if ((count ?? 0) > 0) {
    return { emptyReason: null, refetch: null };
  }

  const { count: adminCount, error: adminErr } = await supabase
    .from('document_templates')
    .select('id', { count: 'exact', head: true })
    .eq('is_system_template', true)
    .or(LIBRARY_NOT_ARCHIVED);

  if (adminErr) {
    console.error('ensureLibraryTemplates admin count error:', adminErr);
    return { emptyReason: null, refetch: null };
  }

  if ((adminCount ?? 0) === 0) {
    return { emptyReason: 'admin_templates_missing', refetch: null };
  }

  const { data: companies, error: compErr } = await supabase.from('companies').select('id').eq('user_id', userId);

  if (compErr) {
    console.error('ensureLibraryTemplates companies error:', compErr);
    return { emptyReason: null, refetch: null };
  }

  if (!companies?.length) {
    return { emptyReason: 'no_company', refetch: null };
  }

  try {
    for (const company of companies) {
      await syncTemplatesToCompany(userId, company.id);
    }
  } catch (e) {
    console.error('ensureLibraryTemplates sync error:', e);
    return { emptyReason: null, refetch: await fetchLibraryTemplates(userId) };
  }

  const refetch = await fetchLibraryTemplates(userId);
  return { emptyReason: null, refetch };
}

export async function loadDocumentTabCounts(userId: string): Promise<{
  all: number;
  pending: number;
  complete: number;
  error: number;
  library: number;
  generated: number;
}> {
  const [jobDocsRes, templatesTypesRes] = await Promise.all([
    supabase.from('job_documents').select('status, source').eq('user_id', userId),
    supabase
      .from('document_templates')
      .select('document_type')
      .eq('user_id', userId)
      .eq('is_system_template', false)
      .or(LIBRARY_NOT_ARCHIVED),
  ]);

  const docs = jobDocsRes.data || [];
  if (jobDocsRes.error) {
    console.error('loadDocumentTabCounts job_documents:', jobDocsRes.error);
  }
  if (templatesTypesRes.error) {
    console.error('loadDocumentTabCounts document_templates:', templatesTypesRes.error);
  }

  const dbTypes = [
    ...new Set(
      (templatesTypesRes.data || [])
        .map((r: { document_type: string | null }) => r.document_type)
        .filter((t): t is string => !!t)
    ),
  ];
  const libraryCount = mergedLibraryCountFromDocumentTypes(dbTypes);

  return {
    all: docs.length + libraryCount,
    pending: docs.filter((d: { status: string }) => d.status === 'pending' || d.status === 'generating').length,
    complete: docs.filter((d: { status: string }) => d.status === 'complete').length,
    error: docs.filter((d: { status: string }) => d.status === 'error').length,
    library: libraryCount,
    generated: docs.filter((d: { source: string }) => d.source === 'generated').length,
  };
}
