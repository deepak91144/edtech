'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import ResourceList from '@/components/dashboard/ResourceList';
import ForumList from '@/components/forum/ForumList';
import { getPostsByClass } from '@/services/forumService';
import { useAuthStore } from '@/stores/authStore';
import { useState, useMemo } from 'react';

export default function StudentClassDetailPage() {
    const params = useParams();
    const router = useRouter();
    const classId = params.id as string;
    const { user } = useAuthStore();
    const [activeTab, setActiveTab] = useState<'overview' | 'discussions'>('overview');

    const { data: classData, isLoading } = useQuery({
        queryKey: ['class', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}`);
            return response.data.class;
        },
    });

    const { data: subjects, isLoading: subjectsLoading } = useQuery({
        queryKey: ['class-subjects', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}/subjects`);
            return response.data.subjects;
        },
    });

    const { data: posts } = useQuery({
        queryKey: ['class-posts', classId],
        queryFn: () => getPostsByClass(classId),
    });

    const hasNewPosts = useMemo(() => {
        if (!posts || posts.length === 0) return false;
        // Check if ANY post is unread
        return posts.some(post => !post.lastReadAt || new Date(post.updatedAt) > new Date(post.lastReadAt));
    }, [posts]);

    const handleTabChange = (tab: 'overview' | 'discussions') => {
        setActiveTab(tab);
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading class details...</p>
                </div>
            </div>
        );
    }

    if (!classData) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="text-center">
                    <p className="text-gray-600">Class not found or access denied</p>
                    <button
                        onClick={() => router.back()}
                        className="mt-4 text-blue-600 hover:text-blue-700"
                    >
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[95%] mx-auto pb-20 space-y-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{classData.name}</h1>
                <button
                    onClick={() => router.back()}
                    className="flex items-center text-gray-600 hover:text-gray-900"
                >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to My Classes
                </button>
            </div>

            {/* Tabs Navigation */}
            <div className="flex border-b border-gray-200 mb-6">
                <button
                    onClick={() => handleTabChange('overview')}
                    className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${activeTab === 'overview'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                >
                    Overview
                </button>
                <button
                    onClick={() => handleTabChange('discussions')}
                    className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${activeTab === 'discussions'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                >
                    Discussions
                    {hasNewPosts && (
                        <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full animate-pulse">
                            New
                        </span>
                    )}
                </button>
            </div>

            {activeTab === 'discussions' ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
                    <ForumList
                        classId={classId}
                        user={user ? { _id: user.id || user._id, role: user.role, name: user.name } : null}
                    />
                </div>
            ) : (
                <>
                    {/* Main Unified Card */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
                        {/* Header Section */}
                        <div className="mb-10">
                            <h1 className="text-3xl font-bold text-gray-900">{classData.name}</h1>
                            <p className="text-gray-600 mt-2">
                                Organization: <span className="font-semibold">{classData.organizationId?.name}</span>
                            </p>

                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                    <p className="text-sm text-gray-600">Teachers</p>
                                    <p className="text-2xl font-bold text-green-600">{classData.teacherIds?.length || 0}</p>
                                </div>
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                    <p className="text-sm text-gray-600">Classmates</p>
                                    <p className="text-2xl font-bold text-blue-600">{classData.studentIds?.length || 0}</p>
                                </div>
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                    <p className="text-sm text-gray-600">Subjects</p>
                                    <p className="text-2xl font-bold text-purple-600">{subjects?.length || 0}</p>
                                </div>
                            </div>
                        </div>

                        {/* Content Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Main Content (Left Column) */}
                            <div className="lg:col-span-2 space-y-8">
                                {/* Resources Inner Card */}
                                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                                    <ResourceList classId={classId} isTeacher={false} variant="plain" />
                                </div>

                                {/* Subjects Inner Card */}
                                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                                    <h2 className="text-xl font-bold text-gray-900 mb-6">Subjects</h2>
                                    {subjectsLoading ? (
                                        <p className="text-gray-600">Loading subjects...</p>
                                    ) : !subjects || subjects.length === 0 ? (
                                        <p className="text-gray-600">No subjects listed for this class</p>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {subjects.map((subject: any) => (
                                                <div key={subject._id} className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 transition shadow-sm">
                                                    <h3 className="font-semibold text-lg text-gray-900 mb-2">{subject.name}</h3>
                                                    <p className="text-gray-600 text-sm line-clamp-3 mb-3">{subject.description}</p>
                                                    {subject.teacherId ? (
                                                        <div className="flex items-center text-sm text-blue-600 bg-blue-50 p-2 rounded-lg w-fit">
                                                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                            </svg>
                                                            <span className="font-medium">{subject.teacherId.name}</span>
                                                        </div>
                                                    ) : (
                                                        <div className="text-sm text-gray-500 italic">No teacher assigned</div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Sidebar (Right Column) */}
                            <div className="space-y-8">
                                {/* Teachers Inner Card */}
                                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                                    <h2 className="text-lg font-bold text-gray-900 mb-4">Teachers</h2>
                                    {!classData.teacherIds || classData.teacherIds.length === 0 ? (
                                        <p className="text-gray-600">No teachers assigned</p>
                                    ) : (
                                        <div className="space-y-3">
                                            {classData.teacherIds.map((teacher: any) => (
                                                <div key={teacher._id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                                                    <div className="overflow-hidden">
                                                        <p className="font-semibold text-gray-900 truncate text-sm">{teacher.name}</p>
                                                        <p className="text-xs text-gray-500 truncate">{teacher.email}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Classmates Inner Card */}
                                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                                    <h2 className="text-lg font-bold text-gray-900 mb-4">Classmates</h2>
                                    {!classData.studentIds || classData.studentIds.length === 0 ? (
                                        <p className="text-gray-600">No other students enrolled</p>
                                    ) : (
                                        <div className="space-y-3">
                                            {classData.studentIds.map((student: any) => (
                                                <div key={student._id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                                                    <div className="overflow-hidden">
                                                        <p className="font-semibold text-gray-900 truncate text-sm">{student.name}</p>
                                                        <p className="text-xs text-gray-500 truncate">{student.email}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
