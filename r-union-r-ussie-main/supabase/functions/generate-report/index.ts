import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { meetingData } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const formatDate = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    };

    const participants = (meetingData.participants || []).filter(Boolean);

    const prompt = `Tu es un rédacteur professionnel de procès-verbaux de réunion. Rédige un procès-verbal formel, structuré et professionnel à partir des informations suivantes. 

RÈGLES IMPORTANTES:
- Rédige en français professionnel et formel
- Ne mets AUCUN séparateur (pas de lignes, pas de tirets décoratifs, pas de ═══ ou ───)
- Ne mets AUCUNE icône ou emoji
- Utilise une structure claire avec des titres en majuscules
- Le document doit ressembler à un vrai procès-verbal officiel d'entreprise
- Reformule les notes brutes en texte professionnel et structuré
- Assure-toi que chaque section est bien rédigée avec des phrases complètes

INFORMATIONS DE LA RÉUNION:
- Titre: ${meetingData.title || "Non spécifié"}
- Date: ${formatDate(meetingData.date)}
- Heure de début: ${meetingData.startTime || "Non spécifiée"}
- Heure de fin: ${meetingData.endTime || "Non spécifiée"}
- Lieu: ${meetingData.location || "Non spécifié"}
- Organisateur: ${meetingData.organizer || "Non spécifié"}
- Rédacteur: ${meetingData.author || "Non spécifié"}
- Participants: ${participants.length > 0 ? participants.join(", ") : "Non spécifiés"}

ORDRE DU JOUR / OBJECTIFS:
${meetingData.objectives || "Non spécifié"}

POINTS DISCUTÉS:
${meetingData.notes}

DÉCISIONS PRISES:
${meetingData.decisions || "Aucune décision formelle enregistrée"}

PROCHAINES ÉTAPES / ACTIONS:
${meetingData.nextSteps || "Aucune action définie"}

NOTES ADDITIONNELLES:
${meetingData.additionalNotes || "Aucune"}

Génère le procès-verbal complet. Commence directement par le titre "PROCÈS-VERBAL DE RÉUNION" suivi du contenu structuré. Inclus la date de rédaction du document à la fin (date d'aujourd'hui: ${new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}).`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: "Tu es un assistant spécialisé dans la rédaction de procès-verbaux de réunion professionnels. Tu produis des documents formels, clairs et bien structurés, sans aucune décoration visuelle (pas d'icônes, pas de séparateurs). Le ton est professionnel et institutionnel.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Trop de requêtes. Veuillez réessayer dans quelques instants." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crédits AI épuisés. Veuillez recharger votre espace de travail." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erreur lors de la génération du rapport." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const report = data.choices?.[0]?.message?.content || "Erreur: aucun contenu généré.";

    return new Response(JSON.stringify({ report }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-report error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erreur inconnue" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
