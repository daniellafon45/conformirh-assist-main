import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  Header,
  Footer,
  PageNumber,
  ShadingType,
} from 'docx';
import type { BrandColors } from '@/lib/brand-colors';
import type { ResolvedHeaderFooter } from '@/lib/resolve-header-footer';

type TipTapNode = {
  type: string;
  attrs?: { level?: number };
  content?: TipTapNode[];
  text?: string;
  marks?: { type: string }[];
};

function hexToDocxColor(hex: string): string {
  return hex.replace('#', '').toUpperCase().padEnd(6, '0').slice(0, 6);
}

function extractPlainText(node: TipTapNode): string {
  if (node.type === 'text' && node.text != null) return node.text;
  if (node.content) return node.content.map(extractPlainText).join('');
  return '';
}

function textRunsFromContent(
  nodes: TipTapNode[] | undefined,
  defaultColor: string
): TextRun[] {
  if (!nodes?.length) return [new TextRun({ text: '' })];
  const runs: TextRun[] = [];
  for (const n of nodes) {
    if (n.type === 'text' && n.text != null) {
      const bold = n.marks?.some((m) => m.type === 'bold');
      const italics = n.marks?.some((m) => m.type === 'italic');
      const underline = n.marks?.some((m) => m.type === 'underline');
      runs.push(
        new TextRun({
          text: n.text,
          font: 'Times New Roman',
          size: 22,
          bold,
          italics,
          underline: underline ? {} : undefined,
          color: bold ? defaultColor : undefined,
        })
      );
    } else if (n.content) {
      runs.push(...textRunsFromContent(n.content, defaultColor));
    }
  }
  return runs.length ? runs : [new TextRun({ text: '' })];
}

export function convertTipTapToDocx(
  tiptapJson: { content?: TipTapNode[] } | null,
  brandColors: BrandColors
): Paragraph[] {
  const nodes = tiptapJson?.content || [];
  const results: Paragraph[] = [];
  const primary = hexToDocxColor(brandColors.primary);

  const walk = (node: TipTapNode) => {
    switch (node.type) {
      case 'heading': {
        const level = node.attrs?.level || 1;
        const hl =
          level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3;
        results.push(
          new Paragraph({
            heading: hl,
            children: textRunsFromContent(node.content, primary),
          })
        );
        break;
      }
      case 'paragraph':
        results.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            children: textRunsFromContent(node.content, primary),
          })
        );
        break;
      case 'horizontalRule':
        results.push(
          new Paragraph({
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 4, color: primary },
            },
            children: [],
          })
        );
        break;
      case 'bulletList':
      case 'orderedList':
        (node.content || []).forEach((item, idx) => {
          const prefix = node.type === 'bulletList' ? '• ' : `${idx + 1}. `;
          const text = extractPlainText(item);
          results.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: prefix + text,
                  font: 'Times New Roman',
                  size: 22,
                }),
              ],
            })
          );
        });
        break;
      case 'blockquote':
        (node.content || []).forEach((p) => {
          if (p.type === 'paragraph') {
            const t = extractPlainText(p);
            results.push(
              new Paragraph({
                shading: { fill: 'FEF3C7', type: ShadingType.CLEAR },
                border: {
                  left: { style: BorderStyle.SINGLE, size: 12, color: 'F59E0B' },
                },
                children: [
                  new TextRun({
                    text: t,
                    font: 'Times New Roman',
                    size: 20,
                    italics: true,
                  }),
                ],
              })
            );
          }
        });
        break;
      default:
        break;
    }
  };

  nodes.forEach(walk);
  return results.length ? results : [new Paragraph({ children: [new TextRun({ text: '' })] })];
}

export async function generateDOCX(
  tiptapJson: { content?: TipTapNode[] },
  resolved: ResolvedHeaderFooter,
  _company: { name: string; logo_url?: string | null },
  brandColors: BrandColors
): Promise<Uint8Array> {
  const children = convertTipTapToDocx(tiptapJson, brandColors);
  const primary = hexToDocxColor(brandColors.primary);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: resolved.header.left,
                    font: 'Arial',
                    size: 18,
                    color: primary,
                    bold: true,
                  }),
                  new TextRun({
                    text: '\t\t' + resolved.header.right,
                    font: 'Arial',
                    size: 18,
                    color: '9CA3AF',
                  }),
                ],
                border: {
                  bottom: { style: BorderStyle.SINGLE, size: 6, color: primary },
                },
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: resolved.footer.left + '\t',
                    font: 'Arial',
                    size: 16,
                    color: '9CA3AF',
                  }),
                  new TextRun({ text: 'Page ', font: 'Arial', size: 16, color: '9CA3AF' }),
                  new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 16, color: '9CA3AF' }),
                  new TextRun({ text: ' / ', font: 'Arial', size: 16, color: '9CA3AF' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Arial', size: 16, color: '9CA3AF' }),
                ],
                border: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'E5E7EB' },
                },
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf);
}
