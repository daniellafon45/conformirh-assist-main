import { Icon } from '@/components/ui/icon';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAIPreferences } from '@/hooks/useAIPreferences';
import { useCompany } from '@/hooks/useCompany';
import { supabase } from '@/lib/supabase';
import { extractTextFromFile } from '@/lib/file-parser';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { toast } from 'sonner';
import { allDocumentTypes } from '@/lib/document-types';
import { findCompanyByProfileId } from '@/lib/company-utils';

/** Valeurs formulaire par défaut (alignées sur les préférences synthétiques de `useAIPreferences`). */
const DEFAULT_LOCAL_PREFS = {
  tone: 'professionnel',
  detail_level: 'equilibre',
  language: 'fr_qc',
  use_vouvoiement: true,
  custom_instructions: '',
  company_website: '',
  company_phone: '',
  company_tagline: '',
  company_extra_info: '',
  default_header_left: '{{company_name}}',
  default_header_center: '',
  default_header_right: '{{document_type}}',
  default_footer_left: 'ConformiRH — {{date}}',
  default_footer_center: '{{page_number}}',
  default_footer_right: '⚠️ À réviser par un professionnel',
  header_separator: 'thick',
  footer_separator: 'thin',
} as const;

interface AIPersonalizationSettingsProps {
  companyId?: string | null;
  /** Quand true, l’entreprise active vient uniquement du parent (ex. carte Paramètres) — pas de second menu. */
  hideCompanySwitcher?: boolean;
}

export function AIPersonalizationSettings({
  companyId,
  hideCompanySwitcher = false,
}: AIPersonalizationSettingsProps = {}) {
  const { user } = useAuth();
  const { companies, setActiveCompany, activeCompanyId } = useCompany();
  const [selectorCompanyId, setSelectorCompanyId] = useState<string>('');
  const effectiveCompanyId = hideCompanySwitcher
    ? (companyId ?? null)
    : (selectorCompanyId || companyId || null);
  const resolvedCompany = findCompanyByProfileId(companies, effectiveCompanyId);
  const preferencesCompanyId = resolvedCompany?.id ?? effectiveCompanyId ?? null;
  const activeCompany = resolvedCompany;
  const {
    preferences,
    refDocs,
    clauses,
    prefsLoading,
    updatePreferences,
    addReferenceDocument,
    updateReferenceDocument,
    deleteReferenceDocument,
    addClause,
    updateClause,
    deleteClause,
  } = useAIPreferences(preferencesCompanyId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [showNewClause, setShowNewClause] = useState(false);
  const [presetCompanyId, setPresetCompanyId] = useState<string>('');

  useEffect(() => {
    if (hideCompanySwitcher) return;
    setSelectorCompanyId(companyId || activeCompanyId || '');
  }, [companyId, activeCompanyId, hideCompanySwitcher]);

  useEffect(() => {
    setPresetCompanyId(activeCompany?.id || '');
  }, [activeCompany?.id]);

  // Prefs state local to form before save
  const [localPrefs, setLocalPrefs] = useState(() => ({
    ...DEFAULT_LOCAL_PREFS,
    ...(preferences
      ? {
          tone: preferences.tone || DEFAULT_LOCAL_PREFS.tone,
          detail_level: preferences.detail_level || DEFAULT_LOCAL_PREFS.detail_level,
          language: preferences.language || DEFAULT_LOCAL_PREFS.language,
          use_vouvoiement: preferences.use_vouvoiement ?? DEFAULT_LOCAL_PREFS.use_vouvoiement,
          custom_instructions: preferences.custom_instructions || '',
          company_website: preferences.company_website || '',
          company_phone: preferences.company_phone || '',
          company_tagline: preferences.company_tagline || '',
          company_extra_info: preferences.company_extra_info || '',
          default_header_left: preferences.default_header_left || DEFAULT_LOCAL_PREFS.default_header_left,
          default_header_center: preferences.default_header_center || '',
          default_header_right: preferences.default_header_right || DEFAULT_LOCAL_PREFS.default_header_right,
          default_footer_left: preferences.default_footer_left || DEFAULT_LOCAL_PREFS.default_footer_left,
          default_footer_center: preferences.default_footer_center || DEFAULT_LOCAL_PREFS.default_footer_center,
          default_footer_right: preferences.default_footer_right || DEFAULT_LOCAL_PREFS.default_footer_right,
          header_separator: preferences.header_separator || DEFAULT_LOCAL_PREFS.header_separator,
          footer_separator: preferences.footer_separator || DEFAULT_LOCAL_PREFS.footer_separator,
        }
      : {}),
  }));

  // Re-sync : entreprise effective (prop / sélecteur / contexte), chargement, ou données query pour cette clé
  useEffect(() => {
    if (prefsLoading && preferences == null) {
      setLocalPrefs({ ...DEFAULT_LOCAL_PREFS });
      return;
    }
    if (!preferences) return;
    setLocalPrefs({
      tone: preferences.tone || DEFAULT_LOCAL_PREFS.tone,
      detail_level: preferences.detail_level || DEFAULT_LOCAL_PREFS.detail_level,
      language: preferences.language || DEFAULT_LOCAL_PREFS.language,
      use_vouvoiement: preferences.use_vouvoiement ?? DEFAULT_LOCAL_PREFS.use_vouvoiement,
      custom_instructions: preferences.custom_instructions || '',
      company_website: preferences.company_website || '',
      company_phone: preferences.company_phone || '',
      company_tagline: preferences.company_tagline || '',
      company_extra_info: preferences.company_extra_info || '',
      default_header_left: preferences.default_header_left || DEFAULT_LOCAL_PREFS.default_header_left,
      default_header_center: preferences.default_header_center || '',
      default_header_right: preferences.default_header_right || DEFAULT_LOCAL_PREFS.default_header_right,
      default_footer_left: preferences.default_footer_left || DEFAULT_LOCAL_PREFS.default_footer_left,
      default_footer_center: preferences.default_footer_center || DEFAULT_LOCAL_PREFS.default_footer_center,
      default_footer_right: preferences.default_footer_right || DEFAULT_LOCAL_PREFS.default_footer_right,
      header_separator: preferences.header_separator || DEFAULT_LOCAL_PREFS.header_separator,
      footer_separator: preferences.footer_separator || DEFAULT_LOCAL_PREFS.footer_separator,
    });
  }, [
    preferencesCompanyId,
    effectiveCompanyId,
    companyId,
    activeCompanyId,
    user?.id,
    hideCompanySwitcher,
    prefsLoading,
    preferences,
  ]);

  // New clause state
  const [newClause, setNewClause] = useState({
    name: '',
    content: '',
    appliesTo: 'all'
  });

  const defaultHeaderFooterPreset = {
    default_header_left: '{{company_name}}',
    default_header_center: '',
    default_header_right: '{{document_type}}',
    default_footer_left: 'ConformiRH — {{date}}',
    default_footer_center: '{{page_number}}',
    default_footer_right: '⚠️ À réviser par un professionnel',
    header_separator: 'thick',
    footer_separator: 'thin',
  };

  const getCompanyHeaderFooterPreset = (target: any) => ({
    default_header_left: '{{company_name}}',
    default_header_center: target?.sector || '',
    default_header_right: '{{document_type}}',
    default_footer_left: '{{company_name}} — {{date}}',
    default_footer_center: '{{page_number}}',
    default_footer_right: '⚠️ À réviser par un professionnel',
    header_separator: 'thick',
    footer_separator: 'thin',
  });

  const applyHeaderFooterPreset = (preset: 'default' | 'company') => {
    const selectedPresetCompany =
      findCompanyByProfileId(companies, presetCompanyId) || activeCompany;
    const values =
      preset === 'company'
        ? getCompanyHeaderFooterPreset(selectedPresetCompany)
        : defaultHeaderFooterPreset;
    setLocalPrefs((prev) => ({
      ...prev,
      ...values,
    }));
    toast.success(
      preset === 'company'
        ? `Preset "Profil entreprise" appliqué${selectedPresetCompany?.name ? `: ${selectedPresetCompany.name}` : ''}`
        : 'Preset "Par défaut" appliqué'
    );
  };

  const selectedPresetCompany =
    findCompanyByProfileId(companies, presetCompanyId) || activeCompany;
  const companyHeaderFooterPreset = getCompanyHeaderFooterPreset(selectedPresetCompany);

  const isCompanyPresetSelected =
    localPrefs.default_header_left === companyHeaderFooterPreset.default_header_left &&
    localPrefs.default_header_center === companyHeaderFooterPreset.default_header_center &&
    localPrefs.default_header_right === companyHeaderFooterPreset.default_header_right &&
    localPrefs.default_footer_left === companyHeaderFooterPreset.default_footer_left &&
    localPrefs.default_footer_center === companyHeaderFooterPreset.default_footer_center &&
    localPrefs.default_footer_right === companyHeaderFooterPreset.default_footer_right;

  // Document references
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;
    
    // Check max files
    if (refDocs.length + files.length > 10) {
      toast.error('Vous pouvez télécharger un maximum de 10 documents.');
      return;
    }

    setIsUploading(true);
    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`Le fichier ${file.name} dépasse la limite de 10 MB.`);
        continue;
      }

      try {
        const timestamp = new Date().getTime();
        const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const filePath = `${user.id}/${timestamp}-${safeName}`;
        
        // 1. Extract text (client side)
        const extractedText = await extractTextFromFile(file);
        
        // 2. Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('user-references')
          .upload(filePath, file);
          
        if (uploadError) throw uploadError;
        
        // 3. Save to database
        await addReferenceDocument.mutateAsync({
          user_id: user.id,
          company_id: preferencesCompanyId ?? null,
          file_name: file.name,
          file_path: filePath,
          file_size: file.size,
          file_type: file.type || file.name.split('.').pop() || 'unknown',
          document_type: 'Autre', // default
          extracted_text: extractedText,
          is_active: true
        });
        
        toast.success(`${file.name} ajouté avec succès`);
      } catch (err: any) {
        toast.error(`Erreur pour ${file.name}: ${err.message}`);
      }
    }
    
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsUploading(false);
  };

  const handleRemoveDoc = async (id: string, path: string) => {
    if (!window.confirm('Retirer ce document ?')) return;
    try {
      await supabase.storage.from('user-references').remove([path]);
      await deleteReferenceDocument.mutateAsync(id);
      toast.success('Document retiré');
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      await updatePreferences.mutateAsync(localPrefs);
      toast.success('✅ Préférences sauvegardées — actives sur vos prochaines générations');
    } catch (err: any) {
      toast.error(`Erreur: ${err.message}`);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleAddClause = async () => {
    if (!newClause.name || !newClause.content || !user) {
      toast.error('Veuillez remplir le nom et le contenu de la clause.');
      return;
    }
    try {
      await addClause.mutateAsync({
        user_id: user.id,
        name: newClause.name,
        content: newClause.content,
        applies_to: [newClause.appliesTo],
        is_active: true
      });
      setNewClause({ name: '', content: '', appliesTo: 'all' });
      setShowNewClause(false);
      toast.success('Clause ajoutée');
    } catch (err: any) {
      toast.error('Erreur ajout clause: ' + err.message);
    }
  };

  // Helper for toggle cards
  const OptionCard = ({ selected, onClick, icon, title, isBool = false }: { selected: boolean, onClick: () => void, icon?: string, title: string, isBool?: boolean }) => (
    <div 
      onClick={onClick}
      className={`relative cursor-pointer flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all min-h-[100px] text-center gap-3 ${
        selected ? 'border-primary bg-primary/5' : 'border-slate-100 hover:border-primary/40'
      }`}
    >
      {icon && (
        <div className={`p-2 rounded-full ${selected ? 'bg-primary/10' : 'bg-slate-50'}`}>
          <Icon name={icon} className={`h-6 w-6 ${selected ? 'text-primary' : 'text-slate-400'}`} />
        </div>
      )}
      <div className={`text-sm font-bold ${selected ? 'text-primary' : 'text-slate-600'}`}>
        {title}
      </div>
      {selected && <Icon name="check_circle" className="absolute top-2 right-2 h-4 w-4 text-primary"/>}
    </div>
  );

  return (
    <div className="space-y-8">

      {/* Banner: contexte entreprise actif */}
      {activeCompany && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 rounded-xl bg-primary/5 border border-primary/15">
          <Icon name="business" className="h-5 w-5 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-slate-800 leading-tight">Configuration pour : {activeCompany.name}</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide mt-0.5">
              Ces paramètres s'appliquent uniquement aux documents générés pour cette entreprise
            </p>
          </div>
          {!hideCompanySwitcher && (
            <div className="w-full sm:w-[280px]">
              <Select
                value={selectorCompanyId}
                onValueChange={async (v) => {
                  if (!v || v === selectorCompanyId) return;
                  const previousId = selectorCompanyId;
                  setSelectorCompanyId(v);
                  try {
                    await setActiveCompany.mutateAsync(v);
                  } catch (err: any) {
                    toast.error(err?.message || "Impossible de changer d'entreprise");
                    setSelectorCompanyId(previousId || companyId || '');
                  }
                }}
              >
                <SelectTrigger className="h-9 bg-white">
                  <SelectValue placeholder="Choisir une entreprise" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}

      {/* SECTION A — DOCUMENTS DE RÉFÉRENCE */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl flex items-center gap-2">
            <FolderOpenIcon className="h-6 w-6 text-primary" /> Documents de référence
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Téléversez vos documents RH existants. L'IA s'en inspirera pour adapter le ton, le style et le contenu lors de la génération de vos nouveaux documents.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Upload Zone */}
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-muted-foreground/25 rounded-xl p-8 text-center cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <input 
              type="file" 
              multiple 
              accept=".pdf,.docx,.txt" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileUpload}
              disabled={isUploading}
            />
            {isUploading ? (
              <div className="flex flex-col items-center">
                 <Icon name="loader2" className="h-8 w-8 animate-spin text-accent mb-2"/>
                 <p className="text-sm font-medium text-foreground">Extraction du texte en cours...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <Icon name="upload" className="h-8 w-8 text-muted-foreground mb-3"/>
                <p className="font-medium">Glissez vos documents ici ou cliquez pour parcourir</p>
                <p className="text-xs text-muted-foreground mt-2">Formats acceptés: PDF, DOCX, TXT</p>
                <p className="text-xs text-muted-foreground">Taille max: 10 MB par fichier · Max 10 fichiers</p>
              </div>
            )}
          </div>

          {/* File List */}
          {refDocs.length > 0 && (
            <div className="space-y-2 mt-4">
              {refDocs.map(doc => (
                <div key={doc.id} className="flex flex-col sm:flex-row gap-4 p-3 border rounded-lg bg-card items-start sm:items-center justify-between">
                  <div className="flex items-start gap-3 overflow-hidden flex-1">
                    <Icon name="file_text" className="h-5 w-5 text-accent mt-0.5 shrink-0"/>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{doc.file_name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">
                          {Math.round((doc.file_size || 0) / 1024)} KB
                        </span>
                        <Select 
                          value={doc.document_type || 'Autre'} 
                          onValueChange={(val) => updateReferenceDocument.mutate({ id: doc.id, document_type: val })}
                        >
                          <SelectTrigger className="h-6 text-xs p-1 w-[180px] border-none bg-muted/50">
                            <SelectValue placeholder="Type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Contrat de travail">Contrat de travail</SelectItem>
                            <SelectItem value="Manuel de l'employé">Manuel de l'employé</SelectItem>
                            <SelectItem value="Politique interne">Politique interne</SelectItem>
                            <SelectItem value="Lettre type">Lettre type</SelectItem>
                            <SelectItem value="Autre">Autre</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => updateReferenceDocument.mutate({ id: doc.id, is_active: !doc.is_active })}
                      className={`text-xs gap-1 ${doc.is_active ? 'text-green-600' : 'text-muted-foreground'}`}
                    >
                      {doc.is_active ? <Icon name="check_circle2" className="h-3.5 w-3.5"/> : <Icon name="circle" className="h-3.5 w-3.5"/>}
                      {doc.is_active ? 'Actif' : 'Inactif'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleRemoveDoc(doc.id, doc.file_path)} className="text-xs text-red-500 hover:text-red-600 hover:bg-red-50">
                      <Icon name="trash2" className="h-3.5 w-3.5 mr-1"/> Retirer
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SECTION B — PRÉFÉRENCES IA */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl">
            Préférences de rédaction IA
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Définissez comment l'IA rédige vos documents. Ces instructions s'appliquent à toutes vos générations.
          </p>
        </CardHeader>
        <CardContent className="space-y-8">
          
          {/* Bloc 1: Ton et Style */}
          <div className="space-y-4">
            <div>
              <Label className="mb-3 block font-bold text-slate-700">Ton général :</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <OptionCard title="Formel et corporatif" icon="corporate_fare" selected={localPrefs.tone === 'formel'} onClick={() => setLocalPrefs({...localPrefs, tone: 'formel'})} />
                <OptionCard title="Professionnel mais humain" icon="diversity_3" selected={localPrefs.tone === 'professionnel'} onClick={() => setLocalPrefs({...localPrefs, tone: 'professionnel'})} />
                <OptionCard title="Neutre et direct" icon="business_center" selected={localPrefs.tone === 'neutre'} onClick={() => setLocalPrefs({...localPrefs, tone: 'neutre'})} />
              </div>
            </div>
            
            <div>
              <Label className="mb-3 block font-bold text-slate-700">Niveau de détail :</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <OptionCard title="Complet et exhaustif" icon="docs" selected={localPrefs.detail_level === 'exhaustif'} onClick={() => setLocalPrefs({...localPrefs, detail_level: 'exhaustif'})} />
                <OptionCard title="Équilibré" icon="balance" selected={localPrefs.detail_level === 'equilibre'} onClick={() => setLocalPrefs({...localPrefs, detail_level: 'equilibre'})} />
                <OptionCard title="Concis et essentiel" icon="contract" selected={localPrefs.detail_level === 'concis'} onClick={() => setLocalPrefs({...localPrefs, detail_level: 'concis'})} />
              </div>
            </div>

            <div>
              <Label className="mb-3 block font-bold text-slate-700">Langue :</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <OptionCard title="Français québécois" icon="language" selected={localPrefs.language === 'fr_qc'} onClick={() => setLocalPrefs({...localPrefs, language: 'fr_qc'})} />
                <OptionCard title="Français international" icon="language" selected={localPrefs.language === 'fr_int'} onClick={() => setLocalPrefs({...localPrefs, language: 'fr_int'})} />
                <OptionCard title="English (Canada)" icon="language" selected={localPrefs.language === 'en_ca'} onClick={() => setLocalPrefs({...localPrefs, language: 'en_ca'})} />
              </div>
            </div>
            
            <div>
              <Label className="mb-3 block font-bold text-slate-700">Ciblage (Vouvoiement) :</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                <OptionCard title="Vouvoyer l'employé (Vous)" icon="person_search" selected={localPrefs.use_vouvoiement === true} onClick={() => setLocalPrefs({...localPrefs, use_vouvoiement: true})} />
                <OptionCard title="Tutoyer l'employé (Tu)" icon="person" selected={localPrefs.use_vouvoiement === false} onClick={() => setLocalPrefs({...localPrefs, use_vouvoiement: false})} />
              </div>
            </div>
          </div>

          <hr />

          {/* Bloc 2: Instructions libres */}
          <div className="space-y-3">
            <div>
              <Label className="text-base font-semibold">Instructions personnalisées supplémentaires</Label>
              <p className="text-xs text-muted-foreground mb-2">Ajoutez toute instruction spécifique à votre entreprise.</p>
            </div>
            <Textarea 
              value={localPrefs.custom_instructions}
              onChange={(e) => setLocalPrefs({...localPrefs, custom_instructions: e.target.value.substring(0, 1000)})}
              placeholder="Exemples:
- Toujours inclure notre slogan 'Ensemble, on bâtit mieux' en bas de chaque lettre
- Ne jamais mentionner les heures supplémentaires dans les contrats — nous gérons cela séparément
- Ajouter une clause spécifique sur l'utilisation des véhicules de l'entreprise dans tous les contrats
- Utiliser 'collaborateur' plutôt que 'employé'
- Toujours inclure notre processus d'escalade en 3 étapes dans les politiques disciplinaires"
              className="min-h-[200px] resize-y"
            />
            <div className="text-right text-xs text-muted-foreground">
              {localPrefs.custom_instructions.length} / 1000 caractères
            </div>
          </div>

          <hr />

          {/* Bloc 3: Clauses récurrentes */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base font-semibold">Mes clauses récurrentes</Label>
                <p className="text-xs text-muted-foreground">Ajoutez des clauses que vous voulez retrouver dans certains types de documents.</p>
              </div>
              {!showNewClause && (
                <Button variant="outline" size="sm" onClick={() => setShowNewClause(true)}>
                  <Icon name="plus" className="h-4 w-4 mr-1"/> Ajouter une clause
                </Button>
              )}
            </div>

            {/* Existing clauses */}
            <div className="grid grid-cols-1 gap-3">
              {clauses.map(clause => (
                <div key={clause.id} className="border rounded-lg p-4 bg-muted/20 relative">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold text-sm">{clause.name}</h4>
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className={`h-6 text-xs px-2 ${clause.is_active ? 'text-green-600' : 'text-muted-foreground'}`}
                        onClick={() => updateClause.mutate({ id: clause.id, is_active: !clause.is_active })}
                      >
                        {clause.is_active ? 'Actif ●' : 'Inactif ○'}
                      </Button>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-500 hover:bg-red-50" onClick={() => {
                        if (window.confirm("Supprimer cette clause ?")) deleteClause.mutate(clause.id);
                      }}>
                        <Icon name="trash2" className="h-3.5 w-3.5"/>
                      </Button>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mb-2">
                    Appliquer à: {clause.applies_to.includes('all') ? 'Tous les documents' : allDocumentTypes.find(d => d.id === clause.applies_to[0])?.title || clause.applies_to.join(', ')}
                  </div>
                  <div className="text-sm bg-card border rounded p-3 italic">
                    "{clause.content}"
                  </div>
                </div>
              ))}
            </div>

            {/* Add new clause form */}
            {showNewClause && (
              <div className="border border-accent/40 rounded-lg p-5 bg-accent/5 space-y-4 relative">
                <Button variant="ghost" size="sm" className="absolute top-2 right-2 h-6 w-6 p-0" onClick={() => setShowNewClause(false)}>
                  <Icon name="x" className="h-4 w-4"/>
                </Button>
                <h4 className="font-semibold text-sm mb-4">Nouvelle clause récurrente</h4>
                
                <div className="grid gap-3">
                  <div>
                    <Label className="text-xs">Nom de la clause *</Label>
                    <Input 
                      placeholder="Ex: Clause véhicule entreprise" 
                      value={newClause.name} 
                      onChange={e => setNewClause({...newClause, name: e.target.value})}
                      className="h-9 mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Appliquer à</Label>
                    <Select value={newClause.appliesTo} onValueChange={v => setNewClause({...newClause, appliesTo: v})}>
                      <SelectTrigger className="h-9 mt-1 bg-background">
                        <SelectValue placeholder="Sélectionner..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les documents</SelectItem>
                        <SelectItem value="contrat-travail">Tous les contrats de travail</SelectItem>
                        <SelectItem value="lettre-offre">Les lettres d'offre d'emploi</SelectItem>
                        <SelectItem value="manuel-employe">Le manuel de l'employé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Contenu de la clause *</Label>
                    <Textarea 
                      placeholder="L'employé autorise l'utilisation du véhicule..." 
                      value={newClause.content}
                      onChange={e => setNewClause({...newClause, content: e.target.value})}
                      className="min-h-[100px] mt-1 bg-background"
                    />
                  </div>
                  <div className="flex justify-end mt-2">
                    <Button onClick={handleAddClause} size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90">
                      Enregistrer la clause
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <hr />

          {/* Bloc 4: Informations entreprise complémentaires */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-semibold">Informations à toujours inclure</Label>
              <p className="text-xs text-muted-foreground mb-4">Ces infos seront automatiquement intégrées dans l'en-tête ou pied de page de vos documents.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Site web de l'entreprise</Label>
                <Input 
                  placeholder="https://www.entreprise.com" 
                  value={localPrefs.company_website}
                  onChange={e => setLocalPrefs({...localPrefs, company_website: e.target.value})}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Numéro de téléphone principal</Label>
                <Input 
                  placeholder="(514) 555-1234" 
                  value={localPrefs.company_phone}
                  onChange={e => setLocalPrefs({...localPrefs, company_phone: e.target.value})}
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">Slogan / tagline (optionnel)</Label>
                <Input 
                  placeholder="L'excellence à votre service" 
                  value={localPrefs.company_tagline}
                  onChange={e => setLocalPrefs({...localPrefs, company_tagline: e.target.value})}
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">Toute autre info récurrente (SIRET, NEQ, adresses succursales...)</Label>
                <Textarea 
                  placeholder="NEQ: 1140000000..." 
                  value={localPrefs.company_extra_info}
                  onChange={e => setLocalPrefs({...localPrefs, company_extra_info: e.target.value})}
                  className="mt-1 min-h-[80px]"
                />
              </div>
            </div>
          </div>
          
          <hr />

          {/* Bloc 5: Modèles d'en-tête et pied de page */}
          <div className="space-y-6">
            <div>
              <Label className="text-base font-semibold flex items-center gap-2">
                <Icon name="view_headline" className="h-5 w-5 text-primary"/> En-tête & Pied de page par défaut
              </Label>
              <p className="text-xs text-muted-foreground mb-4">Concevez la structure visuelle de vos documents officiels.</p>
            </div>

            {/* Sélecteur de preset */}
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
                Source rapide
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <Select value={presetCompanyId} onValueChange={setPresetCompanyId}>
                  <SelectTrigger className="h-8 w-full sm:w-[260px] text-xs bg-white">
                    <SelectValue placeholder="Choisir une entreprise existante" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  size="sm"
                  variant={isCompanyPresetSelected ? 'default' : 'outline'}
                  className="h-8 text-xs"
                  onClick={() => applyHeaderFooterPreset('company')}
                >
                  <Icon name="business" className="h-3.5 w-3.5 mr-1" />
                  Profil entreprise
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={!isCompanyPresetSelected ? 'default' : 'outline'}
                  className="h-8 text-xs"
                  onClick={() => applyHeaderFooterPreset('default')}
                >
                  <Icon name="settings_backup_restore" className="h-3.5 w-3.5 mr-1" />
                  Par défaut
                </Button>
              </div>
            </div>
            
            {/* Variable Chips */}
            <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest w-full mb-1">Variables disponibles :</span>
              {['{{company_name}}', '{{document_type}}', '{{date}}', '{{employee_name}}', '{{hr_contact}}', '{{page_number}}'].map(v => (
                <button 
                  key={v}
                  type="button"
                  onClick={() => {
                    // Logic to insert into last focused input could be complex, 
                    // for now we'll just show them as clickable hints or help
                    toast.info(`Copiez ${v} et collez-le dans le champ souhaité`);
                  }}
                  className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-600 hover:border-primary hover:text-primary transition-colors"
                >
                  {v}
                </button>
              ))}
            </div>

            {/* Header Builder */}
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-500">Structure de l'en-tête</Label>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase ml-1">Gauche</span>
                  <Input value={localPrefs.default_header_left || ''} onChange={e => setLocalPrefs({...localPrefs, default_header_left: e.target.value})} className="text-xs" placeholder="{{company_name}}" />
                </div>
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase ml-1">Centre</span>
                  <Input value={localPrefs.default_header_center || ''} onChange={e => setLocalPrefs({...localPrefs, default_header_center: e.target.value})} className="text-xs" placeholder="Vide" />
                </div>
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase ml-1">Droite</span>
                  <Input value={localPrefs.default_header_right || ''} onChange={e => setLocalPrefs({...localPrefs, default_header_right: e.target.value})} className="text-xs" placeholder="{{document_type}}" />
                </div>
              </div>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Séparateur :</span>
                <div className="flex gap-4">
                  {['none', 'thin', 'thick'].map((s: any) => (
                    <label key={s} className="flex items-center gap-1.5 cursor-pointer">
                      <input 
                        type="radio" 
                        name="h_sep" 
                        checked={localPrefs.header_separator === s} 
                        onChange={() => setLocalPrefs({...localPrefs, header_separator: s})}
                        className="w-3 h-3 text-primary"
                      />
                      <span className="text-[10px] font-bold capitalize">{s === 'none' ? 'Aucun' : s === 'thin' ? 'Fin' : 'Épais'}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Builder */}
            <div className="space-y-3 pt-4">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-500">Structure du pied de page</Label>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase ml-1">Gauche</span>
                  <Input value={localPrefs.default_footer_left || ''} onChange={e => setLocalPrefs({...localPrefs, default_footer_left: e.target.value})} className="text-xs" placeholder="ConformiRH — {{date}}" />
                </div>
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase ml-1">Centre</span>
                  <Input value={localPrefs.default_footer_center || ''} onChange={e => setLocalPrefs({...localPrefs, default_footer_center: e.target.value})} className="text-xs" placeholder="{{page_number}}" />
                </div>
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase ml-1">Droite</span>
                  <Input value={localPrefs.default_footer_right || ''} onChange={e => setLocalPrefs({...localPrefs, default_footer_right: e.target.value})} className="text-xs" placeholder="Mentions légales..." />
                </div>
              </div>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Séparateur :</span>
                <div className="flex gap-4">
                  {['none', 'thin', 'thick'].map((s: any) => (
                    <label key={s} className="flex items-center gap-1.5 cursor-pointer">
                      <input 
                        type="radio" 
                        name="f_sep" 
                        checked={localPrefs.footer_separator === s} 
                        onChange={() => setLocalPrefs({...localPrefs, footer_separator: s})}
                        className="w-3 h-3 text-primary"
                      />
                      <span className="text-[10px] font-bold capitalize">{s === 'none' ? 'Aucun' : s === 'thin' ? 'Fin' : 'Épais'}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Preview */}
            <div className="mt-8">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-4">Aperçu en direct</Label>
              <div className="bg-slate-200/50 p-8 rounded-2xl border border-slate-100">
                <div className="mx-auto w-[300px] h-[400px] bg-white shadow-2xl rounded-sm flex flex-col p-6 overflow-hidden transform scale-100 transition-transform hover:scale-[1.02]">
                  {/* Preview Header */}
                  <div className={`flex justify-between items-center pb-2 text-[6px] text-slate-400 font-bold uppercase ${localPrefs.header_separator === 'thick' ? 'border-b-2 border-slate-900' : localPrefs.header_separator === 'thin' ? 'border-b border-slate-200' : ''}`}>
                    <div className="w-1/3 text-left truncate">{localPrefs.default_header_left?.replace('{{company_name}}', activeCompany?.name || 'Entreprise ABC')}</div>
                    <div className="w-1/3 text-center truncate">{localPrefs.default_header_center}</div>
                    <div className="w-1/3 text-right truncate">{localPrefs.default_header_right?.replace('{{document_type}}', 'Contrat')}</div>
                  </div>
                  
                  {/* Fake Content */}
                  <div className="flex-1 py-8 space-y-3">
                    <div className="h-2 w-2/3 bg-slate-100 rounded" />
                    <div className="h-1.5 w-full bg-slate-50 rounded" />
                    <div className="h-1.5 w-full bg-slate-50 rounded" />
                    <div className="h-1.5 w-full bg-slate-50 rounded" />
                    <div className="h-1.5 w-4/5 bg-slate-50 rounded" />
                    <div className="pt-4 h-2 w-1/2 bg-slate-100 rounded" />
                    <div className="h-1.5 w-full bg-slate-50 rounded" />
                    <div className="h-1.5 w-full bg-slate-50 rounded" />
                  </div>

                  {/* Preview Footer */}
                  <div className={`flex justify-between items-center pt-2 text-[5px] text-slate-300 font-bold uppercase ${localPrefs.footer_separator === 'thick' ? 'border-t-2 border-slate-900' : localPrefs.footer_separator === 'thin' ? 'border-t border-slate-200' : ''}`}>
                    <div className="w-1/3 text-left truncate">{localPrefs.default_footer_left?.replace('{{company_name}}', activeCompany?.name || 'Entreprise ABC').replace('{{date}}', '29 Mars 2026')}</div>
                    <div className="w-1/3 text-center truncate">{localPrefs.default_footer_center?.replace('{{page_number}}', 'Page 1 / 3')}</div>
                    <div className="w-1/3 text-right truncate">{localPrefs.default_footer_right}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
        </CardContent>
      </Card>

      {/* Save Button floating */}
      <div className="sticky bottom-4 z-10 flex justify-center">
        <Button 
          onClick={handleSavePreferences} 
          disabled={savingPrefs}
          size="lg"
          className="shadow-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8"
        >
          {savingPrefs ? <Icon name="loader2" className="h-5 w-5 mr-2 animate-spin"/> : '💾'} 
          {savingPrefs ? 'Sauvegarde...' : 'Enregistrer mes préférences'}
        </Button>
      </div>

    </div>
  );
}

// Simple dummy icon for UI
function FolderOpenIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
      <path d="M2 10h20" />
    </svg>
  )
}
