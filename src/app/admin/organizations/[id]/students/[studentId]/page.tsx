"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';

export default function StudentManagePage() {
    const params = useParams();
    const router = useRouter();
    const { token } = useAuthStore();
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [activeTab, setActiveTab] = useState('details');

    const studentId = params.studentId as string;
    const orgId = params.id as string;

    // Form states
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        isActive: true,
        password: '', // Only if changing
    });

    // Fetch Student Details
    const { data: student, isLoading: studentLoading, error: studentError } = useQuery({
        queryKey: ['student', studentId],
        queryFn: async () => {
            const response = await api.get(`/auth/users/${studentId}`);
            return response.data.user;
        },
        enabled: !!token && !!studentId,
    });

    // Populate form data
    useEffect(() => {
        if (student) {
            setFormData({
                name: student.name,
                email: student.email,
                isActive: student.isActive,
                password: ''
            });
        }
    }, [student]);

    // Fetch Classes (Assigned + All for assignment)
    const { data: allClasses } = useQuery({
        queryKey: ['org-classes', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/classes`);
            return response.data.classes;
        },
        enabled: !!token && !!orgId && activeTab === 'classes',
    });


    // Mutations
    const updateStudentMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await api.put(`/auth/users/${studentId}`, data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['student', studentId] });
            showToast('Student details updated successfully', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to update student', 'error');
        }
    });

    const assignClassMutation = useMutation({
        mutationFn: async (classId: string) => {
            const response = await api.post(`/classes/${classId}/students`, {
                studentIds: [studentId]
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['org-classes', orgId] });
            showToast('Student assigned to class', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to assign class', 'error');
        }
    });

    const unassignClassMutation = useMutation({
        mutationFn: async (classId: string) => {
            await api.delete(`/classes/${classId}/students/${studentId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['org-classes', orgId] });
            showToast('Student removed from class', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to remove from class', 'error');
        }
    });

    if (studentLoading) return <div className="p-8 text-center">Loading student details...</div>;
    if (studentError) return <div className="p-8 text-center text-red-500">Error loading student</div>;

    return (
        <div className="w-full">
            <div className="flex items-center gap-4 mb-8">
                <button
                    onClick={() => router.back()}
                    className="text-gray-600 hover:text-gray-900"
                >
                    ← Back
                </button>
                <h1 className="text-2xl font-bold text-gray-900">Manage Student: {student?.name}</h1>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${student?.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {student?.isActive ? 'Active' : 'Inactive'}
                </span>
            </div>

            <div className="border-b border-gray-200 mb-6">
                <nav className="flex gap-6">
                    {['details', 'classes'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === tab
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="">
                {activeTab === 'details' && (
                    <div className="max-w-xl">
                        <h2 className="text-lg font-semibold mb-4">Personal Details</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Password (Leave blank to keep current)</label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                    placeholder="Enter new password"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={formData.isActive}
                                    onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${formData.isActive ? 'bg-indigo-600' : 'bg-gray-200'}`}
                                >
                                    <span
                                        className={`${formData.isActive ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                                    />
                                </button>
                                <span className="text-sm font-medium text-gray-700">Account Active</span>
                            </div>
                            <div className="pt-4">
                                <button
                                    onClick={() => updateStudentMutation.mutate(formData)}
                                    disabled={updateStudentMutation.isPending}
                                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                                >
                                    {updateStudentMutation.isPending ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'classes' && (
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-lg font-semibold">Assigned Classes</h2>
                        </div>

                        {/* Classes List */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(() => {
                                const studentEnrolledClass = allClasses?.find((cls: any) =>
                                    cls.studentIds.some((s: any) => s._id === studentId)
                                );
                                const isAlreadyEnrolled = !!studentEnrolledClass;

                                return allClasses?.map((cls: any) => {
                                    const isAssigned = cls.studentIds.some((s: any) => s._id === studentId);
                                    return (
                                        <div key={cls._id} className={`border rounded-lg p-4 flex justify-between items-center ${isAssigned ? 'border-indigo-200 bg-indigo-50' : 'border-gray-200'}`}>
                                            <div>
                                                <h3 className="font-medium text-gray-900">{cls.name}</h3>
                                                <p className="text-xs text-gray-500">{cls.teacherIds.length} teachers, {cls.studentIds.length} students</p>
                                            </div>

                                            {isAssigned ? (
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Remove ${student.name} from ${cls.name}?`)) {
                                                            unassignClassMutation.mutate(cls._id);
                                                        }
                                                    }}
                                                    className="text-red-600 hover:text-red-800 text-sm font-medium bg-white border border-red-200 px-3 py-1 rounded"
                                                >
                                                    Remove
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => assignClassMutation.mutate(cls._id)}
                                                    disabled={isAlreadyEnrolled || assignClassMutation.isPending}
                                                    title={isAlreadyEnrolled ? `Student is already enrolled in ${studentEnrolledClass.name}` : ''}
                                                    className={`text-sm font-medium border px-3 py-1 rounded transition-colors ${isAlreadyEnrolled
                                                        ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
                                                        : 'text-indigo-600 hover:text-indigo-800 bg-white border-indigo-200'
                                                        }`}
                                                >
                                                    Assign
                                                </button>
                                            )}
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
