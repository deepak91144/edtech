'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Modal from '@/components/Modal';
import { Play, Calendar, Clock, FileVideo } from 'lucide-react';

interface RecordingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    liveClassId: string;
    liveClassTitle: string;
}

export default function RecordingsModal({ isOpen, onClose, liveClassId, liveClassTitle }: RecordingsModalProps) {
    const { data: recordings, isLoading, error } = useQuery({
        queryKey: ['recordings', liveClassId],
        queryFn: async () => {
            if (!liveClassId) return [];
            const response = await api.get(`/live-classes/${liveClassId}/recordings`);
            return response.data.recordings;
        },
        enabled: isOpen && !!liveClassId,
    });

    const formatDuration = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) return `${h}h ${m}m ${s}s`;
        return `${m}m ${s}s`;
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString();
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Recordings: ${liveClassTitle}`}
            maxWidth="max-w-2xl"
        >
            <div className="min-h-[200px]">
                {isLoading ? (
                    <div className="flex justify-center items-center h-40">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                    </div>
                ) : error ? (
                    <div className="text-center py-8 text-red-500 bg-red-50 rounded-lg border border-red-100">
                        <p>Failed to load recordings.</p>
                        <p className="text-sm mt-1 opacity-75">Please try again later.</p>
                    </div>
                ) : !recordings || recordings.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-100">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <FileVideo className="w-6 h-6 text-gray-400" />
                        </div>
                        <h3 className="text-gray-900 font-medium">No recordings found</h3>
                        <p className="text-gray-500 text-sm mt-1">Recordings usually appear a few minutes after the class ends.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recordings.map((rec: any) => (
                            <div key={rec.id} className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow group">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-100 transition-colors">
                                        <Play className="w-5 h-5 text-indigo-600 fill-current ml-0.5" />
                                    </div>
                                    <div>
                                        <h4 className="font-medium text-gray-900 flex items-center gap-2">
                                            Session Recording
                                            {rec.status !== 'completed' && (
                                                <span className="text-[10px] px-1.5 py-0.5 bg-yellow-100 text-yellow-800 rounded uppercase tracking-wider font-bold">
                                                    processing
                                                </span>
                                            )}
                                        </h4>
                                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                                            <div className="flex items-center gap-1.5">
                                                <Calendar className="w-3.5 h-3.5" />
                                                <span>{formatDate(rec.created_at)}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Clock className="w-3.5 h-3.5" />
                                                <span>{formatDuration(rec.duration)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {(() => {
                                        // Try to find the location in root or assets
                                        const location = rec.location || rec.recording_assets?.[0]?.location;

                                        if (location) {
                                            return (
                                                <a
                                                    href={location}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition flex items-center gap-2 shadow-sm"
                                                >
                                                    <Play className="w-4 h-4 fill-current" />
                                                    Watch
                                                </a>
                                            );
                                        } else if (rec.status === 'completed' || rec.status === 'failed') {
                                            // Show error reason if available
                                            return (
                                                <div className="flex flex-col items-end gap-1">
                                                    <button
                                                        disabled
                                                        className="px-4 py-2 bg-red-100 text-red-600 text-sm font-medium rounded-lg cursor-not-allowed flex items-center gap-2 shadow-sm border border-red-200"
                                                        title={`Status: ${rec.status}. Assets: ${rec.recording_assets?.length || 0}. This usually happens if the recording bot couldn't join or storage failed.`}
                                                    >
                                                        <FileVideo className="w-4 h-4" />
                                                        {rec.status === 'completed' ? 'Unavailable' : 'Failed'}
                                                    </button>
                                                    <span className="text-[10px] text-gray-400">Assets: {rec.recording_assets?.length || 0}</span>
                                                </div>
                                            );
                                        } else {
                                            // Still processing
                                            return (
                                                <div className="flex flex-col items-end gap-1">
                                                    <button
                                                        disabled
                                                        className="px-4 py-2 bg-gray-100 text-gray-500 text-sm font-medium rounded-lg cursor-not-allowed flex items-center gap-2 shadow-sm border border-gray-200"
                                                    >
                                                        <Clock className="w-4 h-4" />
                                                        Processing...
                                                    </button>
                                                    <span className="text-[10px] text-blue-500 font-medium">Status: {rec.status}</span>
                                                </div>
                                            );
                                        }
                                    })()}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    );
}
