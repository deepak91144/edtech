import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import UploadResourceModal from './UploadResourceModal';

interface ResourceListProps {
    classId: string;
    isTeacher?: boolean;
    variant?: 'card' | 'plain';
}

export default function ResourceList({ classId, isTeacher = false, variant = 'card' }: ResourceListProps) {
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: resources, isLoading } = useQuery({
        queryKey: ['resources', classId],
        queryFn: async () => {
            const response = await api.get(`/resources/class/${classId}`);
            return response.data;
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (resourceId: string) => {
            await api.delete(`/resources/${resourceId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['resources', classId] });
        },
    });

    const handleDelete = async (resourceId: string) => {
        if (confirm('Are you sure you want to delete this resource?')) {
            deleteMutation.mutate(resourceId);
        }
    };

    // Helper to get full URL
    const getFileUrl = (url: string) => {
        if (url.startsWith('http')) return url;
        // Assuming backend is on localhost:5000 for now, or use env
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        // Handle double slashes if necessary, but usually API_URL doesn't end with /
        // resource.url starts with /uploads/
        // Actually, if served via express static at /uploads, it's relative to root domain if on same domain, 
        // OR needs full backend URL if separate.
        // Let's assume separate for now.
        return `${API_URL}${url}`;
    };

    return (
        <div className={variant === 'card' ? "bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-6" : "mb-8"}>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Class Resources</h2>
                {isTeacher && (
                    <button
                        onClick={() => setIsUploadModalOpen(true)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium flex items-center"
                    >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Resource
                    </button>
                )}
            </div>

            {isLoading ? (
                <p className="text-gray-500">Loading resources...</p>
            ) : !resources || resources.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                    <p className="text-gray-500">No resources uploaded yet.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {resources.map((resource: any) => (
                        <div key={resource._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                            <div className="flex items-center">
                                <div className="p-2 bg-indigo-100 rounded-lg mr-4 text-indigo-600">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-medium text-gray-900">{resource.title}</h3>
                                    <p className="text-xs text-gray-500">
                                        Posted on {new Date(resource.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-3">
                                <a
                                    href={getFileUrl(resource.url)}
                                    // Use download attribute or target blank
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                                >
                                    Download
                                </a>
                                {isTeacher && (
                                    <button
                                        onClick={() => handleDelete(resource._id)}
                                        className="text-red-600 hover:text-red-900 text-sm"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {isTeacher && (
                <UploadResourceModal
                    isOpen={isUploadModalOpen}
                    onClose={() => setIsUploadModalOpen(false)}
                    classId={classId}
                    onSuccess={() => queryClient.invalidateQueries({ queryKey: ['resources', classId] })}
                />
            )}
        </div>
    );
}
