import type { MeetingData } from "@/components/MeetingForm";

export function generateReport(data: MeetingData): string {
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  };

  const participants = data.participants.filter(Boolean);

  const sections: string[] = [];

  sections.push("═══════════════════════════════════════════════");
  sections.push("            COMPTE RENDU DE RÉUNION            ");
  sections.push("═══════════════════════════════════════════════");
  sections.push("");

  sections.push(`📌 Titre : ${data.title || "Sans titre"}`);
  sections.push(`📅 Date : ${formatDate(data.date)}`);
  if (data.location) sections.push(`📍 Lieu : ${data.location}`);
  if (data.organizer) sections.push(`👤 Organisateur : ${data.organizer}`);
  sections.push("");

  if (participants.length > 0) {
    sections.push("───────────────────────────────────────────────");
    sections.push("PARTICIPANTS");
    sections.push("───────────────────────────────────────────────");
    participants.forEach((p, i) => sections.push(`  ${i + 1}. ${p}`));
    sections.push("");
  }

  if (data.objectives) {
    sections.push("───────────────────────────────────────────────");
    sections.push("OBJECTIFS DE LA RÉUNION");
    sections.push("───────────────────────────────────────────────");
    data.objectives.split("\n").forEach((line) => sections.push(`  ${line}`));
    sections.push("");
  }

  sections.push("───────────────────────────────────────────────");
  sections.push("POINTS DISCUTÉS");
  sections.push("───────────────────────────────────────────────");
  data.notes.split("\n").forEach((line) => {
    if (line.trim()) sections.push(`  • ${line.trim()}`);
  });
  sections.push("");

  if (data.decisions) {
    sections.push("───────────────────────────────────────────────");
    sections.push("DÉCISIONS PRISES");
    sections.push("───────────────────────────────────────────────");
    data.decisions.split("\n").forEach((line) => {
      if (line.trim()) sections.push(`  ✅ ${line.trim()}`);
    });
    sections.push("");
  }

  if (data.nextSteps) {
    sections.push("───────────────────────────────────────────────");
    sections.push("PROCHAINES ÉTAPES / ACTIONS");
    sections.push("───────────────────────────────────────────────");
    data.nextSteps.split("\n").forEach((line) => {
      if (line.trim()) sections.push(`  ➡️ ${line.trim()}`);
    });
    sections.push("");
  }

  sections.push("═══════════════════════════════════════════════");
  sections.push(`Rédigé automatiquement le ${new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}`);
  sections.push("═══════════════════════════════════════════════");

  return sections.join("\n");
}
