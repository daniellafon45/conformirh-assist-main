import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  ChevronUp, ChevronDown, Bold, Italic, Strikethrough, List, ListOrdered, Eraser,
  Upload, FileText, X, Star, Save, Trash2, FolderOpen,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";

// ─── Types ─────────────────────────────────
export interface KnowledgeDocument {
  fileName: string;
  nature: string;
  relevantExtracts: string;
  integrationInstructions: string;
}

export interface KnowledgeBaseData {
  instructions: string;
  documents: KnowledgeDocument[];
}

export interface SavedContext {
  id: string;
  name: string;
  instructions: string;
  documents: KnowledgeDocument[];
  usageCount: number;
  lastUsed: string;
}

// ─── Suggestion chips by document type ─────
const COMMON_SUGGESTIONS = [
  "+ Ton formel et sobre",
  "+ Ton chaleureux et humain",
  "+ Inclure une clause de confidentialité renforcée",
  "+ Éviter tout jargon juridique complexe",
  "+ Langue simple et accessible",
  "+ Version bilingue FR/EN",
];

const SUGGESTIONS_BY_TYPE: Record<string, string[]> = {
  "contrat-cdi": [
    "+ Période de probation avec évaluation à mi-parcours",
    "+ Clause de non-concurrence",
    "+ Clause de non-sollicitation",
    "+ Avantages sociaux détaillés",
    "+ Télétravail hybride inclus",
    "+ Horaire flexible mentionné",
  ],
  "contrat-cdd": [
    "+ Période de probation avec évaluation à mi-parcours",
    "+ Clause de non-concurrence",
    "+ Clause de non-sollicitation",
    "+ Avantages sociaux détaillés",
    "+ Télétravail hybride inclus",
    "+ Horaire flexible mentionné",
  ],
  "avis-disciplinaire": [
    "+ Ton neutre et strictement factuel",
    "+ Gradation des sanctions déjà appliquées",
    "+ Dernière chance avant congédiement",
    "+ Problème de comportement récurrent",
    "+ Incident isolé — première occurrence",
  ],
  "politique": [
    "+ Style manuel de l'employé",
    "+ Inclure procédure d'escalade",
    "+ Applicable à tous les sites",
    "+ Révision annuelle obligatoire",
  ],
  "evaluation-performance": [
    "+ Employé en amélioration depuis dernier avis",
    "+ Potentiel de promotion identifié",
    "+ Risque de départ si rien ne change",
    "+ Contexte difficile (maladie, famille)",
  ],
  "plan-amelioration": [
    "+ Employé en amélioration depuis dernier avis",
    "+ Potentiel de promotion identifié",
    "+ Risque de départ si rien ne change",
    "+ Contexte difficile (maladie, famille)",
  ],
};

// ─── Local storage helpers ─────────────────
const CONTEXTS_KEY = "knowledge_base_contexts";

function loadSavedContexts(): SavedContext[] {
  try {
    return JSON.parse(localStorage.getItem(CONTEXTS_KEY) || "[]");
  } catch { return []; }
}

function saveSavedContexts(contexts: SavedContext[]) {
  localStorage.setItem(CONTEXTS_KEY, JSON.stringify(contexts));
}

// ─── Component ─────────────────────────────
interface KnowledgeBaseProps {
  documentType: string;
  value: KnowledgeBaseData;
  onChange: (data: KnowledgeBaseData) => void;
}

const MAX_INSTRUCTIONS = 2000;
const MAX_DOCS = 5;

const KnowledgeBase = ({ documentType, value, onChange }: KnowledgeBaseProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [savedContexts, setSavedContexts] = useState<SavedContext[]>(loadSavedContexts);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveContextName, setSaveContextName] = useState("");
  const [activeContextId, setActiveContextId] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync editor with value
  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML && value.instructions) {
      editorRef.current.innerHTML = value.instructions;
    }
  }, []);

  const handleEditorInput = useCallback(() => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      const text = editorRef.current.innerText || "";
      onChange({ ...value, instructions: text.trim() ? html : "" });
    }
  }, [value, onChange]);

  const execCmd = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    handleEditorInput();
  };

  const clearEditor = () => {
    if (editorRef.current) {
      editorRef.current.innerHTML = "";
      onChange({ ...value, instructions: "" });
    }
  };

  const insertSuggestion = (text: string) => {
    const clean = text.replace(/^\+\s*/, "");
    if (editorRef.current) {
      const current = editorRef.current.innerText.trim();
      const bullet = current ? `<br>• ${clean}` : `• ${clean}`;
      editorRef.current.innerHTML += bullet;
      handleEditorInput();
    }
  };

  const charCount = (editorRef.current?.innerText || "").length;

  // ─── Document upload ───────────────────
  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (value.documents.length + files.length > MAX_DOCS) return;

    const newDocs: KnowledgeDocument[] = files.map((f) => ({
      fileName: f.name,
      nature: detectDocNature(f.name),
      relevantExtracts: "",
      integrationInstructions: `Utiliser comme document de référence pour aligner le style et le contenu.`,
    }));

    onChange({ ...value, documents: [...value.documents, ...newDocs] });
    e.target.value = "";
  };

  const removeDoc = (idx: number) => {
    onChange({ ...value, documents: value.documents.filter((_, i) => i !== idx) });
  };

  // ─── Saved contexts ───────────────────
  const saveCurrentContext = () => {
    if (!saveContextName.trim()) return;
    const newCtx: SavedContext = {
      id: crypto.randomUUID(),
      name: saveContextName.trim(),
      instructions: value.instructions,
      documents: value.documents,
      usageCount: 0,
      lastUsed: new Date().toISOString(),
    };
    const updated = [...savedContexts, newCtx].slice(-10);
    setSavedContexts(updated);
    saveSavedContexts(updated);
    setActiveContextId(newCtx.id);
    setSaveDialogOpen(false);
    setSaveContextName("");
  };

  const loadContext = (ctx: SavedContext) => {
    onChange({ instructions: ctx.instructions, documents: ctx.documents });
    if (editorRef.current) editorRef.current.innerHTML = ctx.instructions;
    setActiveContextId(ctx.id);
    // Update usage
    const updated = savedContexts.map((c) =>
      c.id === ctx.id ? { ...c, usageCount: c.usageCount + 1, lastUsed: new Date().toISOString() } : c
    );
    setSavedContexts(updated);
    saveSavedContexts(updated);
  };

  const deleteContext = (id: string) => {
    const updated = savedContexts.filter((c) => c.id !== id);
    setSavedContexts(updated);
    saveSavedContexts(updated);
    if (activeContextId === id) setActiveContextId(null);
  };

  const suggestions = [...COMMON_SUGGESTIONS, ...(SUGGESTIONS_BY_TYPE[documentType] || [])];

  const hasContent = value.instructions || value.documents.length > 0;

  return (
    <div>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="w-full flex items-center gap-2 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/30 px-4 py-3 text-left hover:bg-muted/50 transition-colors"
          >
            <span className="material-icons-outlined text-primary shrink-0" style={{ fontSize: '20px' }}>description</span>
            <div className="flex-1 min-w-0">
              <span className="text-sm font-semibold text-foreground">Base de connaissances</span>
              {!isOpen && (
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                  {hasContent
                    ? `${value.instructions ? "Instructions" : ""}${value.instructions && value.documents.length > 0 ? " • " : ""}${value.documents.length > 0 ? `${value.documents.length} document${value.documents.length > 1 ? "s" : ""}` : ""}`
                    : "Donnez au moteur des instructions et contexte supplémentaires pour personnaliser la rédaction."}
                </p>
              )}
            </div>
            {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent className="mt-3 space-y-4">
          {/* ─── ZONE 1: Instructions ─── */}
          <div>
            <Label className="text-xs font-semibold text-foreground mb-1.5 block">Instructions personnalisées</Label>
            {/* Mini toolbar */}
            <div className="flex items-center gap-0.5 mb-1 border rounded-t-md bg-muted/30 px-1 py-0.5">
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => execCmd("bold")}><Bold className="h-3.5 w-3.5" /></Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => execCmd("italic")}><Italic className="h-3.5 w-3.5" /></Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => execCmd("strikeThrough")}><Strikethrough className="h-3.5 w-3.5" /></Button>
              <div className="w-px h-4 bg-border mx-0.5" />
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => execCmd("insertUnorderedList")}><List className="h-3.5 w-3.5" /></Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => execCmd("insertOrderedList")}><ListOrdered className="h-3.5 w-3.5" /></Button>
              <div className="w-px h-4 bg-border mx-0.5" />
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={clearEditor}><Eraser className="h-3.5 w-3.5" /></Button>
            </div>

            {/* Editor */}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleEditorInput}
              data-placeholder="Écrivez ici toutes les instructions, précisions ou contextes supplémentaires que le moteur devra prendre en compte lors de la rédaction.&#10;&#10;Exemples :&#10;- Ton souhaité : formel / chaleureux / direct&#10;- Clauses spéciales à inclure ou exclure&#10;- Historique pertinent de l'employé&#10;- Terminologie spécifique à utiliser"
              className="min-h-[100px] max-h-[200px] overflow-y-auto w-full rounded-b-md border border-t-0 border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:whitespace-pre-line"
            />

            {/* Char counter */}
            <div className="flex justify-end mt-1">
              <span className={`text-[10px] ${charCount > MAX_INSTRUCTIONS ? "text-orange-500 font-medium" : "text-muted-foreground"}`}>
                {charCount} / {MAX_INSTRUCTIONS} caractères
                {charCount > MAX_INSTRUCTIONS && " — Le moteur traite mieux les instructions concises."}
              </span>
            </div>

            {/* Suggestion chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => insertSuggestion(s)}
                  className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-[11px] text-primary hover:bg-primary/10 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* ─── ZONE 2: Reference documents ─── */}
          <div>
            <Label className="text-xs font-semibold text-foreground mb-1.5 block">Documents de référence</Label>
            <p className="text-[11px] text-muted-foreground mb-2">
              Différent des pièces jointes : ces documents définissent le contexte de l'entreprise (valeurs, politiques, conventions collectives…).
            </p>

            {value.documents.length > 0 && (
              <div className="space-y-2 mb-3">
                {value.documents.map((doc, i) => (
                  <div key={i} className="rounded-md border bg-muted/20 p-3">
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{doc.fileName}</p>
                        <p className="text-[11px] text-muted-foreground">Nature : {doc.nature}</p>
                      </div>
                      <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => removeDoc(i)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {value.documents.length < MAX_DOCS && (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-muted-foreground/20 rounded-lg p-4 text-center cursor-pointer hover:border-primary/30 hover:bg-primary/5 transition-colors"
              >
                <Upload className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">
                  Manuel, convention collective, valeurs d'entreprise, guide de style…
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">PDF, DOCX, TXT, XLSX — Max 20MB — {MAX_DOCS - value.documents.length} restant{MAX_DOCS - value.documents.length > 1 ? "s" : ""}</p>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.doc,.txt,.xlsx,.xls" multiple className="hidden" onChange={handleDocUpload} />
          </div>

          {/* ─── ZONE 3: Saved contexts ─── */}
          <div>
            <Label className="text-xs font-semibold text-foreground mb-1.5 block">Contextes sauvegardés</Label>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mb-2 w-full"
              disabled={!hasContent}
              onClick={() => setSaveDialogOpen(true)}
            >
              <Save className="h-3.5 w-3.5 mr-1" /> Sauvegarder le contexte actuel
            </Button>

            {savedContexts.length > 0 && (
              <div className="space-y-1.5">
                {savedContexts.map((ctx) => (
                  <div key={ctx.id} className={`flex items-center gap-2 rounded-md border px-3 py-2 ${activeContextId === ctx.id ? "border-primary bg-primary/5" : "bg-muted/20"}`}>
                    {activeContextId === ctx.id ? <Star className="h-3.5 w-3.5 text-primary shrink-0" /> : <FolderOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{ctx.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {ctx.instructions ? "Instructions" : ""}{ctx.instructions && ctx.documents.length > 0 ? " + " : ""}{ctx.documents.length > 0 ? `${ctx.documents.length} doc${ctx.documents.length > 1 ? "s" : ""}` : ""}
                        {ctx.usageCount > 0 && ` • Utilisé ${ctx.usageCount}x`}
                      </p>
                    </div>
                    <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px] px-2" onClick={() => loadContext(ctx)}>Charger</Button>
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteContext(ctx.id)}>
                      <Trash2 className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Save dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-base">Sauvegarder le contexte</DialogTitle>
          </DialogHeader>
          <div>
            <Label htmlFor="ctx-name" className="text-sm">Nom du contexte</Label>
            <Input
              id="ctx-name"
              value={saveContextName}
              onChange={(e) => setSaveContextName(e.target.value)}
              placeholder="Ex: Standard RH"
              className="mt-1"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSaveDialogOpen(false)}>Annuler</Button>
            <Button type="button" onClick={saveCurrentContext} disabled={!saveContextName.trim()}>Sauvegarder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ─── Helpers ───────────────────────────────
function detectDocNature(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.includes("manuel") || lower.includes("guide") || lower.includes("handbook")) return "Manuel de l'employé";
  if (lower.includes("convention") || lower.includes("collective")) return "Convention collective";
  if (lower.includes("valeur") || lower.includes("culture") || lower.includes("mission")) return "Valeurs d'entreprise";
  if (lower.includes("style") || lower.includes("charte") || lower.includes("rédaction")) return "Guide de style";
  if (lower.includes("jurisprudence") || lower.includes("tat") || lower.includes("décision")) return "Jurisprudence";
  if (lower.includes("politique") || lower.includes("policy")) return "Politique interne";
  return "Document de référence";
}

export default KnowledgeBase;
