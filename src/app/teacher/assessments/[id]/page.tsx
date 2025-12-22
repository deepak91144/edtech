'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useToast } from '@/hooks/useToast';

interface Question {
    _id?: string;
    type: 'multiple_choice' | 'single_choice' | 'true_false' | 'descriptive';
    text: string;
    options?: string[];
    correctAnswer?: string | string[];
    points: number;
}

export default function AssessmentDetails() {
    const params = useParams();
    const router = useRouter();
    const { showToast, showConfirm } = useToast();
    const queryClient = useQueryClient();
    const id = params.id as string;

    const [isEditing, setIsEditing] = useState(false);
    const [editedQuestions, setEditedQuestions] = useState<Question[]>([]);

    // Fetch assessment details
    const { data: assessment, isLoading: assessmentLoading } = useQuery({
        queryKey: ['assessment', id],
        queryFn: async () => {
            const response = await api.get(`/assessments/${id}`);
            return response.data.assessment;
        },
    });

    // Fetch submissions
    const { data: submissions, isLoading: submissionsLoading } = useQuery({
        queryKey: ['assessment-submissions', id],
        queryFn: async () => {
            const response = await api.get(`/assessments/${id}/submissions`);
            return response.data.submissions;
        },
        refetchInterval: 10000, // Refetch every 10 seconds to show new submissions
        refetchIntervalInBackground: false, // Only refetch when tab is active
    });

    const updateMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.put(`/assessments/${id}`, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['assessment', id] });
            setIsEditing(false);
            showToast('Assessment updated successfully', 'success');
        },
        onError: (error: any) => {
            const errorMessage = error?.response?.data?.message || 'Failed to update assessment';
            showToast(errorMessage, 'error');
        }
    });

    const publishMutation = useMutation({
        mutationFn: async () => {
            return await api.put(`/assessments/${id}`, { status: 'published' });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['assessment', id] });
            queryClient.invalidateQueries({ queryKey: ['teacher-assessments'] });
            showToast('Assessment published successfully', 'success');
        },
        onError: (error: any) => {
            const errorMessage = error?.response?.data?.message || 'Failed to publish assessment';
            showToast(errorMessage, 'error');
        }
    });

    const handleEdit = () => {
        setEditedQuestions(assessment.questions);
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setEditedQuestions([]);
    };

    const handleSave = () => {
        updateMutation.mutate({
            questions: editedQuestions
        });
    };

    const handlePublish = () => {
        if (assessment.questions.length === 0) {
            showToast('Cannot publish assessment without questions', 'error');
            return;
        }

        showConfirm({
            title: 'Publish Assessment',
            message: 'Are you sure you want to publish this assessment? Once published, it cannot be edited.',
            confirmText: 'Publish',
            cancelText: 'Cancel',
            type: 'warning',
            onConfirm: () => {
                publishMutation.mutate();
            }
        });
    };

    const updateQuestion = (index: number, field: keyof Question, value: any) => {
        const newQuestions = [...editedQuestions];
        newQuestions[index] = { ...newQuestions[index], [field]: value };
        setEditedQuestions(newQuestions);
    };

    if (assessmentLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    const isDraft = assessment.status === 'draft';
    const displayQuestions = isEditing ? editedQuestions : assessment.questions;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Assessment Header */}
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-3xl font-bold text-gray-900">{assessment.title}</h1>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${assessment.status === 'published'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-yellow-100 text-yellow-700'
                                }`}>
                                {assessment.status}
                            </span>
                        </div>
                        <p className="text-gray-600 mt-2">{assessment.description}</p>
                        <div className="flex gap-4 mt-4 text-sm text-gray-500">
                            <span>Due: {assessment.dueDate ? new Date(assessment.dueDate).toLocaleDateString() : 'No due date'}</span>
                            <span>Questions: {assessment.questions.length}</span>
                            <span>Total Points: {assessment.questions.reduce((sum: number, q: any) => sum + q.points, 0)}</span>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Link
                            href="/teacher/assessments"
                            className="px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Back
                        </Link>
                        {isDraft && !isEditing && (
                            <>
                                <button
                                    onClick={handleEdit}
                                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                                >
                                    Edit Questions
                                </button>
                                <button
                                    onClick={handlePublish}
                                    disabled={publishMutation.isPending}
                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                >
                                    {publishMutation.isPending ? 'Publishing...' : 'Publish Assessment'}
                                </button>
                            </>
                        )}
                        {isEditing && (
                            <>
                                <button
                                    onClick={handleCancelEdit}
                                    className="px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={updateMutation.isPending}
                                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Questions Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Questions</h2>

                {displayQuestions.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                        No questions added yet.
                    </div>
                ) : (
                    <div className="space-y-6">
                        {displayQuestions.map((question: Question, qIndex: number) => (
                            <div key={qIndex} className="border border-gray-200 rounded-lg p-6 bg-gray-50">
                                <div className="flex items-start gap-4">
                                    <span className="bg-indigo-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                                        {qIndex + 1}
                                    </span>
                                    <div className="flex-1">
                                        {/* Question Text */}
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                value={question.text}
                                                onChange={(e) => updateQuestion(qIndex, 'text', e.target.value)}
                                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 mb-3"
                                                placeholder="Enter question text"
                                            />
                                        ) : (
                                            <p className="text-lg font-semibold text-gray-900 mb-3">{question.text}</p>
                                        )}

                                        {/* Question Type Badge */}
                                        <div className="flex items-center gap-3 mb-4">
                                            <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                                                {question.type.replace('_', ' ').toUpperCase()}
                                            </span>
                                            {isEditing ? (
                                                <input
                                                    type="number"
                                                    value={question.points}
                                                    onChange={(e) => updateQuestion(qIndex, 'points', parseInt(e.target.value))}
                                                    className="w-20 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
                                                    min="0"
                                                />
                                            ) : (
                                                <span className="text-sm text-gray-600 font-medium">{question.points} points</span>
                                            )}
                                        </div>

                                        {/* Options for Choice Types */}
                                        {(question.type === 'single_choice' || question.type === 'multiple_choice') && (
                                            <div className="space-y-2">
                                                {question.options?.map((option, optIndex) => {
                                                    const isCorrect = Array.isArray(question.correctAnswer)
                                                        ? question.correctAnswer.includes(option)
                                                        : question.correctAnswer === option;

                                                    return (
                                                        <div key={optIndex} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                                                            {isEditing ? (
                                                                <>
                                                                    <input
                                                                        type={question.type === 'single_choice' ? 'radio' : 'checkbox'}
                                                                        name={`q-${qIndex}`}
                                                                        checked={isCorrect}
                                                                        onChange={() => {
                                                                            if (question.type === 'single_choice') {
                                                                                updateQuestion(qIndex, 'correctAnswer', option);
                                                                            } else {
                                                                                const current = Array.isArray(question.correctAnswer) ? question.correctAnswer : [];
                                                                                const newAnswers = current.includes(option)
                                                                                    ? current.filter(a => a !== option)
                                                                                    : [...current, option];
                                                                                updateQuestion(qIndex, 'correctAnswer', newAnswers);
                                                                            }
                                                                        }}
                                                                        className="text-indigo-600 focus:ring-indigo-500"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        value={option}
                                                                        onChange={(e) => {
                                                                            const newOptions = [...(question.options || [])];
                                                                            newOptions[optIndex] = e.target.value;
                                                                            updateQuestion(qIndex, 'options', newOptions);
                                                                        }}
                                                                        className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
                                                                    />
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isCorrect ? 'border-green-500 bg-green-500' : 'border-gray-300'
                                                                        }`}>
                                                                        {isCorrect && (
                                                                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                            </svg>
                                                                        )}
                                                                    </div>
                                                                    <span className={`flex-1 ${isCorrect ? 'font-semibold text-green-700' : 'text-gray-700'}`}>
                                                                        {option}
                                                                    </span>
                                                                    {isCorrect && (
                                                                        <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                                                                            Correct Answer
                                                                        </span>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {/* True/False Options */}
                                        {question.type === 'true_false' && (
                                            <div className="space-y-2">
                                                {['True', 'False'].map((option) => {
                                                    const isCorrect = question.correctAnswer === option;
                                                    return (
                                                        <div key={option} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                                                            {isEditing ? (
                                                                <>
                                                                    <input
                                                                        type="radio"
                                                                        name={`q-${qIndex}`}
                                                                        checked={isCorrect}
                                                                        onChange={() => updateQuestion(qIndex, 'correctAnswer', option)}
                                                                        className="text-indigo-600 focus:ring-indigo-500"
                                                                    />
                                                                    <span className="text-gray-700">{option}</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isCorrect ? 'border-green-500 bg-green-500' : 'border-gray-300'
                                                                        }`}>
                                                                        {isCorrect && (
                                                                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                            </svg>
                                                                        )}
                                                                    </div>
                                                                    <span className={`flex-1 ${isCorrect ? 'font-semibold text-green-700' : 'text-gray-700'}`}>
                                                                        {option}
                                                                    </span>
                                                                    {isCorrect && (
                                                                        <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                                                                            Correct Answer
                                                                        </span>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {/* Descriptive Question */}
                                        {question.type === 'descriptive' && (
                                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                                <p className="text-sm text-blue-700 italic">
                                                    This is a descriptive question. Students will provide a written answer that requires manual grading.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Submissions Section */}
            {assessment.status === 'published' && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-900">Student Submissions</h2>
                        <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm font-medium">
                            {submissions?.length || 0} Submitted
                        </span>
                    </div>

                    {submissionsLoading ? (
                        <div className="p-8 text-center">Loading submissions...</div>
                    ) : submissions?.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No submissions yet.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted At</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Marks</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {submissions.map((submission: any) => (
                                        <tr key={submission._id}>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                                                        {submission.studentId.name.charAt(0)}
                                                    </div>
                                                    <div className="ml-3">
                                                        <div className="text-sm font-medium text-gray-900">{submission.studentId.name}</div>
                                                        <div className="text-xs text-gray-500">{submission.studentId.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(submission.submittedAt).toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${submission.status === 'graded'
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {submission.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                                                {submission.status === 'graded' ? submission.obtainedMarks : '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <Link
                                                    href={`/teacher/assessments/${id}/grade/${submission._id}`}
                                                    className="text-indigo-600 hover:text-indigo-900"
                                                >
                                                    {submission.status === 'graded' ? 'View / Edit' : 'Grade'}
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
