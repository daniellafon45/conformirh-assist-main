// ═══════════════════════════════════════════
// JOURNAL D'AUDIT — Traçabilité des documents
// ═══════════════════════════════════════════

import type { AuditEntry } from "./types";

const STORAGE_KEY = "document_audit_log";
const MAX_ENTRIES = 200;

function getLog(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLog(entries: AuditEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // Storage full — trim
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 50)));
  }
}

export function logDocumentGeneration(params: {
  documentType: string;
  documentTitle: string;
  employeeCount: number;
  sector: string;
  lawsApplied: string[];
  brandSource: string;
  chartsGenerated: string[];
  attachmentsUsed: string[];
  mode: "ia" | "fallback";
}): AuditEntry {
  const entry: AuditEntry = {
    id: `${params.documentType.toUpperCase()}-${Date.now()}`,
    timestamp: new Date().toISOString(),
    documentType: params.documentType,
    documentTitle: params.documentTitle,
    version: "v1.0",
    employeeCount: params.employeeCount,
    sector: params.sector,
    lawsApplied: params.lawsApplied,
    brandSource: params.brandSource,
    chartsGenerated: params.chartsGenerated,
    attachmentsUsed: params.attachmentsUsed,
    mode: params.mode,
    modified: false,
  };

  const log = getLog();
  log.unshift(entry);
  saveLog(log);

  return entry;
}

export function getAuditLog(): AuditEntry[] {
  return getLog();
}

export function clearAuditLog(): void {
  localStorage.removeItem(STORAGE_KEY);
}
