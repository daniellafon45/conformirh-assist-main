import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Image from "@tiptap/extension-image";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import FontFamily from "@tiptap/extension-font-family";
import { Node, mergeAttributes } from "@tiptap/core";
import { useEffect, useRef } from "react";
import EditorToolbar from "@/components/editor/EditorToolbar";
import EditorContextMenu from "@/components/editor/EditorContextMenu";

// Custom node to preserve arbitrary div elements with classes/styles from AI-generated HTML
const DocumentDiv = Node.create({
  name: "documentDiv",
  group: "block",
  content: "block*",
  defining: true,

  addAttributes() {
    return {
      class: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("class"),
      },
      style: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("style"),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[class]" }, { tag: "div[style]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes), 0];
  },
});

// Custom node to preserve span elements with classes/styles
const DocumentSpan = Node.create({
  name: "documentSpan",
  group: "inline",
  content: "inline*",
  inline: true,

  addAttributes() {
    return {
      class: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("class"),
      },
      style: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("style"),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[class]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

interface RichTextEditorProps {
  content: string;
  onChange?: (html: string) => void;
  editable?: boolean;
  brandColors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    font?: string;
  };
}

// Custom TableCell with background attribute
const CustomTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
        renderHTML: (attributes: any) => {
          if (!attributes.backgroundColor) return {};
          return { style: `background-color: ${attributes.backgroundColor}` };
        },
      },
      borderColor: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.borderColor || null,
        renderHTML: (attributes: any) => {
          if (!attributes.borderColor) return {};
          return { style: `border-color: ${attributes.borderColor}` };
        },
      },
    };
  },
});

const CustomTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
        renderHTML: (attributes: any) => {
          if (!attributes.backgroundColor) return {};
          return { style: `background-color: ${attributes.backgroundColor}` };
        },
      },
    };
  },
});

// Custom TextStyle with fontSize support
const CustomTextStyle = TextStyle.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      fontSize: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.fontSize || null,
        renderHTML: (attributes: any) => {
          if (!attributes.fontSize) return {};
          return { style: `font-size: ${attributes.fontSize}` };
        },
      },
      lineHeight: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.lineHeight || null,
        renderHTML: (attributes: any) => {
          if (!attributes.lineHeight) return {};
          return { style: `line-height: ${attributes.lineHeight}` };
        },
      },
    };
  },
});

const RichTextEditor = ({ content, onChange, editable = true, brandColors }: RichTextEditorProps) => {
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Le document apparaîtra ici..." }),
      Table.configure({ resizable: true, allowTableNodeSelection: true }),
      TableRow,
      CustomTableCell,
      CustomTableHeader,
      Image.configure({ inline: false, allowBase64: true }),
      CustomTextStyle,
      Color,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, HTMLAttributes: { class: "text-primary underline cursor-pointer" } }),
      Subscript,
      Superscript,
      TaskList,
      TaskItem.configure({ nested: true }),
      DocumentDiv,
      DocumentSpan,
    ],
    content,
    editable,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, false as any);
    }
  }, [content, editor]);

  if (!editor) return null;

  return (
    <div
      ref={editorContainerRef}
      className="border rounded-lg overflow-hidden bg-card"
      style={{
        '--doc-brand-primary': brandColors?.primary || '#1e3a5f',
        '--doc-brand-secondary': brandColors?.secondary || '#4a5568',
        '--doc-brand-accent': brandColors?.accent || '#3b82f6',
        '--doc-brand-font': brandColors?.font || 'Calibri, Arial, sans-serif',
      } as React.CSSProperties}
    >
      {editable && <EditorToolbar editor={editor} />}

      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none p-5 min-h-[400px] focus:outline-none
          [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[380px]
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-muted-foreground
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none
          [&_.ProseMirror_table]:border-collapse [&_.ProseMirror_table]:w-full [&_.ProseMirror_table]:border [&_.ProseMirror_table]:border-border
          [&_.ProseMirror_td]:border [&_.ProseMirror_td]:border-border [&_.ProseMirror_td]:p-2 [&_.ProseMirror_td]:min-w-[60px]
          [&_.ProseMirror_th]:border [&_.ProseMirror_th]:border-border [&_.ProseMirror_th]:p-2 [&_.ProseMirror_th]:bg-muted/50 [&_.ProseMirror_th]:font-semibold
          [&_.ProseMirror_img]:max-w-full [&_.ProseMirror_img]:h-auto [&_.ProseMirror_img]:rounded-md [&_.ProseMirror_img]:my-2
          [&_.ProseMirror_.selectedCell]:bg-primary/10
          [&_.ProseMirror_ul[data-type=taskList]]:list-none [&_.ProseMirror_ul[data-type=taskList]]:pl-0
          [&_.ProseMirror_ul[data-type=taskList]_li]:flex [&_.ProseMirror_ul[data-type=taskList]_li]:items-start [&_.ProseMirror_ul[data-type=taskList]_li]:gap-2
          [&_.ProseMirror_ul[data-type=taskList]_input]:mt-1
          [&_.ProseMirror_.tableWrapper]:overflow-x-auto [&_.ProseMirror_.tableWrapper]:my-3
          [&_.ProseMirror_.column-resize-handle]:bg-primary/50 [&_.ProseMirror_.column-resize-handle]:w-[2px]
          [&_.ProseMirror_.resize-cursor]:cursor-col-resize
          [&_.ProseMirror_blockquote]:border-l-4 [&_.ProseMirror_blockquote]:border-primary/30 [&_.ProseMirror_blockquote]:pl-4 [&_.ProseMirror_blockquote]:bg-muted/20 [&_.ProseMirror_blockquote]:py-2 [&_.ProseMirror_blockquote]:rounded-r
          [&_.ProseMirror_hr]:border-border [&_.ProseMirror_hr]:my-4
          [&_.ProseMirror_.variable-token]:bg-primary/10 [&_.ProseMirror_.variable-token]:text-primary [&_.ProseMirror_.variable-token]:px-1.5 [&_.ProseMirror_.variable-token]:py-0.5 [&_.ProseMirror_.variable-token]:rounded [&_.ProseMirror_.variable-token]:text-xs [&_.ProseMirror_.variable-token]:font-mono [&_.ProseMirror_.variable-token]:border [&_.ProseMirror_.variable-token]:border-primary/20
        "
      />

      {editable && <EditorContextMenu editor={editor} editorRef={editorContainerRef} />}
    </div>
  );
};

export default RichTextEditor;
