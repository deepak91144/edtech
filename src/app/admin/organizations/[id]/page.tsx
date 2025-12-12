'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';

export default function OrganizationDetailPage() {
    const params = useParams();
    const router = useRouter();
    const orgId = params.id as string;
    const [activeTab, setActiveTab] = useState<'classes' | 'users'>('classes');

    const { data: org, isLoading: orgLoading } = useQuery({
        queryKey: ['organization', orgId],
        queryFn: async () => {
            const response = await api.get(`/admin/organizations/${orgId}`);
            return response.data.organization;
        },
    });

    const { data: classes, isLoading: classesLoading } = useQuery({
        queryKey: ['organization-classes', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/classes`);
            return response.data.classes;
        },
        enabled: activeTab === 'classes',
    });

    const { data: users, isLoading: usersLoading } = useQuery({
        queryKey: ['organization-users', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/users`);
            return response.data.users;
        },
        enabled: activeTab === 'users',
    });

    if (orgLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading organization...</p>
                </div>
            </div>
        );
    }

    if (!org) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="text-center">
                    <p className="text-gray-600">Organization not found</p>
                    <button
                        onClick={() => router.back()}
                        className="mt-4 text-indigo-600 hover:text-indigo-700"
                    >
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <button
                onClick={() => router.back()}
                className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
            >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Organizations
            </button>

            {/* Organization Header */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-6">
                <div className="flex items-start justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">{org.name}</h1>
                        <span className={`inline-block mt-3 px-3 py-1 rounded-full text-sm font-medium ${org.type === 'school' ? 'bg-indigo-100 text-indigo-700' :
                                org.type === 'college' ? 'bg-green-100 text-green-700' :
                                    'bg-purple-100 text-purple-700'
                            }`}>
                            {org.type.charAt(0).toUpperCase() + org.type.slice(1)}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-6">
                    <div className="p-4 bg-green-50 rounded-lg">
                        <p className="text-sm text-gray-600">Teachers</p>
                        <p className="text-2xl font-bold text-green-600">{org.stats.teachers}</p>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm text-gray-600">Students</p>
                        <p className="text-2xl font-bold text-blue-600">{org.stats.students}</p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                        <p className="text-sm text-gray-600">Classes</p>
                        <p className="text-2xl font-bold text-purple-600">{org.stats.classes}</p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="border-b border-gray-200">
                    <nav className="flex -mb-px">
                        <button
                            onClick={() => setActiveTab('classes')}
                            className={`px-6 py-4 text-sm font-medium border-b-2 transition ${activeTab === 'classes'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Classes
                        </button>
                        <button
                            onClick={() => setActiveTab('users')}
                            className={`px-6 py-4 text-sm font-medium border-b-2 transition ${activeTab === 'users'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Users
                        </button>
                    </nav>
                </div>

                <div className="p-6">
                    {activeTab === 'classes' && (
                        <div>
                            {classesLoading ? (
                                <p className="text-gray-600">Loading classes...</p>
                            ) : !classes || classes.length === 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-gray-600">No classes yet</p>
                                    <p className="text-sm text-gray-500 mt-2">Classes can be created from the organization management</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {classes.map((cls: any) => (
                                        <div key={cls._id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition">
                                            <h3 className="font-semibold text-gray-900">{cls.name}</h3>
                                            <div className="flex gap-4 mt-2 text-sm text-gray-600">
                                                <span>{cls.teacherIds?.length || 0} Teachers</span>
                                                <span>{cls.studentIds?.length || 0} Students</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'users' && (
                        <div>
                            {usersLoading ? (
                                <p className="text-gray-600">Loading users...</p>
                            ) : !users || users.length === 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-gray-600">No users yet</p>
                                    <p className="text-sm text-gray-500 mt-2">Users can be added from the organization management</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {users.map((user: any) => (
                                        <div key={user._id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <h3 className="font-semibold text-gray-900">{user.name}</h3>
                                                    <p className="text-sm text-gray-600">{user.email}</p>
                                                </div>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${user.role === 'teacher' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                                    }`}>
                                                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
