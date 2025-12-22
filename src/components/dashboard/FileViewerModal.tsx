'use client';

import { useState, useEffect } from 'react';
import { X, Maximize2, Minimize2, Download, ExternalLink } from 'lucide-react';
import FileRenderer from './FileRenderer';

interface FileViewerModalProps {
    isOpen: boolean;
    onClose: () => void;
    resource: {
        _id: string;
        title: string;
        type: 'file' | 'link' | 'video';
        url: string;
        createdAt: string;
    } | null;
}

export default function FileViewerModal({ isOpen, onClose, resource }: FileViewerModalProps) {
    const [isMaximized, setIsMaximized] = useState(false);

    // Handle ESC key to close modal
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            // Prevent body scroll when modal is open
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    // Reset maximized state when modal closes
    useEffect(() => {
        if (!isOpen) {
            setIsMaximized(false);
        }
    }, [isOpen]);

    if (!isOpen || !resource) return null;

    const getFileUrl = (url: string) => {
        if (!url) return '';
        if (url.startsWith('http')) return url;

        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        if (baseUrl.endsWith('/api')) {
            baseUrl = baseUrl.slice(0, -4);
        }

        return `${baseUrl}${url}`;
    };

    const fileUrl = getFileUrl(resource.url);

    // Modal size classes based on maximized state
    const modalSizeClass = isMaximized
        ? 'w-[95vw] h-[95vh]'
        : 'w-[85vw] h-[85vh] max-w-6xl';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className={`bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${modalSizeClass}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-purple-50">
                    <div className="flex-1 min-w-0 mr-4">
                        <h2 className="text-xl font-bold text-gray-900 truncate" title={resource.title}>
                            {resource.title}
                        </h2>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {new Date(resource.createdAt).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                        {/* Download Button */}
                        {resource.type !== 'link' && (
                            <a
                                href={fileUrl}
                                download
                                className="p-2 rounded-lg hover:bg-white/80 transition-colors group"
                                title="Download"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <Download className="w-5 h-5 text-gray-600 group-hover:text-indigo-600" />
                            </a>
                        )}

                        {/* Open in New Tab */}
                        <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg hover:bg-white/80 transition-colors group"
                            title="Open in New Tab"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <ExternalLink className="w-5 h-5 text-gray-600 group-hover:text-indigo-600" />
                        </a>

                        {/* Maximize/Minimize Button */}
                        <button
                            onClick={() => setIsMaximized(!isMaximized)}
                            className="p-2 rounded-lg hover:bg-white/80 transition-colors group"
                            title={isMaximized ? 'Minimize' : 'Maximize'}
                        >
                            {isMaximized ? (
                                <Minimize2 className="w-5 h-5 text-gray-600 group-hover:text-indigo-600" />
                            ) : (
                                <Maximize2 className="w-5 h-5 text-gray-600 group-hover:text-indigo-600" />
                            )}
                        </button>

                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-red-50 transition-colors group"
                            title="Close (ESC)"
                        >
                            <X className="w-5 h-5 text-gray-600 group-hover:text-red-600" />
                        </button>
                    </div>
                </div>

                {/* Modal Body - File Renderer */}
                <div className="flex-1 overflow-hidden bg-gray-50">
                    <FileRenderer
                        url={fileUrl}
                        title={resource.title}
                        type={resource.type}
                        className="h-full"
                    />
                </div>
            </div>
        </div>
    );
}
