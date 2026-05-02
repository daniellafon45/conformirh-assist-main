import type { DocumentStatus } from '@/types/database';
import { supabase } from '@/lib/supabase';
import { getBrandColors } from '@/lib/brand-colors';
import { addDocumentStructure, detectDocumentLayout, markdownToTipTap } from '@/lib/admin-generator';
import { SYSTEM_TEMPLATES_CONFIG } from '@/lib/templates-config';
import { getDocumentTypeInfo } from '@/lib/document-types';
import { jobDocumentTypeToSnake } from '@/lib/generation-utils';
import {
  loadJobData,
  loadCompanyData,
  loadUserPrefs,
  loadActiveAdminPrompts,
  loadActiveAdminTrainingDocs,
  loadGlobalTrainingInstructions,
  loadUserRefDocs,
  loadUserCustomClauses,
  loadSystemTemplate,
} from '@/lib/generation-loaders';
import { runResearchPhase, runGenerationPhase } from '@/lib/generation-phases';
import { resolveHeaderFooter } from '@/lib/resolve-header-footer';
import { extractLawsFromMarkdown, checkNeedsReview } from '@/lib/legal-helpers';
import { generatePDF } from '@/lib/pdf-docraptor';
import { generateDOCX } from '@/lib/docx-export';
import { uploadGeneratedFile } from '@/lib/document-storage';

function getTemplateForStructure(documentTypeUi: string) {
  const snake = jobDocumentTypeToSnake(documentTypeUi);
  const cfg = SYSTEM_TEMPLATES_CONFIG.find((t) => t.document_type === snake);
  if (cfg) return cfg;
  return {
    needs_cover_page: false,
    needs_toc: false,
    title: getDocumentTypeInfo(documentTypeUi)?.title || 'Document',
  };
}

export async function updateDocStatus(docId: string, status: DocumentStatus, message?: string) {
  await supabase
    .from('job_documents')
    .update({
      status,
      status_message: message ?? null,
    })
    .eq('id', docId);
}

export async function runFullDocumentGeneration(
  docId: string,
  jobId: string,
  userId: string,
  documentTypeUi: string,
  options?: { skipPdf?: boolean; skipDocx?: boolean }
) {
  const skipPdf = options?.skipPdf ?? !import.meta.env.VITE_DOCRAPTOR_API_KEY;
  const skipDocx = options?.skipDocx ?? false;

  try {
    const jobData = await loadJobData(jobId);
    if (!jobData) throw new Error('Job introuvable');

    const [company, prefs, adminPrompts, adminTrainingDocs, globalTrainingInstructions, refDocs, customClauses, systemTemplate] =
      await Promise.all([
        loadCompanyData(userId),
        loadUserPrefs(userId),
        loadActiveAdminPrompts(documentTypeUi),
        loadActiveAdminTrainingDocs(),
        loadGlobalTrainingInstructions(),
        loadUserRefDocs(userId, { jobId, companyId: jobData.company_id }),
        loadUserCustomClauses(userId, documentTypeUi),
        loadSystemTemplate(documentTypeUi),
      ]);

    if (!company) throw new Error('Profil entreprise introuvable');

    const apiKey = prefs?.custom_api_key || null;
    const brandColors = await getBrandColors(company, prefs);

    await updateDocStatus(docId, 'researching', '🔍 Recherche des meilleures pratiques...');
    const researchSummary = await runResearchPhase(documentTypeUi, jobData, company, apiKey);

    await updateDocStatus(docId, 'generating', '✍️ Rédaction du document...');
    const markdown = await runGenerationPhase(
      documentTypeUi,
      jobData,
      company,
      researchSummary,
      systemTemplate,
      prefs,
      adminPrompts,
      adminTrainingDocs,
      globalTrainingInstructions,
      refDocs,
      customClauses,
      brandColors,
      apiKey
    );

    const structTpl = getTemplateForStructure(documentTypeUi);
    const structured = addDocumentStructure(markdown, structTpl);

    const resolved = resolveHeaderFooter({}, prefs, company, jobData);

    await updateDocStatus(docId, 'converting', '📄 Mise en forme du document...');
    const layout = detectDocumentLayout(structured);
    const tiptapJson = markdownToTipTap(structured);

    let pdfUrl: string | null = null;
    let docxUrl: string | null = null;

    if (!skipPdf) {
      try {
        await updateDocStatus(docId, 'exporting_pdf', '📕 Génération du PDF...');
        const pdfBuffer = await generatePDF(structured, resolved, company, brandColors);
        pdfUrl = await uploadGeneratedFile(pdfBuffer, userId, docId, 'pdf');
      } catch (e) {
        console.warn('Export PDF ignoré:', e);
      }
    }

    if (!skipDocx) {
      try {
        await updateDocStatus(docId, 'exporting_docx', '📘 Génération du fichier Word...');
        const docxBuf = await generateDOCX(tiptapJson as Parameters<typeof generateDOCX>[0], resolved, company, brandColors);
        docxUrl = await uploadGeneratedFile(docxBuf, userId, docId, 'docx');
      } catch (e) {
        console.warn('Export DOCX ignoré:', e);
      }
    }

    const laws = extractLawsFromMarkdown(structured);

    await supabase
      .from('job_documents')
      .update({
        content_markdown: structured,
        tiptap_json: tiptapJson,
        layout_type: layout,
        status: 'complete',
        status_message: '✅ Document prêt',
        pdf_url: pdfUrl,
        docx_url: docxUrl,
        brand_primary_color: brandColors.primary,
        brand_secondary_color: brandColors.secondary,
        header_left: resolved.header.left,
        header_center: resolved.header.center,
        header_right: resolved.header.right,
        footer_left: resolved.footer.left,
        footer_center: resolved.footer.center,
        footer_right: resolved.footer.right,
        laws_applied: laws,
        needs_legal_review: checkNeedsReview(structured, company),
        generated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', docId);
  } catch (error) {
    await supabase
      .from('job_documents')
      .update({
        status: 'error',
        status_message: error instanceof Error ? error.message : 'Erreur de génération',
      })
      .eq('id', docId);
    throw error;
  }
}
