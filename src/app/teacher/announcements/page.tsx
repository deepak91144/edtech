'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export default function TeacherAnnouncements() {
    const { data: announcements, isLoading } = useQuery({
        queryKey: ['my-announcements'],
        queryFn: async () => {
            const response = await api.get('/announcements/my-announcements');
            return response.data.announcements;
        },
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading announcements...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Announcements</h1>
                <p className="text-gray-600 mt-2">Updates from your organization and classes</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                {!announcements || announcements.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No announcements found</p>
                ) : (
                    <div className="space-y-6">
                        {announcements.map((ann: any) => (
                            <div key={ann._id} className="border-b border-gray-100 last:border-0 pb-6 last:pb-0">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-lg font-semibold text-gray-900">{ann.title}</h3>
                                    <span className="text-sm text-gray-500 whitespace-nowrap ml-4">
                                        {new Date(ann.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <p className="text-gray-600 mb-3 whitespace-pre-wrap">{ann.content}</p>
                                {ann.link && (
                                    <a href={ann.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-green-600 hover:text-green-800 text-sm font-medium">
                                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                        </svg>
                                        View Attachment
                                    </a>
                                )}
                                <div className="mt-3 flex items-center text-sm text-gray-500">
                                    <span className="font-medium mr-2">Posted by:</span>
                                    <span>{ann.authorId?.name}</span>
                                    <span className="mx-2">•</span>
                                    <span className="capitalize">{ann.authorId?.role}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
