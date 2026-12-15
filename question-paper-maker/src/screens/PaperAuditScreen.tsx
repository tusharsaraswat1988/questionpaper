import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw, AlertCircle, CheckCircle, AlertTriangle, Info, FileText, Image, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Layout } from '../components/layout/Layout';
import { calculateTotalMarks, getSeverityColor, getSeverityLabel } from '../utils/helpers';
import type { AuditFinding, Section, Question, PaperDetails } from '../types';

const AUDIT_CATEGORIES = [
  { id: 'marks', label: 'Marks Audit', icon: FileText },
  { id: 'language', label: 'Language Audit', icon: AlertTriangle },
  { id: 'mathematics', label: 'Mathematics Audit', icon: AlertCircle },
  { id: 'structure', label: 'Structure Audit', icon: FileText },
  { id: 'visual', label: 'Visual Audit', icon: Image },
] as const;

// Common spelling mistakes to detect
const SPELLING_MAP: Record<string, string> = {
  'rectangel': 'rectangle',
  'triangel': 'triangle',
  'recieve': 'receive',
  'occured': 'occurred',
  'seperate': 'separate',
  'definately': 'definitely',
  'embarass': 'embarrass',
  'accomodate': 'accommodate',
  'calendar': 'calendar',
  'questionare': 'questionnaire',
};

function generateId(prefix = ''): string {
  return `${prefix}${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate audit findings from the actual paper data and OCR results.
 * Replaces mock findings with real analysis.
 */
function generateAuditFindings(
  details: PaperDetails | null,
  sections: Section[],
  uploadedFiles: { name: string; ocrResult?: any; qualityStatus?: string; transcribedText?: string }[]
): AuditFinding[] {
  const findings: AuditFinding[] = [];
  const totalMarks = calculateTotalMarks(sections);
  const declaredMarks = details?.maximumMarks ?? 0;

  // 1. MARKS AUDIT
  if (declaredMarks > 0 && totalMarks !== declaredMarks) {
    findings.push({
      id: generateId('audit-'),
      category: 'marks',
      severity: 'critical',
      title: 'Marks Mismatch Detected',
      description: `Declared Maximum Marks: ${declaredMarks}. Calculated Marks from questions: ${totalMarks}. Difference: ${Math.abs(totalMarks - declaredMarks)} Marks. Please review the allocation.`,
      questionId: undefined,
      sectionId: undefined,
      status: 'pending',
      action: 'review_later',
    });
  }

  // 2. LANGUAGE AUDIT - check transcribed text for common spelling errors
  uploadedFiles.forEach((file) => {
    const text = file.transcribedText || '';
    const words = text.toLowerCase().split(/\s+/);
    Object.entries(SPELLING_MAP).forEach(([wrong, right]) => {
      if (words.includes(wrong)) {
        findings.push({
          id: generateId('audit-'),
          category: 'language',
          severity: 'needs_review',
          title: 'Possible Spelling Error',
          description: `File "${file.name}" contains "${wrong}" instead of "${right}".`,
          questionId: undefined,
          sectionId: undefined,
          originalValue: wrong,
          suggestedValue: right,
          status: 'pending',
          action: 'apply_correction',
        });
      }
    });
  });

  // 3. MATHEMATICS AUDIT - check for ambiguous patterns in transcribed text
  sections.forEach((section) => {
    section.questions.forEach((question) => {
      const text = question.text.toLowerCase();

      // Check for ambiguous fraction notation
      if (/\d+\/\d+\s*\+\s*\d+\/\d+/.test(text)) {
        findings.push({
          id: generateId('audit-'),
          category: 'mathematics',
          severity: 'needs_review',
          title: 'Ambiguous Mathematical Symbol',
          description: `Question ${question.number} contains fraction notation "${text.match(/\d+\/\d+\s*\+\s*\d+\/\d+/)?.[0] || ''}" that may need parentheses for clarity.`,
          questionId: question.id,
          sectionId: section.id,
          originalValue: question.text,
          suggestedValue: question.text.replace(/(\d+\/\d+)/g, '($1)'),
          status: 'pending',
          action: 'review_later',
        });
      }

      // Check for missing marks
      if (question.marks <= 0) {
        findings.push({
          id: generateId('audit-'),
          category: 'marks',
          severity: 'critical',
          title: 'Missing Marks Allocation',
          description: `Question ${question.number} has no marks assigned.`,
          questionId: question.id,
          sectionId: section.id,
          status: 'pending',
          action: 'apply_correction',
        });
      }
    });
  });

  // 4. STRUCTURE AUDIT - check question numbering
  sections.forEach((section) => {
    const expectedNumbers = section.questions.map((_, i) => i + 1);
    const actualNumbers = section.questions.map((q) => parseInt(q.number) || 0);
    const missingNumbers = expectedNumbers.filter((n, i) => actualNumbers[i] !== n);
    if (missingNumbers.length > 0) {
      findings.push({
        id: generateId('audit-'),
        category: 'structure',
        severity: 'needs_review',
        title: 'Question Numbering Issue',
        description: `Section "${section.title}" may have missing or out-of-sequence question numbers.`,
        sectionId: section.id,
        status: 'pending',
        action: 'apply_correction',
      });
    }

    // Check section title format
    if (!section.title.startsWith('Section')) {
      findings.push({
        id: generateId('audit-'),
        category: 'structure',
        severity: 'suggestion',
        title: 'Section Naming Convention',
        description: `Section "${section.title}" does not follow standard "Section X" naming convention.`,
        sectionId: section.id,
        status: 'pending',
        action: 'keep_original',
      });
    }
  });

  // 5. VISUAL AUDIT - check OCR quality
  uploadedFiles.forEach((file) => {
    if (file.qualityStatus === 'blurry' || file.qualityStatus === 'low_resolution') {
      findings.push({
        id: generateId('audit-'),
        category: 'visual',
        severity: file.qualityStatus === 'low_resolution' ? 'critical' : 'needs_review',
        title: 'Image Quality Issue',
        description: `Page "${file.name}" is marked as ${file.qualityStatus}. OCR accuracy may be reduced.`,
        status: 'pending',
        action: 'review_later',
        imageRef: file.name,
      });
    }

    // Low OCR confidence
    if (file.ocrResult && file.ocrResult.confidence < 0.6) {
      findings.push({
        id: generateId('audit-'),
        category: 'visual',
        severity: 'needs_review',
        title: 'Low OCR Confidence',
        description: `Page "${file.name}" has OCR confidence of ${(file.ocrResult.confidence * 100).toFixed(0)}%. Transcribed text may contain errors.`,
        status: 'pending',
        action: 'review_later',
      });
    }
  });

  return findings;
}

export function PaperAuditScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [findings, setFindings] = useState<AuditFinding[]>([]);
  const [activeCategory, setActiveCategory] = useState<'marks' | 'language' | 'mathematics' | 'structure' | 'visual'>('marks');
  const [showDetailModal, setShowDetailModal] = useState<AuditFinding | null>(null);
  const [isApproved, setIsApproved] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Load paper data from sessionStorage and generate real audit findings
  useEffect(() => {
    const generateFindings = () => {
      const savedPaper = sessionStorage.getItem('currentPaper');
      if (savedPaper) {
        try {
          const paper = JSON.parse(savedPaper);
          const newFindings = generateAuditFindings(
            paper.details ?? null,
            paper.sections ?? [],
            paper.uploadedFiles ?? []
          );
          setFindings(newFindings);
        } catch (e) {
          console.error('Failed to generate audit findings', e);
        }
      }
    };

    setIsGenerating(true);
    generateFindings();
    setIsGenerating(false);
  }, []);

  const categoryFindings = findings.filter((f) => f.category === activeCategory);
  const criticalCount = findings.filter((f) => f.severity === 'critical' && f.status === 'pending').length;
  const needsReviewCount = findings.filter((f) => f.severity === 'needs_review' && f.status === 'pending').length;
  const suggestionCount = findings.filter((f) => f.severity === 'suggestion' && f.status === 'pending').length;

  const handleAction = (findingId: string, action: 'apply_correction' | 'keep_original' | 'review_later') => {
    setFindings((prev) =>
      prev.map((f) =>
        f.id === findingId ? { ...f, status: 'resolved', action } : f
      )
    );
  };

  const handleViewDetail = (finding: AuditFinding) => {
    setShowDetailModal(finding);
  };

  const handleApprove = () => {
    if (criticalCount > 0) {
      if (!window.confirm('There are unresolved critical findings. Are you sure you want to approve?')) {
        return;
      }
    }
    setIsApproved(true);
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        const updatedPaper = { ...paper, currentStep: 6, isApproved: true, auditFindings: findings };
        sessionStorage.setItem('currentPaper', JSON.stringify(updatedPaper));
      } catch (e) {
        console.error('Failed to update paper', e);
      }
    }
    navigate(`/paper/${id}/preview`);
  };

  const handleBack = () => {
    navigate(`/paper/${id}/review`);
  };

  const handleRegenerate = () => {
    setIsGenerating(true);
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        const newFindings = generateAuditFindings(
          paper.details ?? null,
          paper.sections ?? [],
          paper.uploadedFiles ?? []
        );
        setFindings(newFindings);
      } catch (e) {
        console.error('Failed to regenerate findings', e);
      }
    }
    setIsGenerating(false);
  };

  const getCategoryIcon = (category: string) => {
    const cat = AUDIT_CATEGORIES.find((c) => c.id === category);
    return cat ? cat.icon : AlertCircle;
  };

  return (
    <Layout
      title="Paper Audit"
      onBack={handleBack}
      showBack
      step={5}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-gray-900">Quality Audit Results</h2>
            <p className="text-sm text-gray-500 mt-1">
              Review and resolve findings before approving the paper for export.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <Badge variant="danger">{criticalCount} Critical</Badge>
            <Badge variant="warning">{needsReviewCount} Needs Review</Badge>
            <Badge variant="primary">{suggestionCount} Suggestions</Badge>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRegenerate}
            disabled={isGenerating}
            isLoading={isGenerating}
          >
            <RotateCcw className="w-4 h-4" />
            Re-run Audit
          </Button>
          <span className="text-xs text-gray-500">
            Audit based on OCR-transcribed content from {findings.length > 0 ? 'uploaded images' : 'no images'}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-64 flex-shrink-0">
            <Card>
              <CardBody className="p-2">
                <nav className="space-y-1" aria-label="Audit categories">
                  {AUDIT_CATEGORIES.map((category) => {
                    const catFindings = findings.filter((f) => f.category === category.id);
                    const pendingCount = catFindings.filter((f) => f.status === 'pending').length;
                    const CategoryIcon = getCategoryIcon(category.id);
                    return (
                      <button
                        key={category.id}
                        onClick={() => setActiveCategory(category.id as typeof activeCategory)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          activeCategory === category.id
                            ? 'bg-blue-50 text-blue-700 border-l-2 border-blue-600'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <CategoryIcon className="w-5 h-5 flex-shrink-0" />
                        <span className="truncate">{category.label}</span>
                        {pendingCount > 0 && (
                          <span className="ml-auto badge bg-red-100 text-red-700 text-xs">{pendingCount}</span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </CardBody>
            </Card>
          </div>

          <div className="flex-1 min-w-0">
            <Card>
              <CardHeader className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900 capitalize">{activeCategory} Audit</h3>
                  <p className="text-sm text-gray-500">
                    {categoryFindings.length} finding{categoryFindings.length !== 1 ? 's' : ''} ({categoryFindings.filter(f => f.status === 'pending').length} pending)
                  </p>
                </div>
              </CardHeader>
              <CardBody className="p-0">
                {categoryFindings.length === 0 ? (
                  <div className="p-8 text-center">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <p className="text-gray-500">No findings in this category</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {categoryFindings.map((finding) => (
                      <FindingCard
                        key={finding.id}
                        finding={finding}
                        onAction={handleAction}
                        onViewDetail={handleViewDetail}
                      />
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button variant="secondary" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button
            variant={isApproved ? 'success' : 'primary'}
            onClick={handleApprove}
            disabled={criticalCount > 0 && !isApproved}
          >
            {isApproved ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Approved - Continue to Preview
              </>
            ) : criticalCount > 0 ? (
              <>
                <AlertCircle className="w-4 h-4" />
                Resolve Critical Issues First
              </>
            ) : (
              <>
                Approve Paper
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </div>
      </div>

      {showDetailModal && (
        <FindingDetailModal
          finding={showDetailModal}
          onClose={() => setShowDetailModal(null)}
          onAction={(action) => handleAction(showDetailModal.id, action)}
        />
      )}
    </Layout>
  );
}

interface FindingCardProps {
  finding: AuditFinding;
  onAction: (id: string, action: 'apply_correction' | 'keep_original' | 'review_later') => void;
  onViewDetail: (finding: AuditFinding) => void;
}

function FindingCard({ finding, onAction, onViewDetail }: FindingCardProps) {
  const severityColors = getSeverityColor(finding.severity);
  const Icon = finding.severity === 'critical' ? AlertCircle : finding.severity === 'needs_review' ? AlertTriangle : Info;

  return (
    <div className="p-4 hover:bg-gray-50">
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${severityColors.replace('text-', 'bg-').replace('border-', 'bg-')}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-medium text-gray-900">{finding.title}</h4>
            <Badge className={severityColors}>{getSeverityLabel(finding.severity)}</Badge>
            {finding.status === 'resolved' && (
              <Badge variant="success">Resolved</Badge>
            )}
            {finding.status === 'acknowledged' && (
              <Badge variant="gray">Acknowledged</Badge>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2">{finding.description}</p>
          {finding.questionId && (
            <p className="text-xs text-gray-500">Question: {finding.questionId}</p>
          )}
          <div className="flex items-center gap-2 mt-3">
            {finding.status === 'pending' && (
              <>
                {finding.action === 'apply_correction' && finding.suggestedValue && (
                  <Button variant="primary" size="sm" onClick={() => onAction(finding.id, 'apply_correction')}>
                    Apply Correction
                  </Button>
                )}
                {finding.action === 'keep_original' && (
                  <Button variant="secondary" size="sm" onClick={() => onAction(finding.id, 'keep_original')}>
                    Keep Original
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => onAction(finding.id, 'review_later')}>
                  Review Later
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onViewDetail(finding)}>
                  View Details
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface FindingDetailModalProps {
  finding: AuditFinding;
  onClose: () => void;
  onAction: (action: 'apply_correction' | 'keep_original' | 'review_later') => void;
}

function FindingDetailModal({ finding, onClose, onAction }: FindingDetailModalProps) {
  const Icon = finding.severity === 'critical' ? AlertCircle : finding.severity === 'needs_review' ? AlertTriangle : Info;
  const severityColors = getSeverityColor(finding.severity);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${severityColors.replace('text-', 'bg-').replace('border-', 'bg-')}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{finding.title}</h3>
              <Badge className={severityColors}>{getSeverityLabel(finding.severity)}</Badge>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-1">Description</h4>
            <p className="text-gray-900">{finding.description}</p>
          </div>

          {finding.originalValue && finding.suggestedValue && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-1">Original</h4>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 font-mono text-sm">{finding.originalValue}</div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-1">Suggested</h4>
                <div className="p-3 bg-green-50 rounded-lg border border-green-200 font-mono text-sm">{finding.suggestedValue}</div>
              </div>
            </div>
          )}

          {finding.imageRef && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-1">Reference Image</h4>
              <div className="bg-gray-100 rounded-lg border border-gray-200 p-4 text-center">
                <Image className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-xs text-gray-500">{finding.imageRef}</p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="secondary" onClick={onClose}>Close</Button>
            {finding.status === 'pending' && (
              <>
                {finding.action === 'apply_correction' && finding.suggestedValue && (
                  <Button variant="primary" onClick={() => { onAction('apply_correction'); onClose(); }}>
                    Apply Correction
                  </Button>
                )}
                {finding.action === 'keep_original' && (
                  <Button variant="secondary" onClick={() => { onAction('keep_original'); onClose(); }}>
                    Keep Original
                  </Button>
                )}
                <Button variant="outline" onClick={() => { onAction('review_later'); onClose(); }}>
                  Review Later
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
