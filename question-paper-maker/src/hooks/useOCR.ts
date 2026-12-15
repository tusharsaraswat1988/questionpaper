// React hook for OCR processing with real-time progress
import { useState, useCallback, useRef, useEffect } from 'react';
import { performOCR, type OCRResult, type OCRJob, type OCRJobStatus, type OCRProgress } from '../utils/ocr';

export function useOCR() {
  const [jobs, setJobs] = useState<OCRJob[]>([]);
  const activeWorkers = useRef<Map<string, AbortController>>(new Map());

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
      stage: 'Initializing OCR...',
    };

    setJobs((prev) => [...prev, job]);
    return id;
  }, []);

  const processJob = useCallback(async (id: string, lang: string = 'eng') => {
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, stage: 'Loading OCR engine...' } : j))
    );

    const abortController = new AbortController();
    activeWorkers.current.set(id, abortController);

    try {
      const job = jobs.find((j) => j.id === id);
      if (!job) return;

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
                  stage: p.status === 'done' ? 'OCR complete' : p.status === 'loading' ? 'Loading OCR engine...' : 'Recognising text...',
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
  }, [jobs]);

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
    completedJobs,
    pendingJobs,
    errorJobs,
    timeoutJobs,
    isProcessing,
    totalJobs: jobs.length,
    completedCount: completedJobs.length,
  };
}
