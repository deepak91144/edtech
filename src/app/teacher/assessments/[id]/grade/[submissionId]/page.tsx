'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/useToast';

export default function GradeSubmission() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { showToast, showConfirm } = useToast();
    const { id: assessmentId, submissionId } = params;

    const [grades, setGrades] = useState<Record<string, number>>({});
    const [feedback, setFeedback] = useState('');

    // Fetch assessment details for questions
    const { data: assessment } = useQuery({
        queryKey: ['assessment', assessmentId],
        queryFn: async () => {
            const response = await api.get(`/assessments/${assessmentId}`);
            return response.data.assessment;
        },
    });

    // Fetch submission details
    const { data: submission, isLoading } = useQuery({
        queryKey: ['submission', submissionId],
        queryFn: async () => {
            const response = await api.get(`/assessments/${assessmentId}/submissions`);
            return response.data.submissions.find((s: any) => s._id === submissionId);
        },
    });

    useEffect(() => {
        if (submission && assessment) {
            const initialGrades: Record<string, number> = {};

            assessment.questions.forEach((question: any) => {
                const answer = submission.answers.find((a: any) => a.questionId === question._id);

                if (answer) {
                    if (answer.marks !== undefined) {
                        initialGrades[question._id] = answer.marks;
                    } else {
                        // Fallback auto-grading for legacy submissions
                        let marks = 0;
                        if (question.type === 'multiple_choice') {
                            // Array comparison (order independent, unique values, string normalization)
                            const studentAns = Array.isArray(answer.answer) ? answer.answer : [answer.answer];
                            const correctAns = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];

                            const studentAnsSet = new Set(studentAns.map((v: any) => String(v)));
                            const correctAnsSet = new Set(correctAns.map((v: any) => String(v)));

                            if (studentAnsSet.size === correctAnsSet.size &&
                                [...studentAnsSet].every(val => correctAnsSet.has(val))) {
                                marks = question.points;
                            } else {
                                marks = 0;
                            }
                        } else if (question.type !== 'descriptive') {
                            // Simple equality check with string normalization
                            const studentAns = String(answer.answer);
                            const correctAns = String(question.correctAnswer);

                            if (studentAns === correctAns) {
                                marks = question.points;
                            } else {
                                marks = 0;
                            }
                        }
                        initialGrades[question._id] = marks;
                    }
                } else {
                    initialGrades[question._id] = 0;
                }
            });

            setGrades(initialGrades);
            setFeedback(submission.feedback || '');
        }
    }, [submission, assessment]);

    const gradeMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.put(`/assessments/submission/${submissionId}/grade`, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['assessment-submissions', assessmentId] });
            queryClient.invalidateQueries({ queryKey: ['submission', submissionId] });
            showToast('Grade saved successfully!', 'success');
            router.push(`/teacher/assessments/${assessmentId}`);
        },
        onError: (error) => {
            console.error('Error grading submission:', error);
            showToast('Failed to grade submission', 'error');
        }
    });

    const handleGradeChange = (questionId: string, marks: number) => {
        const question = assessment.questions.find((q: any) => q._id === questionId);
        const maxPoints = question ? question.points : 0;

        // Clamp marks between 0 and maxPoints
        const validMarks = Math.min(Math.max(0, marks), maxPoints);

        setGrades(prev => ({
            ...prev,
            [questionId]: validMarks
        }));
    };

    const handleSave = () => {
        showConfirm({
            title: 'Save Grade',
            message: `Are you sure you want to save this grade? The student will receive ${currentTotalMarks} out of ${totalPoints} marks.`,
            confirmText: 'Save Grade',
            cancelText: 'Cancel',
            type: 'info',
            onConfirm: () => {
                const gradedAnswers = Object.entries(grades).map(([questionId, marks]) => ({
                    questionId,
                    marks
                }));
                gradeMutation.mutate({ gradedAnswers, feedback });
            }
        });
    };

    if (isLoading || !assessment) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    const totalPoints = assessment.questions.reduce((sum: number, q: any) => sum + q.points, 0);
    const currentTotalMarks = Object.values(grades).reduce((sum, mark) => sum + mark, 0);

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Grade Submission</h1>
                    <p className="text-gray-600 mt-1">Student: {submission?.studentId?.name}</p>
                </div>
                <div className="text-right">
                    <p className="text-sm text-gray-500">Total Points</p>
                    <p className="text-2xl font-bold text-indigo-600">{totalPoints}</p>
                </div>
            </div>

            <div className="space-y-6">
                {assessment.questions.map((question: any, index: number) => {
                    const answer = submission?.answers.find((a: any) => a.questionId === question._id);
                    // Robust correctness check matching backend logic
                    let isCorrect = false;
                    if (question.type === 'multiple_choice') {
                        const studentAns = Array.isArray(answer?.answer) ? answer.answer : (answer?.answer ? [answer.answer] : []);
                        const correctAns = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];
                        const studentAnsSet = new Set(studentAns.map((v: any) => String(v)));
                        const correctAnsSet = new Set(correctAns.map((v: any) => String(v)));
                        isCorrect = studentAnsSet.size === correctAnsSet.size && [...studentAnsSet].every(val => correctAnsSet.has(val));
                    } else if (question.type !== 'descriptive') {
                        isCorrect = String(answer?.answer) === String(question.correctAnswer);
                    }

                    return (
                        <div key={question._id} className={`bg-white p-6 rounded-xl shadow-sm border ${isCorrect ? 'border-green-200' : question.type === 'descriptive' ? 'border-gray-200' : 'border-red-200'}`}>
                            <div className="flex justify-between items-start mb-6">
                                <div className="flex items-start gap-4">
                                    <span className="bg-indigo-600 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shadow-indigo-200 shadow-md flex-shrink-0">
                                        {index + 1}
                                    </span>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 leading-tight">{question.text}</h3>
                                        {question.type !== 'descriptive' && (
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium mt-2 border ${isCorrect ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                                {isCorrect ? (
                                                    <>
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                        Correct
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                                        Incorrect
                                                    </>
                                                )}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-sm text-gray-500">Marks:</span>
                                    <input
                                        type="number"
                                        value={grades[question._id] || 0}
                                        onChange={(e) => handleGradeChange(question._id, Number(e.target.value))}
                                        max={question.points}
                                        min={0}
                                        disabled={question.type !== 'descriptive'}
                                        className="w-20 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-right font-medium disabled:bg-gray-100 disabled:text-gray-500"
                                    />
                                    <span className="text-gray-400">/ {question.points}</span>
                                </div>
                            </div>

                            <div className="space-y-4 pl-12">
                                {/* Descriptive Question */}
                                {question.type === 'descriptive' && (
                                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                        <p className="text-sm font-medium text-gray-500 mb-2">Student Answer:</p>
                                        <p className="text-gray-900 whitespace-pre-wrap">{answer?.answer || 'No answer provided'}</p>
                                    </div>
                                )}

                                {/* Single Choice Question */}
                                {question.type === 'single_choice' && (
                                    <div className="grid gap-3">
                                        {question.options.map((opt: string) => {
                                            const isSelected = answer?.answer === opt;
                                            const isCorrectOption = question.correctAnswer === opt;
                                            return (
                                                <div key={opt} className={`relative flex items-center p-4 rounded-xl border-2 transition-all duration-200
                                                    ${isSelected
                                                        ? (isCorrect ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50')
                                                        : (isCorrectOption ? 'border-green-500 bg-green-50' : 'border-gray-100 bg-white')
                                                    }
                                                `}>
                                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mr-3
                                                        ${isSelected
                                                            ? (isCorrect ? 'border-green-600' : 'border-red-600')
                                                            : (isCorrectOption ? 'border-green-600' : 'border-gray-300')
                                                        }
                                                    `}>
                                                        {isSelected && <div className={`w-2.5 h-2.5 rounded-full ${isCorrect ? 'bg-green-600' : 'bg-red-600'}`} />}
                                                    </div>
                                                    <span className={`font-medium ${isSelected ? (isCorrect ? 'text-green-900' : 'text-red-900') : (isCorrectOption ? 'text-green-900' : 'text-gray-700')}`}>
                                                        {opt}
                                                    </span>
                                                    {isCorrectOption && !isSelected && (
                                                        <span className="ml-auto text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded-full">Correct Answer</span>
                                                    )}
                                                    {isSelected && !isCorrect && (
                                                        <span className="ml-auto text-xs font-medium text-red-600 bg-red-100 px-2 py-1 rounded-full">Your Answer</span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Multiple Choice Question */}
                                {question.type === 'multiple_choice' && (
                                    <div className="grid gap-3">
                                        {question.options.map((opt: string) => {
                                            const isSelected = (answer?.answer || []).includes(opt);
                                            const isCorrectOption = (question.correctAnswer || []).includes(opt);
                                            return (
                                                <div key={opt} className={`relative flex items-center p-4 rounded-xl border-2 transition-all duration-200
                                                    ${isSelected
                                                        ? (isCorrectOption ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50')
                                                        : (isCorrectOption ? 'border-green-500 bg-green-50' : 'border-gray-100 bg-white')
                                                    }
                                                `}>
                                                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center mr-3
                                                        ${isSelected
                                                            ? (isCorrectOption ? 'border-green-600 bg-green-600' : 'border-red-600 bg-red-600')
                                                            : (isCorrectOption ? 'border-green-600' : 'border-gray-300')
                                                        }
                                                    `}>
                                                        {isSelected && (
                                                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                        )}
                                                    </div>
                                                    <span className={`font-medium ${isSelected ? (isCorrectOption ? 'text-green-900' : 'text-red-900') : (isCorrectOption ? 'text-green-900' : 'text-gray-700')}`}>
                                                        {opt}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* True/False Question */}
                                {question.type === 'true_false' && (
                                    <div className="flex gap-4">
                                        {['True', 'False'].map((opt) => {
                                            const isSelected = answer?.answer === opt;
                                            const isCorrectOption = question.correctAnswer === opt;
                                            return (
                                                <div key={opt} className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200
                                                    ${isSelected
                                                        ? (isCorrect ? 'border-green-500 bg-green-50 text-green-900' : 'border-red-500 bg-red-50 text-red-900')
                                                        : (isCorrectOption ? 'border-green-500 bg-green-50 text-green-900' : 'border-gray-100 bg-white text-gray-600')
                                                    }
                                                `}>
                                                    <span className="text-lg font-bold">{opt}</span>
                                                    {isSelected && (
                                                        <svg className={`w-6 h-6 ${isCorrect ? 'text-green-600' : 'text-red-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isCorrect ? "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" : "M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"} />
                                                        </svg>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Grading Controls */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 sticky bottom-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Final Grade</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Marks Obtained</label>
                        <div className="text-3xl font-bold text-indigo-600">
                            {currentTotalMarks} <span className="text-lg text-gray-400 font-normal">/ {totalPoints}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Calculated from individual question marks</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Feedback</label>
                        <textarea
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            rows={2}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                            placeholder="Optional feedback for the student..."
                        />
                    </div>
                </div>
                <div className="flex justify-end mt-6 gap-4">
                    <button
                        onClick={() => router.back()}
                        className="px-6 py-2 text-gray-600 hover:text-gray-900"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={gradeMutation.isPending}
                        className="bg-indigo-600 text-white px-8 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                    >
                        {gradeMutation.isPending ? 'Saving...' : 'Save Grade'}
                    </button>
                </div>
            </div>
        </div>
    );
}
