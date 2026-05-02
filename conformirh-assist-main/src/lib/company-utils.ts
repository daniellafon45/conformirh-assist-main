import type { Company } from '@/types/database';

/** Les UUID peuvent différer en casse selon la source ; évite un mismatch Select / profil. */
export function findCompanyByProfileId(
  companies: Company[],
  profileCompanyId: string | null | undefined,
): Company | null {
  if (profileCompanyId == null || profileCompanyId === '') return null;
  const needle = String(profileCompanyId).toLowerCase();
  return companies.find((c) => c.id.toLowerCase() === needle) ?? null;
}
