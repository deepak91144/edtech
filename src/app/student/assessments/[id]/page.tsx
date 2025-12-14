'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';

export default function TakeAssessment() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;
    const [answers, setAnswers] = useState<Record<string, any>>({});
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submissionData, setSubmissionData] = useState<any>(null);

    // Fetch assessment details
    const { data: assessment, isLoading: assessmentLoading } = useQuery({
        queryKey: ['assessment', id],
        queryFn: async () => {
            const response = await api.get(`/assessments/${id}`);
            return response.data.assessment;
        },
    });

    // Fetch my submission
    const { data: submission, isLoading: submissionLoading } = useQuery({
        queryKey: ['my-submission', id],
        queryFn: async () => {
            try {
                const response = await api.get(`/assessments/${id}/my-submission`);
                return response.data.submission;
            } catch (error) {
                return null;
            }
        },
    });

    // Initialize state when submission is loaded
    if (submission && !isSubmitted) {
        setIsSubmitted(true);
        setSubmissionData(submission);
        const initialAnswers: Record<string, any> = {};
        submission.answers.forEach((ans: any) => {
            initialAnswers[ans.questionId] = ans.answer;
        });
        setAnswers(initialAnswers);
    }

    const submitMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.post(`/assessments/${id}/submit`, data);
        },
        onSuccess: () => {
            alert('Assessment submitted successfully!');
            router.push('/student/assessments');
        },
        onError: (error: any) => {
            console.error('Error submitting assessment:', error);
            alert(error.response?.data?.message || 'Failed to submit assessment');
        }
    });

    const handleAnswerChange = (questionId: string, value: any) => {
        if (isSubmitted) return; // Prevent changes if submitted
        setAnswers(prev => ({
            ...prev,
            [questionId]: value
        }));
    };

    const handleSubmit = () => {
        const formattedAnswers = Object.entries(answers).map(([questionId, answer]) => ({
            questionId,
            answer
        }));

        submitMutation.mutate({ answers: formattedAnswers });
    };

    if (assessmentLoading || submissionLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-8 pb-20">
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">{assessment.title}</h1>
                        <p className="text-gray-600 mt-2">{assessment.description}</p>
                    </div>
                    {isSubmitted && (
                        <span className={`px-4 py-2 rounded-full font-medium text-sm ${submissionData?.status === 'graded' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                            {submissionData?.status === 'graded' ? 'Graded' : 'Submitted'}
                        </span>
                    )}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex gap-6 text-sm text-gray-500">
                    <span>{assessment.questions.length} Questions</span>
                    {assessment.dueDate && (
                        <span>Due: {new Date(assessment.dueDate).toLocaleDateString()}</span>
                    )}
                    {isSubmitted && submissionData?.status === 'graded' && (
                        <span className="font-bold text-indigo-600">
                            Score: {submissionData.obtainedMarks} / {assessment.questions.reduce((acc: number, q: any) => acc + q.points, 0)}
                        </span>
                    )}
                </div>
            </div>

            <div className="space-y-6">
                {assessment.questions.map((question: any, index: number) => (
                    <div key={question._id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <div className="flex items-start gap-4 mb-4">
                            <span className="bg-indigo-50 text-indigo-600 w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                                {index + 1}
                            </span>
                            <div className="flex-1">
                                <h3 className="text-lg font-medium text-gray-900 mb-1">{question.text}</h3>
                                <p className="text-xs text-gray-500 mb-4">{question.points} points</p>

                                {/* Question Inputs */}
                                {question.type === 'descriptive' && (
                                    <textarea
                                        value={answers[question._id] || ''}
                                        onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                        rows={4}
                                        disabled={isSubmitted}
                                        className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 disabled:bg-gray-50 disabled:text-gray-500"
                                        placeholder="Type your answer here..."
                                    />
                                )}

                                {question.type === 'single_choice' && (
                                    <div className="space-y-2">
                                        {question.options.map((opt: string) => (
                                            <label key={opt} className={`flex items-center gap-3 p-3 rounded-lg border border-gray-200 transition-colors ${isSubmitted ? 'cursor-default' : 'hover:bg-gray-50 cursor-pointer'}`}>
                                                <input
                                                    type="radio"
                                                    name={question._id}
                                                    value={opt}
                                                    checked={answers[question._id] === opt}
                                                    onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                    disabled={isSubmitted}
                                                    className="text-indigo-600 focus:ring-indigo-500 disabled:text-gray-400"
                                                />
                                                <span className="text-gray-700">{opt}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {question.type === 'multiple_choice' && (
                                    <div className="space-y-2">
                                        {question.options.map((opt: string) => (
                                            <label key={opt} className={`flex items-center gap-3 p-3 rounded-lg border border-gray-200 transition-colors ${isSubmitted ? 'cursor-default' : 'hover:bg-gray-50 cursor-pointer'}`}>
                                                <input
                                                    type="checkbox"
                                                    value={opt}
                                                    checked={(answers[question._id] || []).includes(opt)}
                                                    onChange={(e) => {
                                                        const current = answers[question._id] || [];
                                                        const newAnswers = e.target.checked
                                                            ? [...current, opt]
                                                            : current.filter((a: string) => a !== opt);
                                                        handleAnswerChange(question._id, newAnswers);
                                                    }}
                                                    disabled={isSubmitted}
                                                    className="text-indigo-600 focus:ring-indigo-500 rounded disabled:text-gray-400"
                                                />
                                                <span className="text-gray-700">{opt}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {question.type === 'true_false' && (
                                    <div className="flex gap-4">
                                        {['True', 'False'].map((opt) => (
                                            <label key={opt} className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-lg border border-gray-200 transition-colors ${isSubmitted ? 'cursor-default' : 'hover:bg-gray-50 cursor-pointer'}`}>
                                                <input
                                                    type="radio"
                                                    name={question._id}
                                                    value={opt}
                                                    checked={answers[question._id] === opt}
                                                    onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                    disabled={isSubmitted}
                                                    className="text-indigo-600 focus:ring-indigo-500 disabled:text-gray-400"
                                                />
                                                <span className="font-medium text-gray-700">{opt}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {!isSubmitted && (
                <div className="flex justify-end pt-6">
                    <button
                        onClick={handleSubmit}
                        disabled={submitMutation.isPending}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 font-medium text-lg shadow-lg shadow-indigo-200"
                    >
                        {submitMutation.isPending ? 'Submitting...' : 'Submit Assessment'}
                    </button>
                </div>
            )}
        </div>
    );
}
