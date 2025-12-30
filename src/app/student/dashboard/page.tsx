'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import Link from 'next/link';
import {
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';

export default function StudentDashboard() {
    const { user } = useAuthStore();



    const { data: announcements, isLoading: announcementsLoading } = useQuery({
        queryKey: ['my-announcements'],
        queryFn: async () => {
            const response = await api.get('/announcements/my-announcements');
            return response.data.announcements;
        },
    });

    const { data: attendanceData, isLoading: attendanceLoading } = useQuery({
        queryKey: ['my-attendance'],
        queryFn: async () => {
            const response = await api.get('/attendance/my-attendance');
            return response.data.attendance;
        },
    });

    const { data: submissions, isLoading: submissionsLoading } = useQuery({
        queryKey: ['my-submissions'],
        queryFn: async () => {
            const response = await api.get('/assessments/student/my-submissions');
            return response.data.submissions;
        },
    });

    const isLoading = announcementsLoading || attendanceLoading || submissionsLoading;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading your classes...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-6 lg:space-y-8">
            {/* Hero Section */}
            <div className="relative overflow-hidden rounded-2xl lg:rounded-3xl bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600 p-6 lg:p-10 text-white shadow-xl">
                <div className="relative z-10">
                    <h1 className="text-2xl lg:text-4xl font-extrabold mb-2 tracking-tight">
                        Welcome back, <span className="text-blue-200">{user?.name}</span>
                    </h1>
                    <p className="text-blue-50 text-base lg:text-lg font-medium opacity-90">
                        Ready to learn something new today?
                    </p>
                </div>
                <div className="absolute right-0 top-0 h-full w-1/2 bg-white/5 transform skew-x-12 translate-x-32 lg:translate-x-12"></div>
                <div className="absolute -right-10 -bottom-10 h-40 w-40 lg:h-64 lg:w-64 bg-white/10 rounded-full blur-3xl"></div>
            </div>

            {/* Today's Quote */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5 lg:p-6 border border-amber-100 flex items-center gap-4 shadow-sm">
                <div className="bg-amber-100 p-3 rounded-xl text-amber-600 shadow-inner">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                </div>
                <div>
                    <h3 className="font-bold text-gray-900 text-sm lg:text-base">Today's Motivation</h3>
                    <p className="text-gray-600 text-xs lg:text-sm mt-0.5 italic leading-relaxed">
                        "The beautiful thing about learning is that no one can take it away from you." — B.B. King
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                {/* Quick Actions */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 lg:col-span-2">
                    <h2 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
                        Quick Actions
                    </h2>
                    <div className="grid grid-cols-2 lg:grid-cols-2 gap-3 lg:gap-4">
                        {[
                            { name: 'Announcements', color: 'bg-emerald-50 text-emerald-600 hover:border-emerald-500', icon: 'M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z', desc: 'Updates', href: '/student/announcements' },
                            { name: 'Attendance', color: 'bg-purple-50 text-purple-600 hover:border-purple-500', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01', desc: 'Records', href: '/student/attendance' },
                            { name: 'Library', color: 'bg-amber-50 text-amber-600 hover:border-amber-500', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253', desc: 'Resources', href: '/student/library' },
                            { name: 'Assessments', color: 'bg-rose-50 text-rose-600 hover:border-rose-500', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', desc: 'Results', href: '/student/assessments' },
                        ].map((action) => (
                            <Link key={action.name} href={action.href} className={`group relative flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-4 lg:p-6 transition-all duration-300 hover:shadow-md ${action.color.split(' ')[2]}`}>
                                <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 ${action.color.split(' ')[0]} ${action.color.split(' ')[1]} group-hover:bg-indigo-600 group-hover:text-white`}>
                                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={action.icon} />
                                    </svg>
                                </div>
                                <h3 className="text-center text-sm font-bold text-gray-900 group-hover:text-indigo-600">{action.name}</h3>
                                <p className="text-center text-xs text-gray-500 mt-1 opacity-0 group-hover:opacity-100 transition-opacity hidden lg:block">{action.desc}</p>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Study Tips or Info Panel */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                        Learning Tips
                    </h2>
                    <div className="space-y-4">
                        {[
                            'Review your class notes daily.',
                            'Check announcements for deadlines.',
                            'Take regular breaks while studying.',
                            'Use library for extra resources.'
                        ].map((tip, idx) => (
                            <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50/50 border border-gray-50 hover:bg-white hover:shadow-sm transition-all group">
                                <div className="h-6 w-6 rounded-full bg-white flex-shrink-0 flex items-center justify-center shadow-sm group-hover:text-blue-600 transition-colors">
                                    <span className="text-xs font-bold">{idx + 1}</span>
                                </div>
                                <span className="text-sm text-gray-700 font-medium leading-tight">{tip}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Attendance Chart */}
                <div className="bg-gray-50 rounded-2xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Attendance Overview</h2>
                    <div className="h-64">
                        {(() => {
                            const present = attendanceData?.filter((r: any) => r.status === 'present').length || 0;
                            const absent = attendanceData?.filter((r: any) => r.status === 'absent').length || 0;
                            const notTaken = attendanceData?.filter((r: any) => r.status === 'notTaken').length || 0;
                            const data = [
                                { name: 'Present', value: present, color: '#10b981' },
                                { name: 'Absent', value: absent, color: '#ef4444' },
                                { name: 'Not Taken', value: notTaken, color: '#9ca3af' },
                            ].filter(i => i.value > 0);

                            if (data.length === 0) return <div className="flex items-center justify-center h-full text-gray-500">No attendance data available</div>;

                            return (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={data}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {data.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            );
                        })()}
                    </div>
                </div>

                {/* Assessments Chart */}
                <div className="bg-gray-50 rounded-2xl shadow-sm border border-gray-200 p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Recent Assessments</h2>
                    <div className="h-64">
                        {(() => {
                            const data = submissions?.slice(0, 5).map((sub: any) => {
                                // Calculate total directly from questions array if available, or default
                                const total = sub.assessmentId?.questions?.reduce((acc: number, q: any) => acc + q.points, 0) || 100;
                                const percentage = total > 0 ? ((sub.obtainedMarks || 0) / total) * 100 : 0;
                                return {
                                    name: sub.assessmentId?.title || 'Assessment',
                                    score: Math.round(percentage),
                                };
                            }).reverse() || [];

                            if (data.length === 0) return <div className="flex items-center justify-center h-full text-gray-500">No assessment data available</div>;

                            return (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={data}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-15} textAnchor="end" height={60} />
                                        <YAxis domain={[0, 100]} />
                                        <Tooltip
                                            cursor={{ fill: 'transparent' }}
                                            formatter={(value: number | undefined) => [`${value ?? 0}%`, 'Score']}
                                        />
                                        <Bar dataKey="score" fill="#6366f1" radius={[4, 4, 0, 0]} name="Score (%)" />
                                    </BarChart>
                                </ResponsiveContainer>
                            );
                        })()}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Latest Announcements */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Latest Announcements</h2>
                        <Link href="/student/announcements" className="text-blue-600 text-sm font-medium hover:underline">
                            View all
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {announcements?.slice(0, 3).map((ann: any) => (
                            <div key={ann._id} className="p-4 rounded-xl bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors">
                                <div className="mb-2">
                                    <div className="flex items-center justify-between mb-1">
                                        <h3 className="font-semibold text-gray-900 line-clamp-1">{ann.title}</h3>
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${ann.severity === 'urgent' ? 'bg-red-100 text-red-700' :
                                            ann.severity === 'warning' ? 'bg-yellow-100 text-yellow-700' :
                                                'bg-blue-100 text-blue-700'
                                            }`}>
                                            {ann.severity || 'info'}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-500 line-clamp-2">{ann.content}</p>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-gray-400">
                                    <span>{new Date(ann.createdAt).toLocaleDateString()}</span>
                                    <span>•</span>
                                    <span>{ann.authorId?.name || 'Unknown'}</span>
                                </div>
                            </div>
                        ))}
                        {!announcements?.length && (
                            <div className="text-center py-8 text-gray-500">
                                <p>No announcements yet</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Submissions */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Recent Activity</h2>
                        <Link href="/student/assessments" className="text-blue-600 text-sm font-medium hover:underline">
                            View all
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {submissions?.slice(0, 3).map((sub: any) => (
                            <div key={sub._id} className="p-4 rounded-xl bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">{sub.assessmentId?.title || 'Untitled Assessment'}</h3>
                                        <p className="text-sm text-gray-500 mt-1">
                                            Submitted: {new Date(sub.submittedAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${sub.status === 'graded' ? 'bg-green-100 text-green-700' :
                                            'bg-yellow-100 text-yellow-700'
                                            }`}>
                                            {sub.status === 'graded' ? 'Graded' : 'Pending'}
                                        </span>
                                        {sub.status === 'graded' && (
                                            <span className="text-sm font-bold text-gray-700">
                                                {sub.obtainedMarks} pts
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {!submissions?.length && (
                            <div className="text-center py-8 text-gray-500">
                                <p>No recent activity</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
