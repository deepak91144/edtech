'use client';

import { useState } from 'react';
import { FileText, ExternalLink, AlertCircle, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

interface FileRendererProps {
    url: string;
    title: string;
    type: 'file' | 'link' | 'video';
    className?: string;
}

export default function FileRenderer({ url, title, type, className = '' }: FileRendererProps) {
    const [imageZoom, setImageZoom] = useState(100);
    const [imageRotation, setImageRotation] = useState(0);
    const [error, setError] = useState(false);

    // Get file extension
    const getFileExtension = (url: string): string => {
        return url.split('.').pop()?.toLowerCase() || '';
    };

    const ext = getFileExtension(url);

    // Reset zoom and rotation
    const resetImageControls = () => {
        setImageZoom(100);
        setImageRotation(0);
    };

    // Render based on file type
    const renderContent = () => {
        // Handle links
        if (type === 'link') {
            return (
                <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-blue-50 to-indigo-50 p-8">
                    <ExternalLink className="w-16 h-16 text-blue-500 mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
                    <p className="text-gray-600 mb-6 text-center max-w-md">
                        This is an external link. Click the button below to open it in a new tab.
                    </p>
                    <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                        <ExternalLink className="w-5 h-5 mr-2" />
                        Open Link
                    </a>
                </div>
            );
        }

        // Handle videos
        if (type === 'video' || ['mp4', 'webm', 'ogg', 'mov'].includes(ext)) {
            return (
                <div className="flex items-center justify-center h-full bg-black">
                    <video
                        controls
                        autoPlay
                        className="max-w-full max-h-full"
                        onError={() => setError(true)}
                    >
                        <source src={url} type={`video/${ext === 'mov' ? 'mp4' : ext}`} />
                        Your browser does not support the video tag.
                    </video>
                </div>
            );
        }

        // Handle images
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
            return (
                <div className="flex flex-col h-full">
                    {/* Image Controls */}
                    <div className="flex items-center justify-center gap-2 p-3 bg-gray-100 border-b border-gray-200">
                        <button
                            onClick={() => setImageZoom(Math.max(50, imageZoom - 25))}
                            disabled={imageZoom <= 50}
                            className="p-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="Zoom Out"
                        >
                            <ZoomOut className="w-5 h-5 text-gray-700" />
                        </button>
                        <span className="text-sm font-medium text-gray-700 min-w-[60px] text-center">
                            {imageZoom}%
                        </span>
                        <button
                            onClick={() => setImageZoom(Math.min(200, imageZoom + 25))}
                            disabled={imageZoom >= 200}
                            className="p-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="Zoom In"
                        >
                            <ZoomIn className="w-5 h-5 text-gray-700" />
                        </button>
                        <div className="w-px h-6 bg-gray-300 mx-2" />
                        <button
                            onClick={() => setImageRotation((imageRotation + 90) % 360)}
                            className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
                            title="Rotate"
                        >
                            <RotateCw className="w-5 h-5 text-gray-700" />
                        </button>
                        <button
                            onClick={resetImageControls}
                            className="px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                            Reset
                        </button>
                    </div>

                    {/* Image Display */}
                    <div className="flex-1 overflow-auto bg-gray-50 flex items-center justify-center p-4">
                        <img
                            src={url}
                            alt={title}
                            className="transition-transform duration-300"
                            style={{
                                transform: `scale(${imageZoom / 100}) rotate(${imageRotation}deg)`,
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain'
                            }}
                            onError={() => setError(true)}
                        />
                    </div>
                </div>
            );
        }

        // Handle PDFs
        if (ext === 'pdf') {
            return (
                <iframe
                    src={url}
                    className="w-full h-full border-0"
                    title={title}
                    onError={() => setError(true)}
                />
            );
        }

        // Handle Office documents (DOCX, PPTX, XLSX, etc.)
        if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext)) {
            // Check if URL is publicly accessible
            const isLocalhost = url.includes('localhost') || url.includes('127.0.0.1');

            if (isLocalhost) {
                // For localhost URLs, provide download/open options
                return (
                    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-orange-50 to-amber-50 p-8">
                        <FileText className="w-16 h-16 text-orange-500 mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">Office Document</h3>
                        <p className="text-gray-600 mb-2 text-center max-w-md">
                            {title}
                        </p>
                        <p className="text-gray-500 text-sm mb-6 text-center max-w-md">
                            Office documents cannot be previewed directly in the browser.
                            Please download the file or open it in a new tab to view it.
                        </p>
                        <div className="flex gap-3">
                            <a
                                href={url}
                                download
                                className="inline-flex items-center px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
                            >
                                Download File
                            </a>
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                            >
                                <ExternalLink className="w-5 h-5 mr-2" />
                                Open in New Tab
                            </a>
                        </div>
                    </div>
                );
            } else {
                // For public URLs, try Microsoft Office Online viewer
                const viewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
                return (
                    <iframe
                        src={viewerUrl}
                        className="w-full h-full border-0"
                        title={title}
                        onError={() => setError(true)}
                    />
                );
            }
        }

        // Fallback for unsupported file types
        return (
            <div className="flex flex-col items-center justify-center h-full bg-gray-50 p-8">
                <FileText className="w-16 h-16 text-gray-400 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Preview Not Available</h3>
                <p className="text-gray-600 mb-6 text-center max-w-md">
                    This file type (.{ext}) cannot be previewed in the browser. Please download the file to view it.
                </p>
                <a
                    href={url}
                    download
                    className="inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                >
                    Download File
                </a>
            </div>
        );
    };

    // Error state
    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-red-50 p-8">
                <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Failed to Load File</h3>
                <p className="text-gray-600 mb-6 text-center max-w-md">
                    There was an error loading this file. Please try downloading it instead.
                </p>
                <a
                    href={url}
                    download
                    className="inline-flex items-center px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                >
                    Download File
                </a>
            </div>
        );
    }

    return (
        <div className={`w-full h-full ${className}`}>
            {renderContent()}
        </div>
    );
}
