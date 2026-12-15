import { Link } from 'react-router-dom';
import { Plus, FileText, Clock, CheckCircle, MoreHorizontal } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Layout } from '../components/layout/Layout';
import { formatDate, getStatusColor, getExamTypeLabel, getSubjectLabel } from '../utils/helpers';
import { MOCK_RECENT_PAPERS } from '../data/mockData';
import type { RecentPaper } from '../types';

export function HomeScreen() {
  const recentPapers: RecentPaper[] = MOCK_RECENT_PAPERS;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-blue-100 text-blue-600 mb-6">
            <FileText className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Question Paper Maker</h1>
          <p className="text-gray-500 text-lg">
            Create professional question papers with ease. Upload questions, review with AI-powered audit, and export in multiple formats.
          </p>
        </div>

        <div className="mb-8">
          <Link to="/paper/details" className="block">
            <Button variant="primary" size="lg" className="w-full py-4 text-lg gap-3">
              <Plus className="w-6 h-6" />
              Create Question Paper
            </Button>
          </Link>
          <p className="text-center text-sm text-gray-500 mt-3">
            Start a new paper by entering examination details and uploading questions
          </p>
        </div>

        {recentPapers.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Papers</h2>
              <Link to="/recent" className="text-sm text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {recentPapers.map((paper) => (
                <Link key={paper.id} to={`/paper/${paper.id}/review`} className="block">
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardBody className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-gray-900 truncate">
                              Class {paper.classLabel} — {getSubjectLabel(paper.subject)}
                            </h3>
                            <Badge variant="gray">{getExamTypeLabel(paper.examType)}</Badge>
                          </div>
                          <p className="text-sm text-gray-500">
                            Last modified: {formatDate(paper.lastModified)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <Badge className={getStatusColor(paper.status)}>
                            {paper.status.charAt(0).toUpperCase() + paper.status.slice(1)}
                          </Badge>
                          <MoreHorizontal className="w-5 h-5 text-gray-400" />
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 border-t border-gray-200 pt-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">How it works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-blue-100 text-blue-600 mb-3 mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">Enter Details</h4>
              <p className="text-sm text-gray-500">Fill in school, class, subject, and examination information</p>
            </div>
            <div className="text-center p-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-green-100 text-green-600 mb-3 mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">Upload Questions</h4>
              <p className="text-sm text-gray-500">Type, paste, or upload images/PDFs of your questions</p>
            </div>
            <div className="text-center p-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-purple-100 text-purple-600 mb-3 mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">Review & Export</h4>
              <p className="text-sm text-gray-500">Audit for errors, preview the paper, and export as PDF, JPG, or DOCX</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}