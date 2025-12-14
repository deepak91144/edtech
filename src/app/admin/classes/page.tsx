'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

export default function AdminClasses() {
    const { user } = useAuthStore();

    const { data: classes, isLoading } = useQuery({
        queryKey: ['org-classes', user?.organizationId],
        queryFn: async () => {
            // We can use the existing endpoint if we have the org ID
            if (!user?.organizationId) return [];
            const response = await api.get(`/organizations/${user.organizationId}/classes`);
            return response.data.classes;
        },
        enabled: !!user?.organizationId,
    });

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Classes</h1>
                    <p className="text-gray-600 mt-2">Manage classes and enrollments</p>
                </div>
                <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Class
                </button>
            </div>

            {!classes || classes.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No classes found</h3>
                    <p className="text-gray-600 mb-6">Create your first class to get started.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {classes.map((cls: any) => (
                        <div key={cls._id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-semibold text-gray-900">{cls.name}</h3>
                            <div className="mt-4 space-y-2 text-sm text-gray-600">
                                <div className="flex justify-between">
                                    <span>Students:</span>
                                    <span className="font-medium">{cls.studentIds?.length || 0}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Teachers:</span>
                                    <span className="font-medium">{cls.teacherIds?.length || 0}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
