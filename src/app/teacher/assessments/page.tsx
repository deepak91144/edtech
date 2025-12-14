'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { useState } from 'react';

export default function TeacherAssessments() {
    const [selectedClass, setSelectedClass] = useState<string>('');

    // Fetch teacher's classes
    const { data: classes } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    // Fetch assessments for selected class
    const { data: assessments, isLoading } = useQuery({
        queryKey: ['assessments', selectedClass],
        queryFn: async () => {
            if (!selectedClass) return [];
            const response = await api.get(`/assessments/class/${selectedClass}`);
            return response.data.assessments;
        },
        enabled: !!selectedClass
    });

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Assessments</h1>
                    <p className="text-gray-600 mt-2">Manage and grade assessments</p>
                </div>
                <Link
                    href="/teacher/assessments/create"
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Assessment
                </Link>
            </div>

            {/* Class Selector */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Class</label>
                <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full md:w-1/3 rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                >
                    <option value="">Select a class...</option>
                    {classes?.map((cls: any) => (
                        <option key={cls._id} value={cls._id}>{cls.name}</option>
                    ))}
                </select>
            </div>

            {/* Assessment List */}
            {selectedClass && (
                <div className="grid gap-6">
                    {isLoading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : assessments?.length === 0 ? (
                        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                            <p className="text-gray-500">No assessments found for this class.</p>
                        </div>
                    ) : (
                        assessments?.map((assessment: any) => (
                            <Link
                                key={assessment._id}
                                href={`/teacher/assessments/${assessment._id}`}
                                className="block bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all hover:border-indigo-500"
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">{assessment.title}</h3>
                                        <p className="text-gray-600 mt-1 line-clamp-2">{assessment.description}</p>
                                        <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${assessment.status === 'published'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {assessment.status.toUpperCase()}
                                            </span>
                                            <span>{assessment.questions.length} Questions</span>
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
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
