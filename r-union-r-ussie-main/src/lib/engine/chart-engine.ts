// ═══════════════════════════════════════════
// COUCHE 6 — MOTEUR DE GÉNÉRATION DE GRAPHIQUES
// Décision et configuration automatiques
// ═══════════════════════════════════════════

import type { ChartConfig } from "./types";

interface ChartCandidate {
  id: string;
  type: ChartConfig["type"];
  title: string;
  placement: string;
  documentTypes: string[];
  condition: (data: Record<string, any>) => boolean;
  buildData: (data: Record<string, any>) => any;
}

const CHART_CANDIDATES: ChartCandidate[] = [
  // ÉVALUATION ANNUELLE
  {
    id: "radar_competences",
    type: "radar",
    title: "Profil de compétences",
    placement: "après le tableau d'évaluation",
    documentTypes: ["evaluation-annuelle"],
    condition: (data) => {
      const criteria = data.criteria;
      return Array.isArray(criteria) && criteria.filter((c: any) => c?.name && c?.rating > 0).length >= 3;
    },
    buildData: (data) => {
      const criteria = data.criteria.filter((c: any) => c?.name && c?.rating > 0);
      return {
        labels: criteria.map((c: any) => c.name),
        values: criteria.map((c: any) => c.rating),
        maxValue: 5,
      };
    },
  },

  // PAP
  {
    id: "gantt_objectifs",
    type: "horizontalBar",
    title: "Calendrier des objectifs du plan",
    placement: "après la liste des objectifs SMART",
    documentTypes: ["plan-amelioration"],
    condition: (data) => {
      const obj = data.smartObjectives || "";
      return obj.split("\n").filter((l: string) => l.trim()).length >= 2;
    },
    buildData: (data) => {
      const objectives = (data.smartObjectives || "")
        .split("\n")
        .filter((l: string) => l.trim())
        .slice(0, 5);
      const duration = parseInt(data.duration) || 30;
      const weeksPer = Math.ceil(duration / 7 / objectives.length);
      return {
        labels: objectives.map((o: string) => o.slice(0, 40) + (o.length > 40 ? "..." : "")),
        values: objectives.map((_: any, i: number) => weeksPer * (i + 1)),
        unit: "semaines",
      };
    },
  },

  // PLAN DE FORMATION
  {
    id: "pie_budget_formation",
    type: "doughnut",
    title: "Répartition du budget de formation",
    placement: "après le tableau des formations",
    documentTypes: ["plan-formation"],
    condition: (data) => {
      const trainings = data.trainings;
      return Array.isArray(trainings) && trainings.filter((t: any) => t?.title && t?.cost).length >= 2;
    },
    buildData: (data) => {
      const trainings = data.trainings.filter((t: any) => t?.title && t?.cost);
      return {
        labels: trainings.map((t: any) => t.title),
        values: trainings.map((t: any) => parseFloat(t.cost) || 0),
      };
    },
  },

  // PROGRAMME SST
  {
    id: "radar_risques_sst",
    type: "radar",
    title: "Cartographie des risques SST identifiés",
    placement: "après l'identification des risques",
    documentTypes: ["programme-sst"],
    condition: (data) => {
      const risks = data.risks;
      return Array.isArray(risks) && risks.filter((r: string) => r?.trim()).length >= 3;
    },
    buildData: (data) => {
      const risks = data.risks.filter((r: string) => r?.trim());
      return {
        labels: risks,
        values: risks.map((_: any, i: number) => 3 + (i % 3)), // Placeholder levels
        maxValue: 5,
      };
    },
  },
];

/**
 * Determine which charts should be generated for the given document
 */
export function identifyRelevantCharts(
  documentType: string,
  formData: Record<string, any>
): ChartConfig[] {
  const charts: ChartConfig[] = [];

  for (const candidate of CHART_CANDIDATES) {
    if (!candidate.documentTypes.includes(documentType)) continue;

    try {
      if (!candidate.condition(formData)) continue;
      const data = candidate.buildData(formData);
      if (!data?.values || data.values.length < 2) continue;

      charts.push({
        id: candidate.id,
        type: candidate.type,
        title: candidate.title,
        placement: candidate.placement,
        data,
      });
    } catch {
      // Skip chart if data extraction fails
    }
  }

  return charts;
}

/**
 * Render a chart as inline SVG for document embedding
 */
export function renderChartToSVG(chart: ChartConfig, colors: { primary: string; secondary: string; accent: string; light: string }): string {
  const { type, data, title } = chart;
  const width = 500;
  const height = 300;
  const padding = 60;

  if (type === "bar" || type === "horizontalBar") {
    return renderBarChartSVG(data, title, colors, width, height, padding, type === "horizontalBar");
  }
  if (type === "doughnut") {
    return renderDoughnutSVG(data, title, colors, width, height);
  }
  if (type === "radar") {
    return renderRadarSVG(data, title, colors, width, height);
  }

  return "";
}

function renderBarChartSVG(
  data: any, title: string, colors: any, w: number, h: number, pad: number, horizontal: boolean
): string {
  const { labels, values } = data;
  const maxVal = Math.max(...values, 1);
  const barColors = [colors.primary, colors.secondary, colors.accent, colors.light];
  const n = labels.length;

  if (horizontal) {
    const barH = Math.min(30, (h - pad * 2) / n - 4);
    const bars = labels.map((label: string, i: number) => {
      const barW = ((values[i] || 0) / maxVal) * (w - pad - 120);
      const y = pad + i * (barH + 8);
      return `<rect x="120" y="${y}" width="${barW}" height="${barH}" fill="${barColors[i % barColors.length]}" rx="3"/>
        <text x="115" y="${y + barH / 2 + 4}" text-anchor="end" font-size="9" fill="#374151">${label.slice(0, 25)}</text>
        <text x="${122 + barW}" y="${y + barH / 2 + 4}" font-size="9" fill="#374151">${values[i]}</text>`;
    }).join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px">
      <text x="${w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="bold" fill="${colors.primary}">${title}</text>
      ${bars}
    </svg>`;
  }

  const barW = Math.min(40, (w - pad * 2) / n - 8);
  const bars = labels.map((label: string, i: number) => {
    const barH = ((values[i] || 0) / maxVal) * (h - pad * 2);
    const x = pad + i * (barW + 8) + 4;
    const y = h - pad - barH;
    return `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" fill="${barColors[i % barColors.length]}" rx="3"/>
      <text x="${x + barW / 2}" y="${h - pad + 14}" text-anchor="middle" font-size="8" fill="#374151">${label.slice(0, 12)}</text>
      <text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" font-size="9" fill="#374151">${values[i]}</text>`;
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px">
    <text x="${w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="bold" fill="${colors.primary}">${title}</text>
    <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#e5e7eb" stroke-width="1"/>
    ${bars}
  </svg>`;
}

function renderDoughnutSVG(data: any, title: string, colors: any, w: number, h: number): string {
  const { labels, values } = data;
  const total = values.reduce((s: number, v: number) => s + v, 0) || 1;
  const cx = w / 2;
  const cy = h / 2 + 15;
  const r = Math.min(w, h) / 3;
  const innerR = r * 0.55;
  const palette = [colors.primary, colors.secondary, colors.accent, colors.light, "#6b7280"];

  let startAngle = -Math.PI / 2;
  const arcs = values.map((val: number, i: number) => {
    const angle = (val / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const largeArc = angle > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const ix1 = cx + innerR * Math.cos(endAngle);
    const iy1 = cy + innerR * Math.sin(endAngle);
    const ix2 = cx + innerR * Math.cos(startAngle);
    const iy2 = cy + innerR * Math.sin(startAngle);
    const path = `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
    startAngle = endAngle;
    return `<path d="${path}" fill="${palette[i % palette.length]}"/>`;
  }).join("\n");

  const legend = labels.map((l: string, i: number) =>
    `<rect x="${w - 140}" y="${50 + i * 18}" width="10" height="10" fill="${palette[i % palette.length]}" rx="2"/>
     <text x="${w - 125}" y="${59 + i * 18}" font-size="9" fill="#374151">${l.slice(0, 18)}</text>`
  ).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px">
    <text x="${w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="bold" fill="${colors.primary}">${title}</text>
    ${arcs}
    ${legend}
  </svg>`;
}

function renderRadarSVG(data: any, title: string, colors: any, w: number, h: number): string {
  const { labels, values, maxValue = 5 } = data;
  const cx = w / 2;
  const cy = h / 2 + 15;
  const r = Math.min(w, h) / 3;
  const n = labels.length;

  // Grid circles
  const gridCircles = [1, 2, 3, 4, 5].map((level) => {
    const lr = (level / maxValue) * r;
    const points = Array.from({ length: n }, (_, i) => {
      const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
      return `${cx + lr * Math.cos(angle)},${cy + lr * Math.sin(angle)}`;
    }).join(" ");
    return `<polygon points="${points}" fill="none" stroke="#e5e7eb" stroke-width="0.5"/>`;
  }).join("\n");

  // Axes + labels
  const axes = labels.map((label: string, i: number) => {
    const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    const lx = cx + (r + 15) * Math.cos(angle);
    const ly = cy + (r + 15) * Math.sin(angle);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#e5e7eb" stroke-width="0.5"/>
      <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="8" fill="#374151">${label.slice(0, 15)}</text>`;
  }).join("\n");

  // Data polygon
  const dataPoints = values.map((v: number, i: number) => {
    const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
    const vr = (v / maxValue) * r;
    return `${cx + vr * Math.cos(angle)},${cy + vr * Math.sin(angle)}`;
  }).join(" ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px">
    <text x="${w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="bold" fill="${colors.primary}">${title}</text>
    ${gridCircles}
    ${axes}
    <polygon points="${dataPoints}" fill="${colors.primary}22" stroke="${colors.primary}" stroke-width="2"/>
  </svg>`;
}
