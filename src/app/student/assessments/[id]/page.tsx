'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/useToast';
import AssessmentResultsCharts from '@/components/student/AssessmentResultsCharts';

export default function TakeAssessment() {
    const params = useParams();
    const router = useRouter();
    const { showToast } = useToast();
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


    const queryClient = useQueryClient();

    const submitMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.post(`/assessments/${id}/submit`, data);
        },
        onSuccess: (response) => {
            // Invalidate queries to refetch data
            queryClient.invalidateQueries({ queryKey: ['my-submission', id] });
            queryClient.invalidateQueries({ queryKey: ['student-submissions'] });

            // Update local state immediately
            setIsSubmitted(true);
            setSubmissionData(response.data.submission);

            const autoGraded = response.data.autoGraded;

            if (autoGraded) {
                // Auto-graded: Stay on the same page to show results
                showToast('Assessment submitted and graded successfully!', 'success');
                // Scroll to top to show the results
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                // Needs manual grading: Redirect to assessments list
                showToast('Assessment submitted successfully! Your teacher will grade it soon.', 'success');
                setTimeout(() => {
                    router.push('/student/assessments');
                }, 1500);
            }
        },
        onError: (error: any) => {
            console.error('Error submitting assessment:', error);
            showToast(error.response?.data?.message || 'Failed to submit assessment', 'error');
        }
    });

    const handleAnswerChange = (questionId: string, value: any) => {
        if (isSubmitted || isDueDatePassed) return; // Prevent changes if submitted or deadline passed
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

    const getQuestionGrade = (questionId: string, points: number, type: string) => {
        if (!submissionData || submissionData.status !== 'graded') return null;
        const answer = submissionData.answers.find((a: any) => a.questionId === questionId);

        // Check if question was not attempted
        if (!answer || answer.answer === null || answer.answer === undefined || answer.answer === '' ||
            (Array.isArray(answer.answer) && answer.answer.length === 0)) {
            return { status: 'not-attempted', label: 'Not Attempted', color: 'text-gray-600 bg-gray-50 border-gray-200', marks: 0 };
        }

        if (typeof answer.marks !== 'number') return null;

        if (type === 'descriptive') {
            return { status: 'graded', label: 'Graded', color: 'text-blue-600 bg-blue-50 border-blue-200', marks: answer.marks };
        }

        if (answer.marks === points) return { status: 'correct', label: 'Correct', color: 'text-green-600 bg-green-50 border-green-200', marks: answer.marks };
        if (answer.marks === 0) return { status: 'incorrect', label: 'Incorrect', color: 'text-red-600 bg-red-50 border-red-200', marks: answer.marks };
        return { status: 'partial', label: 'Partially Correct', color: 'text-orange-600 bg-orange-50 border-orange-200', marks: answer.marks };
    };



    // Check if due date has passed
    const isDueDatePassed = assessment?.dueDate && new Date(assessment.dueDate) < new Date();
    const canTakeAssessment = !isSubmitted && !isDueDatePassed;

    // Calculate total marks
    const totalMarks = assessment?.questions.reduce((acc: number, q: any) => acc + q.points, 0) || 0;

    return (
        <div className="max-w-[95%] mx-auto pb-20 px-4">
            {/* Assessment Header */}
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 mb-8">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">{assessment.title}</h1>
                        <p className="text-gray-600 mt-2">{assessment.description}</p>
                    </div>
                    <div className="flex flex-col gap-2">
                        {isSubmitted && (
                            <span className={`px-4 py-2 rounded-full font-medium text-sm ${submissionData?.status === 'graded' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                                {submissionData?.status === 'graded' ? 'Graded' : 'Submitted'}
                            </span>
                        )}
                        {isDueDatePassed && !isSubmitted && (
                            <span className="px-4 py-2 rounded-full font-medium text-sm bg-red-100 text-red-800">
                                Deadline Passed
                            </span>
                        )}
                    </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex gap-6 text-sm text-gray-500">
                    <span>{assessment.questions.length} Questions</span>
                    {assessment.dueDate && (
                        <span className={isDueDatePassed ? 'text-red-600 font-medium' : ''}>
                            Due: {new Date(assessment.dueDate).toLocaleString()}
                            {isDueDatePassed && ' (Expired)'}
                        </span>
                    )}
                    {isSubmitted && submissionData?.status === 'graded' && (
                        <span className="font-bold text-indigo-600">
                            Score: {submissionData.obtainedMarks} / {totalMarks}
                        </span>
                    )}
                </div>
                {isDueDatePassed && !isSubmitted && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-start gap-3">
                            <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div>
                                <h3 className="font-semibold text-red-900">Assessment Deadline Passed</h3>
                                <p className="text-sm text-red-700 mt-1">
                                    The deadline for this assessment has expired. You can no longer submit your answers.
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Two Column Layout: Visual Representations (Left) | Questions List (Right) */}
            {isSubmitted && submissionData?.status === 'graded' ? (
                <div className="grid grid-cols-1 lg:grid-cols-[45%_1fr] gap-10">
                    {/* LEFT COLUMN: Visual Representations */}
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Performance Overview</h2>
                            <p className="text-gray-600 mt-1">Visual analysis of your results</p>
                        </div>
                        <div className="lg:sticky lg:top-8">
                            <AssessmentResultsCharts
                                questions={assessment.questions}
                                submissionData={submissionData}
                                totalMarks={totalMarks}
                            />
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Questions List */}
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Detailed Question Review</h2>
                            <p className="text-gray-600 mt-1">Review your answers and feedback</p>
                        </div>

                        {assessment.questions.map((question: any, index: number) => {
                            const grade = getQuestionGrade(question._id, question.points, question.type);
                            return (
                                <div key={question._id} className={`bg-white p-8 rounded-2xl shadow-sm border transition-all hover:shadow-md ${grade ? (grade.status === 'correct' ? 'border-green-200' : grade.status === 'incorrect' ? 'border-red-200' : grade.status === 'partial' ? 'border-orange-200' : grade.status === 'not-attempted' ? 'border-gray-200' : 'border-blue-200') : 'border-gray-100'}`}>
                                    <div className="flex items-start gap-5 mb-6">
                                        <span className="bg-indigo-600 text-white w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-indigo-200 shadow-lg flex-shrink-0">
                                            {index + 1}
                                        </span>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-xl font-semibold text-gray-900 leading-tight">{question.text}</h3>
                                                <div className="flex items-center gap-3 ml-4">
                                                    {grade && (
                                                        <span className={`text-sm font-medium px-3 py-1 rounded-full border whitespace-nowrap flex items-center gap-2 ${grade.color}`}>
                                                            {grade.status === 'correct' && (
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                            )}
                                                            {grade.status === 'incorrect' && (
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            )}
                                                            {grade.label} ({grade.marks}/{question.points})
                                                        </span>
                                                    )}
                                                    <span className="text-sm font-medium text-gray-500 bg-gray-50 px-3 py-1 rounded-full border border-gray-100 whitespace-nowrap">
                                                        {question.points} points
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="mt-6">
                                                {/* Descriptive Question */}
                                                {question.type === 'descriptive' && (
                                                    <div className="relative">
                                                        <textarea
                                                            value={answers[question._id] || ''}
                                                            onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                            rows={6}
                                                            disabled={isSubmitted}
                                                            className="w-full rounded-xl border-gray-200 bg-gray-50 p-4 text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none disabled:opacity-70 disabled:cursor-not-allowed"
                                                            placeholder="Type your detailed answer here..."
                                                        />
                                                        <div className="absolute bottom-3 right-3 text-xs text-gray-400 pointer-events-none">
                                                            {(answers[question._id] || '').length} chars
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Single Choice Question */}
                                                {question.type === 'single_choice' && (
                                                    <div className="grid gap-3">
                                                        {question.options.map((opt: string) => {
                                                            const isSelected = answers[question._id] === opt;
                                                            return (
                                                                <label
                                                                    key={opt}
                                                                    className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 group
                                                            ${isSelected
                                                                            ? 'border-indigo-600 bg-indigo-50/50'
                                                                            : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50'
                                                                        }
                                                            ${isSubmitted ? 'cursor-default opacity-80' : ''}
                                                        `}
                                                                >
                                                                    <input
                                                                        type="radio"
                                                                        name={question._id}
                                                                        value={opt}
                                                                        checked={isSelected}
                                                                        onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                                        disabled={isSubmitted}
                                                                        className="sr-only"
                                                                    />
                                                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition-colors
                                                            ${isSelected ? 'border-indigo-600' : 'border-gray-300 group-hover:border-indigo-400'}
                                                        `}>
                                                                        {isSelected && <div className="w-3 h-3 rounded-full bg-indigo-600" />}
                                                                    </div>
                                                                    <span className={`font-medium ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>{opt}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* Multiple Choice Question */}
                                                {question.type === 'multiple_choice' && (
                                                    <div className="grid gap-3">
                                                        {question.options.map((opt: string) => {
                                                            const isSelected = (answers[question._id] || []).includes(opt);
                                                            return (
                                                                <label
                                                                    key={opt}
                                                                    className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 group
                                                            ${isSelected
                                                                            ? 'border-indigo-600 bg-indigo-50/50'
                                                                            : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50'
                                                                        }
                                                            ${isSubmitted ? 'cursor-default opacity-80' : ''}
                                                        `}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        value={opt}
                                                                        checked={isSelected}
                                                                        onChange={(e) => {
                                                                            const current = answers[question._id] || [];
                                                                            const newAnswers = e.target.checked
                                                                                ? [...current, opt]
                                                                                : current.filter((a: string) => a !== opt);
                                                                            handleAnswerChange(question._id, newAnswers);
                                                                        }}
                                                                        disabled={isSubmitted}
                                                                        className="sr-only"
                                                                    />
                                                                    <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center mr-4 transition-colors
                                                            ${isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-gray-300 group-hover:border-indigo-400'}
                                                        `}>
                                                                        {isSelected && (
                                                                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                                            </svg>
                                                                        )}
                                                                    </div>
                                                                    <span className={`font-medium ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>{opt}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* True/False Question */}
                                                {question.type === 'true_false' && (
                                                    <div className="flex gap-4">
                                                        {['True', 'False'].map((opt) => {
                                                            const isSelected = answers[question._id] === opt;
                                                            return (
                                                                <label
                                                                    key={opt}
                                                                    className={`flex-1 flex items-center justify-center gap-3 p-6 rounded-xl border-2 cursor-pointer transition-all duration-200
                                                            ${isSelected
                                                                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                                                                            : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50 text-gray-600'
                                                                        }
                                                            ${isSubmitted ? 'cursor-default opacity-80' : ''}
                                                        `}
                                                                >
                                                                    <input
                                                                        type="radio"
                                                                        name={question._id}
                                                                        value={opt}
                                                                        checked={isSelected}
                                                                        onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                                        disabled={isSubmitted}
                                                                        className="sr-only"
                                                                    />
                                                                    <span className="text-lg font-bold">{opt}</span>
                                                                    {isSelected && (
                                                                        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                        </svg>
                                                                    )}
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                // Single column layout for non-graded assessments
                <div className="space-y-6">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Assessment Questions</h2>
                        <p className="text-gray-600 mt-1">
                            {canTakeAssessment
                                ? 'Answer all questions below and submit when ready'
                                : 'Review the questions'}
                        </p>
                    </div>

                    {assessment.questions.map((question: any, index: number) => {
                        const grade = getQuestionGrade(question._id, question.points, question.type);
                        return (
                            <div key={question._id} className={`bg-white p-8 rounded-2xl shadow-sm border transition-all hover:shadow-md ${grade ? (grade.status === 'correct' ? 'border-green-200' : grade.status === 'incorrect' ? 'border-red-200' : grade.status === 'partial' ? 'border-orange-200' : grade.status === 'not-attempted' ? 'border-gray-200' : 'border-blue-200') : 'border-gray-100'}`}>
                                <div className="flex items-start gap-5 mb-6">
                                    <span className="bg-indigo-600 text-white w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-indigo-200 shadow-lg flex-shrink-0">
                                        {index + 1}
                                    </span>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="text-xl font-semibold text-gray-900 leading-tight">{question.text}</h3>
                                            <div className="flex items-center gap-3 ml-4">
                                                {grade && (
                                                    <span className={`text-sm font-medium px-3 py-1 rounded-full border whitespace-nowrap flex items-center gap-2 ${grade.color}`}>
                                                        {grade.status === 'correct' && (
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                        )}
                                                        {grade.status === 'incorrect' && (
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        )}
                                                        {grade.label} ({grade.marks}/{question.points})
                                                    </span>
                                                )}
                                                <span className="text-sm font-medium text-gray-500 bg-gray-50 px-3 py-1 rounded-full border border-gray-100 whitespace-nowrap">
                                                    {question.points} points
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-6">
                                            {/* Descriptive Question */}
                                            {question.type === 'descriptive' && (
                                                <div className="relative">
                                                    <textarea
                                                        value={answers[question._id] || ''}
                                                        onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                        rows={6}
                                                        disabled={isSubmitted}
                                                        className="w-full rounded-xl border-gray-200 bg-gray-50 p-4 text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none disabled:opacity-70 disabled:cursor-not-allowed"
                                                        placeholder="Type your detailed answer here..."
                                                    />
                                                    <div className="absolute bottom-3 right-3 text-xs text-gray-400 pointer-events-none">
                                                        {(answers[question._id] || '').length} chars
                                                    </div>
                                                </div>
                                            )}

                                            {/* Single Choice Question */}
                                            {question.type === 'single_choice' && (
                                                <div className="grid gap-3">
                                                    {question.options.map((opt: string) => {
                                                        const isSelected = answers[question._id] === opt;
                                                        return (
                                                            <label
                                                                key={opt}
                                                                className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 group
                                                                ${isSelected
                                                                        ? 'border-indigo-600 bg-indigo-50/50'
                                                                        : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50'
                                                                    }
                                                                ${isSubmitted ? 'cursor-default opacity-80' : ''}
                                                            `}
                                                            >
                                                                <input
                                                                    type="radio"
                                                                    name={question._id}
                                                                    value={opt}
                                                                    checked={isSelected}
                                                                    onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                                    disabled={isSubmitted}
                                                                    className="sr-only"
                                                                />
                                                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition-colors
                                                                ${isSelected ? 'border-indigo-600' : 'border-gray-300 group-hover:border-indigo-400'}
                                                            `}>
                                                                    {isSelected && <div className="w-3 h-3 rounded-full bg-indigo-600" />}
                                                                </div>
                                                                <span className={`font-medium ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>{opt}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {/* Multiple Choice Question */}
                                            {question.type === 'multiple_choice' && (
                                                <div className="grid gap-3">
                                                    {question.options.map((opt: string) => {
                                                        const isSelected = (answers[question._id] || []).includes(opt);
                                                        return (
                                                            <label
                                                                key={opt}
                                                                className={`relative flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 group
                                                                ${isSelected
                                                                        ? 'border-indigo-600 bg-indigo-50/50'
                                                                        : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50'
                                                                    }
                                                                ${isSubmitted ? 'cursor-default opacity-80' : ''}
                                                            `}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    value={opt}
                                                                    checked={isSelected}
                                                                    onChange={(e) => {
                                                                        const current = answers[question._id] || [];
                                                                        const newAnswers = e.target.checked
                                                                            ? [...current, opt]
                                                                            : current.filter((a: string) => a !== opt);
                                                                        handleAnswerChange(question._id, newAnswers);
                                                                    }}
                                                                    disabled={isSubmitted}
                                                                    className="sr-only"
                                                                />
                                                                <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center mr-4 transition-colors
                                                                ${isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-gray-300 group-hover:border-indigo-400'}
                                                            `}>
                                                                    {isSelected && (
                                                                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                                        </svg>
                                                                    )}
                                                                </div>
                                                                <span className={`font-medium ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>{opt}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {/* True/False Question */}
                                            {question.type === 'true_false' && (
                                                <div className="flex gap-4">
                                                    {['True', 'False'].map((opt) => {
                                                        const isSelected = answers[question._id] === opt;
                                                        return (
                                                            <label
                                                                key={opt}
                                                                className={`flex-1 flex items-center justify-center gap-3 p-6 rounded-xl border-2 cursor-pointer transition-all duration-200
                                                                ${isSelected
                                                                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                                                                        : 'border-gray-100 hover:border-indigo-200 hover:bg-gray-50 text-gray-600'
                                                                    }
                                                                ${isSubmitted ? 'cursor-default opacity-80' : ''}
                                                            `}
                                                            >
                                                                <input
                                                                    type="radio"
                                                                    name={question._id}
                                                                    value={opt}
                                                                    checked={isSelected}
                                                                    onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                                                                    disabled={isSubmitted}
                                                                    className="sr-only"
                                                                />
                                                                <span className="text-lg font-bold">{opt}</span>
                                                                {isSelected && (
                                                                    <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                )}
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {canTakeAssessment && (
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
            )}
        </div>
    );
}
