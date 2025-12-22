'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';

export default function StudentAssessments() {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Fetch student's classes first
    const { data: classes } = useQuery({
        queryKey: ['student-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    // Fetch assessments for all classes
    // Note: In a real app, we might want a dedicated endpoint to get all assessments for a student across all classes
    // For now, we'll fetch for each class and aggregate (or just fetch for the first one for simplicity/demo)
    // Let's assume we want to show assessments for all enrolled classes.
    // We can use Promise.all to fetch for each class.

    const { data: allAssessments, isLoading } = useQuery({
        queryKey: ['student-all-assessments', classes],
        queryFn: async () => {
            if (!classes || classes.length === 0) return [];

            const promises = classes.map((cls: any) =>
                api.get(`/assessments/class/${cls._id}`).then(res => res.data.assessments)
            );

            const results = await Promise.all(promises);
            return results.flat().sort((a: any, b: any) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
        },
        enabled: !!classes && classes.length > 0
    });

    // Fetch student's submissions
    const { data: submissions } = useQuery({
        queryKey: ['student-submissions'],
        queryFn: async () => {
            const response = await api.get('/assessments/student/my-submissions');
            return response.data.submissions;
        },
    });

    const getAssessmentStatus = (assessmentId: string) => {
        const submission = submissions?.find((s: any) => s.assessmentId === assessmentId);
        if (!submission) return null;
        if (submission.status === 'graded') return 'Graded';
        return 'Submitted';
    };

    const getStatusColor = (status: string | null) => {
        if (status === 'Graded') return 'bg-green-100 text-green-800';
        if (status === 'Submitted') return 'bg-blue-100 text-blue-800';
        return '';
    };

    // Filter assessments by search query and status
    const filteredAssessments = allAssessments?.filter((assessment: any) => {
        const status = getAssessmentStatus(assessment._id);

        // Search filter
        const matchesSearch = searchQuery === '' ||
            assessment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            assessment.description?.toLowerCase().includes(searchQuery.toLowerCase());

        // Status filter
        const matchesStatus = statusFilter === 'all' ||
            (statusFilter === 'not-submitted' && !status) ||
            (statusFilter === 'submitted' && status === 'Submitted') ||
            (statusFilter === 'graded' && status === 'Graded');

        return matchesSearch && matchesStatus;
    });

    return (
        <div className="max-w-[95%] mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">My Assessments</h1>
                <p className="text-gray-600 mt-2">View and take your assigned assessments</p>
            </div>

            {/* Search and Filter Section */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Search */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by title or description..."
                                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 pl-10"
                            />
                            <svg
                                className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                    </div>

                    {/* Status Filter */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        >
                            <option value="all">All Assessments</option>
                            <option value="not-submitted">Not Submitted</option>
                            <option value="submitted">Submitted</option>
                            <option value="graded">Graded</option>
                        </select>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : filteredAssessments?.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                    <p className="text-gray-500">
                        {allAssessments?.length === 0
                            ? 'No assessments assigned yet.'
                            : 'No assessments match your filters.'}
                    </p>
                </div>
            ) : (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredAssessments?.map((assessment: any) => {
                            const status = getAssessmentStatus(assessment._id);
                            return (
                                <Link
                                    key={assessment._id}
                                    href={`/student/assessments/${assessment._id}`}
                                    className="block bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all hover:border-indigo-500"
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="text-xl font-bold text-gray-900">{assessment.title}</h3>
                                                {status && (
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
                                                        {status}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-gray-600 mt-1 line-clamp-2">{assessment.description}</p>
                                            <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
                                                <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-xs font-medium">
                                                    {assessment.questions.length} Questions
                                                </span>
                                                {assessment.dueDate && (
                                                    <span>Due: {new Date(assessment.dueDate).toLocaleDateString()}</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-indigo-600">
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
