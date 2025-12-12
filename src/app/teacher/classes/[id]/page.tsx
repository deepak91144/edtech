'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';

export default function TeacherClassDetailPage() {
    const params = useParams();
    const router = useRouter();
    const classId = params.id as string;

    const { data: classData, isLoading } = useQuery({
        queryKey: ['class', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}`);
            return response.data.class;
        },
    });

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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <button
                onClick={() => router.back()}
                className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to My Classes
            </button>

            {/* Class Header */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-6">
                <h1 className="text-3xl font-bold text-gray-900">{classData.name}</h1>
                <p className="text-gray-600 mt-2">
                    Organization: <span className="font-semibold">{classData.organizationId?.name}</span>
                </p>

                <div className="grid grid-cols-2 gap-4 mt-6">
                    <div className="p-4 bg-green-50 rounded-lg">
                        <p className="text-sm text-gray-600">Teachers</p>
                        <p className="text-2xl font-bold text-green-600">{classData.teacherIds?.length || 0}</p>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm text-gray-600">Students</p>
                        <p className="text-2xl font-bold text-blue-600">{classData.studentIds?.length || 0}</p>
                    </div>
                </div>
            </div>

            {/* Teachers Section */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Teachers</h2>
                {!classData.teacherIds || classData.teacherIds.length === 0 ? (
                    <p className="text-gray-600">No teachers assigned</p>
                ) : (
                    <div className="space-y-3">
                        {classData.teacherIds.map((teacher: any) => (
                            <div key={teacher._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                                <div>
                                    <p className="font-semibold text-gray-900">{teacher.name}</p>
                                    <p className="text-sm text-gray-600">{teacher.email}</p>
                                </div>
                                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                    Teacher
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Students Section */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Students</h2>
                {!classData.studentIds || classData.studentIds.length === 0 ? (
                    <p className="text-gray-600">No students enrolled</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {classData.studentIds.map((student: any) => (
                            <div key={student._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition">
                                <div>
                                    <p className="font-semibold text-gray-900">{student.name}</p>
                                    <p className="text-sm text-gray-600">{student.email}</p>
                                </div>
                                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                    Student
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
