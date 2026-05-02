import type { SupabaseClient } from '@supabase/supabase-js';

/** Dossier bibliothèque standard sous la racine virtuelle entreprise `comp-{companyId}`. */
export const COMPANY_REFERENCE_MODELS_FOLDER_NAME = 'Documents modèles chargés';

const REF_MODELS_V_PREFIX = 'comp-refmodels-';

/** Identifiant VFS affiché à côté de Politiques RH / SST (toujours visible). */
export function companyReferenceModelsVirtualFolderId(companyId: string): string {
  return `${REF_MODELS_V_PREFIX}${companyId}`;
}

export function parseCompanyIdFromReferenceModelsVirtualFolder(
  virtualFolderId: string | null
): string | null {
  if (!virtualFolderId?.startsWith(REF_MODELS_V_PREFIX)) return null;
  const id = virtualFolderId.slice(REF_MODELS_V_PREFIX.length);
  return id || null;
}

/**
 * Crée le dossier s’il n’existe pas (idempotent).
 * Retourne l’UUID du dossier `folders` ou null en cas d’erreur.
 */
export async function ensureCompanyReferenceModelsFolder(
  client: SupabaseClient,
  userId: string,
  companyId: string
): Promise<string | null> {
  const parentId = `comp-${companyId}`;
  const { data: existing, error: selErr } = await client
    .from('folders')
    .select('id')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .eq('parent_id', parentId)
    .eq('name', COMPANY_REFERENCE_MODELS_FOLDER_NAME)
    .maybeSingle();

  if (selErr) {
    console.error(selErr);
    return null;
  }
  if (existing?.id) return existing.id as string;

  const { data: created, error } = await client
    .from('folders')
    .insert({
      user_id: userId,
      company_id: companyId,
      name: COMPANY_REFERENCE_MODELS_FOLDER_NAME,
      parent_id: parentId,
    })
    .select('id')
    .single();

  if (error) {
    console.error(error);
    return null;
  }
  return (created?.id as string) ?? null;
}
