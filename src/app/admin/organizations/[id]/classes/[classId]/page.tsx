'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ClassDetailPage() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const orgId = params.id as string;
    const classId = params.classId as string;

    const [isAddTeacherModalOpen, setIsAddTeacherModalOpen] = useState(false);
    const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
    const [selectedTeacherId, setSelectedTeacherId] = useState('');
    const [selectedStudentId, setSelectedStudentId] = useState('');

    const { data: classData, isLoading: classLoading } = useQuery({
        queryKey: ['class', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}`);
            return response.data.class;
        },
    });

    const { data: teachers } = useQuery({
        queryKey: ['organization-teachers', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/users?role=teacher`);
            return response.data.users;
        },
        enabled: isAddTeacherModalOpen,
    });

    const { data: students } = useQuery({
        queryKey: ['organization-students', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/users?role=student`);
            return response.data.users;
        },
        enabled: isAddStudentModalOpen,
    });

    const addTeacherMutation = useMutation({
        mutationFn: async (teacherId: string) => {
            await api.post(`/classes/${classId}/teachers`, { teacherIds: [teacherId] });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class', classId] });
            setIsAddTeacherModalOpen(false);
            setSelectedTeacherId('');
        },
    });

    const removeTeacherMutation = useMutation({
        mutationFn: async (teacherId: string) => {
            await api.delete(`/classes/${classId}/teachers/${teacherId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class', classId] });
        },
    });

    const addStudentMutation = useMutation({
        mutationFn: async (studentId: string) => {
            await api.post(`/classes/${classId}/students`, { studentIds: [studentId] });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class', classId] });
            setIsAddStudentModalOpen(false);
            setSelectedStudentId('');
        },
    });

    const removeStudentMutation = useMutation({
        mutationFn: async (studentId: string) => {
            await api.delete(`/classes/${classId}/students/${studentId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class', classId] });
        },
    });

    if (classLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading class...</p>
                </div>
            </div>
        );
    }

    if (!classData) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="text-center">
                    <p className="text-gray-600">Class not found</p>
                    <button
                        onClick={() => router.back()}
                        className="mt-4 text-indigo-600 hover:text-indigo-700"
                    >
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    // Filter out already assigned users
    const availableTeachers = teachers?.filter((t: any) =>
        !classData.teacherIds.some((assigned: any) => assigned._id === t._id)
    );

    const availableStudents = students?.filter((s: any) =>
        !classData.studentIds.some((assigned: any) => assigned._id === s._id)
    );

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <button
                onClick={() => router.back()}
                className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Organization
            </button>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-6">
                <h1 className="text-3xl font-bold text-gray-900">{classData.name}</h1>
                <p className="text-gray-600 mt-2">{classData.organizationId.name}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Teachers Section */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Teachers</h2>
                        <button
                            onClick={() => setIsAddTeacherModalOpen(true)}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                        >
                            Add Teacher
                        </button>
                    </div>

                    <div className="space-y-4">
                        {classData.teacherIds.length === 0 ? (
                            <p className="text-gray-500 text-center py-4">No teachers assigned</p>
                        ) : (
                            classData.teacherIds.map((teacher: any) => (
                                <div key={teacher._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">{teacher.name}</p>
                                        <p className="text-sm text-gray-500">{teacher.email}</p>
                                    </div>
                                    <button
                                        onClick={() => {
                                            if (confirm('Remove this teacher?')) {
                                                removeTeacherMutation.mutate(teacher._id);
                                            }
                                        }}
                                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Students Section */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Students</h2>
                        <button
                            onClick={() => setIsAddStudentModalOpen(true)}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                        >
                            Add Student
                        </button>
                    </div>

                    <div className="space-y-4">
                        {classData.studentIds.length === 0 ? (
                            <p className="text-gray-500 text-center py-4">No students assigned</p>
                        ) : (
                            classData.studentIds.map((student: any) => (
                                <div key={student._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">{student.name}</p>
                                        <p className="text-sm text-gray-500">{student.email}</p>
                                    </div>
                                    <button
                                        onClick={() => {
                                            if (confirm('Remove this student?')) {
                                                removeStudentMutation.mutate(student._id);
                                            }
                                        }}
                                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Add Teacher Modal */}
            {isAddTeacherModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Add Teacher</h2>
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Select Teacher</label>
                            <select
                                value={selectedTeacherId}
                                onChange={(e) => setSelectedTeacherId(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="">Select a teacher...</option>
                                {availableTeachers?.map((teacher: any) => (
                                    <option key={teacher._id} value={teacher._id}>
                                        {teacher.name} ({teacher.email})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setIsAddTeacherModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:text-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => addTeacherMutation.mutate(selectedTeacherId)}
                                disabled={!selectedTeacherId || addTeacherMutation.isPending}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {addTeacherMutation.isPending ? 'Adding...' : 'Add Teacher'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Student Modal */}
            {isAddStudentModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Add Student</h2>
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
                            <select
                                value={selectedStudentId}
                                onChange={(e) => setSelectedStudentId(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="">Select a student...</option>
                                {availableStudents?.map((student: any) => (
                                    <option key={student._id} value={student._id}>
                                        {student.name} ({student.email})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setIsAddStudentModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:text-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => addStudentMutation.mutate(selectedStudentId)}
                                disabled={!selectedStudentId || addStudentMutation.isPending}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {addStudentMutation.isPending ? 'Adding...' : 'Add Student'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
