import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Clock, Plus, Trash2, Edit2, MoreHorizontal } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Layout } from '../components/layout/Layout';
import { formatDate, getStatusColor, getExamTypeLabel, getSubjectLabel } from '../utils/helpers';
import { MOCK_RECENT_PAPERS } from '../data/mockData';
import type { RecentPaper } from '../types';

export function RecentPapersScreen() {
  const recentPapers: RecentPaper[] = MOCK_RECENT_PAPERS;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => window.history.back()} aria-label="Go back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Recent Papers</h1>
              <p className="text-gray-500">Manage your question papers</p>
            </div>
          </div>
          <Link to="/paper/details">
            <Button variant="primary">
              <Plus className="w-4 h-4" />
              Create New Paper
            </Button>
          </Link>
        </div>

        {recentPapers.length === 0 ? (
          <Card>
            <CardBody className="py-16 text-center">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No papers yet</h3>
              <p className="text-gray-500 mb-6">Create your first question paper to get started</p>
              <Link to="/paper/details">
                <Button variant="primary">
                  <Plus className="w-4 h-4" />
                  Create Question Paper
                </Button>
              </Link>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-3">
            {recentPapers.map((paper) => (
              <Card key={paper.id} className="hover:shadow-md transition-shadow">
                <CardBody className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-gray-900 truncate">
                          Class {paper.classLabel} — {getSubjectLabel(paper.subject)}
                        </h3>
                        <Badge variant="gray">{getExamTypeLabel(paper.examType)}</Badge>
                      </div>
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Last modified: {formatDate(paper.lastModified)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge className={getStatusColor(paper.status)}>
                        {paper.status.charAt(0).toUpperCase() + paper.status.slice(1)}
                      </Badge>
                      <div className="relative">
                        <Button variant="ghost" size="icon" aria-label="More options">
                          <MoreHorizontal className="w-5 h-5" />
                        </Button>
                        <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                          <Link
                            to={`/paper/${paper.id}/review`}
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                          >
                            <Edit2 className="w-4 h-4" />
                            Continue Editing
                          </Link>
                          <Link
                            to={`/paper/${paper.id}/preview`}
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                          >
                            <FileText className="w-4 h-4" />
                            Preview
                          </Link>
                          <button className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-50 flex items-center gap-2">
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-8 border-t border-gray-200 pt-6">
          <Link to="/">
            <Button variant="ghost">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}