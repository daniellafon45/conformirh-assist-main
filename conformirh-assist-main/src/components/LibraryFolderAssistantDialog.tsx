import { Icon } from '@/components/ui/icon';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { askLibraryFolderAssistant } from '@/lib/library-folder-assistant';
import { toast } from 'sonner';
import { useAIPreferences } from '@/hooks/useAIPreferences';
import { useCompany } from '@/hooks/useCompany';
import { cn } from '@/lib/utils';

export type LibraryImportRow = {
  id: string;
  title: string;
  content_markdown: string | null;
};

interface LibraryFolderAssistantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Documents importés visibles dans le dossier courant */
  documents: LibraryImportRow[];
  folderLabel: string;
  /** Sélection initiale (ex. bouton « IA » sur une carte) */
  initialDocumentId?: string | null;
}

export function LibraryFolderAssistantDialog({
  open,
  onOpenChange,
  documents,
  folderLabel,
  initialDocumentId = null,
}: LibraryFolderAssistantDialogProps) {
  const { activeCompanyId } = useCompany();
  const { preferences } = useAIPreferences(activeCompanyId);
  const [docId, setDocId] = useState<string>('');
  const [question, setQuestion] = useState(
    'Résume les points principaux de ce document et indique les éventuels sujets RH ou conformité visibles.'
  );
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAnswer('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (documents.length === 0) {
      setDocId('');
      return;
    }
    const next =
      initialDocumentId && documents.some((d) => d.id === initialDocumentId)
        ? initialDocumentId
        : documents[0].id;
    setDocId(next);
  }, [open, documents, initialDocumentId]);

  const selected = documents.find((d) => d.id === docId);

  const handleSubmit = async () => {
    if (!selected || !selected.content_markdown?.trim()) {
      toast.error('Choisissez un document importé');
      return;
    }
    if (!question.trim()) {
      toast.error('Saisissez une question');
      return;
    }
    setLoading(true);
    setAnswer('');
    try {
      const text = await askLibraryFolderAssistant(
        question.trim(),
        selected.title,
        selected.content_markdown,
        { customApiKey: preferences?.custom_api_key }
      );
      setAnswer(text);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur assistant');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-slate-100 shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg font-black">
            <Icon name="auto_awesome" className="h-5 w-5 text-primary" />
            Assistant IA — bibliothèque
          </DialogTitle>
          <DialogDescription className="text-xs font-medium text-slate-500 text-left">
            Le modèle lit le texte extrait de vos fichiers importés dans{' '}
            <span className="font-bold text-slate-700">{folderLabel}</span>. Ouvrez le document dans l’éditeur pour le
            modifier.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {documents.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              Importez d’abord un PDF ou Word avec le bouton « Importer ».
            </p>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500">Document</Label>
                <Select
                  value={docId || documents[0]?.id || ''}
                  onValueChange={(v) => {
                    setDocId(v);
                    setAnswer('');
                  }}
                >
                  <SelectTrigger className="rounded-xl h-10 text-sm font-semibold">
                    <SelectValue placeholder="Choisir…" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {documents.map((d) => (
                      <SelectItem key={d.id} value={d.id} className="text-sm">
                        {d.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase text-slate-500">Votre question</Label>
                <Textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="min-h-[88px] rounded-xl text-sm resize-y"
                  placeholder="Ex. Quelles obligations mentionne-t-on pour la formation ?"
                />
              </div>

              <Button
                type="button"
                className="w-full rounded-xl font-black gap-2"
                disabled={loading}
                onClick={() => void handleSubmit()}
              >
                {loading ? (
                  <>
                    <Icon name="loader2" className="h-4 w-4 animate-spin" />
                    Analyse…
                  </>
                ) : (
                  <>
                    <Icon name="auto_awesome" className="h-4 w-4" />
                    Interroger l’assistant
                  </>
                )}
              </Button>

              {answer && (
                <div
                  className={cn(
                    'rounded-xl border border-primary/15 bg-primary/5 p-4 text-sm text-slate-800',
                    'max-h-[240px] overflow-y-auto whitespace-pre-wrap leading-relaxed'
                  )}
                >
                  {answer}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
