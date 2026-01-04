import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQuery } from '@tanstack/react-query';
import { X, UploadCloud, File as FileIcon, Loader2, Trash2, Link as LinkIcon, Video as VideoIcon } from 'lucide-react';
import api from '@/lib/api';
import { useContext } from 'react';
import { ToastContext } from '@/contexts/ToastContext';

interface UploadResourceModalProps {
    isOpen: boolean;
    onClose: () => void;
    classId?: string;
    onSuccess: () => void;
}

interface FileWithFilePreview extends File {
    preview?: string;
}

type Tab = 'upload' | 'link';

export default function UploadResourceModal({ isOpen, onClose, classId: propClassId, onSuccess }: UploadResourceModalProps) {
    const [activeTab, setActiveTab] = useState<Tab>('upload');
    const [title, setTitle] = useState('');
    const [linkUrl, setLinkUrl] = useState(''); // For Link tab
    const [files, setFiles] = useState<FileWithFilePreview[]>([]);
    const [selectedClassId, setSelectedClassId] = useState(propClassId || '');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const toastContext = useContext(ToastContext);

    // Update selectedClassId if propClassId changes (e.g. modal reused)
    useEffect(() => {
        if (propClassId) {
            setSelectedClassId(propClassId);
        }
    }, [propClassId]);

    // Fetch teacher's classes if needed
    const { data: classes } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const res = await api.get('/classes/my-classes');
            return res.data.classes;
        },
        enabled: isOpen && !propClassId
    });

    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            const newFiles = acceptedFiles.map(file => Object.assign(file, {
                preview: URL.createObjectURL(file)
            }));
            setFiles(prev => [...prev, ...newFiles]);
            setError('');
        }
    }, []);

    const removeFile = (index: number) => {
        setFiles(prev => {
            const newFiles = [...prev];
            if (newFiles[index].preview) {
                URL.revokeObjectURL(newFiles[index].preview!);
            }
            newFiles.splice(index, 1);
            return newFiles;
        });
    };

    useEffect(() => {
        return () => files.forEach(file => {
            if (file.preview) URL.revokeObjectURL(file.preview);
        });
    }, [files]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        multiple: true,
        accept: {
            'image/*': [],
            'application/pdf': [],
            'video/*': [],
            'application/msword': [],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [],
            'application/vnd.ms-powerpoint': [],
            'application/vnd.openxmlformats-officedocument.presentationml.presentation': []
        }
    });

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            if (!selectedClassId) {
                throw new Error('Please select a class');
            }

            if (activeTab === 'upload') {
                if (files.length === 0) {
                    throw new Error('Please select at least one file');
                }

                const formData = new FormData();
                formData.append('title', title);
                formData.append('classId', selectedClassId);
                files.forEach(file => {
                    formData.append('files', file);
                });
                formData.append('type', 'file'); // Controller auto-detects video

                await api.post('/resources', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            } else {
                // Link Submission
                if (!linkUrl) {
                    throw new Error('Please enter a valid URL');
                }
                if (!title) {
                    throw new Error('Please enter a title for the link');
                }

                await api.post('/resources', {
                    title,
                    classId: selectedClassId,
                    url: linkUrl,
                    type: 'link'
                });
            }

            setTitle('');
            setLinkUrl('');
            setFiles([]);
            toastContext?.showToast('Resources uploaded successfully!', 'success');
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message || err.response?.data?.message || 'Failed to upload resource');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={onClose}></div>
                </div>

                <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-3xl sm:w-full relative z-50">
                    {/* Header */}
                    <div className="bg-white px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="text-xl font-semibold text-gray-800">Add Materials</h3>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b border-gray-100">
                        <button
                            className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${activeTab === 'upload' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                            onClick={() => setActiveTab('upload')}
                        >
                            <div className="flex items-center justify-center">
                                <UploadCloud className="w-4 h-4 mr-2" />
                                File Upload
                            </div>
                        </button>
                        <button
                            className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${activeTab === 'link' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                            onClick={() => setActiveTab('link')}
                        >
                            <div className="flex items-center justify-center">
                                <LinkIcon className="w-4 h-4 mr-2" />
                                Add Link
                            </div>
                        </button>
                    </div>

                    <div className="px-6 py-6 transition-all">
                        {error && (
                            <div className="mb-4 bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-sm flex items-center">
                                <span className="mr-2">⚠️</span> {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Class Selector - Show only if not fixed via props */}
                            {!propClassId && (
                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-2 uppercase tracking-wide">
                                        Select Class
                                    </label>
                                    <select
                                        value={selectedClassId}
                                        onChange={(e) => setSelectedClassId(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-gray-800 bg-gray-50"
                                        required
                                    >
                                        <option value="">Select a class...</option>
                                        {classes?.map((cls: any) => (
                                            <option key={cls._id} value={cls._id}>
                                                {cls.name} ({cls.organizationId?.name})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Common Title Input */}
                            <div>
                                <label className="block text-gray-700 text-sm font-medium mb-2">
                                    {activeTab === 'upload' ? 'Batch Title (Optional)' : 'Title / Description'}
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-gray-800 placeholder-gray-400"
                                    placeholder={activeTab === 'upload' ? "e.g. Week 1 Notes" : "e.g. Introduction to React Video"}
                                    required={activeTab === 'link'}
                                />
                            </div>

                            {activeTab === 'link' ? (
                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-2">
                                        URL
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <LinkIcon className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="url"
                                            value={linkUrl}
                                            onChange={(e) => setLinkUrl(e.target.value)}
                                            className="w-full pl-10 px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-gray-800 placeholder-gray-400"
                                            placeholder="https://youtube.com/..."
                                            required
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-2">
                                        Files (Images, Video, PDF)
                                    </label>
                                    <div
                                        {...getRootProps()}
                                        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${isDragActive
                                            ? 'border-indigo-500 bg-indigo-50'
                                            : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                                            }`}
                                    >
                                        <input {...getInputProps()} />
                                        <div className="flex flex-col items-center space-y-3">
                                            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full">
                                                <UploadCloud className="w-8 h-8" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-gray-800">
                                                    Click to upload or drag and drop
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    Video, Images, PDFs supported
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {files.length > 0 && (
                                        <div className="mt-4 space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                                Selected Files ({files.length})
                                            </p>
                                            {files.map((file, index) => (
                                                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 group hover:border-indigo-200 transition-all">
                                                    <div className="flex items-center min-w-0">
                                                        <div className="h-20 w-20 mr-4 flex-shrink-0 bg-white rounded-md border border-gray-200 overflow-hidden flex items-center justify-center relative bg-black">
                                                            {file.type.startsWith('image/') && file.preview ? (
                                                                <img
                                                                    src={file.preview}
                                                                    alt={file.name}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : file.type.startsWith('video/') && file.preview ? (
                                                                <video
                                                                    src={file.preview}
                                                                    className="h-full w-full object-cover"
                                                                    muted
                                                                />
                                                            ) : file.type === 'application/pdf' && file.preview ? (
                                                                <embed
                                                                    src={`${file.preview}#toolbar=0&navpanes=0&scrollbar=0`}
                                                                    type="application/pdf"
                                                                    className="h-full w-full object-cover pointer-events-none bg-white"
                                                                />
                                                            ) : (
                                                                <div className="text-indigo-500 bg-white h-full w-full flex items-center justify-center">
                                                                    <FileIcon className="w-8 h-8" />
                                                                </div>
                                                            )}
                                                            {file.type.startsWith('video/') && (
                                                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                                                    <VideoIcon className="w-6 h-6 text-white" />
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                                                                {file.name}
                                                            </p>
                                                            <p className="text-xs text-gray-500">
                                                                {(file.size / 1024 / 1024).toFixed(2)} MB
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(index)}
                                                        className="text-gray-400 hover:text-red-500 p-1.5 rounded-md hover:bg-red-50 transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="pt-2 flex space-x-3">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading || (activeTab === 'upload' && files.length === 0)}
                                    style={{ backgroundColor: '#4F46E5' }}
                                    className={`flex-1 flex items-center justify-center px-4 py-3 rounded-xl text-white font-medium hover:bg-indigo-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 shadow-lg shadow-indigo-200 ${(loading || (activeTab === 'upload' && files.length === 0)) ? 'opacity-50 cursor-not-allowed' : ''
                                        }`}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                            {activeTab === 'upload' ? 'Uploading...' : 'Saving...'}
                                        </>
                                    ) : (
                                        activeTab === 'upload'
                                            ? `Upload ${files.length > 0 ? files.length : ''} Item${files.length !== 1 ? 's' : ''}`
                                            : 'Add Link'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
