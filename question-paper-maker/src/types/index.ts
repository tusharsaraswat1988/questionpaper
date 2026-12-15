// Core types for Question Paper Maker

export interface School {
  id: string;
  name: string;
  logo?: string;
}

export type ExamType = 
  | 'CLASS_TEST'
  | 'UNIT_TEST'
  | 'MONTHLY_TEST'
  | 'WEEKLY_TEST'
  | 'QUARTERLY_EXAM'
  | 'HALF_YEARLY_EXAM'
  | 'ANNUAL_EXAM'
  | 'PRE_BOARD_EXAM'
  | 'PRACTICE_TEST'
  | 'OTHER';

export const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: 'CLASS_TEST', label: 'Class Test' },
  { value: 'UNIT_TEST', label: 'Unit Test' },
  { value: 'MONTHLY_TEST', label: 'Monthly Test' },
  { value: 'WEEKLY_TEST', label: 'Weekly Test' },
  { value: 'QUARTERLY_EXAM', label: 'Quarterly Examination' },
  { value: 'HALF_YEARLY_EXAM', label: 'Half Yearly Examination' },
  { value: 'ANNUAL_EXAM', label: 'Annual Examination' },
  { value: 'PRE_BOARD_EXAM', label: 'Pre-Board Examination' },
  { value: 'PRACTICE_TEST', label: 'Practice Test' },
  { value: 'OTHER', label: 'Other' },
];

export type PaperLanguage = 'ENGLISH' | 'HINDI' | 'SANSKRIT' | 'OTHER';

export const PAPER_LANGUAGES: { value: PaperLanguage; label: string }[] = [
  { value: 'ENGLISH', label: 'English' },
  { value: 'HINDI', label: 'Hindi' },
  { value: 'SANSKRIT', label: 'Sanskrit' },
  { value: 'OTHER', label: 'Other' },
];

export type Subject = 
  | 'MATHEMATICS'
  | 'ENGLISH'
  | 'HINDI'
  | 'SANSKRIT'
  | 'SCIENCE'
  | 'SOCIAL_SCIENCE'
  | 'PHYSICS'
  | 'CHEMISTRY'
  | 'BIOLOGY'
  | 'COMPUTER_SCIENCE'
  | 'OTHER';

export const SUBJECTS: { value: Subject; label: string }[] = [
  { value: 'MATHEMATICS', label: 'Mathematics' },
  { value: 'ENGLISH', label: 'English' },
  { value: 'HINDI', label: 'Hindi' },
  { value: 'SANSKRIT', label: 'Sanskrit' },
  { value: 'SCIENCE', label: 'Science' },
  { value: 'SOCIAL_SCIENCE', label: 'Social Science' },
  { value: 'PHYSICS', label: 'Physics' },
  { value: 'CHEMISTRY', label: 'Chemistry' },
  { value: 'BIOLOGY', label: 'Biology' },
  { value: 'COMPUTER_SCIENCE', label: 'Computer Science' },
  { value: 'OTHER', label: 'Other' },
];

export interface PaperDetails {
  schoolName: string;
  classLabel: string;
  section: string;
  subject: Subject;
  paperLanguage: PaperLanguage;
  examType: ExamType;
  examDate: string;
  duration: string;
  maximumMarks: number;
}

export type QuestionType = 
  | 'MCQ'
  | 'SHORT_ANSWER'
  | 'LONG_ANSWER'
  | 'FILL_IN_BLANK'
  | 'TRUE_FALSE'
  | 'MATCH_THE_FOLLOWING'
  | 'NUMERICAL'
  | 'DIAGRAM_BASED'
  | 'PASSAGE_BASED'
  | 'OTHER';

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'MCQ', label: 'Multiple Choice' },
  { value: 'SHORT_ANSWER', label: 'Short Answer' },
  { value: 'LONG_ANSWER', label: 'Long Answer' },
  { value: 'FILL_IN_BLANK', label: 'Fill in the Blank' },
  { value: 'TRUE_FALSE', label: 'True/False' },
  { value: 'MATCH_THE_FOLLOWING', label: 'Match the Following' },
  { value: 'NUMERICAL', label: 'Numerical' },
  { value: 'DIAGRAM_BASED', label: 'Diagram Based' },
  { value: 'PASSAGE_BASED', label: 'Passage Based' },
  { value: 'OTHER', label: 'Other' },
];

export interface QuestionOption {
  id: string;
  label: string;
  text: string;
}

export interface SubQuestion {
  id: string;
  number: string;
  text: string;
  marks: number;
  type: QuestionType;
  options?: QuestionOption[];
  mediaRefs?: string[];
}

export interface Question {
  id: string;
  number: string;
  type: QuestionType;
  text: string;
  marks: number;
  sectionId: string;
  subQuestions?: SubQuestion[];
  options?: QuestionOption[];
  mediaRefs?: string[];
  confidence?: {
    ocr: number;
    structure: number;
  };
  sourceRefs?: SourceRef[];
}

export interface SourceRef {
  page: number;
  blockId: string;
  coordinates?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface Section {
  id: string;
  order: number;
  title: string;
  choiceRule?: {
    type: 'ALL_COMPULSORY' | 'ATTEMPT_ANY' | 'INTERNAL_CHOICE';
    attemptCount?: number;
  };
  questions: Question[];
}

export interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  preview?: string;
  qualityStatus?: 'pending' | 'clear' | 'blurry' | 'low_resolution' | 'cropped' | 'shadow' | 'rotated';
  pageNumber?: number;
  ocrResult?: OCRResult;
  ocrStatus?: 'idle' | 'processing' | 'complete' | 'error';
  ocrError?: string;
  ocrProgress?: number;
  transcribedText?: string;
  editedText?: string;
}

export interface OCRResult {
  text: string;
  confidence: number;
  words: OCRWord[];
  lines: OCRLine[];
  paragraphs: OCRParagraph[];
}

export interface OCRWord {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export interface OCRLine {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  words: OCRWord[];
}

export interface OCRParagraph {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  lines: OCRLine[];
}

export type QualityStatus = 'pending' | 'clear' | 'blurry' | 'low_resolution' | 'cropped' | 'shadow' | 'rotated';

export interface ProcessingStage {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  progress: number;
}

export const PROCESSING_STAGES: ProcessingStage[] = [
  { id: 'quality', name: 'Checking image quality', status: 'pending', progress: 0 },
  { id: 'detect', name: 'Detecting document pages', status: 'pending', progress: 0 },
  { id: 'extract', name: 'Extracting text', status: 'pending', progress: 0 },
  { id: 'math', name: 'Recognising mathematics and diagrams', status: 'pending', progress: 0 },
  { id: 'structure', name: 'Structuring questions', status: 'pending', progress: 0 },
  { id: 'audit', name: 'Auditing the paper', status: 'pending', progress: 0 },
];

export type AuditSeverity = 'critical' | 'needs_review' | 'suggestion';

export interface AuditFinding {
  id: string;
  category: 'marks' | 'language' | 'mathematics' | 'structure' | 'visual';
  severity: AuditSeverity;
  title: string;
  description: string;
  questionId?: string;
  sectionId?: string;
  originalValue?: string;
  suggestedValue?: string;
  imageRef?: string;
  status: 'pending' | 'resolved' | 'acknowledged';
  action?: 'apply_correction' | 'keep_original' | 'review_later';
}

export type ExportFormat = 'PDF' | 'JPG' | 'DOCX';
export type PaperSize = 'A4' | 'A5' | 'A5_DUPLEX';

export interface ExportOptions {
  format: ExportFormat;
  paperSize: PaperSize;
  includeCutGuides?: boolean;
}

export interface PaperState {
  id: string;
  details: PaperDetails | null;
  sections: Section[];
  uploadedFiles: UploadedFile[];
  currentStep: number;
  auditFindings: AuditFinding[];
  isApproved: boolean;
  version: number;
}

export interface RecentPaper {
  id: string;
  classLabel: string;
  subject: string;
  examType: ExamType;
  lastModified: string;
  status: 'draft' | 'processing' | 'review' | 'approved' | 'exported';
}