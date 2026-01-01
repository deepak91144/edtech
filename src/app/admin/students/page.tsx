'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import Modal from '@/components/Modal';

export default function AdminStudents() {
    const router = useRouter();
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const { showToast } = useToast();

    // Modal & Form State
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [inviteForm, setInviteForm] = useState({
        name: '',
        email: '',
        password: '',
        organizationId: '',
        classId: '',
        phoneNumber: '',
        address: '',
        guardianName: '',
        guardianPhone: '',
        guardianRelationship: ''
    });

    // Fetch Students from all organizations owned by the org_admin
    const { data: students, isLoading } = useQuery({
        queryKey: ['admin-students'],
        queryFn: async () => {
            const response = await api.get('/admin/students');
            return response.data.students;
        },
    });

    // Fetch Organizations for Dropdown (Admin's organizations)
    const { data: organizations } = useQuery({
        queryKey: ['admin-organizations'],
        queryFn: async () => {
            const response = await api.get('/admin/organizations');
            return response.data.organizations;
        },
        enabled: isInviteModalOpen
    });

    // Fetch Classes for Selected Organization
    const { data: classes } = useQuery({
        queryKey: ['org-classes', inviteForm.organizationId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${inviteForm.organizationId}/classes`);
            return response.data.classes;
        },
        enabled: isInviteModalOpen && !!inviteForm.organizationId
    });

    // Invite Student Mutation
    const inviteStudentMutation = useMutation({
        mutationFn: async (data: any) => {
            // 1. Create Student
            const userResponse = await api.post(`/organizations/${data.organizationId}/users`, {
                name: data.name,
                email: data.email,
                password: data.password,
                role: 'student',
                phoneNumber: data.phoneNumber,
                address: data.address,
                guardianName: data.guardianName,
                guardianPhone: data.guardianPhone,
                guardianRelationship: data.guardianRelationship
            });
            const newStudent = userResponse.data.user;

            // 2. Assign to Class (if selected)
            if (data.classId) {
                await api.post(`/classes/${data.classId}/students`, {
                    studentIds: [newStudent._id]
                });
            }
            return newStudent;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-students'] });
            setIsInviteModalOpen(false);
            setInviteForm({
                name: '',
                email: '',
                password: '',
                organizationId: '',
                classId: '',
                phoneNumber: '',
                address: '',
                guardianName: '',
                guardianPhone: '',
                guardianRelationship: ''
            });
            showToast(`Student invited successfully! Credentials emailed to ${inviteForm.email}`, 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to invite student', 'error');
        }
    });

    const handleInviteSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inviteForm.organizationId) {
            showToast('Please select an organization', 'warning');
            return;
        }
        inviteStudentMutation.mutate(inviteForm);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Students</h1>
                    <p className="text-gray-600 mt-2">Manage students in your organization</p>
                </div>
                <button
                    onClick={() => {
                        // Pre-select current org if user has one
                        setInviteForm(prev => ({ ...prev, organizationId: user?.organizationId || '' }));
                        setIsInviteModalOpen(true);
                    }}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Invite Student
                </button>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : !students || students.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No students found</h3>
                    <p className="text-gray-600 mb-6">Get started by inviting students to your organization.</p>
                </div>
            ) : (
                <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Organization</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {students?.map((student: any) => (
                                <tr key={student._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">{student.name}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">{student.email}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {student.organizationId && (
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 border border-indigo-200">
                                                <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                </svg>
                                                {student.organizationId.name}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-700">
                                            {student.classes && student.classes.length > 0
                                                ? student.classes.map((cls: any) => cls.name).join(', ')
                                                : <span className="text-gray-400 italic">No class assigned</span>
                                            }
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${student.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {student.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button
                                            onClick={() => router.push(`/admin/organizations/${student.organizationId?._id}/students/${student._id}`)}
                                            className="text-indigo-600 hover:text-indigo-900"
                                        >
                                            Manage
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Invite Student Modal */}
            {isInviteModalOpen && (
                <Modal
                    isOpen={isInviteModalOpen}
                    onClose={() => setIsInviteModalOpen(false)}
                    title="Invite Student"
                    maxWidth="max-w-2xl"
                >
                    <form onSubmit={handleInviteSubmit}>
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        value={inviteForm.name}
                                        onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                    <input
                                        type="email"
                                        value={inviteForm.email}
                                        onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                    <input
                                        type="password"
                                        value={inviteForm.password}
                                        onChange={(e) => setInviteForm({ ...inviteForm, password: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                        minLength={6}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                    <input
                                        type="tel"
                                        value={inviteForm.phoneNumber}
                                        onChange={(e) => setInviteForm({ ...inviteForm, phoneNumber: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                <textarea
                                    value={inviteForm.address}
                                    onChange={(e) => setInviteForm({ ...inviteForm, address: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    rows={2}
                                />
                            </div>

                            <div className="border-t border-gray-100 pt-4 mt-4">
                                <h3 className="text-sm font-semibold text-gray-900 mb-3">Guardian Information</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Name</label>
                                        <input
                                            type="text"
                                            value={inviteForm.guardianName}
                                            onChange={(e) => setInviteForm({ ...inviteForm, guardianName: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Phone</label>
                                        <input
                                            type="tel"
                                            value={inviteForm.guardianPhone}
                                            onChange={(e) => setInviteForm({ ...inviteForm, guardianPhone: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Relationship to Guardian</label>
                                        <input
                                            type="text"
                                            value={inviteForm.guardianRelationship}
                                            onChange={(e) => setInviteForm({ ...inviteForm, guardianRelationship: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            placeholder="e.g. Father, Mother, etc."
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Organization Dropdown */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Organization (Optional)</label>
                                    <select
                                        value={inviteForm.organizationId}
                                        onChange={(e) => setInviteForm({ ...inviteForm, organizationId: e.target.value, classId: '' })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    >
                                        <option value="">Select Organization</option>
                                        {organizations?.map((org: any) => (
                                            <option key={org._id} value={org._id}>{org.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Class Dropdown (Dependent on Org) */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Assign to Class (Optional)</label>
                                    <select
                                        value={inviteForm.classId}
                                        onChange={(e) => setInviteForm({ ...inviteForm, classId: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        disabled={!inviteForm.organizationId}
                                    >
                                        <option value="">Select Class</option>
                                        {classes?.map((cls: any) => (
                                            <option key={cls._id} value={cls._id}>{cls.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                type="button"
                                onClick={() => setIsInviteModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:text-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={inviteStudentMutation.isPending}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                            >
                                {inviteStudentMutation.isPending ? 'Inviting...' : 'Invite Student'}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}
