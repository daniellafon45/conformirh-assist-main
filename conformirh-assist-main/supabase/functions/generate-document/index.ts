import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { documentType, fields, company } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const companyContext = company
      ? `Entreprise: ${company.name}, Industrie: ${company.industry || 'N/A'}, Province: ${company.province}, Employés: ${company.employee_count || 'N/A'}, Syndiqué: ${company.has_union ? 'Oui' : 'Non'}, Fédéral: ${company.is_federal ? 'Oui' : 'Non'}`
      : 'Aucune information d\'entreprise disponible.';

    const fieldsContext = Object.entries(fields || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');

    const systemPrompt = `Tu es un expert juridique RH spécialisé en droit du travail québécois et canadien. Tu rédiges des documents RH professionnels en français, conformes à la Loi sur les normes du travail du Québec, au Code canadien du travail si applicable, à la CNESST, et à la Charte des droits et libertés. Les documents doivent être complets, formels, prêts à signer, avec des clauses protégeant l'employeur et l'employé.

Contexte de l'entreprise:
${companyContext}

Formate le document en Markdown avec des titres (##), des sections claires, des clauses numérotées, et un bloc de signatures à la fin.`;

    const userPrompt = `Génère un document de type "${documentType}" avec les informations suivantes:\n${fieldsContext || 'Aucun champ additionnel fourni.'}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requêtes atteinte, réessayez plus tard." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crédits insuffisants." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI generation failed");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
