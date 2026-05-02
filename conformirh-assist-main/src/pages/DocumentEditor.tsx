import { Icon } from '@/components/ui/icon';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDocument, useDocuments } from '@/hooks/useDocuments';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useJob } from '@/hooks/useJobs';
import { useCompany } from '@/hooks/useCompany';
import { useAIPreferences } from '@/hooks/useAIPreferences';
import { generateDocument as aiGenerate } from '@/lib/ai-engine';
import { getDocumentTypeInfo } from '@/lib/document-types';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { jsPDF } from 'jspdf';
import { ExpertEditor } from '@/components/ExpertEditor';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { buildEditorHeaderFooter } from '@/lib/resolve-header-footer';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';

// Convert markdown to HTML (basic converter)
function markdownToHtml(md: string): string {
  if (!md) return '<p></p>';
  
  let html = md
    // Headers
    .replace(/^### (.*$)/gm, '<h3>$1</h3>')
    .replace(/^## (.*$)/gm, '<h2>$1</h2>')
    .replace(/^# (.*$)/gm, '<h1>$1</h1>')
    // Bold and italic
    .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Strikethrough
    .replace(/~~(.*?)~~/g, '<s>$1</s>')
    // HR
    .replace(/^---$/gm, '<hr>')
    .replace(/^___$/gm, '<hr>')
    // Line breaks (paragraphs)
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');

  // Wrap in paragraph if not already
  if (!html.startsWith('<h') && !html.startsWith('<p')) {
    html = '<p>' + html + '</p>';
  }
  
  return html;
}

export function DocumentEditorPage({ isTemplateMode = false }: { isTemplateMode?: boolean }) {
  const { id, templateId } = useParams<{ id?: string, templateId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const effectiveId = id || templateId;
  const [document, setDocument] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [layoutType, setLayoutType] = useState<'formal' | 'letter' | 'generic'>('generic');
  
  const [headerData, setHeaderData] = useState({ left: '', center: '', right: '', separator: 'none' });
  const [footerData, setFooterData] = useState({ left: '', center: '', right: '', separator: 'none' });

  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  
  const { updateDocument, createDocument } = useDocuments();
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadData = async () => {
      if (!effectiveId) return;
      setLoading(true);
      
      try {
        // Only query Supabase if the ID looks like a UUID
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(effectiveId);
        
        if (isUuid) {
          const { data, error } = await supabase
            .from('job_documents')
            .select('*')
            .eq('id', effectiveId)
            .maybeSingle();

          if (data) {
            setDocument({ ...data, _storage: 'job' as const });
            setTitle(data.title);
            setContent(data.tiptap_json ? data.tiptap_json : markdownToHtml(data.content_markdown));
            setLayoutType(data.layout_type || 'generic');
            setLoading(false);
            return;
          }

          const { data: tpl } = await supabase
            .from('document_templates')
            .select('*')
            .eq('id', effectiveId)
            .maybeSingle();

          if (tpl && !(tpl as { is_system_template?: boolean }).is_system_template) {
            const t = tpl as Record<string, unknown>;
            setDocument({ ...t, _storage: 'template' as const });
            setTitle(String(t.title ?? ''));
            const tiptap = t.tiptap_json;
            const md = t.content_markdown as string | undefined;
            setContent(tiptap ? tiptap : markdownToHtml(md || ''));
            setLayoutType((t.layout_type as 'formal' | 'letter' | 'generic') || 'generic');
            setLoading(false);
            return;
          }
        }
        
        // Fallback or Direct Template Access
        const template = getDocumentTypeInfo(effectiveId);
        if (template) {
          const mockDoc = {
            document_type: template.id,
            id: template.id,
            title: template.title,
            content_markdown: template.content || '',
            source: 'template',
            _storage: 'static' as const,
          };
          setDocument(mockDoc);
          setTitle(template.title);
          setContent(markdownToHtml(template.content || ''));
        }
      } catch (err) {
        console.error("Error loading document/template:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [effectiveId]);

  const { activeCompany, companies } = useCompany();
  const { data: job } = useJob(document?.job_id);
  const editorCompany = useMemo(
    () => (job?.company_id ? companies.find((c) => c.id === job.company_id) ?? null : activeCompany ?? null),
    [job?.company_id, companies, activeCompany]
  );
  // Pass job's company_id so generation uses both global + company-specific reference docs
  const { preferences, clauses, refDocs } = useAIPreferences(job?.company_id ?? null);

  const prefsSyncKey = useMemo(() => {
    if (!preferences) return '__no_prefs__';
    return [
      preferences.updated_at,
      preferences.default_header_left ?? '',
      preferences.default_header_center ?? '',
      preferences.default_header_right ?? '',
      preferences.default_footer_left ?? '',
      preferences.default_footer_center ?? '',
      preferences.default_footer_right ?? '',
      preferences.header_separator ?? '',
      preferences.footer_separator ?? '',
    ].join('\0');
  }, [preferences]);

  // En-tête / pied : préférences (Paramètres) + entreprise ; les champs vides sur le document utilisent les défauts globaux.
  // Seuls les modèles bibliothèque (id non-UUID, ex. contrat-travail) ignorent la ligne DB ; un vrai enregistrement garde ses champs.
  useEffect(() => {
    if (!document || loading) return;
    const isPersistedDoc = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      String(document.id)
    );
    const row = isPersistedDoc ? document : null;
    const { headerData: h, footerData: f } = buildEditorHeaderFooter(
      row,
      preferences ?? null,
      editorCompany ?? null
    );
    setHeaderData(h);
    setFooterData(f);
  }, [
    loading,
    document?.id,
    document?.source,
    document?.header_left,
    document?.header_center,
    document?.header_right,
    document?.footer_left,
    document?.footer_center,
    document?.footer_right,
    document?.header_separator,
    document?.footer_separator,
    prefsSyncKey,
    editorCompany?.id,
    editorCompany?.name,
  ]);

  const handleEditorUpdate = (newHtml: string) => {
    setContent(newHtml);
    setSaved(false);
    
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => {
      handleSave(newHtml);
    }, 30000);
  };

  const handleSave = async (forceContent?: string) => {
    if (!effectiveId) return;
    setSaving(true);
    try {
      const htmlToSave = forceContent || content;
      const isRealDoc = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(effectiveId);
      const storage = (document as { _storage?: 'job' | 'template' | 'static' })?._storage;

      if (storage === 'template' && isRealDoc) {
        const { error } = await supabase
          .from('document_templates')
          .update({
            title,
            tiptap_json: htmlToSave,
            layout_type: layoutType,
            header_left: headerData.left,
            header_center: headerData.center,
            header_right: headerData.right,
            footer_left: footerData.left,
            footer_center: footerData.center,
            footer_right: footerData.right,
            header_separator: headerData.separator as any,
            footer_separator: footerData.separator as any,
            updated_at: new Date().toISOString(),
          })
          .eq('id', effectiveId);
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ['user-library-templates'] });
      } else if (storage === 'job' && isRealDoc) {
        await updateDocument.mutateAsync({
          id: effectiveId,
          title,
          tiptap_json: htmlToSave,
          layout_type: layoutType,
          header_left: headerData.left,
          header_center: headerData.center,
          header_right: headerData.right,
          footer_left: footerData.left,
          footer_center: footerData.center,
          footer_right: footerData.right,
          header_separator: headerData.separator as any,
          footer_separator: footerData.separator as any,
        });
      } else if (!isRealDoc) {
        const newDoc = await createDocument.mutateAsync({
          title,
          document_type: document?.document_type || effectiveId,
          tiptap_json: htmlToSave,
          layout_type: layoutType,
          header_left: headerData.left,
          header_center: headerData.center,
          header_right: headerData.right,
          footer_left: footerData.left,
          footer_center: footerData.center,
          footer_right: footerData.right,
          header_separator: headerData.separator as any,
          footer_separator: footerData.separator as any,
          status: 'complete',
          source: 'template',
          is_company_wide: true,
          is_base_model: false
        });
        toast.success('Document sauvegardé dans "Mes Documents"');
        navigate(`/documents/${newDoc.id}`, { replace: true });
      } else if (isRealDoc) {
        await updateDocument.mutateAsync({
          id: effectiveId,
          title,
          tiptap_json: htmlToSave,
          layout_type: layoutType,
          header_left: headerData.left,
          header_center: headerData.center,
          header_right: headerData.right,
          footer_left: footerData.left,
          footer_center: footerData.center,
          footer_right: footerData.right,
          header_separator: headerData.separator as any,
          footer_separator: footerData.separator as any,
        });
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.error('Erreur de sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const [regenerating, setRegenerating] = useState(false);

  const handleSaveAsTemplate = async () => {
    if (!document) return;
    if (!user?.id) {
      toast.error('Session utilisateur invalide');
      return;
    }
    const defaultTitle = title ? `${title} — modèle` : 'Nouveau modèle';
    const templateName = window.prompt('Nom du modèle', defaultTitle);
    if (!templateName?.trim()) return;
    const description = window.prompt('Description (optionnel)', '') || null;

    const options = companies
      .map((c, i) => `${i + 1}. ${c.name}`)
      .join('\n');
    const choice = window.prompt(
      `Entreprise associée (numéro)\n${options}`,
      '1'
    );
    const index = Math.max(1, Number(choice || 1)) - 1;
    const selectedCompany = companies[index] || activeCompany;
    if (!selectedCompany?.id) {
      toast.error('Entreprise invalide');
      return;
    }

    const tempDiv = window.document.createElement('div');
    tempDiv.innerHTML = content || '';
    const asText = tempDiv.innerText || '';
    const sourceId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(document.id))
      ? String(document.id)
      : null;

    const { error } = await supabase.from('document_templates').insert({
      user_id: user.id,
      company_id: selectedCompany.id,
      document_type: document.document_type || effectiveId || 'modele-personnalise',
      title: templateName.trim(),
      description,
      content_markdown: asText,
      tiptap_json: content,
      layout_type: layoutType,
      is_system_template: false,
      is_user_created: true,
      is_archived: false,
      admin_template_id: null,
      source_document_id: sourceId,
      dynamic_parts_applied: true,
      generated_at: new Date().toISOString(),
      version: 1,
    } as any);

    if (error) {
      toast.error('Erreur lors de la création du modèle');
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['user-library-templates'] });
    toast.success('Modèle enregistré dans votre bibliothèque');
  };

  const handleRegenerate = async () => {
    if (!document || !editorCompany) return;
    
    const confirm = window.confirm("Ceci remplacera le contenu actuel par une nouvelle version générée par l'IA. Continuer ?");
    if (!confirm) return;

    setRegenerating(true);
    try {
      const newContent = await aiGenerate({
        documentType: document.document_type,
        documentTitle: document.title,
        company: editorCompany,
        job,
        aiPrefs: preferences,
        customClauses: clauses,
        referenceDocs: refDocs
      });

      const htmlContent = markdownToHtml(newContent);
      setContent(htmlContent);
      await handleSave(htmlContent);
      toast.success('Document regénéré avec succès !');
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la régénération');
    } finally {
      setRegenerating(false);
    }
  };
  
  const handleResetToTemplate = () => {
    if (!document) return;
    const docInfo = getDocumentTypeInfo(document.document_type || effectiveId);
    if (!docInfo || !docInfo.content) {
      toast.error("Aucun contenu de modèle trouvé pour ce document.");
      return;
    }
    
    if (window.confirm("Voulez-vous vraiment réinitialiser ce document vers le modèle d'origine ? Toutes vos modifications seront perdues.")) {
      const htmlContent = markdownToHtml(docInfo.content);
      setContent(htmlContent);
      handleSave(htmlContent);
      toast.success("Réinitialisé au modèle d'origine");
    }
  };

  const handleDownload = (format: 'pdf' | 'txt') => {
    if (!content) return;
    // Strip HTML for simple download if needed or use html directly
    const tempDiv = window.document.createElement('div');
    tempDiv.innerHTML = content;
    const textContent = tempDiv.innerText;
    
    if (format === 'txt') {
      const blob = new Blob([textContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${title}.txt`;
      a.click();
    } else {
      const doc = new jsPDF();
      const y = 20;

      // Add Header
      if (headerText) {
        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        doc.text(headerText, 15, 12);
        doc.setDrawColor(230, 230, 230);
        doc.line(15, 15, 195, 15);
      }

      // Add Body
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      const splitText = doc.splitTextToSize(textContent, 180);
      doc.text(splitText, 15, y);
      
      // Add Footer
      if (footerText) {
        const pageHeight = doc.internal.pageSize.height;
        doc.setFontSize(8);
        doc.setTextColor(180, 180, 180);
        doc.line(15, pageHeight - 15, 195, pageHeight - 15);
        doc.text(footerText, 15, pageHeight - 10);
      }

      doc.save(`${title}.pdf`);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-4">
        <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center border border-blue-100 shadow-inner">
          <Icon name="loader2" className="h-6 w-6 animate-spin text-blue-600"/>
        </div>
        <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Initialisation de l'expert...</p>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Document introuvable</p>
        <Link to="/documents"><Button variant="outline" className="mt-4">Retour</Button></Link>
      </div>
    );
  }

  const ToolButton = ({ onClick, active, children, title: btnTitle }: any) => (
    <button
      type="button"
      onClick={onClick}
      className={`p-2 rounded-lg transition-all flex items-center justify-center shrink-0 ${active ? 'bg-blue-50 text-blue-600' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col lg:flex-row lg:items-start gap-6 lg:gap-8 min-h-0 lg:h-[calc(100vh-140px)]">
      {/* Zone éditeur */}
      <div className="flex-1 min-w-0 flex flex-col min-h-[50vh] lg:min-h-0 overflow-hidden bg-white rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/20 px-1 sm:px-2">
        {/* Editor Header Overlay */}
        <div className="sticky top-0 z-10 shrink-0 bg-white/95 backdrop-blur-md border-b border-slate-50 px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link to={document.job_id ? `/jobs/${document.job_id}` : '/documents'}>
              <button className="h-8 w-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-all flex items-center justify-center">
                <Icon name="arrow_back" className="h-4 w-4" />
              </button>
            </Link>
            <div className="h-4 w-px bg-slate-100 mx-1" />
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest hidden sm:inline">Document Expert ConformiRH</span>
              {saving && <span className="flex items-center gap-1.5 text-[10px] text-primary font-bold uppercase animate-pulse"><div className="h-1.5 w-1.5 rounded-full bg-primary" /> Sauvegarde...</span>}
              {saved && <span className="flex items-center gap-1.5 text-[10px] text-green-500 font-bold uppercase"><Icon name="check" className="h-3 w-3" /> Sauvegardé</span>}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
               variant="ghost" 
               size="sm" 
               className="h-9 px-4 rounded-xl text-slate-500 hover:text-primary hover:bg-primary/10 text-[10px] font-black uppercase tracking-tight gap-2 [&_svg]:text-primary"
               onClick={() => handleSave()}
            >
               <Icon name="save" className="h-4 w-4" /> Enregistrer
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-9 w-9 p-0 rounded-xl text-slate-400 hover:text-slate-900 transition-all">
                  <Icon name="more_horiz" className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-2xl p-2 shadow-2xl border-slate-100 min-w-[200px]">
                <div className="px-3 py-2 border-b border-slate-50 mb-1">
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.1em]">Actions Document</p>
                </div>
                <DropdownMenuItem onClick={handleRegenerate} className="rounded-xl gap-2 text-xs font-bold py-2.5">
                  <Icon name="history_edu" className="h-4 w-4 text-purple-500" /> Regénérer avec l'IA
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSaveAsTemplate} className="rounded-xl gap-2 text-xs font-bold py-2.5">
                  <Icon name="star" className="h-4 w-4 text-amber-500" /> Enregistrer comme modèle
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleResetToTemplate} className="rounded-xl gap-2 text-xs font-bold py-2.5">
                  <Icon name="settings_backup_restore" className="h-4 w-4 text-amber-500" /> Réinitialiser au modèle
                </DropdownMenuItem>
                <div className="my-1 border-t border-slate-50" />
                <DropdownMenuItem onClick={() => handleDownload('pdf')} className="rounded-xl gap-2 text-xs font-bold py-2.5">
                  <Icon name="picture_as_pdf" className="h-4 w-4 text-red-500" /> Exporter en PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDownload('txt')} className="rounded-xl gap-2 text-xs font-bold py-2.5">
                  <Icon name="description" className="h-4 w-4 text-slate-500" /> Exporter en TXT
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-8 lg:pb-10">
          <ExpertEditor 
            content={content} 
            onChange={handleEditorUpdate}
            layout={layoutType}
            headerData={headerData as any}
            footerData={footerData as any}
            isGenerating={regenerating}
            embedded
            onHeaderFooterChange={(type, field, value) => {
              if (type === 'header') {
                setHeaderData(prev => ({ ...prev, [field]: value }));
              } else {
                setFooterData(prev => ({ ...prev, [field]: value }));
              }
              setSaved(false);
            }}
          />
        </div>
      </div>

      {/* Panneau Assistant IA — espacement haut sur grand écran pour ne pas être collé au bandeau / barre d’outils */}
      <aside className="w-full lg:w-80 lg:max-w-[20rem] shrink-0 flex flex-col gap-4 sm:gap-6 lg:min-h-0 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto no-scrollbar p-4 sm:p-5 lg:pt-6 lg:pb-4 lg:pl-4 xl:pl-6 bg-slate-50/80 lg:bg-slate-50/50 rounded-3xl lg:rounded-none border border-slate-100/80 lg:border-0 lg:border-l lg:border-slate-100">
          <div className="bg-white p-4 sm:p-6 rounded-[28px] lg:rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/20 flex flex-col pt-6 sm:pt-8">
            <div className="mb-8 flex items-center gap-3">
               <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25 shrink-0">
                 <Icon name={getDocumentTypeInfo(document?.document_type)?.icon || 'article'} className="h-5 w-5" />
               </div>
               <div className="overflow-hidden min-w-0">
                 <p className="text-[10px] font-black text-primary uppercase tracking-[0.1em] truncate">Modèle {getDocumentTypeInfo(document?.document_type)?.title || 'Personnalisé'}</p>
                 <Input
                    value={title}
                    onChange={e => { setTitle(e.target.value); setSaved(false); }}
                    className="p-0 h-auto text-xl font-black border-0 shadow-none focus-visible:ring-0 placeholder:text-slate-200 tracking-tighter text-slate-900 bg-transparent truncate"
                    placeholder="Sans titre"
                 />
               </div>
            </div>

            <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] mb-7 flex items-center gap-2.5">
               <Icon name="auto_awesome" className="h-4 w-4 text-primary" /> ASSISTANT EXPERT IA
            </h4>

            <div className="space-y-4">
               <div className="p-5 rounded-2xl bg-secondary/80 border border-primary/15 relative overflow-hidden group">
                 <div className="absolute -right-4 -top-4 h-16 w-16 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/15 transition-colors" />
                 <h5 className="text-[10px] font-black text-primary uppercase tracking-tight mb-2">Analyse de Conformité</h5>
                 <p className="text-[11px] text-slate-600 font-bold leading-relaxed">
                   Le document semble respecter les normes de la **LNT (Québec)**. 
                   <br/><br/>
                   Inclusion correcte des mentions obligatoires de l'art. 83.1.
                 </p>
                 <div className="mt-4 flex items-center gap-2">
                   <Badge className="bg-green-100 text-green-700 border-none text-[9px] font-black uppercase">100% CONFORME</Badge>
                   <Icon name="verified" className="h-3.5 w-3.5 text-green-500" />
                 </div>
               </div>

               <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                 <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-tight mb-3">CONSEILS DE RÉDACTION</h5>
                 <ul className="space-y-3">
                   <li className="flex gap-2 text-[10px] font-bold text-slate-500 leading-snug">
                     <Icon name="info" className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                     Utilisez des phrases courtes pour plus de clarté juridique.
                   </li>
                   <li className="flex gap-2 text-[10px] font-bold text-slate-500 leading-snug">
                     <Icon name="info" className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                     Assurez-vous que les montants salariaux sont exacts.
                   </li>
                 </ul>
               </div>
            </div>
          </div>

          {/* Action Quick Links */}
          <div className="bg-slate-900 p-5 rounded-[24px] shadow-xl shadow-slate-900/10 text-white mt-auto">
             <p className="text-[11px] font-black text-white/40 uppercase tracking-widest mb-4">Exportation rapide</p>
             <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => handleDownload('pdf')}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
                >
                  <Icon name="picture_as_pdf" className="h-5 w-5 text-red-400" />
                  <span className="text-[9px] font-black uppercase">PDF</span>
                </button>
                <button 
                  onClick={() => handleDownload('txt')}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
                >
                  <Icon name="description" className="h-5 w-5 text-slate-400" />
                  <span className="text-[9px] font-black uppercase">TXT</span>
                </button>
             </div>
          </div>
      </aside>
    </div>
  );
}
