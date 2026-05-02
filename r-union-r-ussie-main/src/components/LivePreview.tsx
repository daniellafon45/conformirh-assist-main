import { useMemo } from "react";
import type { MeetingData } from "@/components/MeetingForm";
import RichTextEditor from "@/components/RichTextEditor";
import { Button } from "@/components/ui/button";
import { Copy, FileText, FileDown, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { resolveTokensForExport } from "@/components/documents/headerFooterUtils";

interface LivePreviewProps {
  formData: MeetingData;
  generatedReport: string | null;
  onReportChange: (html: string) => void;
  isGenerating: boolean;
  logo?: string | null;
  customHeader?: string;
  customFooter?: string;
  companyName?: string;
  website?: string;
  address?: string;
  phone?: string;
  email?: string;
}

function formatDateFr(dateStr: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function buildPreviewHtml(data: MeetingData): string {
  const parts: string[] = [];
  
  parts.push(`<h1 style="text-align:center">PROCÈS-VERBAL DE RÉUNION</h1>`);
  
  if (data.title) parts.push(`<h2 style="text-align:center">${data.title}</h2>`);
  
  const meta: string[] = [];
  if (data.date) meta.push(`<strong>Date :</strong> ${formatDateFr(data.date)}`);
  if (data.startTime || data.endTime) {
    const time = [data.startTime, data.endTime].filter(Boolean).join(" – ");
    meta.push(`<strong>Horaire :</strong> ${time}`);
  }
  if (data.location) meta.push(`<strong>Lieu :</strong> ${data.location}`);
  if (data.organizer) meta.push(`<strong>Organisateur :</strong> ${data.organizer}`);
  if (data.author) meta.push(`<strong>Rédacteur :</strong> ${data.author}`);
  if (meta.length) parts.push(`<p>${meta.join("<br/>")}</p>`);

  const participants = data.participants.filter(Boolean);
  if (participants.length) {
    parts.push(`<h2>PARTICIPANTS</h2>`);
    parts.push(`<ul>${participants.map(p => `<li>${p}</li>`).join("")}</ul>`);
  }

  if (data.objectives) {
    parts.push(`<h2>ORDRE DU JOUR</h2>`);
    parts.push(`<p>${data.objectives.replace(/\n/g, "<br/>")}</p>`);
  }

  if (data.notes) {
    parts.push(`<h2>POINTS DISCUTÉS</h2>`);
    parts.push(`<p>${data.notes.replace(/\n/g, "<br/>")}</p>`);
  }

  if (data.decisions) {
    parts.push(`<h2>DÉCISIONS PRISES</h2>`);
    parts.push(`<p>${data.decisions.replace(/\n/g, "<br/>")}</p>`);
  }

  if (data.nextSteps) {
    parts.push(`<h2>PROCHAINES ÉTAPES</h2>`);
    parts.push(`<p>${data.nextSteps.replace(/\n/g, "<br/>")}</p>`);
  }

  if (data.additionalNotes) {
    parts.push(`<h2>NOTES ADDITIONNELLES</h2>`);
    parts.push(`<p>${data.additionalNotes.replace(/\n/g, "<br/>")}</p>`);
  }

  return parts.join("");
}

function buildHeaderHtml(logo: string | null | undefined, companyName?: string, website?: string, customHeader?: string, address?: string, phone?: string, email?: string): string {
  if (customHeader) {
    return resolveTokensForExport(customHeader, { logo, companyName, website, address, phone, email }) +
      `<div style="margin-bottom:12px"></div>`;
  }
  const parts: string[] = [];
  if (logo) parts.push(`<div style="text-align:center;margin-bottom:8px"><img src="${logo}" style="max-height:60px;max-width:200px" /></div>`);
  return parts.join("");
}

function buildFooterHtml(companyName?: string, customFooter?: string, logo?: string | null, website?: string, address?: string, phone?: string, email?: string): string {
  if (customFooter) {
    return `<div style="margin-top:30px">${resolveTokensForExport(customFooter, { logo, companyName, website, address, phone, email })}</div>`;
  }
  return "";
}

const LivePreview = ({ formData, generatedReport, onReportChange, isGenerating, logo, customHeader, customFooter, companyName, website, address, phone, email }: LivePreviewProps) => {
  const { toast } = useToast();

  const previewContent = useMemo(() => {
    if (generatedReport) return generatedReport;
    const hasContent = formData.title || formData.notes || formData.objectives || formData.participants.some(Boolean);
    if (!hasContent) return "";
    return buildPreviewHtml(formData);
  }, [formData, generatedReport]);

  const isEmpty = !previewContent;

  const handleCopy = async () => {
    const div = document.createElement("div");
    div.innerHTML = previewContent;
    await navigator.clipboard.writeText(div.textContent || "");
    toast({ title: "Copié !", description: "Le procès-verbal a été copié." });
  };

  const handleDownloadPdf = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const headerHtml = buildHeaderHtml(logo, companyName, website, customHeader, address, phone, email);
    const footerHtml = buildFooterHtml(companyName, customFooter, logo, website, address, phone, email);
    printWindow.document.write(`<!DOCTYPE html><html><head><title>Procès-verbal</title><style>
      @page { margin: 2.5cm; }
      body{font-family:Calibri,Georgia,sans-serif;font-size:11pt;line-height:1.5;color:#000;padding:0;margin:0}
      h1{font-size:14pt;text-align:center;text-transform:uppercase;font-weight:bold;margin-bottom:8px}
      h2{font-size:12pt;margin-top:16px;margin-bottom:8px;font-weight:bold}
      p{margin:4px 0}ul{padding-left:20px}li{margin:3px 0}
      table{border-collapse:collapse;width:100%}
      td,th{border:1px solid #ccc;padding:6px 8px;font-size:10pt}
      th{background:#f3f4f6;font-weight:bold}
    </style></head><body>${headerHtml}${previewContent}${footerHtml}</body></html>`);
    printWindow.document.close();
    printWindow.print();
  };

  const handleDownloadWord = async () => {
    try {
      const headerHtml = buildHeaderHtml(logo, companyName, website, customHeader, address, phone, email);
      const footerHtml = buildFooterHtml(companyName, customFooter, logo, website, address, phone, email);
      const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        body{font-family:Calibri,Georgia,sans-serif;font-size:11pt;line-height:1.5;color:#000}
        h1{font-size:14pt;text-align:center;text-transform:uppercase;font-weight:bold}
        h2{font-size:12pt;font-weight:bold}
        table{border-collapse:collapse;width:100%}
        td,th{border:1px solid #ccc;padding:6px 8px;font-size:10pt}
        th{background:#f3f4f6;font-weight:bold}
      </style></head><body>${headerHtml}${previewContent}${footerHtml}</body></html>`;
      
      const blob = new Blob([fullHtml], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `proces-verbal-${new Date().toISOString().split("T")[0]}.doc`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de générer le fichier Word." });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-display font-bold text-foreground">Aperçu du procès-verbal</h2>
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
          {/* Header preview */}
          {(logo || customHeader) && (
            <div className="border-b pb-2 mb-1">
              {customHeader ? (
                <div className="text-xs" dangerouslySetInnerHTML={{
                  __html: resolveTokensForExport(customHeader, { logo, companyName, website, address, phone, email })
                }} />
              ) : logo ? (
                <div className="flex justify-center py-2">
                  <img src={logo} alt="Logo" className="h-12 w-auto max-w-[160px] object-contain" />
                </div>
              ) : null}
            </div>
          )}

          <RichTextEditor
            content={previewContent}
            onChange={onReportChange}
            editable={true}
          />

          {/* Footer preview */}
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

export default LivePreview;
