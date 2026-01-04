'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Filter, FileText, Image as ImageIcon, Video as VideoIcon, Link as LinkIcon, File as FileGeneric, MoreVertical, Trash2, Download } from 'lucide-react';
import FileViewerModal from '@/components/dashboard/FileViewerModal';
import UploadResourceModal from '@/components/dashboard/UploadResourceModal';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';

interface Resource {
    _id: string;
    title: string;
    type: 'file' | 'link' | 'video';
    url: string;
    createdAt: string;
    classId?: { _id: string; name: string };
    organizationId?: { _id: string; name: string };
}

const TABS = [
    { id: 'all', label: 'All Resources' },
    { id: 'image', label: 'Images', icon: ImageIcon },
    { id: 'doc', label: 'Documents', icon: FileText },
    { id: 'video', label: 'Videos', icon: VideoIcon },
    { id: 'link', label: 'Links', icon: LinkIcon },
];

export default function TeacherLibraryPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('all');
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [selectedOrganization, setSelectedOrganization] = useState<string>('all');
    const [selectedClass, setSelectedClass] = useState<string>('all');
    const queryClient = useQueryClient();

    const { data: resources, isLoading, error } = useQuery<Resource[]>({
        queryKey: ['teacher-resources'],
        queryFn: async () => {
            const res = await api.get('/resources/teacher');
            return res.data;
        }
    });

    // Fetch teacher's classes to populate filters
    const { data: classesData } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const res = await api.get('/classes/my-classes');
            return res.data.classes;
        }
    });

    const getFileUrl = (url: string) => {
        if (!url) return '';
        if (url.startsWith('http')) return url;

        // Logic to strip /api from base URL if present, because static files are at root /uploads
        let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        if (baseUrl.endsWith('/api')) {
            baseUrl = baseUrl.slice(0, -4);
        }

        return `${baseUrl}${url}`;
    };

    const getFileIcon = (type: string, url: string) => {
        if (type === 'link') return <LinkIcon className="w-8 h-8 text-blue-500" />;
        if (type === 'video') return <VideoIcon className="w-8 h-8 text-red-500" />;

        // Check extension for files
        const ext = url.split('.').pop()?.toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) return <ImageIcon className="w-8 h-8 text-purple-500" />;
        if (['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext || '')) return <FileText className="w-8 h-8 text-orange-500" />;

        return <FileGeneric className="w-8 h-8 text-gray-500" />;
    };

    const isResourceType = (resource: Resource, tab: string) => {
        if (tab === 'all') return true;

        if (tab === 'link') return resource.type === 'link';
        if (tab === 'video') return resource.type === 'video';

        const ext = resource.url.split('.').pop()?.toLowerCase() || '';

        if (tab === 'image') return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
        if (tab === 'doc') return ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext);

        return false;
    };

    // Extract unique organizations from teacher's classes
    const organizations = classesData?.reduce((acc: any[], cls: any) => {
        if (cls.organizationId && !acc.find(org => org._id === cls.organizationId._id)) {
            acc.push(cls.organizationId);
        }
        return acc;
    }, []) || [];

    // Filter classes based on selected organization
    const availableClasses = selectedOrganization === 'all'
        ? classesData || []
        : classesData?.filter((cls: any) => cls.organizationId?._id === selectedOrganization) || [];

    const filteredResources = resources?.filter(resource => {
        const matchesSearch = resource.title.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesTab = isResourceType(resource, activeTab);
        const matchesOrganization = selectedOrganization === 'all' || resource.organizationId?._id === selectedOrganization;
        const matchesClass = selectedClass === 'all' || resource.classId?._id === selectedClass;
        return matchesSearch && matchesTab && matchesOrganization && matchesClass;
    });

    const handleViewResource = (resource: Resource) => {
        setSelectedResource(resource);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedResource(null);
    };

    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Resource Library</h1>
                    <p className="text-gray-500 mt-1">Manage all your class materials in one place</p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setIsUploadModalOpen(true)}
                        className="inline-flex items-center px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Resource
                    </button>

                    {/* Search Bar */}
                    <div className="relative w-full md:w-96">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl leading-5 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:placeholder-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm shadow-sm transition-all"
                            placeholder="Search resources..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Filters & Tabs Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
                {/* Filters */}
                <div className="flex flex-wrap gap-4 mb-6">
                    {/* Organization Filter */}
                    <div className="w-full md:w-64">
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wide">
                            Organization
                        </label>
                        <select
                            value={selectedOrganization}
                            onChange={(e) => {
                                setSelectedOrganization(e.target.value);
                                // Reset class filter if selected class doesn't belong to new organization
                                if (e.target.value !== 'all') {
                                    const classStillValid = availableClasses.some((cls: any) => cls._id === selectedClass);
                                    if (!classStillValid) {
                                        setSelectedClass('all');
                                    }
                                }
                            }}
                            className="block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm transition-all hover:bg-white hover:border-gray-300"
                        >
                            <option value="all">All Organizations</option>
                            {organizations.map((org: any) => (
                                <option key={org._id} value={org._id}>
                                    {org.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Class Filter */}
                    <div className="w-full md:w-64">
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wide">
                            Class
                        </label>
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="block w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm transition-all hover:bg-white hover:border-gray-300"
                        >
                            <option value="all">All Classes</option>
                            {availableClasses.map((cls: any) => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Clear Filters Button */}
                    {(selectedOrganization !== 'all' || selectedClass !== 'all' || activeTab !== 'all' || searchQuery !== '') && (
                        <div className="flex items-end">
                            <button
                                onClick={() => {
                                    setSelectedOrganization('all');
                                    setSelectedClass('all');
                                    setActiveTab('all');
                                    setSearchQuery('');
                                }}
                                className="px-4 py-2.5 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors border border-red-100 flex items-center gap-2"
                            >
                                <Trash2 className="w-4 h-4" />
                                Clear Filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex overflow-x-auto gap-2 no-scrollbar pb-1">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                                    : 'bg-gray-50 text-gray-600 border border-transparent hover:bg-gray-100'
                                    }`}
                            >
                                {Icon && <Icon className="w-4 h-4 mr-2" />}
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex justify-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                </div>
            ) : error ? (
                <div className="text-center py-20 bg-red-50 rounded-2xl">
                    <p className="text-red-500 font-medium">Failed to load resources. Please try again.</p>
                </div>
            ) : filteredResources?.length === 0 ? (
                <div className="text-center py-20 bg-gray-50 rounded-2xl border border-gray-100 border-dashed">
                    <div className="mx-auto h-16 w-16 text-gray-300 mb-4">
                        <Filter className="w-full h-full" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">No resources found</h3>
                    <p className="text-gray-500">Try adjusting your search or filters.</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6">
                        {filteredResources?.map((resource) => (
                            <div key={resource._id} className="group relative bg-white hover:bg-gradient-to-b hover:from-white hover:to-indigo-50/50 rounded-2xl border border-gray-200 hover:border-indigo-400 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden">
                                {/* Card Header / Preview - Increased Height */}
                                <div className="relative h-40 w-full bg-gray-50 flex items-center justify-center overflow-hidden">
                                    {/* Type Badge - Small & Floating */}
                                    <div className="absolute top-2 right-2 z-10">
                                        <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full shadow-sm backdrop-blur-md border border-white/40 transition-transform group-hover:scale-110 duration-300 ${resource.type === 'video' ? 'bg-rose-500/90 text-white' :
                                            resource.type === 'link' ? 'bg-blue-500/90 text-white' :
                                                'bg-white/90 text-gray-700'
                                            }`}>
                                            {resource.type === 'video' && <VideoIcon className="w-3 h-3" />}
                                            {resource.type === 'link' && <LinkIcon className="w-3 h-3" />}
                                            {resource.type === 'file' && <FileGeneric className="w-3 h-3" />}
                                        </span>
                                    </div>

                                    {resource.type === 'file' && resource.url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                        <>
                                            <div className="absolute inset-0 bg-gray-100 animate-pulse" />
                                            <img
                                                src={getFileUrl(resource.url)}
                                                alt={resource.title}
                                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                loading="lazy"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                        </>
                                    ) : resource.type === 'video' ? (
                                        (() => {
                                            const getYoutubeId = (url: string) => {
                                                const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                                const match = url.match(regExp);
                                                return (match && match[2].length === 11) ? match[2] : null;
                                            };
                                            const youtubeId = getYoutubeId(resource.url);

                                            if (youtubeId) {
                                                return (
                                                    <div className="relative w-full h-full group-hover:scale-105 transition-transform duration-700">
                                                        <img
                                                            src={`https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`}
                                                            alt={resource.title}
                                                            className="w-full h-full object-cover"
                                                        />
                                                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                            <div className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white border border-white/20 group-hover:scale-110 transition-transform">
                                                                <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            // Non-YouTube video fallback
                                            return (
                                                <div className="w-full h-full bg-slate-950 flex items-center justify-center relative overflow-hidden group-hover:bg-slate-900 transition-colors">
                                                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-rose-400 via-amber-300 to-indigo-500"></div>
                                                    <VideoIcon className="w-10 h-10 text-white/40 group-hover:text-white/90 transition-all duration-300 z-10" />
                                                </div>
                                            );
                                        })()
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50/40 via-purple-50/40 to-pink-50/40 p-4 transition-colors duration-500">
                                            <div className="w-12 h-12 rounded-xl bg-white shadow-lg shadow-indigo-100/50 flex items-center justify-center mb-0 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 text-indigo-500">
                                                {getFileIcon(resource.type, resource.url)}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Card Body - Ultra Compact */}
                                <div className="p-3 flex-1 flex flex-col bg-transparent relative">
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-bold text-gray-900 truncate mb-1 group-hover:text-indigo-600 transition-colors" title={resource.title}>
                                            {resource.title}
                                        </h3>

                                        <div className="flex items-center justify-between text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                            <span>{new Date(resource.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                                        </div>

                                        {/* Metadata Badges - Tiny */}
                                        <div className="flex flex-wrap gap-1 mb-2">
                                            {resource.classId?.name && (
                                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-500/10">
                                                    {resource.classId.name}
                                                </span>
                                            )}
                                            {resource.organizationId?.name && (
                                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-500/10">
                                                    {resource.organizationId.name}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Actions Footer - Minimal */}
                                    <div className="pt-2 mt-auto border-t border-gray-100 flex items-center justify-between gap-2">
                                        <button
                                            onClick={() => handleViewResource(resource)}
                                            className="flex-1 inline-flex items-center justify-center px-2 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-white bg-transparent hover:bg-indigo-600 transition-all duration-200 border border-transparent hover:shadow-md uppercase tracking-wide"
                                        >
                                            View
                                        </button>
                                        <a
                                            href={getFileUrl(resource.url)}
                                            download
                                            onClick={(e) => e.stopPropagation()}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all duration-200"
                                            title="Download"
                                        >
                                            <Download className="w-4 h-4" />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* File Viewer Modal */}
            <FileViewerModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                resource={selectedResource}
            />

            {/* Upload Resource Modal */}
            <UploadResourceModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                classId={selectedClass !== 'all' ? selectedClass : undefined}
                onSuccess={() => {
                    queryClient.invalidateQueries({ queryKey: ['teacher-resources'] });
                }}
            />
        </div>
    );
}
