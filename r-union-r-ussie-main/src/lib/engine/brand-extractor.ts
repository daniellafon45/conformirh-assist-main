// ═══════════════════════════════════════════
// COUCHE 2 — EXTRACTION DE L'IDENTITÉ VISUELLE
// Détection automatique des couleurs et du style
// ═══════════════════════════════════════════

import type { BrandIdentity } from "./types";

// ─── Palettes par secteur (fallback intelligent) ────

const SECTOR_PALETTES: Record<string, Partial<BrandIdentity>> = {
  manufacturier: {
    primaryColor: "#1a2e4a",
    secondaryColor: "#3a5a8c",
    accentColor: "#e8630a",
    style: "corporate",
    recommendedDocumentStyle: "structuré",
  },
  construction: {
    primaryColor: "#1a2e4a",
    secondaryColor: "#4a6fa5",
    accentColor: "#e8630a",
    style: "corporate",
    recommendedDocumentStyle: "structuré",
  },
  services: {
    primaryColor: "#2c3e6b",
    secondaryColor: "#4a6fa5",
    accentColor: "#6b7280",
    style: "corporate",
    recommendedDocumentStyle: "sobre",
  },
  commerce: {
    primaryColor: "#c0392b",
    secondaryColor: "#7f8c8d",
    accentColor: "#2d3436",
    style: "moderne",
    recommendedDocumentStyle: "coloré",
  },
  sante: {
    primaryColor: "#1a6b3c",
    secondaryColor: "#2d8a56",
    accentColor: "#1e7a8a",
    style: "institutionnel",
    recommendedDocumentStyle: "sobre",
  },
  ti: {
    primaryColor: "#4f2d8a",
    secondaryColor: "#6b4eaf",
    accentColor: "#00bcd4",
    style: "moderne",
    recommendedDocumentStyle: "épuré",
  },
  autre: {
    primaryColor: "#1e3a5f",
    secondaryColor: "#3a6b9f",
    accentColor: "#4a5568",
    style: "corporate",
    recommendedDocumentStyle: "sobre",
  },
};

const DEFAULT_PALETTE: BrandIdentity = {
  primaryColor: "#1e3a5f",
  secondaryColor: "#3a6b9f",
  accentColor: "#4a5568",
  backgroundColor: "#ffffff",
  textOnPrimary: "#ffffff",
  fontFamily: "Calibri",
  fontFamilyFallback: "Arial, sans-serif",
  style: "corporate",
  recommendedDocumentStyle: "sobre",
  source: "sector-default",
  colorConfidence: 0.5,
};

// ─── Color utilities ────────────────────────

function getContrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? "#1a1a1a" : "#ffffff";
}

// ─── Public API ─────────────────────────────

/**
 * Extracts brand identity from available sources.
 * Priority: logo → website → sector default
 */
export function extractBrandIdentity(
  sector: string,
  _logo?: string | null,
  _websiteUrl?: string
): BrandIdentity {
  // For now, use sector-based palette.
  // Logo analysis and website extraction would require AI calls
  // which are handled in the edge function if needed.
  
  const sectorKey = sector?.toLowerCase() || "autre";
  const sectorPalette = SECTOR_PALETTES[sectorKey] || SECTOR_PALETTES["autre"];

  const brand: BrandIdentity = {
    ...DEFAULT_PALETTE,
    ...sectorPalette,
    textOnPrimary: getContrastColor(sectorPalette.primaryColor || DEFAULT_PALETTE.primaryColor),
    source: "sector-default",
    colorConfidence: 0.5,
  };

  return brand;
}

/**
 * Build brand context string for the AI prompt
 */
export function buildBrandContext(brand: BrandIdentity): string {
  return `IDENTITÉ VISUELLE DÉTECTÉE (source: ${brand.source}) :
Couleur primaire : ${brand.primaryColor}
Couleur secondaire : ${brand.secondaryColor}
Couleur accent : ${brand.accentColor}
Style documentaire recommandé : ${brand.recommendedDocumentStyle}
Police : ${brand.fontFamily}, ${brand.fontFamilyFallback}
Note : le CSS de mise en forme sera appliqué automatiquement. Tu rédiges le contenu textuel uniquement, structuré en HTML sémantique avec les classes CSS du thème (section-title, article, article-number, info-box, legal-warning, signature-section, etc.).`;
}
