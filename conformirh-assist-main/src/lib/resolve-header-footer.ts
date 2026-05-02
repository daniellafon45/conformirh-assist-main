import type { Company, Job, JobDocument, UserAIPreferences } from '@/types/database';
import { formatDateFR } from '@/lib/generation-utils';

export type ResolvedHeaderFooter = {
  header: { left: string; center: string; right: string };
  footer: { left: string; center: string; right: string };
};

export type EditorHeaderFooterState = {
  headerData: {
    left: string;
    center: string;
    right: string;
    separator: 'thick' | 'thin' | 'none';
  };
  footerData: {
    left: string;
    center: string;
    right: string;
    separator: 'thick' | 'thin' | 'none';
  };
};

function normalizeSeparator(s: string | null | undefined): 'thick' | 'thin' | 'none' {
  if (s === 'thick' || s === 'thin' || s === 'none') return s;
  return 'none';
}

export function resolveHeaderFooter(
  _overrides: Record<string, unknown>,
  prefs: UserAIPreferences | null,
  company: Company | null,
  _job: Job | null
): ResolvedHeaderFooter {
  return {
    header: {
      left: prefs?.default_header_left || company?.name || '{{company_name}}',
      center: prefs?.default_header_center || '',
      right: prefs?.default_header_right || '{{document_type}}',
    },
    footer: {
      left: prefs?.default_footer_left || `ConformiRH — ${formatDateFR(new Date())}`,
      center: prefs?.default_footer_center || 'Page {{page_number}}',
      right: prefs?.default_footer_right || '⚠️ À réviser par un professionnel',
    },
  };
}

/**
 * État en-tête/pied pour l’éditeur : fusionne une ligne job_documents (si présente)
 * avec les préférences globales (Paramètres). Si aucune cellule n’est enregistrée
 * sur le document, on applique entièrement les paramètres (séparateurs inclus).
 */
export function buildEditorHeaderFooter(
  row: Partial<JobDocument> | null,
  prefs: UserAIPreferences | null,
  company: Company | null
): EditorHeaderFooterState {
  const resolved = resolveHeaderFooter({}, prefs, company, null);

  const pick = (cell: string | null | undefined, def: string) => {
    const t = cell?.trim();
    return t ? cell!.trim() : def;
  };

  const headerCellsEmpty =
    !row?.header_left?.trim() && !row?.header_center?.trim() && !row?.header_right?.trim();
  const footerCellsEmpty =
    !row?.footer_left?.trim() && !row?.footer_center?.trim() && !row?.footer_right?.trim();

  const headerSep: 'thick' | 'thin' | 'none' = headerCellsEmpty
    ? normalizeSeparator(prefs?.header_separator ?? 'thick')
    : normalizeSeparator(row?.header_separator ?? prefs?.header_separator ?? 'thick');

  const footerSep: 'thick' | 'thin' | 'none' = footerCellsEmpty
    ? normalizeSeparator(prefs?.footer_separator ?? 'thin')
    : normalizeSeparator(row?.footer_separator ?? prefs?.footer_separator ?? 'thin');

  return {
    headerData: {
      left: pick(row?.header_left, resolved.header.left),
      center: pick(row?.header_center, resolved.header.center),
      right: pick(row?.header_right, resolved.header.right),
      separator: headerSep,
    },
    footerData: {
      left: pick(row?.footer_left, resolved.footer.left),
      center: pick(row?.footer_center, resolved.footer.center),
      right: pick(row?.footer_right, resolved.footer.right),
      separator: footerSep,
    },
  };
}
