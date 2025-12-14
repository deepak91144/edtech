'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

export default function AdminAnnouncements() {
    const { user } = useAuthStore();

    const { data: announcements, isLoading } = useQuery({
        queryKey: ['org-announcements', user?.organizationId],
        queryFn: async () => {
            const response = await api.get('/announcements/org-announcements');
            return response.data.announcements;
        },
        enabled: !!user?.organizationId,
    });

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Announcements</h1>
                    <p className="text-gray-600 mt-2">Manage organization-wide announcements</p>
                </div>
                <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Announcement
                </button>
            </div>

            {!announcements || announcements.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No announcements found</h3>
                    <p className="text-gray-600 mb-6">Create an announcement to share updates.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {announcements.map((ann: any) => (
                        <div key={ann._id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="text-lg font-semibold text-gray-900">{ann.title}</h3>
                                <span className="text-sm text-gray-500">
                                    {new Date(ann.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <p className="text-gray-600 mb-3">{ann.content}</p>
                            <div className="flex items-center text-sm text-gray-500">
                                <span className="font-medium mr-2">Posted by:</span>
                                <span>{ann.authorId?.name}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
