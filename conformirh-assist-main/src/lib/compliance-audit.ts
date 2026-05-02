import { getClaudeModel } from '@/lib/generation-utils';

export type AuditIssueSeverity = 'critique' | 'elevé' | 'moyen' | 'faible';
export type AuditIssueStatus = 'non_detecte' | 'obsolete' | 'manquant' | 'conforme';

export interface ComplianceAuditIssue {
  id: string;
  severity: AuditIssueSeverity;
  title: string;
  description: string;
  law_reference: string;
  correction: string;
  correction_text: string;
  location_hint: string;
  status: AuditIssueStatus;
}

export interface ComplianceAuditResult {
  document_type: string;
  company_name: string;
  company_size_detected: string;
  jurisdiction_detected: 'provincial_qc' | 'federal_ca';
  compliance_score: number;
  issues: ComplianceAuditIssue[];
  laws_detected: string[];
  laws_missing: string[];
  corrected_document: string;
}

function getApiKey(): string {
  const k = import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!k) throw new Error('Clé API Anthropic manquante');
  return k;
}

const AUDIT_SYSTEM = `Tu es le meilleur expert en conformité RH et en droit du travail au Québec et au Canada. Tu analyses des documents RH et identifies TOUTES les non-conformités légales avec une précision absolue.

Tu maîtrises: LNT (RLRQ c. N-1.1), LSST (c. S-2.1), LATMP (c. A-3.001), Loi 25 (LPRPSP), Charte QC (c. C-12), Code canadien du travail, Loi sur l'équité salariale, Loi du 1% (c. D-7.1), et toutes les lois connexes.

RÉPONDS UNIQUEMENT EN JSON VALIDE, sans markdown, sans backticks, sans texte avant ou après:
{
  "document_type": "string",
  "company_name": "string",
  "company_size_detected": "string",
  "jurisdiction_detected": "provincial_qc|federal_ca",
  "compliance_score": number,
  "issues": [
    {
      "id": "string",
      "severity": "critique|elevé|moyen|faible",
      "title": "string",
      "description": "string",
      "law_reference": "string",
      "correction": "string",
      "correction_text": "string",
      "location_hint": "string",
      "status": "non_detecte|obsolete|manquant|conforme"
    }
  ],
  "laws_detected": ["string"],
  "laws_missing": ["string"],
  "corrected_document": "string"
}

RÈGLES:
1. Vérifie TOUTES les clauses obligatoires selon le type de document détecté
2. Un issue distinct par manquement ou obsolescence
3. Trie les issues par sévérité (critique d'abord) dans le tableau
4. corrected_document = document COMPLET corrigé en Markdown, toutes les issues résolues
5. Entre 3 et 15 issues`;

export async function runComplianceAudit(documentText: string): Promise<ComplianceAuditResult> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': getApiKey(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 4000,
      system: AUDIT_SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Audite ce document RH pour sa conformité aux lois québécoises et canadiennes:\n\n${documentText.slice(0, 45000)}`,
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Erreur API audit');

  const rawText = (data.content?.[0]?.text || '').trim();
  const cleanJson = rawText
    .replace(/^```json\n?/i, '')
    .replace(/^```\n?/, '')
    .replace(/```$/i, '')
    .trim();

  const parsed = JSON.parse(cleanJson) as ComplianceAuditResult;
  if (!parsed.issues || !Array.isArray(parsed.issues)) throw new Error('Réponse audit invalide');
  if (typeof parsed.compliance_score !== 'number') parsed.compliance_score = 50;
  if (typeof parsed.corrected_document !== 'string') parsed.corrected_document = '';
  return parsed;
}

const APPLY_ONE_SYSTEM = `Tu es un expert en droit du travail québécois. Tu modifies un document RH pour corriger UNE SEULE non-conformité légale. Tu retournes le document complet corrigé en Markdown. Tu ne modifies RIEN d'autre que ce qui est nécessaire pour appliquer la correction demandée.`;

export async function applySingleCorrectionMarkdown(
  currentDocumentText: string,
  correctionInstruction: string
): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': getApiKey(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 4000,
      system: APPLY_ONE_SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Document actuel:\n${currentDocumentText.slice(0, 40000)}\n\nCorrection à appliquer:\n${correctionInstruction}\n\nRetourne le document complet avec uniquement cette correction appliquée, en Markdown uniquement.`,
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Erreur correction');
  return (data.content?.[0]?.text || '').trim();
}

export async function auditPassageQuick(selection: string): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': getApiKey(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 800,
      system:
        'Tu résumes en 2-3 phrases courtes si ce passage RH est conforme aux lois du Québec (LNT, Loi 25, etc.) ou quels risques. Français, ton professionnel.',
      messages: [
        {
          role: 'user',
          content: `Passage à vérifier:\n"""${selection.slice(0, 8000)}"""`,
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Erreur');
  return (data.content?.[0]?.text || '').trim();
}

export async function applyPassageCorrectionMarkdown(
  fullDocumentText: string,
  selectedPassage: string
): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': getApiKey(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 4000,
      system:
        'Tu corriges UNIQUEMENT le passage sélectionné pour améliorer la conformité légale RH (Québec/Canada). Tu retournes le DOCUMENT COMPLET en Markdown en remplaçant le passage par sa version corrigée. Le reste du document doit rester identique.',
      messages: [
        {
          role: 'user',
          content: `Document complet:\n${fullDocumentText.slice(0, 40000)}\n\nPassage à corriger (remplace-le uniquement):\n"""${selectedPassage.slice(0, 12000)}"""`,
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Erreur');
  return (data.content?.[0]?.text || '').trim();
}
