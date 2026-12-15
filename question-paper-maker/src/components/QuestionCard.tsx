import { useState } from 'react';
import { ChevronDown, ChevronUp, Edit2, Trash2, Image, Plus, RotateCcw } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardBody } from './ui/Card';
import { Input, Textarea, Select } from './ui/Input';
import { Badge } from './ui/Badge';
import { QUESTION_TYPES, type QuestionType } from '../types';
import type { Question, SubQuestion, QuestionOption } from '../types';

interface QuestionCardProps {
  question: Question;
  index: number;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (updates: Partial<Question>) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onAddSubQuestion: () => void;
  onUpdateSubQuestion: (sqId: string, updates: Partial<SubQuestion>) => void;
  onDeleteSubQuestion: (sqId: string) => void;
  onAddOption: () => void;
  onUpdateOption: (optId: string, updates: Partial<QuestionOption>) => void;
}

export function QuestionCard({
  question,
  index,
  isEditing,
  onEdit,
  onCancel,
  onSave,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddSubQuestion,
  onUpdateSubQuestion,
  onDeleteSubQuestion,
  onAddOption,
  onUpdateOption,
}: QuestionCardProps) {
  const [localText, setLocalText] = useState(question.text);
  const [localMarks, setLocalMarks] = useState(question.marks);
  const [localNumber, setLocalNumber] = useState(question.number);
  const [localType, setLocalType] = useState<QuestionType>(question.type);

  if (isEditing) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardBody className="p-4 space-y-4">
          <div className="flex items-start gap-4">
            <div className="flex flex-col items-center gap-1 text-gray-400">
              <Button variant="ghost" size="icon" onClick={onMoveUp} disabled={index === 0} aria-label="Move up">
                <ChevronUp className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={onMoveDown} aria-label="Move down">
                <ChevronDown className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input
                  label="Question No."
                  value={localNumber}
                  onChange={(e) => setLocalNumber(e.target.value)}
                  placeholder="1"
                />
                <Select
                  label="Type"
                  value={localType}
                  onChange={(e) => setLocalType(e.target.value as QuestionType)}
                  options={QUESTION_TYPES}
                />
                <Input
                  type="number"
                  label="Marks"
                  value={localMarks}
                  onChange={(e) => setLocalMarks(parseInt(e.target.value) || 0)}
                  min={0}
                  max={100}
                />
              </div>

              <Textarea
                label="Question Text"
                value={localText}
                onChange={(e) => setLocalText(e.target.value)}
                placeholder="Enter question text..."
                rows={3}
              />

              {localType === 'MCQ' && (
                <div className="space-y-2 border-t border-gray-200 pt-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-medium text-gray-700">Options</h5>
                    <Button variant="ghost" size="sm" onClick={onAddOption}>
                      <Plus className="w-3 h-3" />
                      Add Option
                    </Button>
                  </div>
                  {question.options?.map((option) => (
                    <div key={option.id} className="flex items-center gap-2">
                      <span className="w-6 text-center font-medium text-gray-500">{option.label}</span>
                      <Input
                        value={option.text}
                        onChange={(e) => onUpdateOption(option.id, { text: e.target.value })}
                        placeholder={`Option ${option.label}`}
                        className="flex-1"
                      />
                    </div>
                  ))}
                </div>
              )}

              {(question.subQuestions && question.subQuestions.length > 0) || localType === 'LONG_ANSWER' ? (
                <div className="space-y-2 border-t border-gray-200 pt-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-medium text-gray-700">Sub-questions</h5>
                    <Button variant="ghost" size="sm" onClick={onAddSubQuestion}>
                      <Plus className="w-3 h-3" />
                      Add Sub-question
                    </Button>
                  </div>
                  {question.subQuestions?.map((sq) => (
                    <div key={sq.id} className="grid grid-cols-1 md:grid-cols-5 gap-2">
                      <Input
                        label="No."
                        value={sq.number}
                        onChange={(e) => onUpdateSubQuestion(sq.id, { number: e.target.value })}
                        className="md:col-span-1"
                      />
                      <Input
                        label="Text"
                        value={sq.text}
                        onChange={(e) => onUpdateSubQuestion(sq.id, { text: e.target.value })}
                        className="md:col-span-2"
                      />
                      <Input
                        type="number"
                        label="Marks"
                        value={sq.marks}
                        onChange={(e) => onUpdateSubQuestion(sq.id, { marks: parseInt(e.target.value) || 0 })}
                        className="md:col-span-1"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteSubQuestion(sq.id)}
                        aria-label="Delete sub-question"
                        className="md:col-span-1 flex justify-center"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}

              {question.mediaRefs && question.mediaRefs.length > 0 && (
                <div className="border-t border-gray-200 pt-3">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Associated Images</h5>
                  <div className="flex flex-wrap gap-2">
                    {question.mediaRefs.map((ref) => (
                      <Button
                        key={ref}
                        variant="outline"
                        size="sm"
                        disabled
                      >
                        <RotateCcw className="w-3 h-3" />
                        {ref} (view in preview)
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
                <Button variant="secondary" onClick={onCancel}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={() => onSave({ text: localText, marks: localMarks, number: localNumber, type: localType })}
                >
                  Save
                </Button>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onDelete} className="text-red-600 hover:bg-red-50" aria-label="Delete question">
              <Trash2 className="w-5 h-5" />
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody className="p-4">
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-1 text-gray-400">
            <Button variant="ghost" size="icon" onClick={onMoveUp} disabled={index === 0} aria-label="Move up">
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onMoveDown} aria-label="Move down">
              <ChevronDown className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div className="flex items-center gap-2">
                <Badge variant="gray">Q{question.number}</Badge>
                <Badge variant="primary">{question.type}</Badge>
                <span className="text-sm font-medium text-gray-900">({question.marks} marks)</span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Edit question">
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={onDelete} className="text-red-600 hover:bg-red-50" aria-label="Delete question">
                  <Trash2 className="w-4 h-5" />
                </Button>
              </div>
            </div>
            <p className="text-gray-900">{question.text || '<empty>'}</p>

            {question.options && question.options.length > 0 && (
              <div className="mt-3 space-y-1 ml-6">
                {question.options.map((option) => (
                  <div key={option.id} className="flex items-center gap-2 text-sm text-gray-700">
                    <span className="w-6 font-medium text-gray-500">{option.label}.</span>
                    <span>{option.text}</span>
                  </div>
                ))}
              </div>
            )}

            {question.subQuestions && question.subQuestions.length > 0 && (
              <div className="mt-3 space-y-1 ml-6">
                {question.subQuestions.map((sq) => (
                  <div key={sq.id} className="flex items-center gap-2 text-sm text-gray-700">
                    <span className="font-medium text-gray-500">{question.number}{sq.number}.</span>
                    <span>{sq.text}</span>
                    <span className="text-gray-500">({sq.marks} marks)</span>
                  </div>
                ))}
              </div>
            )}

            {question.mediaRefs && question.mediaRefs.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {question.mediaRefs.map((ref) => (
                  <Button
                    key={ref}
                    variant="outline"
                    size="sm"
                    disabled
                  >
                    <Image className="w-3 h-3" />
                    View {ref} (in preview)
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}