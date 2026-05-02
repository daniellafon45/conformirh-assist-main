import { Icon } from '@/components/ui/icon';
import { useCompany } from '@/hooks/useCompany';
import { useDocuments } from '@/hooks/useDocuments';
import { useComplianceScore } from '@/hooks/useComplianceScore';
import { complianceItems } from '@/lib/document-types';
import {
  complianceGaugeColor,
  complianceStatusMessageFr,
  getRequiredComplianceDocTypes,
} from '@/lib/compliance-score';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Link as RouterLink } from 'react-router-dom';
import { useState, useMemo, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ExpertEditor } from '@/components/ExpertEditor';
import { extractTextFromFile } from '@/lib/file-parser';
import { convertTextToEditorHtml } from '@/lib/text-to-editor-html';
import {
  runComplianceAudit,
  applySingleCorrectionMarkdown,
  auditPassageQuick,
  applyPassageCorrectionMarkdown,
  type ComplianceAuditResult,
  type ComplianceAuditIssue,
} from '@/lib/compliance-audit';
import { marked } from 'marked';
import type { Editor } from '@tiptap/react';
import { ComplianceCorrectionModal } from '@/components/ComplianceCorrectionModal';

const severityOrder: Record<string, number> = {
  critique: 0,
  elevé: 1,
  moyen: 2,
  faible: 3,
};

const severityStyles: Record<
  string,
  { bg: string; border: string; label: string }
> = {
  critique: {
    bg: '#FEE2E2',
    border: '#E63946',
    label: 'COMMENTAIRE CRITIQUE',
  },
  elevé: { bg: '#FEF3C7', border: '#F59E0B', label: 'NIVEAU ÉLEVÉ' },
  moyen: { bg: '#FEF9C3', border: '#EAB308', label: 'NIVEAU MOYEN' },
  faible: { bg: '#F0FDF4', border: '#2A9D8F', label: 'FAIBLE IMPACT' },
};

export function CompliancePage() {
  const { activeCompany: company } = useCompany();
  const { createDocument } = useDocuments();
  const { data: compliance } = useComplianceScore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);

  const [plainTextDoc, setPlainTextDoc] = useState('');
  const [content, setContent] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<ComplianceAuditResult | null>(null);
  const [correctedDocument, setCorrectedDocument] = useState('');
  const [issueStates, setIssueStates] = useState<
    Record<string, { applied?: boolean; ignored?: boolean }>
  >({});
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [uploadFileName, setUploadFileName] = useState('');

  const hasSession = plainTextDoc.length > 0;

  const displayScore = useMemo(() => {
    if (!auditResult?.issues?.length) return auditResult?.compliance_score ?? 0;
    const issues = auditResult.issues;
    const applied = issues.filter((i) => issueStates[i.id]?.applied).length;
    const base = auditResult.compliance_score;
    const open = issues.filter((i) => !issueStates[i.id]?.applied && !issueStates[i.id]?.ignored);
    if (open.length === 0) return 100;
    const bump = applied * ((100 - base) / Math.max(issues.length, 1));
    return Math.min(100, Math.round(base + bump));
  }, [auditResult, issueStates]);

  const sortedIssues = useMemo(() => {
    if (!auditResult?.issues) return [];
    return [...auditResult.issues].sort(
      (a, b) =>
        (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9)
    );
  }, [auditResult]);

  const handleEditorChange = (html: string) => {
    setContent(html);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.type.startsWith('image/')) {
      toast.error('Formats pris en charge : PDF, DOCX ou TXT.');
      return;
    }

    setExtracting(true);
    setAuditing(false);
    setAuditError(null);
    setAuditResult(null);
    setIssueStates({});
    setCorrectedDocument('');
    setUploadFileName(file.name);

    try {
      const extractedText = await extractTextFromFile(file);
      if (!extractedText || !extractedText.trim()) {
        toast.error(
          "Impossible de lire ce document. Vérifiez que le fichier n'est pas protégé."
        );
        setExtracting(false);
        return;
      }

      const html = convertTextToEditorHtml(extractedText);
      setPlainTextDoc(extractedText);
      setContent(html);

      setExtracting(false);
      setAuditing(true);

      try {
        const result = await runComplianceAudit(extractedText);
        setAuditResult(result);
        setCorrectedDocument(result.corrected_document || '');
        toast.success('Analyse terminée');
      } catch (err) {
        console.error(err);
        setAuditError(
          err instanceof Error ? err.message : 'Erreur lors de l’analyse.'
        );
        toast.error("Erreur lors de l'analyse. Réessayez.");
      } finally {
        setAuditing(false);
      }

      try {
        setSaving(true);
        await createDocument.mutateAsync({
          job_id: null,
          title: `Audit - ${file.name.replace(/\.[^.]+$/, '')}`,
          document_type: 'audit_compliance',
          content_markdown: extractedText.slice(0, 50000),
          status: 'complete',
          source: 'existing',
          is_company_wide: true,
          is_base_model: false,
          laws_applied: [],
          needs_legal_review: true,
          tiptap_json: null,
          layout_type: 'generic',
          header_left: null,
          header_center: null,
          header_right: null,
          footer_left: null,
          footer_center: null,
          footer_right: null,
          header_separator: 'none',
          footer_separator: 'none',
        });
        toast.success("Document enregistré dans 'Mes Documents'");
      } catch (err) {
        console.error(err);
        toast.error("Erreur lors de l'enregistrement automatique");
      } finally {
        setSaving(false);
      }
    } catch (err) {
      console.error(err);
      toast.error(
        err instanceof Error ? err.message : 'Import du fichier impossible'
      );
      setExtracting(false);
      setAuditing(false);
    }
  };

  const closeSession = () => {
    setPlainTextDoc('');
    setContent('');
    setAuditResult(null);
    setCorrectedDocument('');
    setIssueStates({});
    setAuditError(null);
    editorRef.current = null;
  };

  const applyIssue = async (issue: ComplianceAuditIssue) => {
    const ed = editorRef.current;
    if (!ed) return;
    setApplyingId(issue.id);
    try {
      const current = ed.getText();
      const instruction = `${issue.correction}\n${issue.correction_text}`;
      const md = await applySingleCorrectionMarkdown(current, instruction);
      const html = (await marked.parse(md, { async: true })) as string;
      ed.commands.setContent(html);
      setContent(html);
      setIssueStates((s) => ({
        ...s,
        [issue.id]: { ...s[issue.id], applied: true },
      }));
      toast.success('✅ Correction appliquée dans le document');
    } catch (err) {
      console.error(err);
      toast.error('Impossible d’appliquer cette correction');
    } finally {
      setApplyingId(null);
    }
  };

  const ignoreIssue = (issueId: string) => {
    setIssueStates((s) => ({
      ...s,
      [issueId]: { ...s[issueId], ignored: true },
    }));
  };

  const handleApplyAllCorrections = useCallback(async () => {
    const ed = editorRef.current;
    if (!ed || !correctedDocument) return;
    const html = (await marked.parse(correctedDocument, { async: true })) as string;
    ed.commands.setContent(html);
    setContent(html);
    if (auditResult?.issues) {
      const next: Record<string, { applied?: boolean; ignored?: boolean }> = {};
      auditResult.issues.forEach((i, idx) => {
        next[i.id || `issue-${idx}`] = { applied: true };
      });
      setIssueStates(next);
    }
  }, [correctedDocument, auditResult]);

  const complianceHandlers = useMemo(
    () => ({
      onVerifyPassage: async (text: string) => {
        const id = toast.loading('Vérification du passage…');
        try {
          const r = await auditPassageQuick(text);
          toast.dismiss(id);
          toast.info(r, { duration: 10000 });
        } catch {
          toast.dismiss(id);
          toast.error('Échec de la vérification');
        }
      },
      onApplyPassageCorrection: async (selection: string) => {
        const ed = editorRef.current;
        if (!ed) return;
        const id = toast.loading('Correction du passage…');
        try {
          const full = ed.getText();
          const md = await applyPassageCorrectionMarkdown(full, selection);
          const html = (await marked.parse(md, { async: true })) as string;
          ed.commands.setContent(html);
          setContent(html);
          toast.dismiss(id);
          toast.success('Passage corrigé');
        } catch {
          toast.dismiss(id);
          toast.error('Correction impossible');
        }
      },
      onAddComment: () => {},
    }),
    []
  );

  const requiredDocTypes = getRequiredComplianceDocTypes(company ?? null);
  const completedMandatory = new Set(compliance?.completed ?? []);
  const compliancePercent = compliance?.score ?? 0;
  const neutralCompliance =
    (compliance?.totalCompleteGeneratedDocs ?? 0) === 0 && compliancePercent === 0;
  const completedMandatoryCount = compliance?.completed.length ?? 0;
  const mandatoryTotal = compliance?.total ?? requiredDocTypes.length;
  const prpChecklistItem = complianceItems.find((i) => i.id === 'prp-designe');

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-3xl font-black flex items-center gap-3 text-slate-900 tracking-tight">
          <Icon name="verified" className="h-8 w-8 text-primary drop-shadow-sm" fill />{' '}
          Vérificateur de conformité
        </h1>
        <p className="text-slate-500 text-sm mt-1.5 font-medium leading-relaxed max-w-lg">
          Analysez vos documents existants, transcrivez-les et corrigez les failles de conformité
          instantanément.
        </p>
      </div>

      <Card className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[24px] overflow-hidden">
        <CardContent className="p-8">
          {!hasSession ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 shadow-inner">
                <Icon
                  name={extracting ? 'sync' : 'upload_file'}
                  className={`h-8 w-8 text-primary ${extracting ? 'animate-spin' : ''}`}
                />
              </div>
              <h3 className="text-xl font-black text-slate-800 mb-2">
                {extracting ? 'Extraction du texte…' : 'Charger un document pour audit'}
              </h3>
              <p className="text-slate-500 text-sm mb-8 max-w-sm">
                PDF, DOCX ou TXT. Le texte est extrait puis analysé par l’IA.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                id="doc-upload"
                className="hidden"
                onChange={handleFileUpload}
                disabled={extracting}
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              />
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={extracting}
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl h-12 px-10 font-black shadow-lg shadow-primary/20 transition-all active:scale-95 gap-2"
              >
                <Icon name="add" className="h-5 w-5" /> SÉLECTIONNER UN FICHIER
              </Button>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between border-b border-primary/10 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Icon name="description" className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight truncate">
                      {uploadFileName || 'Document'}
                    </h3>
                    {saving && (
                      <p className="text-[10px] text-muted-foreground">Enregistrement…</p>
                    )}
                  </div>
                </div>
                <Button variant="ghost" onClick={closeSession} className="text-slate-400 font-bold hover:text-red-500 shrink-0">
                  FERMER L'AUDIT
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start min-h-[min(720px,80vh)]">
                <div className="lg:col-span-3 flex flex-col min-h-0 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                  <ExpertEditor
                    content={content}
                    onChange={handleEditorChange}
                    embedded
                    isGenerating={extracting}
                    onEditorReady={(ed) => {
                      editorRef.current = ed;
                    }}
                    complianceContextMenu={complianceHandlers}
                  />
                </div>

                <div className="lg:col-span-2 flex flex-col gap-4 min-h-0">
                  <div className="sticky top-4 space-y-4 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1 custom-scrollbar">
                    {auditing && (
                      <div className="p-6 bg-white rounded-2xl border border-slate-200 flex items-center gap-3">
                        <Icon name="sync" className="h-6 w-6 animate-spin text-primary" />
                        <p className="text-sm font-bold text-slate-700">Analyse de conformité en cours…</p>
                      </div>
                    )}

                    {auditError && !auditing && (
                      <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800">
                        {auditError}
                      </div>
                    )}

                    {auditResult && !auditing && (
                      <>
                        <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                            Score de conformité
                          </p>
                          <div
                            className={cn(
                              'text-5xl font-black tracking-tighter',
                              displayScore < 50
                                ? 'text-red-600'
                                : displayScore < 76
                                  ? 'text-amber-600'
                                  : 'text-green-600'
                            )}
                          >
                            {displayScore}%
                          </div>
                          <Progress value={displayScore} className="h-2 mt-3 bg-slate-100" />
                          <p className="text-[11px] text-muted-foreground mt-2">
                            {auditResult.document_type} · {auditResult.jurisdiction_detected === 'federal_ca' ? 'Fédéral' : 'Québec'}
                          </p>
                        </div>

                        <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                            Lois détectées / manquantes
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {(auditResult.laws_detected || []).map((law) => (
                              <Badge
                                key={law}
                                className="bg-green-50 text-green-800 border-green-100 text-[10px] font-bold"
                              >
                                ✓ {law}
                              </Badge>
                            ))}
                            {(auditResult.laws_missing || []).map((law) => (
                              <Badge
                                key={law}
                                variant="outline"
                                className="bg-red-50 text-red-800 border-red-100 text-[10px] font-bold"
                              >
                                ✗ {law}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
                          <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.22em] flex items-center gap-2">
                            <Icon name="security" className="h-4 w-4 text-primary" />
                            RÉSULTATS DE L'AUDIT IA
                          </h4>
                          <div className="space-y-4">
                            {sortedIssues.map((issue, idx) => {
                              const issueKey = issue.id || `issue-${idx}`;
                              const st = severityStyles[issue.severity] || severityStyles.moyen;
                              const state = issueStates[issueKey] || {};
                              return (
                                <div
                                  key={issueKey}
                                  data-issue-id={issueKey}
                                  className={cn(
                                    'group relative rounded-xl border-l-4 pl-4 pr-3 py-3 shadow-sm transition-all',
                                    state.ignored && 'opacity-50'
                                  )}
                                  style={{
                                    backgroundColor: st.bg,
                                    borderLeftColor: st.border,
                                  }}
                                >
                                  <div className="flex items-start justify-between gap-2 mb-1">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-700">
                                      {st.label}
                                    </span>
                                    {state.applied && (
                                      <Badge className="bg-green-600 text-white text-[9px] shrink-0">Appliqué</Badge>
                                    )}
                                    {state.ignored && (
                                      <Badge variant="secondary" className="text-[9px] shrink-0">
                                        Ignoré
                                      </Badge>
                                    )}
                                  </div>
                                  <p
                                    className={cn(
                                      'text-sm font-bold text-slate-900 mb-1',
                                      state.ignored && 'line-through'
                                    )}
                                  >
                                    {issue.title}
                                  </p>
                                  <p className="text-xs text-slate-700 mb-2">{issue.description}</p>
                                  <p className="text-[10px] font-bold text-slate-500 mb-1">
                                    {issue.law_reference}
                                  </p>
                                  <div className="bg-white/70 rounded-lg p-2 border border-slate-100/80 mb-3">
                                    <p className="text-[9px] font-black text-primary uppercase mb-1">
                                      Correction IA recommandée
                                    </p>
                                    <p className="text-[11px] text-slate-600 italic">{issue.correction}</p>
                                    {issue.correction_text && (
                                      <p className="text-[11px] text-slate-800 mt-1">{issue.correction_text}</p>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/5">
                                    <span className="text-[9px] text-slate-500 font-bold uppercase">
                                      Audit {new Date().toLocaleDateString('fr-CA', { month: 'short', year: 'numeric' })}
                                    </span>
                                    <div className="flex gap-2">
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="default"
                                        className="h-8 text-[10px] font-black uppercase"
                                        disabled={!!state.applied || !!state.ignored || applyingId === issueKey}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => void applyIssue({ ...issue, id: issueKey })}
                                      >
                                        {applyingId === issueKey ? '…' : 'APPLIQUER'}
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-8 text-[10px] font-black uppercase"
                                        disabled={!!state.applied || !!state.ignored}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => ignoreIssue(issueKey)}
                                      >
                                        IGNORER
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={auditing || !correctedDocument?.trim()}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setCorrectionModalOpen(true)}
                            className={cn(
                              'voir-correction-btn flex w-full items-center justify-center gap-2 rounded-lg font-semibold text-white transition-colors',
                              'min-h-[48px] cursor-pointer relative z-10',
                              'bg-[#1A1A2E] hover:bg-[#2d2d4e] pointer-events-auto',
                              (auditing || !correctedDocument?.trim()) && 'opacity-50 cursor-not-allowed'
                            )}
                          >
                            <Icon name="visibility" className="h-5 w-5" />
                            VOIR PROPOSITION DE CORRECTION
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ComplianceCorrectionModal
        open={correctionModalOpen}
        onOpenChange={setCorrectionModalOpen}
        originalPlainText={plainTextDoc}
        correctedMarkdown={correctedDocument}
        onApplyAll={handleApplyAllCorrections}
        company={company ?? undefined}
      />

      <div className="space-y-6 pt-8 border-t border-slate-100">
        <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] px-1 flex items-center gap-2">
          <Icon name="list_alt" className="h-4 w-4" /> Vos obligations légales en cours
        </h2>

        <Card className="border shadow-sm overflow-hidden rounded-[24px]">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Score de conformité global
                </p>
                <div className="flex items-end gap-2 mt-1 flex-wrap">
                  <p
                    className="text-5xl font-black tracking-tighter tabular-nums"
                    style={{ color: neutralCompliance ? '#6B7280' : '#0f172a' }}
                  >
                    {compliancePercent}%
                  </p>
                  {compliancePercent === 100 && !neutralCompliance && (
                    <p className="text-sm font-black text-emerald-600 mb-1.5 uppercase tracking-wide">
                      CONFORME
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${compliancePercent}%`,
                  backgroundColor: complianceGaugeColor(compliancePercent, neutralCompliance),
                }}
              />
            </div>
            <p
              className="text-xs text-slate-600 mt-3 font-medium leading-relaxed"
              style={{ color: neutralCompliance ? '#6B7280' : undefined }}
            >
              {complianceStatusMessageFr(compliancePercent, neutralCompliance)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-3 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Icon name="insert_chart" className="h-3.5 w-3.5 text-primary" />{' '}
              {completedMandatoryCount} / {mandatoryTotal} documents obligatoires générés (complets) pour{' '}
              {company?.name}
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-3">
          {requiredDocTypes.map((typeId) => {
            const item = complianceItems.find((i) => i.id === typeId);
            if (!item) return null;
            const status = completedMandatory.has(typeId)
              ? 'done'
              : item.required
                ? 'critical'
                : 'missing';
            return (
              <div
                key={typeId}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                  status === 'critical'
                    ? 'bg-[#FF3B30]/[0.02] border-[#FF3B30]/10'
                    : status === 'missing'
                      ? 'bg-amber-50/10 border-amber-100'
                      : 'bg-[#34C759]/[0.02] border-[#34C759]/10'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-sm ${
                      status === 'done'
                        ? 'bg-green-100 text-green-700'
                        : status === 'critical'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    <Icon
                      name={status === 'done' ? 'check_circle' : status === 'critical' ? 'error' : 'warning'}
                      className="h-6 w-6"
                      fill
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-slate-800 tracking-tight">{item.label}</span>
                      {item.required && status !== 'done' && (
                        <Badge className="bg-red-50 text-red-600 border-red-100 shadow-none text-[9px] font-black pointer-events-none uppercase">
                          OBLIGATOIRE
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-400 mt-0.5">
                      {item.law} <span className="mx-1.5 text-slate-300">|</span> {item.requiredFor}
                    </p>
                  </div>
                </div>
                {status !== 'done' && (
                  <RouterLink to="/jobs/nouveau">
                    <Button
                      size="sm"
                      className="bg-slate-900 hover:bg-blue-600 text-white text-[10px] font-black h-9 rounded-xl gap-2 shadow-md hover:shadow-blue-200 transition-all uppercase tracking-wider px-4"
                    >
                      Générer <Icon name="arrow_forward" className="h-3 w-3" />
                    </Button>
                  </RouterLink>
                )}
                {status === 'done' && (
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-[#34C759] font-black uppercase tracking-widest flex items-center gap-1">
                      En règle <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          {prpChecklistItem && (
            <div
              className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                company?.prp_responsible_name
                  ? 'bg-[#34C759]/[0.02] border-[#34C759]/10'
                  : 'bg-[#FF3B30]/[0.02] border-[#FF3B30]/10'
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-sm ${
                    company?.prp_responsible_name
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  <Icon
                    name={company?.prp_responsible_name ? 'check_circle' : 'error'}
                    className="h-6 w-6"
                    fill
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-slate-800 tracking-tight">
                      {prpChecklistItem.label}
                    </span>
                    {!company?.prp_responsible_name && (
                      <Badge className="bg-red-50 text-red-600 border-red-100 shadow-none text-[9px] font-black pointer-events-none uppercase">
                        PROFIL
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-slate-400 mt-0.5">
                    {prpChecklistItem.law} <span className="mx-1.5 text-slate-300">|</span>{' '}
                    {prpChecklistItem.requiredFor}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1 font-medium">
                    Non inclus dans le % — à compléter dans le profil entreprise.
                  </p>
                </div>
              </div>
              {!company?.prp_responsible_name && (
                <RouterLink to="/entreprise">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[10px] font-black h-9 rounded-xl border-slate-200 uppercase tracking-wider px-4"
                  >
                    CONFIGURER
                  </Button>
                </RouterLink>
              )}
              {company?.prp_responsible_name && (
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-[#34C759] font-black uppercase tracking-widest flex items-center gap-1">
                    En règle <Icon name="check" className="h-3.5 w-3.5" />
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .voir-correction-btn { pointer-events: auto !important; }
      `}</style>
    </div>
  );
}
