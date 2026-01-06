'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import Modal from '@/components/Modal';

export default function AdminTeachers() {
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
        salary: ''
    });

    // Filter State
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedOrg, setSelectedOrg] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');

    // Fetch Teachers from all organizations owned by the org_admin
    const { data: teachers, isLoading: isTeachersLoading } = useQuery({
        queryKey: ['admin-teachers'],
        queryFn: async () => {
            const response = await api.get('/admin/teachers');
            return response.data.teachers;
        },
    });

    // Fetch Organizations for Dropdown (Admin's organizations)
    const { data: organizations, isLoading: isOrgsLoading } = useQuery({
        queryKey: ['admin-organizations'],
        queryFn: async () => {
            const response = await api.get('/admin/organizations');
            return response.data.organizations;
        }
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

    // Invite Teacher Mutation
    const inviteTeacherMutation = useMutation({
        mutationFn: async (data: any) => {
            // 1. Create Teacher
            const userResponse = await api.post(`/organizations/${data.organizationId}/users`, {
                name: data.name,
                email: data.email,
                password: data.password,
                role: 'teacher',
                phoneNumber: data.phoneNumber,
                address: data.address,
                salary: data.salary ? Number(data.salary) : undefined
            });
            const newTeacher = userResponse.data.user;

            // 2. Assign to Class (if selected)
            if (data.classId) {
                await api.post(`/classes/${data.classId}/teachers`, {
                    teacherIds: [newTeacher._id]
                });
            }
            return newTeacher;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
            setIsInviteModalOpen(false);
            setInviteForm({
                name: '',
                email: '',
                password: '',
                organizationId: '',
                classId: '',
                phoneNumber: '',
                address: '',
                salary: ''
            });
            showToast(`Teacher invited successfully! Credentials emailed to ${inviteForm.email}`, 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to invite teacher', 'error');
        }
    });

    const handleInviteSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inviteForm.organizationId) {
            showToast('Please select an organization', 'warning');
            return;
        }
        inviteTeacherMutation.mutate(inviteForm);
    };

    // Filter Teachers Logic
    const filteredTeachers = teachers?.filter((teacher: any) => {
        const matchesSearch =
            teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            teacher.email.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesOrg = selectedOrg ? teacher.organizationId?._id === selectedOrg : true;

        const matchesStatus = selectedStatus
            ? selectedStatus === 'active'
                ? teacher.isActive
                : !teacher.isActive
            : true;

        return matchesSearch && matchesOrg && matchesStatus;
    });

    const isLoading = isTeachersLoading || isOrgsLoading;

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Teachers</h1>
                    <p className="text-gray-600 mt-2">Manage teachers in your organization</p>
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
                    Invite Teacher
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-wrap gap-4 items-center">
                <div className="w-full sm:w-72">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        />
                    </div>
                </div>

                <div className="w-full sm:w-48">
                    <select
                        value={selectedOrg}
                        onChange={(e) => setSelectedOrg(e.target.value)}
                        className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                        <option value="">All Organizations</option>
                        {organizations?.map((org: any) => (
                            <option key={org._id} value={org._id}>{org.name}</option>
                        ))}
                    </select>
                </div>

                <div className="w-full sm:w-48">
                    <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>

                {(searchQuery || selectedOrg || selectedStatus) && (
                    <button
                        onClick={() => {
                            setSearchQuery('');
                            setSelectedOrg('');
                            setSelectedStatus('');
                        }}
                        className="text-sm text-gray-500 hover:text-indigo-600 font-medium"
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : !filteredTeachers || filteredTeachers.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    </div>
                    {teachers && teachers.length > 0 ? (
                        <>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">No matching teachers found</h3>
                            <p className="text-gray-600 mb-6">Try adjusting your search or filters to find what you're looking for.</p>
                            <button
                                onClick={() => {
                                    setSearchQuery('');
                                    setSelectedOrg('');
                                    setSelectedStatus('');
                                }}
                                className="text-indigo-600 font-medium hover:text-indigo-800"
                            >
                                Clear all filters
                            </button>
                        </>
                    ) : (
                        <>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">No teachers found</h3>
                            <p className="text-gray-600 mb-6">Get started by inviting teachers to your organization.</p>
                        </>
                    )}
                </div>
            ) : (
                <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Organization</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredTeachers?.map((teacher: any) => (
                                <tr key={teacher._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">{teacher.name}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">{teacher.email}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {teacher.organizationId && (
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 border border-indigo-200">
                                                <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                </svg>
                                                {teacher.organizationId.name}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        {teacher.classes && teacher.classes.length > 0 ? (
                                            <div className="flex flex-wrap gap-1">
                                                {teacher.classes.map((cls: any) => (
                                                    <span key={cls._id} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                        </svg>
                                                        {cls.name}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-400 italic">No class assigned</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${teacher.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {teacher.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button
                                            onClick={() => router.push(`/admin/organizations/${teacher.organizationId?._id}/teachers/${teacher._id}`)}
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

            {isInviteModalOpen && (
                <Modal
                    isOpen={isInviteModalOpen}
                    onClose={() => setIsInviteModalOpen(false)}
                    title="Invite Teacher"
                    maxWidth="max-w-2xl"
                >
                    <form onSubmit={handleInviteSubmit}>
                        <div className="space-y-4">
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
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                <textarea
                                    value={inviteForm.address}
                                    onChange={(e) => setInviteForm({ ...inviteForm, address: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    rows={3}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Base Salary (INR) <span className="text-gray-400 font-normal">(Optional)</span>
                                </label>
                                <input
                                    type="number"
                                    value={inviteForm.salary}
                                    onChange={(e) => setInviteForm({ ...inviteForm, salary: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                    placeholder="e.g. 50000"
                                />
                            </div>

                            {/* Organization Dropdown */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
                                <select
                                    value={inviteForm.organizationId}
                                    onChange={(e) => setInviteForm({ ...inviteForm, organizationId: e.target.value, classId: '' })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    required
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
                                disabled={inviteTeacherMutation.isPending}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {inviteTeacherMutation.isPending ? 'Inviting...' : 'Invite Teacher'}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}
