'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

interface Question {
    type: 'multiple_choice' | 'single_choice' | 'true_false' | 'descriptive';
    text: string;
    options: string[];
    correctAnswer: string | string[];
    points: number;
}

export default function CreateAssessment() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [step, setStep] = useState(1);

    // Basic Info State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [classId, setClassId] = useState('');
    const [dueDate, setDueDate] = useState('');

    // Questions State
    const [questions, setQuestions] = useState<Question[]>([]);

    // Fetch classes
    const { data: classes } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.post('/assessments', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['assessments'] });
            router.push('/teacher/assessments');
        },
        onError: (error) => {
            console.error('Error creating assessment:', error);
            alert('Failed to create assessment');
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

    const handleSubmit = () => {
        createMutation.mutate({
            title,
            description,
            classId,
            dueDate,
            questions,
            status: 'published' // Or add a draft option
        });
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-900">Create Assessment</h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => router.back()}
                        className="px-4 py-2 text-gray-600 hover:text-gray-900"
                    >
                        Cancel
                    </button>
                    {step === 2 && (
                        <button
                            onClick={handleSubmit}
                            disabled={createMutation.isPending}
                            className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                        >
                            {createMutation.isPending ? 'Creating...' : 'Publish Assessment'}
                        </button>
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
                        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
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
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                            <select
                                value={classId}
                                onChange={(e) => setClassId(e.target.value)}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                            >
                                <option value="">Select Class</option>
                                {classes?.map((cls: any) => (
                                    <option key={cls._id} value={cls._id}>{cls.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                            <input
                                type="datetime-local"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end pt-4">
                        <button
                            onClick={() => setStep(2)}
                            disabled={!title || !classId}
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
                                    <div className="flex gap-4">
                                        <input
                                            type="text"
                                            value={q.text}
                                            onChange={(e) => updateQuestion(qIndex, 'text', e.target.value)}
                                            placeholder="Enter question text"
                                            className="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                        />
                                        <input
                                            type="number"
                                            value={q.points}
                                            onChange={(e) => updateQuestion(qIndex, 'points', parseInt(e.target.value))}
                                            className="w-20 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                            min="0"
                                        />
                                    </div>

                                    {/* Options for Choice Types */}
                                    {(q.type === 'single_choice' || q.type === 'multiple_choice') && (
                                        <div className="space-y-2 ml-2">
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
                                                        className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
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
