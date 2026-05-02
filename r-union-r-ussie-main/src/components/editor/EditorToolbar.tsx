import { type Editor } from "@tiptap/react";
import { useCallback, useState, useRef } from "react";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Undo, Redo, Table as TableIcon, Image as ImageIcon,
  Link as LinkIcon, Highlighter, Type, Minus as MinusIcon,
  Subscript as SubIcon, Superscript as SupIcon,
  Palette, Plus, Minus, Trash2, CheckSquare, PaintBucket,
  Columns, Rows, Search, Pilcrow, SeparatorHorizontal,
  ChevronDown, Eraser, IndentIncrease, IndentDecrease,
  TableCellsMerge, ToggleLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuSub,
  DropdownMenuSubTrigger, DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

// ─── Constants ───────────────────────────────────────────
const FONTS = [
  "Calibri", "Arial", "Times New Roman", "Georgia",
  "Garamond", "Helvetica", "Courier New",
];
const FONT_SIZES = ["8","9","10","11","12","14","16","18","20","24","28","32","36"];
const COLORS = [
  "#000000","#434343","#666666","#999999","#cccccc",
  "#ef4444","#f97316","#eab308","#22c55e","#3b82f6",
  "#8b5cf6","#ec4899","#0ea5e9","#14b8a6","#a855f7",
];
const HIGHLIGHT_COLORS = [
  "#fef08a","#bbf7d0","#bfdbfe","#fecaca","#e9d5ff",
  "#fed7aa","#d1fae5","#dbeafe","#fce7f3","#f3e8ff",
];
const CELL_BG_COLORS = [
  { label: "Aucun", color: null },
  { label: "Gris clair", color: "#f3f4f6" },
  { label: "Gris", color: "#e5e7eb" },
  { label: "Rouge clair", color: "#fee2e2" },
  { label: "Orange clair", color: "#ffedd5" },
  { label: "Jaune clair", color: "#fef9c3" },
  { label: "Vert clair", color: "#dcfce7" },
  { label: "Bleu clair", color: "#dbeafe" },
  { label: "Violet clair", color: "#ede9fe" },
  { label: "Rose clair", color: "#fce7f3" },
];

const PARAGRAPH_STYLES = [
  { value: "paragraph", label: "Corps de texte" },
  { value: "heading1", label: "Titre 1" },
  { value: "heading2", label: "Titre 2" },
  { value: "heading3", label: "Titre 3" },
  { value: "blockquote", label: "Citation" },
  { value: "codeBlock", label: "Code" },
];

const LINE_HEIGHTS = ["1", "1.15", "1.5", "2"];

const VARIABLES = [
  "{{NOM_ENTREPRISE}}", "{{DATE}}", "{{PAGE}}",
  "{{ADRESSE}}", "{{TELEPHONE}}", "{{EMAIL}}",
  "{{SITE_WEB}}", "{{NOM_EMPLOYE}}", "{{POSTE}}",
];

// ─── Sub-components ──────────────────────────────────────
const Btn = ({ onClick, active, children, title, disabled }: {
  onClick: () => void; active?: boolean; children: React.ReactNode; title: string; disabled?: boolean;
}) => (
  <Button
    type="button" variant="ghost" size="icon" onClick={onClick} title={title} disabled={disabled}
    className={`h-7 w-7 ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
  >
    {children}
  </Button>
);

const Sep = () => <Separator orientation="vertical" className="h-5 mx-0.5" />;

// ─── Color Picker Grid ──────────────────────────────────
const ColorGrid = ({ colors, onPick, onReset, resetLabel }: {
  colors: string[]; onPick: (c: string) => void; onReset?: () => void; resetLabel?: string;
}) => (
  <>
    <div className="grid grid-cols-5 gap-1 p-2">
      {colors.map((c) => (
        <button key={c} className="w-6 h-6 rounded border border-border hover:scale-110 transition-transform" style={{ backgroundColor: c }} onClick={() => onPick(c)} />
      ))}
    </div>
    {onReset && (
      <>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onReset}>{resetLabel || "Réinitialiser"}</DropdownMenuItem>
      </>
    )}
  </>
);

// ─── Table Grid Picker ───────────────────────────────────
const TableGridPicker = ({ onSelect }: { onSelect: (rows: number, cols: number) => void }) => {
  const [hover, setHover] = useState({ r: 0, c: 0 });
  return (
    <div className="p-2">
      <p className="text-xs text-muted-foreground mb-1 text-center">
        {hover.r > 0 ? `${hover.r} × ${hover.c}` : "Sélectionner taille"}
      </p>
      <div className="grid grid-cols-8 gap-0.5">
        {Array.from({ length: 64 }, (_, i) => {
          const r = Math.floor(i / 8) + 1;
          const c = (i % 8) + 1;
          const active = r <= hover.r && c <= hover.c;
          return (
            <button
              key={i}
              className={`w-4 h-4 border rounded-sm transition-colors ${active ? "bg-primary border-primary" : "bg-muted/30 border-border hover:bg-muted"}`}
              onMouseEnter={() => setHover({ r, c })}
              onClick={() => onSelect(r, c)}
            />
          );
        })}
      </div>
    </div>
  );
};

// ─── Main Toolbar ────────────────────────────────────────
interface EditorToolbarProps {
  editor: Editor;
}

const EditorToolbar = ({ editor }: EditorToolbarProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [replaceText, setReplaceText] = useState("");

  const isInTable = editor.isActive("table");

  const getCurrentParagraphStyle = (): string => {
    if (editor.isActive("heading", { level: 1 })) return "heading1";
    if (editor.isActive("heading", { level: 2 })) return "heading2";
    if (editor.isActive("heading", { level: 3 })) return "heading3";
    if (editor.isActive("blockquote")) return "blockquote";
    if (editor.isActive("codeBlock")) return "codeBlock";
    return "paragraph";
  };

  const setParagraphStyle = (style: string) => {
    const chain = editor.chain().focus();
    switch (style) {
      case "heading1": chain.setHeading({ level: 1 }).run(); break;
      case "heading2": chain.setHeading({ level: 2 }).run(); break;
      case "heading3": chain.setHeading({ level: 3 }).run(); break;
      case "blockquote": chain.toggleBlockquote().run(); break;
      case "codeBlock": chain.toggleCodeBlock().run(); break;
      default: chain.setParagraph().run(); break;
    }
  };

  const setFontFamily = (font: string) => {
    editor.chain().focus().setFontFamily(font).run();
  };

  const setFontSize = (size: string) => {
    editor.chain().focus().setMark("textStyle", { fontSize: `${size}pt` }).run();
  };

  const handleImageUpload = useCallback(() => fileInputRef.current?.click(), []);
  const onImageFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      editor.chain().focus().setImage({ src: ev.target?.result as string }).run();
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }, [editor]);

  const addLink = useCallback(() => {
    if (!linkUrl) return;
    editor.chain().focus().setLink({ href: linkUrl }).run();
    setLinkUrl("");
  }, [editor, linkUrl]);

  const setCellBg = (color: string | null) => {
    editor.chain().focus().setCellAttribute("backgroundColor", color).run();
  };

  const insertVariable = (variable: string) => {
    editor.chain().focus().insertContent(`<span class="variable-token" data-variable="${variable}" contenteditable="false">${variable}</span>&nbsp;`).run();
  };

  const handleFindReplace = () => {
    if (!searchText) return;
    // Simple find: select first match
    try {
      (window as any).find?.(searchText);
    } catch {
      // fallback: no-op
    }
  };

  const handleReplaceAll = () => {
    if (!searchText) return;
    const html = editor.getHTML();
    const regex = new RegExp(searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    editor.commands.setContent(html.replace(regex, replaceText));
  };

  return (
    <div className="border-b bg-muted/30">
      {/* LINE 1 — Text & Paragraph */}
      <div className="flex flex-wrap items-center gap-0.5 px-1.5 py-1 border-b border-border/50">
        {/* GROUP 1 — History */}
        <Btn onClick={() => editor.chain().focus().undo().run()} title="Annuler (Ctrl+Z)" disabled={!editor.can().undo()}>
          <Undo className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().redo().run()} title="Rétablir (Ctrl+Y)" disabled={!editor.can().redo()}>
          <Redo className="h-3.5 w-3.5" />
        </Btn>

        <Sep />

        {/* GROUP 2 — Paragraph Style */}
        <Select value={getCurrentParagraphStyle()} onValueChange={setParagraphStyle}>
          <SelectTrigger className="h-7 w-[130px] text-xs border-none bg-transparent shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PARAGRAPH_STYLES.map((s) => (
              <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Sep />

        {/* GROUP 3 — Font */}
        <Select onValueChange={setFontFamily}>
          <SelectTrigger className="h-7 w-[110px] text-xs border-none bg-transparent shadow-none">
            <SelectValue placeholder="Calibri" />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((f) => (
              <SelectItem key={f} value={f} className="text-xs" style={{ fontFamily: f }}>{f}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select onValueChange={setFontSize}>
          <SelectTrigger className="h-7 w-[60px] text-xs border-none bg-transparent shadow-none">
            <SelectValue placeholder="11" />
          </SelectTrigger>
          <SelectContent>
            {FONT_SIZES.map((s) => (
              <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Sep />

        {/* GROUP 4 — Character Formatting */}
        <Btn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Gras (Ctrl+B)">
          <Bold className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Italique (Ctrl+I)">
          <Italic className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Souligné (Ctrl+U)">
          <UnderlineIcon className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Barré">
          <Strikethrough className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleSubscript().run()} active={editor.isActive("subscript")} title="Indice">
          <SubIcon className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleSuperscript().run()} active={editor.isActive("superscript")} title="Exposant">
          <SupIcon className="h-3.5 w-3.5" />
        </Btn>

        {/* Text Color */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" title="Couleur du texte" className="h-7 w-7 text-muted-foreground hover:text-foreground">
              <Palette className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <ColorGrid colors={COLORS} onPick={(c) => editor.chain().focus().setColor(c).run()} onReset={() => editor.chain().focus().unsetColor().run()} />
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Highlight */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" title="Surligner" className={`h-7 w-7 ${editor.isActive("highlight") ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <Highlighter className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <ColorGrid colors={HIGHLIGHT_COLORS} onPick={(c) => editor.chain().focus().toggleHighlight({ color: c }).run()} onReset={() => editor.chain().focus().unsetHighlight().run()} resetLabel="Supprimer surlignage" />
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Clear formatting */}
        <Btn onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} title="Effacer le formatage">
          <Eraser className="h-3.5 w-3.5" />
        </Btn>

        <Sep />

        {/* GROUP 5 — Alignment */}
        <Btn onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title="Gauche">
          <AlignLeft className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title="Centrer">
          <AlignCenter className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title="Droite">
          <AlignRight className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign("justify").run()} active={editor.isActive({ textAlign: "justify" })} title="Justifier">
          <AlignJustify className="h-3.5 w-3.5" />
        </Btn>

        <Sep />

        {/* GROUP 6 — Lists */}
        <Btn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Liste à puces">
          <List className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Liste numérotée">
          <ListOrdered className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.chain().focus().toggleTaskList().run()} active={editor.isActive("taskList")} title="Liste de tâches">
          <CheckSquare className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.commands.sinkListItem("listItem")} title="Augmenter retrait">
          <IndentIncrease className="h-3.5 w-3.5" />
        </Btn>
        <Btn onClick={() => editor.commands.liftListItem("listItem")} title="Diminuer retrait">
          <IndentDecrease className="h-3.5 w-3.5" />
        </Btn>
      </div>

      {/* LINE 2 — Elements & Layout */}
      <div className="flex flex-wrap items-center gap-0.5 px-1.5 py-1">
        {/* GROUP 7 — Insert */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" title="Tableau" className="h-7 gap-1 text-xs text-muted-foreground hover:text-foreground px-2">
              <TableIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tableau</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-auto">
            <TableGridPicker onSelect={(r, c) => editor.chain().focus().insertTable({ rows: r, cols: c, withHeaderRow: true }).run()} />
          </DropdownMenuContent>
        </DropdownMenu>

        <Btn onClick={handleImageUpload} title="Insérer image">
          <ImageIcon className="h-3.5 w-3.5" />
        </Btn>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onImageFileChange} />

        {/* Link */}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="ghost" size="icon" title="Lien" className={`h-7 w-7 ${editor.isActive("link") ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <LinkIcon className="h-3.5 w-3.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-3">
            <div className="flex gap-2">
              <Input placeholder="https://..." value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLink()} className="h-8 text-xs" />
              <Button size="sm" onClick={addLink} className="h-8 text-xs px-3">OK</Button>
            </div>
            {editor.isActive("link") && (
              <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().unsetLink().run()} className="mt-1 h-6 text-xs w-full">Supprimer le lien</Button>
            )}
          </PopoverContent>
        </Popover>

        {/* Horizontal rule */}
        <Btn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Ligne horizontale">
          <SeparatorHorizontal className="h-3.5 w-3.5" />
        </Btn>

        {/* Blockquote as callout */}
        <Btn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} title="Encadré / Citation">
          <Pilcrow className="h-3.5 w-3.5" />
        </Btn>

        <Sep />

        {/* GROUP 8 — Variables */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 text-xs text-muted-foreground hover:text-foreground px-2">
              <Type className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Variable</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {VARIABLES.map((v) => (
              <DropdownMenuItem key={v} onClick={() => insertVariable(v)} className="text-xs font-mono">{v}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Sep />

        {/* GROUP 9 — Table Controls (only in table) */}
        {isInTable && (
          <>
            <Btn onClick={() => editor.chain().focus().addColumnBefore().run()} title="Colonne à gauche" disabled={!editor.can().addColumnBefore()}>
              <span className="text-[10px] font-bold">+C←</span>
            </Btn>
            <Btn onClick={() => editor.chain().focus().addColumnAfter().run()} title="Colonne à droite" disabled={!editor.can().addColumnAfter()}>
              <span className="text-[10px] font-bold">+C→</span>
            </Btn>
            <Btn onClick={() => editor.chain().focus().addRowBefore().run()} title="Ligne au-dessus" disabled={!editor.can().addRowBefore()}>
              <span className="text-[10px] font-bold">+L↑</span>
            </Btn>
            <Btn onClick={() => editor.chain().focus().addRowAfter().run()} title="Ligne en-dessous" disabled={!editor.can().addRowAfter()}>
              <span className="text-[10px] font-bold">+L↓</span>
            </Btn>
            <Btn onClick={() => editor.chain().focus().deleteColumn().run()} title="Supprimer colonne" disabled={!editor.can().deleteColumn()}>
              <span className="text-[10px] font-bold text-destructive">✕C</span>
            </Btn>
            <Btn onClick={() => editor.chain().focus().deleteRow().run()} title="Supprimer ligne" disabled={!editor.can().deleteRow()}>
              <span className="text-[10px] font-bold text-destructive">✕L</span>
            </Btn>
            <Btn onClick={() => editor.chain().focus().mergeCells().run()} title="Fusionner" disabled={!editor.can().mergeCells()}>
              <TableCellsMerge className="h-3.5 w-3.5" />
            </Btn>
            <Btn onClick={() => editor.chain().focus().splitCell().run()} title="Fractionner" disabled={!editor.can().splitCell()}>
              <Columns className="h-3.5 w-3.5" />
            </Btn>

            {/* Cell bg */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon" title="Fond de cellule" className="h-7 w-7 text-muted-foreground hover:text-foreground">
                  <PaintBucket className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="p-2 w-44">
                {CELL_BG_COLORS.map((item) => (
                  <button key={item.label} className="flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs hover:bg-accent transition-colors" onClick={() => setCellBg(item.color)}>
                    <span className="w-5 h-5 rounded border border-border shrink-0" style={{ backgroundColor: item.color || "transparent" }} />
                    {item.label}
                  </button>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Toggle header */}
            <Btn onClick={() => editor.chain().focus().toggleHeaderRow().run()} title="Basculer en-tête">
              <ToggleLeft className="h-3.5 w-3.5" />
            </Btn>

            {/* Delete table */}
            <Btn onClick={() => editor.chain().focus().deleteTable().run()} title="Supprimer tableau" disabled={!editor.can().deleteTable()}>
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Btn>

            <Sep />
          </>
        )}

        {/* GROUP 10 — Columns */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 text-xs text-muted-foreground hover:text-foreground px-2">
              <Columns className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Colonnes</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="p-2 w-[240px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1 mb-1.5">Mise en colonnes</p>
            <div className="grid grid-cols-5 gap-1 mb-2">
              {/* 1 column */}
              <button className="flex flex-col items-center gap-1 p-1.5 rounded hover:bg-accent transition-colors" title="1 colonne" onClick={() => { editor.chain().focus().insertContent('<div class="doc-columns-wrapper" data-columns="1" style="display:block;margin:12px 0;"><p></p></div>').run(); }}>
                <div className="flex gap-0.5 w-10 h-7 border rounded p-0.5"><div className="bg-primary/30 rounded-sm flex-1"></div></div>
                <span className="text-[10px]">1 col</span>
              </button>
              {/* 2 equal */}
              <button className="flex flex-col items-center gap-1 p-1.5 rounded hover:bg-accent transition-colors" title="2 colonnes égales" onClick={() => { editor.chain().focus().insertContent('<div class="doc-columns-wrapper" data-columns="2" data-layout="equal" style="display:flex;gap:20px;margin:12px 0;"><div class="doc-column" style="flex:1;min-width:0;"><p>Colonne 1</p></div><div class="doc-column" style="flex:1;min-width:0;"><p>Colonne 2</p></div></div>').run(); }}>
                <div className="flex gap-0.5 w-10 h-7 border rounded p-0.5"><div className="bg-primary/30 rounded-sm flex-1"></div><div className="bg-primary/30 rounded-sm flex-1"></div></div>
                <span className="text-[10px]">2 col</span>
              </button>
              {/* 2 cols 1/3-2/3 */}
              <button className="flex flex-col items-center gap-1 p-1.5 rounded hover:bg-accent transition-colors" title="1/3 — 2/3" onClick={() => { editor.chain().focus().insertContent('<div class="doc-columns-wrapper" data-columns="2" data-layout="sidebar-left" style="display:flex;gap:20px;margin:12px 0;"><div class="doc-column" style="flex:1;min-width:0;"><p>Étroit</p></div><div class="doc-column" style="flex:2;min-width:0;"><p>Large</p></div></div>').run(); }}>
                <div className="flex gap-0.5 w-10 h-7 border rounded p-0.5"><div className="bg-primary/30 rounded-sm" style={{flex:1}}></div><div className="bg-primary/30 rounded-sm" style={{flex:2}}></div></div>
                <span className="text-[10px]">1/3-2/3</span>
              </button>
              {/* 2 cols 2/3-1/3 */}
              <button className="flex flex-col items-center gap-1 p-1.5 rounded hover:bg-accent transition-colors" title="2/3 — 1/3" onClick={() => { editor.chain().focus().insertContent('<div class="doc-columns-wrapper" data-columns="2" data-layout="sidebar-right" style="display:flex;gap:20px;margin:12px 0;"><div class="doc-column" style="flex:2;min-width:0;"><p>Large</p></div><div class="doc-column" style="flex:1;min-width:0;"><p>Étroit</p></div></div>').run(); }}>
                <div className="flex gap-0.5 w-10 h-7 border rounded p-0.5"><div className="bg-primary/30 rounded-sm" style={{flex:2}}></div><div className="bg-primary/30 rounded-sm" style={{flex:1}}></div></div>
                <span className="text-[10px]">2/3-1/3</span>
              </button>
              {/* 3 equal */}
              <button className="flex flex-col items-center gap-1 p-1.5 rounded hover:bg-accent transition-colors" title="3 colonnes égales" onClick={() => { editor.chain().focus().insertContent('<div class="doc-columns-wrapper" data-columns="3" data-layout="equal" style="display:flex;gap:20px;margin:12px 0;"><div class="doc-column" style="flex:1;min-width:0;"><p>Col 1</p></div><div class="doc-column" style="flex:1;min-width:0;"><p>Col 2</p></div><div class="doc-column" style="flex:1;min-width:0;"><p>Col 3</p></div></div>').run(); }}>
                <div className="flex gap-0.5 w-10 h-7 border rounded p-0.5"><div className="bg-primary/30 rounded-sm flex-1"></div><div className="bg-primary/30 rounded-sm flex-1"></div><div className="bg-primary/30 rounded-sm flex-1"></div></div>
                <span className="text-[10px]">3 col</span>
              </button>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* GROUP 11 — Line Height */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 text-xs text-muted-foreground hover:text-foreground px-2">
              <span className="text-[10px]">↕</span>
              <span className="hidden sm:inline">Interligne</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {LINE_HEIGHTS.map((lh) => (
              <DropdownMenuItem key={lh} onClick={() => {
                editor.chain().focus().setMark("textStyle", { lineHeight: lh }).run();
              }} className="text-xs">
                {lh === "1" ? "Simple" : lh === "1.15" ? "1,15" : lh === "1.5" ? "1,5" : "Double"}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Sep />

        {/* GROUP 11 — Tools */}
        <Btn onClick={() => setShowSearch(!showSearch)} active={showSearch} title="Chercher / Remplacer">
          <Search className="h-3.5 w-3.5" />
        </Btn>
      </div>

      {/* Search/Replace bar */}
      {showSearch && (
        <div className="flex items-center gap-2 px-3 py-1.5 border-t border-border/50 bg-muted/20">
          <Input placeholder="Chercher..." value={searchText} onChange={(e) => setSearchText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleFindReplace()} className="h-7 text-xs w-40" />
          <Input placeholder="Remplacer..." value={replaceText} onChange={(e) => setReplaceText(e.target.value)} className="h-7 text-xs w-40" />
          <Button size="sm" variant="outline" onClick={handleFindReplace} className="h-7 text-xs px-2">Suivant</Button>
          <Button size="sm" variant="outline" onClick={handleReplaceAll} className="h-7 text-xs px-2">Tout remplacer</Button>
          <Button size="sm" variant="ghost" onClick={() => setShowSearch(false)} className="h-7 text-xs px-2">✕</Button>
        </div>
      )}
    </div>
  );
};

export default EditorToolbar;
