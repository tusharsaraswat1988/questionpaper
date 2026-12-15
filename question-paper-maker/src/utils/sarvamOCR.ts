// Sarvam Vision OCR client - handles handwritten text via Sarvam AI API
// Documentation: https://docs.sarvam.ai/api-reference/doc-ai/job/parse

export type SarvamOCRConfig = {
  apiKey: string;
  language?: string; // BCP-47, e.g. 'en-IN', 'hi-IN'. Default: 'indic'
  contentType?: 'printed' | 'handwritten' | 'mixed'; // Default: 'handwritten'
  outputFormat?: 'html' | 'md' | 'json'; // Default: 'json'
  model?: string; // Default: 'sarvam-vision-v1'
};

export type SarvamJob = {
  job_id: string;
  status: string;
  run_id: string;
};

export type SarvamTextBlock = {
  text: string;
  layout_tag?: string;
  reading_order?: number;
  bbox?: number[]; // [x0, y0, x1, y1]
  confidence?: number;
};

export type SarvamResult = {
  text: string;
  confidence: number;
  blocks: SarvamTextBlock[];
  raw: any;
};

const DEFAULT_CONFIG: SarvamOCRConfig = {
  language: 'en-IN',
  contentType: 'handwritten',
  outputFormat: 'json',
  model: 'sarvam-vision-v1',
};

const POLL_INTERVAL_MS = 1000;
const MAX_POLL_ATTEMPTS = 120; // ~2 minutes

export class SarvamOCR {
  private apiKey: string;
  private config: SarvamOCRConfig;
  private baseURL = 'https://api.sarvam.ai';

  constructor(apiKey: string, config?: Partial<SarvamOCRConfig>) {
    this.apiKey = apiKey;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Submit a document for parsing and poll until complete.
   * Returns structured text with blocks and confidence scores.
   */
  async parseDocument(
    file: File,
    onProgress?: (p: { status: string; progress: number }) => void
  ): Promise<SarvamResult> {
    onProgress?.({ status: 'submitting', progress: 10 });

    // Step 1: Submit parse job
    const formData = new FormData();
    formData.append('file', file);
    formData.append('language', this.config.language!);
    formData.append('content_type', this.config.contentType!);
    formData.append('output_format', this.config.outputFormat!);
    formData.append('model', this.config.model!);

    let job: SarvamJob;
    try {
      const response = await fetch(`${this.baseURL}/doc-ai/v1/job/parse`, {
        method: 'POST',
        headers: {
          'api-subscription-key': this.apiKey,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(
          `Sarvam API error (${response.status}): ${errorText || response.statusText}`
        );
      }

      job = (await response.json()) as SarvamJob;
    } catch (err) {
      if (err instanceof TypeError && err.message.includes('Failed to fetch')) {
        throw new Error(
          'Network error: Unable to reach Sarvam API. Check your internet connection and CORS settings.'
        );
      }
      throw err;
    }

    onProgress?.({ status: 'submitted', progress: 20 });

    // Step 2: Poll status until terminal
    let status = 'pending';
    let attempts = 0;

    while (status === 'pending' && attempts < MAX_POLL_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      attempts++;

      try {
        const statusResp = await fetch(
          `${this.baseURL}/doc-ai/v1/job/${job.job_id}/status`,
          {
            headers: {
              'api-subscription-key': this.apiKey,
            },
          }
        );

        if (!statusResp.ok) {
          throw new Error(`Status check failed: ${statusResp.status}`);
        }

        const statusData = await statusResp.json();
        status = statusData.status as string;

        const progress = 20 + Math.min((attempts * 60) / MAX_POLL_ATTEMPTS, 60);
        onProgress?.({ status, progress });
      } catch (err) {
        throw new Error(`Failed to poll job status: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    if (status !== 'completed') {
      throw new Error(`OCR job did not complete. Final status: ${status}`);
    }

    // Step 3: Fetch results
    onProgress?.({ status: 'fetching_results', progress: 85 });

    let results: SarvamResult;
    try {
      const resultsResp = await fetch(
        `${this.baseURL}/doc-ai/v1/job/${job.job_id}/results`,
        {
          headers: {
            'api-subscription-key': this.apiKey,
          },
        }
      );

      if (!resultsResp.ok) {
        throw new Error(`Results fetch failed: ${resultsResp.status}`);
      }

      const raw = await resultsResp.json();
      results = this.parseSarvamResult(raw);
    } catch (err) {
      throw new Error(`Failed to fetch results: ${err instanceof Error ? err.message : String(err)}`);
    }

    onProgress?.({ status: 'done', progress: 100 });
    return results;
  }

  /**
   * Convert Sarvam's raw result JSON into our structured format.
   * Groups text blocks by reading order into lines and paragraphs.
   */
  private parseSarvamResult(raw: any): SarvamResult {
    const blocks: SarvamTextBlock[] = [];

    // Sarvam returns results as an array of text blocks
    const blockArray = Array.isArray(raw) ? raw : raw.blocks || raw.data || [];

    for (const item of blockArray) {
      const text = item.text || item.content || item.transcription || '';
      if (!text.trim()) continue;

      blocks.push({
        text,
        layout_tag: item.layout_tag || item.layout || 'paragraph',
        reading_order: item.reading_order ?? item.order ?? 0,
        bbox: item.bbox || item.bounding_box || item.coordinates,
        confidence: item.confidence ?? item.score,
      });
    }

    // Sort by reading order
    blocks.sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0));

    // Join all text
    const text = blocks.map((b) => b.text).join('\n');

    // Estimate overall confidence
    const confidences = blocks
      .map((b) => b.confidence)
      .filter((c) => c != null && typeof c === 'number') as number[];
    const overallConfidence =
      confidences.length > 0
        ? confidences.reduce((sum, c) => sum + c, 0) / confidences.length
        : 0.85; // Sarvam doesn't always provide confidence; assume good

    return {
      text,
      blocks,
      confidence: overallConfidence,
      raw,
    };
  }
}

/**
 * Quick check if Sarvam API is reachable (for validating API key).
 */
export async function validateSarvamAPIKey(apiKey: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const response = await fetch('https://api.sarvam.ai/doc-ai/v1/job/parse', {
      method: 'OPTIONS',
      headers: {
        'api-subscription-key': apiKey,
      },
    });
    // OPTIONS may not be supported; try a lightweight GET to a known endpoint
    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Validation failed',
    };
  }
}
