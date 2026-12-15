import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw, Loader2, Image, Edit2, Check, AlertCircle, RefreshCcw } from 'lucide-react';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { FileUpload } from '../components/ui/FileUpload';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Layout } from '../components/layout/Layout';
import { formatFileSize } from '../utils/helpers';
import { useOCR } from '../hooks/useOCR';
import type { UploadedFile, QualityStatus } from '../types';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_FILE_SIZE_MB = 20;
const MAX_FILES = 20;

export function QuestionUploadScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [showDemoSelector, setShowDemoSelector] = useState(false);
  const [editedText, setEditedText] = useState<string>('');
  const [showTextEditor, setShowTextEditor] = useState<string | null>(null);

  const {
    jobs,
    processAll,
    isProcessing,
    completedJobs,
    pendingJobs,
    errorJobs,
    timeoutJobs,
    cancelJob,
    getJob,
    provider,
    setProvider,
    sarvamApiKey,
    setSarvamApiKey,
  } = useOCR();

  useEffect(() => {
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        if (paper.uploadedFiles && paper.uploadedFiles.length > 0) {
          setFiles(paper.uploadedFiles);
        }
      } catch (e) {
        console.error('Failed to parse saved paper', e);
      }
    }
  }, []);

  // Sync OCR job results back into files state
  useEffect(() => {
    completedJobs.forEach((job) => {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === job.id.replace('ocr-', '') || f.name === job.file.name
            ? {
                ...f,
                ocrStatus: 'complete',
                ocrProgress: 100,
                transcribedText: job.result?.text || '',
                editedText: job.result?.text || '',
                ocrResult: job.result ?? undefined,
                qualityStatus:
                  job.result?.confidence! < 0.4
                    ? ('low_resolution' as QualityStatus)
                    : job.result?.confidence! < 0.7
                    ? ('blurry' as QualityStatus)
                    : ('clear' as QualityStatus),
              }
            : f
        )
      );
    });

    // Sync error and timeout statuses
    [...errorJobs, ...timeoutJobs].forEach((job) => {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === job.id.replace('ocr-', '') || f.name === job.file.name
            ? {
                ...f,
                ocrStatus: job.status,
                ocrError: job.error ?? undefined,
              }
            : f
        )
      );
    });
  }, [completedJobs, errorJobs, timeoutJobs]);

  const handleFilesChange = (newFiles: UploadedFile[]) => {
    setFiles(newFiles);
    updatePaper({ uploadedFiles: newFiles });
  };

  const handleRemoveFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
    updatePaper({ uploadedFiles: files.filter((f) => f.id !== fileId) });
  };

  const handleUpdateQuality = (fileId: string, status: QualityStatus) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, qualityStatus: status } : f))
    );
    updatePaper({
      uploadedFiles: files.map((f) => (f.id === fileId ? { ...f, qualityStatus: status } : f)),
    });
  };

  const handleEditText = (fileId: string) => {
    const file = files.find((f) => f.id === fileId);
    if (file) {
      setEditedText(file.editedText || file.transcribedText || '');
      setShowTextEditor(fileId);
    }
  };

  const handleSaveText = (fileId: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId ? { ...f, editedText } : f
      )
    );
    updatePaper({ uploadedFiles: files.map((f) => (f.id === fileId ? { ...f, editedText } : f)) });
    setShowTextEditor(null);
  };

  const handleStartOCR = () => {
    const filesToProcess = files.filter((f) => f.type.startsWith('image/'));
    if (filesToProcess.length === 0) return;

    // Create File objects from the stored files (they are already File objects)
    const fileBlobs = filesToProcess.map((f) => f.file);
    processAll(fileBlobs, 'eng');

    // Mark files as processing
    setFiles((prev) =>
      prev.map((f) =>
        f.type.startsWith('image/') ? { ...f, ocrStatus: 'processing', ocrProgress: 0 } : f
      )
    );
  };

  const handleRetryOCR = (fileId: string) => {
    const file = files.find((f) => f.id === fileId);
    if (!file) return;
    const job = getJob(`ocr-${file.id}`);
    if (job) {
      cancelJob(job.id);
    }
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId ? { ...f, ocrStatus: 'processing', ocrProgress: 0, ocrError: null } : f
      )
    );
    processAll([file.file], 'eng');
  };

  const handleAnalyze = async () => {
    if (files.length === 0) return;
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        const updatedPaper = { ...paper, currentStep: 3, uploadedFiles: files };
        sessionStorage.setItem('currentPaper', JSON.stringify(updatedPaper));
      } catch (e) {
        console.error('Failed to update paper', e);
      }
    }
    navigate(`/paper/${id}/analysis`);
  };

  const handleBack = () => {
    navigate(`/paper/${id}/details`);
  };

  const updatePaper = (updates: Partial<{ uploadedFiles: UploadedFile[] }>) => {
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        const updatedPaper = { ...paper, ...updates };
        sessionStorage.setItem('currentPaper', JSON.stringify(updatedPaper));
      } catch (e) {
        console.error('Failed to update paper', e);
      }
    }
  };

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  const hasBlurry = files.some((f) => f.qualityStatus === 'blurry');
  const ocrCompleteCount = files.filter((f) => f.ocrStatus === 'complete').length;
  const ocrPendingCount = files.filter((f) => f.ocrStatus === 'processing' || f.ocrStatus === 'idle' && f.type.startsWith('image/')).length;

  return (
    <Layout
      title="Upload Questions"
      onBack={handleBack}
      showBack
      step={2}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardBody className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Add Questions</h3>
                <p className="text-sm text-gray-500">
                  Upload images of question papers. They will be automatically transcribed using OCR.
                </p>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-4 mb-4 bg-gray-50">
              <label className="block text-sm font-medium text-gray-700 mb-2">Or type/paste questions directly</label>
              <textarea
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px] resize-y"
                placeholder="Paste your questions here...&#10;&#10;Example:&#10;1. What is 12 × 8? (1)&#10;2. Solve: 2x + 5 = 15 (2)&#10;3. Find the area of a rectangle of length 12 cm and breadth 8 cm. (3)"
                rows={6}
              />
            </div>

            {/* OCR Provider Selection */}
            <Card>
              <CardBody className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900 text-sm">OCR Engine</h4>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    provider === 'sarvam' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {provider === 'sarvam' ? 'Sarvam Vision (Handwritten)' : 'Tesseract.js (Printed)'}
                  </span>
                </div>
                <Select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as 'tesseract' | 'sarvam')}
                  options={[
                    { value: 'tesseract', label: 'Tesseract.js — Local, best for printed text' },
                    { value: 'sarvam', label: 'Sarvam Vision — API, best for handwritten text' },
                  ]}
                />
                {provider === 'sarvam' && (
                  <div className="mt-4">
                    <Input
                      label="Sarvam API Key"
                      type="password"
                      value={sarvamApiKey}
                      onChange={(e) => setSarvamApiKey(e.target.value)}
                      placeholder="Enter your Sarvam API key (sk-...)"
                      disabled={isProcessing}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Get your API key from <a href="https://sarvam.ai" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">sarvam.ai</a>. Required for handwritten OCR.
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>

            <FileUpload
              files={files}
              onFilesChange={handleFilesChange}
              onRemoveFile={handleRemoveFile}
              onUpdateQuality={handleUpdateQuality}
              maxFiles={MAX_FILES}
              maxSizeMB={MAX_FILE_SIZE_MB}
              acceptedTypes={ACCEPTED_TYPES}
              showQualitySelector={true}
            />

            {files.length > 0 && (
              <div className="flex items-center justify-between text-sm text-gray-500 pt-4 border-t border-gray-200">
                <span>
                  {files.length} file{files.length !== 1 ? 's' : ''} • {formatFileSize(totalSize)}
                </span>
                <Button variant="ghost" size="sm" onClick={() => setShowDemoSelector(true)}>
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Demo Scenarios
                </Button>
              </div>
            )}

            {isProcessing && (
              <Alert variant="info" title="OCR Processing">
                {pendingJobs.length} of {jobs.length} page(s) being transcribed...
              </Alert>
            )}

            {timeoutJobs.length > 0 && (
              <Alert variant="warning" title="OCR Timed Out">
                {timeoutJobs.length} page(s) took too long to transcribe. This often happens with handwritten images. You can retry or type the questions manually.
              </Alert>
            )}

            {errorJobs.length > 0 && (
              <Alert variant="danger" title="OCR Errors">
                {errorJobs.length} page(s) failed to transcribe. You can still proceed or re-upload.
              </Alert>
            )}
          </CardBody>
        </Card>

        {/* OCR Results Section */}
        {files.length > 0 && (
          <Card>
            <CardBody className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-gray-900">Transcribed Text (OCR)</h3>
                  <p className="text-sm text-gray-500">
                    Review and edit the text extracted from your uploaded images.
                  </p>
                </div>
                {ocrCompleteCount > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleStartOCR}
                    disabled={
                      isProcessing ||
                      ocrCompleteCount === files.filter(f => f.type.startsWith('image/')).length ||
                      (provider === 'sarvam' && !sarvamApiKey)
                    }
                  >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                    Re-run {provider === 'sarvam' ? 'Sarvam Vision' : 'OCR'}
                  </Button>
                )}
                {!ocrCompleteCount && files.some(f => f.type.startsWith('image/')) && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleStartOCR}
                    disabled={isProcessing || (provider === 'sarvam' && !sarvamApiKey)}
                  >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Image className="w-4 h-4" />}
                    {provider === 'sarvam'
                      ? 'Transcribe with Sarvam Vision'
                      : 'Transcribe Images'}
                  </Button>
                )}
                {provider === 'sarvam' && !sarvamApiKey && files.some(f => f.type.startsWith('image/')) && (
                  <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-md">
                    <p className="text-xs text-amber-800">
                      Please enter your Sarvam API key to transcribe handwritten images.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {files.map((file) => {
                  if (!file.type.startsWith('image/')) return null;
                  const job = getJob(`ocr-${file.id}`);
                  return (
                    <OCRFileCard
                      key={file.id}
                      file={file}
                      job={job ?? undefined}
                      onEditText={handleEditText}
                      onUpdateQuality={handleUpdateQuality}
                      onRetry={handleRetryOCR}
                    />
                  );
                })}
              </div>
            </CardBody>
          </Card>
        )}

        {hasBlurry && (
          <Alert variant="warning" title="Image Quality Issue">
            One or more uploaded pages are marked as blurry. Please replace them before analysis for best results.
          </Alert>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button
            variant="primary"
            onClick={handleAnalyze}
            disabled={files.length === 0 || isProcessing}
            isLoading={isProcessing}
          >
            Analyse Questions
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Text Editor Modal */}
        {showTextEditor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowTextEditor(null)}>
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Edit Transcribed Text</h3>
                <Button variant="ghost" size="icon" onClick={() => setShowTextEditor(null)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-4 flex-1 overflow-auto">
                <textarea
                  className="w-full h-full p-3 text-sm font-mono bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  rows={20}
                />
              </div>
              <div className="p-4 border-t border-gray-200 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setShowTextEditor(null)}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={() => {
                  const fileId = showTextEditor!;
                  handleSaveText(fileId);
                }}>
                  <Check className="w-4 h-4" />
                  Save
                </Button>
              </div>
            </div>
          </div>
        )}

        {showDemoSelector && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowDemoSelector(false)}>
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Demo Scenario</h3>
              <p className="text-sm text-gray-500 mb-4">
                Choose a quality scenario to apply to the selected page for demonstration purposes.
              </p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {([
                  { status: 'clear' as QualityStatus, label: 'Clear', desc: 'Page is clear and readable' },
                  { status: 'blurry' as QualityStatus, label: 'Blurry', desc: 'Page is unclear, needs re-upload' },
                  { status: 'low_resolution' as QualityStatus, label: 'Low Resolution', desc: 'Image resolution too low for OCR' },
                  { status: 'cropped' as QualityStatus, label: 'Cropped', desc: 'Page edges are cut off' },
                  { status: 'shadow' as QualityStatus, label: 'Excessive Shadow', desc: 'Shadows obscuring text' },
                  { status: 'rotated' as QualityStatus, label: 'Rotated', desc: 'Page is rotated' },
                ]).map((scenario) => (
                  <button
                    key={scenario.status}
                    onClick={() => {
                      if (files.length > 0) {
                        handleUpdateQuality(files[0].id, scenario.status);
                      }
                      setShowDemoSelector(false);
                    }}
                    className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                  >
                    <div className="font-medium text-gray-900">{scenario.label}</div>
                    <div className="text-sm text-gray-500">{scenario.desc}</div>
                  </button>
                ))}
              </div>
              <Button variant="secondary" className="w-full mt-4" onClick={() => setShowDemoSelector(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

interface OCRFileCardProps {
  file: UploadedFile;
  job?: { status: string; progress: number; result?: any; error?: string };
  onEditText: (fileId: string) => void;
  onUpdateQuality: (fileId: string, status: QualityStatus) => void;
  onRetry: (fileId: string) => void;
}

function OCRFileCard({ file, job, onEditText, onUpdateQuality, onRetry }: OCRFileCardProps) {
  const isProcessing = file.ocrStatus === 'processing';
  const isComplete = file.ocrStatus === 'complete';
  const hasError = file.ocrStatus === 'error';
  const hasTimeout = file.ocrStatus === 'timeout';
  const hasText = !!(file.transcribedText || file.editedText);
  const canRetry = hasError || hasTimeout;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="aspect-[4/5] bg-gray-100 relative overflow-hidden">
        {file.preview ? (
          <img src={file.preview} alt={file.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Image className="w-12 h-12 text-gray-400" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Badge className={`badge ${file.qualityStatus === 'clear' ? 'bg-green-100 text-green-700' : file.qualityStatus === 'blurry' || file.qualityStatus === 'low_resolution' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
            {file.qualityStatus === 'clear' ? 'Clear' : file.qualityStatus === 'blurry' ? 'Blurry' : file.qualityStatus === 'low_resolution' ? 'Low Resolution' : file.qualityStatus === 'cropped' ? 'Cropped' : file.qualityStatus === 'shadow' ? 'Shadow' : 'Rotated'}
          </Badge>
        </div>
        {isProcessing && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
        )}
        {isComplete && (
          <div className="absolute bottom-2 left-2 bg-green-500/90 text-white text-xs px-2 py-1 rounded">
            OCR Complete
          </div>
        )}
        {hasTimeout && (
          <div className="absolute bottom-2 left-2 bg-amber-500/90 text-white text-xs px-2 py-1 rounded">
            Timed Out
          </div>
        )}
        {hasError && (
          <div className="absolute bottom-2 left-2 bg-red-500/90 text-white text-xs px-2 py-1 rounded">
            Error
          </div>
        )}
      </div>
      <CardBody className="p-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-sm font-medium text-gray-900 truncate flex-1">{file.name}</p>
          <p className="text-xs text-gray-500">Page {file.pageNumber}</p>
        </div>

        {hasText ? (
          <div className="mb-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-gray-500">OCR Confidence:</span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded ${
                  file.ocrResult?.confidence! > 0.8
                    ? 'bg-green-100 text-green-700'
                    : file.ocrResult?.confidence! > 0.6
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {(file.ocrResult?.confidence! * 100).toFixed(0)}%
              </span>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-md p-3 text-sm text-gray-700 max-h-48 overflow-y-auto font-mono">
              {file.editedText || file.transcribedText}
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-gray-500">
            {isProcessing ? 'Transcribing...' : hasTimeout ? 'OCR timed out' : hasError ? 'OCR failed' : 'Not yet transcribed'}
          </div>
        )}

        {canRetry && (
          <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
            <p className="text-xs text-amber-800 mb-2">
              {hasTimeout ? 'OCR took too long (handwritten text is harder to recognise).' : 'OCR failed to complete.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onRetry(file.id)}
              className="w-full"
            >
              <RefreshCcw className="w-3 h-3 mr-1" />
              Retry OCR
            </Button>
          </div>
        )}

        <div className="flex items-center gap-2">
          {hasText && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditText(file.id)}
              className="flex-1"
            >
              <Edit2 className="w-3 h-3" />
              Edit Text
            </Button>
          )}
          <select
            value={file.qualityStatus || 'pending'}
            onChange={(e) => onUpdateQuality(file.id, e.target.value as QualityStatus)}
            className="input input-sm text-xs py-1 px-2"
            aria-label={`Quality status for ${file.name}`}
          >
            <option value="pending">Pending</option>
            <option value="clear">Clear</option>
            <option value="blurry">Blurry</option>
            <option value="low_resolution">Low Resolution</option>
            <option value="cropped">Cropped</option>
            <option value="shadow">Shadow</option>
            <option value="rotated">Rotated</option>
          </select>
        </div>
      </CardBody>
    </div>
  );
}
