'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/useToast';

export default function SubjectDetailPage() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { showToast } = useToast();

    // Safety check for params
    if (!params) return null;

    const orgId = params.id as string;
    const classId = params.classId as string;
    const subjectId = params.subjectId as string;

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        teacherId: ''
    });

    const { data: subject, isLoading: subjectLoading } = useQuery({
        queryKey: ['subject', subjectId],
        queryFn: async () => {
            // Fetch subjects list to find the specific one
            const response = await api.get(`/classes/${classId}/subjects`);
            return response.data.subjects.find((s: any) => s._id === subjectId);
        },
    });

    const { data: teachers, isLoading: teachersLoading } = useQuery({
        queryKey: ['organization-teachers', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/users?role=teacher`);
            return response.data.users;
        },
    });

    const { data: classData } = useQuery({
        queryKey: ['class', classId],
        queryFn: async () => {
            const response = await api.get(`/classes/${classId}`);
            return response.data.class;
        },
    });

    useEffect(() => {
        if (subject) {
            setFormData({
                name: subject.name,
                description: subject.description,
                teacherId: subject.teacherId?._id || ''
            });
        }
    }, [subject]);

    const updateSubjectMutation = useMutation({
        mutationFn: async (data: typeof formData) => {
            // Handle empty string for teacherId (unassign)
            const payload = { ...data };
            if (payload.teacherId === '') {
                (payload as any).teacherId = null;
            }
            await api.put(`/classes/${classId}/subjects/${subjectId}`, payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['class-subjects', classId] });
            showToast('Subject updated successfully', 'success');
            router.back();
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateSubjectMutation.mutate(formData);
    };

    if (subjectLoading || teachersLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading subject details...</p>
                </div>
            </div>
        );
    }

    if (!subject) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-8 text-center">
                <p className="text-gray-600">Subject not found</p>
                <button onClick={() => router.back()} className="text-indigo-600 hover:text-indigo-800 mt-4">
                    Go Back
                </button>
            </div>
        );
    }

    // Filter teachers who are assigned to this class
    const classTeachers = classData?.teacherIds?.map((t: any) => t._id) || [];

    return (
        <div className="max-w-3xl mx-auto px-4 py-8">
            <button
                onClick={() => router.back()}
                className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Class
            </button>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">Manage Subject</h1>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Subject Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            required
                            rows={4}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Assigned Teacher</label>
                        <select
                            value={formData.teacherId}
                            onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        >
                            <option value="">No Teacher (Unassigned)</option>
                            {teachers?.map((teacher: any) => (
                                <option key={teacher._id} value={teacher._id}>
                                    {teacher.name} {classTeachers.includes(teacher._id) ? '(Assigned to Class)' : ''}
                                </option>
                            ))}
                        </select>
                        <p className="text-xs text-gray-500 mt-1">
                            Use the dropdown to assign a teacher. Selecting 'No Teacher' unassigns the current teacher.
                        </p>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-gray-100">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800 mr-3"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={updateSubjectMutation.isPending}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium"
                        >
                            {updateSubjectMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
