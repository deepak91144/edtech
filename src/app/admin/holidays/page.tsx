
'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { Plus, Trash2, Calendar as CalendarIcon } from 'lucide-react';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';

interface Holiday {
    _id: string;
    title: string;
    date: string;
    description?: string;
    organizationId?: {
        _id: string;
        name: string;
    };
    academicYear?: string;
}

interface Organization {
    _id: string;
    name: string;
}

// Generate academic years (e.g., "2024-2025", "2025-2026")
const getAcademicYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = -1; i < 3; i++) {
        years.push(`${currentYear + i}-${currentYear + i + 1}`);
    }
    return years;
};

export default function AdminHolidaysPage() {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    // Delete Confirmation State
    const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; holidayId: string | null }>({
        isOpen: false,
        holidayId: null
    });

    const academicYears = getAcademicYears();
    const currentAcademicYear = `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`; // Default to current

    const [newHoliday, setNewHoliday] = useState({
        title: '',
        date: '',
        description: '',
        organizationId: '',
        academicYear: currentAcademicYear
    });

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDate, setFilterDate] = useState('');
    const [selectedAcademicYear, setSelectedAcademicYear] = useState(currentAcademicYear);

    const queryClient = useQueryClient();

    // Fetch Managed Organizations
    const { data: organizations } = useQuery<Organization[]>({
        queryKey: ['managed-organizations'],
        queryFn: async () => {
            const response = await api.get('/organizations/managed');
            return response.data.organizations;
        }
    });

    // Fetch Holidays
    const { data: holidays, isLoading } = useQuery<Holiday[]>({
        queryKey: ['admin-holidays', selectedAcademicYear],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (selectedAcademicYear) params.append('academicYear', selectedAcademicYear);

            const response = await api.get(`/holidays?${params.toString()}`);
            return response.data.holidays;
        }
    });

    // Filtered Holidays (Client-side additional filtering if needed, but mainly server filter for year)
    const filteredHolidays = holidays?.filter(holiday => {
        const matchesSearch = holiday.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (holiday.description && holiday.description.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesDate = filterDate ? new Date(holiday.date).toISOString().split('T')[0] === filterDate : true;

        return matchesSearch && matchesDate;
    });

    // Create Holiday Mutation
    const createMutation = useMutation({
        mutationFn: async (data: typeof newHoliday) => {
            await api.post('/holidays', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-holidays'] });
            toast.success('Holiday created successfully');
            setIsCreateModalOpen(false);
            setNewHoliday({ title: '', date: '', description: '', organizationId: '', academicYear: selectedAcademicYear });
        },
        onError: () => {
            toast.error('Failed to create holiday');
        }
    });

    // Delete Holiday Mutation
    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            await api.delete(`/holidays/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-holidays'] });
            toast.success('Holiday deleted successfully');
        },
        onError: () => {
            toast.error('Failed to delete holiday');
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newHoliday.title || !newHoliday.date || !newHoliday.organizationId || !newHoliday.academicYear) {
            toast.error('Please fill in required fields');
            return;
        }
        createMutation.mutate(newHoliday);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Holiday Management</h1>
                    <p className="text-gray-500">Manage academic holidays for the organization</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Add Holiday
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex-wrap">
                <div className="w-48">
                    <label htmlFor="academicYearFilter" className="sr-only">Academic Year</label>
                    <select
                        id="academicYearFilter"
                        value={selectedAcademicYear}
                        onChange={(e) => setSelectedAcademicYear(e.target.value)}
                        className="block w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    >
                        {academicYears.map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>
                </div>
                <div className="flex-1 max-w-sm">
                    <label htmlFor="search" className="sr-only">Search</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            id="search"
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                            placeholder="Search by title or description..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <div className="w-48">
                    <label htmlFor="dateFilter" className="sr-only">Filter by Date</label>
                    <input
                        type="date"
                        id="dateFilter"
                        className="block w-full pl-3 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                    />
                </div>
                {(searchTerm || filterDate) && (
                    <button
                        onClick={() => { setSearchTerm(''); setFilterDate(''); }}
                        className="text-sm text-gray-500 hover:text-gray-700 font-medium"
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {/* Holidays List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {isLoading ? (
                    <div className="p-8 text-center text-gray-500">Loading holidays...</div>
                ) : filteredHolidays?.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CalendarIcon className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">No holidays found</h3>
                        <p className="text-gray-500 mt-1">
                            {searchTerm || filterDate ? 'Try adjusting your filters.' : 'Get started by creating a new holiday.'}
                        </p>
                    </div>
                ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Organization</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredHolidays?.map((holiday) => (
                                <tr key={holiday._id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {format(new Date(holiday.date), 'PPP')}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {holiday.title}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {holiday.organizationId?.name || 'N/A'}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {holiday.description || '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button
                                            onClick={() => setConfirmDialog({ isOpen: true, holidayId: holiday._id })}
                                            className="text-red-600 hover:text-red-900 p-2 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Create Modal */}
            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                title="Add New Holiday"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Academic Year <span className="text-red-500">*</span>
                        </label>
                        <select
                            required
                            value={newHoliday.academicYear}
                            onChange={(e) => setNewHoliday({ ...newHoliday, academicYear: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        >
                            <option value="">Select Academic Year</option>
                            {academicYears.map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Organization <span className="text-red-500">*</span>
                        </label>
                        <select
                            required
                            value={newHoliday.organizationId}
                            onChange={(e) => setNewHoliday({ ...newHoliday, organizationId: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        >
                            <option value="">Select Organization</option>
                            {organizations?.map(org => (
                                <option key={org._id} value={org._id}>{org.name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Holiday Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={newHoliday.title}
                            onChange={(e) => setNewHoliday({ ...newHoliday, title: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                            placeholder="e.g. Winter Break"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            required
                            value={newHoliday.date}
                            onChange={(e) => setNewHoliday({ ...newHoliday, date: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description
                        </label>
                        <textarea
                            value={newHoliday.description}
                            onChange={(e) => setNewHoliday({ ...newHoliday, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                            rows={3}
                            placeholder="Optional description..."
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => setIsCreateModalOpen(false)}
                            className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
                        >
                            {createMutation.isPending ? 'Saving...' : 'Create Holiday'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Dialog */}
            {confirmDialog.isOpen && (
                <ConfirmDialog
                    dialog={{
                        id: 'holiday-delete',
                        type: 'danger',
                        title: 'Delete Holiday',
                        message: 'Are you sure you want to delete this holiday?',
                        confirmText: 'Delete',
                        cancelText: 'Cancel',
                        onConfirm: () => {
                            if (confirmDialog.holidayId) {
                                deleteMutation.mutate(confirmDialog.holidayId);
                                setConfirmDialog({ isOpen: false, holidayId: null });
                            }
                        }
                    }}
                    onClose={() => setConfirmDialog({ isOpen: false, holidayId: null })}
                />
            )}
        </div>
    );
}
