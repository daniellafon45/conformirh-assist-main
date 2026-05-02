import type { Company, Job } from '@/types/database';
import { buildSearchQueries } from '@/lib/generation-search-queries';
import { getClaudeModel, jobDocumentTypeToSnake } from '@/lib/generation-utils';
import { buildGenerationSystemPrompt, buildGenerationUserPrompt } from '@/lib/generation-prompts';
import type { AdminPromptRow, AdminTrainingDocRow } from '@/lib/generation-loaders';
import type { UserAIPreferences, UserCustomClause, UserReferenceDocument } from '@/types/database';
import type { BrandColors } from '@/lib/brand-colors';

function getAnthropicKey(customKey?: string | null): string {
  const k = customKey || import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!k) throw new Error('Clé API Anthropic non configurée (VITE_ANTHROPIC_API_KEY)');
  return k;
}

function extractAnthropicText(data: { content?: Array<{ type: string; text?: string }> }): string {
  if (!data.content) return '';
  return data.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text || '')
    .join('\n');
}

export async function runResearchPhase(
  documentTypeUi: string,
  job: Job | null,
  company: Company,
  apiKey?: string | null
): Promise<string> {
  const documentType = jobDocumentTypeToSnake(documentTypeUi);
  const searchQueries = buildSearchQueries(documentType, company);
  const key = getAnthropicKey(apiKey);

  const body = {
    model: getClaudeModel(),
    max_tokens: 3000,
    tools: [
      {
        type: 'web_search_20250305',
        name: 'web_search',
        max_uses: 5,
      },
    ],
    system: `Tu es un chercheur expert en documents RH québécois et canadiens. Ta mission est de trouver les meilleurs exemples de documents de type demandé disponibles en ligne pour servir de référence de qualité et de style. Analyse aussi les exigences légales actuelles. Produis un résumé structuré de ta recherche que tu transmettras à un rédacteur.`,
    messages: [
      {
        role: 'user',
        content: `Recherche les meilleurs exemples et standards pour: ${documentType}

Entreprise: ${company.name}
Secteur: ${company.sector}
Province: ${company.province}
Taille: ${company.company_size} employés
Juridiction: ${company.legal_jurisdiction}

Effectue ces recherches:
${searchQueries.map((q, i) => `${i + 1}. "${q}"`).join('\n')}

Produis ensuite un résumé structuré contenant:
A) Les meilleures pratiques de rédaction trouvées
B) Les éléments légaux obligatoires pour ${company.province}
C) Le style et ton recommandés pour ce type de document
D) Les sections incontournables à inclure
E) Les erreurs courantes à éviter`,
      },
    ],
  };

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    console.warn('Recherche web (phase A) indisponible, repli sans outil:', data?.error?.message || res.status);
    return runResearchPhaseFallback(documentTypeUi, job, company, apiKey);
  }

  const text = extractAnthropicText(data);
  if (!text.trim()) {
    return runResearchPhaseFallback(documentTypeUi, job, company, apiKey);
  }
  return text;
}

async function runResearchPhaseFallback(
  documentTypeUi: string,
  job: Job | null,
  company: Company,
  apiKey?: string | null
): Promise<string> {
  const documentType = jobDocumentTypeToSnake(documentTypeUi);
  const key = getAnthropicKey(apiKey);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 2500,
      system:
        'Tu résumes les exigences légales et les bonnes pratiques pour des documents RH québécois, sans accès web.',
      messages: [
        {
          role: 'user',
          content: `Sans navigation web, produis un résumé structuré (A-E) pour le type de document "${documentType}" et l'entreprise ${company.name} (${company.province}, ${company.company_size} employés).`,
        },
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Phase recherche indisponible');
  return extractAnthropicText(data) || 'Aucun résumé de recherche.';
}

export async function runGenerationPhase(
  documentTypeUi: string,
  job: Job | null,
  company: Company,
  researchSummary: string,
  systemTemplate: Record<string, unknown> | null,
  userPrefs: UserAIPreferences | null,
  adminPrompts: AdminPromptRow[],
  adminTrainingDocs: AdminTrainingDocRow[],
  globalTrainingInstructions: string,
  refDocs: UserReferenceDocument[],
  customClauses: UserCustomClause[],
  brandColors: BrandColors,
  apiKey?: string | null
): Promise<string> {
  const documentType = jobDocumentTypeToSnake(documentTypeUi);
  const systemPrompt = buildGenerationSystemPrompt(adminPrompts, userPrefs, brandColors, company, globalTrainingInstructions);
  const userPrompt = buildGenerationUserPrompt(
    documentType,
    job,
    company,
    researchSummary,
    systemTemplate,
    refDocs,
    brandColors,
    customClauses,
    adminTrainingDocs
  );
  const key = getAnthropicKey(apiKey);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 8000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Erreur génération Claude');
  const text = extractAnthropicText(data);
  if (!text) throw new Error('Réponse vide du modèle');
  return text;
}
