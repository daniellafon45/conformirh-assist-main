import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { marked } from 'marked';
import { jsPDF } from 'jspdf';
import { Icon } from '@/components/ui/icon';
import { markdownToTipTap } from '@/lib/admin-generator';
import { generateDOCX } from '@/lib/docx-export';
import { resolveHeaderFooter } from '@/lib/resolve-header-footer';
import type { Company } from '@/types/database';
import { toast } from 'sonner';

interface ComplianceCorrectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  originalPlainText: string;
  correctedMarkdown: string;
  onApplyAll: () => void;
  company: Company | null | undefined;
}

function stripTags(html: string): string {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d.innerText || '';
}

function simpleLineDiff(original: string, corrected: string): { o: string; c: string }[] {
  const oLines = original.split('\n');
  const cLines = corrected.split('\n');
  const max = Math.max(oLines.length, cLines.length);
  const rows: { o: string; c: string }[] = [];
  for (let i = 0; i < max; i++) {
    rows.push({
      o: oLines[i] ?? '',
      c: cLines[i] ?? '',
    });
  }
  return rows;
}

export function ComplianceCorrectionModal({
  open,
  onOpenChange,
  originalPlainText,
  correctedMarkdown,
  onApplyAll,
  company,
}: ComplianceCorrectionModalProps) {
  const [tab, setTab] = useState<'final' | 'diff'>('final');
  const [renderedHtml, setRenderedHtml] = useState('');

  useEffect(() => {
    if (!open || !correctedMarkdown) {
      setRenderedHtml('');
      return;
    }
    void (async () => {
      const h = await marked.parse(correctedMarkdown, { async: true });
      setRenderedHtml(h as string);
    })();
  }, [open, correctedMarkdown]);

  const handlePdf = async () => {
    try {
      const html = await marked.parse(correctedMarkdown, { async: true });
      const text = stripTags(html as string);
      const doc = new jsPDF();
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(text, 180);
      let y = 20;
      const lh = 6;
      for (const line of lines) {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(line, 15, y);
        y += lh;
      }
      doc.save('document-corrige-conformirh.pdf');
      toast.success('PDF téléchargé');
    } catch {
      toast.error('Échec export PDF');
    }
  };

  const handleDocx = async () => {
    try {
      const tiptap = markdownToTipTap(correctedMarkdown);
      const resolved = resolveHeaderFooter({}, null, company as Company, null);
      const buf = await generateDOCX(
        tiptap as Parameters<typeof generateDOCX>[0],
        resolved,
        { name: company?.name || 'Entreprise', logo_url: company?.logo_url },
        { primary: '#1A1A2E', secondary: '#457B9D', source: 'default' }
      );
      const blob = new Blob([buf], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'document-corrige-conformirh.docx';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Word téléchargé');
    } catch {
      toast.error('Échec export Word');
    }
  };

  const diffRows = simpleLineDiff(originalPlainText, correctedMarkdown.replace(/#{1,3}\s/g, '').replace(/\*\*/g, ''));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2 border-b shrink-0">
          <DialogTitle>Proposition de correction IA</DialogTitle>
          <DialogDescription>
            Voici le document corrigé avec toutes les non-conformités résolues
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'final' | 'diff')} className="flex-1 flex flex-col min-h-0">
          <TabsList className="mx-6 mt-2 w-auto justify-start">
            <TabsTrigger value="final">Voir le document final</TabsTrigger>
            <TabsTrigger value="diff">Voir les modifications</TabsTrigger>
          </TabsList>

          <TabsContent value="final" className="flex-1 min-h-0 mt-0 px-6 pb-4 data-[state=active]:flex data-[state=active]:flex-col">
            <div
              className="flex-1 min-h-[320px] max-h-[50vh] overflow-y-auto rounded-lg border bg-white p-4 prose prose-sm max-w-none text-sm"
              dangerouslySetInnerHTML={{ __html: renderedHtml || '<p>…</p>' }}
            />
          </TabsContent>

          <TabsContent value="diff" className="flex-1 min-h-0 mt-0 px-6 pb-4 data-[state=active]:flex data-[state=active]:flex-col">
            <div className="grid grid-cols-2 gap-2 flex-1 min-h-[320px] max-h-[50vh] overflow-hidden text-xs font-mono">
              <div className="border rounded-lg overflow-y-auto p-2 bg-red-50/30">
                <p className="font-black text-red-800 mb-2 uppercase tracking-tight">Avant</p>
                {diffRows.map((row, i) => (
                  <div
                    key={i}
                    className={row.o !== row.c ? 'bg-red-100/80 line-through text-red-900' : 'text-slate-600'}
                  >
                    {row.o || ' '}
                  </div>
                ))}
              </div>
              <div className="border rounded-lg overflow-y-auto p-2 bg-green-50/30">
                <p className="font-black text-green-800 mb-2 uppercase tracking-tight">Après</p>
                {diffRows.map((row, i) => (
                  <div
                    key={i}
                    className={row.o !== row.c ? 'bg-green-100 text-green-900 font-medium' : 'text-slate-600'}
                  >
                    {row.c || ' '}
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap gap-2 p-6 pt-2 border-t bg-slate-50 shrink-0">
          <Button
            type="button"
            className="bg-[#1A1A2E] hover:bg-[#2d2d4e] text-white"
            onClick={() => {
              onApplyAll();
              onOpenChange(false);
              toast.success('Corrections appliquées dans l’éditeur');
            }}
          >
            Appliquer toutes les corrections
          </Button>
          <Button type="button" variant="outline" onClick={() => void handlePdf()}>
            <Icon name="picture_as_pdf" className="h-4 w-4 mr-1" /> Télécharger en PDF
          </Button>
          <Button type="button" variant="outline" onClick={() => void handleDocx()}>
            <Icon name="description" className="h-4 w-4 mr-1" /> Télécharger en DOCX
          </Button>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
