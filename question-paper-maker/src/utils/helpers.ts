// Utility functions

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Section } from '../types';

export function cn(...inputs: unknown[]) {
  return twMerge(clsx(inputs));
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function generateId(prefix: string = ''): string {
  return `${prefix}${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getExamTypeLabel(examType: string): string {
  const types: Record<string, string> = {
    CLASS_TEST: 'Class Test',
    UNIT_TEST: 'Unit Test',
    MONTHLY_TEST: 'Monthly Test',
    WEEKLY_TEST: 'Weekly Test',
    QUARTERLY_EXAM: 'Quarterly Examination',
    HALF_YEARLY_EXAM: 'Half Yearly Examination',
    ANNUAL_EXAM: 'Annual Examination',
    PRE_BOARD_EXAM: 'Pre-Board Examination',
    PRACTICE_TEST: 'Practice Test',
    OTHER: 'Other',
  };
  return types[examType] || examType;
}

export function getSubjectLabel(subject: string): string {
  const subjects: Record<string, string> = {
    MATHEMATICS: 'Mathematics',
    ENGLISH: 'English',
    HINDI: 'Hindi',
    SANSKRIT: 'Sanskrit',
    SCIENCE: 'Science',
    SOCIAL_SCIENCE: 'Social Science',
    PHYSICS: 'Physics',
    CHEMISTRY: 'Chemistry',
    BIOLOGY: 'Biology',
    COMPUTER_SCIENCE: 'Computer Science',
    OTHER: 'Other',
  };
  return subjects[subject] || subject;
}

export function getLanguageLabel(language: string): string {
  const languages: Record<string, string> = {
    ENGLISH: 'English',
    HINDI: 'Hindi',
    SANSKRIT: 'Sanskrit',
    OTHER: 'Other',
  };
  return languages[language] || language;
}

export function calculateTotalMarks(sections: Section[]): number {
  return sections.reduce((total, section) => {
    return total + section.questions.reduce((sectionTotal, question) => {
      let questionMarks = question.marks;
      if (question.subQuestions && question.subQuestions.length > 0) {
        questionMarks = question.subQuestions.reduce((subTotal, sq) => subTotal + sq.marks, 0);
      }
      return sectionTotal + questionMarks;
    }, 0);
  }, 0);
}

export function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'text-red-600 bg-red-50 border-red-200';
    case 'needs_review':
      return 'text-amber-600 bg-amber-50 border-amber-200';
    case 'suggestion':
      return 'text-blue-600 bg-blue-50 border-blue-200';
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

export function getSeverityLabel(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'Critical';
    case 'needs_review':
      return 'Needs Review';
    case 'suggestion':
      return 'Suggestion';
    default:
      return severity;
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-700';
    case 'processing':
      return 'bg-blue-100 text-blue-700';
    case 'review':
      return 'bg-amber-100 text-amber-700';
    case 'approved':
      return 'bg-green-100 text-green-700';
    case 'exported':
      return 'bg-purple-100 text-purple-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

export function getQualityStatusColor(status: string): string {
  switch (status) {
    case 'clear':
      return 'bg-green-100 text-green-700';
    case 'blurry':
      return 'bg-red-100 text-red-700';
    case 'low_resolution':
      return 'bg-amber-100 text-amber-700';
    case 'cropped':
      return 'bg-amber-100 text-amber-700';
    case 'shadow':
      return 'bg-amber-100 text-amber-700';
    case 'rotated':
      return 'bg-amber-100 text-amber-700';
    case 'pending':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

export function getQualityStatusLabel(status: string): string {
  switch (status) {
    case 'clear':
      return 'Clear';
    case 'blurry':
      return 'Blurry';
    case 'low_resolution':
      return 'Low Resolution';
    case 'cropped':
      return 'Cropped';
    case 'shadow':
      return 'Shadow';
    case 'rotated':
      return 'Rotated';
    case 'pending':
      return 'Pending';
    default:
      return status;
  }
}