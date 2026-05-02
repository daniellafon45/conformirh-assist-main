import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  Minus, ChevronDown, Variable, Save, FolderOpen, Trash2, X, Pencil,
  Type, Highlighter, Square, Wand2, Loader2
} from "lucide-react";
import {
  HFTemplate, HEADER_TEMPLATES, FOOTER_TEMPLATES,
  HEADER_GROUPS, FOOTER_GROUPS,
  DIVIDER_STYLES, VARIABLE_TOKENS
} from "./headerFooterTemplates";
import { useToast } from "@/hooks/use-toast";

type EditorMode = "header" | "footer";

interface HeaderFooterEditorProps {
  mode: EditorMode;
  value: string;
  onChange: (html: string) => void;
  logo?: string | null;
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
}

const SAVED_TEMPLATES_KEY_H = "irh-header-templates";
const SAVED_TEMPLATES_KEY_F = "irh-footer-templates";

// ─── Color palette (20 colors, 5x4 grid) ────
const COLOR_PALETTE = [
  "#ffffff", "#f3f4f6", "#6b7280", "#1f2937", "#000000",
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6",
  "#fee2e2", "#ffedd5", "#fef9c3", "#dcfce7", "#dbeafe",
  "#991b1b", "#7c2d12", "#1e3a5f", "#14532d", "#3d3580",
];

// ─── Helpers ─────────────────────────────
function resolveTokens(
  html: string,
  props: { logo?: string | null; companyName?: string; companyAddress?: string; companyPhone?: string; companyEmail?: string; companyWebsite?: string }
): string {
  const now = new Date();
  let result = html;
  const logoHtml = props.logo
    ? `<img src="${props.logo}" style="max-height:40px;max-width:140px;object-fit:contain" />`
    : `<div style="width:48px;height:40px;background:#f1f5f9;border:1px dashed #94a3b8;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:7pt;color:#94a3b8">Logo</div>`;
  result = result.replace(/\{\{LOGO\}\}/g, logoHtml);
  result = result.replace(/\{\{NOM_ENTREPRISE\}\}/g, props.companyName || "Nom de l'entreprise");
  result = result.replace(/\{\{ADRESSE\}\}/g, props.companyAddress || "Adresse");
  result = result.replace(/\{\{TELEPHONE\}\}/g, props.companyPhone || "Téléphone");
  result = result.replace(/\{\{EMAIL\}\}/g, props.companyEmail || "courriel@entreprise.ca");
  result = result.replace(/\{\{SITE_WEB\}\}/g, props.companyWebsite || "www.entreprise.ca");
  result = result.replace(/\{\{DATE_GENERATION\}\}/g, now.toLocaleDateString("fr-CA"));
  result = result.replace(/\{\{ANNEE\}\}/g, String(now.getFullYear()));
  result = result.replace(/\{\{PAGE_ACTUELLE\}\}/g, "1");
  result = result.replace(/\{\{TOTAL_PAGES\}\}/g, "1");
  result = result.replace(/\{\{REF_DOCUMENT\}\}/g, "REF-001");
  result = result.replace(/\{\{VERSION\}\}/g, "v1.0");
  result = result.replace(/\{\{NOM_EMPLOYE\}\}/g, "Nom de l'employé(e)");
  result = result.replace(/\{\{CONFIDENTIEL\}\}/g, "CONFIDENTIEL");
  result = result.replace(/\{\{DATE_SIGNATURE\}\}/g, "____________________");
  result = result.replace(/\{\{DEPARTEMENT\}\}/g, "Département");
  return result;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function canonicalizeTokens(
  html: string,
  props: { logo?: string | null; companyName?: string; companyAddress?: string; companyPhone?: string; companyEmail?: string; companyWebsite?: string }
): string {
  let result = html;
  if (props.logo) {
    result = result.replace(new RegExp(`<img[^>]*src=["']${escapeRegExp(props.logo)}["'][^>]*>`, "g"), "{{LOGO}}");
  }
  const replacements: Array<[string | undefined, string]> = [
    [props.companyName, "{{NOM_ENTREPRISE}}"],
    ["Nom de l'entreprise", "{{NOM_ENTREPRISE}}"],
    [props.companyAddress, "{{ADRESSE}}"],
    ["Adresse", "{{ADRESSE}}"],
    [props.companyPhone, "{{TELEPHONE}}"],
    ["Téléphone", "{{TELEPHONE}}"],
    [props.companyEmail, "{{EMAIL}}"],
    ["courriel@entreprise.ca", "{{EMAIL}}"],
    [props.companyWebsite, "{{SITE_WEB}}"],
    ["www.entreprise.ca", "{{SITE_WEB}}"],
  ];
  for (const [value, token] of replacements) {
    if (value) result = result.replace(new RegExp(escapeRegExp(value), "g"), token);
  }
  return result;
}

function getSavedTemplates(mode: EditorMode): HFTemplate[] {
  try {
    const key = mode === "header" ? SAVED_TEMPLATES_KEY_H : SAVED_TEMPLATES_KEY_F;
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch { return []; }
}

function setSavedTemplatesStorage(mode: EditorMode, templates: HFTemplate[]) {
  const key = mode === "header" ? SAVED_TEMPLATES_KEY_H : SAVED_TEMPLATES_KEY_F;
  localStorage.setItem(key, JSON.stringify(templates.slice(0, 10)));
}

function isDarkColor(hex: string): boolean {
  if (!hex || hex === "transparent") return false;
  const c = hex.replace("#", "");
  if (c.length < 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
}

function rgbToHex(rgb: string): string | null {
  if (!rgb) return null;
  if (rgb.startsWith("#")) return rgb;
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return null;
  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);
  return "#" + [r, g, b].map(x => x.toString(16).padStart(2, "0")).join("");
}

function extractColorsFromLogo(logoDataUrl: string): Promise<{ primary: string; secondary: string; accent: string }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const size = 50;
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve({ primary: "#1e3a5f", secondary: "#4a6fa5", accent: "#e8ecf0" }); return; }
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      const colorMap: Record<string, number> = {};
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue;
        const brightness = (r + g + b) / 3;
        if (brightness > 240 || brightness < 15) continue;
        const qr = Math.round(r / 32) * 32, qg = Math.round(g / 32) * 32, qb = Math.round(b / 32) * 32;
        const key = `${qr},${qg},${qb}`;
        colorMap[key] = (colorMap[key] || 0) + 1;
      }
      const sorted = Object.entries(colorMap).sort((a, b) => b[1] - a[1]);
      const toHex = (s: string) => { const [r, g, b] = s.split(",").map(Number); return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`; };
      const primary = sorted[0] ? toHex(sorted[0][0]) : "#1e3a5f";
      const secondary = sorted[1] ? toHex(sorted[1][0]) : "#4a6fa5";
      const accent = "#e8ecf0";
      resolve({ primary, secondary, accent });
    };
    img.onerror = () => resolve({ primary: "#1e3a5f", secondary: "#4a6fa5", accent: "#e8ecf0" });
    img.src = logoDataUrl;
  });
}

// ─── Context Menu Target Types ──────────
type ContextTarget =
  | { type: "text"; label: string }
  | { type: "box"; label: string; element: HTMLElement }
  | { type: "background"; label: string; element: HTMLElement };

function detectContextTarget(event: MouseEvent, editorEl: HTMLElement): ContextTarget {
  const sel = window.getSelection();
  const hasText = sel && !sel.isCollapsed && sel.toString().trim().length > 0;
  if (hasText) {
    const range = sel!.getRangeAt(0);
    if (editorEl.contains(range.commonAncestorContainer)) {
      const text = sel!.toString();
      return { type: "text", label: `"${text.slice(0, 30)}${text.length > 30 ? "…" : ""}"` };
    }
  }
  const contentBox = editorEl.querySelector(":scope > div") as HTMLElement | null;
  const clicked = event.target as HTMLElement;
  if (contentBox && (contentBox === clicked || contentBox.contains(clicked))) {
    return { type: "box", label: "Bloc de contenu", element: contentBox };
  }
  return { type: "background", label: "Fond de l'éditeur", element: editorEl };
}

// ─── Inline Palette Colors ──────────────
const CTX_PALETTE = [
  "#000000", "#374151", "#6b7280", "#f3f4f6", "#ffffff",
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6",
  "#8b5cf6", "#3d3580", "#1e3a5f", "#14532d", "#991b1b",
];

// ─── Simple Color Panel ─────────────────
type ColorMode = "text" | "highlight" | "box";

interface SimpleColorPanelProps {
  mode: ColorMode;
  brandColors?: { primary: string; secondary: string; accent: string } | null;
  onSelect: (color: string) => void;
  onClose: () => void;
}

const PANEL_TITLES: Record<ColorMode, string> = {
  text: "Couleur du texte",
  highlight: "Couleur de surlignage",
  box: "Couleur de fond du bloc",
};

const SimpleColorPanel = ({ mode, brandColors, onSelect, onClose }: SimpleColorPanelProps) => {
  const [customHex, setCustomHex] = useState("");
  const nativeRef = useRef<HTMLInputElement>(null);

  const handleSelect = (color: string) => {
    onSelect(color);
    onClose();
  };

  return (
    <div
      className="absolute top-full right-0 z-[9999] mt-1 bg-popover border rounded-lg shadow-lg p-2.5 w-56 max-w-[calc(100vw-24px)]"
      onMouseDown={(e) => e.preventDefault()}
    >
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
        {PANEL_TITLES[mode]}
      </p>

      {/* Transparent option for highlight & box */}
      {(mode === "highlight" || mode === "box") && (
        <button
          type="button"
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md border border-border text-xs text-foreground hover:bg-muted transition-colors mb-2"
          onClick={() => handleSelect("transparent")}
        >
          <div className="h-5 w-5 rounded border border-border shrink-0"
            style={{ background: "repeating-conic-gradient(hsl(var(--muted)) 0% 25%, white 0% 50%) 0 / 8px 8px" }} />
          Transparent
        </button>
      )}

      {/* Brand colors */}
      {brandColors && (
        <div className="mb-2">
          <p className="text-[9px] text-muted-foreground mb-1">Marque</p>
          <div className="flex gap-1">
            {[brandColors.primary, brandColors.secondary, brandColors.accent].map((c) => (
              <button key={c} type="button" title={c}
                className="h-6 w-6 rounded border border-border/50 hover:scale-110 transition-transform"
                style={{ background: c }}
                onClick={() => handleSelect(c)}
              />
            ))}
          </div>
        </div>
      )}

      {/* 5x4 palette */}
      <p className="text-[9px] text-muted-foreground mb-1">Palette</p>
      <div className="grid grid-cols-5 gap-1 mb-2">
        {COLOR_PALETTE.map((c) => (
          <button key={c} type="button" title={c}
            className="h-7 w-full rounded border border-border/30 hover:scale-110 hover:border-foreground transition-all"
            style={{ background: c }}
            onClick={() => handleSelect(c)}
          />
        ))}
      </div>

      {/* Custom hex */}
      <div className="border-t border-border pt-2 mt-1">
        <p className="text-[9px] text-muted-foreground mb-1">Personnalisée</p>
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground font-semibold">#</span>
          <Input
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6))}
            placeholder="000000"
            className="h-7 text-xs flex-1 font-mono"
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Enter" && customHex.length === 6) handleSelect(`#${customHex}`);
            }}
          />
          <input ref={nativeRef} type="color" className="sr-only"
            onChange={(e) => handleSelect(e.target.value)} />
          <button type="button" className="h-7 w-7 rounded border border-input bg-muted flex items-center justify-center shrink-0"
            onClick={() => nativeRef.current?.click()} title="Sélecteur natif">
            <div className="h-4 w-4 rounded-sm" style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }} />
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Auto Color Menu ────────────────────
interface AutoMenuOption { label: string; bg: string; text: string; }

const AutoColorMenu = ({ options, onSelect, onClose, source }: {
  options: AutoMenuOption[]; onSelect: (opt: AutoMenuOption) => void; onClose: () => void; source: string;
}) => (
  <div className="absolute top-full right-0 z-[9999] mt-1 bg-popover border rounded-lg shadow-lg p-2 w-64 max-w-[calc(100vw-24px)]"
    onMouseDown={(e) => e.preventDefault()}>
    <p className="text-[11px] font-semibold text-foreground mb-0.5">✨ Couleurs de la marque</p>
    <p className="text-[9px] text-muted-foreground mb-2">Détectées depuis : {source}</p>
    <div className="space-y-1">
      {options.map((opt, i) => (
        <button key={i} type="button"
          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-muted transition-colors text-left"
          onClick={() => { onSelect(opt); onClose(); }}>
          <div className="h-7 w-12 rounded border border-border/50 flex items-center justify-center text-[8px] font-bold shrink-0"
            style={{ background: opt.bg === "transparent" ? "#ffffff" : opt.bg, color: opt.text }}>
            Abc
          </div>
          <div>
            <p className="text-[11px] text-foreground">{opt.label}</p>
            <p className="text-[9px] text-muted-foreground font-mono">{opt.bg} + {opt.text}</p>
          </div>
        </button>
      ))}
    </div>
  </div>
);

// ═══════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════
const HeaderFooterEditor = ({
  mode, value, onChange, logo, companyName, companyAddress, companyPhone, companyEmail, companyWebsite,
}: HeaderFooterEditorProps) => {
  const { toast } = useToast();
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState("Tous");
  const [showTemplates, setShowTemplates] = useState(!value);
  const [showDividerMenu, setShowDividerMenu] = useState(false);
  const [showVarMenu, setShowVarMenu] = useState(false);
  const [dividerWidth, setDividerWidth] = useState(100);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [savedTemplates, setSavedState] = useState<HFTemplate[]>(() => getSavedTemplates(mode));
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  // Color state — simple
  const [colorPanel, setColorPanel] = useState<ColorMode | null>(null);
  const [showAutoMenu, setShowAutoMenu] = useState(false);
  const [lastTextColor, setLastTextColor] = useState("#000000");
  const [lastHighlightColor, setLastHighlightColor] = useState("#ffff00");
  const [lastBoxColor, setLastBoxColor] = useState("transparent");
  const [brandColors, setBrandColors] = useState<{ primary: string; secondary: string; accent: string } | null>(null);
  const [isExtractingColor, setIsExtractingColor] = useState(false);

  // Context menu state
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; target: ContextTarget } | null>(null);
  const [ctxColorMode, setCtxColorMode] = useState<string | null>(null);

  const templates = mode === "header" ? HEADER_TEMPLATES : FOOTER_TEMPLATES;
  const groups = mode === "header" ? HEADER_GROUPS : FOOTER_GROUPS;

  const resolverProps = useMemo(() => ({
    logo, companyName, companyAddress, companyPhone, companyEmail, companyWebsite,
  }), [logo, companyName, companyAddress, companyPhone, companyEmail, companyWebsite]);

  const filteredTemplates = useMemo(() => {
    if (activeTab === "Tous") return templates;
    if (activeTab === "Mes modèles") return savedTemplates;
    return templates.filter((t) => t.group === activeTab);
  }, [activeTab, templates, savedTemplates]);

  // Sync value → editor DOM on mount AND when value changes externally
  const lastSyncedValue = useRef<string>("");
  const lastResolverKey = useRef<string>("");
  useEffect(() => {
    if (!editorRef.current) return;
    const resolverKey = JSON.stringify(resolverProps);
    // Only sync if the value changed from outside (not from user typing)
    if (value && (lastSyncedValue.current !== value || lastResolverKey.current !== resolverKey)) {
      editorRef.current.innerHTML = resolveTokens(value, resolverProps);
      lastSyncedValue.current = value;
      lastResolverKey.current = resolverKey;
    } else if (!value && editorRef.current.innerHTML) {
      // Value cleared externally
      editorRef.current.innerHTML = "";
      lastSyncedValue.current = "";
      lastResolverKey.current = resolverKey;
    }
  }, [value, resolverProps]);

  // Sync color indicators from actual editor content
  const syncIndicatorsFromEditor = useCallback(() => {
    if (!editorRef.current) return;
    // Detect text color from first styled element
    const styledEl = editorRef.current.querySelector<HTMLElement>('[style*="color"]');
    if (styledEl) {
      const computed = styledEl.style.color || window.getComputedStyle(styledEl).color;
      const hex = rgbToHex(computed);
      if (hex) setLastTextColor(hex);
    }
    // Detect box background from first direct child div
    const box = editorRef.current.querySelector<HTMLElement>(":scope > div");
    if (box) {
      const bg = box.style.backgroundColor || window.getComputedStyle(box).backgroundColor;
      if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
        const hex = rgbToHex(bg);
        if (hex) setLastBoxColor(hex);
      }
    }
  }, []);

  // Re-sync indicators whenever value changes (e.g., template loaded)
  useEffect(() => {
    // Small delay to let the editor DOM update
    const t = setTimeout(syncIndicatorsFromEditor, 50);
    return () => clearTimeout(t);
  }, [value, syncIndicatorsFromEditor]);

  const handleEditorInput = useCallback(() => {
    if (editorRef.current) {
      const html = canonicalizeTokens(editorRef.current.innerHTML, resolverProps);
      lastSyncedValue.current = html;
      onChange(html);
    }
  }, [onChange, resolverProps]);

  const execCmd = useCallback((cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    handleEditorInput();
  }, [handleEditorInput]);

  const closeAllMenus = useCallback(() => {
    setColorPanel(null);
    setShowAutoMenu(false);
    setShowDividerMenu(false);
    setShowVarMenu(false);
    setCtxMenu(null);
    setCtxColorMode(null);
  }, []);

  // ─── 3 color functions: simple execCommand ─────

  const applyTextColor = useCallback((color: string) => {
    editorRef.current?.focus();
    document.execCommand("foreColor", false, color);
    setLastTextColor(color);
    handleEditorInput();
  }, [handleEditorInput]);

  const applyHighlightColor = useCallback((color: string) => {
    editorRef.current?.focus();
    if (color === "transparent") {
      document.execCommand("removeFormat", false);
    } else {
      document.execCommand("hiliteColor", false, color);
    }
    setLastHighlightColor(color === "transparent" ? "#ffff00" : color);
    handleEditorInput();
  }, [handleEditorInput]);

  const applyBoxColor = useCallback((color: string) => {
    if (!editorRef.current) return;
    // Target the first direct child div (the content box)
    let box = editorRef.current.querySelector(":scope > div") as HTMLElement;
    if (!box) {
      // Wrap all content in a div
      box = document.createElement("div");
      box.innerHTML = editorRef.current.innerHTML;
      editorRef.current.innerHTML = "";
      editorRef.current.appendChild(box);
    }
    if (color === "transparent") {
      box.style.backgroundColor = "";
      box.style.removeProperty("color");
      box.style.removeProperty("padding");
      box.style.removeProperty("border-radius");
    } else {
      box.style.backgroundColor = color;
      if (!box.style.padding) box.style.padding = "12px 16px";
      box.style.borderRadius = "6px";
      box.style.color = isDarkColor(color) ? "#ffffff" : "#1a1a1a";
    }
    setLastBoxColor(color);
    handleEditorInput();
  }, [handleEditorInput]);

  const handleColorSelect = useCallback((color: string) => {
    if (colorPanel === "text") applyTextColor(color);
    else if (colorPanel === "highlight") applyHighlightColor(color);
    else if (colorPanel === "box") applyBoxColor(color);
  }, [colorPanel, applyTextColor, applyHighlightColor, applyBoxColor]);

  // ─── Auto color ────────────────────────
  const autoExtractColor = useCallback(async () => {
    if (!logo) {
      toast({ variant: "destructive", title: "Aucune couleur de marque détectée", description: "Uploadez votre logo pour activer cette fonctionnalité." });
      return;
    }
    setIsExtractingColor(true);
    try {
      const colors = await extractColorsFromLogo(logo);
      setBrandColors(colors);
      closeAllMenus();
      setShowAutoMenu(true);
      toast({ title: "Couleurs détectées", description: `Primaire: ${colors.primary}` });
    } catch {
      toast({ variant: "destructive", title: "Erreur", description: "Impossible d'extraire les couleurs." });
    } finally {
      setIsExtractingColor(false);
    }
  }, [logo, toast, closeAllMenus]);

  const autoMenuOptions = useMemo((): AutoMenuOption[] => {
    if (!brandColors) return [];
    return [
      { label: "Fond primaire + texte blanc", bg: brandColors.primary, text: "#ffffff" },
      { label: "Fond secondaire + texte adapté", bg: brandColors.secondary, text: isDarkColor(brandColors.secondary) ? "#ffffff" : "#1a1a1a" },
      { label: "Texte primaire (fond transparent)", bg: "transparent", text: brandColors.primary },
      { label: "Réinitialiser (blanc + noir)", bg: "#ffffff", text: "#1a1a1a" },
    ];
  }, [brandColors]);

  const applyAutoOption = useCallback((opt: AutoMenuOption) => {
    if (editorRef.current) {
      // Apply box color
      applyBoxColor(opt.bg);
      // Apply text color to all content
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(editorRef.current);
      sel?.removeAllRanges();
      sel?.addRange(range);
      document.execCommand("foreColor", false, opt.text);
      sel?.removeAllRanges();
      setLastTextColor(opt.text);
      handleEditorInput();
    }
    toast({ title: "Couleurs de marque appliquées" });
  }, [applyBoxColor, handleEditorInput, toast]);

  // ─── Context menu handler ───────────────
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editorRef.current) return;
    const target = detectContextTarget(e.nativeEvent, editorRef.current);
    let x = e.clientX + 4;
    let y = e.clientY + 4;
    if (x + 280 > window.innerWidth) x = window.innerWidth - 284;
    if (y + 400 > window.innerHeight) y = e.clientY - 300;
    if (x < 8) x = 8;
    if (y < 8) y = 8;
    setCtxMenu({ x, y, target });
    setCtxColorMode(null);
  }, []);

  const ctxExecCmd = useCallback((cmd: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false);
    handleEditorInput();
    setCtxMenu(null);
  }, [handleEditorInput]);

  const ctxApplyColor = useCallback((color: string, mode: string) => {
    if (mode === "text") { applyTextColor(color); }
    else if (mode === "highlight") { applyHighlightColor(color); }
    else if (mode === "box") {
      applyBoxColor(color);
    } else if (mode === "background") {
      if (editorRef.current) {
        editorRef.current.style.backgroundColor = color === "transparent" ? "" : color;
        handleEditorInput();
      }
    }
    setCtxMenu(null);
    setCtxColorMode(null);
  }, [applyTextColor, applyHighlightColor, applyBoxColor, handleEditorInput]);

  const ctxSetBoxStyle = useCallback((prop: string, val: string) => {
    if (!editorRef.current) return;
    const box = editorRef.current.querySelector(":scope > div") as HTMLElement;
    if (box) { (box.style as any)[prop] = val; handleEditorInput(); }
    setCtxMenu(null);
  }, [handleEditorInput]);

  // Close context menu on outside click / escape
  useEffect(() => {
    if (!ctxMenu) return;
    const onDown = (e: MouseEvent) => {
      const menu = document.getElementById("hf-ctx-menu");
      if (menu && !menu.contains(e.target as Node)) setCtxMenu(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setCtxMenu(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [ctxMenu]);

  // ─── Template & other actions ──────────
  const applyTemplate = (tpl: HFTemplate) => {
    // Conserver les jetons {{...}} pour que le modèle reste synchronisé avec les champs du formulaire.
    lastSyncedValue.current = tpl.html;
    onChange(tpl.html);
    setSelectedTemplateId(tpl.id);
    setShowTemplates(false);

    requestAnimationFrame(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = "";
        editorRef.current.insertAdjacentHTML("afterbegin", tpl.html);
        editorRef.current.dispatchEvent(new Event("input", { bubbles: true }));
        editorRef.current.focus();
        setTimeout(syncIndicatorsFromEditor, 50);
      }

      console.group("Template Load Debug");
      console.log("Template ID:", tpl.id);
      console.log("Editor ref:", editorRef.current);
      console.log("HTML injecté (100 chars):", tpl.html.slice(0, 100));
      console.log("Editor innerHTML après injection:", editorRef.current?.innerHTML?.slice(0, 100) || "");
      console.groupEnd();
    });

    toast({ title: `Modèle "${tpl.name}" appliqué` });
  };

  const saveAsTemplate = () => {
    if (!saveName.trim()) return;
    const html = editorRef.current?.innerHTML || value;
    const newTpl: HFTemplate = { id: `custom-${Date.now()}`, name: saveName.trim(), group: "Mes modèles", html };
    const updated = [...savedTemplates, newTpl].slice(0, 10);
    setSavedState(updated);
    setSavedTemplatesStorage(mode, updated);
    setSaveDialogOpen(false);
    setSaveName("");
    toast({ title: "Modèle sauvegardé" });
  };

  const deleteSavedTemplate = (id: string) => {
    const updated = savedTemplates.filter((t) => t.id !== id);
    setSavedState(updated);
    setSavedTemplatesStorage(mode, updated);
  };

  const clearEditor = () => {
    if (editorRef.current) editorRef.current.innerHTML = "";
    onChange("");
    setSelectedTemplateId(null);
  };

  const insertDivider = (style: typeof DIVIDER_STYLES[number]) => {
    editorRef.current?.focus();
    const hr = `<div style="width:${dividerWidth}%;${style.css};margin:6px 0" contenteditable="false">&nbsp;</div>`;
    document.execCommand("insertHTML", false, hr);
    handleEditorInput();
    setShowDividerMenu(false);
  };

  const insertToken = (token: string) => {
    editorRef.current?.focus();
    const badge = `<span contenteditable="false" style="display:inline-block;background:#e8ecf0;color:#2563eb;border-radius:3px;padding:0 5px;font-size:8pt;font-weight:600;vertical-align:middle;margin:0 2px">${token}</span>`;
    document.execCommand("insertHTML", false, badge);
    handleEditorInput();
    setShowVarMenu(false);
  };

  // Prevent blur on toolbar mousedown
  const tbMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  // Box color indicator style
  const boxIndicatorStyle = lastBoxColor === "transparent"
    ? { background: "repeating-conic-gradient(hsl(var(--muted)) 0% 25%, white 0% 50%) 0 / 4px 4px" }
    : { background: lastBoxColor };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-foreground font-medium text-sm">
          {mode === "header" ? "En-tête personnalisé" : "Pied de page personnalisé"} (optionnel)
        </Label>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1"
            onClick={() => setShowTemplates(!showTemplates)}>
            <FolderOpen className="h-3 w-3" />
            {showTemplates ? "Éditeur" : "Modèles"}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-destructive gap-1" onClick={clearEditor}>
              <Trash2 className="h-3 w-3" /> Vider
            </Button>
          )}
        </div>
      </div>

      {showTemplates ? (
        /* ── TEMPLATE GALLERY ── */
        <div className="border rounded-lg bg-card">
          <div className="flex flex-wrap gap-1 p-2 border-b bg-muted/30">
            {["Tous", ...groups, "Mes modèles"].map((tab) => (
              <button key={tab} type="button"
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  activeTab === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
                {tab === "Mes modèles" && savedTemplates.length > 0 && (
                  <span className="ml-1 text-[10px]">({savedTemplates.length})</span>
                )}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 p-2 max-h-[320px] overflow-y-auto">
            {filteredTemplates.map((tpl) => (
              <div key={tpl.id} role="button" tabIndex={0}
                className={`group relative border rounded-md p-2 text-left transition-all cursor-pointer select-none hover:border-primary/50 hover:shadow-sm ${
                  selectedTemplateId === tpl.id ? "border-primary ring-1 ring-primary/30" : "border-border"
                }`}
                style={{ position: "relative", zIndex: 2 }}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); applyTemplate(tpl); }}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); applyTemplate(tpl); } }}
              >
                <div className="bg-white rounded overflow-hidden border border-border/50 mb-1.5"
                  style={{ fontSize: "4px", lineHeight: "1.2", padding: "4px", minHeight: "36px", pointerEvents: "none" }}>
                  <div dangerouslySetInnerHTML={{ __html: resolveTokens(tpl.html, resolverProps) }}
                    style={{ transform: "scale(0.35)", transformOrigin: "top left", width: "285%", pointerEvents: "none" }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-foreground truncate">{tpl.name}</span>
                  {tpl.group === "Mes modèles" && (
                    <button type="button" className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); deleteSavedTemplate(tpl.id); }}>
                      <X className="h-3 w-3 text-destructive" />
                    </button>
                  )}
                </div>
                <span className="text-[9px] text-muted-foreground">{tpl.group}</span>
              </div>
            ))}
            {filteredTemplates.length === 0 && (
              <div className="col-span-full text-center py-8 text-sm text-muted-foreground">
                {activeTab === "Mes modèles" ? "Aucun modèle sauvegardé." : "Aucun modèle trouvé."}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ── EDITOR ── */
        <div className="border rounded-lg bg-card overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-0.5 p-1.5 border-b bg-muted/30">
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" title="Gras"
              onMouseDown={tbMouseDown} onClick={() => execCmd("bold")}>
              <Bold className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" title="Italique"
              onMouseDown={tbMouseDown} onClick={() => execCmd("italic")}>
              <Italic className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" title="Souligné"
              onMouseDown={tbMouseDown} onClick={() => execCmd("underline")}>
              <Underline className="h-3.5 w-3.5" />
            </Button>

            <div className="w-px h-5 bg-border mx-0.5" />

            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" title="Aligner à gauche"
              onMouseDown={tbMouseDown} onClick={() => execCmd("justifyLeft")}>
              <AlignLeft className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" title="Centrer"
              onMouseDown={tbMouseDown} onClick={() => execCmd("justifyCenter")}>
              <AlignCenter className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" title="Aligner à droite"
              onMouseDown={tbMouseDown} onClick={() => execCmd("justifyRight")}>
              <AlignRight className="h-3.5 w-3.5" />
            </Button>

            <div className="w-px h-5 bg-border mx-0.5" />

            {/* Font size */}
            <select className="h-7 rounded border border-input bg-background px-1 text-[11px]"
              onMouseDown={tbMouseDown}
              onChange={(e) => { editorRef.current?.focus(); execCmd("fontSize", e.target.value); }}
              defaultValue="3"
            >
              <option value="1">8pt</option>
              <option value="2">10pt</option>
              <option value="3">11pt</option>
              <option value="4">13pt</option>
              <option value="5">16pt</option>
            </select>

            <div className="w-px h-5 bg-border mx-0.5" />

            {/* ── BOUTON 1: COULEUR DU TEXTE ── */}
            <div className="relative">
              <button type="button" title="Couleur du texte"
                className="h-7 w-7 flex flex-col items-center justify-center gap-0 rounded-md hover:bg-accent transition-colors"
                onMouseDown={tbMouseDown}
                onClick={() => { closeAllMenus(); setColorPanel(colorPanel === "text" ? null : "text"); }}>
                <Type className="h-3 w-3 text-foreground" />
                <div className="h-[3px] w-4 rounded-sm" style={{ background: lastTextColor }} />
              </button>
              {colorPanel === "text" && (
                <SimpleColorPanel mode="text" brandColors={brandColors}
                  onSelect={handleColorSelect} onClose={() => setColorPanel(null)} />
              )}
            </div>

            {/* ── BOUTON 2: SURLIGNAGE ── */}
            <div className="relative">
              <button type="button" title="Surlignage"
                className="h-7 w-7 flex flex-col items-center justify-center gap-0 rounded-md hover:bg-accent transition-colors"
                onMouseDown={tbMouseDown}
                onClick={() => { closeAllMenus(); setColorPanel(colorPanel === "highlight" ? null : "highlight"); }}>
                <Highlighter className="h-3 w-3 text-foreground" />
                <div className="h-[3px] w-4 rounded-sm border border-border/30" style={{ background: lastHighlightColor }} />
              </button>
              {colorPanel === "highlight" && (
                <SimpleColorPanel mode="highlight" brandColors={brandColors}
                  onSelect={handleColorSelect} onClose={() => setColorPanel(null)} />
              )}
            </div>

            {/* ── BOUTON 3: FOND DE LA BOX ── */}
            <div className="relative">
              <button type="button" title="Couleur de fond du bloc"
                className="h-7 w-7 flex flex-col items-center justify-center gap-0 rounded-md hover:bg-accent transition-colors"
                onMouseDown={tbMouseDown}
                onClick={() => { closeAllMenus(); setColorPanel(colorPanel === "box" ? null : "box"); }}>
                <Square className="h-3 w-3 text-foreground fill-current" />
                <div className="h-[3px] w-4 rounded-sm border border-border/30" style={boxIndicatorStyle} />
              </button>
              {colorPanel === "box" && (
                <SimpleColorPanel mode="box" brandColors={brandColors}
                  onSelect={handleColorSelect} onClose={() => setColorPanel(null)} />
              )}
            </div>

            {/* ── AUTO ── */}
            <div className="relative">
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1 px-1.5" title="Couleurs automatiques"
                onMouseDown={tbMouseDown}
                onClick={() => {
                  if (brandColors) { closeAllMenus(); setShowAutoMenu(!showAutoMenu); }
                  else { autoExtractColor(); }
                }}
                disabled={isExtractingColor}>
                {isExtractingColor ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">Auto</span>
              </Button>
              {showAutoMenu && brandColors && (
                <AutoColorMenu
                  options={autoMenuOptions}
                  onSelect={applyAutoOption}
                  onClose={() => setShowAutoMenu(false)}
                  source={logo ? "logo uploadé" : "site web"}
                />
              )}
            </div>

            <div className="w-px h-5 bg-border mx-0.5" />

            {/* Divider menu */}
            <div className="relative">
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1 px-2"
                onClick={() => { closeAllMenus(); setShowDividerMenu(!showDividerMenu); }}>
                <Minus className="h-3.5 w-3.5" /> Tiret <ChevronDown className="h-3 w-3" />
              </Button>
              {showDividerMenu && (
                <div className="absolute top-full left-0 z-50 mt-1 bg-popover border rounded-md shadow-md p-2 w-56">
                  <div className="mb-2">
                    <label className="text-[10px] text-muted-foreground font-medium">Largeur : {dividerWidth}%</label>
                    <Slider value={[dividerWidth]} onValueChange={(v) => setDividerWidth(v[0])} min={10} max={100} step={5} className="mt-1" />
                  </div>
                  <div className="space-y-0.5">
                    {DIVIDER_STYLES.map((s) => (
                      <button key={s.id} type="button"
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs hover:bg-muted transition-colors"
                        onClick={() => insertDivider(s)}>
                        <div style={{ width: "60px", ...Object.fromEntries(s.css.split(";").filter(Boolean).map(p => {
                          const [k, v] = p.split(":").map(x => x.trim());
                          return [k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), v];
                        })) }} className="shrink-0">&nbsp;</div>
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Variable tokens */}
            <div className="relative">
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1 px-2"
                onClick={() => { closeAllMenus(); setShowVarMenu(!showVarMenu); }}>
                <Variable className="h-3.5 w-3.5" /> Variables <ChevronDown className="h-3 w-3" />
              </Button>
              {showVarMenu && (
                <div className="absolute top-full left-0 z-50 mt-1 bg-popover border rounded-md shadow-md p-1 w-60">
                  {VARIABLE_TOKENS.map((v) => (
                    <button key={v.token} type="button"
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs hover:bg-muted transition-colors"
                      onClick={() => insertToken(v.token)}>
                      <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0">{v.label}</span>
                      <span className="text-muted-foreground truncate">{v.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1" />

            <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1 px-2"
              onClick={() => setSaveDialogOpen(true)}>
              <Save className="h-3 w-3" /> Sauver
            </Button>
          </div>

          {/* Save dialog */}
          {saveDialogOpen && (
            <div className="flex items-center gap-2 p-2 border-b bg-muted/20">
              <Input value={saveName} onChange={(e) => setSaveName(e.target.value)}
                placeholder="Nom du modèle" className="h-7 text-xs flex-1" maxLength={40}
                onKeyDown={(e) => e.key === "Enter" && saveAsTemplate()} />
              <Button type="button" size="sm" className="h-7 text-xs" onClick={saveAsTemplate} disabled={!saveName.trim()}>
                Sauvegarder
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setSaveDialogOpen(false); setSaveName(""); }}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {/* Editable area */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleEditorInput}
            onBlur={handleEditorInput}
            onClick={() => { setColorPanel(null); setShowAutoMenu(false); setShowDividerMenu(false); setShowVarMenu(false); }}
            onContextMenu={handleContextMenu}
            className="min-h-[80px] max-h-[200px] overflow-y-auto p-3 text-sm focus:outline-none"
            style={{ fontSize: "11pt", lineHeight: "1.4" }}
            data-placeholder={mode === "header"
              ? "Composez votre en-tête ou choisissez un modèle..."
              : "Composez votre pied de page ou choisissez un modèle..."
            }
          />

          {/* ── CONTEXT MENU ── */}
          {ctxMenu && (
            <div
              id="hf-ctx-menu"
              className="fixed z-[99999] bg-popover border rounded-xl shadow-xl py-1 min-w-[240px] max-w-[280px] text-[13px]"
              style={{ top: ctxMenu.y, left: ctxMenu.x }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {ctxMenu.target.type === "text" ? `🔤 ${ctxMenu.target.label}` :
                 ctxMenu.target.type === "box" ? "▦ Bloc de contenu" : "🖼 Fond de l'éditeur"}
              </div>
              <div className="h-px bg-border my-1" />

              {/* TEXT target */}
              {ctxMenu.target.type === "text" && (
                <>
                  <button className="flex items-center justify-between w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => ctxExecCmd("cut")}>
                    ✂ Couper <span className="text-[11px] text-muted-foreground">Ctrl+X</span>
                  </button>
                  <button className="flex items-center justify-between w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => ctxExecCmd("copy")}>
                    📋 Copier <span className="text-[11px] text-muted-foreground">Ctrl+C</span>
                  </button>
                  <div className="h-px bg-border my-1" />
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => ctxExecCmd("bold")}>
                    <b>G</b>&nbsp; Gras <span className="text-[11px] text-muted-foreground ml-auto">Ctrl+B</span>
                  </button>
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => ctxExecCmd("italic")}>
                    <i>I</i>&nbsp; Italique <span className="text-[11px] text-muted-foreground ml-auto">Ctrl+I</span>
                  </button>
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => ctxExecCmd("underline")}>
                    <u>S</u>&nbsp; Souligné <span className="text-[11px] text-muted-foreground ml-auto">Ctrl+U</span>
                  </button>
                  <div className="h-px bg-border my-1" />
                  {/* Inline text color */}
                  <div className="px-3 py-1">
                    <button className="text-[11px] font-semibold text-muted-foreground mb-1 w-full text-left" onClick={() => setCtxColorMode(ctxColorMode === "text" ? null : "text")}>
                      🎨 Couleur du texte {ctxColorMode === "text" ? "▾" : "▸"}
                    </button>
                    {ctxColorMode === "text" && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {CTX_PALETTE.map(c => (
                          <button key={c} className="w-5 h-5 rounded border border-border/30 hover:scale-125 transition-transform"
                            style={{ background: c, ...(c === "#ffffff" || c === "#f3f4f6" ? { borderColor: "#d1d5db" } : {}) }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => ctxApplyColor(c, "text")} />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="px-3 py-1">
                    <button className="text-[11px] font-semibold text-muted-foreground mb-1 w-full text-left" onClick={() => setCtxColorMode(ctxColorMode === "highlight" ? null : "highlight")}>
                      🖍 Surlignage {ctxColorMode === "highlight" ? "▾" : "▸"}
                    </button>
                    {ctxColorMode === "highlight" && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <button className="w-5 h-5 rounded border border-border"
                          style={{ background: "repeating-conic-gradient(#e0e0e0 0% 25%, white 0% 50%) 0/6px 6px" }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => ctxApplyColor("transparent", "highlight")} title="Transparent" />
                        {CTX_PALETTE.map(c => (
                          <button key={c} className="w-5 h-5 rounded border border-border/30 hover:scale-125 transition-transform"
                            style={{ background: c, ...(c === "#ffffff" || c === "#f3f4f6" ? { borderColor: "#d1d5db" } : {}) }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => ctxApplyColor(c, "highlight")} />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="h-px bg-border my-1" />
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => ctxExecCmd("removeFormat")}>
                    Aa Effacer le formatage
                  </button>
                </>
              )}

              {/* BOX target */}
              {ctxMenu.target.type === "box" && (
                <>
                  <div className="px-3 py-1">
                    <button className="text-[11px] font-semibold text-muted-foreground mb-1 w-full text-left" onClick={() => setCtxColorMode(ctxColorMode === "box" ? null : "box")}>
                      🎨 Couleur de fond du bloc {ctxColorMode === "box" ? "▾" : "▸"}
                    </button>
                    {ctxColorMode === "box" && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <button className="w-5 h-5 rounded border border-border"
                          style={{ background: "repeating-conic-gradient(#e0e0e0 0% 25%, white 0% 50%) 0/6px 6px" }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => ctxApplyColor("transparent", "box")} title="Transparent" />
                        {CTX_PALETTE.map(c => (
                          <button key={c} className="w-5 h-5 rounded border border-border/30 hover:scale-125 transition-transform"
                            style={{ background: c, ...(c === "#ffffff" || c === "#f3f4f6" ? { borderColor: "#d1d5db" } : {}) }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => ctxApplyColor(c, "box")} />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="h-px bg-border my-1" />
                  <div className="px-3 py-1">
                    <div className="text-[11px] font-semibold text-muted-foreground mb-1">↕ Rembourrage</div>
                    <div className="flex gap-1">
                      {[{ l: "Compact", v: "4px 8px" }, { l: "Normal", v: "8px 12px" }, { l: "Spacieux", v: "16px 20px" }].map(o => (
                        <button key={o.l} className="px-2 py-0.5 text-[11px] border border-border rounded hover:bg-accent" onClick={() => ctxSetBoxStyle("padding", o.v)}>{o.l}</button>
                      ))}
                    </div>
                  </div>
                  <div className="px-3 py-1">
                    <div className="text-[11px] font-semibold text-muted-foreground mb-1">◻ Coins arrondis</div>
                    <div className="flex gap-1">
                      {["0px", "4px", "8px", "12px"].map(v => (
                        <button key={v} className="px-2 py-0.5 text-[11px] border border-border rounded hover:bg-accent" onClick={() => ctxSetBoxStyle("borderRadius", v)}>{v}</button>
                      ))}
                    </div>
                  </div>
                  <div className="px-3 py-1">
                    <div className="text-[11px] font-semibold text-muted-foreground mb-1">▦ Bordure</div>
                    <div className="flex gap-1">
                      {[{ l: "Aucune", v: "none" }, { l: "Fine", v: "1px solid #374151" }, { l: "Épaisse", v: "2px solid #374151" }].map(o => (
                        <button key={o.l} className="px-2 py-0.5 text-[11px] border border-border rounded hover:bg-accent" onClick={() => ctxSetBoxStyle("border", o.v)}>{o.l}</button>
                      ))}
                    </div>
                  </div>
                  <div className="h-px bg-border my-1" />
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-destructive/10 text-destructive rounded-sm" onClick={() => {
                    const box = editorRef.current?.querySelector(":scope > div") as HTMLElement;
                    if (box) { box.remove(); handleEditorInput(); }
                    setCtxMenu(null);
                  }}>
                    ✕ Supprimer le bloc
                  </button>
                </>
              )}

              {/* BACKGROUND target */}
              {ctxMenu.target.type === "background" && (
                <>
                  <div className="px-3 py-1">
                    <button className="text-[11px] font-semibold text-muted-foreground mb-1 w-full text-left" onClick={() => setCtxColorMode(ctxColorMode === "background" ? null : "background")}>
                      🎨 Couleur de fond {ctxColorMode === "background" ? "▾" : "▸"}
                    </button>
                    {ctxColorMode === "background" && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <button className="w-5 h-5 rounded border border-border"
                          style={{ background: "repeating-conic-gradient(#e0e0e0 0% 25%, white 0% 50%) 0/6px 6px" }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => ctxApplyColor("transparent", "background")} title="Transparent" />
                        {CTX_PALETTE.map(c => (
                          <button key={c} className="w-5 h-5 rounded border border-border/30 hover:scale-125 transition-transform"
                            style={{ background: c, ...(c === "#ffffff" || c === "#f3f4f6" ? { borderColor: "#d1d5db" } : {}) }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => ctxApplyColor(c, "background")} />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="h-px bg-border my-1" />
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => {
                    editorRef.current?.focus();
                    const div = document.createElement("div");
                    div.style.cssText = "padding:8px 12px;margin-top:4px;";
                    div.innerHTML = "Nouveau bloc";
                    editorRef.current?.appendChild(div);
                    handleEditorInput();
                    setCtxMenu(null);
                  }}>
                    + Ajouter un bloc
                  </button>
                  <button className="flex items-center w-full px-3 py-1.5 hover:bg-accent rounded-sm" onClick={() => {
                    editorRef.current?.focus();
                    const hr = document.createElement("hr");
                    hr.style.cssText = "border:none;border-top:1px solid currentColor;margin:8px 0;";
                    editorRef.current?.appendChild(hr);
                    handleEditorInput();
                    setCtxMenu(null);
                  }}>
                    + Ajouter un tiret séparateur
                  </button>
                </>
              )}
            </div>
          )}

          {/* Live preview */}
          {value && (
            <div className="border-t bg-muted/10 p-2">
              <div className="flex items-center gap-1 mb-1">
                <Pencil className="h-3 w-3 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground font-medium">Aperçu</span>
              </div>
              <div className="bg-white border rounded p-3" style={{ lineHeight: "1.4" }}
                dangerouslySetInnerHTML={{ __html: resolveTokens(value, resolverProps) }} />
            </div>
          )}
        </div>
      )}

      <style>{`
        [contenteditable][data-placeholder]:empty:before {
          content: attr(data-placeholder);
          color: hsl(var(--muted-foreground));
          opacity: 0.5;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};

export default HeaderFooterEditor;
