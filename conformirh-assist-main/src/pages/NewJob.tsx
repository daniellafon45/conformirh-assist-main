import { Icon } from '@/components/ui/icon';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useCompany } from '@/hooks/useCompany';
import { useJobs } from '@/hooks/useJobs';
import { useDocuments } from '@/hooks/useDocuments';
import { useAIPreferences } from '@/hooks/useAIPreferences';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { extractTextFromFile } from '@/lib/file-parser';
import { employeeDocuments, companyDocuments } from '@/lib/document-types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { LibraryPickerDialog } from '@/components/LibraryPickerDialog';
import { ensureCompanyReferenceModelsFolder } from '@/lib/company-reference-models-folder';

const companySizes = [
  { value: '1-5', label: '1-5 employés' },
  { value: '6-9', label: '6-9 employés' },
  { value: '10-19', label: '10-19 employés' },
  { value: '20-49', label: '20-49 employés' },
  { value: '50-99', label: '50-99 employés' },
  { value: '100+', label: '100+ employés' },
];

export function NewJobPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { activeCompany, activeCompanyId, companies, setActiveCompany, createCompanyAndInitialize } = useCompany();
  const { createJob } = useJobs();
  const { createDocument } = useDocuments();
  const { addReferenceDocument } = useAIPreferences();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set(['contrat-travail', 'lettre-offre', 'formulaire-embauche']));
  
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const isModified = useRef(false);

  // Détection du mode "Nouveau Document" ou "Template spécifique"
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const templateId = params.get('template');
    const isModeDocument = params.get('mode') === 'document';

    if (templateId || isModeDocument) {
      setStep(3);
      setJobForm(prev => ({ ...prev, is_generic: true }));
      
      if (templateId) {
        // Sélectionne uniquement le template spécifique demandé
        setSelectedDocs(new Set([templateId]));
      } else {
        // Mode document générique : sélection par défaut entreprise
        setSelectedDocs(new Set(['politique-teletravail', 'manuel-employe', 'politique-deconnexion']));
      }
    }
  }, []);

  const [isEditingCompany, setIsEditingCompany] = useState(false);
  const [editCompanyForm, setEditCompanyForm] = useState({
    name: activeCompany?.name || '',
    sector: activeCompany?.sector || '',
    icon: 'business',
    logo: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditCompanyForm(prev => ({ ...prev, logo: reader.result as string }));
        isModified.current = true;
      };
      reader.readAsDataURL(file);
    }
  };

  const [jobForm, setJobForm] = useState({
    company_name: activeCompany?.name || '',
    is_generic: false,
    company_size: activeCompany?.company_size || '1-5',
    legal_jurisdiction: (activeCompany?.legal_jurisdiction as any) || 'provincial_qc',
    has_union: activeCompany?.has_union || false,
    employee_first_name: '',
    employee_last_name: '',
    role_title: '',
    contract_type: 'temps_plein',
    start_date: '',
    salary_amount: '',
    salary_frequency: 'annuel',
    probation_period: '',
    work_location: 'presentiel',
    supervisor_name: '',
    professional_email: '',
    is_foreign_worker: false,
    annual_turnover: '',
    total_payroll: '',
    company_website: activeCompany?.website_url || '',
    company_tvq: '',
    company_neq: '',
    company_tps: '',
    prp_responsible_name: activeCompany?.prp_responsible_name || '',
    prp_responsible_email: activeCompany?.prp_responsible_email || '',
  });
  const existingCompany = companies.find(
    (c) => (c.name || '').trim().toLowerCase() === (jobForm.company_name || '').trim().toLowerCase()
  );
  const isNewCompanyName = !!jobForm.company_name?.trim() && !existingCompany;

  /** Valeur du Select alignée sur le job (nom dans le formulaire), pas seulement sur l’entreprise active globale. */
  const jobSelectCompanyId = useMemo((): string | undefined => {
    if (existingCompany) return existingCompany.id;
    const nameEmpty = !(jobForm.company_name || '').trim();
    if (nameEmpty) {
      if (activeCompanyId && companies.some((c) => c.id === activeCompanyId)) return activeCompanyId;
      return companies[0]?.id;
    }
    return undefined;
  }, [existingCompany, jobForm.company_name, activeCompanyId, companies]);

  const [libraryModal, setLibraryModal] = useState<{open: boolean, docId: string, docTitle: string}>({open: false, docId: '', docTitle: ''});
  const [docSelections, setDocSelections] = useState<Record<string, {source: 'generate' | 'library', templateId?: string}>>({});

  const [uploadedRefDocs, setUploadedRefDocs] = useState<{name: string, size: string, file: File}[]>([]);
  const [jobCustomInstructions, setJobCustomInstructions] = useState('');
  const refFileInputRef = useRef<HTMLInputElement>(null);

  const handleRefFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newFiles = Array.from(files).map(f => ({
        name: f.name,
        size: (f.size / 1024).toFixed(1) + ' KB',
        file: f
      }));
      setUploadedRefDocs(prev => [...prev, ...newFiles]);
      toast.success(`${files.length} document(s) modèle ajouté(s)`);
      isModified.current = true;
    }
  };

  useEffect(() => {
    const draft = localStorage.getItem('new_job_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setJobForm(parsed.form);
        setSelectedDocs(new Set(parsed.docs));
        setStep(parsed.step || 1);
        if (typeof parsed.jobCustomInstructions === 'string') {
          setJobCustomInstructions(parsed.jobCustomInstructions);
        }
        toast.info("Brouillon récupéré !");
        isModified.current = false;
        setHasDraft(true);
      } catch (e) {
        console.error("Failed to load draft");
      }
    }
  }, []);

  useEffect(() => {
    if (isModified.current) {
      const draft = JSON.stringify({
        form: jobForm,
        docs: Array.from(selectedDocs),
        step,
        jobCustomInstructions,
      });
      localStorage.setItem('new_job_draft', draft);
    }
  }, [jobForm, selectedDocs, step, jobCustomInstructions]);

  const updateJob = (key: string, value: any) => {
    isModified.current = true;
    setJobForm(prev => ({ ...prev, [key]: value }));
  };

  const applyCompanyToForm = useCallback((target: any) => {
    if (!target) return;
    setEditCompanyForm((prev) => ({
      ...prev,
      name: target.name || '',
      sector: target.sector || prev.sector,
    }));
    setJobForm((prev) => ({
      ...prev,
      company_name: target.name || '',
      company_size: target.company_size || prev.company_size,
      legal_jurisdiction: target.legal_jurisdiction || prev.legal_jurisdiction,
      has_union: target.has_union ?? prev.has_union,
      annual_turnover:
        target.annual_revenue != null && !Number.isNaN(Number(target.annual_revenue))
          ? String(target.annual_revenue)
          : prev.annual_turnover,
      total_payroll:
        target.total_payroll != null && !Number.isNaN(Number(target.total_payroll))
          ? String(target.total_payroll)
          : prev.total_payroll,
      company_website: target.website_url || prev.company_website || '',
      company_neq: target.company_neq || prev.company_neq || '',
      company_tvq: target.company_tvq || prev.company_tvq || '',
      company_tps: target.company_tps || prev.company_tps || '',
      prp_responsible_name: target.prp_responsible_name || prev.prp_responsible_name,
      prp_responsible_email: target.prp_responsible_email || prev.prp_responsible_email,
    }));
  }, []);

  const buildTaxIdsBlock = () => {
    const lines: string[] = [];
    if (jobForm.company_neq?.trim()) lines.push(`NEQ: ${jobForm.company_neq.trim()}`);
    if (jobForm.company_tvq?.trim()) lines.push(`TVQ: ${jobForm.company_tvq.trim()}`);
    if (jobForm.company_tps?.trim()) lines.push(`TPS: ${jobForm.company_tps.trim()}`);
    if (!lines.length) return '';
    return `[IDENTIFIANTS_ENTREPRISE]\n${lines.join('\n')}\n[/IDENTIFIANTS_ENTREPRISE]`;
  };

  const prevActiveCompanyIdRef = useRef<string | null | undefined>(undefined);

  const hadNewJobDraftForm = () => {
    try {
      const raw = localStorage.getItem('new_job_draft');
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { form?: unknown };
      return Boolean(parsed?.form);
    } catch {
      return false;
    }
  };

  /** Aligne le formulaire sur l’entreprise active (liste déroulante, sélecteur global). Ne pas écraser un brouillon au premier rendu. */
  useEffect(() => {
    if (isEditingCompany) return;
    if (!activeCompany || activeCompanyId == null) return;

    if (prevActiveCompanyIdRef.current === undefined) {
      prevActiveCompanyIdRef.current = activeCompanyId;
      if (hadNewJobDraftForm()) return;
      applyCompanyToForm(activeCompany);
      return;
    }

    if (prevActiveCompanyIdRef.current !== activeCompanyId) {
      prevActiveCompanyIdRef.current = activeCompanyId;
      applyCompanyToForm(activeCompany);
    }
  }, [activeCompanyId, activeCompany, isEditingCompany, applyCompanyToForm]);

  const toggleDoc = useCallback((docId: string) => {
    isModified.current = true;
    setSelectedDocs(prev => {
      const next = new Set(prev);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      return next;
    });
  }, []);

  const createNewCompanyNow = async () => {
    const rawName = (jobForm.company_name || editCompanyForm.name || '').trim();
    if (!rawName) {
      toast.error("Veuillez entrer un nom d'entreprise");
      return;
    }
    if (existingCompany) {
      applyCompanyToForm(existingCompany);
      await setActiveCompany.mutateAsync(existingCompany.id);
      toast.success(`Entreprise active: ${existingCompany.name}`);
      return;
    }

    setLoading(true);
    try {
      const created = await createCompanyAndInitialize.mutateAsync({
        name: rawName,
        sector: editCompanyForm.sector || activeCompany?.sector || 'Autre',
        province: activeCompany?.province || 'Québec',
        company_size: jobForm.company_size as any,
        legal_jurisdiction: jobForm.legal_jurisdiction as any,
        has_union: jobForm.has_union,
        annual_revenue: jobForm.annual_turnover ? parseFloat(jobForm.annual_turnover) : null,
        total_payroll: jobForm.total_payroll ? parseFloat(jobForm.total_payroll) : null,
        website_url: jobForm.company_website?.trim() || null,
        company_neq: jobForm.company_neq?.trim() || null,
        company_tvq: jobForm.company_tvq?.trim() || null,
        company_tps: jobForm.company_tps?.trim() || null,
        prp_responsible_name: jobForm.prp_responsible_name || null,
        prp_responsible_email: jobForm.prp_responsible_email || null,
      } as any);
      await setActiveCompany.mutateAsync(created.id);
      applyCompanyToForm(created);
      setIsEditingCompany(false);
      toast.success(`✅ Entreprise "${created.name}" créée et synchronisée`);
    } catch (err: any) {
      toast.error(err?.message || "Impossible de créer l'entreprise");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!validateStep1Compliance()) {
      setStep(1);
      return;
    }
    if (!jobForm.company_name?.trim()) {
      toast.error("Veuillez entrer un nom d'entreprise");
      return;
    }
    setLoading(true);
    try {
      const targetCompany = existingCompany
        ? existingCompany
        : await createCompanyAndInitialize.mutateAsync({
            name: jobForm.company_name.trim(),
            sector: editCompanyForm.sector || activeCompany?.sector || 'Autre',
            province: activeCompany?.province || 'Québec',
            company_size: jobForm.company_size as any,
            legal_jurisdiction: jobForm.legal_jurisdiction as any,
            has_union: jobForm.has_union,
            annual_revenue: jobForm.annual_turnover ? parseFloat(jobForm.annual_turnover) : null,
            total_payroll: jobForm.total_payroll ? parseFloat(jobForm.total_payroll) : null,
            website_url: jobForm.company_website?.trim() || null,
            company_neq: jobForm.company_neq?.trim() || null,
            company_tvq: jobForm.company_tvq?.trim() || null,
            company_tps: jobForm.company_tps?.trim() || null,
            prp_responsible_name: jobForm.prp_responsible_name || null,
            prp_responsible_email: jobForm.prp_responsible_email || null,
          } as any);
      await setActiveCompany.mutateAsync(targetCompany.id);

      if (user) {
        await supabase
          .from('companies')
          .update({
            name: jobForm.company_name.trim(),
            company_size: jobForm.company_size as any,
            legal_jurisdiction: jobForm.legal_jurisdiction as any,
            has_union: jobForm.has_union,
            annual_revenue: jobForm.annual_turnover ? parseFloat(jobForm.annual_turnover) : null,
            total_payroll: jobForm.total_payroll ? parseFloat(jobForm.total_payroll) : null,
            website_url: jobForm.company_website?.trim() || null,
            company_neq: jobForm.company_neq?.trim() || null,
            company_tvq: jobForm.company_tvq?.trim() || null,
            company_tps: jobForm.company_tps?.trim() || null,
            prp_responsible_name: jobForm.prp_responsible_name || null,
            prp_responsible_email: jobForm.prp_responsible_email || null,
            updated_at: new Date().toISOString(),
          } as any)
          .eq('id', targetCompany.id)
          .eq('user_id', user.id);

        const taxBlock = buildTaxIdsBlock();
        const { data: existingPrefs } = await supabase
          .from('user_ai_preferences')
          .select('*')
          .eq('user_id', user.id)
          .eq('company_id', targetCompany.id)
          .maybeSingle();

        const previousExtra = String((existingPrefs as any)?.company_extra_info || '');
        const cleanedPrevious = previousExtra
          .replace(/\[IDENTIFIANTS_ENTREPRISE\][\s\S]*?\[\/IDENTIFIANTS_ENTREPRISE\]/g, '')
          .trim();
        const mergedExtra = [cleanedPrevious, taxBlock].filter(Boolean).join('\n\n').trim();

        await supabase.from('user_ai_preferences').upsert(
          {
            user_id: user.id,
            company_id: targetCompany.id,
            tone: (existingPrefs as any)?.tone || 'professionnel_humain',
            detail_level: (existingPrefs as any)?.detail_level || 'equilibre',
            language: (existingPrefs as any)?.language || 'fr_qc',
            use_vouvoiement: (existingPrefs as any)?.use_vouvoiement ?? true,
            company_website: jobForm.company_website?.trim() || null,
            company_extra_info: mergedExtra || null,
            updated_at: new Date().toISOString(),
          } as any,
          { onConflict: 'user_id,company_id' }
        );
      }

      let companyModelsFolderId: string | null = null;
      if (user) {
        companyModelsFolderId = await ensureCompanyReferenceModelsFolder(
          supabase,
          user.id,
          targetCompany.id
        );
      }

      const job = await createJob.mutateAsync({
        company_id: targetCompany.id,
        is_generic: jobForm.is_generic,
        employee_first_name: !jobForm.is_generic ? jobForm.employee_first_name : null,
        employee_last_name: !jobForm.is_generic ? jobForm.employee_last_name : null,
        role_title: jobForm.role_title || null,
        contract_type: jobForm.contract_type as any,
        start_date: jobForm.start_date || null,
        salary_amount: jobForm.salary_amount ? parseFloat(jobForm.salary_amount) : null,
        salary_frequency: jobForm.salary_frequency as any,
        probation_period: jobForm.probation_period || null,
        work_location: jobForm.work_location as any,
        supervisor_name: jobForm.supervisor_name || null,
        professional_email: jobForm.professional_email || null,
        is_foreign_worker: jobForm.is_foreign_worker,
        job_company_size: jobForm.company_size,
        job_legal_jurisdiction: jobForm.legal_jurisdiction,
        job_has_union: jobForm.has_union,
        annual_turnover: jobForm.annual_turnover ? parseFloat(jobForm.annual_turnover) : null,
        total_payroll: jobForm.total_payroll ? parseFloat(jobForm.total_payroll) : null,
        custom_generation_instructions: jobCustomInstructions.trim() || null,
        status: 'generating',
      });

      if (uploadedRefDocs.length > 0 && user) {
        for (const refDoc of uploadedRefDocs) {
          try {
            const timestamp = new Date().getTime();
            const safeName = refDoc.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
            const filePath = `${user.id}/jobs/${job.id}/${timestamp}-${safeName}`;
            const extractedText = await extractTextFromFile(refDoc.file);
            const { error: uploadError } = await supabase.storage
              .from('user-references')
              .upload(filePath, refDoc.file);
            if (!uploadError) {
              await addReferenceDocument.mutateAsync({
                user_id: user.id,
                company_id: targetCompany.id,
                job_id: job.id,
                folder_id: companyModelsFolderId,
                file_name: refDoc.name,
                file_path: filePath,
                file_size: refDoc.file.size,
                file_type: refDoc.file.type || refDoc.name.split('.').pop() || 'unknown',
                document_type: 'Modèle dossier',
                extracted_text: extractedText,
                is_active: true,
              });
            }
          } catch {
            // Ne pas bloquer la génération si un doc échoue
          }
        }
        void queryClient.invalidateQueries({ queryKey: ['folders'] });
        void queryClient.invalidateQueries({ queryKey: ['reference-documents'] });
      }

      const docsToGenerate = Array.from(selectedDocs);
      const allDocs = [...employeeDocuments, ...companyDocuments];
      for (const docTypeId of docsToGenerate) {
        const docType = allDocs.find(d => d.id === docTypeId);
        if (!docType) continue;
        await createDocument.mutateAsync({
          job_id: job.id,
          document_type: docTypeId,
          title: docType.title,
          content_markdown: '',
          source: docSelections[docTypeId]?.source === 'library' ? 'template' : 'generated',
          is_company_wide: docType.isCompanyWide || false,
          status: 'pending',
          laws_applied: [],
          needs_legal_review: false,
        });
      }
      toast.success(`Job créé pour « ${targetCompany.name} » !`);
      localStorage.removeItem('new_job_draft');
      isModified.current = false;
      navigate(`/jobs/${job.id}`);
    } catch (err: any) {
      const message = String(err?.message || '');
      const code = String(err?.code || '');
      const isLegacySingleCompanyConstraint =
        code === '23505' && message.includes('companies_user_id_key');

      if (isLegacySingleCompanyConstraint) {
        toast.error(
          "Votre base de données est encore en mode entreprise unique. Appliquez la migration multi-entreprises (suppression de companies_user_id_key) puis réessayez."
        );
      } else {
        toast.error(err.message || 'Erreur');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelClick = () => {
    if (isModified.current) {
      setPendingPath('/jobs');
      setShowExitDialog(true);
    } else {
      navigate('/jobs');
    }
  };

  const steps = [
    { icon: "corporate_fare", label: 'Entreprise', num: 1 },
    { icon: "person", label: 'Employé', num: 2 },
    { icon: "description", label: 'Documents', num: 3 },
  ];

  const salaryWarning = jobForm.salary_frequency === 'horaire' && parseFloat(jobForm.salary_amount) > 0 && parseFloat(jobForm.salary_amount) < 15.75;
  const requiresLaw25PRP = Number(jobForm.annual_turnover) >= 10000000;
  const requiresLaw1Pct = Number(jobForm.total_payroll) >= 2000000;

  const validateStep1Compliance = () => {
    if (requiresLaw25PRP) {
      if (!jobForm.prp_responsible_name?.trim()) {
        toast.error("Loi 25: le nom du responsable PRP est obligatoire (CA >= 10M$).");
        return false;
      }
      if (!jobForm.prp_responsible_email?.trim()) {
        toast.error("Loi 25: l'email du responsable PRP est obligatoire (CA >= 10M$).");
        return false;
      }
    }
    if (requiresLaw1Pct && !jobForm.total_payroll) {
      toast.error("Loi sur les compétences: la masse salariale annuelle est obligatoire.");
      return false;
    }
    return true;
  };

  return (
    <div className="max-w-3xl mx-auto">
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent className="rounded-2xl border-0 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Icon name="warning" className="h-6 w-6 text-amber-500" />
              Changements non enregistrés
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-slate-500 font-medium">
              Voulez-vous enregistrer ce job en brouillon avant de quitter ? Les changements non enregistrés seront perdus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="font-bold border-slate-200 rounded-xl" onClick={() => {
              localStorage.removeItem('new_job_draft');
              if (pendingPath) navigate(pendingPath);
              setShowExitDialog(false);
            }}>
              Quitter sans enregistrer
            </AlertDialogCancel>
            <AlertDialogAction 
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-black rounded-xl px-6"
              onClick={() => {
                const draft = JSON.stringify({ form: jobForm, docs: Array.from(selectedDocs), step });
                localStorage.setItem('new_job_draft', draft);
                toast.success("Brouillon enregistré !");
                if (pendingPath) navigate(pendingPath);
                setShowExitDialog(false);
              }}
            >
              Enregistrer le brouillon
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <LibraryPickerDialog
        open={libraryModal.open}
        onOpenChange={(o) => setLibraryModal((prev) => ({ ...prev, open: o }))}
        contextDocTitle={libraryModal.docTitle}
        contextDocTypeId={libraryModal.docId}
        companyId={jobSelectCompanyId ?? activeCompanyId ?? null}
        selectedTemplateId={docSelections[libraryModal.docId]?.templateId}
        onSelect={(pick) => {
          setDocSelections((prev) => ({
            ...prev,
            [libraryModal.docId]: { source: 'library', templateId: pick.templateId },
          }));
        }}
      />

      <div className="flex items-center justify-center gap-1 mb-6">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-1">
            <button
              onClick={() => i + 1 <= step && setStep(i + 1)}
              className={cn(
                "flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold transition-all duration-300",
                i + 1 < step ? 'bg-green-500 text-white cursor-pointer hover:scale-105' :
                i + 1 === step ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 ring-4 ring-primary/10' :
                'bg-slate-100 text-slate-400'
              )}
            >
              {i + 1 < step ? <Icon name="check" className="h-5 w-5"/> : <span className="text-sm">{s.num}</span>}
            </button>
            {i < steps.length - 1 && (
              <div className={cn("w-20 h-0.5", i + 1 < step ? 'bg-green-500' : 'bg-muted')} />
            )}
          </div>
        ))}
      </div>
      
      <p className="text-center text-sm text-muted-foreground mb-4 font-bold">
        Étape {step} sur 3 : {steps[step-1].label}
      </p>

      {hasDraft && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row gap-4 sm:items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-200">
              <Icon name="history" className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-black text-amber-900 leading-tight">Brouillon en cours</p>
              <p className="text-[10px] text-amber-700 font-bold uppercase tracking-wider mt-0.5">Vous travaillez sur une session précédente non terminée</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="text-amber-600 border-amber-200 bg-white hover:bg-amber-100 hover:text-amber-700 font-bold rounded-xl shrink-0"
            onClick={() => {
              if (window.confirm("Voulez-vous vraiment effacer ce brouillon et recommencer à zéro ?")) {
                localStorage.removeItem('new_job_draft');
                window.location.reload();
              }
            }}
          >
            <Icon name="delete" className="h-4 w-4 mr-1.5" /> Supprimer et recommencer
          </Button>
        </div>
      )}

      <Card className="shadow-xl border-0 overflow-hidden">
        <CardHeader className="pb-3 bg-slate-50/50 border-b">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Icon name={steps[step-1].icon} className="h-6 w-6 text-primary"/>
            {step === 1 ? "Paramètres de l'entreprise" : step === 2 ? "Détails de l'employé" : "Sélection des documents"}
          </h2>
        </CardHeader>
        <CardContent className="space-y-6 pt-6 pb-6">
          {step === 1 && (
            <div className="space-y-6">
              <div className="relative group">
                {!isEditingCompany ? (
                  <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-white shadow-sm border border-primary/10 flex items-center justify-center text-primary overflow-hidden">
                        {editCompanyForm.logo ? (
                          <img src={editCompanyForm.logo} alt="Logo" className="h-full w-full object-cover" />
                        ) : (
                          <Icon name={editCompanyForm.icon || "business"} className="h-6 w-6"/>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 leading-tight">{jobForm.company_name || activeCompany?.name || 'Entreprise'}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                          {jobForm.company_name?.trim().toLowerCase() === (activeCompany?.name || '').trim().toLowerCase()
                            ? `${activeCompany?.sector || 'Secteur'} · ${activeCompany?.province || 'Québec'}`
                            : "Entreprise du job"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditCompanyForm((prev) => ({ ...prev, name: '', logo: '' }));
                          updateJob('company_name', '');
                          setIsEditingCompany(true);
                        }}
                        className="text-xs h-8 border-primary/20 text-primary font-bold gap-1.5 rounded-lg"
                      >
                        <Icon name="add_business" className="h-3.5 w-3.5" /> Nouvelle entreprise
                      </Button>
                      <div className="flex flex-col items-end gap-1 max-w-[min(100%,280px)]">
                        <Select
                          value={jobSelectCompanyId}
                          onValueChange={async (companyId) => {
                            const selected = companies.find((c) => c.id === companyId);
                            if (!selected) return;
                            applyCompanyToForm(selected);
                            await setActiveCompany.mutateAsync(selected.id);
                            toast.success(`Entreprise du job : ${selected.name}`);
                          }}
                        >
                          <SelectTrigger className="h-8 min-w-[240px] bg-white text-xs font-bold border-primary/20 rounded-lg">
                            <SelectValue placeholder="Choisir l'entreprise pour ce job" />
                          </SelectTrigger>
                          <SelectContent>
                            {companies.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {isNewCompanyName && (
                          <p className="text-[10px] text-amber-800 text-right leading-snug">
                            Aucune entreprise enregistrée avec ce nom — choisissez une entreprise dans la liste ou poursuivez avec « Nouvelle entreprise ».
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-slate-50 border-2 border-dashed border-primary/20 space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                            Entreprise pour ce job *
                          </Label>
                          <button
                            type="button"
                            className="text-[10px] font-bold text-primary hover:underline"
                            onClick={() => setIsEditingCompany(false)}
                          >
                            Choisir une entreprise existante
                          </button>
                        </div>
                        <Input
                          value={editCompanyForm.name}
                          onChange={(e) => {
                            const value = e.target.value;
                            setEditCompanyForm((prev) => ({ ...prev, name: value }));
                            updateJob('company_name', value);
                            // Pas d’auto-sélection d’une entreprise existante ici : l’utilisateur a choisi « Nouvelle entreprise ».
                          }}
                          className="h-10 bg-white rounded-xl text-sm"
                          placeholder="Nom de la nouvelle entreprise"
                          autoComplete="off"
                        />
                        <p className="text-[10px] text-slate-500">
                          Saisissez un nom inédit. Une entreprise sera créée à l’enregistrement ou à la génération.
                        </p>
                        {!!jobForm.company_name?.trim() && existingCompany && (
                          <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200">
                            <p className="text-[11px] font-semibold text-amber-900">
                              Ce nom correspond déjà à « {existingCompany.name} ».
                            </p>
                            <p className="text-[10px] text-amber-800 mt-1">
                              Modifiez le nom pour une nouvelle société, ou revenez au menu pour sélectionner cette entreprise.
                            </p>
                          </div>
                        )}
                        {isNewCompanyName && (
                          <div className="mt-2 p-2 rounded-lg bg-primary/5 border border-primary/20">
                            <p className="text-[11px] font-semibold text-primary flex items-center gap-1.5">
                              <Icon name="auto_awesome" className="h-3.5 w-3.5" />
                              <span>&quot;{jobForm.company_name}&quot; est une nouvelle entreprise</span>
                            </p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              Elle sera créée automatiquement lors de la génération.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Logo & Icône</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Logo Upload Button */}
                        <div className="relative">
                          <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleLogoUpload} 
                            accept="image/*" 
                            className="hidden" 
                          />
                          <button 
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                              "h-12 w-12 rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-all",
                              editCompanyForm.logo 
                                ? "border-green-500 bg-green-50 text-green-600" 
                                : "border-slate-300 bg-white text-slate-400 hover:border-blue-400 hover:text-blue-500"
                            )}
                          >
                            {editCompanyForm.logo ? (
                              <div className="relative w-full h-full p-1">
                                <img src={editCompanyForm.logo} className="w-full h-full object-contain rounded-lg" alt="Preview"/>
                                <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5 shadow-sm">
                                  <Icon name="check" className="h-2 w-2 text-white" />
                                </div>
                              </div>
                            ) : (
                              <>
                                <Icon name="add" className="h-4 w-4 mb-0.5" />
                                <span className="text-[8px] font-bold">LOGO</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="w-[1px] h-8 bg-slate-200 mx-1" />

                        {['business', 'apartment', 'corporate_fare', 'factory', 'store', 'local_hospital', 'school', 'restaurant'].map(ico => (
                          <button 
                            key={ico} 
                            type="button"
                            onClick={() => {
                              setEditCompanyForm(prev => ({ ...prev, icon: ico, logo: '' }));
                              isModified.current = true;
                            }} 
                            className={cn(
                              "h-10 w-10 rounded-xl border flex items-center justify-center transition-all", 
                              editCompanyForm.icon === ico && !editCompanyForm.logo
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
                                : "bg-white text-slate-400 hover:border-blue-300 hover:bg-slate-50"
                            )}
                          >
                            <Icon name={ico} className="h-5 w-5" />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-slate-200/50">
                      <Button className="flex-1 h-9 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-black rounded-lg" onClick={async () => {
                        updateJob('company_name', (editCompanyForm.name || '').trim());
                        setIsEditingCompany(false);
                        toast.success('Entreprise du job mise à jour');
                      }}>Enregistrer</Button>
                      <Button 
                        variant="ghost" 
                        className="h-10 px-6 text-sm font-bold rounded-xl border border-slate-200 text-slate-600 hover:bg-primary hover:text-white hover:border-primary transition-all duration-200" 
                        onClick={() => setIsEditingCompany(false)}
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-bold text-slate-700">Taille de l'entreprise *</Label>
                <Select value={jobForm.company_size} onValueChange={v => updateJob('company_size', v)}>
                  <SelectTrigger className="h-11 rounded-xl shadow-sm border-slate-200"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {companySizes.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/10 shadow-sm">
                  <p className="text-[11px] text-primary/80 font-bold mb-1.5 flex items-center gap-1.5">
                    <Icon name="info" className="h-3.5 w-3.5"/> Impact légal :
                  </p>
                  <ul className="text-[10px] text-slate-700 space-y-1 font-medium leading-relaxed">
                    <li className="flex items-start gap-1.5"><span className="text-primary mt-1">•</span> <span><strong>10+ emp.</strong> → Équité salariale si mixité (LNT)</span></li>
                    <li className="flex items-start gap-1.5"><span className="text-primary mt-1">•</span> <span><strong>20+ emp.</strong> → Comité SST obligatoire (LSST art. 68)</span></li>
                    <li className="flex items-start gap-1.5"><span className="text-primary mt-1">•</span> <span><strong>50+ emp.</strong> → Programme équité salariale formel</span></li>
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="p-4 rounded-2xl border bg-white shadow-sm ring-1 ring-slate-100">
                  <Label className="text-xs font-bold text-slate-500 uppercase mb-3 block">Juridiction</Label>
                  <div className="flex flex-col gap-2.5">
                    <label className="flex items-center gap-2.5 cursor-pointer group">
                      <Checkbox 
                        checked={jobForm.legal_jurisdiction === 'provincial_qc' || jobForm.legal_jurisdiction === 'both'} 
                        onCheckedChange={(checked) => {
                          const isFederal = jobForm.legal_jurisdiction === 'federal_ca' || jobForm.legal_jurisdiction === 'both';
                          updateJob('legal_jurisdiction', checked ? (isFederal ? 'both' : 'provincial_qc') : (isFederal ? 'federal_ca' : 'provincial_qc'));
                        }}
                      />
                      <span className="text-sm font-semibold text-slate-700 group-hover:text-primary transition-colors">Provinciale (QC)</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer group">
                      <Checkbox 
                        checked={jobForm.legal_jurisdiction === 'federal_ca' || jobForm.legal_jurisdiction === 'both'} 
                        onCheckedChange={(checked) => {
                          const isProvincial = jobForm.legal_jurisdiction === 'provincial_qc' || jobForm.legal_jurisdiction === 'both';
                          updateJob('legal_jurisdiction', checked ? (isProvincial ? 'both' : 'federal_ca') : (isProvincial ? 'provincial_qc' : 'federal_ca'));
                        }}
                      />
                      <span className="text-sm font-semibold text-slate-700 group-hover:text-primary transition-colors">Fédérale (CA)</span>
                    </label>
                  </div>
                </div>
                <div className="p-4 rounded-2xl border bg-white shadow-sm ring-1 ring-slate-100 flex items-center justify-between">
                   <Label className="text-xs font-bold text-slate-500 uppercase">Syndiqué</Label>
                   <Switch checked={jobForm.has_union} onCheckedChange={v => updateJob('has_union', v)} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-bold text-slate-700">Chiffre d'affaires annuel ($)</Label>
                  <div className="relative">
                    <Input 
                      type="number" 
                      value={jobForm.annual_turnover} 
                      onChange={e => updateJob('annual_turnover', e.target.value)} 
                      className="h-11 pl-9 rounded-xl border-slate-200" 
                      placeholder="Ex: 2500000"
                    />
                    <Icon name="payments" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"/>
                  </div>
                  {Number(jobForm.annual_turnover) >= 10000000 && (
                    <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/10 shadow-sm animate-in fade-in slide-in-from-top-2 min-h-[100px] flex flex-col justify-center">
                      <p className="text-[10px] text-primary/80 font-black mb-1 flex items-center gap-1.5 uppercase tracking-tight">
                        <Icon name="gavel" className="h-3.5 w-3.5"/> Loi 25 (Gouvernance)
                      </p>
                      <p className="text-[9px] text-blue-900/80 font-bold leading-relaxed">
                        Chiffre d'affaires <strong>10M$+</strong> : Exigences de la <strong>Loi 25</strong> renforcées. La désignation d'un responsable PRP et l'inventaire des données sont critiques pour éviter des amendes importantes (jusqu'à 4% du CA).
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold text-slate-700">Masse salariale annuelle ($)</Label>
                  <div className="relative">
                    <Input 
                      type="number" 
                      value={jobForm.total_payroll} 
                      onChange={e => updateJob('total_payroll', e.target.value)} 
                      className="h-11 pl-9 rounded-xl border-slate-200" 
                      placeholder="Ex: 1000000"
                    />
                    <Icon name="account_balance_wallet" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"/>
                  </div>
                  {Number(jobForm.total_payroll) >= 2000000 && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm animate-in fade-in slide-in-from-top-2 min-h-[100px] flex flex-col justify-center">
                      <p className="text-[10px] text-amber-800 font-black mb-1 flex items-center gap-1.5 uppercase tracking-tight">
                        <Icon name="warning" className="h-3.5 w-3.5"/> Loi du 1% (Compétences)
                      </p>
                      <p className="text-[9px] text-amber-900/80 font-bold leading-relaxed">
                        Masse salariale <strong>2M$+</strong> : Obligation d'investir <strong>1%</strong> en formation. À défaut, la différence doit être versée au Fonds de développement de la main-d'œuvre (Loi sur les compétences).
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl border bg-white shadow-sm ring-1 ring-slate-100 space-y-3">
                <Label className="text-xs font-bold text-slate-500 uppercase">Identifiants entreprise (synchro IA)</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-slate-500 font-bold ml-1 uppercase">Site web</Label>
                    <Input
                      value={jobForm.company_website}
                      onChange={e => updateJob('company_website', e.target.value)}
                      className="h-10 text-sm bg-white border-slate-200 rounded-xl"
                      placeholder="https://www.entreprise.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-slate-500 font-bold ml-1 uppercase">Numéro d'entreprise (NEQ)</Label>
                    <Input
                      value={jobForm.company_neq}
                      onChange={e => updateJob('company_neq', e.target.value)}
                      className="h-10 text-sm bg-white border-slate-200 rounded-xl"
                      placeholder="NEQ / Numéro d'entreprise"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-slate-500 font-bold ml-1 uppercase">TVQ</Label>
                    <Input
                      value={jobForm.company_tvq}
                      onChange={e => updateJob('company_tvq', e.target.value)}
                      className="h-10 text-sm bg-white border-slate-200 rounded-xl"
                      placeholder="Numéro TVQ"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-slate-500 font-bold ml-1 uppercase">TPS</Label>
                    <Input
                      value={jobForm.company_tps}
                      onChange={e => updateJob('company_tps', e.target.value)}
                      className="h-10 text-sm bg-white border-slate-200 rounded-xl"
                      placeholder="Numéro TPS"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-500">
                  Ces champs seront synchronisés avec Paramètres &gt; Personnalisation IA pour cette entreprise.
                </p>
              </div>

              {parseFloat(jobForm.total_payroll) > 2000000 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 flex gap-3 items-start">
                  <Icon name="receipt_long" className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-black text-amber-900 leading-tight uppercase">Obligation Loi sur les compétences (1%)</p>
                    <p className="text-[10px] text-amber-700 font-medium mt-0.5">Votre masse salariale dépasse 2M$ : vous devez investir 1% en formation ou verser au Fonds de développement (Québec).</p>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl border bg-slate-50/50 shadow-inner space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Responsable PRP (Loi 25)</Label>
                  <Icon name="security" className="h-5 w-5 text-primary"/>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-slate-500 font-bold ml-1 uppercase">Nom complet</Label>
                    <Input 
                      value={jobForm.prp_responsible_name} 
                      onChange={e => updateJob('prp_responsible_name', e.target.value)} 
                      className="h-10 text-sm bg-white border-slate-200 rounded-xl"
                      placeholder="Nom du responsable"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-slate-500 font-bold ml-1 uppercase">Email</Label>
                    <Input 
                      value={jobForm.prp_responsible_email} 
                      onChange={e => updateJob('prp_responsible_email', e.target.value)} 
                      className="h-10 text-sm bg-white border-slate-200 rounded-xl"
                      placeholder="email@entreprise.com"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button onClick={() => updateJob('is_generic', false)} className={cn("p-5 rounded-2xl border-2 text-left transition-all", !jobForm.is_generic ? "border-primary bg-primary/5 shadow-sm" : "border-slate-100 bg-white hover:border-slate-200")}>
                   <div className={cn("font-black mb-1 transition-colors", !jobForm.is_generic ? "text-primary" : "text-slate-800")}>Employé spécifique</div>
                   <p className="text-xs text-slate-500 font-medium leading-relaxed">Pour un contrat au nom d'une personne réelle avec ses conditions spécifiques.</p>
                </button>
                <button onClick={() => updateJob('is_generic', true)} className={cn("p-5 rounded-2xl border-2 text-left transition-all", jobForm.is_generic ? "border-primary bg-primary/5 shadow-sm" : "border-slate-100 bg-white hover:border-slate-200")}>
                   <div className={cn("font-black mb-1 transition-colors", jobForm.is_generic ? "text-primary" : "text-slate-800")}>Générique</div>
                   <p className="text-xs text-slate-500 font-medium leading-relaxed">Modèles standards avec espaces réservés, idéal pour les politiques d'entreprise.</p>
                </button>
              </div>

              {!jobForm.is_generic && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input value={jobForm.employee_first_name} onChange={e => updateJob('employee_first_name', e.target.value)} placeholder="Prénom" className="h-11 rounded-xl" />
                    <Input value={jobForm.employee_last_name} onChange={e => updateJob('employee_last_name', e.target.value)} placeholder="Nom" className="h-11 rounded-xl" />
                  </div>
                  <Input value={jobForm.role_title} onChange={e => updateJob('role_title', e.target.value)} placeholder="Titre du poste" className="h-11 rounded-xl" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Type de contrat</Label>
                      <Select value={jobForm.contract_type} onValueChange={v => updateJob('contract_type', v)}>
                        <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="temps_plein">Temps plein</SelectItem>
                          <SelectItem value="temps_partiel">Temps partiel</SelectItem>
                          <SelectItem value="temporaire">Temporaire / CDD</SelectItem>
                          <SelectItem value="contractuel">Contractuel (Autonome)</SelectItem>
                          <SelectItem value="stage">Stage</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Lieu de travail</Label>
                      <Select value={jobForm.work_location} onValueChange={v => updateJob('work_location', v)}>
                        <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="presentiel">Présentiel</SelectItem>
                          <SelectItem value="teletravail">Télétravail 100%</SelectItem>
                          <SelectItem value="hybride">Hybride</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Date de début</Label>
                      <Input type="date" value={jobForm.start_date} onChange={e => updateJob('start_date', e.target.value)} className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Salaire</Label>
                      <Input type="number" value={jobForm.salary_amount} onChange={e => updateJob('salary_amount', e.target.value)} placeholder="0.00" className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Fréquence</Label>
                      <Select value={jobForm.salary_frequency} onValueChange={v => updateJob('salary_frequency', v)}>
                        <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="annuel">par an</SelectItem>
                          <SelectItem value="horaire">par heure</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {salaryWarning && <p className="text-[10px] text-red-600 font-bold bg-red-50 p-2 rounded-lg">Attention: Sous le salaire minimum (15.75$/h)</p>}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Superviseur immédiat</Label>
                      <Input value={jobForm.supervisor_name} onChange={e => updateJob('supervisor_name', e.target.value)} placeholder="Nom du gestionnaire" className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Période d'essai (mois)</Label>
                      <Input type="number" value={jobForm.probation_period} onChange={e => updateJob('probation_period', e.target.value)} placeholder="Ex: 3" className="h-11 rounded-xl" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-slate-500 ml-1">Email professionnel</Label>
                    <Input value={jobForm.professional_email} onChange={e => updateJob('professional_email', e.target.value)} placeholder="email@entreprise.com" className="h-11 rounded-xl" />
                  </div>

                  <div className="p-4 rounded-2xl border bg-primary/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon name="public" className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm font-bold">Travailleur étranger</p>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Nécessite des clauses d'immigration</p>
                      </div>
                    </div>
                    <Switch checked={jobForm.is_foreign_worker} onCheckedChange={v => updateJob('is_foreign_worker', v)} />
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {/* Documents modèle + instructions pour ce dossier */}
              <div className="p-5 rounded-2xl border-2 border-dashed border-primary/20 bg-primary/5 space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-2 min-w-0">
                    <div className="h-8 w-8 shrink-0 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                      <Icon name="psychology" className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900">Documents modèle et instructions</p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase leading-snug mt-0.5">
                        Ajoutez des documents modèle pour guider la génération, et rédigez des instructions propres à ce dossier
                      </p>
                    </div>
                  </div>
                  <input type="file" ref={refFileInputRef} onChange={handleRefFileUpload} multiple className="hidden" accept=".pdf,.docx,.txt" />
                  <Button
                    type="button"
                    onClick={() => refFileInputRef.current?.click()}
                    variant="outline"
                    size="sm"
                    className="h-9 px-4 rounded-xl border-primary/20 text-primary font-bold hover:bg-primary hover:text-primary-foreground transition-all gap-2 shrink-0 self-start"
                  >
                    <Icon name="upload_file" className="h-4 w-4" /> Ajouter des documents modèle
                  </Button>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-primary/10">
                  <Label htmlFor="job-custom-instructions" className="text-[10px] font-black uppercase text-slate-500 ml-0.5">
                    Instructions personnalisées (ce dossier)
                  </Label>
                  <Textarea
                    id="job-custom-instructions"
                    value={jobCustomInstructions}
                    onChange={(e) => {
                      setJobCustomInstructions(e.target.value);
                      isModified.current = true;
                    }}
                    placeholder="Ex. ton plus formel, clauses à éviter, contexte syndical, mentions obligatoires…"
                    className="min-h-[100px] rounded-xl border-primary/15 bg-white text-sm resize-y"
                  />
                </div>

                {uploadedRefDocs.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-blue-100">
                    {uploadedRefDocs.map((file, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-primary/10 rounded-lg shadow-sm animate-in fade-in slide-in-from-bottom-2">
                        <Icon name="description" className="h-3.5 w-3.5 text-primary" />
                        <span className="text-[10px] font-bold text-slate-700 truncate max-w-[150px]">{file.name}</span>
                        <button type="button" onClick={() => setUploadedRefDocs(prev => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500">
                          <Icon name="close" className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section: Documents Employé */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-2 px-1">
                    <Icon name="person" className="h-4 w-4 text-slate-400" />
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Documents Individuels (Employé)</Label>
                  </div>
                  {employeeDocuments.map(doc => (
                    <button key={doc.id} onClick={() => toggleDoc(doc.id)} className={cn("w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all", selectedDocs.has(doc.id) ? "border-primary bg-primary/5 shadow-sm" : "border-slate-100 bg-white hover:border-slate-200")}>
                      <Checkbox checked={selectedDocs.has(doc.id)} className="h-5 w-5 rounded-full" />
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-bold transition-colors", selectedDocs.has(doc.id) ? "text-primary" : "text-slate-700")}>{doc.title}</p>
                        <p className={cn("text-[10px] italic mt-0.5", selectedDocs.has(doc.id) ? "text-primary/70" : "text-slate-400")}>{doc.legalNote}</p>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Section: Documents Entreprise */}
                <div className="space-y-3 pt-4">
                  <div className="flex items-center gap-2 mb-2 px-1">
                    <Icon name="corporate_fare" className="h-4 w-4 text-slate-400" />
                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Politiques & Documents Entreprise</Label>
                  </div>
                  {companyDocuments.map(doc => (
                    <div key={doc.id} className="space-y-2">
                      <button onClick={() => toggleDoc(doc.id)} className={cn("w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all", selectedDocs.has(doc.id) ? "border-primary bg-primary/5 shadow-sm" : "border-slate-100 bg-white hover:border-slate-200")}>
                        <Checkbox checked={selectedDocs.has(doc.id)} className="h-5 w-5 rounded-full" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className={cn("text-sm font-bold transition-colors", selectedDocs.has(doc.id) ? "text-primary" : "text-slate-700")}>{doc.title}</p>
                            {selectedDocs.has(doc.id) && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLibraryModal({ open: true, docId: doc.id, docTitle: doc.title });
                                }}
                                className={cn(
                                  "h-7 px-2 text-[9px] font-black uppercase rounded-lg gap-1 transition-all",
                                  docSelections[doc.id]?.source === 'library' 
                                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/10" 
                                    : "text-primary bg-primary/10 hover:bg-primary hover:text-primary-foreground"
                                )}
                              >
                                <Icon name="auto_stories" className="h-3 w-3" /> 
                                {docSelections[doc.id]?.source === 'library' ? "Modèle choisi" : "Bibliothèque"}
                              </Button>
                            )}
                          </div>
                          <p className={cn("text-[10px] italic mt-0.5", selectedDocs.has(doc.id) ? "text-primary/70" : "text-slate-400")}>{doc.legalNote}</p>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
            </div>
          )}

          <div className="flex justify-between items-center pt-8 mt-8 border-t border-slate-100">
            {step > 1 ? (
              <Button 
                variant="ghost" 
                onClick={() => setStep(step - 1)} 
                className="font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl px-6 h-12"
              >
                <Icon name="arrow_back" className="h-4 w-4 mr-2" />
                Retour
              </Button>
            ) : (
              <Button 
                variant="ghost" 
                onClick={handleCancelClick} 
                className="font-bold text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl px-6 h-12"
              >
                Annuler
              </Button>
            )}
            
            {step < 3 ? (
              <Button
                onClick={() => {
                  if (step === 1 && !validateStep1Compliance()) return;
                  setStep(step + 1);
                }}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-12 px-8 rounded-2xl shadow-lg"
              >
                Suivant
              </Button>
            ) : (
              <Button onClick={handleGenerate} disabled={loading || selectedDocs.size === 0} className="bg-primary hover:bg-primary/90 text-primary-foreground font-black h-14 px-10 rounded-2xl shadow-xl flex items-center gap-3 text-lg">
                {loading ? "Génération..." : "Lancer la génération"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
