'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import Link from 'next/link';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
    Legend
} from 'recharts';

export default function TeacherDashboard() {
    const { user } = useAuthStore();

    const { data: classes, isLoading: classesLoading } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    const { data: announcements, isLoading: announcementsLoading } = useQuery({
        queryKey: ['my-announcements'],
        queryFn: async () => {
            const response = await api.get('/announcements/my-announcements');
            return response.data.announcements;
        },
    });

    const { data: liveClasses, isLoading: liveClassesLoading } = useQuery({
        queryKey: ['teacher-live-classes'],
        queryFn: async () => {
            const response = await api.get('/live-classes/my-classes');
            return response.data.liveClasses;
        },
        select: (data) => {
            const upcoming = data.filter((lc: any) => new Date(lc.endTime) > new Date());
            return upcoming.sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
        }
    });

    const { data: assessments, isLoading: assessmentsLoading } = useQuery({
        queryKey: ['teacher-assessments'],
        queryFn: async () => {
            const response = await api.get('/assessments/teacher/my-assessments');
            return response.data.assessments;
        },
    });

    const isLoadingAll = classesLoading || announcementsLoading || liveClassesLoading || assessmentsLoading;

    if (isLoadingAll) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[95%] mx-auto space-y-8">
            {/* Hero Section */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 p-8 text-white shadow-xl">
                <div className="relative z-10">
                    <h1 className="text-4xl font-bold mb-2">Hello, {user?.name}</h1>
                    <p className="text-emerald-100 text-lg">
                        Ready to inspire your students today?
                    </p>
                </div>
                <div className="absolute right-0 top-0 h-full w-1/3 bg-white/10 transform skew-x-12 translate-x-12"></div>
                <div className="absolute right-20 bottom-0 h-64 w-64 bg-white/5 rounded-full blur-3xl"></div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-8">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        {
                            label: 'Total Classes',
                            value: classes?.length || 0,
                            icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
                            color: 'from-emerald-500 to-teal-600'
                        },
                        {
                            label: 'Total Students',
                            value: classes?.reduce((acc: number, cls: any) => acc + (cls.studentIds?.length || 0), 0) || 0,
                            icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
                            color: 'from-blue-500 to-cyan-600'
                        },
                        {
                            label: 'Organization',
                            value: user?.organizationId ? 'Assigned' : 'None',
                            icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
                            color: 'from-purple-500 to-violet-600',
                            isText: true
                        },
                    ].map((stat, index) => (
                        <div key={index} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                                    <p className={`font-bold mt-2 ${stat.isText ? 'text-xl text-gray-700' : 'text-3xl text-gray-900'}`}>
                                        {stat.value}
                                    </p>
                                </div>
                                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} text-white shadow-lg`}>
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={stat.icon} />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Class Size Distribution */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-6">Class Insights</h2>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={classes?.map((c: any) => ({ name: c.name, students: c.studentIds?.length || 0 })) || []}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} interval={0} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        cursor={{ fill: '#F3F4F6' }}
                                    />
                                    <Bar dataKey="students" name="Students" fill="#10B981" radius={[4, 4, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Assessment Activity */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-6">Assessment Activity</h2>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={assessments?.slice(0, 5).reverse().map((a: any) => ({ name: a.title.substring(0, 10) + '...', submissions: a.submissions?.length || 0 })) || []}>
                                    <defs>
                                        <linearGradient id="colorSubmissions" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Area type="monotone" dataKey="submissions" stroke="#3B82F6" fillOpacity={1} fill="url(#colorSubmissions)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Subject Activity */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 lg:col-span-2">
                        <h2 className="text-lg font-bold text-gray-900 mb-6">Subject Related Activity</h2>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={(() => {
                                        const stats: any = {};
                                        assessments?.forEach((a: any) => {
                                            const subjectName = a.subjectId?.name || 'Unknown';
                                            if (!stats[subjectName]) stats[subjectName] = { name: subjectName, assessments: 0, submissions: 0 };
                                            stats[subjectName].assessments += 1;
                                            stats[subjectName].submissions += (a.submissions?.length || 0);
                                        });
                                        return Object.values(stats);
                                    })()}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        cursor={{ fill: '#F3F4F6' }}
                                    />
                                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                    <Bar dataKey="assessments" name="Assessments" fill="#8B5CF6" radius={[4, 4, 0, 0]} barSize={20} />
                                    <Bar dataKey="submissions" name="Submissions" fill="#F59E0B" radius={[4, 4, 0, 0]} barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Quick Actions */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Link href="/teacher/classes" className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white p-6 hover:border-emerald-500 transition-all">
                                <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-emerald-50 group-hover:bg-emerald-100 transition-colors"></div>
                                <div className="relative z-10">
                                    <div className="mb-4 inline-flex rounded-lg bg-emerald-100 p-3 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Manage Classes</h3>
                                    <p className="mt-1 text-sm text-gray-500">View and manage your assigned classes</p>
                                </div>
                            </Link>

                            <Link href="/teacher/announcements" className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white p-6 hover:border-blue-500 transition-all">
                                <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
                                <div className="relative z-10">
                                    <div className="mb-4 inline-flex rounded-lg bg-blue-100 p-3 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Announcements</h3>
                                    <p className="mt-1 text-sm text-gray-500">Post updates for your students</p>
                                </div>
                            </Link>

                            <Link href="/teacher/assessments" className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white p-6 hover:border-amber-500 transition-all">
                                <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
                                <div className="relative z-10">
                                    <div className="mb-4 inline-flex rounded-lg bg-amber-100 p-3 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Assessments</h3>
                                    <p className="mt-1 text-sm text-gray-500">Create & manage quizzes</p>
                                </div>
                            </Link>

                            <Link href="/teacher/library" className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white p-6 hover:border-purple-500 transition-all">
                                <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 translate-y--8 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
                                <div className="relative z-10">
                                    <div className="mb-4 inline-flex rounded-lg bg-purple-100 p-3 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900">Library</h3>
                                    <p className="mt-1 text-sm text-gray-500">Share study materials</p>
                                </div>
                            </Link>
                        </div>
                    </div>

                    {/* Upcoming Live Classes */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Upcoming Live Classes</h2>
                            <Link href="/teacher/live-classes" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">View All</Link>
                        </div>
                        {!liveClasses || liveClasses.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                <p className="text-gray-500">No upcoming classes scheduled</p>
                                <Link href="/teacher/live-classes" className="inline-block mt-2 text-sm font-medium text-emerald-600 hover:text-emerald-700">
                                    Schedule one now
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {liveClasses.slice(0, 3).map((cls: any) => (
                                    <div key={cls._id} className="flex items-start gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-emerald-200 transition-colors">
                                        <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-emerald-100 text-emerald-600 flex flex-col items-center justify-center font-bold text-xs">
                                            <span>{new Date(cls.startTime).getDate()}</span>
                                            <span className="uppercase">{new Date(cls.startTime).toLocaleDateString('en-US', { month: 'short' })}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-semibold text-gray-900 truncate">{cls.title}</h3>
                                            <p className="text-sm text-gray-500 truncate">{new Date(cls.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {cls.classId?.name}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Assessments */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Recent Assessments</h2>
                        <Link href="/teacher/assessments" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">View All</Link>
                    </div>
                    {!assessments || assessments.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                            <p className="text-gray-500">No assessments created yet</p>
                            <Link href="/teacher/assessments/create" className="inline-block mt-2 text-sm font-medium text-emerald-600 hover:text-emerald-700">
                                Create your first assessment
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {assessments.slice(0, 4).map((assessment: any) => (
                                <div key={assessment._id} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-blue-200 transition-colors">
                                    <div className="flex-shrink-0 p-3 rounded-lg bg-blue-100 text-blue-600">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                                        </svg>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold text-gray-900 truncate">{assessment.title}</h3>
                                        <p className="text-sm text-gray-500 truncate">{assessment.classId?.name} • {assessment.submissions?.length || 0} Submissions</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
