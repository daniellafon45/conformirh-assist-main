import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { allDocumentTypes, getDocumentTypeInfo } from '@/lib/document-types';
import { runFullDocumentGeneration } from '@/lib/document-generation-pipeline';
import { WELCOME_ICONS, DOCUMENT_ICON_OVERRIDES } from '@/lib/welcome-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

type Step = 1 | 2 | 3 | 4;
type ProgressStatus =
  | 'pending'
  | 'researching'
  | 'generating'
  | 'structuring'
  | 'converting'
  | 'exporting_pdf'
  | 'exporting_docx'
  | 'complete'
  | 'error';

const FACTS = [
  "La politique de prévention du harcèlement est obligatoire pour TOUS les employeurs au Québec (LNT, art. 81.19)",
  "Le responsable de la protection des données (Loi 25) doit être désigné depuis septembre 2022",
  "Les amendes Loi 25 peuvent atteindre 25M$ ou 4% de votre chiffre d'affaires mondial",
  "Tout employeur doit remettre un certificat de travail sur demande (LNT, art. 84)",
  "La période de probation standard est de 3 mois. Au-delà, les droits de l'employé sont renforcés",
  "Le comité SST est obligatoire dès 20 employés (LSST, art. 68)",
  "Le droit à la déconnexion est obligatoire pour les employeurs fédéraux depuis 2024",
];

const QUICK_DOC_IDS = [
  'contrat-travail',
  'lettre-offre',
  'politique-harcelement',
  'politique-confidentialite-loi25',
  'manuel-employe',
  'politique-sst',
];

export function WelcomeOnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeCompany } = useCompany();

  const [step, setStep] = useState<Step>(1);
  const [selectedDocType, setSelectedDocType] = useState<string>('');
  const [showAllTypes, setShowAllTypes] = useState(false);
  const [searchType, setSearchType] = useState('');
  const [templatesCount, setTemplatesCount] = useState(0);
  const [factIndex, setFactIndex] = useState(0);
  const [progressStatus, setProgressStatus] = useState<ProgressStatus>('pending');
  const [jobId, setJobId] = useState<string | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [docPreview, setDocPreview] = useState('');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [docxUrl, setDocxUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const [formData, setFormData] = useState({
    employeeName: '',
    roleTitle: '',
    contractType: 'temps_plein',
    startDate: '',
    salaryAmount: '',
    salaryFrequency: 'annuel',
    shortSituation: '',
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from('document_templates')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_system_template', false)
      .then(({ count }) => setTemplatesCount(count || 0));
  }, [user?.id]);

  useEffect(() => {
    if (step !== 4) return;
    const id = setInterval(() => setFactIndex((v) => (v + 1) % FACTS.length), 4000);
    return () => clearInterval(id);
  }, [step]);

  const quickCards = useMemo(
    () => QUICK_DOC_IDS.map((id) => getDocumentTypeInfo(id)).filter(Boolean),
    []
  );

  const filteredAllTypes = useMemo(() => {
    const q = searchType.toLowerCase().trim();
    if (!q) return allDocumentTypes;
    return allDocumentTypes.filter((d) => d.title.toLowerCase().includes(q) || d.id.toLowerCase().includes(q));
  }, [searchType]);

  const selectedInfo = getDocumentTypeInfo(selectedDocType);
  const selectedIcon = (selectedDocType && DOCUMENT_ICON_OVERRIDES[selectedDocType]) || selectedInfo?.icon || 'description';

  const isEmployeeDoc = useMemo(() => {
    const d = selectedDocType;
    return ['contrat-travail', 'lettre-offre', 'description-poste'].includes(d);
  }, [selectedDocType]);

  const isIncidentDoc = useMemo(() => {
    const d = selectedDocType;
    return ['avertissement-disciplinaire', 'plan-amelioration-performance', 'evaluation-performance'].includes(d);
  }, [selectedDocType]);

  const isGenericDoc = !!selectedDocType && !isEmployeeDoc && !isIncidentDoc;

  const markFirstJobCreated = async () => {
    if (!user) return;
    await supabase.from('profiles').update({ first_job_created: true }).eq('id', user.id);
  };

  const handleSkip = async () => {
    await markFirstJobCreated();
    navigate('/dashboard');
  };

  const stepToDocStatus: Record<ProgressStatus, number> = {
    pending: 0,
    researching: 1,
    generating: 2,
    structuring: 3,
    converting: 4,
    exporting_pdf: 5,
    exporting_docx: 5,
    complete: 6,
    error: 0,
  };

  const generationSteps = [
    'Analyse du profil entreprise',
    'Détection des couleurs de marque',
    'Recherche des meilleures pratiques...',
    'Rédaction du document',
    'Vérification de conformité',
    'Génération PDF + Word',
  ];

  const getStatusIcon = (idx: number) => {
    const statusIdx = stepToDocStatus[progressStatus];
    if (progressStatus === 'complete' || idx < statusIdx) return { icon: WELCOME_ICONS.stepDone, className: 'text-emerald-500' };
    if (idx === statusIdx) return { icon: WELCOME_ICONS.stepCurrent, className: 'text-cyan-500 icon-spinning' };
    return { icon: WELCOME_ICONS.stepPending, className: 'text-slate-400' };
  };

  const startGeneration = async () => {
    if (!user || !activeCompany || !selectedDocType) return;
    setGenerating(true);
    try {
      const [employeeFirst, ...employeeRest] = formData.employeeName.trim().split(' ');
      const employeeLast = employeeRest.join(' ');
      const isGeneric = isGenericDoc;

      const { data: job, error: jobError } = await supabase
        .from('jobs')
        .insert({
          user_id: user.id,
          company_id: activeCompany.id,
          is_generic: isGeneric,
          employee_first_name: employeeFirst || null,
          employee_last_name: employeeLast || null,
          role_title: formData.roleTitle || null,
          contract_type: isEmployeeDoc ? formData.contractType : null,
          start_date: isEmployeeDoc ? formData.startDate || null : null,
          salary_amount: isEmployeeDoc && formData.salaryAmount ? Number(formData.salaryAmount) : null,
          salary_frequency: isEmployeeDoc ? (formData.salaryFrequency as any) : null,
          status: 'generating',
        })
        .select()
        .single();
      if (jobError) throw jobError;

      const { data: doc, error: docError } = await supabase
        .from('job_documents')
        .insert({
          job_id: job.id,
          user_id: user.id,
          document_type: selectedDocType,
          title: selectedInfo?.title || selectedDocType,
          status: 'pending',
          source: 'generated',
          is_company_wide: isGeneric,
          is_base_model: false,
          content_markdown: '',
        })
        .select()
        .single();
      if (docError) throw docError;

      setJobId(job.id);
      setDocId(doc.id);
      setStep(4);
      setProgressStatus('pending');

      void runFullDocumentGeneration(doc.id, job.id, user.id, selectedDocType);

      const channel = supabase
        .channel(`doc-${doc.id}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'job_documents', filter: `id=eq.${doc.id}` },
          (payload: any) => {
            const next = payload.new;
            setProgressStatus((next.status || 'pending') as ProgressStatus);
            if (next.content_markdown) setDocPreview(next.content_markdown);
            setPdfUrl(next.pdf_url || null);
            setDocxUrl(next.docx_url || null);
            if (next.status === 'complete') {
              setGenerating(false);
              channel.unsubscribe();
            }
          }
        )
        .subscribe();
    } catch (e: any) {
      setGenerating(false);
      toast.error(e?.message || 'Erreur de génération');
    }
  };

  const stepBadge = (idx: number) => {
    if (idx < step) return { bg: 'bg-[var(--color-primary)]', text: 'text-white', icon: 'check' };
    if (idx === step) return { bg: 'bg-red-500', text: 'text-white', icon: String(idx) };
    return { bg: 'bg-white border border-slate-300', text: 'text-slate-400', icon: String(idx) };
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-center gap-4 text-sm">
        {['Bienvenue', 'Votre document', 'Informations', 'Génération'].map((label, i) => {
          const n = (i + 1) as Step;
          const b = stepBadge(n);
          return (
            <div key={label} className="flex items-center gap-2">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center ${b.bg} ${b.text}`}>
                {b.icon === 'check' ? <span className="material-symbols-outlined text-base">check</span> : <span>{b.icon}</span>}
              </div>
              <span className="hidden md:inline">{label}</span>
            </div>
          );
        })}
      </div>

      {step === 1 && (
        <div className="min-h-[calc(100vh-72px)] bg-[var(--color-primary)] text-white flex items-center justify-center px-6">
          <div className="text-center max-w-2xl space-y-6">
            <div className="text-4xl font-extrabold">
              <span className="material-symbols-outlined mr-2">balance</span>
              ConformiRH
            </div>
            <div className="space-y-2">
              <div className="text-5xl"><span className="material-symbols-outlined">celebration</span></div>
              <h1 className="text-4xl font-bold">Bienvenue, {user?.user_metadata?.full_name?.split(' ')?.[0] || 'Utilisateur'} !</h1>
              <p className="text-white/80">Votre compte est prêt.</p>
            </div>
            <div className="bg-white/10 rounded-xl p-4 grid md:grid-cols-3 gap-3 text-sm">
              <div className="inline-flex items-center gap-2 justify-center"><span className="material-symbols-outlined">business</span>{activeCompany?.name || 'Entreprise'}</div>
              <div className="inline-flex items-center gap-2 justify-center"><span className="material-symbols-outlined">menu_book</span>{templatesCount} modèles</div>
              <div className="inline-flex items-center gap-2 justify-center"><span className="material-symbols-outlined">verified</span>Conforme QC</div>
            </div>
            <p className="text-white/80">En 2 minutes, créons votre premier document RH ensemble.</p>
            <div className="space-y-3">
              <Button className="h-12 px-8 rounded-xl bg-white text-[var(--color-primary)] hover:bg-white/90 font-bold" onClick={() => setStep(2)}>
                <span className="material-symbols-outlined mr-2">rocket_launch</span>
                Créer mon premier document
              </Button>
              <div>
                <button className="text-white/80 hover:text-white underline" onClick={handleSkip}>
                  Passer <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="max-w-6xl mx-auto p-6 space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-3xl font-bold text-[var(--color-primary)]">Quel est votre besoin immédiat ?</h2>
            <p className="text-slate-600">Choisissez le document à générer en premier.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {quickCards.map((doc: any) => {
              const selected = selectedDocType === doc.id;
              const icon = DOCUMENT_ICON_OVERRIDES[doc.id] || doc.icon || 'description';
              return (
                <button
                  key={doc.id}
                  className={`rounded-xl border p-4 text-left relative transition-all ${selected ? 'border-teal-500 ring-2 ring-teal-100' : 'border-slate-200 hover:border-slate-300'}`}
                  onClick={() => {
                    setSelectedDocType(doc.id);
                    setTimeout(() => setStep(3), 300);
                  }}
                >
                  <span className="material-symbols-outlined text-4xl text-[var(--color-primary)]">{icon}</span>
                  <p className="mt-2 font-semibold">{doc.title}</p>
                  {doc.isRequired ? (
                    <p className="mt-2 text-xs text-red-600 inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">error</span>Obligatoire</p>
                  ) : (doc.id === 'contrat-travail' || doc.id === 'lettre-offre') ? (
                    <p className="mt-2 text-xs text-amber-600 inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">star</span>Populaire</p>
                  ) : null}
                  {selected && <span className="material-symbols-outlined absolute top-2 right-2 text-teal-600">check_circle</span>}
                </button>
              );
            })}
          </div>

          <div className="text-center">
            <button className="text-[var(--color-primary)] font-semibold" onClick={() => setShowAllTypes((v) => !v)}>
              Vous cherchez autre chose ? <span className="material-symbols-outlined text-sm">expand_more</span> Voir tous les types
            </button>
          </div>

          {showAllTypes && (
            <div className="rounded-xl border p-4 bg-white space-y-3">
              <Input placeholder="Rechercher un type..." value={searchType} onChange={(e) => setSearchType(e.target.value)} />
              <div className="max-h-64 overflow-auto space-y-2">
                {filteredAllTypes.map((d) => (
                  <button
                    key={d.id}
                    className="w-full flex items-center gap-2 text-left rounded-lg px-3 py-2 hover:bg-slate-50"
                    onClick={() => {
                      setSelectedDocType(d.id);
                      setStep(3);
                    }}
                  >
                    <span className="material-symbols-outlined">{DOCUMENT_ICON_OVERRIDES[d.id] || d.icon || 'description'}</span>
                    <span>{d.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="max-w-3xl mx-auto p-6 space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-[var(--color-primary)] inline-flex items-center gap-2">
              <span className="material-symbols-outlined">{selectedIcon}</span>
              Quelques informations pour votre {selectedInfo?.title || 'document'}
            </h2>
            <p className="text-slate-600">Ces données seront enregistrées pour vos prochains documents.</p>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">business</span>Nom de l'entreprise</label>
              <Input value={activeCompany?.name || ''} disabled />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">category</span>Secteur</label>
              <Input value={activeCompany?.sector || ''} disabled />
            </div>

            {isEmployeeDoc && (
              <>
                <div className="space-y-1">
                  <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">person</span>Prénom + Nom de l'employé *</label>
                  <Input value={formData.employeeName} onChange={(e) => setFormData((p) => ({ ...p, employeeName: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">badge</span>Poste / Titre du rôle *</label>
                  <Input value={formData.roleTitle} onChange={(e) => setFormData((p) => ({ ...p, roleTitle: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold">Type de contrat</label>
                  <Select value={formData.contractType} onValueChange={(v) => setFormData((p) => ({ ...p, contractType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="temps_plein">Temps plein</SelectItem>
                      <SelectItem value="temps_partiel">Temps partiel</SelectItem>
                      <SelectItem value="contractuel">Contractuel</SelectItem>
                      <SelectItem value="saisonnier">Saisonnier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">calendar_today</span>Date d'entrée en poste *</label>
                  <Input type="date" value={formData.startDate} onChange={(e) => setFormData((p) => ({ ...p, startDate: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">payments</span>Salaire</label>
                    <Input type="number" value={formData.salaryAmount} onChange={(e) => setFormData((p) => ({ ...p, salaryAmount: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-semibold">Fréquence</label>
                    <Select value={formData.salaryFrequency} onValueChange={(v) => setFormData((p) => ({ ...p, salaryFrequency: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="horaire">Horaire</SelectItem>
                        <SelectItem value="hebdomadaire">Hebdomadaire</SelectItem>
                        <SelectItem value="annuel">Annuel</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-xs text-slate-500">Minimum légal QC: 15.75$/h — LNT, art. 40</p>
              </>
            )}

            {isIncidentDoc && (
              <>
                <div className="space-y-1">
                  <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">person</span>Prénom + Nom de l'employé *</label>
                  <Input value={formData.employeeName} onChange={(e) => setFormData((p) => ({ ...p, employeeName: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">badge</span>Poste / Titre du rôle *</label>
                  <Input value={formData.roleTitle} onChange={(e) => setFormData((p) => ({ ...p, roleTitle: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">notes</span>Description courte</label>
                  <Textarea value={formData.shortSituation} onChange={(e) => setFormData((p) => ({ ...p, shortSituation: e.target.value }))} />
                </div>
              </>
            )}

            {isGenericDoc && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm inline-flex gap-2">
                <span className="material-symbols-outlined text-emerald-600">check_circle</span>
                Les informations de {activeCompany?.name || "l'entreprise"} seront utilisées automatiquement.
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              <span className="material-symbols-outlined mr-1">arrow_back</span> Changer de document
            </Button>
            <Button onClick={startGeneration} disabled={generating || !selectedDocType}>
              <span className="material-symbols-outlined mr-1">auto_awesome</span> Générer mon document
            </Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="min-h-[calc(100vh-72px)] grid md:grid-cols-5 gap-0">
          <div className="md:col-span-2 p-6 border-r bg-white space-y-5">
            {progressStatus !== 'complete' ? (
              <>
                <h3 className="text-xl font-bold inline-flex items-center gap-2">
                  <span className="material-symbols-outlined">auto_awesome</span>
                  ConformiRH génère votre {selectedInfo?.title || 'document'}...
                </h3>
                <div className="space-y-3">
                  {generationSteps.map((s, idx) => {
                    const st = getStatusIcon(idx + 1);
                    return (
                      <div key={s} className="flex items-center gap-2 text-sm">
                        <span className={`material-symbols-outlined ${st.className}`}>{st.icon}</span>
                        <span>{s}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-sm text-slate-600 inline-flex items-center gap-1"><span className="material-symbols-outlined text-base">schedule</span>Temps estimé: ~30 secondes</p>
                <div className="pt-4 border-t">
                  <p className="font-semibold inline-flex items-center gap-1"><span className="material-symbols-outlined text-amber-500">lightbulb</span>Le saviez-vous ?</p>
                  <p className="text-sm text-slate-600 mt-2 transition-opacity duration-500">{FACTS[factIndex]}</p>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <h3 className="text-2xl font-bold inline-flex items-center gap-2"><span className="material-symbols-outlined text-amber-500">celebration</span>Votre document est prêt !</h3>
                <Button className="w-full" onClick={() => navigate(`/documents/${docId}`)}>
                  <span className="material-symbols-outlined mr-1">open_in_new</span> Voir et modifier le document
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" disabled={!pdfUrl} onClick={() => pdfUrl && window.open(pdfUrl, '_blank')}>
                    <span className="material-symbols-outlined mr-1">download</span>PDF
                  </Button>
                  <Button variant="outline" disabled={!docxUrl} onClick={() => docxUrl && window.open(docxUrl, '_blank')}>
                    <span className="material-symbols-outlined mr-1">download</span>Word
                  </Button>
                </div>
                <Button variant="outline" className="w-full" onClick={() => { setStep(2); setProgressStatus('pending'); setDocPreview(''); setDocId(null); setJobId(null); }}>
                  <span className="material-symbols-outlined mr-1">add_circle</span> Créer un autre document
                </Button>
                <Button className="w-full" onClick={async () => { await markFirstJobCreated(); navigate('/dashboard'); }}>
                  <span className="material-symbols-outlined mr-1">dashboard</span> Aller au tableau de bord
                </Button>
              </div>
            )}
          </div>

          <div className="md:col-span-3 p-6 bg-slate-100">
            <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border min-h-[70vh] p-6">
              {!docPreview && progressStatus !== 'complete' ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-5 bg-slate-200 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 rounded w-full" />
                  <div className="h-4 bg-slate-200 rounded w-full" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-5 bg-slate-200 rounded w-1/3 mt-8" />
                  <div className="h-4 bg-slate-200 rounded w-full" />
                  <div className="h-4 bg-slate-200 rounded w-full" />
                  <div className="h-4 bg-slate-200 rounded w-full" />
                </div>
              ) : (
                <pre className="whitespace-pre-wrap text-sm leading-relaxed">{docPreview || 'Document finalisé.'}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

