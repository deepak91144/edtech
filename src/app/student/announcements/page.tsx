'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

// Helper function to get role-based avatar colors
const getRoleColors = (role: string) => {
    switch (role) {
        case 'admin':
            return 'bg-gradient-to-br from-blue-400 to-blue-600';
        case 'org_admin':
            return 'bg-gradient-to-br from-purple-400 to-purple-600';
        case 'teacher':
        default:
            return 'bg-gradient-to-br from-green-400 to-green-600';
    }
};

// Helper function to get severity badge colors
const getSeverityColors = (severity: string) => {
    switch (severity) {
        case 'urgent':
            return 'bg-gradient-to-r from-red-50 to-red-100 text-red-700 border-red-200';
        case 'warning':
            return 'bg-gradient-to-r from-amber-50 to-amber-100 text-amber-700 border-amber-200';
        case 'info':
        default:
            return 'bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 border-blue-200';
    }
};

// Helper function to get severity icon
const getSeverityIcon = (severity: string) => {
    switch (severity) {
        case 'urgent':
            return (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            );
        case 'warning':
            return (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            );
        case 'info':
        default:
            return (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            );
    }
};

export default function StudentAnnouncements() {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    // Modal State
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);

    // Search and Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [filterOrganization, setFilterOrganization] = useState('');
    const [filterClass, setFilterClass] = useState('');
    const [filterSeverity, setFilterSeverity] = useState('');

    // Fetch Announcements
    const { data: announcements, isLoading } = useQuery({
        queryKey: ['student-announcements'],
        queryFn: async () => {
            const response = await api.get('/announcements/my-announcements');
            return response.data.announcements;
        },
    });

    // Mark all announcements as read when they load
    useEffect(() => {
        if (announcements && announcements.length > 0) {
            // Mark each announcement as read
            announcements.forEach(async (ann: any) => {
                try {
                    await api.post(`/announcements/${ann._id}/mark-read`);
                } catch (error) {
                    // Silently fail - not critical
                    console.error('Failed to mark announcement as read:', error);
                }
            });

            // Invalidate unread count to update badge
            queryClient.invalidateQueries({ queryKey: ['unread-announcements-count'] });
        }
    }, [announcements, queryClient]);

    // Helper function to check if announcement is unread
    const isUnread = (announcement: any) => {
        if (!announcement.readBy || !user?.id) return false;
        return !announcement.readBy.includes(user.id);
    };

    // Extract unique organizations and classes from announcements for filters
    const filterOrganizations = useMemo(() => {
        if (!announcements) return [];
        const orgMap = new Map();
        announcements.forEach((ann: any) => {
            if (ann.organizationId && typeof ann.organizationId === 'object') {
                orgMap.set(ann.organizationId._id, {
                    _id: ann.organizationId._id,
                    name: ann.organizationId.name
                });
            }
        });
        return Array.from(orgMap.values());
    }, [announcements]);

    const filterClasses = useMemo(() => {
        if (!announcements) return [];
        const classMap = new Map();
        announcements.forEach((ann: any) => {
            if (ann.targetClassIds && Array.isArray(ann.targetClassIds)) {
                ann.targetClassIds.forEach((cls: any) => {
                    if (typeof cls === 'object' && cls._id) {
                        classMap.set(cls._id, {
                            _id: cls._id,
                            name: cls.name
                        });
                    }
                });
            }
        });
        return Array.from(classMap.values());
    }, [announcements]);

    // Filtered announcements based on search and filters
    const filteredAnnouncements = useMemo(() => {
        if (!announcements) return [];

        return announcements.filter((ann: any) => {
            // Search filter
            const matchesSearch = !searchTerm ||
                ann.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ann.content?.toLowerCase().includes(searchTerm.toLowerCase());

            // Organization filter
            const matchesOrg = !filterOrganization ||
                (typeof ann.organizationId === 'object' && ann.organizationId._id === filterOrganization);

            // Severity filter
            const matchesSeverity = !filterSeverity || (ann.severity || 'info') === filterSeverity;

            // Class filter
            const matchesClass = !filterClass ||
                (ann.targetClassIds && ann.targetClassIds.some((cls: any) =>
                    typeof cls === 'object' ? cls._id === filterClass : cls === filterClass
                ));

            return matchesSearch && matchesOrg && matchesSeverity && matchesClass;
        });
    }, [announcements, searchTerm, filterOrganization, filterClass, filterSeverity]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading announcements...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[95%] mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Announcements</h1>
                <p className="text-gray-600 mt-2">Stay updated with the latest news from your teachers and school</p>
            </div>

            {/* Search and Filters */}
            <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    {/* Search */}
                    <div className="md:col-span-2">
                        <div className="relative">
                            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search announcements..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Organization Filter */}
                    <div className="relative">
                        <select
                            value={filterOrganization}
                            onChange={(e) => setFilterOrganization(e.target.value)}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none cursor-pointer text-gray-700 font-medium hover:border-gray-300"
                            style={{
                                backgroundImage: 'none'
                            }}
                        >
                            <option value="">All Organizations</option>
                            {filterOrganizations.map((org: any) => (
                                <option key={org._id} value={org._id}>
                                    {org.name}
                                </option>
                            ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>

                    {/* Class Filter */}
                    <div className="relative">
                        <select
                            value={filterClass}
                            onChange={(e) => setFilterClass(e.target.value)}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none cursor-pointer text-gray-700 font-medium hover:border-gray-300"
                            style={{
                                backgroundImage: 'none'
                            }}
                        >
                            <option value="">All Classes</option>
                            {filterClasses.map((cls: any) => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>

                    {/* Severity Filter */}
                    <div className="relative">
                        <select
                            value={filterSeverity}
                            onChange={(e) => setFilterSeverity(e.target.value)}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none cursor-pointer text-gray-700 font-medium hover:border-gray-300"
                            style={{
                                backgroundImage: 'none'
                            }}
                        >
                            <option value="">All Severities</option>
                            <option value="info">Info</option>
                            <option value="warning">Warning</option>
                            <option value="urgent">Urgent</option>
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Active Filters & Results Count */}
                {(searchTerm || filterOrganization || filterClass || filterSeverity) && (
                    <div className="mt-4 flex items-center justify-between pt-4 border-t border-gray-200">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                            <p className="text-sm font-medium text-gray-700">
                                {filteredAnnouncements.length} {filteredAnnouncements.length === 1 ? 'result' : 'results'}
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                setFilterOrganization('');
                                setFilterClass('');
                                setFilterSeverity('');
                            }}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-white hover:bg-blue-600 border-2 border-blue-600 rounded-lg transition-all"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Clear All
                        </button>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                {!announcements || announcements.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No announcements found</h3>
                        <p className="text-gray-600 mb-6">Check back later for updates from your teachers and school.</p>
                    </div>
                ) : filteredAnnouncements.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No matching announcements</h3>
                        <p className="text-gray-600 mb-6">Try adjusting your search or filters.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {filteredAnnouncements.map((ann: any) => (
                            <div
                                key={ann._id}
                                onClick={() => setSelectedAnnouncement(ann)}
                                className={`group relative rounded-xl border-2 hover:shadow-xl hover:scale-105 transition-all duration-300 p-5 flex flex-col gap-3 cursor-pointer ${isUnread(ann)
                                        ? 'bg-gradient-to-br from-blue-50 via-white to-blue-100/50 border-blue-400 shadow-lg shadow-blue-100/50 hover:border-blue-600'
                                        : 'bg-gradient-to-br from-white via-white to-blue-50/30 border-gray-200 hover:border-blue-500'
                                    }`}
                            >
                                {/* Unread Badge */}
                                {isUnread(ann) && (
                                    <div className="absolute -top-2 -right-2 z-20">
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-600 text-white shadow-lg animate-pulse">
                                            NEW
                                        </span>
                                    </div>
                                )}

                                {/* Decorative corner accent */}
                                <div className={`absolute top-0 right-0 w-16 h-16 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${isUnread(ann) ? 'bg-blue-600/10' : 'bg-blue-500/10'
                                    }`}></div>

                                {/* Title, Severity and Date */}
                                <div className="relative z-10">
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <h3 className="font-bold text-gray-900 text-base line-clamp-2 group-hover:text-blue-700 transition-colors flex-1">
                                            {ann.title}
                                        </h3>
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border shadow-sm flex-shrink-0 ${getSeverityColors(ann.severity || 'info')}`}>
                                            {getSeverityIcon(ann.severity || 'info')}
                                            {(ann.severity || 'info').charAt(0).toUpperCase() + (ann.severity || 'info').slice(1)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        {new Date(ann.createdAt).toLocaleDateString('en-US', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric'
                                        })}
                                    </div>
                                </div>

                                {/* Description */}
                                <p className="text-sm text-gray-600 line-clamp-3 flex-1 leading-relaxed">
                                    {ann.content}
                                </p>

                                {/* Tags Section */}
                                <div className="space-y-3">
                                    {/* Organization */}
                                    {ann.organizationId && (
                                        <div>
                                            <p className="text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1">
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                </svg>
                                                Organization
                                            </p>
                                            <span className="inline-block px-3 py-1.5 bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 shadow-sm">
                                                {typeof ann.organizationId === 'object' ? ann.organizationId.name : ann.organizationId}
                                            </span>
                                        </div>
                                    )}

                                    {/* Classes */}
                                    {ann.targetClassIds && ann.targetClassIds.length > 0 && (
                                        <div>
                                            <p className="text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1">
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                                </svg>
                                                Classes
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {ann.targetClassIds.slice(0, 2).map((cls: any) => (
                                                    <span
                                                        key={typeof cls === 'object' ? cls._id : cls}
                                                        className="inline-block px-3 py-1.5 bg-gradient-to-r from-green-50 to-green-100 text-green-700 text-xs font-semibold rounded-lg border border-green-200 shadow-sm"
                                                    >
                                                        {typeof cls === 'object' ? cls.name : cls}
                                                    </span>
                                                ))}
                                                {ann.targetClassIds.length > 2 && (
                                                    <span className="inline-block px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg border border-gray-200">
                                                        +{ann.targetClassIds.length - 2}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Author */}
                                <div className="pt-4 border-t border-gray-200 group-hover:border-blue-200 transition-colors">
                                    <div className="flex items-center gap-2.5">
                                        <div className={`w-8 h-8 ${getRoleColors(ann.authorId?.role || 'teacher')} rounded-full flex items-center justify-center flex-shrink-0 shadow-md`}>
                                            <span className="text-white font-bold text-xs">
                                                {ann.authorId?.name?.charAt(0).toUpperCase() || 'A'}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-gray-900 truncate">{ann.authorId?.name || 'Unknown'}</p>
                                            <p className="text-xs text-gray-500 capitalize">{ann.authorId?.role || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* View Announcement Modal */}
            {selectedAnnouncement && (
                <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
                        {/* Close Button - Top Right */}
                        <button
                            onClick={() => setSelectedAnnouncement(null)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors z-10"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>

                        {/* Header */}
                        <div className="mb-6 pr-8">
                            <div className="flex items-start gap-3 mb-3">
                                <h2 className="text-2xl font-bold text-gray-900 flex-1">{selectedAnnouncement.title}</h2>
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-lg border shadow-sm ${getSeverityColors(selectedAnnouncement.severity || 'info')}`}>
                                    {getSeverityIcon(selectedAnnouncement.severity || 'info')}
                                    {(selectedAnnouncement.severity || 'info').charAt(0).toUpperCase() + (selectedAnnouncement.severity || 'info').slice(1)}
                                </span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                                <div className="flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    {new Date(selectedAnnouncement.createdAt).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="mb-6">
                            <h3 className="text-sm font-semibold text-gray-700 mb-2">Description</h3>
                            <p className="text-gray-600 whitespace-pre-wrap leading-relaxed">
                                {selectedAnnouncement.content}
                            </p>
                        </div>

                        {/* Organization */}
                        {selectedAnnouncement.organizationId && (
                            <div className="mb-6">
                                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                    Organization
                                </h3>
                                <span className="inline-block px-4 py-2 bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 text-sm font-semibold rounded-lg border border-blue-200">
                                    {typeof selectedAnnouncement.organizationId === 'object'
                                        ? selectedAnnouncement.organizationId.name
                                        : selectedAnnouncement.organizationId}
                                </span>
                            </div>
                        )}

                        {/* Classes */}
                        {selectedAnnouncement.targetClassIds && selectedAnnouncement.targetClassIds.length > 0 && (
                            <div className="mb-6">
                                <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                    </svg>
                                    Classes ({selectedAnnouncement.targetClassIds.length})
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {selectedAnnouncement.targetClassIds.map((cls: any) => (
                                        <span
                                            key={typeof cls === 'object' ? cls._id : cls}
                                            className="inline-block px-4 py-2 bg-gradient-to-r from-green-50 to-green-100 text-green-700 text-sm font-semibold rounded-lg border border-green-200"
                                        >
                                            {typeof cls === 'object' ? cls.name : cls}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Author */}
                        <div className="pt-6 border-t border-gray-200">
                            <h3 className="text-sm font-semibold text-gray-700 mb-3">Posted By</h3>
                            <div className="flex items-center gap-3">
                                <div className={`w-12 h-12 ${getRoleColors(selectedAnnouncement.authorId?.role || 'teacher')} rounded-full flex items-center justify-center shadow-md`}>
                                    <span className="text-white font-bold text-lg">
                                        {selectedAnnouncement.authorId?.name?.charAt(0).toUpperCase() || 'A'}
                                    </span>
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900">{selectedAnnouncement.authorId?.name || 'Unknown'}</p>
                                    <p className="text-sm text-gray-500 capitalize">{selectedAnnouncement.authorId?.role || 'N/A'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Close Button */}
                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={() => setSelectedAnnouncement(null)}
                                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
