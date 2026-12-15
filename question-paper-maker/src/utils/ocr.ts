// OCR utility using Tesseract.js (runs entirely in the browser)
import Tesseract from 'tesseract.js';

export type OCRProgress = {
  status: 'loading' | 'recognizing text' | 'done';
  progress: number;
};

export type OCRResult = {
  text: string;
  confidence: number; // 0-1 overall confidence
  words: OCRWord[];
  lines: OCRLine[];
  paragraphs: OCRParagraph[];
};

export type OCRWord = {
  text: string;
  confidence: number; // 0-1
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
};

export type OCRLine = {
  text: string;
  confidence: number;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
  words: OCRWord[];
};

export type OCRParagraph = {
  text: string;
  confidence: number;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
  lines: OCRLine[];
};

export type OCRJobStatus = 'idle' | 'processing' | 'complete' | 'error' | 'timeout';

export interface OCRJob {
  id: string;
  status: OCRJobStatus;
  file: File;
  preview: string;
  result: OCRResult | null;
  error: string | null;
  progress: number;
  stage: string;
}

const OCR_TIMEOUT_MS = 60000; // 60 second timeout

/**
 * Creates a promise that rejects after a timeout.
 */
function timeoutPromise<T>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> {
  let timer: NodeJS.Timeout | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(errorMessage)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/**
 * Process a single image file through Tesseract OCR.
 * Returns transcribed text with word/line/paragraph structure and confidence.
 * Includes a 60s timeout to prevent hanging on difficult images (e.g., handwriting).
 */
export async function performOCR(
  file: File,
  lang: string = 'eng',
  onProgress?: (p: OCRProgress) => void
): Promise<OCRResult> {
  const worker = await Tesseract.createWorker();
  try {
    onProgress?.({ status: 'loading', progress: 10 });

    await worker.loadLanguage(lang);
    onProgress?.({ status: 'loading', progress: 30 });

    await worker.initialize(lang);
    onProgress?.({ status: 'loading', progress: 50 });

    await worker.setParameters({
      tessedit_pageseg_mode: '6', // Assume a single uniform block of text
    });

    onProgress?.({ status: 'recognizing text', progress: 60 });

    const recognizePromise = worker.recognize(file, {
      logger: (m) => {
        if (onProgress && m.status === 'recognizing text') {
          onProgress({ status: 'recognizing text', progress: 60 + Math.round(m.progress * 35) });
        }
      },
    });

    const { data } = await timeoutPromise(
      recognizePromise,
      OCR_TIMEOUT_MS,
      `OCR timed out after ${OCR_TIMEOUT_MS / 1000}s. Handwritten or complex images may take longer. Try a clearer image or type the questions manually.`
    );

    // Map Tesseract output to our structured types
    const words: OCRWord[] = (data.words || []).map((w: any) => ({
      text: w.text,
      confidence: w.confidence / 100,
      bbox: {
        x0: w.bbox?.x0 ?? 0,
        y0: w.bbox?.y0 ?? 0,
        x1: w.bbox?.x1 ?? 0,
        y1: w.bbox?.y1 ?? 0,
      },
    }));

    const lines: OCRLine[] = (data.lines || []).map((l: any) => ({
      text: l.text,
      confidence: l.confidence / 100,
      bbox: {
        x0: l.bbox?.x0 ?? 0,
        y0: l.bbox?.y0 ?? 0,
        x1: l.bbox?.x1 ?? 0,
        y1: l.bbox?.y1 ?? 0,
      },
      words: (l.words || []).map((w: any) => ({
        text: w.text,
        confidence: w.confidence / 100,
        bbox: {
          x0: w.bbox?.x0 ?? 0,
          y0: w.bbox?.y0 ?? 0,
          x1: w.bbox?.x1 ?? 0,
          y1: w.bbox?.y1 ?? 0,
        },
      })),
    }));

    const paragraphs: OCRParagraph[] = (data.paragraphs || []).map((p: any) => ({
      text: p.text,
      confidence: p.confidence / 100,
      bbox: {
        x0: p.bbox?.x0 ?? 0,
        y0: p.bbox?.y0 ?? 0,
        x1: p.bbox?.x1 ?? 0,
        y1: p.bbox?.y1 ?? 0,
      },
      lines: (p.lines || []).map((l: any) => ({
        text: l.text,
        confidence: l.confidence / 100,
        bbox: {
          x0: l.bbox?.x0 ?? 0,
          y0: l.bbox?.y0 ?? 0,
          x1: l.bbox?.x1 ?? 0,
          y1: l.bbox?.y1 ?? 0,
        },
        words: (l.words || []).map((w: any) => ({
          text: w.text,
          confidence: w.confidence / 100,
          bbox: {
            x0: w.bbox?.x0 ?? 0,
            y0: w.bbox?.y0 ?? 0,
            x1: w.bbox?.x1 ?? 0,
            y1: w.bbox?.y1 ?? 0,
          },
        })),
      })),
    }));

    const overallConfidence =
      words.length > 0
        ? words.reduce((sum, w) => sum + w.confidence, 0) / words.length
        : 0;

    if (onProgress) {
      onProgress({ status: 'done', progress: 100 });
    }

    return {
      text: data.text,
      confidence: overallConfidence,
      words,
      lines,
      paragraphs,
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Detect if an image is likely blurry/low quality based on OCR confidence.
 * Low average word confidence suggests poor image quality.
 */
export function assessImageQuality(result: OCRResult): 'clear' | 'blurry' | 'low_resolution' {
  const { confidence } = result;
  if (confidence < 0.4) return 'low_resolution';
  if (confidence < 0.7) return 'blurry';
  return 'clear';
}

/**
 * Extract candidate question lines from OCR text.
 * Looks for numbered patterns like "1.", "1)", "Q1", etc.
 */
export function extractQuestionCandidates(text: string): string[] {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const questionPattern = /^(\d+[\.\-\)])\s+/;
  const candidates: string[] = [];

  for (const line of lines) {
    if (questionPattern.test(line)) {
      candidates.push(line);
    }
  }

  return candidates;
}

/**
 * Supported OCR languages with Tesseract.js language codes.
 */
export const OCR_LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'san', label: 'Sanskrit' },
] as const;

/**
 * Note: Tesseract.js works best with PRINTED text. Handwritten text
 * (like in the uploaded image) may produce poor results or time out.
 * Users should review and edit transcribed text before proceeding.
 */
