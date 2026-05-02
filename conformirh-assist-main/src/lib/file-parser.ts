import * as mammoth from 'mammoth';
import {
  getDocument,
  GlobalWorkerOptions,
  PDFWorker,
  version as pdfjsVersion,
} from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import PdfWorkerConstructor from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';

// Repli (fake worker) si besoin — même fichier que le worker Vite
GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PDF_CMAP_URL = `https://unpkg.com/pdfjs-dist@${pdfjsVersion}/cmaps/`;
const PDF_STANDARD_FONTS_URL = `https://unpkg.com/pdfjs-dist@${pdfjsVersion}/standard_fonts/`;

export async function extractTextFromFile(file: File): Promise<string> {
  const fileType = file.type;
  const name = file.name.toLowerCase();

  if (fileType === 'application/pdf' || name.endsWith('.pdf')) {
    return extractTextFromPdf(file);
  } else if (
    fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    file.name.endsWith('.docx')
  ) {
    return extractTextFromDocx(file);
  } else if (fileType === 'text/plain' || file.name.endsWith('.txt')) {
    return extractTextFromTxt(file);
  } else {
    throw new Error('Type de fichier non supporté. Veuillez utiliser PDF, DOCX ou TXT.');
  }
}

async function extractTextFromTxt(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier TXT'));
    reader.readAsText(file);
  });
}

async function extractTextFromDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  } catch (error) {
    console.error('Erreur Mammoth:', error);
    throw new Error("Erreur lors de l'extraction");
  }
}

async function loadPdfAndExtractText(data: Uint8Array): Promise<string> {
  const workerInstance = new PdfWorkerConstructor();
  const loadingTask = getDocument({
    data,
    worker: PDFWorker.create({ port: workerInstance }),
    useSystemFonts: true,
    useWorkerFetch: true,
    cMapUrl: PDF_CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: PDF_STANDARD_FONTS_URL,
  });

  try {
    const pdf = await loadingTask.promise;

    let text = '';
    const numPages = pdf.numPages;
    const pagesToRead = Math.min(numPages, 20);

    for (let i = 1; i <= pagesToRead; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => ('str' in item ? item.str : '')).join(' ');
      text += pageText + '\n\n';
    }

    return text;
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      /* ignore */
    }
    workerInstance.terminate();
  }
}

/**
 * Sans worker dédié Vite : utile si l’instanciation ?worker échoue dans un environnement particulier.
 */
async function loadPdfAndExtractTextDefaultWorker(data: Uint8Array): Promise<string> {
  const loadingTask = getDocument({
    data,
    useSystemFonts: true,
    useWorkerFetch: true,
    cMapUrl: PDF_CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: PDF_STANDARD_FONTS_URL,
  });

  try {
    const pdf = await loadingTask.promise;
    let text = '';
    const numPages = pdf.numPages;
    const pagesToRead = Math.min(numPages, 20);

    for (let i = 1; i <= pagesToRead; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => ('str' in item ? item.str : '')).join(' ');
      text += pageText + '\n\n';
    }

    return text;
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      /* ignore */
    }
  }
}

/** Dernier recours : pas de fetch cmaps/polices externes (réseau / pare-feu). */
async function loadPdfAndExtractTextMinimal(data: Uint8Array): Promise<string> {
  const loadingTask = getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
  });

  try {
    const pdf = await loadingTask.promise;
    let text = '';
    const pagesToRead = Math.min(pdf.numPages, 20);

    for (let i = 1; i <= pagesToRead; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => ('str' in item ? item.str : '')).join(' ');
      text += pageText + '\n\n';
    }

    return text;
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      /* ignore */
    }
  }
}

async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  // Copie : getDocument peut transférer le buffer au worker et le détacher
  const data = new Uint8Array(arrayBuffer.slice(0));

  try {
    return await loadPdfAndExtractText(data);
  } catch (errVite) {
    console.warn('PDF.js (worker Vite) a échoué, nouvel essai avec worker par défaut :', errVite);
    const retryBuffer = await file.arrayBuffer();
    const dataRetry = new Uint8Array(retryBuffer.slice(0));
    try {
      return await loadPdfAndExtractTextDefaultWorker(dataRetry);
    } catch (errDefault) {
      console.warn('PDF.js (worker par défaut) a échoué, essai minimal sans ressources CDN :', errDefault);
      const minimalBuffer = await file.arrayBuffer();
      const dataMinimal = new Uint8Array(minimalBuffer.slice(0));
      try {
        return await loadPdfAndExtractTextMinimal(dataMinimal);
      } catch (error) {
        console.error('Erreur PDF.js:', error);
        const detail = error instanceof Error ? error.message : String(error);
        const lower = detail.toLowerCase();
        if (lower.includes('password') || lower.includes('mot de passe')) {
          throw new Error(
            'Ce PDF est protégé par un mot de passe. Déverrouillez-le ou exportez une copie sans protection, puis réessayez.',
          );
        }
        throw new Error(
          detail
            ? `Erreur de parsing PDF : ${detail}`
            : 'Erreur de parsing PDF. Le fichier est peut-être protégé, corrompu ou non standard.',
        );
      }
    }
  }
}
