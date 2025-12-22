'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';

export default function TeacherSettings() {
    const { user: authUser, login } = useAuthStore(); // login used to update store
    const queryClient = useQueryClient();
    const { showToast } = useToast();

    // Personal Data States
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Portal Preferences States (Mock for now, stored in local state/localStorage)
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [compactMode, setCompactMode] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);

    // Fetch user data
    const { data: user, isLoading } = useQuery({
        queryKey: ['teacher-profile'],
        queryFn: async () => {
            const response = await api.get('/auth/me');
            return response.data.user;
        },
    });

    useEffect(() => {
        if (user) {
            setName(user.name);
            setEmail(user.email);
        }
    }, [user]);

    // Update Profile Mutation
    const updateProfileMutation = useMutation({
        mutationFn: async (data: { name: string; password?: string }) => {
            const response = await api.put('/auth/profile', data);
            return response.data;
        },
        onSuccess: (data) => {
            showToast('Profile updated successfully', 'success');
            setNewPassword('');
            setConfirmPassword('');
            // Update auth store if needed, or invalidate query
            queryClient.invalidateQueries({ queryKey: ['teacher-profile'] });
            // Ideally update the global auth store user object too
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to update profile', 'error');
        },
    });

    const handleProfileUpdate = (e: React.FormEvent) => {
        e.preventDefault();

        if (newPassword && newPassword !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }

        const updateData: { name: string; password?: string } = { name };
        if (newPassword) {
            updateData.password = newPassword;
        }

        updateProfileMutation.mutate(updateData);
    };

    const handlePreferenceSave = () => {
        // Just a mock save for now
        showToast('Preferences saved', 'success');
    };

    if (isLoading) {
        return <div className="p-8 text-center">Loading settings...</div>;
    }

    return (
        <div className="max-w-[95%] mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
                <p className="text-gray-600 mt-2">Manage your account and portal preferences</p>
            </div>

            {/* Main Content Card */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    {/* Section 1: Personal Data Update */}
                    <div className="bg-gray-50/50 p-6 rounded-xl border border-gray-100">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Personal Information</h2>
                        <form onSubmit={handleProfileUpdate} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                                    <input
                                        type="email"
                                        value={email}
                                        disabled
                                        className="w-full rounded-lg border-gray-300 bg-gray-100 text-gray-500 shadow-sm cursor-not-allowed"
                                    />
                                    <p className="mt-1 text-xs text-gray-500">Email cannot be changed contact admin.</p>
                                </div>
                            </div>

                            <div className="border-t border-gray-200 pt-6">
                                <h3 className="text-sm font-medium text-gray-900 mb-4">Change Password (Optional)</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white"
                                            placeholder="Leave blank to keep current"
                                            minLength={6}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                                        <input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white"
                                            placeholder="Confirm new password"
                                            minLength={6}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <button
                                    type="submit"
                                    disabled={updateProfileMutation.isPending}
                                    className={`px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm ${updateProfileMutation.isPending ? 'opacity-70 cursor-wait' : ''
                                        }`}
                                >
                                    {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Section 2: Site Portal Related Changes */}
                    <div className="bg-gray-50/50 p-6 rounded-xl border border-gray-100 h-fit">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Portal Preferences</h2>
                        <div className="space-y-6">
                            <div className="flex items-center justify-between py-4 border-b border-gray-200 last:border-0">
                                <div>
                                    <h3 className="text-base font-medium text-gray-900">Email Notifications</h3>
                                    <p className="text-sm text-gray-500">Receive email updates about class activities and announcements</p>
                                </div>
                                <button
                                    onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${notificationsEnabled ? 'bg-indigo-600' : 'bg-gray-200'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition duration-200 ease-in-out ${notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                                            }`}
                                    />
                                </button>
                            </div>

                            <div className="flex items-center justify-between py-4 border-b border-gray-200 last:border-0">
                                <div>
                                    <h3 className="text-base font-medium text-gray-900">Compact Mode</h3>
                                    <p className="text-sm text-gray-500">Use a more compact view for lists and tables</p>
                                </div>
                                <button
                                    onClick={() => setCompactMode(!compactMode)}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${compactMode ? 'bg-indigo-600' : 'bg-gray-200'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition duration-200 ease-in-out ${compactMode ? 'translate-x-6' : 'translate-x-1'
                                            }`}
                                    />
                                </button>
                            </div>

                            <div className="flex items-center justify-between py-4 border-b border-gray-200 last:border-0">
                                <div>
                                    <h3 className="text-base font-medium text-gray-900">Dark Mode</h3>
                                    <p className="text-sm text-gray-500">Switch between light and dark themes</p>
                                </div>
                                <button
                                    onClick={() => setIsDarkMode(!isDarkMode)}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${isDarkMode ? 'bg-indigo-600' : 'bg-gray-200'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition duration-200 ease-in-out ${isDarkMode ? 'translate-x-6' : 'translate-x-1'
                                            }`}
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="flex justify-end pt-6">
                            <button
                                type="button"
                                onClick={handlePreferenceSave}
                                className="px-6 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium shadow-sm"
                            >
                                Save Preferences
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
