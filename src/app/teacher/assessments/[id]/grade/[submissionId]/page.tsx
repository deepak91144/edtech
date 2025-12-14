'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';

export default function GradeSubmission() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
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
                            const studentAns = Array.isArray(answer.answer) ? answer.answer : [answer.answer];
                            const correctAns = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];

                            if (studentAns.length === correctAns.length &&
                                studentAns.every((val: string) => correctAns.includes(val))) {
                                marks = question.points;
                            }
                        } else if (question.type !== 'descriptive') {
                            if (JSON.stringify(answer.answer) === JSON.stringify(question.correctAnswer)) {
                                marks = question.points;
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
            router.push(`/teacher/assessments/${assessmentId}`);
        },
        onError: (error) => {
            console.error('Error grading submission:', error);
            alert('Failed to grade submission');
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
        const gradedAnswers = Object.entries(grades).map(([questionId, marks]) => ({
            questionId,
            marks
        }));
        gradeMutation.mutate({ gradedAnswers, feedback });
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
                    const isCorrect = JSON.stringify(answer?.answer) === JSON.stringify(question.correctAnswer);

                    return (
                        <div key={question._id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-lg font-medium text-gray-900">
                                    <span className="text-gray-500 mr-2">{index + 1}.</span>
                                    {question.text}
                                </h3>
                                <div className="flex items-center gap-3">
                                    <span className="text-sm text-gray-500">Marks:</span>
                                    <input
                                        type="number"
                                        value={grades[question._id] || 0}
                                        onChange={(e) => handleGradeChange(question._id, Number(e.target.value))}
                                        max={question.points}
                                        min={0}
                                        className="w-20 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-right font-medium"
                                    />
                                    <span className="text-gray-400">/ {question.points}</span>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-lg">
                                    <p className="text-sm font-medium text-gray-500 mb-1">Student Answer:</p>
                                    <p className="text-gray-900">
                                        {Array.isArray(answer?.answer)
                                            ? answer.answer.join(', ')
                                            : answer?.answer || 'No answer'}
                                    </p>
                                </div>

                                {question.type !== 'descriptive' ? (
                                    <div className={`p-4 rounded-lg ${isCorrect ? 'bg-green-50 border border-green-100' : 'bg-red-50 border border-red-100'}`}>
                                        <p className={`text-sm font-medium mb-1 ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                                            {isCorrect ? 'Correct' : 'Incorrect'}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            Correct Answer: {Array.isArray(question.correctAnswer) ? question.correctAnswer.join(', ') : question.correctAnswer}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-lg">
                                        <p className="text-sm font-medium text-yellow-800 mb-1">Descriptive Answer</p>
                                        <p className="text-sm text-gray-600">Review the answer and assign marks above.</p>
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
