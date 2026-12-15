import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, Trash2, ChevronDown, ChevronUp, Edit2, RotateCcw, Image } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { Input, Textarea, Select } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Layout } from '../components/layout/Layout';
import { Tabs, TabsList, Tab } from '../components/ui/Tabs';
import { QUESTION_TYPES, type QuestionType } from '../types';
import { MOCK_SECTIONS, MOCK_PAPER_DETAILS, DIAGRAM_IMAGES } from '../data/mockData';
import { generateId } from '../utils/helpers';
import type { Section, Question, SubQuestion, QuestionOption } from '../types';

export function QuestionReviewScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [sections, setSections] = useState<Section[]>(MOCK_SECTIONS);
  const [activeSectionId, setActiveSectionId] = useState<string>(MOCK_SECTIONS[0]?.id || '');
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [showAddQuestionModal, setShowAddQuestionModal] = useState(false);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [newQuestionSectionId, setNewQuestionSectionId] = useState<string>('');


  const totalMarks = sections.reduce((sum, section) => {
    return sum + section.questions.reduce((s, q) => {
      let marks = q.marks;
      if (q.subQuestions && q.subQuestions.length > 0) {
        marks = q.subQuestions.reduce((sqSum, sq) => sqSum + sq.marks, 0);
      }
      return s + marks;
    }, 0);
  }, 0);

  const handleAddSection = () => {
    const newSection: Section = {
      id: generateId('sec-'),
      order: sections.length + 1,
      title: `Section ${String.fromCharCode(65 + sections.length)} - New Section`,
      choiceRule: { type: 'ALL_COMPULSORY' },
      questions: [],
    };
    setSections([...sections, newSection]);
    setShowAddSectionModal(false);
  };

  const handleAddQuestion = (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    const newQuestion: Question = {
      id: generateId('q-'),
      number: String(section.questions.length + 1),
      type: 'SHORT_ANSWER',
      text: '',
      marks: 1,
      sectionId,
      options: [],
      subQuestions: [],
      mediaRefs: [],
    };
    setSections(
      sections.map((s) =>
        s.id === sectionId ? { ...s, questions: [...s.questions, newQuestion] } : s
      )
    );
    setEditingQuestionId(newQuestion.id);
    setShowAddQuestionModal(false);
  };

  const handleUpdateQuestion = (questionId: string, updates: Partial<Question>) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) =>
          q.id === questionId ? { ...q, ...updates } : q
        ),
      }))
    );
  };

  const handleDeleteQuestion = (sectionId: string, questionId: string) => {
    setSections(
      sections.map((section) =>
        section.id === sectionId
          ? { ...section, questions: section.questions.filter((q) => q.id !== questionId) }
          : section
      )
    );
  };

  const handleReorderQuestions = (sectionId: string, fromIndex: number, toIndex: number) => {
    setSections(
      sections.map((section) => {
        if (section.id !== sectionId) return section;
        const newQuestions = [...section.questions];
        const [removed] = newQuestions.splice(fromIndex, 1);
        newQuestions.splice(toIndex, 0, removed);
        return { ...section, questions: newQuestions.map((q, i) => ({ ...q, number: String(i + 1) })) };
      })
    );
  };

  const handleAddSubQuestion = (questionId: string) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => {
          if (q.id !== questionId) return q;
          const subQuestions = q.subQuestions || [];
          const newSub: SubQuestion = {
            id: generateId('sq-'),
            number: String(subQuestions.length + 1),
            text: '',
            marks: 1,
            type: 'SHORT_ANSWER',
          };
          return { ...q, subQuestions: [...subQuestions, newSub] };
        }),
      }))
    );
  };

  const handleUpdateSubQuestion = (questionId: string, subQuestionId: string, updates: Partial<SubQuestion>) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => {
          if (q.id !== questionId) return q;
          return {
            ...q,
            subQuestions: q.subQuestions?.map((sq) =>
              sq.id === subQuestionId ? { ...sq, ...updates } : sq
            ),
          };
        }),
      }))
    );
  };

  const handleDeleteSubQuestion = (questionId: string, subQuestionId: string) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => {
          if (q.id !== questionId) return q;
          return {
            ...q,
            subQuestions: q.subQuestions?.filter((sq) => sq.id !== subQuestionId).map((sq, i) => ({ ...sq, number: String(i + 1) })),
          };
        }),
      }))
    );
  };

  const handleAddOption = (questionId: string) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => {
          if (q.id !== questionId) return q;
          const options = q.options || [];
          const newOption: QuestionOption = {
            id: generateId('opt-'),
            label: String.fromCharCode(65 + options.length),
            text: '',
          };
          return { ...q, options: [...options, newOption] };
        }),
      }))
    );

  const handleUpdateOption = (questionId: string, optionId: string, updates: Partial<QuestionOption>) => {
    setSections(
      sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => {
          if (q.id !== questionId) return q;
          return {
            ...q,
            options: q.options?.map((opt) =>
              opt.id === optionId ? { ...opt, ...updates } : opt
            ),
          };
        }),
      }))
    );
  };

  const handleBack = () => {
    navigate(`/paper/${id}/analysis`);
  };

  const handleContinue = () => {
    const savedPaper = sessionStorage.getItem('currentPaper');
    if (savedPaper) {
      try {
        const paper = JSON.parse(savedPaper);
        const updatedPaper = { ...paper, currentStep: 5, sections };
        sessionStorage.setItem('currentPaper', JSON.stringify(updatedPaper));
      } catch (e) {
        console.error('Failed to update paper', e);
      }
    }
    navigate(`/paper/${id}/audit`);
  };

  const currentSection = sections.find((s) => s.id === activeSectionId);

  return (
    <Layout
      title="Question Review"
      onBack={handleBack}
      showBack
      step={4}
      totalSteps={5}
      stepLabels={['Details', 'Upload', 'Analysis', 'Review', 'Audit']}
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Questions Organized by Section</h2>
            <p className="text-sm text-gray-500">
              Total: {sections.reduce((sum, s) => sum + s.questions.length, 0)} questions • {totalMarks} marks (Declared: {MOCK_PAPER_DETAILS.maximumMarks})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowAddSectionModal(true)}>
              <Plus className="w-4 h-4" />
              Add Section
            </Button>
          </div>
        </div>

        {totalMarks !== MOCK_PAPER_DETAILS.maximumMarks && (
          <Alert variant="warning" title="Marks Mismatch">
            Declared Maximum Marks: {MOCK_PAPER_DETAILS.maximumMarks}. Calculated Marks: {totalMarks}. Difference: {Math.abs(totalMarks - MOCK_PAPER_DETAILS.maximumMarks)} Marks.
          </Alert>
        )}

        <Tabs defaultTab={activeSectionId} onChange={setActiveSectionId} className="mb-6">
          <TabsList className="overflow-x-auto">
            {sections.map((section) => (
              <Tab key={section.id} value={section.id}>
                {section.title}
              </Tab>
            ))}
          </TabsList>
        </Tabs>

        {currentSection && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900">{currentSection.title}</h3>
              <Button variant="outline" size="sm" onClick={() => {
                setNewQuestionSectionId(currentSection.id);
                setShowAddQuestionModal(true);
              }}>
                <Plus className="w-4 h-4" />
                Add Question
              </Button>
            </div>

            {currentSection.questions.length === 0 ? (
              <Card>
                <CardBody className="py-12 text-center">
                  <Image className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No questions in this section yet</p>
                  <Button variant="outline" className="mt-3" onClick={() => {
                    setNewQuestionSectionId(currentSection.id);
                    setShowAddQuestionModal(true);
                  }}>
                    Add First Question
                  </Button>
                </CardBody>
              </Card>
            ) : (
              <div className="space-y-3">
                {currentSection.questions.map((question, qIndex) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    index={qIndex}
                    isEditing={editingQuestionId === question.id}
                    onEdit={() => setEditingQuestionId(question.id)}
                    onCancel={() => setEditingQuestionId(null)}
                    onSave={(updates) => handleUpdateQuestion(question.id, updates)}
                    onDelete={() => handleDeleteQuestion(currentSection.id, question.id)}
                    onMoveUp={() => qIndex > 0 && handleReorderQuestions(currentSection.id, qIndex, qIndex - 1)}
                    onMoveDown={() => qIndex < currentSection.questions.length - 1 && handleReorderQuestions(currentSection.id, qIndex, qIndex + 1)}
                    onAddSubQuestion={() => handleAddSubQuestion(question.id)}
                    onUpdateSubQuestion={(sqId, updates) => handleUpdateSubQuestion(question.id, sqId, updates)}
                    onDeleteSubQuestion={(sqId) => handleDeleteSubQuestion(question.id, sqId)}
                    onAddOption={() => handleAddOption(question.id)}
                    onUpdateOption={(optId, updates) => handleUpdateOption(question.id, optId, updates)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <Button variant="secondary" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button variant="primary" onClick={handleContinue}>
            Continue to Audit
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <AddQuestionModal
        isOpen={showAddQuestionModal}
        onClose={() => setShowAddQuestionModal(false)}
        sectionId={newQuestionSectionId}
        onAdd={handleAddQuestion}
      />

      <AddSectionModal
        isOpen={showAddSectionModal}
        onClose={() => setShowAddSectionModal(false)}
        onAdd={handleAddSection}
      />
    </Layout>
  );
}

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
  onAddOption: () => void;
  onUpdateOption: (optId: string, updates: Partial<QuestionOption>) => void;
}

function QuestionCard({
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
                    <div key={sq.id} className="grid grid-cols-1 md:grid-cols-4 gap-2">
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
                  <Trash2 className="w-4 h-4" />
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

function AddQuestionModal({ isOpen, onClose, sectionId, onAdd }: { isOpen: boolean; onClose: () => void; sectionId: string; onAdd: (sectionId: string) => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Question</h3>
        <p className="text-sm text-gray-500 mb-4">A new question will be added to the end of the section.</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => { onAdd(sectionId); onClose(); }}>
            Add Question
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddSectionModal({ isOpen, onClose, onAdd }: { isOpen: boolean; onClose: () => void; onAdd: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Section</h3>
        <p className="text-sm text-gray-500 mb-4">A new section will be added at the end.</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => { onAdd(); onClose(); }}>
            Add Section
          </Button>
        </div>
      </div>
    </div>
  );
}