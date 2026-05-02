import { type Editor } from "@tiptap/react";
import { useEffect, useState, useRef, useCallback } from "react";

// ─── Types ───────────────────────────────────────────────
type ContextType =
  | "table-cell" | "table" | "image" | "link"
  | "heading" | "list-item" | "paragraph" | "blockquote"
  | "variable" | "hr" | "selection" | "default"
  | "column-wrapper" | "column" | "signature-block"
  | "legal-note" | "article" | "info-row";

interface ContextInfo {
  type: ContextType;
  element: HTMLElement;
  hasSelection: boolean;
  headingLevel?: number;
  columnIndex?: number;
}

interface MenuPos { x: number; y: number }

// ─── Detect Context ──────────────────────────────────────
function detectContext(target: HTMLElement): ContextInfo {
  const sel = window.getSelection();
  const hasSelection = (sel?.toString() || "").length > 0;

  const matchers: Array<{ selector: string; type: ContextType }> = [
    { selector: ".variable-token", type: "variable" },
    { selector: "td, th", type: "table-cell" },
    { selector: "table", type: "table" },
    { selector: "img", type: "image" },
    { selector: "a", type: "link" },
    { selector: ".signature-block, .signature-section", type: "signature-block" },
    { selector: ".legal-note, .warning-note, .important-note", type: "legal-note" },
    { selector: ".article", type: "article" },
    { selector: ".info-row", type: "info-row" },
    { selector: ".doc-column", type: "column" },
    { selector: ".doc-columns-wrapper", type: "column-wrapper" },
    { selector: "blockquote", type: "blockquote" },
    { selector: "hr", type: "hr" },
    { selector: "h1, h2, h3", type: "heading" },
    { selector: "li", type: "list-item" },
    { selector: "p", type: "paragraph" },
  ];

  let el: HTMLElement | null = target;
  while (el) {
    for (const m of matchers) {
      if (el.matches(m.selector)) {
        const headingLevel = m.type === "heading"
          ? parseInt(el.tagName.replace("H", ""), 10)
          : undefined;
        let columnIndex: number | undefined;
        if (m.type === "column") {
          const wrapper = el.closest(".doc-columns-wrapper");
          if (wrapper) columnIndex = Array.from(wrapper.children).indexOf(el);
        }
        return { type: m.type, element: el, hasSelection, headingLevel, columnIndex };
      }
    }
    el = el.parentElement;
  }

  return { type: hasSelection ? "selection" : "default", element: target, hasSelection };
}

// ─── Menu Item Components ────────────────────────────────
const MenuItem = ({ label, shortcut, onClick, danger }: {
  label: string; shortcut?: string; onClick: () => void; danger?: boolean;
}) => (
  <button
    className={`flex items-center gap-2 w-full px-3 py-1.5 text-[13px] text-left transition-colors rounded-sm
      ${danger
        ? "text-destructive hover:bg-destructive/10"
        : "text-foreground hover:bg-accent hover:text-accent-foreground"
      }`}
    onClick={onClick}
  >
    <span className="flex-1">{label}</span>
    {shortcut && <span className="text-[11px] text-muted-foreground ml-4">{shortcut}</span>}
  </button>
);

const MenuLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
    {children}
  </div>
);

const MenuSep = () => <div className="h-px bg-border my-1" />;

// ─── Selection Menu ──────────────────────────────────────
const SelectionGroup = ({ editor, onClose }: { editor: Editor; onClose: () => void }) => (
  <>
    <MenuItem label="Couper" shortcut="Ctrl+X" onClick={() => { document.execCommand("cut"); onClose(); }} />
    <MenuItem label="Copier" shortcut="Ctrl+C" onClick={() => { document.execCommand("copy"); onClose(); }} />
    <MenuItem label="Coller" shortcut="Ctrl+V" onClick={() => { document.execCommand("paste"); onClose(); }} />
    <MenuSep />
    <MenuItem label="Gras" shortcut="Ctrl+B" onClick={() => { editor.chain().focus().toggleBold().run(); onClose(); }} />
    <MenuItem label="Italique" shortcut="Ctrl+I" onClick={() => { editor.chain().focus().toggleItalic().run(); onClose(); }} />
    <MenuItem label="Souligner" shortcut="Ctrl+U" onClick={() => { editor.chain().focus().toggleUnderline().run(); onClose(); }} />
    <MenuSep />
    <MenuItem label="Créer un lien" onClick={() => {
      const url = prompt("URL du lien :");
      if (url) editor.chain().focus().setLink({ href: url }).run();
      onClose();
    }} />
    <MenuSep />
    <MenuItem label="Effacer le formatage" onClick={() => { editor.chain().focus().unsetAllMarks().run(); onClose(); }} />
  </>
);

// ─── Table Cell Menu ─────────────────────────────────────
const TableCellMenuItems = ({ editor, onClose }: { editor: Editor; onClose: () => void }) => {
  const CELL_COLORS = [
    { label: "Aucun", color: null }, { label: "Gris clair", color: "#f3f4f6" },
    { label: "Bleu clair", color: "#dbeafe" }, { label: "Vert clair", color: "#dcfce7" },
    { label: "Jaune clair", color: "#fef9c3" }, { label: "Rouge clair", color: "#fee2e2" },
    { label: "Violet clair", color: "#ede9fe" },
  ];
  const [showColors, setShowColors] = useState(false);

  return (
    <>
      <MenuLabel>Lignes</MenuLabel>
      <MenuItem label="Insérer ligne au-dessus" onClick={() => { editor.chain().focus().addRowBefore().run(); onClose(); }} />
      <MenuItem label="Insérer ligne en-dessous" onClick={() => { editor.chain().focus().addRowAfter().run(); onClose(); }} />
      <MenuItem label="Supprimer cette ligne" onClick={() => { editor.chain().focus().deleteRow().run(); onClose(); }} danger />
      <MenuSep />
      <MenuLabel>Colonnes</MenuLabel>
      <MenuItem label="Insérer colonne à gauche" onClick={() => { editor.chain().focus().addColumnBefore().run(); onClose(); }} />
      <MenuItem label="Insérer colonne à droite" onClick={() => { editor.chain().focus().addColumnAfter().run(); onClose(); }} />
      <MenuItem label="Supprimer cette colonne" onClick={() => { editor.chain().focus().deleteColumn().run(); onClose(); }} danger />
      <MenuSep />
      <MenuLabel>Fusion</MenuLabel>
      <MenuItem label="Fusionner les cellules" onClick={() => { editor.chain().focus().mergeCells().run(); onClose(); }} />
      <MenuItem label="Fractionner la cellule" onClick={() => { editor.chain().focus().splitCell().run(); onClose(); }} />
      <MenuSep />
      <MenuLabel>Style de la cellule</MenuLabel>
      <button
        className="flex items-center gap-2 w-full px-3 py-1.5 text-[13px] text-left hover:bg-accent rounded-sm"
        onClick={() => setShowColors(!showColors)}
      >
        Couleur de fond →
      </button>
      {showColors && (
        <div className="px-3 py-1 flex flex-wrap gap-1">
          {CELL_COLORS.map((c) => (
            <button
              key={c.label}
              className="w-6 h-6 rounded border border-border hover:scale-110 transition-transform"
              style={{ backgroundColor: c.color || "transparent" }}
              title={c.label}
              onClick={() => { editor.chain().focus().setCellAttribute("backgroundColor", c.color).run(); onClose(); }}
            />
          ))}
        </div>
      )}
      <MenuItem label="Transformer en en-tête" onClick={() => { editor.chain().focus().toggleHeaderRow().run(); onClose(); }} />
      <MenuSep />
      <MenuItem label="Supprimer le tableau" onClick={() => { editor.chain().focus().deleteTable().run(); onClose(); }} danger />
    </>
  );
};

// ─── Image Menu ──────────────────────────────────────────
const ImageMenuItems = ({ editor, element, onClose }: { editor: Editor; element: HTMLElement; onClose: () => void }) => (
  <>
    <MenuLabel>Image</MenuLabel>
    <MenuItem label="Remplacer l'image" onClick={() => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          editor.chain().focus().setImage({ src: ev.target?.result as string }).run();
        };
        reader.readAsDataURL(file);
      };
      input.click();
      onClose();
    }} />
    <MenuItem label="Texte alternatif" onClick={() => {
      const alt = prompt("Texte alternatif :", (element as HTMLImageElement).alt || "");
      if (alt !== null) editor.chain().focus().updateAttributes("image", { alt }).run();
      onClose();
    }} />
    <MenuSep />
    <MenuLabel>Position</MenuLabel>
    <MenuItem label="Aligner à gauche" onClick={() => { (element as HTMLElement).style.float = "left"; (element as HTMLElement).style.marginRight = "16px"; onClose(); }} />
    <MenuItem label="Centrer" onClick={() => { (element as HTMLElement).style.float = "none"; (element as HTMLElement).style.margin = "0 auto"; (element as HTMLElement).style.display = "block"; onClose(); }} />
    <MenuItem label="Aligner à droite" onClick={() => { (element as HTMLElement).style.float = "right"; (element as HTMLElement).style.marginLeft = "16px"; onClose(); }} />
    <MenuSep />
    <MenuLabel>Taille</MenuLabel>
    {["25%", "50%", "75%", "100%"].map((w) => (
      <MenuItem key={w} label={w} onClick={() => { (element as HTMLElement).style.width = w; (element as HTMLElement).style.height = "auto"; onClose(); }} />
    ))}
    <MenuSep />
    <MenuItem label="Supprimer l'image" onClick={() => { editor.chain().focus().deleteSelection().run(); onClose(); }} danger />
  </>
);

// ─── Heading Menu ────────────────────────────────────────
const HeadingMenuItems = ({ editor, headingLevel, onClose }: { editor: Editor; headingLevel?: number; onClose: () => void }) => (
  <>
    <MenuItem label="Couper" shortcut="Ctrl+X" onClick={() => { document.execCommand("cut"); onClose(); }} />
    <MenuItem label="Copier" shortcut="Ctrl+C" onClick={() => { document.execCommand("copy"); onClose(); }} />
    <MenuSep />
    <MenuLabel>Niveau du titre</MenuLabel>
    {([1, 2, 3] as const).map((l) => (
      <MenuItem key={l} label={`Titre ${l}${headingLevel === l ? " ✓" : ""}`} onClick={() => { editor.chain().focus().setHeading({ level: l }).run(); onClose(); }} />
    ))}
    <MenuItem label="Transformer en paragraphe" onClick={() => { editor.chain().focus().setParagraph().run(); onClose(); }} />
    <MenuSep />
    <MenuItem label="MAJUSCULES" onClick={() => {
      const sel = window.getSelection()?.toString();
      if (sel) editor.chain().focus().insertContent(sel.toUpperCase()).run();
      onClose();
    }} />
  </>
);

// ─── Link Menu ───────────────────────────────────────────
const LinkMenuItems = ({ editor, element, onClose }: { editor: Editor; element: HTMLElement; onClose: () => void }) => (
  <>
    <MenuLabel>Lien</MenuLabel>
    <MenuItem label="Ouvrir le lien" onClick={() => {
      const href = (element as HTMLAnchorElement).href;
      if (href) window.open(href, "_blank");
      onClose();
    }} />
    <MenuItem label="Copier l'URL" onClick={() => {
      navigator.clipboard.writeText((element as HTMLAnchorElement).href || "");
      onClose();
    }} />
    <MenuSep />
    <MenuItem label="Modifier le lien" onClick={() => {
      const url = prompt("URL :", (element as HTMLAnchorElement).href || "");
      if (url) editor.chain().focus().setLink({ href: url }).run();
      onClose();
    }} />
    <MenuItem label="Supprimer le lien" onClick={() => { editor.chain().focus().unsetLink().run(); onClose(); }} danger />
  </>
);

// ─── List Item Menu ──────────────────────────────────────
const ListItemMenuItems = ({ editor, onClose }: { editor: Editor; onClose: () => void }) => (
  <>
    <MenuItem label="Couper" shortcut="Ctrl+X" onClick={() => { document.execCommand("cut"); onClose(); }} />
    <MenuItem label="Copier" shortcut="Ctrl+C" onClick={() => { document.execCommand("copy"); onClose(); }} />
    <MenuSep />
    <MenuLabel>Style de la liste</MenuLabel>
    <MenuItem label="Liste à puces" onClick={() => { editor.chain().focus().toggleBulletList().run(); onClose(); }} />
    <MenuItem label="Liste numérotée" onClick={() => { editor.chain().focus().toggleOrderedList().run(); onClose(); }} />
    <MenuItem label="Liste de tâches" onClick={() => { editor.chain().focus().toggleTaskList().run(); onClose(); }} />
    <MenuSep />
    <MenuLabel>Niveau</MenuLabel>
    <MenuItem label="Augmenter le niveau" onClick={() => { editor.commands.sinkListItem("listItem"); onClose(); }} />
    <MenuItem label="Diminuer le niveau" onClick={() => { editor.commands.liftListItem("listItem"); onClose(); }} />
    <MenuSep />
    <MenuItem label="Transformer en paragraphe" onClick={() => { editor.chain().focus().setParagraph().run(); onClose(); }} />
  </>
);

// ─── Paragraph Menu ──────────────────────────────────────
const ParagraphMenuItems = ({ editor, onClose }: { editor: Editor; onClose: () => void }) => (
  <>
    <MenuItem label="Couper" shortcut="Ctrl+X" onClick={() => { document.execCommand("cut"); onClose(); }} />
    <MenuItem label="Copier" shortcut="Ctrl+C" onClick={() => { document.execCommand("copy"); onClose(); }} />
    <MenuItem label="Coller" shortcut="Ctrl+V" onClick={() => { document.execCommand("paste"); onClose(); }} />
    <MenuSep />
    <MenuLabel>Style du paragraphe</MenuLabel>
    <MenuItem label="Titre 1" onClick={() => { editor.chain().focus().setHeading({ level: 1 }).run(); onClose(); }} />
    <MenuItem label="Titre 2" onClick={() => { editor.chain().focus().setHeading({ level: 2 }).run(); onClose(); }} />
    <MenuItem label="Titre 3" onClick={() => { editor.chain().focus().setHeading({ level: 3 }).run(); onClose(); }} />
    <MenuItem label="Citation" onClick={() => { editor.chain().focus().toggleBlockquote().run(); onClose(); }} />
    <MenuSep />
    <MenuLabel>Convertir en encadré</MenuLabel>
    <MenuItem label="📘 Note légale" onClick={() => {
      const el = window.getSelection()?.anchorNode?.parentElement?.closest("p");
      if (el) { el.className = "legal-note"; el.style.cssText = "background:rgba(59,130,246,0.08);border-left:4px solid #3b82f6;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:10pt;color:#374151;"; }
      onClose();
    }} />
    <MenuItem label="⚠️ Avertissement" onClick={() => {
      const el = window.getSelection()?.anchorNode?.parentElement?.closest("p");
      if (el) { el.className = "warning-note"; el.style.cssText = "background:#fff7ed;border-left:4px solid #f97316;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:10pt;color:#7c2d12;"; }
      onClose();
    }} />
    <MenuItem label="🔴 Important" onClick={() => {
      const el = window.getSelection()?.anchorNode?.parentElement?.closest("p");
      if (el) { el.className = "important-note"; el.style.cssText = "background:#fef2f2;border-left:4px solid #ef4444;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:10pt;color:#7f1d1d;"; }
      onClose();
    }} />
    <MenuSep />
    <MenuLabel>Alignement</MenuLabel>
    <MenuItem label="Gauche" onClick={() => { editor.chain().focus().setTextAlign("left").run(); onClose(); }} />
    <MenuItem label="Centrer" onClick={() => { editor.chain().focus().setTextAlign("center").run(); onClose(); }} />
    <MenuItem label="Droite" onClick={() => { editor.chain().focus().setTextAlign("right").run(); onClose(); }} />
    <MenuItem label="Justifier" onClick={() => { editor.chain().focus().setTextAlign("justify").run(); onClose(); }} />
    <MenuSep />
    <MenuItem label="Ligne horizontale" onClick={() => { editor.chain().focus().setHorizontalRule().run(); onClose(); }} />
  </>
);

// ─── Blockquote Menu ─────────────────────────────────────
const BlockquoteMenuItems = ({ editor, onClose }: { editor: Editor; onClose: () => void }) => (
  <>
    <MenuLabel>Encadré / Citation</MenuLabel>
    <MenuItem label="Transformer en paragraphe" onClick={() => { editor.chain().focus().toggleBlockquote().run(); onClose(); }} />
    <MenuSep />
    <MenuItem label="Couper" shortcut="Ctrl+X" onClick={() => { document.execCommand("cut"); onClose(); }} />
    <MenuItem label="Copier" shortcut="Ctrl+C" onClick={() => { document.execCommand("copy"); onClose(); }} />
  </>
);

// ─── HR Menu ─────────────────────────────────────────────
const HrMenuItems = ({ editor, onClose }: { editor: Editor; onClose: () => void }) => (
  <>
    <MenuLabel>Séparateur</MenuLabel>
    <MenuItem label="Supprimer le séparateur" onClick={() => { editor.chain().focus().deleteSelection().run(); onClose(); }} danger />
  </>
);

// ─── Variable Menu ───────────────────────────────────────
const VariableMenuItems = ({ editor, element, onClose }: { editor: Editor; element: HTMLElement; onClose: () => void }) => {
  const varName = element.getAttribute("data-variable") || element.textContent || "";
  return (
    <>
      <MenuLabel>Variable : {varName}</MenuLabel>
      <MenuItem label="Copier la variable" onClick={() => { navigator.clipboard.writeText(varName); onClose(); }} />
      <MenuItem label="Remplacer par du texte fixe" onClick={() => {
        const text = prompt("Texte de remplacement :", "");
        if (text !== null) {
          element.replaceWith(document.createTextNode(text));
        }
        onClose();
      }} />
      <MenuItem label="Supprimer la variable" onClick={() => { element.remove(); onClose(); }} danger />
    </>
  );
};

// ─── Column Menu ─────────────────────────────────────────
const ColumnMenuItems = ({ element, onClose, columnIndex }: { element: HTMLElement; onClose: () => void; columnIndex?: number }) => {
  const wrapper = element.closest(".doc-columns-wrapper") || element;
  const isWrapper = element.classList.contains("doc-columns-wrapper");
  const cols = wrapper.querySelectorAll(":scope > .doc-column");

  const addColumnAt = (position: "left" | "right") => {
    const col = document.createElement("div");
    col.className = "doc-column";
    col.style.cssText = "flex:1;min-width:0;";
    col.innerHTML = "<p>&nbsp;</p>";
    const refCol = isWrapper ? cols[0] : element;
    if (position === "left") {
      wrapper.insertBefore(col, refCol);
    } else {
      if (refCol.nextSibling) wrapper.insertBefore(col, refCol.nextSibling);
      else wrapper.appendChild(col);
    }
    wrapper.setAttribute("data-columns", String(wrapper.querySelectorAll(":scope > .doc-column").length));
    onClose();
  };

  const removeColumn = () => {
    if (cols.length <= 1) {
      const content = element.innerHTML;
      const parent = wrapper.parentElement;
      if (parent) {
        const div = document.createElement("div");
        div.innerHTML = content;
        parent.replaceChild(div, wrapper);
      }
    } else {
      element.remove();
      wrapper.setAttribute("data-columns", String(wrapper.querySelectorAll(":scope > .doc-column").length));
    }
    onClose();
  };

  const removeAllColumns = () => {
    const allContent = Array.from(cols).map(c => c.innerHTML).join("");
    const parent = wrapper.parentElement;
    if (parent) {
      const div = document.createElement("div");
      div.innerHTML = allContent;
      parent.replaceChild(div, wrapper);
    }
    onClose();
  };

  return (
    <>
      <MenuLabel>{isWrapper ? "Colonnes" : `Colonne ${(columnIndex || 0) + 1}`}</MenuLabel>
      {!isWrapper && (
        <>
          <MenuItem label="Ajouter colonne à gauche" onClick={() => addColumnAt("left")} />
          <MenuItem label="Ajouter colonne à droite" onClick={() => addColumnAt("right")} />
          <MenuItem label="Supprimer cette colonne" onClick={removeColumn} danger />
          <MenuSep />
          <MenuLabel>Largeur</MenuLabel>
          {["1", "2", "3"].map(f => (
            <MenuItem key={f} label={`Flex: ${f}`} onClick={() => { (element as HTMLElement).style.flex = f; onClose(); }} />
          ))}
          <MenuSep />
        </>
      )}
      <MenuItem label="Revenir à 1 colonne" onClick={removeAllColumns} />
      <MenuItem label="Supprimer le bloc colonnes" onClick={() => { wrapper.remove(); onClose(); }} danger />
    </>
  );
};

// ─── Legal Note / Callout Menu ───────────────────────────
const CalloutMenuItems = ({ element, onClose }: { element: HTMLElement; onClose: () => void }) => {
  const currentType = element.classList.contains("warning-note") ? "warning"
    : element.classList.contains("important-note") ? "important" : "legal";

  const changeType = (type: string) => {
    element.classList.remove("legal-note", "warning-note", "important-note");
    if (type === "legal") {
      element.classList.add("legal-note");
      element.style.cssText = "background:rgba(59,130,246,0.08);border-left:4px solid #3b82f6;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:10pt;color:#374151;";
    } else if (type === "warning") {
      element.classList.add("warning-note");
      element.style.cssText = "background:#fff7ed;border-left:4px solid #f97316;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:10pt;color:#7c2d12;";
    } else {
      element.classList.add("important-note");
      element.style.cssText = "background:#fef2f2;border-left:4px solid #ef4444;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:10pt;color:#7f1d1d;";
    }
    onClose();
  };

  return (
    <>
      <MenuLabel>Encadré</MenuLabel>
      <MenuLabel>Type</MenuLabel>
      <MenuItem label={`📘 Note légale${currentType === "legal" ? " ✓" : ""}`} onClick={() => changeType("legal")} />
      <MenuItem label={`⚠️ Avertissement${currentType === "warning" ? " ✓" : ""}`} onClick={() => changeType("warning")} />
      <MenuItem label={`🔴 Important${currentType === "important" ? " ✓" : ""}`} onClick={() => changeType("important")} />
      <MenuSep />
      <MenuItem label="Convertir en paragraphe" onClick={() => {
        const p = document.createElement("p");
        p.innerHTML = element.innerHTML;
        element.replaceWith(p);
        onClose();
      }} />
      <MenuItem label="Supprimer l'encadré" onClick={() => { element.remove(); onClose(); }} danger />
    </>
  );
};

// ─── Article Menu ────────────────────────────────────────
const ArticleMenuItems = ({ element, onClose }: { element: HTMLElement; onClose: () => void }) => {
  const moveArticle = (dir: "up" | "down") => {
    const sibling = dir === "up" ? element.previousElementSibling : element.nextElementSibling;
    if (sibling && sibling.classList.contains("article")) {
      if (dir === "up") element.parentElement?.insertBefore(element, sibling);
      else element.parentElement?.insertBefore(sibling, element);
    }
    onClose();
  };

  return (
    <>
      <MenuLabel>Article numéroté</MenuLabel>
      <MenuItem label="Déplacer vers le haut" onClick={() => moveArticle("up")} />
      <MenuItem label="Déplacer vers le bas" onClick={() => moveArticle("down")} />
      <MenuSep />
      <MenuItem label="Ajouter un article après" onClick={() => {
        const newArt = document.createElement("div");
        newArt.className = "article";
        newArt.innerHTML = '<span class="article-number">Art. X</span><div class="article-content"><span class="article-title">Titre</span><p>Contenu de l\'article.</p></div>';
        element.after(newArt);
        onClose();
      }} />
      <MenuSep />
      <MenuItem label="Convertir en paragraphe" onClick={() => {
        const p = document.createElement("p");
        p.innerHTML = element.textContent || "";
        element.replaceWith(p);
        onClose();
      }} />
      <MenuItem label="Supprimer cet article" onClick={() => { element.remove(); onClose(); }} danger />
    </>
  );
};

// ─── Info Row Menu ───────────────────────────────────────
const InfoRowMenuItems = ({ element, onClose }: { element: HTMLElement; onClose: () => void }) => {
  const moveRow = (dir: "up" | "down") => {
    const sibling = dir === "up" ? element.previousElementSibling : element.nextElementSibling;
    if (sibling) {
      if (dir === "up") element.parentElement?.insertBefore(element, sibling);
      else element.parentElement?.insertBefore(sibling, element);
    }
    onClose();
  };

  return (
    <>
      <MenuLabel>Ligne d'information</MenuLabel>
      <MenuItem label="Déplacer vers le haut" onClick={() => moveRow("up")} />
      <MenuItem label="Déplacer vers le bas" onClick={() => moveRow("down")} />
      <MenuSep />
      <MenuItem label="Ajouter une ligne après" onClick={() => {
        const row = document.createElement("div");
        row.className = "info-row";
        row.innerHTML = '<span class="info-label">Label :</span><span class="info-value">Valeur</span>';
        element.after(row);
        onClose();
      }} />
      <MenuSep />
      <MenuItem label="Supprimer cette ligne" onClick={() => { element.remove(); onClose(); }} danger />
    </>
  );
};

// ─── Signature Menu ──────────────────────────────────────
const SignatureMenuItems = ({ element, onClose }: { element: HTMLElement; onClose: () => void }) => (
  <>
    <MenuLabel>Bloc de signature</MenuLabel>
    <MenuItem label="Ajouter un signataire" onClick={() => {
      const block = document.createElement("div");
      block.className = "signature-block";
      block.innerHTML = '<p class="signature-role">TITRE</p><div class="signature-line"></div><p class="signature-field">Nom :</p><p class="signature-field">Date :</p>';
      const section = element.closest(".signature-section") || element;
      section.appendChild(block);
      onClose();
    }} />
    <MenuSep />
    <MenuLabel>Disposition</MenuLabel>
    <MenuItem label="Côte à côte" onClick={() => {
      const section = element.closest(".signature-section") || element;
      (section as HTMLElement).style.flexDirection = "row";
      onClose();
    }} />
    <MenuItem label="Empilés" onClick={() => {
      const section = element.closest(".signature-section") || element;
      (section as HTMLElement).style.flexDirection = "column";
      onClose();
    }} />
    <MenuSep />
    <MenuItem label="Supprimer ce signataire" onClick={() => {
      if (element.classList.contains("signature-block")) element.remove();
      onClose();
    }} danger />
  </>
);

// ─── Main Context Menu ──────────────────────────────────
interface EditorContextMenuProps {
  editor: Editor;
  editorRef: React.RefObject<HTMLDivElement>;
}

const EditorContextMenu = ({ editor, editorRef }: EditorContextMenuProps) => {
  const [menu, setMenu] = useState<{ pos: MenuPos; ctx: ContextInfo } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setMenu(null), []);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;

    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".ProseMirror")) return;
      e.preventDefault();

      const ctx = detectContext(target);

      let x = e.clientX;
      let y = e.clientY;
      const menuW = 260;
      const menuH = 400;
      if (x + menuW > window.innerWidth) x = window.innerWidth - menuW - 8;
      if (y + menuH > window.innerHeight) y = window.innerHeight - menuH - 8;
      if (x < 8) x = 8;
      if (y < 8) y = 8;

      setMenu({ pos: { x, y }, ctx });
    };

    el.addEventListener("contextmenu", handleContextMenu);
    return () => el.removeEventListener("contextmenu", handleContextMenu);
  }, [editorRef]);

  useEffect(() => {
    if (!menu) return;
    const handleClose = () => close();
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("click", handleClose);
    document.addEventListener("keydown", handleKey);
    document.addEventListener("scroll", handleClose, true);
    return () => {
      document.removeEventListener("click", handleClose);
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("scroll", handleClose, true);
    };
  }, [menu, close]);

  if (!menu) return null;

  const { pos, ctx } = menu;

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] min-w-[220px] max-w-[280px] max-h-[70vh] overflow-y-auto rounded-lg border bg-popover shadow-lg py-1 animate-in fade-in-0 zoom-in-95"
      style={{ top: pos.y, left: pos.x }}
      onClick={(e) => e.stopPropagation()}
    >
      {ctx.hasSelection && ctx.type !== "table-cell" && ctx.type !== "image" && (
        <>
          <SelectionGroup editor={editor} onClose={close} />
          {ctx.type !== "selection" && <MenuSep />}
        </>
      )}

      {ctx.type === "table-cell" && <TableCellMenuItems editor={editor} onClose={close} />}
      {ctx.type === "table" && <TableCellMenuItems editor={editor} onClose={close} />}
      {ctx.type === "image" && <ImageMenuItems editor={editor} element={ctx.element} onClose={close} />}
      {ctx.type === "link" && <LinkMenuItems editor={editor} element={ctx.element} onClose={close} />}
      {ctx.type === "heading" && <HeadingMenuItems editor={editor} headingLevel={ctx.headingLevel} onClose={close} />}
      {ctx.type === "list-item" && <ListItemMenuItems editor={editor} onClose={close} />}
      {ctx.type === "paragraph" && <ParagraphMenuItems editor={editor} onClose={close} />}
      {ctx.type === "blockquote" && <BlockquoteMenuItems editor={editor} onClose={close} />}
      {ctx.type === "hr" && <HrMenuItems editor={editor} onClose={close} />}
      {ctx.type === "variable" && <VariableMenuItems editor={editor} element={ctx.element} onClose={close} />}
      {ctx.type === "column" && <ColumnMenuItems element={ctx.element} onClose={close} columnIndex={ctx.columnIndex} />}
      {ctx.type === "column-wrapper" && <ColumnMenuItems element={ctx.element} onClose={close} />}
      {ctx.type === "legal-note" && <CalloutMenuItems element={ctx.element} onClose={close} />}
      {ctx.type === "article" && <ArticleMenuItems element={ctx.element} onClose={close} />}
      {ctx.type === "info-row" && <InfoRowMenuItems element={ctx.element} onClose={close} />}
      {ctx.type === "signature-block" && <SignatureMenuItems element={ctx.element} onClose={close} />}
      {(ctx.type === "default" || ctx.type === "selection") && !ctx.hasSelection && (
        <ParagraphMenuItems editor={editor} onClose={close} />
      )}
    </div>
  );
};

export default EditorContextMenu;
