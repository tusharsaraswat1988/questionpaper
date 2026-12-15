import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Card, CardBody } from '../components/ui/Card';
import { Layout } from '../components/layout/Layout';
import { Alert } from '../components/ui/Alert';
import { EXAM_TYPES, SUBJECTS, PAPER_LANGUAGES } from '../types';
import { generateId } from '../utils/helpers';

interface FormData {
  schoolName: string;
  classLabel: string;
  section: string;
  subject: string;
  paperLanguage: string;
  examType: string;
  examDate: string;
  duration: string;
  maximumMarks: number;
}

const initialFormData: FormData = {
  schoolName: '',
  classLabel: '',
  section: '',
  subject: '',
  paperLanguage: 'ENGLISH',
  examType: '',
  examDate: '',
  duration: '',
  maximumMarks: 50,
};

export function PaperDetailsScreen() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field: keyof FormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    const requiredFields: (keyof FormData)[] = [
      'schoolName',
      'classLabel',
      'section',
      'subject',
      'examType',
      'examDate',
      'duration',
      'maximumMarks',
    ];

    requiredFields.forEach((field) => {
      const value = formData[field];
      if (!value || (typeof value === 'string' && value.trim() === '')) {
        newErrors[field] = 'This field is required';
      }
    });

    if (formData.maximumMarks && formData.maximumMarks <= 0) {
      newErrors.maximumMarks = 'Must be greater than 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      const paperId = generateId('paper-');
      const paperData = {
        id: paperId,
        details: formData,
        sections: [],
        uploadedFiles: [],
        currentStep: 2,
        auditFindings: [],
        isApproved: false,
        version: 1,
      };
      sessionStorage.setItem('currentPaper', JSON.stringify(paperData));
      setIsSubmitting(false);
      navigate(`/paper/${paperId}/upload`);
    }, 500);
  };

  const handleBack = () => {
    navigate('/');
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <Layout
      title="Paper Details"
      onBack={handleBack}
      showBack
      step={1}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
        <Card>
          <CardBody className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="School Name"
                value={formData.schoolName}
                onChange={(e) => handleChange('schoolName', e.target.value)}
                error={errors.schoolName}
                placeholder="e.g., ABC Public School"
                autoComplete="organization"
              />
              <Input
                label="Class"
                value={formData.classLabel}
                onChange={(e) => handleChange('classLabel', e.target.value)}
                error={errors.classLabel}
                placeholder="e.g., VIII, 8, Class 8"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Section"
                value={formData.section}
                onChange={(e) => handleChange('section', e.target.value)}
                error={errors.section}
                placeholder="e.g., A, B, 1"
              />
              <Select
                label="Subject"
                value={formData.subject}
                onChange={(e) => handleChange('subject', e.target.value)}
                error={errors.subject}
                options={SUBJECTS}
                placeholder="Select subject"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Paper Language"
                value={formData.paperLanguage}
                onChange={(e) => handleChange('paperLanguage', e.target.value)}
                options={PAPER_LANGUAGES}
                placeholder="Select language"
              />
              <Select
                label="Examination Type"
                value={formData.examType}
                onChange={(e) => handleChange('examType', e.target.value)}
                error={errors.examType}
                options={EXAM_TYPES}
                placeholder="Select examination type"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                type="date"
                label="Examination Date"
                value={formData.examDate}
                onChange={(e) => handleChange('examDate', e.target.value)}
                error={errors.examDate}
                min={today}
              />
              <Input
                label="Duration"
                value={formData.duration}
                onChange={(e) => handleChange('duration', e.target.value)}
                error={errors.duration}
                placeholder="e.g., 2 Hours, 90 Minutes"
              />
            </div>

            <Input
              type="number"
              label="Maximum Marks"
              value={formData.maximumMarks}
              onChange={(e) => handleChange('maximumMarks', parseInt(e.target.value) || 0)}
              error={errors.maximumMarks}
              min={1}
              max={500}
            />

            <Alert variant="info" className="text-sm">
              <strong>Note:</strong> Subject and Paper Language are independent fields. For example, you can have Subject: Mathematics with Language: English, or Subject: Hindi with Language: Hindi.
            </Alert>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button type="button" variant="secondary" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                Continue
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </Layout>
  );
}