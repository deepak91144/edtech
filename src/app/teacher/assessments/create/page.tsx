'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/useToast';

interface Question {
    type: 'multiple_choice' | 'single_choice' | 'true_false' | 'descriptive';
    text: string;
    options: string[];
    correctAnswer: string | string[];
    points: number;
}

export default function CreateAssessment() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [step, setStep] = useState(1);

    // Check if we're editing an existing assessment
    const assessmentId = searchParams.get('id');
    const isEditMode = !!assessmentId;

    // Basic Info State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [classId, setClassId] = useState('');
    const [subjectId, setSubjectId] = useState('');
    const [dueDate, setDueDate] = useState('');

    // Questions State
    const [questions, setQuestions] = useState<Question[]>([]);

    // Fetch existing assessment if editing
    const { data: existingAssessment, isLoading: loadingAssessment } = useQuery({
        queryKey: ['assessment', assessmentId],
        queryFn: async () => {
            const response = await api.get(`/assessments/${assessmentId}`);
            return response.data.assessment;
        },
        enabled: isEditMode
    });

    // Pre-fill form when editing
    useEffect(() => {
        if (existingAssessment && isEditMode) {
            setTitle(existingAssessment.title || '');
            setDescription(existingAssessment.description || '');
            setClassId(existingAssessment.classId?._id || existingAssessment.classId || '');
            setSubjectId(existingAssessment.subjectId?._id || existingAssessment.subjectId || '');
            setDueDate(existingAssessment.dueDate ? new Date(existingAssessment.dueDate).toISOString().slice(0, 16) : '');
            setQuestions(existingAssessment.questions || []);

            // Smart step detection:
            // If draft has questions, show step 2 (questions section)
            // If draft has no questions, show step 1 (basic details)
            if (existingAssessment.questions && existingAssessment.questions.length > 0) {
                setStep(2);
            } else {
                setStep(1);
            }
        }
    }, [existingAssessment, isEditMode]);

    // Fetch classes
    const { data: classes } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    // Fetch subjects for selected class
    const { data: subjects } = useQuery({
        queryKey: ['class-subjects', classId],
        queryFn: async () => {
            if (!classId) return [];
            const response = await api.get(`/classes/${classId}/subjects`);
            return response.data.subjects;
        },
        enabled: !!classId
    });

    const saveMutation = useMutation({
        mutationFn: async (data: any) => {
            if (isEditMode) {
                return await api.put(`/assessments/${assessmentId}`, data);
            } else {
                return await api.post('/assessments', data);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teacher-assessments'] });
            showToast(`Assessment ${isEditMode ? 'updated' : 'created'} successfully`, 'success');
            router.push('/teacher/assessments');
        },
        onError: (error: any) => {
            console.error('Error saving assessment:', error);
            const errorMessage = error?.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} assessment`;
            showToast(errorMessage, 'error');
        }
    });

    const addQuestion = (type: Question['type']) => {
        const newQuestion: Question = {
            type,
            text: '',
            options: type === 'true_false' ? ['True', 'False'] : ['Option 1', 'Option 2'],
            correctAnswer: type === 'multiple_choice' ? [] : '',
            points: 1
        };
        setQuestions([...questions, newQuestion]);
    };

    const updateQuestion = (index: number, field: keyof Question, value: any) => {
        const newQuestions = [...questions];
        newQuestions[index] = { ...newQuestions[index], [field]: value };
        setQuestions(newQuestions);
    };

    const removeQuestion = (index: number) => {
        setQuestions(questions.filter((_, i) => i !== index));
    };

    const handleSubmit = (status: 'draft' | 'published') => {
        // Clean up questions data before sending
        const cleanedQuestions = questions.map(q => {
            const cleaned: any = {
                type: q.type,
                text: q.text,
                points: q.points
            };

            // Preserve _id for existing questions (when editing)
            if ((q as any)._id) {
                cleaned._id = (q as any)._id;
            }

            // Only include options and correctAnswer for non-descriptive questions
            if (q.type !== 'descriptive') {
                if (q.type === 'true_false') {
                    cleaned.options = ['True', 'False'];
                } else {
                    cleaned.options = q.options;
                }
                cleaned.correctAnswer = q.correctAnswer;
            }

            return cleaned;
        });

        saveMutation.mutate({
            title,
            description,
            classId,
            subjectId: subjectId || undefined,
            dueDate,
            questions: cleanedQuestions,
            status
        });
    };

    const validateQuestion = (question: Question): boolean => {
        // Question text is required
        if (!question.text || question.text.trim() === '') return false;

        // Points must be greater than 0
        if (!question.points || question.points <= 0) return false;

        // For choice-based questions, validate options and correct answer
        if (question.type === 'single_choice' || question.type === 'multiple_choice') {
            // Must have at least 2 options
            if (!question.options || question.options.length < 2) return false;

            // All options must have text
            if (question.options.some(opt => !opt || opt.trim() === '')) return false;

            // Must have a correct answer selected
            if (question.type === 'single_choice') {
                if (!question.correctAnswer || question.correctAnswer === '') return false;
            } else {
                if (!Array.isArray(question.correctAnswer) || question.correctAnswer.length === 0) return false;
            }
        }

        // For true/false, must have correct answer
        if (question.type === 'true_false') {
            if (!question.correctAnswer || question.correctAnswer === '') return false;
        }

        return true;
    };

    const areAllQuestionsValid = (): boolean => {
        return questions.every(q => validateQuestion(q));
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-900">{isEditMode ? 'Edit Assessment' : 'Create Assessment'}</h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => router.back()}
                        className="px-4 py-2 text-gray-600 hover:text-gray-900"
                    >
                        Cancel
                    </button>
                    {step === 2 && (
                        <>
                            <button
                                onClick={() => handleSubmit('draft')}
                                disabled={saveMutation.isPending || !areAllQuestionsValid()}
                                className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
                                title={!areAllQuestionsValid() ? 'Please complete all required fields in questions' : ''}
                            >
                                {saveMutation.isPending ? 'Saving...' : 'Save as Draft'}
                            </button>
                            <button
                                onClick={() => handleSubmit('published')}
                                disabled={saveMutation.isPending || !areAllQuestionsValid()}
                                className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                                title={!areAllQuestionsValid() ? 'Please complete all required fields in questions' : ''}
                            >
                                {saveMutation.isPending ? 'Publishing...' : 'Publish Assessment'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-4 mb-8">
                <div className={`flex items-center gap-2 ${step === 1 ? 'text-indigo-600 font-bold' : 'text-gray-500'}`}>
                    <span className="w-8 h-8 rounded-full border-2 flex items-center justify-center border-current">1</span>
                    Basic Details
                </div>
                <div className="h-px bg-gray-300 w-12"></div>
                <div className={`flex items-center gap-2 ${step === 2 ? 'text-indigo-600 font-bold' : 'text-gray-500'}`}>
                    <span className="w-8 h-8 rounded-full border-2 flex items-center justify-center border-current">2</span>
                    Questions
                </div>
            </div>

            {step === 1 ? (
                <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            className={`w-full rounded-lg border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${!title || title.trim() === '' ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                }`}
                            placeholder="e.g., Mid-term Mathematics Test"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Class *</label>
                            <select
                                value={classId}
                                onChange={(e) => {
                                    setClassId(e.target.value);
                                    setSubjectId(''); // Reset subject when class changes
                                }}
                                required
                                className={`w-full rounded-lg border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${!classId ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                    }`}
                            >
                                <option value="">Select Class</option>
                                {classes?.map((cls: any) => (
                                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                            <select
                                value={subjectId}
                                onChange={(e) => setSubjectId(e.target.value)}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                disabled={!classId}
                            >
                                <option value="">Select Subject (Optional)</option>
                                {subjects?.map((subject: any) => (
                                    <option key={subject._id} value={subject._id}>{subject.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
                            <input
                                type="datetime-local"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                required
                                className={`w-full rounded-lg border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${!dueDate ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                    }`}
                            />
                        </div>
                    </div>
                    <div className="flex justify-between pt-4">
                        <button
                            onClick={() => handleSubmit('draft')}
                            disabled={!title || !classId || !dueDate || saveMutation.isPending}
                            className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {saveMutation.isPending ? 'Saving...' : 'Save as Draft'}
                        </button>
                        <button
                            onClick={() => setStep(2)}
                            disabled={!title || !classId || !dueDate}
                            className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Next: Add Questions
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Question List */}
                    {questions.map((q, qIndex) => (
                        <div key={qIndex} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 relative group">
                            <button
                                onClick={() => removeQuestion(qIndex)}
                                className="absolute top-4 right-4 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>

                            <div className="flex items-start gap-4 mb-4">
                                <span className="bg-gray-100 text-gray-600 w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                                    {qIndex + 1}
                                </span>
                                <div className="flex-1 space-y-4">
                                    <div className="flex gap-4 items-start">
                                        <div className="flex-1">
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Question Text *</label>
                                            <input
                                                type="text"
                                                value={q.text}
                                                onChange={(e) => updateQuestion(qIndex, 'text', e.target.value)}
                                                placeholder="Enter question text"
                                                required
                                                className={`w-full rounded-lg border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${q.text.trim() === '' ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                                    }`}
                                            />
                                        </div>
                                        <div className="w-24">
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Points *</label>
                                            <input
                                                type="number"
                                                value={q.points}
                                                onChange={(e) => updateQuestion(qIndex, 'points', parseInt(e.target.value) || 0)}
                                                required
                                                min="1"
                                                className={`w-full rounded-lg border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${!q.points || q.points <= 0 ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                                    }`}
                                            />
                                        </div>
                                    </div>

                                    {/* Options for Choice Types */}
                                    {(q.type === 'single_choice' || q.type === 'multiple_choice') && (
                                        <div className="space-y-2">
                                            <label className="block text-xs font-medium text-gray-600">
                                                Options * (Select correct answer{q.type === 'multiple_choice' ? 's' : ''})
                                            </label>
                                            {(!q.correctAnswer || (Array.isArray(q.correctAnswer) && q.correctAnswer.length === 0)) && (
                                                <p className="text-xs text-red-600 italic">⚠ Please select at least one correct answer</p>
                                            )}
                                            <div className="ml-2 space-y-2">
                                                {q.options.map((opt, optIndex) => (
                                                    <div key={optIndex} className="flex items-center gap-2">
                                                        <input
                                                            type={q.type === 'single_choice' ? 'radio' : 'checkbox'}
                                                            name={`q-${qIndex}`}
                                                            checked={Array.isArray(q.correctAnswer)
                                                                ? q.correctAnswer.includes(opt)
                                                                : q.correctAnswer === opt
                                                            }
                                                            onChange={() => {
                                                                if (q.type === 'single_choice') {
                                                                    updateQuestion(qIndex, 'correctAnswer', opt);
                                                                } else {
                                                                    const current = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
                                                                    const newAnswers = current.includes(opt)
                                                                        ? current.filter(a => a !== opt)
                                                                        : [...current, opt];
                                                                    updateQuestion(qIndex, 'correctAnswer', newAnswers);
                                                                }
                                                            }}
                                                            className="text-indigo-600 focus:ring-indigo-500"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={opt}
                                                            onChange={(e) => {
                                                                const newOptions = [...q.options];
                                                                newOptions[optIndex] = e.target.value;
                                                                updateQuestion(qIndex, 'options', newOptions);
                                                            }}
                                                            placeholder={`Option ${optIndex + 1} *`}
                                                            required
                                                            className={`flex-1 rounded-md border shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm ${!opt || opt.trim() === '' ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                                                }`}
                                                        />
                                                        <button
                                                            onClick={() => {
                                                                const newOptions = q.options.filter((_, i) => i !== optIndex);
                                                                updateQuestion(qIndex, 'options', newOptions);
                                                            }}
                                                            className="text-gray-400 hover:text-red-500"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ))}
                                                <button
                                                    onClick={() => updateQuestion(qIndex, 'options', [...q.options, `Option ${q.options.length + 1}`])}
                                                    className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                                                >
                                                    + Add Option
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* True/False Options */}
                                    {q.type === 'true_false' && (
                                        <div className="flex gap-4 ml-2">
                                            {['True', 'False'].map((opt) => (
                                                <label key={opt} className="flex items-center gap-2">
                                                    <input
                                                        type="radio"
                                                        name={`q-${qIndex}`}
                                                        checked={q.correctAnswer === opt}
                                                        onChange={() => updateQuestion(qIndex, 'correctAnswer', opt)}
                                                        className="text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    <span className="text-gray-700">{opt}</span>
                                                </label>
                                            ))}
                                        </div>
                                    )}

                                    {/* Descriptive Hint */}
                                    {q.type === 'descriptive' && (
                                        <p className="text-sm text-gray-500 italic ml-2">
                                            This question will require manual grading.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Add Question Buttons */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <button
                            onClick={() => addQuestion('single_choice')}
                            className="p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition-all text-gray-600 hover:text-indigo-700 font-medium text-center"
                        >
                            + Single Choice
                        </button>
                        <button
                            onClick={() => addQuestion('multiple_choice')}
                            className="p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition-all text-gray-600 hover:text-indigo-700 font-medium text-center"
                        >
                            + Multiple Choice
                        </button>
                        <button
                            onClick={() => addQuestion('true_false')}
                            className="p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition-all text-gray-600 hover:text-indigo-700 font-medium text-center"
                        >
                            + True/False
                        </button>
                        <button
                            onClick={() => addQuestion('descriptive')}
                            className="p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition-all text-gray-600 hover:text-indigo-700 font-medium text-center"
                        >
                            + Descriptive
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
