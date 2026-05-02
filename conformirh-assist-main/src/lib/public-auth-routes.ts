/** Routes sans session « pleine » app : thème bleu fixe, pas de préférences profil. */
export const PUBLIC_AUTH_ROUTES = [
  '/login',
  '/signup',
  '/verify-email',
  '/verify-2fa',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
  '/admin/login',
] as const;

export function isPublicAuthPathname(pathname: string): boolean {
  return PUBLIC_AUTH_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}
