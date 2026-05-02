import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ─────────────────────────────────────────────
// Routeur de modèles : documentType → provider/model
// Modifier ici pour rediriger un type de document
// ─────────────────────────────────────────────
type Provider = "anthropic" | "openai" | "lovable";
type Route = { provider: Provider; model: string };

const ROUTING: Record<string, Route> = {
  // Contrats & politiques RH complexes → Claude (raisonnement juridique long)
  "contrat-cdi": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "contrat-cdd": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "avis-modification": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "politique-harcelement": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "politique-teletravail": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "politique-vie-privee": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "programme-sst": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "avis-disciplinaire": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "plan-amelioration": { provider: "anthropic", model: "claude-sonnet-4-5" },
  "rapport-incident": { provider: "anthropic", model: "claude-sonnet-4-5" },

  // Documents très structurés → GPT-5
  "proces-verbal": { provider: "openai", model: "gpt-5" },
  "evaluation-annuelle": { provider: "openai", model: "gpt-5" },
  "lettre-offre": { provider: "openai", model: "gpt-5" },
  "description-poste": { provider: "openai", model: "gpt-5" },
  "fiche-poste-detaillee": { provider: "openai", model: "gpt-5" },
  "grille-entrevue": { provider: "openai", model: "gpt-5" },
  "plan-formation": { provider: "openai", model: "gpt-5" },

  // Lettres courtes & formulaires simples → GPT-5-mini
  "lettre-demission": { provider: "openai", model: "gpt-5-mini" },
  "lettre-licenciement": { provider: "openai", model: "gpt-5-mini" },
  "fin-periode-essai": { provider: "openai", model: "gpt-5-mini" },
  "certificat-travail": { provider: "openai", model: "gpt-5-mini" },
  "demande-conge": { provider: "openai", model: "gpt-5-mini" },
  "avis-absence": { provider: "openai", model: "gpt-5-mini" },
  "demande-heures-sup": { provider: "openai", model: "gpt-5-mini" },
  "rapport-depenses": { provider: "openai", model: "gpt-5-mini" },
  "fiche-deplacement": { provider: "openai", model: "gpt-5-mini" },
  "feuille-temps": { provider: "openai", model: "gpt-5-mini" },
  "bon-commande": { provider: "openai", model: "gpt-5-mini" },
  "registre-absences": { provider: "openai", model: "gpt-5-mini" },
  "registre-formation": { provider: "openai", model: "gpt-5-mini" },
};

const DEFAULT_ROUTE: Route = { provider: "lovable", model: "google/gemini-3-flash-preview" };
const FALLBACK_CHAIN: Provider[] = ["anthropic", "openai", "lovable"];
const FALLBACK_MODELS: Record<Provider, string> = {
  anthropic: "claude-sonnet-4-5",
  openai: "gpt-5",
  lovable: "google/gemini-3-flash-preview",
};

function resolveRoute(documentType: string | undefined): Route {
  if (!documentType) return DEFAULT_ROUTE;
  return ROUTING[documentType] ?? DEFAULT_ROUTE;
}

// ─────────────────────────────────────────────
// Adaptateurs par fournisseur (clés lues uniquement côté serveur)
// ─────────────────────────────────────────────

// Timeout par appel provider — laisse la cascade de fallback jouer si un provider est lent
const PROVIDER_TIMEOUT_MS = 60_000;

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = PROVIDER_TIMEOUT_MS): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function callAnthropic(system: string, user: string, model: string): Promise<string> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY missing");
  const r = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 8192,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`anthropic ${r.status}: ${t.slice(0, 200)}`);
  }
  const data = await r.json();
  const text = (data.content ?? [])
    .filter((b: any) => b?.type === "text")
    .map((b: any) => b.text)
    .join("\n");
  if (!text) throw new Error("anthropic: empty response");
  return text;
}

async function callOpenAI(system: string, user: string, model: string): Promise<string> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY missing");
  const r = await fetchWithTimeout("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`openai ${r.status}: ${t.slice(0, 200)}`);
  }
  const data = await r.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("openai: empty response");
  return text;
}

async function callLovableAI(system: string, user: string, model: string): Promise<string> {
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) throw new Error("LOVABLE_API_KEY missing");
  const r = await fetchWithTimeout("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.2,
    }),
  });
  if (!r.ok) {
    const t = await r.text();
    const err: any = new Error(`lovable ${r.status}: ${t.slice(0, 200)}`);
    err.status = r.status;
    throw err;
  }
  const data = await r.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("lovable: empty response");
  return text;
}

async function callProvider(p: Provider, model: string, system: string, user: string): Promise<string> {
  if (p === "anthropic") return callAnthropic(system, user, model);
  if (p === "openai") return callOpenAI(system, user, model);
  return callLovableAI(system, user, model);
}

// ─────────────────────────────────────────────
// Orchestration : route principale + fallback en cascade
// ─────────────────────────────────────────────

async function generateWithRouting(
  documentType: string | undefined,
  system: string,
  user: string,
): Promise<{ document: string; providerUsed: Provider; modelUsed: string; fallback: boolean }> {
  const primary = resolveRoute(documentType);
  const tried = new Set<Provider>();
  const order: Route[] = [primary];
  for (const p of FALLBACK_CHAIN) {
    if (p !== primary.provider) order.push({ provider: p, model: FALLBACK_MODELS[p] });
  }

  let lastErr: any = null;
  for (let i = 0; i < order.length; i++) {
    const { provider, model } = order[i];
    if (tried.has(provider)) continue;
    tried.add(provider);
    const t0 = Date.now();
    try {
      const document = await callProvider(provider, model, system, user);
      console.log(`ok provider=${provider} model=${model} ms=${Date.now() - t0}`);
      return { document, providerUsed: provider, modelUsed: model, fallback: i > 0 };
    } catch (e) {
      lastErr = e;
      console.warn(`fail provider=${provider} model=${model} ms=${Date.now() - t0} err=${(e as Error).message}`);
    }
  }
  throw lastErr ?? new Error("all providers failed");
}

// ─────────────────────────────────────────────
// Handler HTTP
// ─────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const systemPrompt: string | undefined = body.systemPrompt;
    const userPrompt: string | undefined = body.userPrompt;
    const documentType: string | undefined = body.documentType;

    if (!systemPrompt || !userPrompt) {
      return await handleLegacyRequest(body);
    }

    const result = await generateWithRouting(documentType, systemPrompt, userPrompt);
    return new Response(
      JSON.stringify({
        document: result.document,
        providerUsed: result.providerUsed,
        modelUsed: result.modelUsed,
        fallback: result.fallback,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur inconnue";
    console.error("generate-document error:", msg);
    const status = /\b429\b/.test(msg) ? 429 : /\b402\b/.test(msg) ? 402 : 500;
    const userMessage =
      status === 429
        ? "Trop de requêtes. Veuillez réessayer dans quelques instants."
        : status === 402
        ? "Crédits IA épuisés."
        : "Erreur lors de la génération du document.";
    return new Response(JSON.stringify({ error: userMessage }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// Legacy handler (rétrocompatibilité) — utilise aussi le routeur
async function handleLegacyRequest(body: any) {
  const { documentType, documentTitle, promptInstructions, formData, companyProfile } = body;

  const formSummary = Object.entries(formData || {})
    .filter(([_, v]) => v && v !== "" && v !== false)
    .map(([key, val]) => {
      const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (s: string) => s.toUpperCase());
      return Array.isArray(val) ? `${label}: ${JSON.stringify(val)}` : `${label}: ${val}`;
    })
    .join("\n");

  const userPrompt = `Rédige un document professionnel de type "${documentTitle}".\n\nINSTRUCTIONS:\n${promptInstructions}\n\nDONNÉES:\n${formSummary}`;

  const emp = companyProfile?.employeeCount || 0;
  const thresholdNotes: string[] = [];
  if (emp >= 1) thresholdNotes.push("- Politique anti-harcèlement obligatoire (LNT art. 81.19, Loi 42)");
  if (emp >= 10) thresholdNotes.push("- Équité salariale et RVER obligatoires");
  if (emp >= 25) thresholdNotes.push("- Francisation OQLF obligatoire");

  const systemPrompt = `Tu es un expert en droit du travail québécois. Rédige en prose et articles numérotés. Aucune liste à puces, aucun emoji, aucun séparateur.
${thresholdNotes.join("\n")}`;

  const result = await generateWithRouting(documentType, systemPrompt, userPrompt);
  return new Response(
    JSON.stringify({
      document: result.document,
      providerUsed: result.providerUsed,
      modelUsed: result.modelUsed,
      fallback: result.fallback,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}
