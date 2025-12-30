'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

interface Organization {
    _id: string;
    name: string;
    description?: string;
    photo?: string;
    address?: string;
    type: 'school' | 'college' | 'university';
    createdAt: string;
    stats?: {
        teachers: number;
        students: number;
        classes: number;
    };
}

export default function OrganizationPage() {
    const router = useRouter();
    const { user } = useAuthStore();

    const { data, isLoading, error } = useQuery({
        queryKey: ['organizations'],
        queryFn: async () => {
            const response = await api.get('/admin/organizations');
            return response.data;
        },
    });

    const organizations: Organization[] = data?.organizations || [];

    return (
        <div>
            <div className="mb-6 lg:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl lg:text-3xl font-extrabold text-gray-900 tracking-tight">Organizations</h1>
                    <p className="text-gray-500 mt-1.5 text-sm lg:text-base font-medium">
                        Manage your educational institutions
                    </p>
                </div>
                <button
                    onClick={() => router.push('/admin/organizations/new')}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 active:scale-95 transition-all shadow-md shadow-indigo-100"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Institution
                </button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    Failed to load organizations
                </div>
            ) : organizations.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                    <svg
                        className="mx-auto h-12 w-12 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                        />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-gray-900">No organizations yet</h3>
                    <p className="mt-2 text-gray-600">Get started by creating your first organization</p>
                    <button
                        onClick={() => router.push('/admin/organizations/new')}
                        className="mt-6 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
                    >
                        Create Organization
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {organizations.map((org) => (
                        <div
                            key={org._id}
                            className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden group cursor-pointer"
                            onClick={() => router.push(`/admin/organizations/${org._id}`)}
                        >
                            {org.photo && (
                                <div className="h-32 bg-gradient-to-br from-indigo-500 to-purple-600 relative overflow-hidden">
                                    <img
                                        src={org.photo}
                                        alt={org.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            )}
                            {!org.photo && (
                                <div className="h-32 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                                    <svg className="w-16 h-16 text-white opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                </div>
                            )}

                            <div className="p-6">
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition">
                                            {org.name}
                                        </h3>
                                        <span className="inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full bg-indigo-100 text-indigo-700 capitalize">
                                            {org.type}
                                        </span>
                                    </div>
                                </div>

                                {org.description && (
                                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                                        {org.description}
                                    </p>
                                )}

                                {org.address && (
                                    <div className="flex items-start gap-2 text-sm text-gray-500 mb-4">
                                        <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                        <span className="line-clamp-1">{org.address}</span>
                                    </div>
                                )}

                                {org.stats && (
                                    <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                                        <div className="text-center">
                                            <div className="text-xl font-bold text-indigo-600">{org.stats.teachers}</div>
                                            <div className="text-xs text-gray-500 mt-1">Teachers</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xl font-bold text-indigo-600">{org.stats.students}</div>
                                            <div className="text-xs text-gray-500 mt-1">Students</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-xl font-bold text-indigo-600">{org.stats.classes}</div>
                                            <div className="text-xs text-gray-500 mt-1">Classes</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
