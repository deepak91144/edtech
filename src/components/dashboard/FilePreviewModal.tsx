import { useState, useEffect } from 'react';
import { X, Maximize2, Minimize2, Download, ExternalLink, FileText, Image as ImageIcon, Video as VideoIcon } from 'lucide-react';

interface FilePreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    resource: {
        title: string;
        url: string;
        type: 'file' | 'video' | 'link';
    } | null;
}

export default function FilePreviewModal({ isOpen, onClose, resource }: FilePreviewModalProps) {
    const [isMaximized, setIsMaximized] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isOpen) {
            setLoading(true);
            // Reset maximize state on open
            setIsMaximized(false);
        }
    }, [isOpen, resource]);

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
    const ext = resource.url.split('.').pop()?.toLowerCase();

    // Determine content type for rendering
    const isImage = resource.type === 'file' && ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '');
    const isPdf = resource.type === 'file' && ['pdf'].includes(ext || '');
    const isVideo = resource.type === 'video' || (resource.type === 'file' && ['mp4', 'webm', 'ogg'].includes(ext || ''));
    const isOffice = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext || '');

    const renderContent = () => {
        if (resource.type === 'link') {
            return (
                <div className="flex flex-col items-center justify-center h-full bg-gray-50 p-8 text-center">
                    <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6 text-indigo-500">
                        <ExternalLink className="w-10 h-10" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">External Link</h3>
                    <p className="text-gray-500 max-w-md mb-8">
                        This resource is an external website. We can't display it directly here for security reasons.
                    </p>
                    <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                        Visit Website <ExternalLink className="w-4 h-4 ml-2" />
                    </a>
                </div>
            );
        }

        if (isImage) {
            return (
                <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <img
                        src={fileUrl}
                        alt={resource.title}
                        className="max-w-full max-h-full object-contain"
                        onLoad={() => setLoading(false)}
                    />
                </div>
            );
        }

        if (isVideo) {
            return (
                <div className="w-full h-full flex items-center justify-center bg-black">
                    <video
                        src={fileUrl}
                        controls
                        className="max-w-full max-h-full"
                        onLoadedData={() => setLoading(false)}
                        autoPlay
                    />
                </div>
            );
        }

        if (isPdf) {
            return (
                <iframe
                    src={`${fileUrl}#toolbar=0`}
                    className="w-full h-full bg-white"
                    title={resource.title}
                    onLoad={() => setLoading(false)}
                />
            );
        }

        // Fallback for Office docs or unknown types
        return (
            <div className="flex flex-col items-center justify-center h-full bg-gray-50 p-8 text-center">
                <div className="w-20 h-20 bg-orange-50 rounded-2xl flex items-center justify-center mb-6 text-orange-500">
                    <FileText className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Preview Not Available</h3>
                <p className="text-gray-500 max-w-md mb-8">
                    This file type ({ext?.toUpperCase()}) cannot be previewed directly in the browser.
                </p>
                <a
                    href={fileUrl}
                    download
                    className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-slate-900 text-white font-medium hover:bg-slate-800 transition-colors shadow-lg shadow-gray-200"
                >
                    Download File <Download className="w-4 h-4 ml-2" />
                </a>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] overflow-hidden">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
                onClick={onClose}
            />

            {/* Modal */}
            <div className={`absolute transition-all duration-300 ease-out shadow-2xl flex flex-col bg-white
                ${isMaximized
                    ? 'inset-0 rounded-none'
                    : 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[85vh] max-w-6xl rounded-2xl overflow-hidden'
                }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white z-10 shrink-0">
                    <div className="flex items-center min-w-0 pr-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mr-4 shrink-0 
                            ${isVideo ? 'bg-rose-50 text-rose-500' :
                                isPdf ? 'bg-orange-50 text-orange-500' :
                                    resource.type === 'link' ? 'bg-blue-50 text-blue-500' : 'bg-indigo-50 text-indigo-500'}`}
                        >
                            {isVideo ? <VideoIcon className="w-5 h-5" /> :
                                resource.type === 'link' ? <ExternalLink className="w-5 h-5" /> :
                                    isImage ? <ImageIcon className="w-5 h-5" /> :
                                        <FileText className="w-5 h-5" />}
                        </div>
                        <h2 className="text-lg font-bold text-gray-900 truncate" title={resource.title}>
                            {resource.title}
                        </h2>
                    </div>

                    <div className="flex items-center space-x-2">
                        {/* Download for all types except pure links */}
                        {resource.type !== 'link' && (
                            <a
                                href={fileUrl}
                                download
                                className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Download"
                            >
                                <Download className="w-5 h-5" />
                            </a>
                        )}

                        <button
                            onClick={() => setIsMaximized(!isMaximized)}
                            className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                            title={isMaximized ? "Minimize" : "Maximize"}
                        >
                            {isMaximized ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                        </button>

                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-2"
                            title="Close"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 relative bg-gray-50 overflow-hidden flex flex-col">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
}
