'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import Modal from '@/components/Modal';
import { toast } from 'react-hot-toast';
import { useToast } from '@/hooks/useToast';

export default function AdminSubjects() {
    const queryClient = useQueryClient();
    const { showConfirm } = useToast();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [newSubject, setNewSubject] = useState({
        name: '',
        description: ''
    });
    const [editingSubject, setEditingSubject] = useState<any>(null);

    // Fetch all subjects
    const { data: subjects, isLoading } = useQuery({
        queryKey: ['admin-subjects'],
        queryFn: async () => {
            const response = await api.get('/admin/subjects');
            return response.data.subjects;
        },
    });

    const createSubjectMutation = useMutation({
        mutationFn: async (data: typeof newSubject) => {
            await api.post('/admin/subjects', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
            setIsCreateModalOpen(false);
            setNewSubject({ name: '', description: '' });
            toast.success('Subject created successfully!');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to create subject');
        },
    });

    const updateSubjectMutation = useMutation({
        mutationFn: async (data: { id: string; name: string; description: string }) => {
            await api.put(`/admin/subjects/${data.id}`, {
                name: data.name,
                description: data.description
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
            setIsEditModalOpen(false);
            setEditingSubject(null);
            toast.success('Subject updated successfully!');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to update subject');
        },
    });

    const deleteSubjectMutation = useMutation({
        mutationFn: async (subjectId: string) => {
            await api.delete(`/admin/subjects/${subjectId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
            toast.success('Subject deleted successfully!');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to delete subject');
        },
    });

    const handleCreateSubject = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSubject.name || !newSubject.description) {
            toast.error('Please fill in all required fields');
            return;
        }
        createSubjectMutation.mutate(newSubject);
    };

    const handleUpdateSubject = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingSubject?.name || !editingSubject?.description) {
            toast.error('Please fill in all required fields');
            return;
        }
        updateSubjectMutation.mutate({
            id: editingSubject._id,
            name: editingSubject.name,
            description: editingSubject.description
        });
    };

    const handleDelete = (subjectId: string, subjectName: string) => {
        showConfirm({
            title: 'Delete Subject',
            message: `Are you sure you want to delete "${subjectName}"? This action cannot be undone.`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: () => {
                deleteSubjectMutation.mutate(subjectId);
            }
        });
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Subjects</h1>
                    <p className="text-gray-600 mt-2">Manage subjects for your organization</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Subject
                </button>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : !subjects || subjects.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No subjects found</h3>
                    <p className="text-gray-600 mb-6">Create your first subject to get started.</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Subject Name
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Description
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Class
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Organization
                                    </th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Teachers
                                    </th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Students
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {subjects.map((subject: any) => (
                                    <tr key={subject._id} className="hover:bg-gray-50 transition">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900">{subject.name}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm text-gray-600 max-w-xs truncate">{subject.description}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900">
                                                {subject.className === 'Unassigned' ? (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                        Unassigned
                                                    </span>
                                                ) : (
                                                    subject.className
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-600">{subject.organizationName}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-800 text-sm font-medium">
                                                {subject.teacherCount || 0}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 text-sm font-medium">
                                                {subject.studentCount || 0}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                                            <button
                                                onClick={() => {
                                                    setEditingSubject(subject);
                                                    setIsEditModalOpen(true);
                                                }}
                                                className="text-indigo-600 hover:text-indigo-900 transition"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(subject._id, subject.name)}
                                                className="text-red-600 hover:text-red-900 transition"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Create Subject Modal */}
            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => {
                    setIsCreateModalOpen(false);
                    setNewSubject({ name: '', description: '' });
                }}
                title="Create New Subject"
                maxWidth="max-w-md"
            >
                <form onSubmit={handleCreateSubject}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Subject Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={newSubject.name}
                            onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="e.g., Mathematics"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={newSubject.description}
                            onChange={(e) => setNewSubject({ ...newSubject, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="Brief description of the subject"
                            rows={3}
                            required
                        />
                    </div>
                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                setIsCreateModalOpen(false);
                                setNewSubject({ name: '', description: '' });
                            }}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createSubjectMutation.isPending}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {createSubjectMutation.isPending ? 'Creating...' : 'Create Subject'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Edit Subject Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => {
                    setIsEditModalOpen(false);
                    setEditingSubject(null);
                }}
                title="Edit Subject"
                maxWidth="max-w-md"
            >
                <form onSubmit={handleUpdateSubject}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Subject Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={editingSubject?.name || ''}
                            onChange={(e) => setEditingSubject({ ...editingSubject, name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="e.g., Mathematics"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={editingSubject?.description || ''}
                            onChange={(e) => setEditingSubject({ ...editingSubject, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="Brief description of the subject"
                            rows={3}
                            required
                        />
                    </div>
                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                setIsEditModalOpen(false);
                                setEditingSubject(null);
                            }}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={updateSubjectMutation.isPending}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {updateSubjectMutation.isPending ? 'Updating...' : 'Update Subject'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
