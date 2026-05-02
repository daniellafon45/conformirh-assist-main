import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import Typography from '@tiptap/extension-typography';
import TextAlign from '@tiptap/extension-text-align';
import FontFamily from '@tiptap/extension-font-family';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import HorizontalRule from '@tiptap/extension-horizontal-rule';

import { Icon } from './ui/icon';
import { cn } from '@/lib/utils';
import { useEffect, useState, useRef, useCallback } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { toast } from 'sonner';

export interface ComplianceContextHandlers {
  onVerifyPassage: (text: string) => Promise<void>;
  onApplyPassageCorrection: (text: string) => Promise<void>;
  onAddComment?: () => void;
}

interface ExpertEditorProps {
  content: string;
  onChange?: (html: string) => void;
  readOnly?: boolean;
  layout?: 'formal' | 'letter' | 'generic';
  headerData?: { left: string; center: string; right: string; separator: string };
  footerData?: { left: string; center: string; right: string; separator: string };
  isGenerating?: boolean;
  onHeaderFooterChange?: (type: 'header' | 'footer', field: string, value: string) => void;
  /** Mode embarqué : pas de min-h-screen, hauteur contrôlée par le parent */
  embedded?: boolean;
  onEditorReady?: (editor: Editor) => void;
  complianceContextMenu?: ComplianceContextHandlers;
}

export function ExpertEditor({
  content,
  onChange,
  readOnly = false,
  layout = 'generic',
  headerData,
  footerData,
  isGenerating = false,
  onHeaderFooterChange,
  embedded = false,
  onEditorReady,
  complianceContextMenu,
}: ExpertEditorProps) {
  const [isEditingHeader, setIsEditingHeader] = useState(false);
  const [isEditingFooter, setIsEditingFooter] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const ctxRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Typography,
      TextStyle,
      FontFamily,
      Color,
      HorizontalRule,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight.configure({ multicolor: true }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'modern-table border-collapse w-full my-6 bg-white border border-slate-200',
        },
      }),
      TableRow,
      TableCell.configure({
        HTMLAttributes: {
          class: 'border border-slate-200 p-3 text-sm min-w-[100px] relative',
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          class: 'bg-slate-50 border border-slate-200 p-3 text-sm font-bold text-slate-700',
        },
      }),
      Placeholder.configure({ placeholder: 'Commencez à rédiger votre document...' }),
    ],
    content: content,
    editable: !readOnly,
    onUpdate: ({ editor: ed }) => {
      onChange?.(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-slate max-w-none focus:outline-none min-h-[800px]',
          'google-doc-font'
        ),
        'data-layout': layout,
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!readOnly);
    }
  }, [readOnly, editor]);

  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  const closeCtx = useCallback(() => setCtxMenu(null), []);

  useEffect(() => {
    if (!ctxMenu) return;
    const onDown = (e: MouseEvent) => {
      if (ctxRef.current?.contains(e.target as Node)) return;
      closeCtx();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCtx();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ctxMenu, closeCtx]);

  const runCtxAction = useCallback(
    async (fn: () => void | Promise<void>) => {
      closeCtx();
      await fn();
    },
    [closeCtx]
  );

  if (!editor) return null;

  const ToolbarButton = ({
    onMouseDown,
    active,
    icon,
    title,
  }: {
    onMouseDown: (e: React.MouseEvent) => void;
    active: boolean;
    icon: string;
    title: string;
  }) => (
    <button
      type="button"
      onMouseDown={onMouseDown}
      title={title}
      className={cn(
        'p-1.5 rounded-md transition-all flex items-center justify-center shrink-0 cursor-pointer',
        active ? 'toolbar-btn-active bg-[#E5E7EB] text-[#1A1A2E]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
      )}
    >
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );

  const handleEditorContextMenu = (e: React.MouseEvent) => {
    if (readOnly || !complianceContextMenu) return;
    e.preventDefault();
    let x = e.clientX;
    let y = e.clientY;
    const w = 280;
    const h = 360;
    if (x + w > window.innerWidth) x = window.innerWidth - w - 8;
    if (y + h > window.innerHeight) y = window.innerHeight - h - 8;
    setCtxMenu({ x, y });
  };

  const getSelectedText = () => {
    const { from, to } = editor.state.selection;
    if (from === to) return '';
    return editor.state.doc.textBetween(from, to, '\n');
  };

  const clipboardWrite = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copié dans le presse-papiers');
    } catch {
      toast.error('Copie impossible');
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col w-full bg-[#F3F4F6]',
        embedded ? 'min-h-0 h-full max-h-[calc(100vh-12rem)]' : 'min-h-screen'
      )}
    >
      {!readOnly && (
        <div className="sticky top-0 z-50 bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-sm">
          <div className="flex items-center gap-1 pr-2 border-r border-slate-100">
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().toggleBold().run();
              }}
              active={editor.isActive('bold')}
              icon="format_bold"
              title="Gras"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().toggleItalic().run();
              }}
              active={editor.isActive('italic')}
              icon="format_italic"
              title="Italique"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().toggleUnderline().run();
              }}
              active={editor.isActive('underline')}
              icon="format_underlined"
              title="Souligné"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().toggleStrike().run();
              }}
              active={editor.isActive('strike')}
              icon="strikethrough_s"
              title="Barré"
            />
          </div>

          <div className="flex items-center gap-1 px-2 border-r border-slate-100">
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().setTextAlign('left').run();
              }}
              active={editor.isActive({ textAlign: 'left' })}
              icon="format_align_left"
              title="Aligner à gauche"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().setTextAlign('center').run();
              }}
              active={editor.isActive({ textAlign: 'center' })}
              icon="format_align_center"
              title="Centrer"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().setTextAlign('right').run();
              }}
              active={editor.isActive({ textAlign: 'right' })}
              icon="format_align_right"
              title="Aligner à droite"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().setTextAlign('justify').run();
              }}
              active={editor.isActive({ textAlign: 'justify' })}
              icon="format_align_justify"
              title="Justifier"
            />
          </div>

          <div className="flex items-center gap-1 px-2 border-r border-slate-100">
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().toggleBulletList().run();
              }}
              active={editor.isActive('bulletList')}
              icon="format_list_bulleted"
              title="Liste à puces"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().toggleOrderedList().run();
              }}
              active={editor.isActive('orderedList')}
              icon="format_list_numbered"
              title="Liste numérotée"
            />
          </div>

          <div className="flex items-center gap-1 pl-2">
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
              }}
              active={false}
              icon="table_chart"
              title="Insérer un tableau"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().setHorizontalRule().run();
              }}
              active={false}
              icon="horizontal_rule"
              title="Trait de séparation"
            />
            <div className="w-px h-4 bg-slate-100 mx-1" />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().undo().run();
              }}
              active={false}
              icon="undo"
              title="Annuler"
            />
            <ToolbarButton
              onMouseDown={(e) => {
                e.preventDefault();
                editor.chain().focus().redo().run();
              }}
              active={false}
              icon="redo"
              title="Rétablir"
            />
          </div>
        </div>
      )}

      <div className={cn('flex-1 py-6 px-2 overflow-y-auto no-scrollbar', embedded && 'min-h-0')}>
        <div
          className={cn(
            'max-w-[820px] mx-auto bg-white shadow-2xl flex flex-col relative transition-transform duration-500 rounded-sm',
            embedded ? 'min-h-[640px]' : 'min-h-[1100px]'
          )}
        >
          {isGenerating && (
            <div className="absolute inset-0 z-40 bg-white/95 backdrop-blur-sm p-24 space-y-8 animate-in fade-in duration-700">
              <div className="flex flex-col items-center gap-4 mb-16">
                <Icon name="auto_awesome" className="h-10 w-10 text-blue-600 animate-pulse" />
                <p className="text-sm font-black text-blue-600 uppercase tracking-[0.2em] flex items-center gap-2">
                  ✨ Rédaction en cours{' '}
                  <span className="flex gap-1">
                    <span className="animate-bounce">.</span>
                    <span className="animate-bounce delay-100">.</span>
                    <span className="animate-bounce delay-200">.</span>
                  </span>
                </p>
              </div>
              <div className="h-3 w-1/3 bg-slate-100 rounded animate-pulse" />
              <div className="space-y-3">
                <div className="h-2 w-full bg-slate-50 rounded animate-pulse" />
                <div className="h-2 w-full bg-slate-50 rounded animate-pulse" />
                <div className="h-2 w-4/5 bg-slate-50 rounded animate-pulse" />
              </div>
            </div>
          )}

          <div
            onClick={() => !readOnly && setIsEditingHeader(true)}
            className={cn(
              'h-12 px-[72px] flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase cursor-pointer group hover:bg-slate-50/50 transition-colors',
              headerData?.separator === 'thick'
                ? 'border-b-2 border-slate-900'
                : headerData?.separator === 'thin'
                  ? 'border-b border-slate-100'
                  : ''
            )}
          >
            {isEditingHeader ? (
              <div className="flex gap-4 w-full" onClick={(e) => e.stopPropagation()}>
                <Input
                  value={headerData?.left || ''}
                  onChange={(e) => onHeaderFooterChange?.('header', 'left', e.target.value)}
                  className="h-7 text-[9px] bg-white"
                  placeholder="Gauche"
                />
                <Input
                  value={headerData?.center || ''}
                  onChange={(e) => onHeaderFooterChange?.('header', 'center', e.target.value)}
                  className="h-7 text-[9px] bg-white"
                  placeholder="Centre"
                />
                <Input
                  value={headerData?.right || ''}
                  onChange={(e) => onHeaderFooterChange?.('header', 'right', e.target.value)}
                  className="h-7 text-[9px] bg-white"
                  placeholder="Droite"
                />
                <Button size="sm" className="h-7 px-2" onClick={() => setIsEditingHeader(false)}>
                  ✓
                </Button>
              </div>
            ) : (
              <>
                <div className="w-1/3 text-left truncate">{headerData?.left}</div>
                <div className="w-1/3 text-center truncate">{headerData?.center}</div>
                <div className="w-1/3 text-right truncate">{headerData?.right}</div>
              </>
            )}
          </div>

          <div className="flex-1 px-[72px] py-[48px] relative" onContextMenu={handleEditorContextMenu}>
            <EditorContent editor={editor} />
          </div>

          {ctxMenu && complianceContextMenu && (
            <div
              ref={ctxRef}
              className="fixed z-[100] min-w-[240px] rounded-lg border border-slate-200 bg-white py-1 shadow-xl pointer-events-auto"
              style={{ left: ctxMenu.x, top: ctxMenu.y }}
              role="menu"
            >
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(async () => {
                    const t = getSelectedText();
                    if (!t) {
                      toast.info('Sélectionnez du texte');
                      return;
                    }
                    await clipboardWrite(t);
                    editor.chain().focus().deleteSelection().run();
                  })
                }
              >
                <Icon name="cut" className="h-4 w-4" /> Couper
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(async () => {
                    const t = getSelectedText();
                    if (!t) {
                      toast.info('Sélectionnez du texte');
                      return;
                    }
                    await clipboardWrite(t);
                  })
                }
              >
                <Icon name="copy" className="h-4 w-4" /> Copier
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(async () => {
                    try {
                      const t = await navigator.clipboard.readText();
                      editor.chain().focus().insertContent(t).run();
                    } catch {
                      toast.error('Coller impossible');
                    }
                  })
                }
              >
                <Icon name="content_paste" className="h-4 w-4" /> Coller
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(() => {
                    editor.chain().focus().toggleBold().run();
                  })
                }
              >
                <strong>B</strong> Gras
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(() => {
                    editor.chain().focus().toggleItalic().run();
                  })
                }
              >
                <em>I</em> Italique
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(() => {
                    editor.chain().focus().toggleUnderline().run();
                  })
                }
              >
                <span className="underline">U</span> Souligner
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(async () => {
                    const t = getSelectedText();
                    if (!t) {
                      toast.info('Sélectionnez un passage');
                      return;
                    }
                    await complianceContextMenu.onVerifyPassage(t);
                  })
                }
              >
                <Icon name="search" className="h-4 w-4" /> Vérifier la conformité de ce passage
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(async () => {
                    const t = getSelectedText();
                    if (!t) {
                      toast.info('Sélectionnez du texte à corriger');
                      return;
                    }
                    await complianceContextMenu.onApplyPassageCorrection(t);
                  })
                }
              >
                <Icon name="check_circle" className="h-4 w-4 text-green-600" /> Appliquer la correction IA sur ce passage
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  runCtxAction(() => {
                    complianceContextMenu.onAddComment?.();
                    toast.info('Commentaire : utilisez les suggestions dans le panneau de droite');
                  })
                }
              >
                <Icon name="comment" className="h-4 w-4" /> Ajouter un commentaire
              </button>
            </div>
          )}

          <div
            onClick={() => !readOnly && setIsEditingFooter(true)}
            className={cn(
              'h-12 px-[72px] flex items-center justify-between text-[10px] text-slate-300 font-bold uppercase cursor-pointer group hover:bg-slate-50/50 transition-colors',
              footerData?.separator === 'thick'
                ? 'border-t-2 border-slate-900'
                : footerData?.separator === 'thin'
                  ? 'border-t border-slate-100'
                  : ''
            )}
          >
            {isEditingFooter ? (
              <div className="flex gap-4 w-full" onClick={(e) => e.stopPropagation()}>
                <Input
                  value={footerData?.left || ''}
                  onChange={(e) => onHeaderFooterChange?.('footer', 'left', e.target.value)}
                  className="h-7 text-[9px] bg-white"
                  placeholder="Gauche"
                />
                <Input
                  value={footerData?.center || ''}
                  onChange={(e) => onHeaderFooterChange?.('footer', 'center', e.target.value)}
                  className="h-7 text-[9px] bg-white"
                  placeholder="Centre"
                />
                <Input
                  value={footerData?.right || ''}
                  onChange={(e) => onHeaderFooterChange?.('footer', 'right', e.target.value)}
                  className="h-7 text-[9px] bg-white"
                  placeholder="Droite"
                />
                <Button size="sm" className="h-7 px-2" onClick={() => setIsEditingFooter(false)}>
                  ✓
                </Button>
              </div>
            ) : (
              <>
                <div className="w-1/3 text-left truncate">{footerData?.left}</div>
                <div className="w-1/3 text-center truncate">{footerData?.center}</div>
                <div className="w-1/3 text-right truncate">{footerData?.right}</div>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .google-doc-font {
          font-family: 'Georgia', 'Times New Roman', serif;
          font-size: 11pt;
          line-height: 1.7;
          color: #1a1a1a;
        }

        .ProseMirror h1 { font-size: 16pt; font-weight: 700; color: #111827; margin-bottom: 24px; }
        .ProseMirror h2 { font-size: 13pt; font-weight: 700; text-transform: uppercase; color: #1f2937; margin-top: 28px; margin-bottom: 12px; }
        .ProseMirror p { text-align: justify; margin-bottom: 12px; }
        
        [data-layout="formal"] .ProseMirror h1:first-of-type {
          font-size: 20pt; text-align: center; text-transform: uppercase; letter-spacing: 0.1em;
          border-bottom: 2px solid #111827; padding-bottom: 16px; margin-bottom: 40px;
        }

        [data-layout="letter"] .ProseMirror { font-family: Arial, Helvetica, sans-serif; }
        [data-layout="letter"] .ProseMirror p:first-of-type { text-align: right; margin-bottom: 40px; color: #4b5563; }

        .ProseMirror table { width: 100%; border-collapse: collapse; margin: 24px 0; }
        .ProseMirror th { background: #f9fafb; border: 1px solid #e5e7eb; padding: 12px; text-align: left; font-weight: 700; }
        .ProseMirror td { border: 1px solid #e5e7eb; padding: 12px; }

        .ProseMirror blockquote {
          background: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px 24px; margin: 24px 0; border-radius: 4px; color: #92400e; font-size: 10pt;
        }
        .ProseMirror blockquote:before { content: "⚠️ NOTE DE CONFORMITÉ : "; font-weight: 900; }
      `}</style>
    </div>
  );
}
