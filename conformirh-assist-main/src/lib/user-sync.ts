
import { supabase } from './supabase';
import { markdownToTipTap, detectDocumentLayout } from './admin-generator';
import { getBrandColors } from './brand-colors';

export async function syncTemplatesToCompany(userId: string, companyId: string): Promise<number> {
  const { data: adminTemplates, error: fetchErr } = await supabase
    .from('document_templates')
    .select('*')
    .eq('is_system_template', true)
    .or('is_archived.is.null,is_archived.eq.false');
  if (fetchErr) throw fetchErr;
  if (!adminTemplates?.length) return 0;

  const { data: existing, error: existingErr } = await supabase
    .from('document_templates')
    .select('admin_template_id')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .eq('is_system_template', false)
    .not('admin_template_id', 'is', null);
  if (existingErr) throw existingErr;

  const alreadyCopied = new Set((existing || []).map((e: any) => String(e.admin_template_id)));
  const toCopy = (adminTemplates || []).filter((t: any) => !alreadyCopied.has(String(t.id)));
  if (toCopy.length === 0) return 0;

  const [{ data: company, error: companyErr }, { data: prefs, error: prefsErr }] = await Promise.all([
    supabase.from('companies').select('*').eq('id', companyId).single(),
    supabase.from('user_ai_preferences').select('*').eq('user_id', userId).eq('company_id', companyId).maybeSingle(),
  ]);
  if (companyErr) throw companyErr;
  if (prefsErr) throw prefsErr;

  const brandColors = await getBrandColors(company, prefs || null);
  const vars: Record<string, string> = {
    '{{company_name}}': company?.name || '[NOM DE L\'ENTREPRISE]',
    '{{company_address}}': company?.address || '[ADRESSE]',
    '{{company_phone}}': prefs?.company_phone || '[TÉLÉPHONE]',
    '{{company_website}}': (company as { website_url?: string | null })?.website_url || prefs?.company_website || '[SITE WEB]',
    '{{hr_contact_name}}': company?.hr_contact_name || '[RESPONSABLE RH]',
    '{{hr_contact_email}}': company?.hr_contact_email || '[EMAIL RH]',
    '{{prp_name}}': company?.prp_responsible_name || '[RESPONSABLE PRP]',
    '{{prp_title}}': company?.prp_responsible_title || '[TITRE PRP]',
    '{{prp_email}}': company?.prp_responsible_email || '[EMAIL PRP]',
    '{{province}}': company?.province || 'Québec',
    '{{current_date}}': new Date().toLocaleDateString('fr-CA'),
    '{{current_year}}': String(new Date().getFullYear()),
    '{{logo_url}}': company?.logo_url || '',
    '{{primary_color}}': brandColors.primary,
    '{{secondary_color}}': brandColors.secondary,
  };

  const headerLeft = prefs?.default_header_left || company?.name || '{{company_name}}';
  const headerCenter = prefs?.default_header_center || '';
  const headerRight = prefs?.default_header_right || '{{document_type}}';
  const footerLeft = prefs?.default_footer_left || `ConformiRH — ${new Date().toLocaleDateString('fr-CA')}`;
  const footerCenter = prefs?.default_footer_center || 'Page {{page_number}}';
  const footerRight = prefs?.default_footer_right || '⚠️ À réviser par un professionnel';

  let copied = 0;
  for (const template of toCopy as any[]) {
    let content = template.content_markdown || '';
    Object.entries({ ...vars, '{{document_title}}': template.title || '' }).forEach(([k, v]) => {
      content = content.replaceAll(k, v);
    });

    const layoutType = detectDocumentLayout(content);
    const tiptapJson = markdownToTipTap(content);
    const { error: insErr } = await supabase.from('document_templates').insert({
      user_id: userId,
      company_id: companyId,
      admin_template_id: template.id,
      document_type: template.document_type,
      title: template.title,
      description: template.description,
      content_markdown: content,
      tiptap_json: tiptapJson,
      layout_type: layoutType,
      is_system_template: false,
      is_user_created: false,
      is_archived: false,
      is_mandatory: template.is_mandatory,
      law_reference: template.law_reference,
      law_note: template.law_note,
      brand_primary_color: brandColors.primary,
      brand_secondary_color: brandColors.secondary,
      logo_url: company?.logo_url || null,
      header_left: headerLeft,
      header_center: headerCenter,
      header_right: headerRight,
      footer_left: footerLeft,
      footer_center: footerCenter,
      footer_right: footerRight,
      header_separator: prefs?.header_separator || 'thick',
      footer_separator: prefs?.footer_separator || 'thin',
      dynamic_parts_applied: true,
      generated_at: new Date().toISOString(),
      version: 1,
    });
    if (insErr) throw insErr;
    copied++;
  }

  await supabase.from('library_company_folders').upsert(
    { user_id: userId, company_id: companyId, folder_name: company?.name || 'Bibliothèque' } as any,
    { onConflict: 'user_id,company_id' }
  );
  return copied;
}

export async function syncNewAdminTemplates(userId: string): Promise<number> {
  const { data: companies, error } = await supabase
    .from('companies')
    .select('id')
    .eq('user_id', userId);
  if (error) throw error;

  let total = 0;
  for (const c of companies || []) {
    total += await syncTemplatesToCompany(userId, (c as any).id);
  }
  return total;
}

export async function syncTemplatesToUserProfile(userId: string, progressCallback?: (msg: string) => void) {
  try {
    progressCallback?.('📚 Synchronisation de votre bibliothèque...');
    const total = await syncNewAdminTemplates(userId);
    progressCallback?.(total > 0 ? `✅ ${total} modèles ajoutés` : '✅ Bibliothèque déjà à jour');
  } catch (err: any) {
    console.error('Sync error:', err);
    throw err;
  }
}
