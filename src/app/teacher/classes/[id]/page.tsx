'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import ResourceList from '@/components/dashboard/ResourceList';
import ForumList from '@/components/forum/ForumList';
import { getPostsByClass } from '@/services/forumService';
import { useState, useMemo } from 'react';

export default function TeacherClassDetailPage() {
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
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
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
                        className="mt-4 text-green-600 hover:text-green-700"
                    >
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <button
                onClick={() => router.back()}
                className="flex items-center text-gray-600 hover:text-gray-900 mb-6 transition-colors"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to My Classes
            </button>

            {/* Tabs Navigation */}
            <div className="flex border-b border-gray-200">
                <button
                    onClick={() => handleTabChange('overview')}
                    className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${activeTab === 'overview'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                >
                    Overview
                </button>
                <button
                    onClick={() => handleTabChange('discussions')}
                    className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 ${activeTab === 'discussions'
                        ? 'border-indigo-600 text-indigo-600'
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
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                    <ForumList
                        classId={classId}
                        user={user ? { _id: user.id || user._id, role: user.role, name: user.name } : null}
                    />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content Column (Left - 2/3) */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Class Header Card */}
                        <div className="bg-white rounded-xl shadow-sm p-8 border border-gray-100 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10">
                                <svg className="w-32 h-32 text-indigo-600" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M12 3L1 9l11 6 9-4.91V17h2V9M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" />
                                </svg>
                            </div>
                            <div className="relative z-10">
                                <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{classData.name}</h1>
                                <div className="flex items-center text-gray-600">
                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                    <span>{classData.organizationId?.name}</span>
                                </div>
                            </div>
                        </div>

                        {/* Subjects Section */}
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                                    <svg className="w-6 h-6 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                    </svg>
                                    Subjects
                                </h2>
                            </div>

                            {subjectsLoading ? (
                                <div className="flex justify-center p-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                                </div>
                            ) : !subjects || subjects.length === 0 ? (
                                <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                                    <p className="text-gray-500">No subjects listed for this class</p>
                                </div>
                            ) : (
                                <div className="space-y-8">
                                    {/* My Assigned Subjects */}
                                    {subjects.filter((s: any) => s.teacherId?._id === user?.id).length > 0 && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">My Assigned Subjects</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {subjects.filter((s: any) => s.teacherId?._id === user?.id).map((subject: any) => (
                                                    <div key={subject._id} className="group relative bg-indigo-50/50 rounded-xl p-5 border border-indigo-100 hover:border-indigo-300 transition-all duration-200 hover:shadow-md">
                                                        <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] px-2 py-0.5 rounded-bl-lg rounded-tr-lg font-bold uppercase tracking-wide">
                                                            Assigned
                                                        </div>
                                                        <h3 className="font-bold text-lg text-gray-900 mb-2">{subject.name}</h3>
                                                        <p className="text-gray-600 text-sm line-clamp-2">{subject.description}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Other Subjects */}
                                    {subjects.filter((s: any) => s.teacherId?._id !== user?.id).length > 0 && (
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Other Subjects</h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {subjects.filter((s: any) => s.teacherId?._id !== user?.id).map((subject: any) => (
                                                    <div key={subject._id} className="bg-white rounded-xl p-5 border border-gray-200 hover:border-gray-300 transition-all duration-200 hover:shadow-sm">
                                                        <h3 className="font-bold text-lg text-gray-900 mb-2">{subject.name}</h3>
                                                        <p className="text-gray-600 text-sm line-clamp-2 mb-3">{subject.description}</p>
                                                        {subject.teacherId ? (
                                                            <div className="flex items-center text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded w-fit">
                                                                <span className="font-medium mr-1">Teacher:</span>
                                                                {subject.teacherId.name}
                                                            </div>
                                                        ) : (
                                                            <div className="text-xs text-gray-400 italic">No teacher assigned</div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Resources Section - Keeping existing component but ensuring styling matches */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100">
                                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                                    <svg className="w-6 h-6 mr-2 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                    </svg>
                                    Class Resources
                                </h2>
                            </div>
                            <div className="p-6">
                                <ResourceList classId={classId} isTeacher={true} />
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Column (Right - 1/3) */}
                    <div className="lg:col-span-1 space-y-8">
                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex flex-col items-center justify-center text-center">
                                <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center mb-2">
                                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                    </svg>
                                </div>
                                <p className="text-2xl font-bold text-green-600">{classData.teacherIds?.length || 0}</p>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Teachers</p>
                            </div>
                            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex flex-col items-center justify-center text-center">
                                <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center mb-2">
                                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                                <p className="text-2xl font-bold text-blue-600">{classData.studentIds?.length || 0}</p>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Students</p>
                            </div>
                        </div>

                        {/* Teachers List */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                                <h2 className="font-bold text-gray-900">Teachers</h2>
                            </div>
                            <div className="max-h-80 overflow-y-auto p-2 scrollbar-thin">
                                {!classData.teacherIds || classData.teacherIds.length === 0 ? (
                                    <p className="text-center text-gray-500 py-4 text-sm">No teachers assigned</p>
                                ) : (
                                    <div className="space-y-1">
                                        {classData.teacherIds.map((teacher: any) => (
                                            <div key={teacher._id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                                                <div className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs font-bold border border-green-200">
                                                    {teacher.name.charAt(0)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-sm text-gray-900 truncate">{teacher.name}</p>
                                                    <p className="text-xs text-gray-500 truncate">{teacher.email}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Students List */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                                <div className="flex items-center justify-between">
                                    <h2 className="font-bold text-gray-900">Students</h2>
                                    <span className="bg-blue-100 text-blue-700 text-[10px] px-2 py-0.5 rounded-full font-bold">
                                        {classData.studentIds?.length || 0}
                                    </span>
                                </div>
                            </div>
                            <div className="max-h-[500px] overflow-y-auto p-2 scrollbar-thin">
                                {!classData.studentIds || classData.studentIds.length === 0 ? (
                                    <p className="text-center text-gray-500 py-4 text-sm">No students enrolled</p>
                                ) : (
                                    <div className="space-y-1">
                                        {classData.studentIds.map((student: any) => (
                                            <div key={student._id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors group border border-transparent hover:border-gray-100">
                                                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold border border-blue-100 group-hover:bg-blue-100 group-hover:border-blue-200 transition-colors">
                                                    {student.name.charAt(0)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-sm text-gray-900 truncate group-hover:text-blue-700 transition-colors">{student.name}</p>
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
            )}
        </div>
    );
}
