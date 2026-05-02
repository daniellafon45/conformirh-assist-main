/** Convertit du texte brut en HTML sûr pour TipTap (setContent). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Découpe en blocs (double saut de ligne), détecte titres (MAJUSCULES longues ou numérotés).
 */
export function convertTextToEditorHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '<p></p>';

  const paragraphs = trimmed.split(/\n{2,}/);
  const parts: string[] = [];

  for (const block of paragraphs) {
    const line = block.trim();
    if (!line) continue;

    const singleLine = line.replace(/\n+/g, ' ').trim();
    const isAllCapsHeading =
      /^[A-ZÀÂÇÉÈÊËÎÏÔÙÛÜ0-9\s\-–—:.,]{8,}$/.test(singleLine) &&
      /[A-ZÀÂÇÉÈÊËÎÏÔÙÛÜ]/.test(singleLine) &&
      singleLine.length < 200;
    const isNumberedHeading = /^\d+\.\s+[A-Za-zÀ-ÿ]/.test(singleLine);

    if (isAllCapsHeading || isNumberedHeading) {
      parts.push(`<h2>${escapeHtml(singleLine)}</h2>`);
    } else {
      const withBreaks = escapeHtml(line).replace(/\n/g, '<br/>');
      parts.push(`<p>${withBreaks}</p>`);
    }
  }

  return parts.length ? parts.join('') : '<p></p>';
}
