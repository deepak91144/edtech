'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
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

export default function StudentAttendance() {
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const { data: attendanceData, isLoading } = useQuery({
        queryKey: ['my-attendance'],
        queryFn: async () => {
            const response = await api.get('/attendance/my-attendance');
            return response.data.attendance;
        },
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    // Filter attendance data by date range
    const filteredAttendanceData = attendanceData?.filter((record: any) => {
        // Normalize dates to midnight for accurate date-only comparison
        const recordDate = new Date(record.date);
        recordDate.setHours(0, 0, 0, 0);

        const from = fromDate ? new Date(fromDate) : null;
        if (from) from.setHours(0, 0, 0, 0);

        const to = toDate ? new Date(toDate) : null;
        if (to) to.setHours(23, 59, 59, 999); // End of day for "to" date

        if (from && recordDate < from) return false;
        if (to && recordDate > to) return false;
        return true;
    });

    // Calculate stats (use filtered data for display)
    const totalClasses = filteredAttendanceData?.length || 0;
    const presentCount = filteredAttendanceData?.filter((r: any) => r.status === 'present').length || 0;
    const absentCount = filteredAttendanceData?.filter((r: any) => r.status === 'absent').length || 0;
    const notTakenCount = filteredAttendanceData?.filter((r: any) => r.status === 'notTaken').length || 0;

    // Only count classes where attendance was actually taken for percentage
    const takenClasses = totalClasses - notTakenCount;
    const attendancePercentage = takenClasses > 0 ? Math.round((presentCount / takenClasses) * 100) : 0;

    // Pie chart data
    const pieData = [
        { name: 'Present', value: presentCount, color: '#10b981' },
        { name: 'Absent', value: absentCount, color: '#ef4444' },
        { name: 'Not Taken', value: notTakenCount, color: '#9ca3af' },
    ].filter(item => item.value > 0);

    // Monthly trend data (last 6 months) - use all data for trends
    const getMonthlyData = () => {
        const monthlyStats: Record<string, { present: number; absent: number; total: number }> = {};

        attendanceData?.forEach((record: any) => {
            const date = new Date(record.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            if (!monthlyStats[monthKey]) {
                monthlyStats[monthKey] = { present: 0, absent: 0, total: 0 };
            }

            if (record.status === 'present') monthlyStats[monthKey].present++;
            if (record.status === 'absent') monthlyStats[monthKey].absent++;
            if (record.status !== 'notTaken') monthlyStats[monthKey].total++;
        });

        return Object.entries(monthlyStats)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-6)
            .map(([month, stats]) => ({
                month: new Date(month + '-01').toLocaleDateString('default', { month: 'short', year: 'numeric' }),
                present: stats.present,
                absent: stats.absent,
                percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
            }));
    };

    const monthlyData = getMonthlyData();

    return (
        <div className="max-w-[95%] mx-auto pb-20 space-y-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">My Attendance</h1>
                <p className="text-gray-600 mt-2">Track your attendance record and statistics</p>
            </div>

            {/* Main Content Card */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                {/* Date Filter Toolbar */}
                <div className="flex flex-wrap items-end gap-4 mb-8">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className="rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className="rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        />
                    </div>
                    {(fromDate || toDate) && (
                        <button
                            onClick={() => {
                                setFromDate('');
                                setToDate('');
                            }}
                            className="px-4 py-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium bg-indigo-50 rounded-lg transition-colors border border-indigo-100"
                        >
                            Clear Filters
                        </button>
                    )}
                </div>
                {/* Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-[45%_1fr] gap-10">
                    {/* LEFT COLUMN: Visual Representations */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 h-fit">
                        {/* Attendance Overview Card */}
                        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-8 rounded-2xl shadow-lg text-white">
                            <h2 className="text-2xl font-bold mb-4">Attendance Overview</h2>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-indigo-100 text-sm">Attendance Rate</p>
                                    <p className="text-5xl font-bold mt-2">{attendancePercentage}%</p>
                                </div>
                                <div className="space-y-2">
                                    <div>
                                        <p className="text-indigo-100 text-xs">Present</p>
                                        <p className="text-2xl font-semibold">{presentCount}</p>
                                    </div>
                                    <div>
                                        <p className="text-indigo-100 text-xs">Absent</p>
                                        <p className="text-2xl font-semibold">{absentCount}</p>
                                    </div>
                                </div>
                            </div>
                            {/* Progress Bar */}
                            <div className="mt-6 w-full bg-white/20 rounded-full h-3 overflow-hidden">
                                <div
                                    className="bg-white h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${attendancePercentage}%` }}
                                />
                            </div>
                            <p className="text-indigo-100 text-sm mt-2">
                                {attendancePercentage >= 75 ? '✓ Great attendance!' :
                                    attendancePercentage >= 60 ? '⚠ Needs improvement' :
                                        '⚠ Low attendance - please improve'}
                            </p>
                        </div>

                        {/* Attendance Distribution Pie Chart */}
                        <div>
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

                        {/* Monthly Trend Bar Chart */}
                        {monthlyData.length > 0 && (
                            <div>
                                <h3 className="text-lg font-bold text-gray-900 mb-4">Monthly Attendance Trend</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={monthlyData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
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
                    </div>

                    {/* RIGHT COLUMN: Attendance History Table */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Attendance History</h2>
                            <p className="text-gray-600 mt-1">Detailed record of all classes</p>
                        </div>



                        <div className="overflow-hidden rounded-xl border border-gray-100">
                            {filteredAttendanceData?.length === 0 ? (
                                <div className="p-12 text-center text-gray-500 bg-gray-50">
                                    {attendanceData?.length === 0
                                        ? 'No attendance records yet.'
                                        : 'No attendance records match the selected date range.'}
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
                                                    Status
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Taken By
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {filteredAttendanceData?.map((record: any) => (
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
                                                            {record.classId?.name}
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            {record.classId?.subject}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${record.status === 'present' ? 'bg-green-100 text-green-800' :
                                                            record.status === 'absent' ? 'bg-red-100 text-red-800' :
                                                                'bg-gray-100 text-gray-800'
                                                            }`}>
                                                            {record.status === 'notTaken' ? 'Not Taken' : record.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                        {record.takenBy?.name || 'Unknown'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
