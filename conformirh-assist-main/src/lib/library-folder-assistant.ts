import { getClaudeModel } from '@/lib/generation-utils';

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

const MAX_CONTEXT_CHARS = 45_000;

/**
 * Répond à une question sur un document importé dans la bibliothèque (texte déjà extrait).
 */
export async function askLibraryFolderAssistant(
  question: string,
  documentTitle: string,
  documentText: string,
  options?: { customApiKey?: string | null }
): Promise<string> {
  const trimmed = documentText.trim();
  const context =
    trimmed.length > MAX_CONTEXT_CHARS
      ? `${trimmed.slice(0, MAX_CONTEXT_CHARS)}\n\n[… document tronqué pour la limite de contexte …]`
      : trimmed;

  const key = getAnthropicKey(options?.customApiKey);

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
      max_tokens: 4096,
      system: `Tu es un assistant RH et conformité pour le Québec. Tu t'appuies UNIQUEMENT sur le document fourni ci-dessous (import PDF/Word). 
Si une information manque dans le document, dis-le clairement. Réponds en français clair et structuré. Ne invente pas de faits juridiques non présents dans le texte.`,
      messages: [
        {
          role: 'user',
          content: `Document : « ${documentTitle} »

--- Contenu extrait ---
${context}
--- Fin du contenu ---

Question de l'utilisateur : ${question}`,
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: { message?: string } })?.error?.message || 'Erreur assistant IA');
  }
  const text = extractAnthropicText(data);
  if (!text.trim()) throw new Error('Réponse vide du modèle');
  return text.trim();
}
