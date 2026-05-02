import { useMemo } from "react";
import RichTextEditor from "@/components/RichTextEditor";
import { Button } from "@/components/ui/button";
import { Copy, FileDown, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { resolveTokensForExport } from "@/components/documents/headerFooterUtils";
import { buildExportDocument } from "@/lib/engine/document-engine";
import type { EngineResult, EngineContext } from "@/lib/engine/types";

interface DocumentPreviewProps {
  formValues: Record<string, any>;
  generatedContent: string | null;
  onContentChange: (html: string) => void;
  isGenerating: boolean;
  logo: string | null;
  documentTitle: string;
  companyName?: string;
  website?: string;
  address?: string;
  phone?: string;
  email?: string;
  customHeader?: string;
  customFooter?: string;
  engineResult?: EngineResult | null;
  engineContext?: EngineContext | null;
}

const FIELD_LABELS_FR: Record<string, string> = {
  employerName: "Nom de l'employeur",
  employerAddress: "Adresse de l'entreprise",
  employeeName: "Nom de l'employé(e)",
  employeeAddress: "Adresse de l'employé(e)",
  position: "Poste",
  department: "Département",
  startDate: "Date de début",
  endDate: "Date de fin",
  workLocation: "Lieu de travail",
  salary: "Salaire",
  schedule: "Horaire de travail",
  probationPeriod: "Période d'essai",
  benefits: "Avantages sociaux",
  supervisor: "Superviseur",
  companyName: "Nom de l'entreprise",
};

function buildBasicPreview(values: Record<string, any>, title: string): string {
  const parts: string[] = [];
  parts.push(`<h1 style="text-align:center">${title.toUpperCase()}</h1>`);
  const skipKeys = new Set(["logo", "criteria", "risks", "trainings"]);
  for (const [key, val] of Object.entries(values)) {
    if (!val || skipKeys.has(key) || typeof val === "boolean") continue;
    if (Array.isArray(val)) continue;
    const label = FIELD_LABELS_FR[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
    parts.push(`<p><strong>${label} :</strong> ${String(val)}</p>`);
  }
  return parts.join("");
}

function buildHeaderHtml(logo: string | null, companyName?: string, website?: string, customHeader?: string, address?: string, phone?: string, email?: string): string {
  if (customHeader) {
    return resolveTokensForExport(customHeader, { logo, companyName, website, address, phone, email }) + `<div style="margin-bottom:12px"></div>`;
  }
  const parts: string[] = [];
  if (logo) parts.push(`<div style="margin-bottom:4px"><img src="${logo}" style="max-height:50px;max-width:180px" /></div>`);
  if (companyName) parts.push(`<div style="font-weight:bold;font-size:12pt">${companyName}</div>`);
  if (website) parts.push(`<div style="font-size:9pt;color:#666">${website}</div>`);
  if (parts.length > 0) parts.push(`<hr style="border:none;border-top:1px solid #ccc;margin:8px 0 16px" />`);
  return parts.join("");
}

function buildFooterHtml(companyName?: string, customFooter?: string, address?: string, phone?: string, email?: string, website?: string, logo?: string | null): string {
  if (customFooter) {
    return `<div style="margin-top:30px">${resolveTokensForExport(customFooter, { logo, companyName, address, phone, email, website })}</div>`;
  }
  const parts: string[] = [];
  parts.push(`<div style="font-size:8pt;color:#666;margin-top:30px;border-top:1px solid #eee;padding-top:8px">`);
  if (companyName) parts.push(`<div style="margin-bottom:4px">Confidentiel — ${companyName}</div>`);
  parts.push(`Ce document a été généré à titre de modèle. Il ne constitue pas un avis juridique.</div>`);
  return parts.join("");
}

const DocumentPreview = ({
  formValues,
  generatedContent,
  onContentChange,
  isGenerating,
  logo,
  documentTitle,
  companyName,
  website,
  address,
  phone,
  email,
  customHeader,
  customFooter,
  engineResult,
  engineContext,
}: DocumentPreviewProps) => {
  const { toast } = useToast();

  const previewContent = useMemo(() => {
    if (generatedContent) return generatedContent;
    const hasContent = Object.values(formValues).some((v) => v && v !== "" && !(Array.isArray(v) && v.length === 0));
    if (!hasContent) return "";
    return buildBasicPreview(formValues, documentTitle);
  }, [formValues, generatedContent, documentTitle]);

  const isEmpty = !previewContent;

  const handleCopy = async () => {
    const div = document.createElement("div");
    div.innerHTML = previewContent;
    await navigator.clipboard.writeText(div.textContent || "");
    toast({ title: "Copié !", description: "Le document a été copié." });
  };

  const exportStyles = `
    @page { margin: 2.5cm; size: A4; }
    body {
      font-family: Calibri, Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #1a1a1a;
      margin: 0;
      padding: 0;
      background: white;
    }
    h1 { font-size: 16pt; text-align: center; text-transform: uppercase; font-weight: bold; margin: 24px 0 12px; }
    h2 { font-size: 13pt; margin-top: 20px; margin-bottom: 8px; font-weight: bold; }
    h3 { font-size: 11.5pt; margin-top: 14px; margin-bottom: 6px; font-weight: bold; }
    p { margin: 0 0 8px 0; text-align: justify; }
    strong, b { font-weight: bold; }
    em, i { font-style: italic; }
    u { text-decoration: underline; }
    s { text-decoration: line-through; }
    sub { vertical-align: sub; font-size: 0.8em; }
    sup { vertical-align: super; font-size: 0.8em; }
    a { color: #2563eb; text-decoration: underline; }
    blockquote {
      border-left: 4px solid #94a3b8;
      padding: 8px 16px;
      margin: 12px 0;
      background: #f8fafc;
      border-radius: 0 4px 4px 0;
      font-style: italic;
      color: #475569;
    }
    hr { border: none; border-top: 1px solid #d1d5db; margin: 16px 0; }
    ul, ol { padding-left: 24px; margin: 8px 0; }
    li { margin-bottom: 4px; }
    ul[data-type="taskList"] { list-style: none; padding-left: 0; }
    ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: 8px; }
    ul[data-type="taskList"] input[type="checkbox"] { margin-top: 3px; }
    table { border-collapse: collapse; width: 100%; margin: 12px 0; }
    td, th { border: 1px solid #d1d5db; padding: 8px 10px; font-size: 10pt; vertical-align: top; }
    th { background: #f3f4f6; font-weight: 600; }
    img { max-width: 100%; height: auto; margin: 8px 0; }
    pre { background: #f3f4f6; padding: 12px; border-radius: 4px; font-family: Courier New, monospace; font-size: 9pt; overflow-x: auto; }
    code { font-family: Courier New, monospace; font-size: 9pt; background: #f3f4f6; padding: 2px 4px; border-radius: 2px; }
    .variable-token { background: #dbeafe; color: #1d4ed8; padding: 1px 4px; border-radius: 3px; font-size: 9pt; font-family: monospace; }
    mark { padding: 1px 2px; border-radius: 2px; }
  `;

  const handleDownloadPdf = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    let fullHtml: string;
    if (engineResult && engineContext) {
      fullHtml = buildExportDocument(previewContent, engineContext, engineResult);
    } else {
      const headerHtml = buildHeaderHtml(logo, companyName, website, customHeader, address, phone, email);
      const footerHtml = buildFooterHtml(companyName, customFooter, address, phone, email, website, logo);
      fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${documentTitle}</title><style>${exportStyles}</style></head><body>${headerHtml}${previewContent}${footerHtml}</body></html>`;
    }

    printWindow.document.write(fullHtml);
    printWindow.document.close();
    printWindow.print();
  };

  const handleDownloadWord = () => {
    try {
      let fullHtml: string;
      if (engineResult && engineContext) {
        fullHtml = buildExportDocument(previewContent, engineContext, engineResult);
      } else {
        const headerHtml = buildHeaderHtml(logo, companyName, website, customHeader, address, phone, email);
        const footerHtml = buildFooterHtml(companyName, customFooter, address, phone, email, website, logo);
        fullHtml = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]--><style>${exportStyles}</style></head><body>${headerHtml}${previewContent}${footerHtml}</body></html>`;
      }
      const blob = new Blob(['\ufeff' + fullHtml], { type: "application/msword;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${documentTitle.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.doc`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de générer le fichier Word." });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-display font-bold text-foreground">Aperçu du document</h2>
        {isGenerating && (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rédaction IA...
          </span>
        )}
      </div>

      {isEmpty ? (
        <div className="border rounded-lg bg-card p-12 flex flex-col items-center justify-center text-center min-h-[400px]">
          <div className="p-3 rounded-full bg-muted mb-4">
            <FileText className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-sm">Remplissez le formulaire pour voir l'aperçu</p>
        </div>
      ) : (
        <>
          {customHeader && (
            <div className="border-b pb-2 mb-1">
              <div className="text-xs" dangerouslySetInnerHTML={{
                __html: resolveTokensForExport(customHeader, { logo, companyName, website, address, phone, email })
              }} />
            </div>
          )}

          <RichTextEditor
            content={previewContent}
            onChange={onContentChange}
            editable={true}
            brandColors={engineResult?.brand ? {
              primary: engineResult.brand.primaryColor,
              secondary: engineResult.brand.secondaryColor,
              accent: engineResult.brand.accentColor,
              font: engineResult.brand.fontFamily,
            } : undefined}
          />

          {customFooter && (
            <div className="border-t pt-2 mt-1">
              <div className="text-[11px]" dangerouslySetInnerHTML={{
                __html: resolveTokensForExport(customFooter, { logo, companyName, website, address, phone, email })
              }} />
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-4 w-4 mr-1" /> Copier
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
              <FileDown className="h-4 w-4 mr-1" /> PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadWord}>
              <FileDown className="h-4 w-4 mr-1" /> Word
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default DocumentPreview;
