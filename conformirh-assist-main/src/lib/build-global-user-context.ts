import { supabase } from '@/lib/supabase';

const MAX_PER_DOC_CHARS = 2_500;
const MAX_PER_REF_CHARS = 4_000;
const MAX_PER_CLAUSE_CHARS = 2_000;
const MAX_PER_TEMPLATE_CHARS = 3_000;
const MAX_TOTAL_CONTEXT_CHARS = 72_000;

function truncateN(s: string | null | undefined, n: number): string {
  const t = (s || '').trim();
  if (t.length <= n) return t;
  return t.slice(0, n) + '\n[…tronqué…]';
}

/** Retire toute clé sensible avant sérialisation. */
function stripSensitivePrefs(row: Record<string, unknown>): Record<string, unknown> {
  const { custom_api_key: _a, ...rest } = row;
  return rest;
}

/**
 * Agrège les données visibles par l’utilisateur (RLS) pour l’assistant global.
 * Texte tronqué ; plafond global appliqué en fin de construction.
 */
export async function buildGlobalUserContext(): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Non authentifié');

  const uid = user.id;

  const [
    profileRes,
    companiesRes,
    jobsRes,
    docsRes,
    templatesRes,
    refsRes,
    prefsRes,
    clausesRes,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'id,first_name,last_name,active_company_id,onboarding_completed,first_job_created,interface_language,theme_preset,theme_color'
      )
      .eq('id', uid)
      .maybeSingle(),
    supabase.from('companies').select('*').eq('user_id', uid).order('name'),
    supabase.from('jobs').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100),
    supabase
      .from('job_documents')
      .select('id,title,document_type,status,content_markdown,updated_at,job_id,is_company_wide')
      .eq('user_id', uid)
      .order('updated_at', { ascending: false })
      .limit(100),
    supabase
      .from('document_templates')
      .select('id,title,description,content_markdown,updated_at,company_id,document_type')
      .eq('user_id', uid)
      .eq('is_system_template', false)
      .eq('is_archived', false)
      .order('updated_at', { ascending: false })
      .limit(60),
    supabase.from('user_reference_documents').select('*').eq('user_id', uid).order('uploaded_at', { ascending: false }).limit(50),
    supabase.from('user_ai_preferences').select('*').eq('user_id', uid),
    supabase.from('user_custom_clauses').select('*').eq('user_id', uid).eq('is_active', true).limit(60),
  ]);

  const parts: string[] = [];

  parts.push('# Profil (sans courriel)\n');
  if (profileRes.error) parts.push(`(Erreur profil: ${profileRes.error.message})\n`);
  else if (profileRes.data) {
    const p = profileRes.data as Record<string, unknown>;
    parts.push(
      JSON.stringify(
        {
          first_name: p.first_name,
          last_name: p.last_name,
          active_company_id: p.active_company_id,
          onboarding_completed: p.onboarding_completed,
          interface_language: p.interface_language,
        },
        null,
        2
      )
    );
    parts.push('\n\n');
  }

  parts.push('# Entreprises\n');
  if (companiesRes.error) parts.push(`(Erreur: ${companiesRes.error.message})\n`);
  else if (companiesRes.data?.length)
    for (const c of companiesRes.data as Record<string, unknown>[]) {
      parts.push(
        `- **${c.name}** (${c.id}) — secteur: ${c.sector}, taille: ${c.company_size}, juridiction: ${c.legal_jurisdiction}, province: ${c.province}\n`
      );
    }
  else parts.push('(Aucune)\n');
  parts.push('\n');

  parts.push('# Jobs (résumé)\n');
  if (jobsRes.error) parts.push(`(Erreur: ${jobsRes.error.message})\n`);
  else if (jobsRes.data?.length)
    for (const j of jobsRes.data as Record<string, unknown>[]) {
      const name = j.is_generic
        ? (j.role_title as string) || 'Générique'
        : `${j.employee_first_name || ''} ${j.employee_last_name || ''}`.trim() || 'Sans nom';
      parts.push(
        `- ${name} — statut: ${j.status}, poste: ${j.role_title}, company_id: ${j.company_id}, id: ${j.id}\n`
      );
    }
  else parts.push('(Aucun)\n');
  parts.push('\n');

  parts.push('# Documents générés (extraits)\n');
  if (docsRes.error) parts.push(`(Erreur: ${docsRes.error.message})\n`);
  else if (docsRes.data?.length)
    for (const d of docsRes.data as Record<string, unknown>[]) {
      parts.push(
        `## ${d.title}\n- type: ${d.document_type}, statut: ${d.status}, id: ${d.id}, job_id: ${d.job_id}\n\n${truncateN(String(d.content_markdown || ''), MAX_PER_DOC_CHARS)}\n\n`
      );
    }
  else parts.push('(Aucun)\n');

  parts.push('# Modèles / brouillons utilisateur (document_templates)\n');
  if (templatesRes.error) parts.push(`(Erreur: ${templatesRes.error.message})\n`);
  else if (templatesRes.data?.length)
    for (const t of templatesRes.data as Record<string, unknown>[]) {
      parts.push(
        `## ${t.title}\n- id: ${t.id}, company_id: ${t.company_id}, type: ${t.document_type}\n${t.description ? `Description: ${t.description}\n` : ''}\n${truncateN(String(t.content_markdown || ''), MAX_PER_TEMPLATE_CHARS)}\n\n`
      );
    }
  else parts.push('(Aucun)\n');

  parts.push('# Documents de référence (profil / IA)\n');
  if (refsRes.error) parts.push(`(Erreur: ${refsRes.error.message})\n`);
  else if (refsRes.data?.length)
    for (const r of refsRes.data as Record<string, unknown>[]) {
      parts.push(
        `## ${r.file_name}\n- id: ${r.id}, type: ${r.document_type}, company_id: ${r.company_id}\n\n${truncateN(String(r.extracted_text || ''), MAX_PER_REF_CHARS)}\n\n`
      );
    }
  else parts.push('(Aucun)\n');

  parts.push('# Préférences de rédaction IA (sans clé API)\n');
  if (prefsRes.error) parts.push(`(Erreur: ${prefsRes.error.message})\n`);
  else if (prefsRes.data?.length)
    for (const row of prefsRes.data as Record<string, unknown>[]) {
      parts.push(`${JSON.stringify(stripSensitivePrefs(row), null, 2)}\n\n`);
    }
  else parts.push('(Aucune)\n');

  parts.push('# Clauses personnalisées\n');
  if (clausesRes.error) parts.push(`(Erreur: ${clausesRes.error.message})\n`);
  else if (clausesRes.data?.length)
    for (const c of clausesRes.data as Record<string, unknown>[]) {
      parts.push(`## ${c.name}\n- id: ${c.id}, applies_to: ${JSON.stringify(c.applies_to)}\n\n${truncateN(String(c.content || ''), MAX_PER_CLAUSE_CHARS)}\n\n`);
    }
  else parts.push('(Aucune)\n');

  parts.push(
    '\n---\n*Contexte limité aux extraits et aux enregistrements les plus récents ; certaines données peuvent être tronquées.*\n'
  );

  let text = parts.join('');
  if (text.length > MAX_TOTAL_CONTEXT_CHARS) {
    text = text.slice(0, MAX_TOTAL_CONTEXT_CHARS) + '\n\n[… contexte global tronqué …]';
  }
  return text;
}
