import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Download, FileText, Image, CheckCircle, HelpCircle, FileType, Layout, Scissors } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Layout as LayoutComp } from '../components/layout/Layout';
import { MOCK_PAPER_DETAILS, MOCK_SECTIONS } from '../data/mockData';
import { calculateTotalMarks, getExamTypeLabel } from '../utils/helpers';

const EXPORT_FORMATS = [
  { value: 'PDF', label: 'PDF', icon: FileText, desc: 'Best for printing and sharing. Preserves layout exactly.' },
  { value: 'JPG', label: 'JPG', icon: Image, desc: 'High-resolution page images. Good for digital sharing.' },
  { value: 'DOCX', label: 'Word (.docx)', icon: FileType, desc: 'Editable document. Opens in Word and LibreOffice.' },
] as const;

const PAPER_LAYOUTS = [
  { value: 'A4', label: 'A4', icon: Layout, desc: 'One logical page per A4 sheet (210 × 297 mm). Standard printing.' },
  { value: 'A5', label: 'A5', icon: Layout, desc: 'One logical page per A5 sheet (148 × 210 mm). Half-size printing.' },
  { value: 'A5_DUPLEX', label: 'A5 Duplex on A4', icon: Scissors, desc: 'Two A5 copies side-by-side on A4 landscape. Cut to get two identical papers.' },
] as const;

export function ExportScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [format, setFormat] = useState<'PDF' | 'JPG' | 'DOCX'>('PDF');
  const [paperSize, setPaperSize] = useState<'A4' | 'A5' | 'A5_DUPLEX'>('A4');
  const [includeCutGuides, setIncludeCutGuides] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const totalMarks = calculateTotalMarks(MOCK_SECTIONS);

  const handleExport = async () => {
    setIsExporting(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsExporting(false);
    setExportComplete(true);

    // Create a mock download
    const blob = new Blob(['Mock export content'], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    setDownloadUrl(url);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${MOCK_PAPER_DETAILS.schoolName.replace(/\s+/g, '_')}_${MOCK_PAPER_DETAILS.classLabel}_${MOCK_PAPER_DETAILS.subject}_${getExamTypeLabel(MOCK_PAPER_DETAILS.examType)}.${format.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleBack = () => {
    navigate(`/paper/${id}/preview`);
  };

  const handleDownload = () => {
    if (downloadUrl) {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${MOCK_PAPER_DETAILS.schoolName.replace(/\s+/g, '_')}_${MOCK_PAPER_DETAILS.classLabel}_${MOCK_PAPER_DETAILS.subject}_${getExamTypeLabel(MOCK_PAPER_DETAILS.examType)}.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleNewPaper = () => {
    navigate('/');
  };

  return (
    <LayoutComp
      title="Export Paper"
      onBack={handleBack}
      showBack
      step={7}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Export Question Paper</h3>
                <p className="text-sm text-gray-500">
                  {MOCK_PAPER_DETAILS.schoolName} • Class {MOCK_PAPER_DETAILS.classLabel} • {MOCK_PAPER_DETAILS.subject}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardBody className="space-y-6">
            {totalMarks !== MOCK_PAPER_DETAILS.maximumMarks && (
              <Alert variant="warning" title="Marks Mismatch">
                Declared: {MOCK_PAPER_DETAILS.maximumMarks} • Calculated: {totalMarks}. Please resolve in Audit before final export.
              </Alert>
            )}

            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Export Format</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {EXPORT_FORMATS.map((f) => (
                  <button
                    key={f.value}
                    onClick={() => setFormat(f.value as 'PDF' | 'JPG' | 'DOCX')}
                    className={`p-4 rounded-lg border-2 transition-all text-left ${
                      format === f.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <f.icon className={`w-6 h-6 ${format === f.value ? 'text-blue-600' : 'text-gray-400'}`} />
                      <div>
                        <p className="font-medium text-gray-900">{f.label}</p>
                        <p className="text-xs text-gray-500">{f.desc}</p>
                      </div>
                    </div>
                    {format === f.value && (
                      <CheckCircle className="w-5 h-5 text-blue-600 ml-auto" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Paper Layout</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {PAPER_LAYOUTS.map((l) => (
                  <button
                    key={l.value}
                    onClick={() => {
                      setPaperSize(l.value as 'A4' | 'A5' | 'A5_DUPLEX');
                      if (l.value === 'A5_DUPLEX') setIncludeCutGuides(true);
                    }}
                    className={`p-4 rounded-lg border-2 transition-all text-left ${
                      paperSize === l.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <l.icon className={`w-6 h-6 mt-0.5 ${paperSize === l.value ? 'text-blue-600' : 'text-gray-400'}`} />
                      <div>
                        <p className="font-medium text-gray-900">{l.label}</p>
                        <p className="text-xs text-gray-500">{l.desc}</p>
                      </div>
                    </div>
                    {paperSize === l.value && (
                      <CheckCircle className="w-5 h-5 text-blue-600 ml-auto mt-0.5" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {paperSize === 'A5_DUPLEX' && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-medium text-blue-900">A5 Duplex on A4 Layout</h5>
                    <p className="text-sm text-blue-800 mt-1">
                      Each A4 landscape sheet contains two identical A5 pages side-by-side.
                      The reverse side contains the next two pages duplicated similarly.
                      Cut vertically at the centre to produce two independent A5 copies.
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeCutGuides}
                          onChange={(e) => setIncludeCutGuides(e.target.checked)}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-blue-800">Include cut guides</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-600">
                <span className="font-medium">Estimated pages:</span> {MOCK_SECTIONS.length} sections, ~{Math.ceil(MOCK_SECTIONS.reduce((sum, s) => sum + s.questions.length, 0) / 5)} pages
              </div>
              <Button
                variant="primary"
                size="lg"
                onClick={handleExport}
                disabled={isExporting}
                isLoading={isExporting}
              >
                <Download className="w-5 h-5" />
                {isExporting ? 'Generating...' : `Export as ${format}`}
              </Button>
            </div>
          </CardBody>
        </Card>

        {exportComplete && (
          <Card className="border-green-200 bg-green-50">
            <CardBody className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-green-900">Export Complete!</h4>
                  <p className="text-sm text-green-700 mt-1">
                    Your {format} file has been generated and downloaded.
                    {paperSize === 'A5_DUPLEX' && ' Remember to print double-sided (flip on short edge) for correct duplex layout.'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleDownload}>
                    <Download className="w-4 h-4" />
                    Download Again
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleNewPaper}>
                    Create Another Paper
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardBody className="p-6">
            <h4 className="font-medium text-gray-900 mb-4">Export Summary</h4>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">School</dt>
                <dd className="font-medium text-gray-900">{MOCK_PAPER_DETAILS.schoolName}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Class & Section</dt>
                <dd className="font-medium text-gray-900">{MOCK_PAPER_DETAILS.classLabel}{MOCK_PAPER_DETAILS.section && ` - ${MOCK_PAPER_DETAILS.section}`}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Subject</dt>
                <dd className="font-medium text-gray-900">{MOCK_PAPER_DETAILS.subject}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Examination</dt>
                <dd className="font-medium text-gray-900">{getExamTypeLabel(MOCK_PAPER_DETAILS.examType)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Date</dt>
                <dd className="font-medium text-gray-900">{MOCK_PAPER_DETAILS.examDate}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Duration</dt>
                <dd className="font-medium text-gray-900">{MOCK_PAPER_DETAILS.duration}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Maximum Marks</dt>
                <dd className="font-medium text-gray-900">{MOCK_PAPER_DETAILS.maximumMarks}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Calculated Marks</dt>
                <dd className={`font-medium ${totalMarks !== MOCK_PAPER_DETAILS.maximumMarks ? 'text-red-600' : 'text-gray-900'}`}>{totalMarks}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Export Format</dt>
                <dd className="font-medium text-gray-900">{format}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Paper Layout</dt>
                <dd className="font-medium text-gray-900">{paperSize === 'A5_DUPLEX' ? 'A5 Duplex on A4' : paperSize}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </div>
    </LayoutComp>
  );
}