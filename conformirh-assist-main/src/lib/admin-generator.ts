
import { supabase } from './supabase';
import { SYSTEM_TEMPLATES_CONFIG, MASTER_SYSTEM_PROMPT } from './templates-config';
import { getClaudeModel } from './generation-utils';
import markdownIt from 'markdown-it';
import { generateJSON } from '@tiptap/html';
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';

const md = new markdownIt({
  html: true,
  linkify: true,
  typographer: true
});

// Helper for TipTap conversion
export function markdownToTipTap(markdown: string) {
  const html = md.render(markdown);
  return generateJSON(html, [
    StarterKit,
    Underline,
    TextStyle,
    Color,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Table.configure({ resizable: true }),
    TableRow,
    TableCell,
    TableHeader,
  ]);
}

export function detectDocumentLayout(markdown: string): 'formal' | 'letter' | 'generic' {
  if (markdown.includes('Destinataire') || markdown.includes('Objet :')) return 'letter';
  if (markdown.startsWith('#')) return 'formal';
  return 'generic';
}

export function addDocumentStructure(markdown: string, template: any) {
  let final = '';

  // ── COVER PAGE ──
  if (template.needs_cover_page) {
    final += `# {{document_title}}\n\n`;
    final += `![Logo {{company_name}}]({{logo_url}})\n\n`;
    final += `**{{company_name}}**\n\n`;
    final += `*Document confidentiel, à usage interne*\n\n`;
    final += `Version 1.0, {{current_date}}\n\n`;
    final += `---\n\n`;
  }

  // ── TABLE OF CONTENTS ──
  if (template.needs_toc) {
    final += `## Table des matières\n\n`;
    const sections = markdown.match(/^## .+$/gm) || [];
    sections.forEach((s, i) => {
      final += `${i + 1}. ${s.replace('## ', '')}\n`;
    });
    final += `\n---\n\n`;
  }

  // ── MAIN CONTENT ──
  final += markdown;

  // ── SIGNATURE BLOCK ──
  final += `\n\n---\n\n`;
  final += `## Signatures\n\n`;
  final += `**Pour {{company_name}}**\n\n`;
  final += `Nom : {{hr_contact_name}}\n\n`;
  final += `Titre : [TITRE DU SIGNATAIRE]\n\n`;
  final += `Signature : ___________________________\n\n`;
  final += `Date : ________________________________\n\n\n`;
  final += `**Pour l'employé** *(si applicable)*\n\n`;
  final += `Nom : {{employee_name}}\n\n`;
  final += `Signature : ___________________________\n\n`;
  final += `Date : ________________________________\n\n\n`;

  // ── COMPLIANCE NOTES ──
  final += `> **Notes de conformité** — Ce document a été `;
  final += `généré par ConformiRH pour {{company_name}}, `;
  final += `conformément aux lois applicables au Québec et `;
  final += `au Canada. Il est recommandé de le faire réviser `;
  final += `par un avocat spécialisé en droit du travail ou `;
  final += `un CRHA avant utilisation. `;
  final += `Généré le {{current_date}}.\n`;

  return final;
}

async function callClaudeForTemplate(template: any) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  
  if (!apiKey) {
    throw new Error('VITE_ANTHROPIC_API_KEY non configurée');
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'dangerously-allow-browser': 'true'
    },
      body: JSON.stringify({
      model: getClaudeModel(),
      max_tokens: 4000,
      system: MASTER_SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `Génère un modèle complet de ${template.title} pour {{company_name}}, une PME québécoise.
${template.specific_instructions}
Structure attendue : ${template.structure}
Longueur cible : ${template.target_length}
Génère le document complet maintenant, en Markdown structuré, prêt à être utilisé tel quel.`
      }]
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Erreur API Claude');
  return data.content[0].text;
}

export async function generateAllSystemTemplates(progressCallback?: (msg: string) => void) {
  // Check if already generated
  const { count } = await supabase
    .from('document_templates')
    .select('id', { count: 'exact' })
    .eq('is_system_template', true);
  
  if (count && count >= 30) {
    progressCallback?.('Modèles déjà générés.');
    return;
  }

  for (const template of SYSTEM_TEMPLATES_CONFIG) {
    progressCallback?.(`Génération : ${template.title}...`);

    try {
      // 1. Call Claude API
      const markdown = await callClaudeForTemplate(template);

      // 2. Post-process
      const structured = addDocumentStructure(markdown, template);

      // 3. Convert to TipTap JSON
      const layoutType = detectDocumentLayout(structured);
      const tiptapJson = markdownToTipTap(structured);

      // 4. Save to Supabase
      const { error } = await supabase.from('document_templates').insert({
        user_id: null,
        is_system_template: true,
        document_type: template.document_type,
        title: template.title,
        description: template.description,
        content_markdown: structured,
        tiptap_json: tiptapJson,
        layout_type: layoutType,
        is_mandatory: template.is_mandatory,
        law_reference: template.law_reference,
        law_note: template.law_note,
        header_left: '{{company_name}}',
        header_center: '',
        header_right: '{{document_type}}',
        footer_left: 'ConformiRH — {{current_date}}',
        footer_center: 'Page {{page_number}}',
        footer_right: '⚠️ À réviser par un professionnel',
        header_separator: 'thick',
        footer_separator: 'thin',
        dynamic_parts_applied: false,
        generated_at: new Date().toISOString(),
        version: 1,
      });

      if (error) throw error;
      progressCallback?.(`✅ ${template.title} enregistré.`);
    } catch (err: any) {
      console.error(`Erreur pour ${template.title}:`, err);
      progressCallback?.(`❌ Erreur pour ${template.title}: ${err.message}`);
    }

    // Delay to avoid rate limits
    await new Promise(r => setTimeout(r, 2000));
  }

  progressCallback?.('Génération terminée.');
}
