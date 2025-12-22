'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/useToast';

export default function ClassAttendance() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const classId = params.id as string;
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [attendanceData, setAttendanceData] = useState<Record<string, string>>({});

    // Fetch class details to get students
    const { data: classData, isLoading: classLoading } = useQuery({
        queryKey: ['class', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}`);
            return response.data.class;
        },
    });

    // Fetch existing attendance for the date
    const { data: existingAttendance, isLoading: attendanceLoading } = useQuery({
        queryKey: ['attendance', classId, date],
        queryFn: async () => {
            const response = await api.get(`/attendance/class/${classId}?date=${date}`);
            return response.data.attendance[0] || null;
        },
    });

    // Initialize attendance data when students or existing attendance loads
    useEffect(() => {
        if (classData?.studentIds) {
            const initialData: Record<string, string> = {};

            if (existingAttendance?.records) {
                existingAttendance.records.forEach((record: any) => {
                    initialData[record.studentId] = record.status;
                });
            } else {
                // Default to 'notTaken' if no record exists
                classData.studentIds.forEach((student: any) => {
                    initialData[student._id] = 'notTaken';
                });
            }
            setAttendanceData(initialData);
        }
    }, [classData, existingAttendance]);

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.post('/attendance', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['attendance', classId, date] });
            showToast('Attendance saved successfully!', 'success');
        },
        onError: (error) => {
            console.error('Error saving attendance:', error);
            showToast('Failed to save attendance.', 'error');
        }
    });

    const handleSubmit = () => {
        const records = Object.entries(attendanceData).map(([studentId, status]) => ({
            studentId,
            status
        }));

        mutation.mutate({
            classId,
            date,
            records
        });
    };

    const handleStatusChange = (studentId: string, status: string) => {
        setAttendanceData(prev => ({
            ...prev,
            [studentId]: status
        }));
    };

    if (classLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">{classData?.name} Attendance</h1>
                    <p className="text-gray-600 mt-2">{classData?.subject}</p>
                </div>
                <div className="flex items-center gap-4">
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    />
                    <button
                        onClick={handleSubmit}
                        disabled={mutation.isPending}
                        className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                    >
                        {mutation.isPending ? 'Saving...' : 'Save Attendance'}
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Student Name
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {classData?.studentIds?.map((student: any) => (
                                <tr key={student._id}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold">
                                                {student.name.charAt(0)}
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-gray-900">{student.name}</div>
                                                <div className="text-sm text-gray-500">{student.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex gap-2">
                                            {['present', 'absent', 'notTaken'].map((status) => (
                                                <button
                                                    key={status}
                                                    onClick={() => handleStatusChange(student._id, status)}
                                                    className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${attendanceData[student._id] === status
                                                        ? status === 'present'
                                                            ? 'bg-green-100 text-green-700 border-2 border-green-500'
                                                            : status === 'absent'
                                                                ? 'bg-red-100 text-red-700 border-2 border-red-500'
                                                                : 'bg-gray-200 text-gray-700 border-2 border-gray-500'
                                                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-transparent'
                                                        }`}
                                                >
                                                    {status === 'notTaken' ? 'Not Taken' : status}
                                                </button>
                                            ))}
                                        </div>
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
