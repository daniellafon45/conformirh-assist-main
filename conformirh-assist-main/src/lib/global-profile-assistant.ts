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

const SYSTEM_BASE = `Tu es l'assistant ConformiRH. Tu réponds en français à partir du CONTEXTE UTILISATEUR fourni ci-dessous (données de son espace : profil, entreprises, jobs, documents, modèles, références IA, préférences).
Règles :
- Si une information manque dans le contexte, dis-le clairement.
- Ne présente pas d'avis juridique définitif ; rappelle qu'un professionnel doit valider les documents légaux.
- Quand tu t'appuies sur un document ou un modèle, cite son titre ou son type.
- Ne demande jamais de clé API ni ne répète de secrets.`;

export type GlobalChatTurn = { role: 'user' | 'assistant'; content: string };

const MAX_HISTORY_TURNS = 12;

/**
 * Envoie le message utilisateur avec contexte agrégé + historique récent (limite de tours).
 */
export async function sendGlobalProfileMessage(
  userMessage: string,
  aggregatedContext: string,
  history: GlobalChatTurn[],
  options?: { customApiKey?: string | null }
): Promise<string> {
  const key = getAnthropicKey(options?.customApiKey);
  const trimmedHistory = history.slice(-MAX_HISTORY_TURNS);

  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
    ...trimmedHistory.map((t) => ({ role: t.role, content: t.content })),
    { role: 'user', content: userMessage },
  ];

  const system = `${SYSTEM_BASE}

=== CONTEXTE UTILISATEUR (extraits, peut être tronqué) ===
${aggregatedContext}
=== FIN CONTEXTE ===`;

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
      system,
      messages,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: { message?: string } })?.error?.message || 'Erreur assistant');
  }
  const text = extractAnthropicText(data);
  if (!text.trim()) throw new Error('Réponse vide du modèle');
  return text.trim();
}
