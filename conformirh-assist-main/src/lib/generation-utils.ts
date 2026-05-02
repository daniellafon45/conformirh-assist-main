import { getDocumentTypeInfo } from '@/lib/document-types';
import { SYSTEM_TEMPLATES_CONFIG } from '@/lib/templates-config';

/** contrat-travail → contrat_travail */
export function jobDocumentTypeToSnake(uiId: string): string {
  return uiId.replace(/-/g, '_');
}

export function getDocumentTypeLabel(documentTypeSnake: string): string {
  const hyphen = documentTypeSnake.replace(/_/g, '-');
  const info = getDocumentTypeInfo(hyphen);
  if (info?.title) return info.title;
  const cfg = SYSTEM_TEMPLATES_CONFIG.find((t) => t.document_type === documentTypeSnake);
  return cfg?.title || documentTypeSnake;
}

export function formatDateFR(d: Date): string {
  return d.toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function getClaudeModel(): string {
  return import.meta.env.VITE_CLAUDE_MODEL || 'claude-sonnet-4-20250514';
}
