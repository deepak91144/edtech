'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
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
    LineChart,
    Line,
} from 'recharts';

export default function TeacherAttendance() {
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [selectedClass, setSelectedClass] = useState('all');
    const [showClassModal, setShowClassModal] = useState(false);

    // Fetch teacher's classes
    const { data: classes } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
    });

    // Fetch all attendance records for teacher's classes
    const { data: attendanceData, isLoading } = useQuery({
        queryKey: ['teacher-attendance-history'],
        queryFn: async () => {
            if (!classes || classes.length === 0) return [];

            const promises = classes.map((cls: any) =>
                api.get(`/attendance/class/${cls._id}`).then(res => {
                    // Enrich each attendance record with class info
                    return res.data.attendance.map((record: any) => ({
                        ...record,
                        classId: record.classId || {
                            _id: cls._id,
                            name: cls.name,
                            subject: cls.subject
                        }
                    }));
                })
            );

            const results = await Promise.all(promises);
            return results.flat();
        },
        enabled: !!classes && classes.length > 0
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    // Filter attendance data by date range and class
    const filteredAttendanceData = attendanceData?.filter((record: any) => {
        // Normalize dates to midnight for accurate date-only comparison
        const recordDate = new Date(record.date);
        recordDate.setHours(0, 0, 0, 0);

        const from = fromDate ? new Date(fromDate) : null;
        if (from) from.setHours(0, 0, 0, 0);

        const to = toDate ? new Date(toDate) : null;
        if (to) to.setHours(23, 59, 59, 999);

        const matchesDate = (!from || recordDate >= from) && (!to || recordDate <= to);

        // Handle both object and string classId formats
        const recordClassId = typeof record.classId === 'object' ? record.classId._id : record.classId;
        const matchesClass = selectedClass === 'all' || recordClassId === selectedClass;

        return matchesDate && matchesClass;
    });

    // Calculate overall statistics
    const calculateStats = () => {
        let totalPresent = 0;
        let totalAbsent = 0;
        let totalStudents = 0;

        filteredAttendanceData?.forEach((record: any) => {
            record.records.forEach((r: any) => {
                totalStudents++;
                if (r.status === 'present') totalPresent++;
                if (r.status === 'absent') totalAbsent++;
            });
        });

        const attendanceRate = totalStudents > 0 ? Math.round((totalPresent / totalStudents) * 100) : 0;

        return { totalPresent, totalAbsent, totalStudents, attendanceRate };
    };

    const stats = calculateStats();

    // Pie chart data
    const pieData = [
        { name: 'Present', value: stats.totalPresent, color: '#10b981' },
        { name: 'Absent', value: stats.totalAbsent, color: '#ef4444' },
    ].filter(item => item.value > 0);

    // Daily trend data (last 30 days)
    const getDailyTrend = () => {
        const dailyStats: Record<string, { present: number; absent: number; total: number }> = {};

        filteredAttendanceData?.forEach((record: any) => {
            const dateKey = new Date(record.date).toISOString().split('T')[0];

            if (!dailyStats[dateKey]) {
                dailyStats[dateKey] = { present: 0, absent: 0, total: 0 };
            }

            record.records.forEach((r: any) => {
                dailyStats[dateKey].total++;
                if (r.status === 'present') dailyStats[dateKey].present++;
                if (r.status === 'absent') dailyStats[dateKey].absent++;
            });
        });

        return Object.entries(dailyStats)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-30)
            .map(([date, stats]) => ({
                date: new Date(date).toLocaleDateString('default', { month: 'short', day: 'numeric' }),
                present: stats.present,
                absent: stats.absent,
                rate: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
            }));
    };

    const dailyTrend = getDailyTrend();

    // Class-wise statistics
    const getClassWiseStats = () => {
        const classStats: Record<string, { present: number; absent: number; total: number; name: string }> = {};

        filteredAttendanceData?.forEach((record: any) => {
            const classId = record.classId._id;
            const className = record.classId.name;

            if (!classStats[classId]) {
                classStats[classId] = { present: 0, absent: 0, total: 0, name: className };
            }

            record.records.forEach((r: any) => {
                classStats[classId].total++;
                if (r.status === 'present') classStats[classId].present++;
                if (r.status === 'absent') classStats[classId].absent++;
            });
        });

        return Object.values(classStats).map(stats => ({
            name: stats.name,
            present: stats.present,
            absent: stats.absent,
            rate: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        }));
    };

    const classWiseStats = getClassWiseStats();

    return (
        <div className="max-w-[95%] mx-auto pb-20 px-4 space-y-8">
            {/* Header with Take Attendance Button */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Attendance Management</h1>
                    <p className="text-gray-600 mt-2">View attendance statistics and trends across all your classes</p>
                </div>
                <button
                    onClick={() => setShowClassModal(true)}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold shadow-md hover:shadow-lg flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Take Attendance
                </button>
            </div>

            {/* Filter Card */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Class Filter</label>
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
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        />
                    </div>
                    {(fromDate || toDate || selectedClass !== 'all') && (
                        <div className="pb-1">
                            <button
                                onClick={() => {
                                    setFromDate('');
                                    setToDate('');
                                    setSelectedClass('all');
                                }}
                                className="px-4 py-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-medium transition-colors"
                            >
                                Clear Filters
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Main Content Card */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                {/* Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-[45%_1fr] gap-10">
                    {/* LEFT COLUMN: Visual Representations */}
                    <div className="space-y-6 lg:sticky lg:top-8 lg:self-start">
                        {/* Overall Statistics Card */}
                        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-8 rounded-2xl shadow-lg text-white">
                            <h2 className="text-2xl font-bold mb-4">Overall Statistics</h2>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-indigo-100 text-sm">Attendance Rate</p>
                                    <p className="text-5xl font-bold mt-2">{stats.attendanceRate}%</p>
                                </div>
                                <div className="space-y-2">
                                    <div>
                                        <p className="text-indigo-100 text-xs">Present</p>
                                        <p className="text-2xl font-semibold">{stats.totalPresent}</p>
                                    </div>
                                    <div>
                                        <p className="text-indigo-100 text-xs">Absent</p>
                                        <p className="text-2xl font-semibold">{stats.totalAbsent}</p>
                                    </div>
                                </div>
                            </div>
                            {/* Progress Bar */}
                            <div className="mt-6 w-full bg-white/20 rounded-full h-3 overflow-hidden">
                                <div
                                    className="bg-white h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${stats.attendanceRate}%` }}
                                />
                            </div>
                            <p className="text-indigo-100 text-sm mt-2">
                                Total Records: {stats.totalStudents}
                            </p>
                        </div>

                        {/* Attendance Distribution Pie Chart */}
                        {pieData.length > 0 && (
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4">Attendance Distribution</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={pieData}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, value, percent }) =>
                                                `${name}: ${value} (${((percent ?? 0) * 100).toFixed(0)}%)`
                                            }
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            {pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#fff',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px',
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        )}

                        {/* Class-wise Performance */}
                        {classWiseStats.length > 0 && (
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4">Class-wise Attendance</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={classWiseStats}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                        <YAxis tick={{ fontSize: 12 }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#fff',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px',
                                            }}
                                        />
                                        <Legend />
                                        <Bar dataKey="present" fill="#10b981" name="Present" radius={[8, 8, 0, 0]} />
                                        <Bar dataKey="absent" fill="#ef4444" name="Absent" radius={[8, 8, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}

                        {/* Daily Trend Line Chart */}
                        {dailyTrend.length > 0 && (
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-4">Daily Attendance Trend</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={dailyTrend}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                                        <YAxis tick={{ fontSize: 12 }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#fff',
                                                border: '1px solid #e5e7eb',
                                                borderRadius: '8px',
                                            }}
                                        />
                                        <Legend />
                                        <Line type="monotone" dataKey="rate" stroke="#6366f1" name="Attendance Rate %" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: Attendance History Table */}
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Attendance Records</h2>
                            <p className="text-gray-600 mt-1">Detailed history of all attendance sessions</p>
                        </div>



                        {/* Attendance Table */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            {filteredAttendanceData?.length === 0 ? (
                                <div className="p-12 text-center text-gray-500">
                                    {attendanceData?.length === 0
                                        ? 'No attendance records yet. Click "Take Attendance" to get started.'
                                        : 'No attendance records match the selected filters.'}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Date
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Class
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Total Students
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Present
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Absent
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Rate
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {filteredAttendanceData?.map((record: any) => {
                                                const present = record.records.filter((r: any) => r.status === 'present').length;
                                                const absent = record.records.filter((r: any) => r.status === 'absent').length;
                                                const total = record.records.length;
                                                const rate = total > 0 ? Math.round((present / total) * 100) : 0;

                                                return (
                                                    <tr key={record._id} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                                                            {new Date(record.date).toLocaleDateString('default', {
                                                                day: 'numeric',
                                                                month: 'short',
                                                                year: 'numeric'
                                                            })}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {record.classId?.name || 'Unknown Class'}
                                                            </div>
                                                            <div className="text-xs text-gray-500">
                                                                {record.classId?.subject || 'N/A'}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                            {total}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                                                {present}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                                                {absent}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center">
                                                                <span className={`text-sm font-semibold ${rate >= 75 ? 'text-green-600' :
                                                                    rate >= 60 ? 'text-yellow-600' :
                                                                        'text-red-600'
                                                                    }`}>
                                                                    {rate}%
                                                                </span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Class Selection Modal */}
            {showClassModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">Select a Class</h2>
                                <p className="text-gray-600 mt-1">Choose a class to take attendance</p>
                            </div>
                            <button
                                onClick={() => setShowClassModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {classes?.map((cls: any) => (
                                <Link
                                    key={cls._id}
                                    href={`/teacher/attendance/${cls._id}`}
                                    className="group bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:border-indigo-500"
                                    onClick={() => setShowClassModal(false)}
                                >
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                                            {cls.name}
                                        </h3>
                                        <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded-full font-medium">
                                            {cls.subject}
                                        </span>
                                    </div>
                                    <div className="flex items-center text-gray-500 text-sm">
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                        {cls.studentIds?.length || 0} Students
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
