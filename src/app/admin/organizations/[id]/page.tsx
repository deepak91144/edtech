'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

export default function OrganizationDetailPage() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const orgId = params.id as string;
    const [activeTab, setActiveTab] = useState<'classes' | 'users' | 'announcements'>('classes');

    // Modal states
    const [isClassModalOpen, setIsClassModalOpen] = useState(false);
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);

    // Form states
    const [newClassName, setNewClassName] = useState('');
    const [newUser, setNewUser] = useState({
        name: '',
        email: '',
        password: '',
        role: 'student' as 'teacher' | 'student'
    });
    const [newAnnouncement, setNewAnnouncement] = useState({
        title: '',
        content: '',
        link: '',
        targetClassIds: [] as string[]
    });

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
        enabled: activeTab === 'classes' || isAnnouncementModalOpen, // Also fetch when modal is open for dropdown
    });

    const { data: users, isLoading: usersLoading } = useQuery({
        queryKey: ['organization-users', orgId],
        queryFn: async () => {
            const response = await api.get(`/organizations/${orgId}/users`);
            return response.data.users;
        },
        enabled: activeTab === 'users',
    });

    const { data: announcements, isLoading: announcementsLoading } = useQuery({
        queryKey: ['organization-announcements', orgId],
        queryFn: async () => {
            const response = await api.get('/announcements/org-announcements');
            return response.data.announcements;
        },
        enabled: activeTab === 'announcements',
    });

    // Mutations
    const createClassMutation = useMutation({
        mutationFn: async (name: string) => {
            await api.post(`/organizations/${orgId}/classes`, { name });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['organization-classes', orgId] });
            queryClient.invalidateQueries({ queryKey: ['organization', orgId] });
            setIsClassModalOpen(false);
            setNewClassName('');
        },
    });

    const deleteClassMutation = useMutation({
        mutationFn: async (classId: string) => {
            await api.delete(`/organizations/${orgId}/classes/${classId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['organization-classes', orgId] });
            queryClient.invalidateQueries({ queryKey: ['organization', orgId] });
        },
    });

    const createUserMutation = useMutation({
        mutationFn: async (userData: typeof newUser) => {
            await api.post(`/organizations/${orgId}/users`, userData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['organization-users', orgId] });
            queryClient.invalidateQueries({ queryKey: ['organization', orgId] });
            toast.success(`User added successfully! Credentials have been emailed to ${newUser.email}`);
            setIsUserModalOpen(false);
            setNewUser({ name: '', email: '', password: '', role: 'student' });
        },
    });

    const deleteUserMutation = useMutation({
        mutationFn: async (userId: string) => {
            await api.delete(`/organizations/${orgId}/users/${userId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['organization-users', orgId] });
            queryClient.invalidateQueries({ queryKey: ['organization', orgId] });
        },
    });

    const createAnnouncementMutation = useMutation({
        mutationFn: async (data: typeof newAnnouncement) => {
            await api.post('/announcements', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['organization-announcements', orgId] });
            setIsAnnouncementModalOpen(false);
            setNewAnnouncement({ title: '', content: '', link: '', targetClassIds: [] });
        },
    });

    const handleCreateClass = (e: React.FormEvent) => {
        e.preventDefault();
        createClassMutation.mutate(newClassName);
    };

    const handleCreateUser = (e: React.FormEvent) => {
        e.preventDefault();
        createUserMutation.mutate(newUser);
    };

    const handleCreateAnnouncement = (e: React.FormEvent) => {
        e.preventDefault();
        createAnnouncementMutation.mutate(newAnnouncement);
    };

    const toggleClassSelection = (classId: string) => {
        setNewAnnouncement(prev => {
            const isSelected = prev.targetClassIds.includes(classId);
            if (isSelected) {
                return { ...prev, targetClassIds: prev.targetClassIds.filter(id => id !== classId) };
            } else {
                return { ...prev, targetClassIds: [...prev.targetClassIds, classId] };
            }
        });
    };

    const toggleSelectAllClasses = () => {
        if (!classes) return;
        setNewAnnouncement(prev => {
            if (prev.targetClassIds.length === classes.length) {
                return { ...prev, targetClassIds: [] };
            } else {
                return { ...prev, targetClassIds: classes.map((c: any) => c._id) };
            }
        });
    };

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
                <div className="border-b border-gray-200 px-6 pt-4 flex justify-between items-center">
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
                        <button
                            onClick={() => setActiveTab('announcements')}
                            className={`px-6 py-4 text-sm font-medium border-b-2 transition ${activeTab === 'announcements'
                                ? 'border-indigo-500 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            Announcements
                        </button>
                    </nav>
                    {activeTab === 'classes' ? (
                        <button
                            onClick={() => setIsClassModalOpen(true)}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                        >
                            Add Class
                        </button>
                    ) : activeTab === 'users' ? (
                        <button
                            onClick={() => setIsUserModalOpen(true)}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                        >
                            Add User
                        </button>
                    ) : (
                        <button
                            onClick={() => setIsAnnouncementModalOpen(true)}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                        >
                            Create Announcement
                        </button>
                    )}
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
                                        <div key={cls._id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition flex justify-between items-center">
                                            <div>
                                                <h3 className="font-semibold text-gray-900">{cls.name}</h3>
                                                <div className="flex gap-4 mt-2 text-sm text-gray-600">
                                                    <span>{cls.teacherIds?.length || 0} Teachers</span>
                                                    <span>{cls.studentIds?.length || 0} Students</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-3">
                                                <Link
                                                    href={`/admin/organizations/${orgId}/classes/${cls._id}`}
                                                    className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                                                >
                                                    Manage
                                                </Link>
                                                <button
                                                    onClick={() => {
                                                        if (confirm('Are you sure you want to delete this class?')) {
                                                            deleteClassMutation.mutate(cls._id);
                                                        }
                                                    }}
                                                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                                                >
                                                    Delete
                                                </button>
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
                                        <div key={user._id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition flex justify-between items-center">
                                            <div className="flex items-center gap-4 flex-1">
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-gray-900">{user.name}</h3>
                                                    <p className="text-sm text-gray-600">{user.email}</p>
                                                    {user.role === 'student' && (
                                                        <p className="text-sm text-gray-500 mt-1">
                                                            <span className="font-medium">Class: </span>
                                                            {user.classes && user.classes.length > 0
                                                                ? user.classes.map((cls: any) => cls.name).join(', ')
                                                                : 'No class assigned'
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${user.role === 'teacher' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                                    }`}>
                                                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {(user.role === 'teacher' || user.role === 'student') && (
                                                    <a
                                                        href={`/admin/organizations/${params.id}/${user.role}s/${user._id}`}
                                                        className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                                                    >
                                                        Manage
                                                    </a>
                                                )}
                                                <button
                                                    onClick={() => {
                                                        if (confirm('Are you sure you want to delete this user?')) {
                                                            deleteUserMutation.mutate(user._id);
                                                        }
                                                    }}
                                                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'announcements' && (
                        <div>
                            {announcementsLoading ? (
                                <p className="text-gray-600">Loading announcements...</p>
                            ) : !announcements || announcements.length === 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-gray-600">No announcements yet</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {announcements.map((ann: any) => (
                                        <div key={ann._id} className="border border-gray-200 rounded-lg p-6 hover:border-indigo-300 transition">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-lg font-semibold text-gray-900">{ann.title}</h3>
                                                <span className="text-xs text-gray-500">
                                                    {new Date(ann.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <p className="text-gray-700 mb-4 whitespace-pre-wrap">{ann.content}</p>
                                            {ann.link && (
                                                <a href={ann.link} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-800 text-sm flex items-center gap-1">
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                    </svg>
                                                    View Attachment/Link
                                                </a>
                                            )}
                                            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center text-sm text-gray-500">
                                                <span>Posted by: {ann.authorId?.name}</span>
                                                <span>Target: {ann.targetClassIds?.length} Classes</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div >
            </div >

            {/* Class Modal */}
            {
                isClassModalOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl p-6 w-full max-w-md">
                            <h2 className="text-xl font-bold mb-4">Add New Class</h2>
                            <form onSubmit={handleCreateClass}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Class Name</label>
                                    <input
                                        type="text"
                                        value={newClassName}
                                        onChange={(e) => setNewClassName(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <div className="flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsClassModalOpen(false)}
                                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={createClassMutation.isPending}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {createClassMutation.isPending ? 'Creating...' : 'Create Class'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* User Modal */}
            {
                isUserModalOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl p-6 w-full max-w-md">
                            <h2 className="text-xl font-bold mb-4">Add New User</h2>
                            <form onSubmit={handleCreateUser}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                    <input
                                        type="text"
                                        value={newUser.name}
                                        onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={newUser.email}
                                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                    <input
                                        type="password"
                                        value={newUser.password}
                                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                        minLength={6}
                                    />
                                </div>
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                    <select
                                        value={newUser.role}
                                        onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'teacher' | 'student' })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    >
                                        <option value="student">Student</option>
                                        <option value="teacher">Teacher</option>
                                    </select>
                                </div>
                                <div className="flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsUserModalOpen(false)}
                                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={createUserMutation.isPending}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {createUserMutation.isPending ? 'Adding...' : 'Add User'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* Announcement Modal */}
            {
                isAnnouncementModalOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl p-6 w-full max-w-lg">
                            <h2 className="text-xl font-bold mb-4">Create Announcement</h2>
                            <form onSubmit={handleCreateAnnouncement}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                    <input
                                        type="text"
                                        value={newAnnouncement.title}
                                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        required
                                    />
                                </div>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
                                    <textarea
                                        value={newAnnouncement.content}
                                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        rows={4}
                                        required
                                    />
                                </div>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Link / File URL (Optional)</label>
                                    <input
                                        type="url"
                                        value={newAnnouncement.link}
                                        onChange={(e) => setNewAnnouncement({ ...newAnnouncement, link: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        placeholder="https://..."
                                    />
                                </div>
                                <div className="mb-6">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Target Classes</label>
                                    <div className="border border-gray-300 rounded-lg max-h-48 overflow-y-auto p-2">
                                        <div className="flex items-center p-2 hover:bg-gray-50 rounded">
                                            <input
                                                type="checkbox"
                                                checked={classes && newAnnouncement.targetClassIds.length === classes.length}
                                                onChange={toggleSelectAllClasses}
                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                            />
                                            <span className="ml-2 text-sm font-medium text-gray-900">Select All</span>
                                        </div>
                                        <hr className="my-1" />
                                        {classes?.map((cls: any) => (
                                            <div key={cls._id} className="flex items-center p-2 hover:bg-gray-50 rounded">
                                                <input
                                                    type="checkbox"
                                                    checked={newAnnouncement.targetClassIds.includes(cls._id)}
                                                    onChange={() => toggleClassSelection(cls._id)}
                                                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                />
                                                <span className="ml-2 text-sm text-gray-700">{cls.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Selected: {newAnnouncement.targetClassIds.length} classes
                                    </p>
                                </div>
                                <div className="flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsAnnouncementModalOpen(false)}
                                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={createAnnouncementMutation.isPending}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {createAnnouncementMutation.isPending ? 'Posting...' : 'Post Announcement'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
