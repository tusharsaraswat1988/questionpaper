import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, FileText, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import { Layout } from '../components/layout/Layout';
import { MOCK_PAPER_DETAILS, MOCK_SECTIONS } from '../data/mockData';
import { getExamTypeLabel } from '../utils/helpers';
import type { Section, Question } from '../types';

const PAPER_SIZES: { value: string; label: string }[] = [
  { value: 'A4', label: 'A4 (210 × 297 mm)' },
  { value: 'A5', label: 'A5 (148 × 210 mm)' },
];

export function PaperPreviewScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [paperSize, setPaperSize] = useState<'A4' | 'A5'>('A4');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    calculatePages();
    window.addEventListener('resize', calculatePages);
    return () => window.removeEventListener('resize', calculatePages);
  }, [paperSize, MOCK_SECTIONS, MOCK_PAPER_DETAILS]);

  const calculatePages = () => {
    // Simplified: one page per section for demo
    setTotalPages(Math.max(1, MOCK_SECTIONS.length));
  };

  const handleBack = () => {
    navigate(`/paper/${id}/audit`);
  };

  const handleExport = () => {
    navigate(`/paper/${id}/export`);
  };

  const handlePrint = () => {
    window.print();
  };

  const getPageContent = (pageIndex: number) => {
    // Simplified: distribute sections across pages
    const sectionsPerPage = Math.ceil(MOCK_SECTIONS.length / totalPages);
    const startIdx = pageIndex * sectionsPerPage;
    const endIdx = Math.min(startIdx + sectionsPerPage, MOCK_SECTIONS.length);
    return MOCK_SECTIONS.slice(startIdx, endIdx);
  };

  const renderQuestion = (question: Question) => {
    return (
      <div key={question.id} className="mb-4 break-inside-avoid-page">
        <div className="flex items-start gap-3 mb-1">
          <span className="font-medium text-gray-900 min-w-[2.5rem]">{question.number}.</span>
          <span className="flex-1 text-gray-900">{question.text}</span>
          <span className="text-gray-600 font-medium">({question.marks})</span>
        </div>

        {question.options && question.options.length > 0 && (
          <div className="ml-6 space-y-1">
            {question.options.map((option) => (
              <div key={option.id} className="flex items-center gap-2 text-gray-700">
                <span className="font-medium min-w-[1.5rem]">{option.label}.</span>
                <span>{option.text}</span>
              </div>
            ))}
          </div>
        )}

        {question.subQuestions && question.subQuestions.length > 0 && (
          <div className="ml-6 space-y-1 mt-2">
            {question.subQuestions.map((sq) => (
              <div key={sq.id} className="flex items-center gap-2 text-gray-700">
                <span className="font-medium min-w-[2rem]">{question.number}{sq.number}.</span>
                <span className="flex-1">{sq.text}</span>
                <span className="text-gray-600">({sq.marks})</span>
              </div>
            ))}
          </div>
        )}

        {question.mediaRefs && question.mediaRefs.length > 0 && (
          <div className="ml-6 mt-2 space-y-2">
            {question.mediaRefs.map((ref) => (
              <div key={ref} className="border border-gray-200 rounded-lg overflow-hidden max-w-xs">
                <div className="bg-gray-100 p-2 flex items-center gap-2 border-b border-gray-200">
                  <RotateCcw className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-700">Diagram: {ref}</span>
                </div>
                <div className="aspect-[4/3] bg-gray-50 flex items-center justify-center">
                  <div className="text-center p-4 text-gray-500">
                    <RotateCcw className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm">[Diagram Placeholder]</p>
                    <p className="text-xs">{ref}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSection = (section: Section) => (
    <div className="mb-6 break-inside-avoid-page">
      <h3 className="text-lg font-semibold text-gray-900 mb-3 pb-2 border-b border-gray-300">
        {section.title}
      </h3>
      <div className="space-y-3">
        {section.questions.map((q) => renderQuestion(q))}
      </div>
    </div>
  );

  const pageSections = getPageContent(currentPage);

  return (
    <Layout
      title="Paper Preview"
      onBack={handleBack}
      showBack
      step={6}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Print Preview</h2>
            <p className="text-sm text-gray-500">
              {MOCK_PAPER_DETAILS.schoolName} • Class {MOCK_PAPER_DETAILS.classLabel}{MOCK_PAPER_DETAILS.section && ` - ${MOCK_PAPER_DETAILS.section}`} • {MOCK_PAPER_DETAILS.subject}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Select
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as 'A4' | 'A5')}
              options={PAPER_SIZES}
              className="w-auto min-w-[200px]"
            />
            <Button variant="outline" size="sm" onClick={() => setScale(Math.max(0.5, scale - 0.1))} aria-label="Zoom out">
              <Minimize2 className="w-4 h-4" />
            </Button>
            <span className="text-sm text-gray-600 px-2">{Math.round(scale * 100)}%</span>
            <Button variant="outline" size="sm" onClick={() => setScale(Math.min(2, scale + 0.1))} aria-label="Zoom in">
              <Maximize2 className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <FileText className="w-4 h-4" />
              Print
            </Button>
            <Button variant="primary" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </div>

        <div className="bg-gray-100 rounded-lg p-6 min-h-[600px]">
          <div className="flex flex-wrap justify-center gap-6" style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}>
            <div
              className={`bg-white shadow-xl ${paperSize === 'A4' ? 'w-[794px]' : 'w-[560px]'} min-h-[1123px] p-8 md:p-12`}
              style={{
                width: paperSize === 'A4' ? '794px' : '560px',
                minHeight: paperSize === 'A4' ? '1123px' : '794px',
              }}
            >
              {/* Header */}
              <div className="mb-8 text-center border-b-2 border-gray-900 pb-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-1">{MOCK_PAPER_DETAILS.schoolName}</h1>
                <p className="text-gray-600 mb-2">{getExamTypeLabel(MOCK_PAPER_DETAILS.examType)}</p>
                <div className="flex justify-center gap-6 text-sm text-gray-600 mb-2">
                  <span>Class: {MOCK_PAPER_DETAILS.classLabel}{MOCK_PAPER_DETAILS.section && ` - ${MOCK_PAPER_DETAILS.section}`}</span>
                  <span>Subject: {MOCK_PAPER_DETAILS.subject}</span>
                  <span>Language: {MOCK_PAPER_DETAILS.paperLanguage}</span>
                </div>
                <div className="flex justify-center gap-8 text-sm text-gray-600">
                  <span>Time Allowed: {MOCK_PAPER_DETAILS.duration}</span>
                  <span>Maximum Marks: {MOCK_PAPER_DETAILS.maximumMarks}</span>
                </div>
              </div>

              {/* Student Fields */}
              <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                <div className="border-b border-gray-300 pb-1">
                  <span className="text-gray-500">Name:</span>
                  <span className="ml-2 text-gray-900">________________________</span>
                </div>
                <div className="border-b border-gray-300 pb-1">
                  <span className="text-gray-500">Roll No:</span>
                  <span className="ml-2 text-gray-900">________________________</span>
                </div>
              </div>

              {/* General Instructions */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-2">General Instructions:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
                  <li>All questions are compulsory unless otherwise stated.</li>
                  <li>Figures to the right indicate full marks.</li>
                  <li>Draw neat diagrams wherever necessary.</li>
                  <li>Use of calculator is not permitted.</li>
                </ol>
              </div>

              {/* Questions */}
              <div className="space-y-4">
                {pageSections.map((section) => renderSection(section))}
              </div>

              {/* Footer */}
              <div className="mt-8 flex justify-between items-end">
                <div className="text-sm text-gray-500">Page {currentPage + 1} of {totalPages}</div>
                <div className="text-sm text-gray-500">{MOCK_PAPER_DETAILS.schoolName}</div>
              </div>
            </div>
          </div>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <span className="text-sm text-gray-600">
              Page {currentPage + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage === totalPages - 1}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </Layout>
  );
}