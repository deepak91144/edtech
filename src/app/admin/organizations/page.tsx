'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { useState } from 'react';

export default function AdminOrganizations() {
    const [searchQuery, setSearchQuery] = useState('');

    const { data: organizations, isLoading } = useQuery({
        queryKey: ['organizations'],
        queryFn: async () => {
            const response = await api.get('/organizations');
            return response.data.organizations;
        },
    });

    const filteredOrganizations = organizations?.filter((org: any) =>
        org.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading organizations...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Organizations</h1>
                    <p className="text-gray-600 mt-2">Manage schools, colleges, and universities</p>
                </div>
                <Link
                    href="/admin/organizations/new"
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Organization
                </Link>
            </div>

            {/* Search */}
            <div className="mb-6">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search organizations..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    <svg
                        className="w-5 h-5 text-gray-400 absolute left-3 top-2.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
            </div>

            {/* Organizations Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredOrganizations?.map((org: any) => (
                    <Link
                        key={org._id}
                        href={`/admin/organizations/${org._id}`}
                        className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:border-indigo-300 transition group"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className={`p-3 rounded-lg ${org.type === 'school' ? 'bg-indigo-100 text-indigo-600' :
                                    org.type === 'college' ? 'bg-green-100 text-green-600' :
                                        'bg-purple-100 text-purple-600'
                                }`}>
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                            </div>
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full capitalize ${org.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                {org.status}
                            </span>
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-indigo-600 transition">
                            {org.name}
                        </h3>
                        <p className="text-sm text-gray-500 capitalize mb-4">{org.type}</p>

                        <div className="border-t border-gray-100 pt-4 mt-4">
                            <div className="flex justify-between text-sm text-gray-600">
                                <span>Domain:</span>
                                <span className="font-medium">{org.domain || 'N/A'}</span>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>

            {filteredOrganizations?.length === 0 && (
                <div className="text-center py-12">
                    <p className="text-gray-500">No organizations found matching your search.</p>
                </div>
            )}
        </div>
    );
}
