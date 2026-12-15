// React hook for OCR processing with real-time progress
// Supports two providers: Tesseract.js (local, best for printed text) and Sarvam Vision (API, best for handwritten text)
import { useState, useCallback, useRef, useEffect } from 'react';
import {
  performOCR,
  type OCRResult,
  type OCRJob,
  type OCRJobStatus,
  type OCRProgress,
  type OCRWord,
  type OCRLine,
  type OCRParagraph,
} from '../utils/ocr';
import { SarvamOCR, type SarvamResult } from '../utils/sarvamOCR';

export type OCRProvider = 'tesseract' | 'sarvam';

function sarvamResultToOCRResult(sarvam: SarvamResult): OCRResult {
  const words: OCRWord[] = [];
  const lines: OCRLine[] = [];
  const paragraphs: OCRParagraph[] = [];

  let globalX0 = Infinity,
    globalY0 = Infinity,
    globalX1 = 0,
    globalY1 = 0;

  sarvam.blocks.forEach((block, idx) => {
    const bbox = block.bbox;
    const word: OCRWord = {
      text: block.text,
      confidence: typeof block.confidence === 'number' ? block.confidence : 0.85,
      bbox: {
        x0: bbox?.[0] ?? 0,
        y0: bbox?.[1] ?? 0,
        x1: bbox?.[2] ?? 0,
        y1: bbox?.[3] ?? 0,
      },
    };
    words.push(word);

    if (bbox) {
      globalX0 = Math.min(globalX0, bbox[0]);
      globalY0 = Math.min(globalY0, bbox[1]);
      globalX1 = Math.max(globalX1, bbox[2]);
      globalY1 = Math.max(globalY1, bbox[3]);
    }

    // Each Sarvam block is treated as a line
    lines.push({
      text: block.text,
      confidence: typeof block.confidence === 'number' ? block.confidence : 0.85,
      bbox: {
        x0: bbox?.[0] ?? 0,
        y0: bbox?.[1] ?? 0,
        x1: bbox?.[2] ?? 0,
        y1: bbox?.[3] ?? 0,
      },
      words: [word],
    });

    // Each Sarvam block is treated as a paragraph
    paragraphs.push({
      text: block.text,
      confidence: typeof block.confidence === 'number' ? block.confidence : 0.85,
      bbox: {
        x0: bbox?.[0] ?? 0,
        y0: bbox?.[1] ?? 0,
        x1: bbox?.[2] ?? 0,
        y1: bbox?.[3] ?? 0,
      },
      lines: [
        {
          text: block.text,
          confidence: typeof block.confidence === 'number' ? block.confidence : 0.85,
          bbox: {
            x0: bbox?.[0] ?? 0,
            y0: bbox?.[1] ?? 0,
            x1: bbox?.[2] ?? 0,
            y1: bbox?.[3] ?? 0,
          },
          words: [word],
        },
      ],
    });
  });

  const overallConfidence =
    words.length > 0
      ? words.reduce((sum, w) => sum + w.confidence, 0) / words.length
      : sarvam.confidence;

  return {
    text: sarvam.text,
    confidence: overallConfidence,
    words,
    lines,
    paragraphs,
  };
}

export function useOCR() {
  const [jobs, setJobs] = useState<OCRJob[]>([]);
  const [provider, setProvider] = useState<OCRProvider>('tesseract');
  const [sarvamApiKey, setSarvamApiKey] = useState<string>('sk_5x4041e9_xGwQW6xh4rRaUW8BieDJrRBK');
  const activeWorkers = useRef<Map<string, AbortController>>(new Map());
  const sarvamClients = useRef<Map<string, SarvamOCR>>(new Map());

  const addJob = useCallback((file: File, lang: string = 'eng') => {
    const id = `ocr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const preview = URL.createObjectURL(file);

    const job: OCRJob = {
      id,
      status: 'processing',
      file,
      preview,
      result: null,
      error: null,
      progress: 0,
      stage: provider === 'sarvam' ? 'Submitting to Sarvam Vision...' : 'Initializing OCR...',
    };

    setJobs((prev) => [...prev, job]);
    return id;
  }, [provider]);

  const processJob = useCallback(
    async (id: string, lang: string = 'eng') => {
      setJobs((prev) =>
        prev.map((j) => (j.id === id ? { ...j, stage: 'Preparing OCR...' } : j))
      );

      const abortController = new AbortController();
      activeWorkers.current.set(id, abortController);

      try {
        const job = jobs.find((j) => j.id === id);
        if (!job) return;

        if (provider === 'sarvam') {
          if (!sarvamApiKey) {
            throw new Error('Sarvam API key is required. Please enter it above.');
          }

          // Reuse or create Sarvam client
          let client = sarvamClients.current.get(sarvamApiKey);
          if (!client) {
            client = new SarvamOCR(sarvamApiKey, {
              language: 'en-IN',
              contentType: 'handwritten',
              outputFormat: 'json',
              model: 'sarvam-vision-v1',
            });
            sarvamClients.current.set(sarvamApiKey, client);
          }

          setJobs((prev) =>
            prev.map((j) => (j.id === id ? { ...j, stage: 'Sarvam Vision processing...' } : j))
          );

          const sarvamResult = await client.parseDocument(job.file, (p) => {
            if (abortController.signal.aborted) return;
            setJobs((prev) =>
              prev.map((j) =>
                j.id === id
                  ? {
                      ...j,
                      progress: p.progress,
                      stage:
                        p.status === 'done'
                          ? 'OCR complete'
                          : p.status === 'submitting'
                          ? 'Submitting to Sarvam Vision...'
                          : p.status === 'submitted'
                          ? 'Job submitted, processing...'
                          : p.status === 'fetching_results'
                          ? 'Fetching results...'
                          : 'Sarvam Vision processing...',
                    }
                  : j
              )
            );
          });

          if (abortController.signal.aborted) return;

          const ocrResult = sarvamResultToOCRResult(sarvamResult);

          setJobs((prev) =>
            prev.map((j) =>
              j.id === id
                ? { ...j, status: 'complete', progress: 100, stage: 'OCR complete', result: ocrResult }
                : j
            )
          );
        } else {
          // Tesseract provider (local)
          setJobs((prev) =>
            prev.map((j) => (j.id === id ? { ...j, stage: 'Recognising text...' } : j))
          );

          const result = await performOCR(job.file, lang, (p) => {
            if (abortController.signal.aborted) return;
            setJobs((prev) =>
              prev.map((j) =>
                j.id === id
                  ? {
                      ...j,
                      progress: p.progress,
                      stage:
                        p.status === 'done'
                          ? 'OCR complete'
                          : p.status === 'loading'
                          ? 'Loading OCR engine...'
                          : 'Recognising text...',
                    }
                  : j
              )
            );
          });

          if (abortController.signal.aborted) return;

          setJobs((prev) =>
            prev.map((j) =>
              j.id === id
                ? { ...j, status: 'complete', progress: 100, stage: 'OCR complete', result }
                : j
            )
          );
        }
      } catch (err) {
        if (abortController.signal.aborted) return;
        const isTimeout = err instanceof Error && err.message.includes('timed out');
        setJobs((prev) =>
          prev.map((j) =>
            j.id === id
              ? {
                  ...j,
                  status: isTimeout ? ('timeout' as OCRJobStatus) : 'error',
                  error: err instanceof Error ? err.message : 'OCR failed',
                  stage: isTimeout ? 'Timed out' : 'Error',
                }
              : j
          )
        );
      } finally {
        activeWorkers.current.delete(id);
      }
    },
    [jobs, provider, sarvamApiKey]
  );

  const processAll = useCallback((files: File[], lang: string = 'eng') => {
    const ids: string[] = [];
    files.forEach((file) => {
      const id = addJob(file, lang);
      ids.push(id);
    });
    ids.forEach((id) => processJob(id, lang));
    return ids;
  }, [addJob, processJob]);

  const cancelJob = useCallback((id: string) => {
    const controller = activeWorkers.current.get(id);
    if (controller) {
      controller.abort();
      activeWorkers.current.delete(id);
    }
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: 'error', error: 'Cancelled', stage: 'Cancelled' } : j))
    );
  }, []);

  const cancelAll = useCallback(() => {
    activeWorkers.current.forEach((controller) => controller.abort());
    activeWorkers.current.clear();
    setJobs((prev) =>
      prev.map((j) => ({ ...j, status: 'error', error: 'Cancelled', stage: 'Cancelled' }))
    );
  }, []);

  const getJob = useCallback((id: string) => jobs.find((j) => j.id === id), [jobs]);

  const completedJobs = jobs.filter((j) => j.status === 'complete');
  const pendingJobs = jobs.filter((j) => j.status === 'processing');
  const errorJobs = jobs.filter((j) => j.status === 'error');
  const timeoutJobs = jobs.filter((j) => j.status === 'timeout');
  const isProcessing = pendingJobs.length > 0;

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      activeWorkers.current.forEach((c) => c.abort());
      activeWorkers.current.clear();
      jobs.forEach((j) => {
        if (j.preview) URL.revokeObjectURL(j.preview);
      });
    };
  }, [jobs]);

  return {
    jobs,
    addJob,
    processJob,
    processAll,
    cancelJob,
    cancelAll,
    getJob,
    provider,
    setProvider,
    sarvamApiKey,
    setSarvamApiKey,
    completedJobs,
    pendingJobs,
    errorJobs,
    timeoutJobs,
    isProcessing,
    totalJobs: jobs.length,
    completedCount: completedJobs.length,
  };
}
