'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import ConferenceRoom from '@/components/live/ConferenceRoom';
import RecordingsModal from '@/components/live/RecordingsModal';

export default function StudentLiveClasses() {
    const { user } = useAuthStore();

    // Active Meeting State
    const [activeLiveClass, setActiveLiveClass] = useState<any>(null);
    const [selectedClassForRecordings, setSelectedClassForRecordings] = useState<any>(null);

    // Fetch student's live classes
    const { data: liveClasses, isLoading } = useQuery({
        queryKey: ['student-live-classes'],
        queryFn: async () => {
            const response = await api.get('/live-classes/student-classes');
            return response.data.liveClasses;
        },
    });

    // Search and Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDate, setFilterDate] = useState('');

    // Filtered live classes
    const filteredLiveClasses = useMemo(() => {
        if (!liveClasses) return [];
        return liveClasses.filter((lc: any) => {
            const matchesSearch = !searchTerm ||
                lc.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                lc.teacherId?.name?.toLowerCase().includes(searchTerm.toLowerCase());

            // Date filtering: Compare filterDate with the date part of lc.startTime
            let matchesDate = true;
            if (filterDate) {
                const classDate = new Date(lc.startTime).toISOString().split('T')[0];
                matchesDate = classDate === filterDate;
            }

            return matchesSearch && matchesDate;
        });
    }, [liveClasses, searchTerm, filterDate]);

    return (
        <div className="max-w-[95%] mx-auto pb-20 space-y-8">
            {/* Embedded Live Class Overlay */}
            {/* Embedded Live Class Overlay Removed - Redirecting to new route */}

            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Live Classes</h1>
                <p className="text-gray-600 mt-2">Join active live class sessions</p>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : !liveClasses || liveClasses.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No live classes available</h3>
                    <p className="text-gray-600">Your teachers haven't created any live classes yet.</p>
                </div>
            ) : (
                <>
                    {/* Search and Filters */}
                    <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Search */}
                            <div className="relative">
                                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search by title or teacher..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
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

                            {/* Date Filter */}
                            <div className="relative">
                                <input
                                    type="date"
                                    value={filterDate}
                                    onChange={(e) => setFilterDate(e.target.value)}
                                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all cursor-pointer text-gray-700 font-medium hover:border-gray-300"
                                />
                            </div>
                        </div>

                        {/* Active Filters Count */}
                        {(searchTerm || filterDate) && (
                            <div className="mt-4 flex items-center justify-between pt-4 border-t border-gray-200">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                                    <p className="text-sm font-medium text-gray-700">
                                        {filteredLiveClasses.length} {filteredLiveClasses.length === 1 ? 'result' : 'results'}
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setSearchTerm('');
                                        setFilterDate('');
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-white hover:bg-indigo-600 border-2 border-indigo-600 rounded-lg transition-all"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                    Clear All
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        {filteredLiveClasses.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">No matching live classes</h3>
                                <p className="text-gray-600">Try adjusting your search or filters.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                                {filteredLiveClasses.map((liveClass: any) => (
                                    <div key={liveClass._id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                                        <div className="mb-4">
                                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{liveClass.title}</h3>
                                            <div className="flex flex-col gap-2">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200 w-fit">
                                                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                    </svg>
                                                    {liveClass.classId?.name}
                                                </span>
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200 w-fit">
                                                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                    </svg>
                                                    {liveClass.teacherId?.name}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <div className="text-sm text-gray-600 space-y-1">
                                                <div>
                                                    <span className="font-medium">Start:</span> {new Date(liveClass.startTime).toLocaleDateString('en-US', {
                                                        weekday: 'short',
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </div>
                                                <div>
                                                    <span className="font-medium">End:</span> {new Date(liveClass.endTime).toLocaleDateString('en-US', {
                                                        weekday: 'short',
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </div>
                                            </div>

                                            {new Date() < new Date(liveClass.startTime) ? (
                                                <button
                                                    disabled
                                                    className="block w-full text-center px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed font-medium"
                                                >
                                                    <div className="flex items-center justify-center gap-2">
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        Class hasn't started
                                                    </div>
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => window.open(`/teacher/live-classes/${liveClass.liveLink}`, '_self')}
                                                    className="block w-full text-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
                                                >
                                                    <div className="flex items-center justify-center gap-2">
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        Join Live Class
                                                    </div>
                                                </button>
                                            )}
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
                        )}
                    </div>
                </>
            )
            }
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
