// ═══════════════════════════════════════════
// Types centraux du moteur documentaire
// ═══════════════════════════════════════════

export interface BrandIdentity {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textOnPrimary: string;
  fontFamily: string;
  fontFamilyFallback: string;
  style: "minimaliste" | "corporate" | "coloré" | "institutionnel" | "moderne" | "classique";
  recommendedDocumentStyle: "épuré" | "structuré" | "coloré" | "sobre";
  source: "logo" | "website" | "sector-default";
  colorConfidence: number;
}

export interface DocumentTheme {
  css: string;
  chartColors: {
    primary: string;
    secondary: string;
    accent: string;
    light: string;
    veryLight: string;
    grid: string;
    text: string;
  };
}

export interface LegalClause {
  code: string;
  name: string;
  obligation?: string;
  clause: string;
  documentTypes: string[];
}

export interface LegalThreshold {
  minEmployees?: number;
  minPayroll?: number;
  label: string;
  laws: LegalClause[];
}

export interface ValidationResult {
  rule: string;
  passed: boolean;
  message: string;
  severity: "BLOQUANT" | "AVERTISSEMENT" | "INFO";
}

export interface AttachmentAnalysis {
  fileName: string;
  detectedType: string;
  placement: string;
  instruction: string;
  extractedInfo?: string[];
}

export interface ChartConfig {
  id: string;
  type: "bar" | "horizontalBar" | "doughnut" | "radar" | "line";
  title: string;
  placement: string;
  data: any;
}

export interface KnowledgeBaseDocument {
  fileName: string;
  nature: string;
  relevantExtracts: string;
  integrationInstructions: string;
}

export interface KnowledgeBaseData {
  instructions: string;
  documents: KnowledgeBaseDocument[];
}

export interface EngineContext {
  documentType: string;
  documentTitle: string;
  formData: Record<string, any>;
  companyProfile: {
    employeeCount: number;
    annualPayroll: number;
    sector: string;
    website?: string;
    address?: string;
    phone?: string;
    email?: string;
    customHeader?: string;
    customFooter?: string;
  };
  logo?: string | null;
  attachments: Array<{ name: string; type: string; size: number; dataUrl?: string }>;
  promptInstructions: string;
  hasSignatureBlock?: boolean;
  signatureLabels?: string[];
  knowledgeBase?: KnowledgeBaseData;
  userProfile?: "rh" | "employee";
}

export interface EngineResult {
  legalClauses: LegalClause[];
  validations: ValidationResult[];
  brand: BrandIdentity;
  theme: DocumentTheme;
  attachmentAnalyses: AttachmentAnalysis[];
  charts: ChartConfig[];
  prompt: { system: string; user: string };
  hasBlockingErrors: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  documentType: string;
  documentTitle: string;
  version: string;
  employeeCount: number;
  sector: string;
  lawsApplied: string[];
  brandSource: string;
  chartsGenerated: string[];
  attachmentsUsed: string[];
  mode: "ia" | "fallback";
  modified: boolean;
}
