import { Button } from "@/components/ui/button";
import { Copy, Download, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReportPreviewProps {
  report: string;
  logo: string | null;
  onReset: () => void;
}

const ReportPreview = ({ report, logo, onReset }: ReportPreviewProps) => {
  const { toast } = useToast();

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(report);
    toast({ title: "Copié !", description: "Le procès-verbal a été copié dans le presse-papiers." });
  };

  const downloadAsText = () => {
    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `proces-verbal-${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-display font-bold text-foreground">Procès-verbal généré</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={copyToClipboard}>
            <Copy className="h-4 w-4 mr-1" /> Copier
          </Button>
          <Button variant="outline" size="sm" onClick={downloadAsText}>
            <Download className="h-4 w-4 mr-1" /> Télécharger
          </Button>
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4 mr-1" /> Nouveau
          </Button>
        </div>
      </div>
      <div className="bg-card rounded-lg border p-8 shadow-card">
        {logo && (
          <div className="mb-6 flex justify-center">
            <img src={logo} alt="Logo entreprise" className="h-16 w-auto max-w-[200px] object-contain" />
          </div>
        )}
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-card-foreground font-sans">
          {report}
        </div>
      </div>
    </div>
  );
};

export default ReportPreview;
