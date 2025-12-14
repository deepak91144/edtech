'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function AssessmentDetails() {
    const params = useParams();
    const id = params.id as string;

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
    });

    if (assessmentLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">{assessment.title}</h1>
                        <p className="text-gray-600 mt-2">{assessment.description}</p>
                        <div className="flex gap-4 mt-4 text-sm text-gray-500">
                            <span>Status: <span className="font-medium capitalize">{assessment.status}</span></span>
                            <span>Due: {assessment.dueDate ? new Date(assessment.dueDate).toLocaleDateString() : 'No due date'}</span>
                            <span>Questions: {assessment.questions.length}</span>
                        </div>
                    </div>
                </div>
            </div>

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
        </div>
    );
}
