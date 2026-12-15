import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle, Loader2, FileImage, Image, RotateCcw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { Progress, Stepper } from '../components/ui/Progress';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Layout } from '../components/layout/Layout';
import { PROCESSING_STAGES, type ProcessingStage } from '../types';
import { getQualityStatusColor, getQualityStatusLabel } from '../utils/helpers';
import type { UploadedFile, QualityStatus } from '../types';

export function DocumentAnalysisScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [stages, setStages] = useState<ProcessingStage[]>(PROCESSING_STAGES);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [replaceFileId, setReplaceFileId] = useState<string | null>(null);
  const [extractedQuestions, setExtractedQuestions] = useState<{ question: string; confidence: number; sourceFile: string }[]>([]);

  useEffect(() => {
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        if (paper.uploadedFiles) {
          setFiles(paper.uploadedFiles);
        }
      } catch (e) {
        console.error('Failed to parse saved paper', e);
      }
    }
  }, []);

  // Run the analysis pipeline based on real OCR results
  useEffect(() => {
    const runAnalysis = async () => {
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      const totalStages = stages.length;

      for (let i = 0; i < totalStages; i++) {
        setCurrentStageIndex(i);
        setStages((prev) =>
          prev.map((s, idx) => ({
            ...s,
            status: idx < i ? 'complete' : idx === i ? 'running' : 'pending',
            progress: idx < i ? 100 : idx === i ? 0 : 0,
          }))
        );

        await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 600));

        setStages((prev) =>
          prev.map((s, idx) => ({
            ...s,
            status: idx <= i ? 'complete' : 'pending',
            progress: idx <= i ? 100 : 0,
          }))
        );
      }

      // Extract question candidates from transcribed text
      const candidates: { question: string; confidence: number; sourceFile: string }[] = [];
      imageFiles.forEach((file) => {
        const text = file.editedText || file.transcribedText || '';
        if (text) {
          const lines = text.split('\n').filter((l) => l.trim().length > 0);
          lines.forEach((line) => {
            // Detect numbered question patterns
            if (/^(\d+[\.\-\)])\s+/.test(line.trim())) {
              candidates.push({
                question: line.trim(),
                confidence: file.ocrResult?.confidence || 0.8,
                sourceFile: file.name,
              });
            }
          });
        }
      });
      setExtractedQuestions(candidates);

      setIsComplete(true);
    };

    runAnalysis();
  }, [files]);

  const handleReplace = (fileId: string) => {
    setReplaceFileId(fileId);
    setShowReplaceModal(true);
  };

  const handleConfirmReplace = () => {
    if (replaceFileId) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === replaceFileId ? { ...f, qualityStatus: 'clear' as QualityStatus } : f
        )
      );
    }
    setShowReplaceModal(false);
    setReplaceFileId(null);
  };

  const handleBack = () => {
    navigate(`/paper/${id}/upload`);
  };

  const handleContinue = () => {
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        const updatedPaper = { ...paper, currentStep: 4, uploadedFiles: files };
        sessionStorage.setItem('currentPaper', JSON.stringify(updatedPaper));
      } catch (e) {
        console.error('Failed to update paper', e);
      }
    }
    navigate(`/paper/${id}/review`);
  };

  const blurryFiles = files.filter((f) => f.qualityStatus === 'blurry');
  const ocrCompleteCount = files.filter((f) => f.ocrStatus === 'complete').length;
  const totalImageFiles = files.filter((f) => f.type.startsWith('image/')).length;

  return (
    <Layout
      title="Document Analysis"
      onBack={handleBack}
      showBack
      step={3}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardBody className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Processing Document</h3>
                <p className="text-sm text-gray-500">
                  Analysing {files.length} page{files.length !== 1 ? 's' : ''} with OCR transcription...
                </p>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">OCR Transcription</span>
                <span className="text-sm text-gray-500">{ocrCompleteCount} / {totalImageFiles} pages transcribed</span>
              </div>
              <Progress value={totalImageFiles === 0 ? 100 : Math.round((ocrCompleteCount / totalImageFiles) * 100)} />
            </div>

            <Stepper
              steps={stages.map((s) => ({ label: s.name, id: s.id }))}
              currentStep={currentStageIndex}
            />

            <div className="mt-6 space-y-4">
              {stages.map((stage, index) => (
                <div key={stage.id} className="flex items-center gap-4 p-3 rounded-lg transition-colors">
                  <div
                    className={`
                      flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                      ${
                        stage.status === 'complete'
                          ? 'bg-green-100 text-green-600'
                          : stage.status === 'running'
                          ? 'bg-blue-100 text-blue-600 animate-pulse'
                          : 'bg-gray-100 text-gray-400'
                      }
                    `}
                  >
                    {stage.status === 'complete' ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : stage.status === 'running' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{stage.name}</p>
                    <Progress value={stage.progress} className="mt-1 h-1.5" />
                  </div>
                  <span className="text-xs text-gray-500">
                    {stage.status === 'complete'
                      ? 'Done'
                      : stage.status === 'running'
                      ? `${stage.progress}%`
                      : 'Pending'}
                  </span>
                </div>
              ))}
            </div>

            {extractedQuestions.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">
                  Detected Questions ({extractedQuestions.length})
                </h4>
                <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 max-h-40 overflow-y-auto">
                  {extractedQuestions.map((q, idx) => (
                    <div key={idx} className="flex items-start gap-3 text-sm">
                      <span className="text-gray-400 flex-shrink-0">{idx + 1}.</span>
                      <div className="flex-1">
                        <p className="text-gray-800">{q.question}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Source: {q.sourceFile} • Confidence: {(q.confidence * 100).toFixed(0)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {blurryFiles.length > 0 && (
          <Alert variant="warning" title="Image Quality Issue Detected">
            <div className="mt-2 space-y-2">
              {blurryFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                  <div className="flex items-center gap-3">
                    <FileImage className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900">{file.name}</p>
                      <p className="text-sm text-gray-500">Page {file.pageNumber} - Blurry</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleReplace(file.id)}>
                    Replace Page
                  </Button>
                </div>
              ))}
            </div>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {files.map((file) => (
            <Card key={file.id} className="overflow-hidden">
              <div className="aspect-[4/5] bg-gray-100 relative overflow-hidden">
                {file.preview ? (
                  <img src={file.preview} alt={file.name} className="w-full h-full object-cover" />
                ) : (
                  <FileImage className="w-12 h-12 text-gray-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                )}
                {file.ocrStatus === 'processing' && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <RotateCcw className="w-6 h-6 text-white animate-spin" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <Badge className={getQualityStatusColor(file.qualityStatus || 'pending')}>
                    {getQualityStatusLabel(file.qualityStatus || 'pending')}
                  </Badge>
                </div>
              </div>
              <CardBody className="p-3">
                <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                <p className="text-xs text-gray-500">Page {file.pageNumber}</p>
                {file.ocrStatus === 'complete' && (
                  <p className="text-xs text-green-600 mt-1">OCR transcribed</p>
                )}
              </CardBody>
            </Card>
          ))}
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={handleBack} disabled={!isComplete}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button
            variant="primary"
            onClick={handleContinue}
            disabled={!isComplete}
          >
            Continue to Review
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {showReplaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowReplaceModal(false)}>
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Replace Page</h3>
            <p className="text-sm text-gray-500 mb-4">
              Upload a clearer image for this page. The analysis will re-run for this page only.
            </p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-4">
              <FileImage className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Click or drag to upload replacement</p>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setShowReplaceModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleConfirmReplace}>
                Confirm Replace
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
