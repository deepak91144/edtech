'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { useState } from 'react';

export default function TeacherAssessments() {
    const [selectedClass, setSelectedClass] = useState<string>('all');
    const [selectedStatus, setSelectedStatus] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');

    // Fetch teacher's classes
    const { data: classes } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    // Fetch all assessments for the teacher
    const { data: assessments, isLoading } = useQuery({
        queryKey: ['teacher-assessments'],
        queryFn: async () => {
            const response = await api.get('/assessments/teacher/my-assessments');
            return response.data.assessments;
        }
    });

    // Filter assessments by selected class, status, and search query
    const filteredAssessments = assessments?.filter((assessment: any) => {
        const matchesClass = selectedClass === 'all' || assessment.classId?._id === selectedClass;
        const matchesStatus = selectedStatus === 'all' || assessment.status === selectedStatus;
        const matchesSearch = searchQuery === '' ||
            assessment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            assessment.description?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesClass && matchesStatus && matchesSearch;
    });

    return (
        <div className="max-w-[95%] mx-auto space-y-8">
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

            {/* Filters */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

                    {/* Class Filter */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Class</label>
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        >
                            <option value="all">All Classes</option>
                            {classes?.map((cls: any) => (
                                <option key={cls._id} value={cls._id}>{cls.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Status Filter */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        >
                            <option value="all">All Status</option>
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                        </select>
                    </div>
                </div>
            </div>


            {/* Assessment List */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {isLoading ? (
                        <div className="col-span-full flex justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : filteredAssessments?.length === 0 ? (
                        <div className="col-span-full text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                            <p className="text-gray-500">No assessments found.</p>
                        </div>
                    ) : (
                        filteredAssessments?.map((assessment: any) => (
                            <Link
                                key={assessment._id}
                                href={assessment.status === 'draft'
                                    ? `/teacher/assessments/create?id=${assessment._id}`
                                    : `/teacher/assessments/${assessment._id}`
                                }
                                className="block bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all hover:border-indigo-500"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                        <h3 className="text-xl font-bold text-gray-900">{assessment.title}</h3>
                                        <p className="text-gray-600 mt-1 line-clamp-2">{assessment.description}</p>
                                        <div className="flex items-center gap-4 mt-4 text-sm text-gray-500 flex-wrap">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${assessment.status === 'published'
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {assessment.status.toUpperCase()}
                                            </span>
                                            {assessment.classId?.name && (
                                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700">
                                                    {assessment.classId.name}
                                                </span>
                                            )}
                                            {assessment.subjectId?.name && (
                                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                                    {assessment.subjectId.name}
                                                </span>
                                            )}
                                            <span>{assessment.questions.length} Questions</span>
                                            {assessment.dueDate && (
                                                <span>Due: {new Date(assessment.dueDate).toLocaleDateString()}</span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-indigo-600 ml-4">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </div>
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
