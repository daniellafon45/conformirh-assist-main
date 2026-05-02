import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useCompany } from '@/hooks/useCompany';
import { toast } from 'sonner';
import { syncTemplatesToUserProfile } from '@/lib/user-sync';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';


const sectors = [
  'Construction', 'Manufacture', 'Commerce de détail',
  'Services professionnels', 'Santé et services sociaux',
  'Technologies', 'Transport et logistique',
  'Alimentation et restauration', 'Autre',
];

const provinces = [
  'Québec', 'Ontario', 'Colombie-Britannique', 'Alberta',
  'Manitoba', 'Saskatchewan', 'Nouveau-Brunswick',
  'Nouvelle-Écosse', 'Île-du-Prince-Édouard', 'Terre-Neuve-et-Labrador',
  'Nunavut', 'Territoires du Nord-Ouest', 'Yukon',
];

const companySizes = [
  { value: '1-5', label: '1-5 employés' },
  { value: '6-9', label: '6-9 employés' },
  { value: '10-19', label: '10-19 employés' },
  { value: '20-49', label: '20-49 employés' },
  { value: '50-99', label: '50-99 employés' },
  { value: '100+', label: '100+ employés' },
];

interface FormData {
  name: string;
  sector: string;
  province: string;
  company_size: string;
  legal_jurisdiction: string;
  address: string;
  has_union: boolean;
  has_collective_agreement: boolean;
  multi_province: boolean;
  prp_responsible_name: string;
  prp_responsible_title: string;
  prp_responsible_email: string;
  prp_is_delegate: boolean;
  hr_contact_name: string;
  hr_contact_title: string;
  hr_contact_email: string;
}

function LegalNote({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] text-muted-foreground/70 mt-1 leading-snug italic">{children}</p>;
}

function MsIcon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

export function OnboardingWizard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { createCompany } = useCompany();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    name: '',
    sector: '',
    province: 'Québec',
    company_size: '1-5',
    legal_jurisdiction: 'provincial_qc',
    address: '',
    has_union: false,
    has_collective_agreement: false,
    multi_province: false,
    prp_responsible_name: '',
    prp_responsible_title: '',
    prp_responsible_email: '',
    prp_is_delegate: false,
    hr_contact_name: '',
    hr_contact_title: '',
    hr_contact_email: '',
  });

  const update = (key: keyof FormData, value: any) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await createCompany.mutateAsync({
        name: form.name,
        sector: form.sector,
        province: form.province,
        company_size: form.company_size as any,
        legal_jurisdiction: form.legal_jurisdiction as any,
        address: form.address || null,
        has_union: form.has_union,
        has_collective_agreement: form.has_collective_agreement,
        multi_province: form.multi_province,
        prp_responsible_name: form.prp_responsible_name || null,
        prp_responsible_title: form.prp_responsible_title || null,
        prp_responsible_email: form.prp_responsible_email || null,
        prp_is_delegate: form.prp_is_delegate,
        hr_contact_name: form.hr_contact_name || null,
        hr_contact_title: form.hr_contact_title || null,
        hr_contact_email: form.hr_contact_email || null,
      });

      // Part 2: Synchronize templates to user library
      if (user) {
        await supabase
          .from('profiles')
          .update({
            onboarding_completed: true,
          } as any)
          .eq('id', user.id);

        setSyncStatus('📚 Préparation de votre bibliothèque personnalisée...');
        await syncTemplatesToUserProfile(user.id, (msg) => {
          setSyncStatus(msg);
        });
        queryClient.invalidateQueries({ queryKey: ['user-library-templates'] });
      }

      toast.success('Profil d\'entreprise et bibliothèque de modèles créés avec succès !');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la création ou synchronisation');
      setSyncStatus(null);
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return form.name && form.sector && form.company_size;
    if (step === 2) return form.prp_responsible_name && form.prp_responsible_email;
    return true;
  };

  const steps = [
    { label: 'L\'entreprise', num: 1 },
    { label: 'Conformité', num: 2 },
    { label: 'Contact RH', num: 3 },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-xl space-y-6 animate-in fade-in duration-500">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
              <MsIcon name="verified" className="text-primary text-xl" />
            </div>
            <h1 className="text-3xl font-extrabold text-primary tracking-tight">
              Conformi<span className="text-accent">RH</span>
            </h1>
          </div>
          <p className="text-muted-foreground text-sm">Configurez votre profil d'entreprise</p>
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-center gap-1">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold transition-all duration-300 ${
                i + 1 < step ? 'bg-green-500 text-white scale-95' :
                i + 1 === step ? 'bg-accent text-white shadow-lg shadow-accent/30 scale-105' :
                'bg-muted text-muted-foreground'
              }`}>
                {i + 1 < step ? <MsIcon name="check_circle" className="text-base text-white" /> : s.num}
              </div>
              {i < steps.length - 1 && (
                <div className={`w-16 h-0.5 transition-colors duration-300 ${i + 1 < step ? 'bg-green-500' : 'bg-muted'}`} />
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground">
          Étape {step} / 3 — {steps[step - 1].label}
        </p>

        <Card className="shadow-xl border-0 overflow-hidden">
          <CardHeader className="pb-3 pt-5">
            <h2 className="text-lg font-bold flex items-center gap-2">
              {step === 1 && <><MsIcon name="business" className="text-primary text-[20px]"/> L'entreprise</>}
              {step === 2 && <><MsIcon name="shield" className="text-primary text-[20px]"/> Conformité & Protection des données</>}
              {step === 3 && <><MsIcon name="mail" className="text-primary text-[20px]"/> Contact RH</>}
            </h2>
          </CardHeader>
          <CardContent className="space-y-4 pb-6">
            {/* STEP 1 */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Nom de l'entreprise *</Label>
                  <Input value={form.name} onChange={e => update('name', e.target.value)} className="h-11 mt-1" placeholder="Ex: Les Innovations XYZ inc." />
                  <LegalNote>Obligatoire pour tous les documents légaux (LNT art. 83.1)</LegalNote>
                </div>

                <div>
                  <Label className="text-sm font-medium">Secteur d'activité *</Label>
                  <Select value={form.sector} onValueChange={v => update('sector', v)}>
                    <SelectTrigger className="h-11 mt-1"><SelectValue placeholder="Sélectionner un secteur" /></SelectTrigger>
                    <SelectContent>
                      {sectors.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <LegalNote>Détermine les lois sectorielles applicables (Loi R-20 construction, etc.)</LegalNote>
                </div>

                <div>
                  <Label className="text-sm font-medium">Province/Territoire *</Label>
                  <Select value={form.province} onValueChange={v => update('province', v)}>
                    <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {provinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <LegalNote>Détermine le régime légal applicable</LegalNote>
                </div>

                <div>
                  <Label className="text-sm font-medium">Taille de l'entreprise *</Label>
                  <Select value={form.company_size} onValueChange={v => update('company_size', v)}>
                    <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {companySizes.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="mt-1.5 p-2.5 rounded-lg bg-secondary/5 border border-secondary/10">
                    <p className="text-[11px] text-secondary font-medium">Ce champ détermine vos obligations légales en vertu de la LNT et de la LSST</p>
                    <ul className="text-[10px] text-muted-foreground mt-1 space-y-0.5">
                      <li>• 10+ emp. → équité salariale si mixité</li>
                      <li>• 20+ emp. → comité SST obligatoire (LSST art. 68)</li>
                      <li>• 50+ emp. → programme équité salariale formel</li>
                      <li>• Masse sal. &gt;2M$ → Loi du 1% formation</li>
                    </ul>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Compétence légale *</Label>
                  <RadioGroup value={form.legal_jurisdiction} onValueChange={v => update('legal_jurisdiction', v)} className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${form.legal_jurisdiction === 'provincial_qc' ? 'border-accent bg-accent/5' : 'border-muted hover:border-accent/30'}`}>
                      <RadioGroupItem value="provincial_qc" className="mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm">Provinciale</p>
                        <p className="text-[11px] text-muted-foreground">Québec (LNT + Code du travail QC)</p>
                      </div>
                    </label>
                    <label className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${form.legal_jurisdiction === 'federal_ca' ? 'border-accent bg-accent/5' : 'border-muted hover:border-accent/30'}`}>
                      <RadioGroupItem value="federal_ca" className="mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm">Fédérale</p>
                        <p className="text-[11px] text-muted-foreground">Canada (Code canadien du travail)</p>
                      </div>
                    </label>
                    <label className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${form.legal_jurisdiction === 'both' ? 'border-accent bg-accent/5' : 'border-muted hover:border-accent/30'}`}>
                      <RadioGroupItem value="both" className="mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm">Provinciale + Fédérale</p>
                        <p className="text-[11px] text-muted-foreground">Deux juridictions applicables</p>
                      </div>
                    </label>
                  </RadioGroup>
                  <LegalNote>Entreprises fédérales: banques, télécoms, transport interprovincial, radiodiffusion</LegalNote>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div className="space-y-5">
                {/* Section A */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground/80 mb-3">Contexte RH</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3.5 rounded-xl border hover:bg-muted/30 transition-colors">
                      <div>
                        <p className="font-medium text-sm">Y a-t-il un syndicat accrédité ?</p>
                        <LegalNote>Impact sur les clauses du contrat de travail (Code du travail QC, art. 67)</LegalNote>
                      </div>
                      <Switch checked={form.has_union} onCheckedChange={v => update('has_union', v)} />
                    </div>
                    
                    {form.has_union && (
                      <div className="flex items-center justify-between p-3.5 rounded-xl border ml-4 hover:bg-muted/30 transition-colors">
                        <div>
                          <p className="font-medium text-sm">Convention collective en vigueur ?</p>
                        </div>
                        <Switch checked={form.has_collective_agreement} onCheckedChange={v => update('has_collective_agreement', v)} />
                      </div>
                    )}

                    <div className="flex items-center justify-between p-3.5 rounded-xl border hover:bg-muted/30 transition-colors">
                      <div>
                        <p className="font-medium text-sm">Opérations dans plusieurs provinces ?</p>
                        <LegalNote>Déclenche des clauses de juridiction dans les contrats</LegalNote>
                      </div>
                      <Switch checked={form.multi_province} onCheckedChange={v => update('multi_province', v)} />
                    </div>
                  </div>
                </div>

                {/* Section B - Loi 25 */}
                <div className="pt-2">
                  <div className="flex items-start gap-2 mb-3">
                    <MsIcon name="warning" className="text-amber-600 text-[18px] mt-0.5 shrink-0"/>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Obligation légale — Loi 25</h3>
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                        Toute entreprise au Québec doit désigner un responsable de la protection des renseignements personnels 
                        et publier ses coordonnées (Loi 25, art. 3.1 — sanction jusqu'à 25M$ ou 4% du CA mondial)
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50">
                    <div>
                      <Label className="text-sm font-medium">Nom du responsable PRP *</Label>
                      <Input value={form.prp_responsible_name} onChange={e => update('prp_responsible_name', e.target.value)} className="h-10 mt-1" placeholder="Ex: Jean Tremblay" />
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Titre/Poste du responsable PRP *</Label>
                      <Input value={form.prp_responsible_title} onChange={e => update('prp_responsible_title', e.target.value)} className="h-10 mt-1" placeholder="Ex: Président-directeur général" />
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Email du responsable PRP *</Label>
                      <Input type="email" value={form.prp_responsible_email} onChange={e => update('prp_responsible_email', e.target.value)} className="h-10 mt-1" placeholder="prp@entreprise.com" />
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Cette personne est :</Label>
                      <RadioGroup value={form.prp_is_delegate ? 'delegate' : 'leader'} onValueChange={v => update('prp_is_delegate', v === 'delegate')} className="mt-2 space-y-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <RadioGroupItem value="leader" />
                          <span className="text-sm">Le/la dirigeant(e) principal(e) (par défaut selon la loi)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <RadioGroupItem value="delegate" />
                          <span className="text-sm">Une personne déléguée par le/la dirigeant(e)</span>
                        </label>
                      </RadioGroup>
                      <LegalNote>Par défaut, la loi attribue ce rôle à la personne ayant la plus haute autorité (PDG, propriétaire)</LegalNote>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Nom du responsable RH</Label>
                  <Input value={form.hr_contact_name} onChange={e => update('hr_contact_name', e.target.value)} className="h-11 mt-1" placeholder="Ex: Marie Dupont" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Titre du responsable RH</Label>
                  <Input value={form.hr_contact_title} onChange={e => update('hr_contact_title', e.target.value)} className="h-11 mt-1" placeholder="Ex: Directrice des ressources humaines" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Email du responsable RH</Label>
                  <Input type="email" value={form.hr_contact_email} onChange={e => update('hr_contact_email', e.target.value)} className="h-11 mt-1" placeholder="rh@entreprise.com" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Adresse complète de l'entreprise *</Label>
                  <Input value={form.address} onChange={e => update('address', e.target.value)} className="h-11 mt-1" placeholder="123, rue Exemple, Montréal (Québec) H1A 1A1" />
                  <LegalNote>Requise dans tous les contrats de travail (LNT art. 83.1)</LegalNote>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-4">
              {step > 1 ? (
                <Button variant="outline" onClick={() => setStep(step - 1)} className="gap-1">
                  <MsIcon name="arrow_back" className="text-[18px]" /> Retour
                </Button>
              ) : <div />}
              {step < 3 ? (
                <Button
                  onClick={() => setStep(step + 1)}
                  disabled={!canProceed()}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground gap-1 shadow-md hover:shadow-lg transition-all"
                >
                  Suivant <MsIcon name="arrow_forward" className="text-[18px]" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={loading || !form.address}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground gap-1.5 shadow-md hover:shadow-lg transition-all"
                >
                  {loading ? (
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>{syncStatus || 'Création en cours...'}</span>
                      </div>
                      {syncStatus && <p className="text-[10px] text-white/70 animate-pulse">Ceci ne prendra que quelques secondes...</p>}
                    </div>
                  ) : (
                    '✅ Créer mon profil d\'entreprise'
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
