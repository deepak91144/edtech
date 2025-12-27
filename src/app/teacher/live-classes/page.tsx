'use client';

import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import ConferenceRoom from '@/components/live/ConferenceRoom';
import RecordingsModal from '@/components/live/RecordingsModal';

export default function TeacherLiveClasses() {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const { showToast, showConfirm } = useToast();

    // Modal & Form State
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [liveClassForm, setLiveClassForm] = useState({
        title: '',
        organizationId: '',
        classId: '',
        startTime: '',
        endTime: ''
    });

    // Active Meeting State
    // Active Meeting State
    const [activeLiveClass, setActiveLiveClass] = useState<any>(null);
    const [selectedClassForRecordings, setSelectedClassForRecordings] = useState<any>(null);

    // Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState('');

    // Fetch teacher's live classes
    const { data: liveClasses, isLoading } = useQuery({
        queryKey: ['teacher-live-classes'],
        queryFn: async () => {
            const response = await api.get('/live-classes/my-classes');
            return response.data.liveClasses;
        },
    });

    // Fetch organizations where teacher works
    const { data: organizations } = useQuery({
        queryKey: ['teacher-organizations'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            // Extract unique organizations from teacher's classes
            const classes = response.data.classes;
            const uniqueOrgs = Array.from(
                new Map(classes.map((cls: any) => [cls.organizationId._id, cls.organizationId])).values()
            );
            return uniqueOrgs;
        },
        enabled: isCreateModalOpen
    });

    // Fetch all teacher's classes
    const { data: allTeacherClasses } = useQuery({
        queryKey: ['teacher-all-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        },
        enabled: isCreateModalOpen
    });

    // Filter classes by selected organization
    const teacherClasses = allTeacherClasses?.filter((cls: any) =>
        cls.organizationId?._id === liveClassForm.organizationId
    ) || [];

    // Create live class mutation
    const createLiveClassMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await api.post('/live-classes', data);
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teacher-live-classes'] });
            setIsCreateModalOpen(false);
            setLiveClassForm({
                title: '',
                organizationId: '',
                classId: '',
                startTime: '',
                endTime: ''
            });
            showToast('Live class created successfully', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to create live class', 'error');
        }
    });

    // Delete live class mutation
    const deleteLiveClassMutation = useMutation({
        mutationFn: async (id: string) => {
            await api.delete(`/live-classes/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['teacher-live-classes'] });
            showToast('Live class deleted successfully', 'success');
        },
        onError: (error: any) => {
            showToast(error.response?.data?.message || 'Failed to delete live class', 'error');
        }
    });

    // Filter logic
    const filteredLiveClasses = useMemo(() => {
        console.log("liveClasses", liveClasses);
        if (!liveClasses) return [];

        return liveClasses.filter((cls: any) => {
            // Search filter
            const matchesSearch = searchTerm === '' ||
                cls.title.toLowerCase().includes(searchTerm.toLowerCase());

            // Date filter
            let matchesDate = true;
            if (dateFilter) {
                const classDate = new Date(cls.startTime).toDateString();
                const filterDate = new Date(dateFilter).toDateString();
                matchesDate = classDate === filterDate;
            }

            return matchesSearch && matchesDate;
        });
    }, [liveClasses, searchTerm, dateFilter]);

    // Handle Delete Click with Confirmation
    const handleDeleteClick = (liveClass: any) => {
        showConfirm({
            title: 'Delete Live Class',
            message: `Are you sure you want to delete "${liveClass.title}"? This action cannot be undone.`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: () => deleteLiveClassMutation.mutate(liveClass._id)
        });
    };

    // Helper to get local ISO string (YYYY-MM-DDThh:mm)
    const toLocalISOString = (date: Date) => {
        const offset = date.getTimezoneOffset() * 60000;
        const localDate = new Date(date.getTime() - offset);
        return localDate.toISOString().slice(0, 16);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!liveClassForm.organizationId) {
            showToast('Please select an organization', 'warning');
            return;
        }
        if (!liveClassForm.classId) {
            showToast('Please select a class', 'warning');
            return;
        }
        if (!liveClassForm.startTime) {
            showToast('Please select start date and time', 'warning');
            return;
        }
        if (!liveClassForm.endTime) {
            showToast('Please select end date and time', 'warning');
            return;
        }

        // Convert local time strings to UTC ISO strings for backend
        const payload = {
            ...liveClassForm,
            startTime: new Date(liveClassForm.startTime).toISOString(),
            endTime: new Date(liveClassForm.endTime).toISOString()
        };

        createLiveClassMutation.mutate(payload);
    };

    // Set default start and end times when modal opens
    useEffect(() => {
        if (isCreateModalOpen && !liveClassForm.startTime) {
            const now = new Date();
            const startT = new Date(now.getTime());
            const endT = new Date(now.getTime() + 30 * 60000); // 30 minutes later

            setLiveClassForm(prev => ({
                ...prev,
                startTime: toLocalISOString(startT),
                endTime: toLocalISOString(endT)
            }));
        }
    }, [isCreateModalOpen]);

    // Handle start time change and auto-calculate end time (30 minutes later)
    const handleStartTimeChange = (value: string) => {
        setLiveClassForm(prev => {
            const startDate = new Date(value);
            const endDate = new Date(startDate.getTime() + 30 * 60000); // Add 30 minutes

            return {
                ...prev,
                startTime: value,
                endTime: toLocalISOString(endDate)
            };
        });
    };

    const copyToClipboard = (link: string) => {
        const fullLink = `${window.location.origin}/live/${link}`;
        navigator.clipboard.writeText(fullLink);
        showToast('Link copied to clipboard', 'success');
    };

    return (
        <div>
            {/* Embedded Live Class Overlay */}
            {/* Embedded Live Class Overlay Removed */}

            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Live Classes</h1>
                    <p className="text-gray-600 mt-2">Create and manage live class sessions</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create Live Class
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-col md:flex-row gap-4 md:items-center">
                <div className="w-full md:w-80">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            placeholder="Search by class title..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        />
                    </div>
                </div>
                <div>
                    <input
                        type="date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    />
                </div>
                {(searchTerm || dateFilter) && (
                    <button
                        onClick={() => {
                            setSearchTerm('');
                            setDateFilter('');
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white"
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                </div>
            ) : !filteredLiveClasses || filteredLiveClasses.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {searchTerm || dateFilter ? 'No matching live classes found' : 'No live classes found'}
                    </h3>
                    <p className="text-gray-600 mb-6">
                        {searchTerm || dateFilter ? 'Try adjusting your search or filters.' : 'Create your first live class to get started.'}
                    </p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6 gap-6">
                        {filteredLiveClasses.map((liveClass: any) => (
                            <div key={liveClass._id} className="bg-gray-50 rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow hover:bg-white hover:border-green-200 group">
                                <div className="flex items-start justify-between mb-3">
                                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-green-700 transition-colors">{liveClass.title}</h3>
                                    <button
                                        onClick={() => handleDeleteClick(liveClass)}
                                        className="text-gray-400 hover:text-red-600 transition-colors"
                                        title="Delete"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>

                                <div className="mb-4">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white text-blue-800 border border-blue-200 shadow-sm">
                                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                        </svg>
                                        {liveClass.classId?.name}
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    <div className="text-sm text-gray-600 flex items-center gap-2">
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="font-medium">Start:</span> {new Date(liveClass.startTime).toLocaleString()}
                                    </div>
                                    <div className="text-sm text-gray-600 flex items-center gap-2">
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="font-medium">End:</span> {new Date(liveClass.endTime).toLocaleString()}
                                    </div>

                                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-200">
                                        <div className="relative flex-1">
                                            <input
                                                type="text"
                                                value={`${window.location.origin}/teacher/live-classes/${liveClass.liveLink}`}
                                                readOnly
                                                className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-600 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                            />
                                            <button
                                                onClick={() => copyToClipboard(liveClass.liveLink)}
                                                className="absolute right-1 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-green-600 transition-colors"
                                                title="Copy link"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => window.open(`/teacher/live-classes/${liveClass.liveLink}`, '_self')}
                                        className="block w-full text-center px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium shadow-sm hover:shadow-md mt-3"
                                    >
                                        <div className="flex items-center justify-center gap-2">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                            Start Class
                                        </div>

                                    </button>
                                    <button
                                        onClick={() => setSelectedClassForRecordings(liveClass)}
                                        className="block w-full text-center px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium shadow-sm mt-2"
                                    >
                                        <div className="flex items-center justify-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            View Recordings
                                        </div>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Create Live Class Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[40]">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Create Live Class</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="space-y-4">
                                {/* Title */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                    <input
                                        type="text"
                                        value={liveClassForm.title}
                                        onChange={(e) => setLiveClassForm({ ...liveClassForm, title: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        placeholder="e.g., Mathematics Lecture"
                                        required
                                    />
                                </div>

                                {/* Organization Dropdown */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Organization</label>
                                    <select
                                        value={liveClassForm.organizationId}
                                        onChange={(e) => setLiveClassForm({
                                            ...liveClassForm,
                                            organizationId: e.target.value,
                                            classId: '' // Reset class when organization changes
                                        })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        required
                                    >
                                        <option value="">Select an organization</option>
                                        {organizations?.map((org: any) => (
                                            <option key={org._id} value={org._id}>{org.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Class Dropdown (Dependent) */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Select Class</label>
                                    <select
                                        value={liveClassForm.classId}
                                        onChange={(e) => setLiveClassForm({ ...liveClassForm, classId: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        disabled={!liveClassForm.organizationId}
                                        required
                                    >
                                        <option value="">Select a class</option>
                                        {teacherClasses?.map((cls: any) => (
                                            <option key={cls._id} value={cls._id}>{cls.name}</option>
                                        ))}
                                    </select>
                                    {!liveClassForm.organizationId && (
                                        <p className="text-xs text-gray-500 mt-1 italic">Please select an organization first</p>
                                    )}
                                </div>

                                {/* Start Date and Time */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        value={liveClassForm.startTime}
                                        onChange={(e) => handleStartTimeChange(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        required
                                    />
                                </div>

                                {/* End Date and Time */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        value={liveClassForm.endTime}
                                        onChange={(e) => setLiveClassForm({ ...liveClassForm, endTime: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        required
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Auto-set to 30 minutes after start time</p>
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                    <div className="flex items-start">
                                        <svg className="w-5 h-5 text-blue-600 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div className="text-sm text-blue-800">
                                            <p className="font-medium">Auto-generated Link</p>
                                            <p className="text-xs mt-1">A unique live class link will be automatically generated when you create the class.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsCreateModalOpen(false);
                                        setLiveClassForm({ title: '', organizationId: '', classId: '', startTime: '', endTime: '' });
                                    }}
                                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createLiveClassMutation.isPending}
                                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                                >
                                    {createLiveClassMutation.isPending ? 'Creating...' : 'Create Live Class'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Recordings Modal */}
            {selectedClassForRecordings && (
                <RecordingsModal
                    isOpen={!!selectedClassForRecordings}
                    onClose={() => setSelectedClassForRecordings(null)}
                    liveClassId={selectedClassForRecordings._id}
                    liveClassTitle={selectedClassForRecordings.title}
                />
            )}
        </div>
    );
}
