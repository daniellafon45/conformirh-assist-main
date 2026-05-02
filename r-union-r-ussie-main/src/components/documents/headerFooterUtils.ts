/**
 * Resolves template tokens in header/footer HTML for export (PDF/Word).
 */
export function resolveTokensForExport(
  html: string,
  opts: {
    logo?: string | null;
    companyName?: string;
    website?: string;
    address?: string;
    phone?: string;
    email?: string;
  }
): string {
  const now = new Date();
  let result = html;
  const logoHtml = opts.logo
    ? `<img src="${opts.logo}" style="max-height:50px;max-width:180px;object-fit:contain" />`
    : "";
  result = result.replace(/\{\{LOGO\}\}/g, logoHtml);
  result = result.replace(/\{\{NOM_ENTREPRISE\}\}/g, opts.companyName || "");
  result = result.replace(/\{\{ADRESSE\}\}/g, opts.address || "");
  result = result.replace(/\{\{TELEPHONE\}\}/g, opts.phone || "");
  result = result.replace(/\{\{EMAIL\}\}/g, opts.email || "");
  result = result.replace(/\{\{SITE_WEB\}\}/g, opts.website || "");
  result = result.replace(/\{\{DATE_GENERATION\}\}/g, now.toLocaleDateString("fr-CA"));
  result = result.replace(/\{\{ANNEE\}\}/g, String(now.getFullYear()));
  result = result.replace(/\{\{PAGE_ACTUELLE\}\}/g, "1");
  result = result.replace(/\{\{TOTAL_PAGES\}\}/g, "1");
  result = result.replace(/\{\{REF_DOCUMENT\}\}/g, "");
  result = result.replace(/\{\{VERSION\}\}/g, "v1.0");
  result = result.replace(/\{\{NOM_EMPLOYE\}\}/g, "");
  result = result.replace(/\{\{CONFIDENTIEL\}\}/g, "CONFIDENTIEL");
  result = result.replace(/\{\{DATE_SIGNATURE\}\}/g, "____________________");
  result = result.replace(/\{\{DEPARTEMENT\}\}/g, "");
  // Clean up token badge spans if any remain
  result = result.replace(/<span[^>]*contenteditable="false"[^>]*>(.*?)<\/span>/g, "$1");
  return result;
}
