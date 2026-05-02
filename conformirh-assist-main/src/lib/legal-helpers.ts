import type { Company } from '@/types/database';

/** Salaires minimums indicatifs (à mettre à jour annuellement, ex. 1er mai). */
export function getCurrentMinWage(province: string | null | undefined): number {
  const wages: Record<string, number> = {
    QC: 15.75,
    ON: 17.2,
    BC: 17.4,
    AB: 15.0,
    MB: 15.8,
    default: 15.75,
  };
  const key = (province || 'QC').toUpperCase();
  return wages[key] ?? wages['default'];
}

export function toHourlyRate(amount: number, frequency: string | null | undefined): number {
  switch (frequency) {
    case 'horaire':
      return amount;
    case 'hebdomadaire':
      return amount / 40;
    case 'annuel':
      return amount / 52 / 40;
    default:
      return amount;
  }
}

export function extractLawsFromMarkdown(markdown: string): string[] {
  const laws: string[] = [];
  const patterns = [
    /LNT,?\s*art\.?\s*[\d.]+/gi,
    /LSST,?\s*art\.?\s*[\d.]+/gi,
    /LATMP,?\s*art\.?\s*[\d.]+/gi,
    /Loi\s*25/gi,
    /C\.c\.Q\.?/gi,
    /Charte\s*QC/gi,
    /Code\s*canadien/gi,
    /LPRPDE/gi,
  ];
  patterns.forEach((p) => {
    const matches = markdown.match(p) || [];
    laws.push(...matches);
  });
  return [...new Set(laws)];
}

export function checkNeedsReview(markdown: string, company: Company): boolean {
  const highRiskKeywords = [
    'non-concurrence',
    'non-sollicitation',
    'clause de non-compétition',
    'congédiement',
    "fin d'emploi",
    'travailleur étranger',
    'convention collective',
  ];
  const lower = markdown.toLowerCase();
  return (
    highRiskKeywords.some((kw) => lower.includes(kw.toLowerCase())) ||
    company.legal_jurisdiction === 'federal_ca'
  );
}
