'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { CreditCard, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface Fee {
    _id: string;
    feeStructureId: { name: string; description: string } | null;
    name: string;
    amount: number;
    paidAmount: number;
    status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
    dueDate: string;
}

export default function StudentSettingsPage() {
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [activeSection, setActiveSection] = useState<'personal' | 'site'>('personal');
    const [fees, setFees] = useState<Fee[]>([]);
    const [loadingFees, setLoadingFees] = useState(true);

    const { data: user, isLoading } = useQuery({
        queryKey: ['student-profile'],
        queryFn: async () => {
            const response = await api.get('/auth/me');
            return response.data.user;
        },
    });

    const [personalData, setPersonalData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phoneNumber: user?.phoneNumber || '',
        address: user?.address || '',
        guardianName: user?.guardianName || '',
        guardianPhone: user?.guardianPhone || '',
        guardianRelationship: user?.guardianRelationship || '',
    });

    const [sitePreferences, setSitePreferences] = useState({
        notifications: true,
        emailUpdates: true,
        theme: 'light',
        language: 'english',
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    const [showPasswordForm, setShowPasswordForm] = useState(false);

    // Sync state with fetched user data
    useEffect(() => {
        if (user) {
            setPersonalData({
                name: user.name || '',
                email: user.email || '',
                phoneNumber: user.phoneNumber || '',
                address: user.address || '',
                guardianName: user.guardianName || '',
                guardianPhone: user.guardianPhone || '',
                guardianRelationship: user.guardianRelationship || '',
            });
            // Fetch fees when user is loaded
            fetchFees(user.id);
        }
    }, [user]);

    const fetchFees = async (studentId: string) => {
        try {
            setLoadingFees(true);
            const response = await api.get(`/fees/student/${studentId}`);
            setFees(response.data);
        } catch (error) {
            console.error('Error fetching fees:', error);
        } finally {
            setLoadingFees(false);
        }
    };

    const updateProfileMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await api.put('/auth/profile', data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['student-profile'] });
            showToast('Profile updated successfully!', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to update profile', 'error');
        },
    });

    const changePasswordMutation = useMutation({
        mutationFn: async (data: typeof passwordData) => {
            const response = await api.put('/auth/change-password', {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
            });
            return response.data;
        },
        onSuccess: () => {
            showToast('Password changed successfully!', 'success');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setShowPasswordForm(false);
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to change password', 'error');
        },
    });

    const handlePersonalSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateProfileMutation.mutate(personalData);
    };

    const handlePasswordSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            showToast('New passwords do not match', 'error');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            showToast('Password must be at least 6 characters long', 'error');
            return;
        }

        changePasswordMutation.mutate(passwordData);
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <>
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
                <p className="text-gray-600 mt-2">Manage your personal information and site preferences</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column: Personal Data */}
                <div className="space-y-6">
                    {/* Personal Information Card */}
                    <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 bg-white">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                Personal Information
                            </h2>
                        </div>
                        <div className="p-4">
                            <form onSubmit={handlePersonalSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                        <input
                                            type="text"
                                            value={personalData.name}
                                            onChange={(e) => setPersonalData({ ...personalData, name: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                        <input
                                            type="email"
                                            value={personalData.email}
                                            disabled
                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed text-sm"
                                        />
                                        <p className="mt-1 text-xs text-gray-400">Contact admin to change</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                        <input
                                            type="tel"
                                            value={personalData.phoneNumber}
                                            onChange={(e) => setPersonalData({ ...personalData, phoneNumber: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                        <textarea
                                            rows={2}
                                            value={personalData.address}
                                            onChange={(e) => setPersonalData({ ...personalData, address: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none text-sm"
                                        />
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-gray-200">
                                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Guardian Information</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Name</label>
                                            <input
                                                type="text"
                                                value={personalData.guardianName}
                                                onChange={(e) => setPersonalData({ ...personalData, guardianName: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Phone</label>
                                            <input
                                                type="tel"
                                                value={personalData.guardianPhone}
                                                onChange={(e) => setPersonalData({ ...personalData, guardianPhone: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Relationship</label>
                                            <input
                                                type="text"
                                                value={personalData.guardianRelationship}
                                                onChange={(e) => setPersonalData({ ...personalData, guardianRelationship: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm"
                                                placeholder="e.g. Father, Mother"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end pt-3">
                                    <button
                                        type="submit"
                                        disabled={updateProfileMutation.isPending}
                                        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 text-sm"
                                    >
                                        {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    {/* Password Change Card */}
                    <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 bg-white">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                Change Password
                            </h2>
                        </div>
                        <div className="p-4">
                            {!showPasswordForm ? (
                                <div className="text-center py-6">
                                    <p className="text-gray-600 mb-3 text-sm">Update your password for better security</p>
                                    <button
                                        onClick={() => setShowPasswordForm(true)}
                                        className="px-5 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-all active:scale-95 text-sm"
                                    >
                                        Change Password
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handlePasswordSubmit} className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                                        <input
                                            type="password"
                                            value={passwordData.currentPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                                        <input
                                            type="password"
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition text-sm"
                                            required
                                            minLength={6}
                                        />
                                        <p className="mt-1 text-xs text-gray-500">Must be at least 6 characters</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                                        <input
                                            type="password"
                                            value={passwordData.confirmPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition text-sm"
                                            required
                                        />
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowPasswordForm(false);
                                                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                                            }}
                                            className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium text-sm"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={changePasswordMutation.isPending}
                                            className="px-5 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-all active:scale-95 disabled:opacity-50 text-sm"
                                        >
                                            {changePasswordMutation.isPending ? 'Changing...' : 'Update Password'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column: Site Preferences */}
                <div className="space-y-6">
                    <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 bg-white">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m10 0a2 2 0 100-4m0 4a2 2 0 110-4m-4 12a2 2 0 100-4m0 4a2 2 0 110-4M6 20h12" />
                                </svg>
                                Site Preferences
                            </h2>
                        </div>
                        <div className="p-4 space-y-6">
                            {/* App Settings */}
                            <div>
                                <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">App Experience</h3>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium text-gray-900 text-sm">Push Notifications</p>
                                            <p className="text-xs text-gray-500">Get alerts for live classes</p>
                                        </div>
                                        <button
                                            onClick={() => setSitePreferences({ ...sitePreferences, notifications: !sitePreferences.notifications })}
                                            className={`w-11 h-6 rounded-full transition-colors relative ${sitePreferences.notifications ? 'bg-blue-600' : 'bg-gray-300'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${sitePreferences.notifications ? 'right-1' : 'left-1'}`} />
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-medium text-gray-900 text-sm">Email Updates</p>
                                            <p className="text-xs text-gray-500">System generated reports</p>
                                        </div>
                                        <button
                                            onClick={() => setSitePreferences({ ...sitePreferences, emailUpdates: !sitePreferences.emailUpdates })}
                                            className={`w-11 h-6 rounded-full transition-colors relative ${sitePreferences.emailUpdates ? 'bg-blue-600' : 'bg-gray-300'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${sitePreferences.emailUpdates ? 'right-1' : 'left-1'}`} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Interface */}
                            <div>
                                <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">Interface</h3>
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Display Mode</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={() => setSitePreferences({ ...sitePreferences, theme: 'light' })}
                                                className={`p-2 rounded-lg border flex items-center justify-center gap-2 transition text-sm ${sitePreferences.theme === 'light' ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                                                </svg>
                                                Light
                                            </button>
                                            <button
                                                onClick={() => setSitePreferences({ ...sitePreferences, theme: 'dark' })}
                                                className={`p-2 rounded-lg border flex items-center justify-center gap-2 transition text-sm ${sitePreferences.theme === 'dark' ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                                                </svg>
                                                Dark
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
                                        <select
                                            value={sitePreferences.language}
                                            onChange={(e) => setSitePreferences({ ...sitePreferences, language: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm"
                                        >
                                            <option value="english">English (US)</option>
                                            <option value="hindi">Hindi (India)</option>
                                            <option value="spanish">Spanish (Spain)</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Fee Summary Card */}
                    <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 bg-white">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-orange-600" />
                                Fee Summary
                            </h2>
                        </div>
                        <div className="p-4">
                            {loadingFees ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {fees.filter(f => f.status !== 'PAID').slice(0, 3).map(fee => {
                                        const balance = fee.amount - fee.paidAmount;
                                        return (
                                            <div key={fee._id} className="rounded-lg border border-l-4 border-l-orange-500 bg-white p-3 shadow-sm">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-sm text-gray-900">{fee.name || fee.feeStructureId?.name || 'Unknown Fee'}</h3>
                                                        <p className="text-xs text-gray-500 mt-0.5">
                                                            <Clock className="w-3 h-3 inline mr-1" />
                                                            Due: {format(new Date(fee.dueDate), 'PP')}
                                                        </p>
                                                    </div>
                                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${fee.status === 'OVERDUE' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                                                        {fee.status}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                                                    <span className="text-xs text-gray-600">Amount Due:</span>
                                                    <span className="text-sm font-bold text-gray-900">₹{balance}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {fees.filter(f => f.status !== 'PAID').length === 0 && (
                                        <div className="text-center py-6 text-gray-500">
                                            <CreditCard className="w-12 h-12 mx-auto mb-2 text-green-500" />
                                            <p className="text-sm">All fees paid!</p>
                                        </div>
                                    )}
                                    {fees.filter(f => f.status !== 'PAID').length > 3 && (
                                        <p className="text-xs text-gray-500 text-center pt-2">
                                            +{fees.filter(f => f.status !== 'PAID').length - 3} more pending
                                        </p>
                                    )}
                                    {fees.filter(f => f.status !== 'PAID').length > 0 && (
                                        <a
                                            href="/student/fees"
                                            className="block w-full text-center px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-semibold hover:bg-orange-700 transition-colors mt-3"
                                        >
                                            View All Fees
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Help Card */}
                    <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-5 text-white shadow-md">
                        <h3 className="text-base font-bold mb-2">Need Help?</h3>
                        <p className="text-blue-100 text-sm mb-3">Contact support for restricted field changes or technical issues.</p>
                        <button className="px-4 py-2 bg-white text-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-50 transition-colors">
                            Contact Support
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
