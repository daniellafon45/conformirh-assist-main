import { useState, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import MeetingForm, { type MeetingData } from "@/components/MeetingForm";
import LivePreview from "@/components/LivePreview";
import CompanyProfile, { usePersistedProfile } from "@/components/documents/CompanyProfile";
import HeaderFooterEditor from "@/components/documents/HeaderFooterEditor";
import { supabase } from "@/integrations/supabase/client";
import { FileText, ClipboardList, Zap, ArrowLeft } from "lucide-react";
import { useProfileVisibility } from "@/hooks/use-profile-visibility";
import { useToast } from "@/hooks/use-toast";
import { logDocumentGeneration } from "@/lib/engine/audit-logger";
import type { KnowledgeBaseData } from "@/components/documents/KnowledgeBase";
import { getCompanyProfileUpdates, getEffectiveCompanyInfo, syncCompanyProfileIntoValues, withEffectiveCompanyFields } from "@/lib/company-sync";

const Index = () => {
  const [formData, setFormData] = useState<MeetingData>({
    companyName: "",
    employerAddress: "",
    employerPhone: "",
    employerEmail: "",
    companyWebsite: "",
    title: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "",
    endTime: "",
    location: "",
    organizer: "",
    author: "",
    participants: [""],
    objectives: "",
    notes: "",
    decisions: "",
    nextSteps: "",
    additionalNotes: "",
    logo: null,
  });
  const [generatedReport, setGeneratedReport] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [profile, setProfile] = usePersistedProfile();
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBaseData>({ instructions: "", documents: [] });
  const { toast } = useToast();
  const { showCompanyProfile } = useProfileVisibility();

  const handleFormChange = useCallback((data: MeetingData) => {
    setFormData(data);
    const updates = getCompanyProfileUpdates(data as unknown as Record<string, any>, profile);
    if (Object.keys(updates).length > 0) {
      setProfile({ ...profile, ...updates });
    }
  }, [profile, setProfile]);

  useEffect(() => {
    setFormData((prev) => syncCompanyProfileIntoValues(prev as unknown as Record<string, any>, profile) as MeetingData);
  }, [profile.companyName, profile.address, profile.phone, profile.email, profile.website]);

  const handleReportChange = useCallback((html: string) => {
    setGeneratedReport(html);
  }, []);

  const handleGenerate = async (data: MeetingData) => {
    setIsGenerating(true);
    try {
      const effectiveCompany = getEffectiveCompanyInfo(data as unknown as Record<string, any>, profile);
      const syncedData = withEffectiveCompanyFields(data as unknown as Record<string, any>, effectiveCompany) as unknown as MeetingData;
      const { data: result, error } = await supabase.functions.invoke("generate-report", {
        body: { meetingData: { ...syncedData, logo: undefined } },
      });
      if (error) throw error;
      if (result?.error) {
        toast({ variant: "destructive", title: "Erreur", description: result.error });
        return;
      }
      const text = result.report as string;
      const lines = text.split("\n");
      const parts: string[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (trimmed === trimmed.toUpperCase() && trimmed.length > 3 && !trimmed.startsWith("-") && !trimmed.startsWith("•")) {
          parts.push(`<h2>${trimmed}</h2>`);
        } else if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
          parts.push(`<li>${trimmed.slice(2)}</li>`);
        } else {
          parts.push(`<p>${trimmed}</p>`);
        }
      }
      const html = parts.join("").replace(/(<li>.*?<\/li>)+/g, (m) => `<ul>${m}</ul>`);
      setGeneratedReport(html);

      // Audit log
      logDocumentGeneration({
        documentType: "proces-verbal",
        documentTitle: "Procès-verbal de réunion",
        employeeCount: profile.employeeCount,
        sector: profile.sector,
        lawsApplied: [],
        brandSource: "sector-default",
        chartsGenerated: [],
        attachmentsUsed: [],
        mode: "ia",
      });
    } catch (e: any) {
      console.error(e);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de générer le procès-verbal." });
    } finally {
      setIsGenerating(false);
    }
  };

  const effectiveCompany = getEffectiveCompanyInfo(formData as unknown as Record<string, any>, profile);
  const companyName = effectiveCompany.companyName;

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-hero">
        <div className="container py-6 md:py-8">
          <div className="flex items-center justify-between mb-4">
            <Link to="/outils/documents" className="inline-flex items-center gap-1.5 text-xs text-primary-foreground/80 hover:text-primary-foreground transition-colors">
              <ArrowLeft className="h-3.5 w-3.5" />
              Tous les générateurs
            </Link>
          </div>
          <div className="text-center">
            <h1 className="text-2xl md:text-3xl font-display font-bold text-primary-foreground tracking-tight mb-2">
              Rédacteur de Procès-Verbal
            </h1>
            <p className="text-primary-foreground/80 text-sm max-w-xl mx-auto">
              Générez automatiquement des procès-verbaux professionnels grâce à l'intelligence artificielle.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              {[
                { icon: ClipboardList, label: "Structuré" },
                { icon: Zap, label: "IA intégrée" },
                { icon: FileText, label: "Professionnel" },
              ].map(({ icon: Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium bg-primary-foreground/15 backdrop-blur-sm text-primary-foreground">
                  <Icon className="h-3 w-3" /> {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="container py-6 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[42%_58%] gap-6">
          <div>
            <div className="bg-card rounded-xl border shadow-card p-5 md:p-6 space-y-6">
              {showCompanyProfile && (
                <div>
                  <h2 className="text-sm font-semibold text-foreground mb-3 pb-1 border-b">Profil de l'entreprise</h2>
                  <CompanyProfile value={profile} onChange={setProfile} companyName={companyName} logo={formData.logo} />
                </div>
              )}

              {/* Header/Footer editor always visible (both RH and Employee) */}
              {!showCompanyProfile && (
                <div className="space-y-3">
                  <HeaderFooterEditor
                    mode="header"
                    value={profile.customHeader || ""}
                    onChange={(html) => setProfile({ ...profile, customHeader: html })}
                    logo={formData.logo}
                    companyName={companyName}
                    companyAddress={effectiveCompany.address}
                    companyPhone={effectiveCompany.phone}
                    companyEmail={effectiveCompany.email}
                    companyWebsite={effectiveCompany.website}
                  />
                  <HeaderFooterEditor
                    mode="footer"
                    value={profile.customFooter || ""}
                    onChange={(html) => setProfile({ ...profile, customFooter: html })}
                    logo={formData.logo}
                    companyName={companyName}
                    companyAddress={effectiveCompany.address}
                    companyPhone={effectiveCompany.phone}
                    companyEmail={effectiveCompany.email}
                    companyWebsite={effectiveCompany.website}
                  />
                </div>
              )}

              <div>
                <h2 className="text-lg font-display font-bold text-foreground mb-1">Informations de la réunion</h2>
                <p className="text-muted-foreground text-xs mb-5">Remplissez les champs pour générer votre procès-verbal.</p>
                <MeetingForm
                  onGenerate={handleGenerate}
                  isGenerating={isGenerating}
                  onChange={handleFormChange}
                  initialData={formData}
                  knowledgeBase={knowledgeBase}
                  onKnowledgeBaseChange={setKnowledgeBase}
                />
              </div>
            </div>
          </div>

          <div className="md:sticky md:top-6 md:self-start">
            <LivePreview
              formData={formData}
              generatedReport={generatedReport}
              onReportChange={handleReportChange}
              isGenerating={isGenerating}
              logo={formData.logo}
              customHeader={profile.customHeader}
              customFooter={profile.customFooter}
              companyName={companyName}
              website={effectiveCompany.website}
              address={effectiveCompany.address}
              phone={effectiveCompany.phone}
              email={effectiveCompany.email}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
