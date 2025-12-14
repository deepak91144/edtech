'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export default function StudentAttendance() {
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
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    // Calculate stats
    const totalClasses = attendanceData?.length || 0;
    const presentCount = attendanceData?.filter((r: any) => r.status === 'present').length || 0;
    const absentCount = attendanceData?.filter((r: any) => r.status === 'absent').length || 0;
    const notTakenCount = attendanceData?.filter((r: any) => r.status === 'notTaken').length || 0;

    // Only count classes where attendance was actually taken for percentage
    const takenClasses = totalClasses - notTakenCount;
    const attendancePercentage = takenClasses > 0 ? Math.round((presentCount / takenClasses) * 100) : 0;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">My Attendance</h1>
                <p className="text-gray-600 mt-2">Track your attendance record</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500">Attendance Rate</p>
                    <p className={`text-3xl font-bold mt-2 ${attendancePercentage >= 75 ? 'text-green-600' :
                            attendancePercentage >= 60 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                        {attendancePercentage}%
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Excludes 'Not Taken'</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500">Present</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{presentCount}</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500">Absent</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{absentCount}</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500">Not Taken</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{notTakenCount}</p>
                </div>
            </div>

            {/* History List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-900">Attendance History</h2>
                </div>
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
                            {attendanceData?.map((record: any) => (
                                <tr key={record._id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {new Date(record.date).toLocaleDateString()}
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
                                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${record.status === 'present' ? 'bg-green-100 text-green-800' :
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
            </div>
        </div>
    );
}
