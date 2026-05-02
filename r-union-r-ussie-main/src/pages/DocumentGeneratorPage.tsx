import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import type { AttachmentFile } from "@/components/documents/GeneratorForm";
import type { KnowledgeBaseData } from "@/components/documents/KnowledgeBase";
import { getGeneratorById, getCategoryForGenerator } from "@/lib/generators/configs";
import CompanyProfile, { usePersistedProfile } from "@/components/documents/CompanyProfile";
import GeneratorForm from "@/components/documents/GeneratorForm";
import DocumentPreview from "@/components/documents/DocumentPreview";
import HeaderFooterEditor from "@/components/documents/HeaderFooterEditor";
import { useToast } from "@/hooks/use-toast";
import { useProfileVisibility } from "@/hooks/use-profile-visibility";
import { ArrowLeft, AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { prepareDocumentContext, generateDocument } from "@/lib/engine/document-engine";
import type { EngineContext, EngineResult } from "@/lib/engine/types";
import { getCompanyProfileUpdates, getEffectiveCompanyInfo, stripCompanySyncFields, syncCompanyProfileIntoValues, withCompanySyncFields, withEffectiveCompanyFields } from "@/lib/company-sync";

const DocumentGeneratorPage = () => {
  const { generatorId } = useParams<{ generatorId: string }>();
  const config = generatorId ? getGeneratorById(generatorId) : undefined;
  const category = generatorId ? getCategoryForGenerator(generatorId) : undefined;
  const { toast } = useToast();
  const { showCompanyProfile, showLegalThresholds } = useProfileVisibility();
  const [profile, setProfile] = usePersistedProfile();
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [logo, setLogo] = useState<string | null>(null);
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBaseData>({ instructions: "", documents: [] });
  const [engineResult, setEngineResult] = useState<EngineResult | null>(null);
  const engineContextRef = useRef<EngineContext | null>(null);
  const syncedSections = useMemo(() => {
    if (!config) return [];
    return showCompanyProfile
      ? stripCompanySyncFields(config.fields)
      : withCompanySyncFields(config.fields);
  }, [config, showCompanyProfile]);
  const syncedFieldIds = useMemo(() => new Set(syncedSections.flatMap((section) => section.fields.map((field) => field.id))), [syncedSections]);

  const handleFormChange = useCallback((values: Record<string, any>) => {
    setFormValues(values);
    const updates = getCompanyProfileUpdates(values, profile);
    if (Object.keys(updates).length > 0) {
      setProfile({ ...profile, ...updates });
    }
  }, [profile, setProfile]);

  // Pre-fill form fields from profile when form is initialized or profile changes
  useEffect(() => {
    setFormValues((prev) => {
      return syncCompanyProfileIntoValues(prev, profile, syncedFieldIds);
    });
  }, [profile.companyName, profile.phone, profile.email, profile.address, profile.website, syncedFieldIds]);

  const handleContentChange = useCallback((html: string) => {
    setGeneratedContent(html);
  }, []);

  const handleGenerate = async () => {
    if (!config) return;
    setIsGenerating(true);

    try {
      // Build engine context
      // Determine active user profile
      const profilePref = localStorage.getItem("user_profile_preference");
      const activeUserProfile: "rh" | "employee" = (profilePref === "emp" || profilePref === "employee") ? "employee" : "rh";
      const effectiveCompany = getEffectiveCompanyInfo(formValues, profile);
      const syncedFormValues = withEffectiveCompanyFields(formValues, effectiveCompany);
      const syncedProfile = {
        ...profile,
        companyName: effectiveCompany.companyName,
        address: effectiveCompany.address,
        phone: effectiveCompany.phone,
        email: effectiveCompany.email,
        website: effectiveCompany.website,
      };

      const context: EngineContext = {
        documentType: config.id,
        documentTitle: config.title,
        formData: syncedFormValues,
        companyProfile: syncedProfile,
        logo,
        attachments: attachments.map((a) => ({ name: a.name, type: a.type, size: a.size })),
        promptInstructions: config.promptInstructions,
        hasSignatureBlock: config.hasSignatureBlock,
        signatureLabels: config.signatureLabels,
        knowledgeBase: (knowledgeBase.instructions || knowledgeBase.documents.length > 0) ? knowledgeBase : undefined,
        userProfile: activeUserProfile,
      };
      engineContextRef.current = context;

      // Phase 1: Prepare (client-side layers 1-6)
      const result = prepareDocumentContext(context);
      setEngineResult(result);

      // Check for blocking errors
      if (result.hasBlockingErrors) {
        const blockingErrors = result.validations.filter((v) => !v.passed && v.severity === "BLOQUANT");
        toast({
          variant: "destructive",
          title: "Erreurs bloquantes détectées",
          description: blockingErrors.map((e) => e.message).join(" | "),
        });
        setIsGenerating(false);
        return;
      }

      // Show warnings
      const warnings = result.validations.filter((v) => !v.passed && v.severity === "AVERTISSEMENT");
      if (warnings.length > 0) {
        toast({
          title: "Avertissements",
          description: warnings.map((w) => w.message).join(" | "),
        });
      }

      // Phase 2: Generate (AI call + post-processing)
      const { content, mode } = await generateDocument(context, result);
      setGeneratedContent(content);

      if (mode === "fallback") {
        toast({
          title: "Document généré en mode standard",
          description: "Conforme mais moins personnalisé. Réessayez dans quelques instants.",
        });
      } else {
        const chartCount = result.charts.length;
        const clauseCount = result.legalClauses.length;
        toast({
          title: "Document généré avec succès",
          description: `${clauseCount} clause${clauseCount > 1 ? "s" : ""} légale${clauseCount > 1 ? "s" : ""} intégrée${clauseCount > 1 ? "s" : ""}${chartCount > 0 ? `, ${chartCount} graphique${chartCount > 1 ? "s" : ""}` : ""}.`,
        });
      }
    } catch (e: any) {
      console.error(e);
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de générer le document." });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!config) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-muted-foreground mb-4">Générateur introuvable</p>
          <Link to="/outils/documents">
            <Button variant="outline">Retour à la liste</Button>
          </Link>
        </div>
      </div>
    );
  }

  const effectiveCompany = getEffectiveCompanyInfo(formValues, profile);
  const companyName = effectiveCompany.companyName;

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-hero">
        <div className="container py-4 md:py-6">
          <Link to="/outils/documents" className="inline-flex items-center gap-1 text-primary-foreground/70 hover:text-primary-foreground text-sm mb-2 transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" /> Tous les générateurs
          </Link>
          <h1 className="text-xl md:text-2xl font-display font-bold text-primary-foreground tracking-tight">
            {config.title}
          </h1>
          {category && (
            <p className="text-primary-foreground/60 text-xs mt-1">{category.title}</p>
          )}
        </div>
      </header>

      <main className="container py-6 max-w-7xl">
        {config.warning && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 mb-6">
            <p className="text-sm text-destructive font-medium">{config.warning}</p>
          </div>
        )}

        {/* Validation banners — only show in RH mode */}
        {showLegalThresholds && engineResult && engineResult.validations.filter((v) => !v.passed).length > 0 && (
          <div className="space-y-2 mb-4">
            {engineResult.validations
              .filter((v) => !v.passed)
              .map((v, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
                    v.severity === "BLOQUANT"
                      ? "border-destructive/40 bg-destructive/5 text-destructive"
                      : v.severity === "AVERTISSEMENT"
                      ? "border-yellow-500/40 bg-yellow-500/5 text-yellow-700"
                      : "border-blue-500/40 bg-blue-500/5 text-blue-700"
                  }`}
                >
                  {v.severity === "BLOQUANT" ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{v.message}</span>
                </div>
              ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[42%_58%] gap-6">
          <div>
            <div className="bg-card rounded-xl border shadow-card p-5 md:p-6 space-y-6">
              {showCompanyProfile && (
                <div>
                  <h2 className="text-sm font-semibold text-foreground mb-3 pb-1 border-b">Profil de l'entreprise</h2>
                  <CompanyProfile value={profile} onChange={setProfile} companyName={companyName} logo={logo} />
                </div>
              )}

              {/* Header/Footer editor always visible (both RH and Employee) */}
              {!showCompanyProfile && (
                <div className="space-y-3">
                  <HeaderFooterEditor
                    mode="header"
                    value={profile.customHeader || ""}
                    onChange={(html) => setProfile({ ...profile, customHeader: html })}
                    logo={logo}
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
                    logo={logo}
                    companyName={companyName}
                    companyAddress={effectiveCompany.address}
                    companyPhone={effectiveCompany.phone}
                    companyEmail={effectiveCompany.email}
                    companyWebsite={effectiveCompany.website}
                  />
                </div>
              )}

              <GeneratorForm
                sections={syncedSections}
                profile={profile}
                values={formValues}
                onChange={handleFormChange}
                onGenerate={handleGenerate}
                isGenerating={isGenerating}
                logo={logo}
                onLogoChange={setLogo}
                documentTitle={config.title}
                documentType={config.id}
                attachments={attachments}
                onAttachmentsChange={setAttachments}
                knowledgeBase={knowledgeBase}
                onKnowledgeBaseChange={setKnowledgeBase}
              />
            </div>
          </div>

          <div className="md:sticky md:top-6 md:self-start">
            <DocumentPreview
              formValues={formValues}
              generatedContent={generatedContent}
              onContentChange={handleContentChange}
              isGenerating={isGenerating}
              logo={logo}
              documentTitle={config.title}
              companyName={companyName}
              website={effectiveCompany.website}
              address={effectiveCompany.address}
              phone={effectiveCompany.phone}
              email={effectiveCompany.email}
              customHeader={profile.customHeader}
              customFooter={profile.customFooter}
              engineResult={engineResult}
              engineContext={engineContextRef.current}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default DocumentGeneratorPage;
